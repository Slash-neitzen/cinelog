import "server-only";
import { getAIProvider } from "./index";
import { FallbackProvider } from "./fallback";
import type { ParsedIntent, RankableCandidate } from "./types";
import { searchMovies } from "@/lib/tmdb/search";
import { discoverMovies } from "@/lib/tmdb/discover";
import { getGenres, getSimilarMovies } from "@/lib/tmdb/movies";
import type { TMDBMovieSummary } from "@/types/tmdb";

export interface AssistantResult {
  reply: string;
  movies: (TMDBMovieSummary & { reason: string })[];
  usedAI: boolean;
  resolvedReferences: string[];
  unverifiedReferences: string[];
}

const fallback = new FallbackProvider();

/**
 * Full pipeline described in the product spec:
 *   user query -> AI intent parsing -> TMDB search/discover -> candidate
 *   generation -> AI ranking/explanation -> real movies only.
 *
 * The function NEVER returns a movie that didn't come back from a live TMDB
 * call. If the AI names a reference title TMDB can't find, it is reported
 * back as "unverified" rather than shown as a result.
 */
export async function runMovieAssistant(
  query: string,
  excludeMovieIds: number[] = []
): Promise<AssistantResult> {
  const provider = getAIProvider();
  const usedAI = provider.name !== "none";

  const intent: ParsedIntent =
    (await provider.parseIntent(query)) ??
    (await fallback.parseIntent(query)) ?? {
      referenceTitles: [],
      genreNames: [],
      mood: null,
      yearFrom: null,
      yearTo: null,
      minRating: null,
      maxRuntime: null,
      language: null,
      keywords: [],
      summary: query,
    };
  const genres = await getGenres();
  const genreIds = intent.genreNames
    .map((name) => genres.find((g) => g.name.toLowerCase() === name.toLowerCase())?.id)
    .filter((id): id is number => Boolean(id));

  const excludeSet = new Set(excludeMovieIds);
  const candidateMap = new Map<number, TMDBMovieSummary>();
  const resolvedReferences: string[] = [];
  const unverifiedReferences: string[] = [];

  // Resolve any explicitly-referenced titles ("...like Interstellar") via a
  // real TMDB search, then pull that movie's real similar/recommended list.
  for (const title of intent.referenceTitles.slice(0, 3)) {
    const found = await searchMovies(title, 1).catch(() => null);
    const match = found?.results?.[0];
    if (!match) {
      unverifiedReferences.push(title);
      continue;
    }
    resolvedReferences.push(match.title);
    const similar = await getSimilarMovies(match.id).catch(() => null);
    for (const m of similar?.results ?? []) {
      if (!excludeSet.has(m.id)) candidateMap.set(m.id, m);
    }
  }

  // Structured discovery from parsed genre/mood/year/rating/runtime/language.
  if (candidateMap.size < 12) {
    const discovered = await discoverMovies({
      genreIds: genreIds.length ? genreIds : undefined,
      yearFrom: intent.yearFrom ?? undefined,
      yearTo: intent.yearTo ?? undefined,
      minRating: intent.minRating ?? undefined,
      maxRuntime: intent.maxRuntime ?? undefined,
      language: intent.language ?? undefined,
      sortBy: "vote_average.desc",
    }).catch(() => null);
    for (const m of discovered?.results ?? []) {
      if (!excludeSet.has(m.id)) candidateMap.set(m.id, m);
    }
  }

  // Last resort: popular-ish general discovery so the assistant always has
  // *something* real to show rather than an empty result.
  if (candidateMap.size === 0) {
    const general = await discoverMovies({ sortBy: "popularity.desc" }).catch(() => null);
    for (const m of general?.results ?? []) {
      if (!excludeSet.has(m.id)) candidateMap.set(m.id, m);
    }
  }

  const candidates: RankableCandidate[] = Array.from(candidateMap.values())
    .slice(0, 30)
    .map((m) => ({
      id: m.id,
      title: m.title,
      year: (m.release_date || "").slice(0, 4) || "TBA",
      rating: m.vote_average ?? 0,
      genres: m.genre_ids.map((id) => genres.find((g) => g.id === id)?.name).filter(Boolean) as string[],
      overview: m.overview?.slice(0, 300) ?? "",
    }));

  const limit = 8;
  let picks = await provider.rankAndExplain(query, candidates, limit).catch(() => null);
  if (!picks || picks.length === 0) {
    picks = await fallback.rankAndExplain(query, candidates, limit);
  }

  // Hard safety net: drop any pick whose id isn't a verified TMDB candidate.
  const validIds = new Set(candidateMap.keys());
  const safePicks = (picks ?? []).filter((p) => validIds.has(p.id));

  const movies = safePicks
    .map((p) => {
      const movie = candidateMap.get(p.id);
      if (!movie) return null;
      return { ...movie, reason: p.reason };
    })
    .filter((m): m is TMDBMovieSummary & { reason: string } => Boolean(m));

  const reply = buildReply(query, movies.length, resolvedReferences, usedAI);

  return { reply, movies, usedAI, resolvedReferences, unverifiedReferences };
}

function buildReply(query: string, count: number, resolvedReferences: string[], usedAI: boolean): string {
  if (count === 0) {
    return "I couldn't verify any real movies matching that request against TMDB. Try rephrasing, or naming a specific film or genre.";
  }
  const basis = resolvedReferences.length
    ? `your interest in ${resolvedReferences.join(" and ")}`
    : `"${query.trim()}"`;
  const suffix = usedAI ? "" : " (using rule-based matching -- connect an AI provider for richer conversation)";
  return `Based on ${basis}, here are movies verified against TMDB you may like${suffix}.`;
}
