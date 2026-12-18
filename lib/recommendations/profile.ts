import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getMovieDetails } from "@/lib/tmdb/movies";
import type { TasteProfile } from "./types";

/**
 * Builds a user's taste profile from real activity: ratings, watch history,
 * declared favorite genres, watchlist, and (for their top-rated movies) real
 * cast/crew pulled from TMDB. This is the input to every recommendation
 * mode's content-based and preference-weighting phases.
 */
export async function computeTasteProfile(
  supabase: SupabaseClient,
  userId: string
): Promise<TasteProfile> {
  const [{ data: ratings }, { data: favGenres }, { data: watchlists }, { data: watchHistory }, { data: favoriteMovies }] =
    await Promise.all([
      supabase.from("ratings").select("movie_id, rating").eq("user_id", userId),
      supabase.from("favorite_genres").select("genre_id, genre_name").eq("user_id", userId),
      supabase.from("watchlists").select("id").eq("user_id", userId).limit(1),
      supabase.from("watch_history").select("movie_id").eq("user_id", userId),
      // Favorites picked at onboarding are films the user has already seen.
      supabase.from("favorite_movies").select("movie_id").eq("user_id", userId),
    ]);

  const watchlistId = watchlists?.[0]?.id;
  const { data: watchlistItems } = watchlistId
    ? await supabase.from("watchlist_items").select("movie_id").eq("watchlist_id", watchlistId)
    : { data: [] as { movie_id: number }[] };

  const ratedMovieIds = (ratings ?? []).map((r) => r.movie_id);
  const movieIds = Array.from(new Set(ratedMovieIds));

  const { data: cachedMovies } = movieIds.length
    ? await supabase.from("movies").select("tmdb_id, genres, runtime, original_language").in("tmdb_id", movieIds)
    : { data: [] as { tmdb_id: number; genres: { id: number; name: string }[]; runtime: number | null; original_language: string | null }[] };

  const movieById = new Map((cachedMovies ?? []).map((m) => [m.tmdb_id, m]));

  const genreWeights: Record<string, number> = {};
  const genreLikedCount: Record<string, number> = {};
  const languageCounts: Record<string, number> = {};
  const runtimes: number[] = [];
  const likedMovieIds: number[] = [];
  const dislikedMovieIds: number[] = [];
  let ratedWithGenres = 0;

  for (const r of ratings ?? []) {
    const cached = movieById.get(r.movie_id);
    const weight = r.rating - 3; // -2.5 .. +2
    if (r.rating >= 4) likedMovieIds.push(r.movie_id);
    if (r.rating <= 2) dislikedMovieIds.push(r.movie_id);
    if (!cached) continue;
    ratedWithGenres += 1;
    for (const g of cached.genres ?? []) {
      if (!g.name) continue;
      genreWeights[g.name] = (genreWeights[g.name] ?? 0) + weight;
      if (r.rating >= 3.5) genreLikedCount[g.name] = (genreLikedCount[g.name] ?? 0) + 1;
    }
    if (cached.original_language) {
      languageCounts[cached.original_language] = (languageCounts[cached.original_language] ?? 0) + (r.rating >= 3.5 ? 1 : 0);
    }
    if (cached.runtime && r.rating >= 4) runtimes.push(cached.runtime);
  }

  // Declared favorite genres at onboarding give a durable, smaller boost.
  for (const fg of favGenres ?? []) {
    genreWeights[fg.genre_name] = (genreWeights[fg.genre_name] ?? 0) + 1.5;
  }

  const topGenreEntries = Object.entries(genreWeights)
    .filter(([, w]) => w > 0)
    .sort((a, b) => b[1] - a[1]);

  const favoriteLanguage =
    Object.entries(languageCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  const averageLikedRuntime = runtimes.length
    ? Math.round(runtimes.reduce((a, b) => a + b, 0) / runtimes.length)
    : null;

  const genrePercentages = topGenreEntries.slice(0, 6).map(([genre, weight]) => {
    const base = ratedWithGenres || 1;
    const percent = Math.min(96, Math.round((Math.max(weight, 0) / (base * 2)) * 100) + 30);
    return { genre, percent: Math.min(96, Math.max(8, percent)) };
  });

  // Real cast/crew signal: fetch TMDB credits for the user's top few highest
  // rated movies to find actual recurring actors/directors they respond to.
  const topLiked = (ratings ?? [])
    .filter((r) => r.rating >= 4)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 6);

  const actorCounts = new Map<number, { name: string; count: number }>();
  const directorCounts = new Map<number, { name: string; count: number }>();

  const details = await Promise.allSettled(topLiked.map((r) => getMovieDetails(r.movie_id)));
  for (const settled of details) {
    if (settled.status !== "fulfilled") continue;
    const credits = settled.value.credits;
    if (!credits) continue;
    for (const actor of credits.cast.slice(0, 5)) {
      const entry = actorCounts.get(actor.id) ?? { name: actor.name, count: 0 };
      entry.count += 1;
      actorCounts.set(actor.id, entry);
    }
    for (const crew of credits.crew.filter((c) => c.job === "Director")) {
      const entry = directorCounts.get(crew.id) ?? { name: crew.name, count: 0 };
      entry.count += 1;
      directorCounts.set(crew.id, entry);
    }
  }

  return {
    userId,
    ratedMovieIds,
    likedMovieIds,
    dislikedMovieIds,
    watchedIds: Array.from(
      new Set([...ratedMovieIds, ...(watchHistory ?? []).map((w) => w.movie_id), ...(favoriteMovies ?? []).map((f) => f.movie_id)])
    ),
    watchlistIds: (watchlistItems ?? []).map((w) => w.movie_id),
    genreWeights,
    topGenreIds: [], // filled in by caller once TMDB genre list is available
    favoriteLanguage,
    averageLikedRuntime,
    favoriteActorIds: Array.from(actorCounts.entries())
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.count - a.count),
    favoriteDirectorIds: Array.from(directorCounts.entries())
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.count - a.count),
    ratingCount: ratings?.length ?? 0,
    genrePercentages,
  };
}
