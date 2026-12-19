import "server-only";
import { getAIProvider } from "./index";
import { FallbackProvider } from "./fallback";
import { findSimilarMovies, resolveMovieTitle } from "./similar";
import type { ParsedIntent, RankableCandidate } from "./types";
import { discoverMovies } from "@/lib/tmdb/discover";
import { getGenres } from "@/lib/tmdb/movies";
import type { TMDBMovieSummary } from "@/types/tmdb";
import { LANGUAGES } from "@/lib/browse/charts";

export interface AssistantContext {
  /** The film open on screen, for "more like this". */
  movieId?: number;
  /** The film the previous answer was based on, for "show me more". */
  lastReferenceId?: number;
  /** Films already suggested in this chat, so follow-ups bring new ones. */
  shownIds?: number[];
}

export interface AssistantResult {
  reply: string;
  movies: (TMDBMovieSummary & { reason: string })[];
  usedAI: boolean;
  resolvedReferences: string[];
  unverifiedReferences: string[];
  /** The film this answer was based on, sent back by the client as lastReferenceId. */
  referenceId: number | null;
}

const fallback = new FallbackProvider();
const LIMIT = 8;

const EMPTY_INTENT = (query: string): ParsedIntent => ({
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
});

const THIS_FILM = /\b(this|that|the same) (movie|film|one)\b|\bmore like (this|that|it)\b|\blike (this|it)\b/i;
/** Greetings and filler that happen to be film titles ("Hello", "Help!"); never treat these as a title. */
const NOT_A_TITLE = /^(hi|hey|hello|hiya|yo|thanks|thank you|thx|ok|okay|yes|no|help|please|test|recommend|recommend me something|anything|something|what should i watch|surprise me|good morning|good night)[!?.]*$/i;
/** A year or decade the person asked for ("from the 90s", "after 2010"), as opposed to a year in a title ("The Matrix 1999"). */
const ERA = /\b\d0s\b|\b(from|in|during|after|before|since|between|released|made in|older|newer|recent)\b/i;

const MORE = /^(show |give |find )?(me )?(some |a few )?(more|others|another|different ones|next)\b|\bmore (please|like (that|those|them))\b/i;

/**
 * user message -> intent -> real TMDB candidates -> ranking and reasons -> real films only.
 *
 * Similar-film requests ("like Inception", a bare title, "more like this") go through
 * findSimilarMovies, which draws on TMDB recommendations, shared themes, the same
 * director and genre overlap. Other requests use structured discovery from the parsed
 * genre, mood, year, rating, length and language.
 *
 * Never returns a film that didn't come back from a live TMDB call. A title the user
 * named that TMDB can't find is reported back as unverified instead.
 */
export async function runMovieAssistant(
  query: string,
  excludeMovieIds: number[] = [],
  context: AssistantContext = {}
): Promise<AssistantResult> {
  const provider = getAIProvider();
  const usedAI = provider.name !== "none";
  const shown = new Set(context.shownIds ?? []);
  const exclude = new Set([...excludeMovieIds, ...Array.from(shown)]);

  const intent: ParsedIntent = (await provider.parseIntent(query)) ?? (await fallback.parseIntent(query)) ?? EMPTY_INTENT(query);

  // 1. Work out which film, if any, this is about.
  const resolvedReferences: string[] = [];
  const unverifiedReferences: string[] = [];
  let referenceId: number | null = null;

  // "More like this film" on a movie page means the page's film, even if a model read "this film" as a title.
  if (context.movieId && THIS_FILM.test(query)) referenceId = context.movieId;
  for (const title of referenceId ? [] : intent.referenceTitles.slice(0, 2)) {
    const match = await resolveMovieTitle(title);
    if (match) {
      referenceId ??= match.id;
      resolvedReferences.push(match.title);
    } else {
      unverifiedReferences.push(title);
    }
  }
  if (!referenceId && context.movieId && THIS_FILM.test(query)) referenceId = context.movieId;
  if (!referenceId && context.lastReferenceId && MORE.test(query.trim())) referenceId = context.lastReferenceId;
  // A short message with no genre or mood words may just be a title: "Parasite", "the matrix 1999".
  const words = query.trim().split(/\s+/).length;
  if (!referenceId && intent.referenceTitles.length === 0 && intent.genreNames.length === 0 && !intent.mood && words <= 6 && !NOT_A_TITLE.test(query.trim())) {
    const match = await resolveMovieTitle(query.trim().replace(/[?.!]+$/, ""), true);
    if (match) {
      referenceId = match.id;
      resolvedReferences.push(match.title);
    }
  }

  // 2a. Similar-film request.
  if (referenceId) {
    // "The Matrix 1999" names a film; "like The Matrix but from the 2000s" asks for an era.
    if (!ERA.test(query)) intent.yearFrom = intent.yearTo = null;
    const similar = await findSimilarMovies(referenceId, exclude, 24, { yearFrom: intent.yearFrom, yearTo: intent.yearTo });
    if (similar && similar.movies.length) {
      let picks = similar.movies.filter(
        (m) =>
          (!intent.yearFrom || Number((m.release_date || "0").slice(0, 4)) >= intent.yearFrom) &&
          (!intent.yearTo || Number((m.release_date || "9999").slice(0, 4)) <= intent.yearTo) &&
          (!intent.minRating || m.vote_average >= intent.minRating) &&
          (!intent.language || m.original_language === intent.language)
      );
      if (picks.length < 3) picks = similar.movies; // constraints too tight: show the closest films anyway

      let movies = picks.slice(0, LIMIT).map(({ score: _score, ...m }) => m);
      // With a language model configured, let it re-order and reword the reasons, using only these films.
      if (usedAI) {
        const genres = await getGenres().catch(() => []);
        const ranked = await provider
          .rankAndExplain(`${query} (films similar to ${similar.reference.title})`, toCandidates(picks.slice(0, 16), genres), LIMIT)
          .catch(() => null);
        const byId = new Map(picks.map((m) => [m.id, m]));
        const reworded = (ranked ?? []).filter((r) => byId.has(r.id)).map((r) => ({ ...byId.get(r.id)!, reason: r.reason }));
        if (reworded.length >= 3) movies = reworded.map(({ score: _score, ...m }) => m);
      }

      const year = (similar.reference.release_date || "").slice(0, 4);
      const name = `${similar.reference.title}${year ? ` (${year})` : ""}`;
      const isFollowUp = shown.size > 0 && referenceId === context.lastReferenceId;
      return {
        reply: isFollowUp ? `A few more in the spirit of ${name}:` : `If you liked ${name}, try these:`,
        movies,
        usedAI,
        resolvedReferences: resolvedReferences.length ? resolvedReferences : [similar.reference.title],
        unverifiedReferences,
        referenceId,
      };
    }
  }

  // 2b. Descriptive request: genre, mood, era, rating, length, language.
  const genres = await getGenres().catch(() => []);
  const genreIds = intent.genreNames
    .map((name) => genres.find((g) => g.name.toLowerCase() === name.toLowerCase())?.id)
    .filter((id): id is number => Boolean(id));

  const candidateMap = new Map<number, TMDBMovieSummary>();
  const sixMonthsAgo = new Date(Date.now() - 182 * 86_400_000).toISOString().slice(0, 10);
  // Nothing to go on: the most loved films of all time, not whatever is new this week.
  const discovered = !understood(intent)
    ? await discoverMovies({ sortBy: "vote_average.desc", voteCountGte: 10000, minRuntime: 60, page: shown.size ? 2 : 1 }).catch(() => null)
    : await discoverMovies({
    // Brand-new films have inflated early scores; leave them out unless the person asked for recent films.
    releaseDateLte: intent.yearFrom || intent.yearTo ? undefined : sixMonthsAgo,
    genreIds: genreIds.length ? genreIds : undefined,
    yearFrom: intent.yearFrom ?? undefined,
    yearTo: intent.yearTo ?? undefined,
    minRating: intent.minRating ?? undefined,
    maxRuntime: intent.maxRuntime ?? undefined,
    language: intent.language ?? undefined,
    // Enough ratings that the score means something, and feature-length only (no shorts or music videos).
    voteCountGte: intent.language ? 100 : intent.yearTo && intent.yearTo < 1960 ? 150 : 1000,
    minRuntime: intent.maxRuntime && intent.maxRuntime < 60 ? undefined : 60,
    sortBy: "vote_average.desc",
    page: shown.size ? 2 : 1,
  }).catch(() => null);
  for (const m of discovered?.results ?? []) if (!exclude.has(m.id)) candidateMap.set(m.id, m);

  if (candidateMap.size === 0) {
    const general = await discoverMovies({ sortBy: "vote_average.desc", voteCountGte: 5000, minRuntime: 60 }).catch(() => null);
    for (const m of general?.results ?? []) if (!exclude.has(m.id)) candidateMap.set(m.id, m);
  }

  const candidates = toCandidates(Array.from(candidateMap.values()).slice(0, 30), genres);
  let picks = await provider.rankAndExplain(query, candidates, LIMIT).catch(() => null);
  if (!picks || picks.length === 0) picks = await fallback.rankAndExplain(query, candidates, LIMIT);

  const movies = (picks ?? [])
    .map((p) => {
      const movie = candidateMap.get(p.id);
      return movie ? { ...movie, reason: p.reason } : null;
    })
    .filter((m): m is TMDBMovieSummary & { reason: string } => Boolean(m));

  return {
    reply: describeReply(movies.length, intent, unverifiedReferences, understood(intent)),
    movies,
    usedAI,
    resolvedReferences,
    unverifiedReferences,
    referenceId: null,
  };
}

function toCandidates(movies: TMDBMovieSummary[], genres: { id: number; name: string }[]): RankableCandidate[] {
  return movies.map((m) => ({
    id: m.id,
    title: m.title,
    year: (m.release_date || "").slice(0, 4) || "TBA",
    rating: m.vote_average ?? 0,
    genres: m.genre_ids.map((id) => genres.find((g) => g.id === id)?.name).filter(Boolean) as string[],
    overview: m.overview?.slice(0, 300) ?? "",
  }));
}

/** Whether anything in the message narrowed the search. */
function understood(intent: ParsedIntent) {
  return Boolean(intent.genreNames.length || intent.mood || intent.yearFrom || intent.yearTo || intent.minRating || intent.maxRuntime || intent.language);
}

function describeReply(count: number, intent: ParsedIntent, unverified: string[], gotIt: boolean): string {
  if (count === 0) return "I couldn't find films for that. Try naming a film you liked, or a genre and a decade.";
  if (!gotIt && !unverified.length) return "I'm not sure what you're after, so here are some of the most loved films. Try naming a film you liked, or a genre, mood or decade.";
  const missing = unverified.length ? `I couldn't find "${unverified[0]}", so here are picks from the rest of your request:` : null;
  if (missing) return missing;
  const language = intent.language && LANGUAGES[intent.language] ? `${LANGUAGES[intent.language]}-language ` : "";
  const genre = language + intent.genreNames.slice(0, 2).join(" and ").toLowerCase();
  const era = eraText(intent.yearFrom, intent.yearTo);
  if (!genre && !era) return "Here are some picks for that:";
  return `Here are some well-rated ${genre ? genre.trim() + " " : ""}picks${era ? " " + era : ""}:`;
}

function eraText(from: number | null, to: number | null): string {
  if (!from && !to) return "";
  if (from && to && from === to) return `from ${from}`;
  if (from && to && from % 10 === 0 && to === from + 9) return `from the ${from}s`;
  if (from && to && to >= new Date().getFullYear() && to - from <= 2) return "from the last couple of years";
  if (from && to) return `from ${from} to ${to}`;
  return from ? `since ${from}` : `up to ${to}`;
}
