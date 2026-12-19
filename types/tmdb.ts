// Minimal, hand-trimmed types for the subset of the TMDB API this app uses.
// See https://developer.themoviedb.org/reference for the full schema.

export interface TMDBGenre {
  id: number;
  name: string;
}

export interface TMDBMovieSummary {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count: number;
  popularity: number;
  genre_ids: number[];
  original_language: string;
  adult: boolean;
}

export interface TMDBCastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
  order: number;
}

export interface TMDBCrewMember {
  id: number;
  name: string;
  job: string;
  department: string;
  profile_path: string | null;
}

export interface TMDBCredits {
  cast: TMDBCastMember[];
  crew: TMDBCrewMember[];
}

export interface TMDBVideo {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official: boolean;
}

export interface TMDBWatchProviderEntry {
  provider_id: number;
  provider_name: string;
  logo_path: string;
  display_priority: number;
}

export interface TMDBWatchProviderRegion {
  link?: string;
  flatrate?: TMDBWatchProviderEntry[];
  rent?: TMDBWatchProviderEntry[];
  buy?: TMDBWatchProviderEntry[];
  ads?: TMDBWatchProviderEntry[];
}

export interface TMDBKeyword {
  id: number;
  name: string;
}

export interface TMDBProductionCompany {
  id: number;
  name: string;
  logo_path: string | null;
  origin_country: string;
}

export interface TMDBMovieDetails extends TMDBMovieSummary {
  genres: TMDBGenre[];
  runtime: number | null;
  tagline: string | null;
  status: string;
  budget: number;
  revenue: number;
  homepage: string | null;
  spoken_languages: { english_name: string; iso_639_1: string }[];
  production_companies: TMDBProductionCompany[];
  production_countries: { iso_3166_1: string; name: string }[];
  credits?: TMDBCredits;
  videos?: { results: TMDBVideo[] };
  keywords?: { keywords: TMDBKeyword[] };
  "watch/providers"?: { results: Record<string, TMDBWatchProviderRegion> };
  similar?: TMDBPaginatedResponse<TMDBMovieSummary>;
  recommendations?: TMDBPaginatedResponse<TMDBMovieSummary>;
  release_dates?: {
    results: { iso_3166_1: string; release_dates: { certification: string }[] }[];
  };
}

export interface TMDBPaginatedResponse<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface TMDBPersonSummary {
  id: number;
  name: string;
  profile_path: string | null;
  known_for_department: string;
  popularity: number;
  known_for: TMDBMovieSummary[];
}

export interface TMDBMultiSearchResult {
  id: number;
  media_type: "movie" | "tv" | "person";
  title?: string;
  name?: string;
  poster_path?: string | null;
  profile_path?: string | null;
  release_date?: string;
  overview?: string;
  known_for_department?: string;
}

export interface DiscoverFilters {
  genreIds?: number[];
  year?: number;
  yearFrom?: number;
  yearTo?: number;
  language?: string;
  minRating?: number;
  maxRating?: number;
  minRuntime?: number;
  maxRuntime?: number;
  watchProviderIds?: number[];
  watchRegion?: string;
  sortBy?: string;
  page?: number;
  keywordIds?: number[];
  /** Match movies with any of the keywords instead of all of them. */
  matchAnyKeyword?: boolean;
  withCast?: number[];
  withCrew?: number[];
  /** Cast or crew (TMDB with_people). */
  withPeople?: number[];
  /** Only films released on or before this date (YYYY-MM-DD). */
  releaseDateLte?: string;
  voteCountGte?: number;
  voteCountLte?: number;
  /** Leave out films in any of these genres. */
  withoutGenreIds?: number[];
  /** Leave out films with any of these keywords. */
  withoutKeywordIds?: number[];
  /** Only films released on or after this date (YYYY-MM-DD). */
  releaseDateGte?: string;
  /** ISO 3166-1 country the film was produced in, e.g. "KR". */
  originCountry?: string;
}
