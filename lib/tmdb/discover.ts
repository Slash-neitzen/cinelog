import "server-only";
import { tmdbFetch } from "./client";
import type { DiscoverFilters, TMDBMovieSummary, TMDBPaginatedResponse } from "@/types/tmdb";

/**
 * Wraps TMDB's /discover/movie. This is the workhorse used by the Discover
 * page, the mood recommender, and the content-based recommendation engine to
 * pull real candidate movies matching a set of structured constraints.
 */
export async function discoverMovies(filters: DiscoverFilters): Promise<TMDBPaginatedResponse<TMDBMovieSummary>> {
  const params: Record<string, string | number | boolean | undefined> = {
    page: filters.page ?? 1,
    sort_by: filters.sortBy ?? "popularity.desc",
    include_adult: false,
    "vote_count.gte": filters.voteCountGte ?? 20,
  };
  if (filters.voteCountLte) params["vote_count.lte"] = filters.voteCountLte;

  if (filters.withoutGenreIds?.length) params.without_genres = filters.withoutGenreIds.join(",");
  if (filters.withoutKeywordIds?.length) params.without_keywords = filters.withoutKeywordIds.join(",");
  if (filters.releaseDateGte) params["primary_release_date.gte"] = filters.releaseDateGte;
  if (filters.originCountry) params.with_origin_country = filters.originCountry;
  if (filters.genreIds?.length) params.with_genres = filters.genreIds.join(",");
  if (filters.keywordIds?.length) params.with_keywords = filters.keywordIds.join(filters.matchAnyKeyword ? "|" : ",");
  if (filters.withCast?.length) params.with_cast = filters.withCast.join(",");
  if (filters.withCrew?.length) params.with_crew = filters.withCrew.join(",");
  if (filters.withPeople?.length) params.with_people = filters.withPeople.join(",");
  if (filters.releaseDateLte) params["primary_release_date.lte"] = filters.releaseDateLte;
  if (filters.year) params.primary_release_year = filters.year;
  if (filters.yearFrom) params["primary_release_date.gte"] = `${filters.yearFrom}-01-01`;
  if (filters.yearTo && !filters.releaseDateLte) params["primary_release_date.lte"] = `${filters.yearTo}-12-31`;
  if (filters.language) params.with_original_language = filters.language;
  if (filters.minRating) params["vote_average.gte"] = filters.minRating;
  if (filters.maxRating) params["vote_average.lte"] = filters.maxRating;
  if (filters.minRuntime) params["with_runtime.gte"] = filters.minRuntime;
  if (filters.maxRuntime) params["with_runtime.lte"] = filters.maxRuntime;
  if (filters.watchProviderIds?.length) {
    params.with_watch_providers = filters.watchProviderIds.join("|");
    params.watch_region = filters.watchRegion ?? "US";
  }

  return tmdbFetch<TMDBPaginatedResponse<TMDBMovieSummary>>("/discover/movie", params, 1800);
}

export async function getWatchProvidersList(watchRegion = "US") {
  return tmdbFetch<{ results: { provider_id: number; provider_name: string; logo_path: string }[] }>(
    "/watch/providers/movie",
    { watch_region: watchRegion },
    86400
  );
}
