import "server-only";
import { searchMovies } from "@/lib/tmdb/search";
import { discoverMovies } from "@/lib/tmdb/discover";
import { getGenres, getMovieDetails } from "@/lib/tmdb/movies";
import type { TMDBMovieDetails, TMDBMovieSummary } from "@/types/tmdb";

export type SimilarPick = TMDBMovieSummary & { reason: string; score: number };

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/^the\s+/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * Finds the film a person means by a typed title, e.g. "inception", "the thing (1982)"
 * or "dark knight". Prefers an exact title match, then the best-known film among close matches,
 * so a famous film wins over an obscure one with the same name.
 * `strict` only accepts a confident match (used when guessing whether a message is a bare title).
 */
export async function resolveMovieTitle(input: string, strict = false): Promise<TMDBMovieSummary | null> {
  const yearMatch = input.match(/\(?\b(19\d{2}|20\d{2})\b\)?\s*$/);
  const year = yearMatch ? yearMatch[1] : null;
  const title = (yearMatch ? input.slice(0, yearMatch.index) : input).replace(/["“”']/g, "").trim();
  if (title.length < 2) return null;

  const found = await searchMovies(title).catch(() => null);
  const results = (found?.results ?? []).filter((m) => !m.adult);
  if (results.length === 0) return null;

  const wanted = normalize(title);
  const inYear = (m: TMDBMovieSummary) => !year || (m.release_date ?? "").startsWith(year);
  const byFame = (a: TMDBMovieSummary, b: TMDBMovieSummary) => (b.vote_count ?? 0) - (a.vote_count ?? 0);

  const exact = results.filter((m) => normalize(m.title) === wanted && inYear(m)).sort(byFame);
  if (exact[0]) return exact[0];
  if (strict) return null;

  const close = results
    .slice(0, 8)
    .filter((m) => inYear(m) && (normalize(m.title).includes(wanted) || wanted.includes(normalize(m.title))))
    .sort(byFame);
  return close[0] ?? results.find(inYear) ?? results[0];
}

interface Signals {
  liked?: number; // position in TMDB "people also liked"
  themed?: boolean;
  director?: string;
  similar?: boolean;
}

/**
 * Films like the reference, from four real TMDB sources, scored and explained:
 * TMDB recommendations (what fans of the film also liked), films sharing its themes
 * and main genres, films by the same director, and TMDB's similar list.
 * Barely-rated films are pushed down so the picks are ones people can actually find and enjoy.
 */
export async function findSimilarMovies(
  referenceId: number,
  excludeIds: Set<number> = new Set(),
  limit = 8,
  /** Only films from these years, e.g. "like Interstellar but from the 1990s". */
  range: { yearFrom?: number | null; yearTo?: number | null } = {}
): Promise<{ reference: TMDBMovieDetails; movies: SimilarPick[] } | null> {
  const reference = await getMovieDetails(referenceId).catch(() => null);
  if (!reference) return null;

  const genres = await getGenres().catch(() => []);
  const genreName = (id: number) => genres.find((g) => g.id === id)?.name;
  const refGenreIds = reference.genres.map((g) => g.id);
  // Prefer the specific genres (science fiction, horror, animation) over broad ones (drama, adventure, action).
  const BROAD = [18, 12, 28, 35, 53, 10751];
  const mainGenres = [...refGenreIds.filter((id) => !BROAD.includes(id)), ...refGenreIds.filter((id) => BROAD.includes(id))].slice(0, 2);
  const keywordIds = reference.keywords?.keywords.slice(0, 8).map((k) => k.id) ?? [];
  const director = reference.credits?.crew.find((c) => c.job === "Director");

  const years = { yearFrom: range.yearFrom ?? undefined, yearTo: range.yearTo ?? undefined };
  const hasRange = Boolean(years.yearFrom || years.yearTo);
  const themedPage = (page: number) =>
    keywordIds.length
      ? discoverMovies({ keywordIds, matchAnyKeyword: true, genreIds: mainGenres, voteCountGte: hasRange ? 80 : 200, sortBy: "vote_average.desc", page, ...years }).catch(() => null)
      : null;
  const [themed, themed2, byDirector, inRange] = await Promise.all([
    themedPage(1),
    themedPage(2),
    director ? discoverMovies({ withCrew: [director.id], voteCountGte: 150, sortBy: "vote_average.desc", ...years }).catch(() => null) : null,
    // With a year range, TMDB's own lists rarely have enough from that era: add the best films in the same genres from it.
    hasRange ? discoverMovies({ genreIds: mainGenres, voteCountGte: 150, sortBy: "vote_average.desc", ...years }).catch(() => null) : null,
  ]);

  const pool = new Map<number, { movie: TMDBMovieSummary; signals: Signals }>();
  const add = (movie: TMDBMovieSummary, signal: Partial<Signals>) => {
    if (movie.id === referenceId || excludeIds.has(movie.id) || movie.adult) return;
    const entry = pool.get(movie.id) ?? { movie, signals: {} };
    Object.assign(entry.signals, signal);
    pool.set(movie.id, entry);
  };

  (reference.recommendations?.results ?? []).forEach((m, i) => add(m, { liked: i }));
  [...(themed?.results ?? []), ...(themed2?.results ?? [])].forEach((m) => add(m, { themed: true }));
  (byDirector?.results ?? []).forEach((m) => director && add(m, { director: director.name }));
  (reference.similar?.results ?? []).forEach((m) => add(m, { similar: true }));
  (inRange?.results ?? []).forEach((m) => add(m, {}));

  const scored: SimilarPick[] = Array.from(pool.values()).map(({ movie, signals }) => {
    const shared = movie.genre_ids.filter((id) => refGenreIds.includes(id));
    let score = 0;
    if (signals.liked !== undefined) score += 4 - signals.liked * 0.08;
    if (signals.themed) score += 3;
    if (signals.director) score += 2;
    if (signals.similar) score += signals.liked === undefined && !signals.themed && !signals.director ? -0.5 : 1;
    score += shared.length * 0.9;
    if (shared.length === 0) score -= 2.5;
    // A few enthusiastic ratings shouldn't outrank a film thousands have rated: shrink small samples toward average.
    const votes = movie.vote_count ?? 0;
    const rating = (votes * (movie.vote_average ?? 0) + 400 * 6.4) / (votes + 400);
    score += (rating - 6.5) * 1.1;
    if (votes < 150) score -= 4;
    else if (votes < Math.min(800, (reference.vote_count ?? 0) * 0.03)) score -= 3;

    return { ...movie, score, reason: explain(reference, signals, shared.map(genreName).filter(Boolean) as string[]) };
  });

  scored.sort((a, b) => b.score - a.score);
  // One film per series: a sequel of something already picked waits until the end.
  const seriesKey = (title: string) => normalize(title.split(/[:\u2013]| - /)[0]);
  const keys: string[] = [seriesKey(reference.title)];
  const sameSeries = (key: string) => keys.some((k) => key === k || key.startsWith(k + " ") || k.startsWith(key + " "));
  const first: SimilarPick[] = [];
  const later: SimilarPick[] = [];
  for (const m of scored) {
    const key = seriesKey(m.title);
    (sameSeries(key) ? later : first).push(m);
    keys.push(key);
  }
  return { reference, movies: [...first, ...later].slice(0, limit) };
}

function explain(reference: TMDBMovieDetails, s: Signals, sharedGenres: string[]): string {
  const parts: string[] = [];
  if (s.director) parts.push(`Also directed by ${s.director}`);
  if (s.themed) parts.push(`Explores themes close to ${reference.title}`);
  if (s.liked !== undefined && parts.length < 2) parts.push(`Often enjoyed by fans of ${reference.title}`);
  if (sharedGenres.length && parts.length < 2) parts.push(`Shares its ${joinWords(sharedGenres.slice(0, 2).map((g) => g.toLowerCase()))} feel`);
  if (parts.length === 0) parts.push(`Similar in tone to ${reference.title}`);
  return parts.slice(0, 2).join(". ") + ".";
}

function joinWords(words: string[]) {
  return words.length <= 1 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}
