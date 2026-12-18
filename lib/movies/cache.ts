import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TMDBMovieDetails, TMDBMovieSummary } from "@/types/tmdb";

/**
 * Builds a minimal, safe TMDBMovieSummary shape from an untrusted partial
 * payload sent by the client (e.g. the movie card the user clicked). This is
 * ONLY used to populate display metadata in the local cache table -- never
 * treated as authoritative, and never used for anything security-sensitive.
 */
export function partialToSummary(id: number, partial: Record<string, unknown> = {}): TMDBMovieSummary {
  return {
    id,
    title: typeof partial.title === "string" ? partial.title : "Untitled",
    poster_path: typeof partial.poster_path === "string" ? partial.poster_path : null,
    backdrop_path: typeof partial.backdrop_path === "string" ? partial.backdrop_path : null,
    release_date: typeof partial.release_date === "string" ? partial.release_date : "",
    vote_average: typeof partial.vote_average === "number" ? partial.vote_average : 0,
    vote_count: typeof partial.vote_count === "number" ? partial.vote_count : 0,
    popularity: typeof partial.popularity === "number" ? partial.popularity : 0,
    genre_ids: Array.isArray(partial.genre_ids) ? (partial.genre_ids as number[]) : [],
    overview: typeof partial.overview === "string" ? partial.overview : "",
    original_language: typeof partial.original_language === "string" ? partial.original_language : "en",
    adult: false,
  };
}

/**
 * Upserts minimal display metadata into the local `movies` cache table so
 * that ratings/reviews/watchlist/list rows can carry a valid foreign key
 * without CineLog owning a full mirror of TMDB. Safe to call redundantly --
 * it's a pure upsert keyed on tmdb_id.
 */
export async function cacheMovie(
  supabase: SupabaseClient,
  movie: TMDBMovieSummary | TMDBMovieDetails
) {
  const genres =
    "genres" in movie && movie.genres
      ? movie.genres
      : "genre_ids" in movie
      ? movie.genre_ids.map((id) => ({ id, name: "" }))
      : [];

  const runtime = "runtime" in movie ? movie.runtime ?? null : null;

  await supabase.from("movies").upsert(
    {
      tmdb_id: movie.id,
      title: movie.title,
      poster_path: movie.poster_path,
      backdrop_path: movie.backdrop_path,
      release_date: movie.release_date || null,
      runtime,
      overview: movie.overview,
      genres,
      vote_average: movie.vote_average,
      original_language: movie.original_language,
      cached_at: new Date().toISOString(),
    },
    { onConflict: "tmdb_id" }
  );
}

export async function cacheMovies(
  supabase: SupabaseClient,
  movies: (TMDBMovieSummary | TMDBMovieDetails)[]
) {
  if (movies.length === 0) return;
  const rows = movies.map((movie) => {
    const genres =
      "genres" in movie && movie.genres
        ? movie.genres
        : "genre_ids" in movie
        ? movie.genre_ids.map((id) => ({ id, name: "" }))
        : [];
    const runtime = "runtime" in movie ? movie.runtime ?? null : null;
    return {
      tmdb_id: movie.id,
      title: movie.title,
      poster_path: movie.poster_path,
      backdrop_path: movie.backdrop_path,
      release_date: movie.release_date || null,
      runtime,
      overview: movie.overview,
      genres,
      vote_average: movie.vote_average,
      original_language: movie.original_language,
      cached_at: new Date().toISOString(),
    };
  });
  await supabase.from("movies").upsert(rows, { onConflict: "tmdb_id" });
}
