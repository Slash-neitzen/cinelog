import "server-only";
import { tmdbFetch } from "./client";
import type { TMDBMovieSummary, TMDBMultiSearchResult, TMDBPaginatedResponse, TMDBPersonSummary } from "@/types/tmdb";

export async function searchMovies(query: string, page = 1) {
  if (!query.trim()) {
    return { page: 1, results: [], total_pages: 0, total_results: 0 } satisfies TMDBPaginatedResponse<TMDBMovieSummary>;
  }
  return tmdbFetch<TMDBPaginatedResponse<TMDBMovieSummary>>("/search/movie", { query, page, include_adult: false }, 600);
}

export async function searchPeople(query: string, page = 1) {
  if (!query.trim()) {
    return { page: 1, results: [], total_pages: 0, total_results: 0 } satisfies TMDBPaginatedResponse<TMDBPersonSummary>;
  }
  return tmdbFetch<TMDBPaginatedResponse<TMDBPersonSummary>>("/search/person", { query, page, include_adult: false }, 600);
}

export async function searchMulti(query: string, page = 1) {
  if (!query.trim()) {
    return { page: 1, results: [], total_pages: 0, total_results: 0 } satisfies TMDBPaginatedResponse<TMDBMultiSearchResult>;
  }
  return tmdbFetch<TMDBPaginatedResponse<TMDBMultiSearchResult>>("/search/multi", { query, page, include_adult: false }, 600);
}
