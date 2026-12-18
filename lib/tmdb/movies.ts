import "server-only";
import { tmdbFetch } from "./client";
import type {
  TMDBGenre,
  TMDBMovieDetails,
  TMDBMovieSummary,
  TMDBPaginatedResponse,
} from "@/types/tmdb";

const DETAILS_APPEND = "credits,videos,keywords,watch/providers,similar,recommendations,release_dates";

export async function getMovieDetails(id: number): Promise<TMDBMovieDetails> {
  return tmdbFetch<TMDBMovieDetails>(`/movie/${id}`, { append_to_response: DETAILS_APPEND }, 21600);
}

export async function getSimilarMovies(id: number, page = 1) {
  return tmdbFetch<TMDBPaginatedResponse<TMDBMovieSummary>>(`/movie/${id}/similar`, { page }, 21600);
}

export async function getMovieRecommendations(id: number, page = 1) {
  return tmdbFetch<TMDBPaginatedResponse<TMDBMovieSummary>>(`/movie/${id}/recommendations`, { page }, 21600);
}

export async function getTrending(window: "day" | "week" = "week", page = 1) {
  return tmdbFetch<TMDBPaginatedResponse<TMDBMovieSummary>>(`/trending/movie/${window}`, { page }, 3600);
}

export async function getPopular(page = 1) {
  return tmdbFetch<TMDBPaginatedResponse<TMDBMovieSummary>>(`/movie/popular`, { page }, 3600);
}

export async function getTopRated(page = 1) {
  return tmdbFetch<TMDBPaginatedResponse<TMDBMovieSummary>>(`/movie/top_rated`, { page }, 21600);
}

export async function getNowPlaying(page = 1) {
  return tmdbFetch<TMDBPaginatedResponse<TMDBMovieSummary>>(`/movie/now_playing`, { page }, 3600);
}

export async function getUpcoming(page = 1) {
  return tmdbFetch<TMDBPaginatedResponse<TMDBMovieSummary>>(`/movie/upcoming`, { page }, 3600);
}

let genreCache: { at: number; genres: TMDBGenre[] } | null = null;

export async function getGenres(): Promise<TMDBGenre[]> {
  if (genreCache && Date.now() - genreCache.at < 1000 * 60 * 60 * 12) {
    return genreCache.genres;
  }
  const data = await tmdbFetch<{ genres: TMDBGenre[] }>("/genre/movie/list", {}, 86400);
  genreCache = { at: Date.now(), genres: data.genres };
  return data.genres;
}

export async function getMoviesByIds(ids: number[]): Promise<TMDBMovieDetails[]> {
  const unique = Array.from(new Set(ids));
  const settled = await Promise.allSettled(unique.map((id) => getMovieDetails(id)));
  return settled
    .filter((r): r is PromiseFulfilledResult<TMDBMovieDetails> => r.status === "fulfilled")
    .map((r) => r.value);
}
