import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getMovieDetails } from "@/lib/tmdb/movies";
import type { TMDBMovieDetails, TMDBMovieSummary } from "@/types/tmdb";

/**
 * The `movies` table is a small local cache of TMDB metadata, so ratings,
 * reviews, watchlists and lists can reference a movie by foreign key.
 *
 * Writes go through the service-role client: regular users have read-only
 * access to this shared table (see the migration), so nobody can rename or
 * vandalise movies through the public API.
 *
 * Full details (from /movie/{id}) always overwrite the cached row. Partial
 * summaries (search results, movie cards) only fill in rows that don't exist
 * yet, so they never wipe a runtime or genre names a full fetch stored.
 */

/**
 * Builds a minimal TMDBMovieSummary from an untrusted partial payload sent
 * by the client. Only used as a last-resort fallback for display metadata.
 */
export function partialToSummary(id: number, partial: Record<string, unknown> = {}): TMDBMovieSummary {
  return {
    id,
    title: typeof partial.title === "string" && partial.title.trim() ? partial.title.slice(0, 300) : "Untitled",
    poster_path: typeof partial.poster_path === "string" ? partial.poster_path : null,
    backdrop_path: typeof partial.backdrop_path === "string" ? partial.backdrop_path : null,
    release_date: typeof partial.release_date === "string" ? partial.release_date : "",
    vote_average: typeof partial.vote_average === "number" ? partial.vote_average : 0,
    vote_count: typeof partial.vote_count === "number" ? partial.vote_count : 0,
    popularity: typeof partial.popularity === "number" ? partial.popularity : 0,
    genre_ids: Array.isArray(partial.genre_ids) ? (partial.genre_ids as unknown[]).filter((g): g is number => typeof g === "number") : [],
    overview: typeof partial.overview === "string" ? partial.overview.slice(0, 5000) : "",
    original_language: typeof partial.original_language === "string" ? partial.original_language : "en",
    adult: false,
  };
}

function isDetails(movie: TMDBMovieSummary | TMDBMovieDetails): movie is TMDBMovieDetails {
  return "genres" in movie && Array.isArray(movie.genres);
}

function toRow(movie: TMDBMovieSummary | TMDBMovieDetails) {
  return {
    tmdb_id: movie.id,
    title: movie.title,
    poster_path: movie.poster_path,
    backdrop_path: movie.backdrop_path,
    release_date: movie.release_date || null,
    runtime: isDetails(movie) ? movie.runtime ?? null : null,
    overview: movie.overview,
    genres: isDetails(movie) ? movie.genres : (movie.genre_ids ?? []).map((id) => ({ id, name: "" })),
    vote_average: movie.vote_average,
    original_language: movie.original_language,
    cached_at: new Date().toISOString(),
  };
}

export async function cacheMovies(movies: (TMDBMovieSummary | TMDBMovieDetails)[]) {
  if (movies.length === 0) return;
  const admin = createAdminClient();
  const full = movies.filter(isDetails).map(toRow);
  const partial = movies.filter((m) => !isDetails(m)).map(toRow);

  if (full.length) {
    const { error } = await admin.from("movies").upsert(full, { onConflict: "tmdb_id" });
    if (error) throw new Error(`Couldn't save movie details: ${error.message}`);
  }
  if (partial.length) {
    const { error } = await admin.from("movies").upsert(partial, { onConflict: "tmdb_id", ignoreDuplicates: true });
    if (error) throw new Error(`Couldn't save movie details: ${error.message}`);
  }
}

export async function cacheMovie(movie: TMDBMovieSummary | TMDBMovieDetails) {
  await cacheMovies([movie]);
}

/**
 * Makes sure the movie exists in the cache before a row references it.
 * Fetches full details from TMDB; if TMDB is unreachable, falls back to the
 * client-sent summary when one is given. Returns false if the movie can't be
 * found at all (e.g. an invalid id), so the caller can answer with a clear
 * error instead of a foreign-key failure.
 */
export async function ensureMovieCached(movieId: number, fallback?: Record<string, unknown>): Promise<boolean> {
  let details: TMDBMovieDetails | null = null;
  try {
    details = await getMovieDetails(movieId);
  } catch {
    details = null;
  }
  if (details) {
    await cacheMovie(details);
    return true;
  }
  if (fallback && typeof fallback === "object") {
    await cacheMovie(partialToSummary(movieId, fallback));
    return true;
  }
  return false;
}
