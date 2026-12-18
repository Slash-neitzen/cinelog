import "server-only";
import { discoverMovies } from "./discover";
import { getMovieRecommendations, getSimilarMovies } from "./movies";
import type { TMDBMovieSummary } from "@/types/tmdb";

/**
 * TMDB-native recommendation sources, kept separate from CineLog's own
 * hybrid engine (lib/recommendations/*). These are used both directly (the
 * "Similar Movies" tab on a movie page) and as one signal among several that
 * feeds the personalized engine.
 */

export async function getSimilarAndRecommended(movieId: number): Promise<TMDBMovieSummary[]> {
  const [similar, recommended] = await Promise.allSettled([
    getSimilarMovies(movieId),
    getMovieRecommendations(movieId),
  ]);

  const results: TMDBMovieSummary[] = [];
  const seen = new Set<number>();
  for (const settled of [recommended, similar]) {
    if (settled.status !== "fulfilled") continue;
    for (const m of settled.value.results) {
      if (!seen.has(m.id)) {
        seen.add(m.id);
        results.push(m);
      }
    }
  }
  return results;
}

export async function discoverByGenreBlend(genreIds: number[], excludeIds: number[], page = 1) {
  const data = await discoverMovies({ genreIds, sortBy: "vote_average.desc", page });
  const exclude = new Set(excludeIds);
  return data.results.filter((m) => !exclude.has(m.id));
}
