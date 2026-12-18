import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { discoverMovies } from "@/lib/tmdb/discover";
import { getGenres, getMovieDetails, getNowPlaying, getUpcoming } from "@/lib/tmdb/movies";
import { getSimilarAndRecommended } from "@/lib/tmdb/recommendations";
import type { TMDBMovieSummary } from "@/types/tmdb";
import { computeTasteProfile } from "./profile";
import { getCollaborativeCandidates } from "./collaborative";
import { MOOD_CONFIG, type RecommendationMode, type RecommendedMovie, type TasteProfile } from "./types";

export interface RecommendationOptions {
  referenceMovieId?: number;
  mood?: string;
  filters?: {
    genre?: string;
    maxRuntime?: number;
    language?: string;
    yearFrom?: number;
    yearTo?: number;
    watchProviderIds?: number[];
  };
  page?: number;
}

export interface RecommendationResult {
  movies: RecommendedMovie[];
  note?: string;
}

function movieScore(m: TMDBMovieSummary, genreWeights: Record<string, number>, genresById: Map<number, string>): number {
  let genreScore = 0;
  for (const gid of m.genre_ids) {
    const name = genresById.get(gid);
    if (name && genreWeights[name]) genreScore += genreWeights[name];
  }
  return genreScore * 2 + m.vote_average / 2 + Math.log10(Math.max(m.popularity, 1));
}

async function topGenreIds(profile: TasteProfile, genresById: Map<number, string>): Promise<number[]> {
  const nameToId = new Map(Array.from(genresById.entries()).map(([id, name]) => [name, id]));
  return Object.entries(profile.genreWeights)
    .filter(([, w]) => w > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name]) => nameToId.get(name))
    .filter((id): id is number => Boolean(id));
}

export async function getRecommendations(
  supabase: SupabaseClient,
  userId: string,
  mode: RecommendationMode,
  options: RecommendationOptions = {}
): Promise<RecommendationResult> {
  const genres = await getGenres();
  const genresById = new Map(genres.map((g) => [g.id, g.name]));
  const profile = await computeTasteProfile(supabase, userId);
  const excludeIds = new Set([...profile.watchedIds, ...profile.watchlistIds]);
  const page = options.page ?? 1;

  switch (mode) {
    case "for_you":
      return forYou(profile, genresById, excludeIds, page);
    case "similar_taste":
      return similarTaste(supabase, profile, genresById, excludeIds);
    case "taste":
      return tasteBased(profile, genresById, excludeIds, page);
    case "mood":
      return moodBased(options.mood ?? "relaxed", options.filters ?? {}, genresById, excludeIds, page);
    case "hidden_gems":
      return hiddenGems(profile, genresById, excludeIds, page);
    case "because_you_watched":
      return becauseYouWatched(options.referenceMovieId, excludeIds);
    case "same_director":
      return sameDirector(profile, options.referenceMovieId, excludeIds);
    case "same_actor":
      return sameActor(profile, options.referenceMovieId, excludeIds);
    case "similar_themes":
      return similarThemes(options.referenceMovieId, excludeIds);
    case "new_releases":
      return newReleases(profile, genresById, excludeIds);
    default:
      return { movies: [] };
  }
}

function toRecommended(
  movies: TMDBMovieSummary[],
  excludeIds: Set<number>,
  explanationFor: (m: TMDBMovieSummary) => string,
  genreWeights: Record<string, number> = {},
  genresById: Map<number, string> = new Map(),
  limit = 20
): RecommendedMovie[] {
  const seen = new Set<number>();
  const out: RecommendedMovie[] = [];
  for (const m of movies) {
    if (excludeIds.has(m.id) || seen.has(m.id)) continue;
    seen.add(m.id);
    out.push({ movie: m, explanation: explanationFor(m), score: movieScore(m, genreWeights, genresById) });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}

async function forYou(
  profile: TasteProfile,
  genresById: Map<number, string>,
  excludeIds: Set<number>,
  page: number
): Promise<RecommendationResult> {
  if (profile.ratingCount === 0) {
    const trending = await discoverMovies({ sortBy: "popularity.desc", page });
    return {
      note: "Rate a few movies to personalize this feed.",
      movies: toRecommended(trending.results, excludeIds, () => "Trending with other CineLog members right now."),
    };
  }

  const genreIds = await topGenreIds(profile, genresById);
  const topGenreNames = genreIds.map((id) => genresById.get(id)).filter(Boolean) as string[];

  const pools = await Promise.all(
    genreIds.map((id) => discoverMovies({ genreIds: [id], sortBy: "vote_average.desc", minRating: 6, page }))
  );

  let pool = pools.flatMap((p) => p.results);

  if (profile.favoriteActorIds[0] || profile.favoriteDirectorIds[0]) {
    const extra = await discoverMovies({
      withCast: profile.favoriteActorIds[0] ? [profile.favoriteActorIds[0].id] : undefined,
      withCrew: profile.favoriteDirectorIds[0] ? [profile.favoriteDirectorIds[0].id] : undefined,
      sortBy: "vote_average.desc",
    }).catch(() => null);
    if (extra) pool = pool.concat(extra.results);
  }

  const explain = (m: TMDBMovieSummary) => {
    const matched = m.genre_ids.map((id) => genresById.get(id)).filter((n): n is string => Boolean(n) && topGenreNames.includes(n as string));
    if (matched.length) {
      return `You may like this because you tend to rate ${matched.slice(0, 2).join(" and ").toLowerCase()} movies highly.`;
    }
    return "Matches patterns in your rating history.";
  };

  return { movies: toRecommended(pool, excludeIds, explain, profile.genreWeights, genresById) };
}

async function tasteBased(
  profile: TasteProfile,
  genresById: Map<number, string>,
  excludeIds: Set<number>,
  page: number
): Promise<RecommendationResult> {
  if (profile.genrePercentages.length === 0) {
    return { note: "Rate movies to build your taste profile.", movies: [] };
  }
  const topGenre = profile.genrePercentages[0];
  const genreId = genres_nameToId(genresById, topGenre.genre);
  const result = await discoverMovies({ genreIds: genreId ? [genreId] : undefined, sortBy: "vote_average.desc", minRating: 6.5, page });
  return {
    movies: toRecommended(
      result.results,
      excludeIds,
      () => `Based on your taste profile: ${topGenre.percent}% of your highly-rated movies are ${topGenre.genre}.`,
      profile.genreWeights,
      genresById
    ),
  };
}

function genres_nameToId(genresById: Map<number, string>, name: string): number | undefined {
  for (const [id, n] of genresById) if (n === name) return id;
  return undefined;
}

async function similarTaste(
  supabase: SupabaseClient,
  profile: TasteProfile,
  genresById: Map<number, string>,
  excludeIds: Set<number>
): Promise<RecommendationResult> {
  const candidates = await getCollaborativeCandidates(supabase, profile.userId, profile.likedMovieIds, Array.from(excludeIds));
  if (candidates.length === 0) {
    const fallback = await forYou(profile, genresById, excludeIds, 1);
    return { note: "Not enough overlapping community data yet -- showing taste-based picks instead.", movies: fallback.movies };
  }
  const details = await Promise.allSettled(candidates.slice(0, 15).map((c) => getMovieDetails(c.movieId)));
  const movies = details
    .filter((d): d is PromiseFulfilledResult<Awaited<ReturnType<typeof getMovieDetails>>> => d.status === "fulfilled")
    .map((d) => d.value);
  const supporterById = new Map(candidates.map((c) => [c.movieId, c.supporters]));
  return {
    movies: toRecommended(movies, excludeIds, (m) => {
      const n = supporterById.get(m.id) ?? 1;
      return `Loved by ${n} CineLog member${n === 1 ? "" : "s"} with taste similar to yours.`;
    }),
  };
}

async function moodBased(
  mood: string,
  filters: NonNullable<RecommendationOptions["filters"]>,
  genresById: Map<number, string>,
  excludeIds: Set<number>,
  page: number
): Promise<RecommendationResult> {
  const config = MOOD_CONFIG[mood] ?? MOOD_CONFIG.relaxed;
  const genreNames = filters.genre ? [filters.genre] : config.genres;
  const genreIds = genreNames.map((n) => genres_nameToId(genresById, n)).filter((id): id is number => Boolean(id));

  const result = await discoverMovies({
    genreIds: genreIds.length ? genreIds : undefined,
    minRating: config.minRating,
    maxRuntime: filters.maxRuntime ?? config.maxRuntime,
    language: filters.language,
    yearFrom: filters.yearFrom,
    yearTo: filters.yearTo,
    watchProviderIds: filters.watchProviderIds,
    sortBy: config.sortBy ?? "popularity.desc",
    page,
  });

  return {
    movies: toRecommended(result.results, excludeIds, () => `Picked to match a "${mood}" mood tonight.`),
  };
}

async function hiddenGems(
  profile: TasteProfile,
  genresById: Map<number, string>,
  excludeIds: Set<number>,
  page: number
): Promise<RecommendationResult> {
  const genreIds = await topGenreIds(profile, genresById);
  const result = await discoverMovies({
    genreIds: genreIds.length ? genreIds : undefined,
    minRating: 7,
    voteCountGte: 30,
    voteCountLte: 1200,
    sortBy: "vote_average.desc",
    page,
  });
  return {
    movies: toRecommended(
      result.results,
      excludeIds,
      (m) => `A hidden gem: rated ${m.vote_average.toFixed(1)}/10 by TMDB users but hasn't crossed into the mainstream.`,
      profile.genreWeights,
      genresById
    ),
  };
}

async function becauseYouWatched(referenceMovieId: number | undefined, excludeIds: Set<number>): Promise<RecommendationResult> {
  if (!referenceMovieId) return { movies: [], note: "Pick a movie you've watched to see recommendations." };
  const details = await getMovieDetails(referenceMovieId).catch(() => null);
  const results = await getSimilarAndRecommended(referenceMovieId);
  return {
    movies: toRecommended(results, excludeIds, () => `Because you watched ${details?.title ?? "this movie"}.`),
  };
}

async function sameDirector(profile: TasteProfile, referenceMovieId: number | undefined, excludeIds: Set<number>): Promise<RecommendationResult> {
  let directorId = profile.favoriteDirectorIds[0]?.id;
  let directorName = profile.favoriteDirectorIds[0]?.name;
  if (referenceMovieId) {
    const details = await getMovieDetails(referenceMovieId).catch(() => null);
    const director = details?.credits?.crew.find((c) => c.job === "Director");
    if (director) {
      directorId = director.id;
      directorName = director.name;
    }
  }
  if (!directorId) return { movies: [], note: "Rate a few movies or open one to see director-based picks." };
  const result = await discoverMovies({ withCrew: [directorId], sortBy: "vote_average.desc" });
  return {
    movies: toRecommended(result.results, excludeIds, () => `Directed by ${directorName ?? "a filmmaker"} you tend to rate highly.`),
  };
}

async function sameActor(profile: TasteProfile, referenceMovieId: number | undefined, excludeIds: Set<number>): Promise<RecommendationResult> {
  let actorId = profile.favoriteActorIds[0]?.id;
  let actorName = profile.favoriteActorIds[0]?.name;
  if (referenceMovieId) {
    const details = await getMovieDetails(referenceMovieId).catch(() => null);
    const actor = details?.credits?.cast[0];
    if (actor) {
      actorId = actor.id;
      actorName = actor.name;
    }
  }
  if (!actorId) return { movies: [], note: "Rate a few movies or open one to see actor-based picks." };
  const result = await discoverMovies({ withCast: [actorId], sortBy: "vote_average.desc" });
  return {
    movies: toRecommended(result.results, excludeIds, () => `Starring ${actorName ?? "an actor"} from movies you've enjoyed.`),
  };
}

async function similarThemes(referenceMovieId: number | undefined, excludeIds: Set<number>): Promise<RecommendationResult> {
  if (!referenceMovieId) return { movies: [], note: "Open a movie to see theme-based picks." };
  const details = await getMovieDetails(referenceMovieId).catch(() => null);
  const keywordIds = details?.keywords?.keywords.slice(0, 8).map((k) => k.id) ?? [];
  if (keywordIds.length === 0) return { movies: [], note: "No thematic keyword data available for this movie." };
  // Any of the keywords (a film rarely shares them all), but also the movie's
  // two main genres, so a single shared keyword like "dream" can't pull in
  // an unrelated film. Best-rated first.
  const genreIds = details?.genres.slice(0, 2).map((g) => g.id);
  const result = await discoverMovies({ keywordIds, matchAnyKeyword: true, genreIds, sortBy: "vote_average.desc", voteCountGte: 300 });
  const exclude = new Set([...Array.from(excludeIds), referenceMovieId]);
  return {
    movies: toRecommended(result.results, exclude, () => `Shares themes with ${details?.title ?? "this movie"}.`),
  };
}

async function newReleases(profile: TasteProfile, genresById: Map<number, string>, excludeIds: Set<number>): Promise<RecommendationResult> {
  const [nowPlaying, upcoming] = await Promise.all([getNowPlaying(), getUpcoming()]);
  const pool = [...nowPlaying.results, ...upcoming.results];
  return {
    movies: toRecommended(
      pool,
      excludeIds,
      (m) => {
        const matched = m.genre_ids.map((id) => genresById.get(id)).filter((n) => n && profile.genreWeights[n] > 0);
        return matched.length ? `New release matching your love of ${matched[0]}.` : "A new release worth a look.";
      },
      profile.genreWeights,
      genresById
    ),
  };
}
