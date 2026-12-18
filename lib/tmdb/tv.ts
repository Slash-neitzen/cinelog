import "server-only";
import { tmdbFetch } from "./client";
import type { TMDBPaginatedResponse } from "@/types/tmdb";

export interface TMDBTVSummary {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  first_air_date: string;
  vote_average: number;
  genre_ids: number[];
}

export async function getTrendingTV(page = 1) {
  return tmdbFetch<TMDBPaginatedResponse<TMDBTVSummary>>("/trending/tv/week", { page }, 3600);
}

export async function discoverTV(params: { genreId?: number; sortBy?: string; page?: number } = {}) {
  return tmdbFetch<TMDBPaginatedResponse<TMDBTVSummary>>(
    "/discover/tv",
    { with_genres: params.genreId, sort_by: params.sortBy ?? "popularity.desc", page: params.page ?? 1, "vote_count.gte": 20 },
    1800
  );
}

export async function searchTV(query: string, page = 1) {
  if (!query.trim()) return { page: 1, results: [], total_pages: 0, total_results: 0 } as TMDBPaginatedResponse<TMDBTVSummary>;
  return tmdbFetch<TMDBPaginatedResponse<TMDBTVSummary>>("/search/tv", { query, page }, 600);
}
