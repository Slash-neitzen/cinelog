import "server-only";
import { tmdbFetch } from "./client";
import type { TMDBPaginatedResponse, TMDBPersonSummary } from "@/types/tmdb";

export async function getPopularPeople(page = 1) {
  return tmdbFetch<TMDBPaginatedResponse<TMDBPersonSummary>>("/person/popular", { page }, 21600);
}
