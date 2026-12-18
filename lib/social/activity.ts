import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface ActivityEvent {
  id: string;
  type: "watched" | "reviewed" | "watchlist_add";
  createdAt: string;
  user: { id: string; username: string; full_name: string; avatar_url: string | null };
  movie: { id: number; title: string; poster_path: string | null };
  rating?: number | null;
  reviewExcerpt?: string;
}

/**
 * Builds an activity feed from real watch_history / reviews / watchlist_items
 * rows for a given set of user ids (typically "who I follow", or "myself").
 */
export async function getActivityFeed(
  supabase: SupabaseClient,
  userIds: string[],
  limit = 20
): Promise<ActivityEvent[]> {
  if (userIds.length === 0) return [];

  const [{ data: watches }, { data: reviews }, { data: watchlistAdds }] = await Promise.all([
    supabase
      .from("watch_history")
      .select("id, created_at, user_id, movie_id, profiles(id, username, full_name, avatar_url), movies(tmdb_id, title, poster_path), rating")
      .in("user_id", userIds)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("reviews")
      .select("id, created_at, user_id, movie_id, body, rating, profiles(id, username, full_name, avatar_url), movies(tmdb_id, title, poster_path)")
      .in("user_id", userIds)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("watchlist_items")
      .select("id, added_at, movie_id, movies(tmdb_id, title, poster_path), watchlists(user_id, profiles(id, username, full_name, avatar_url))")
      .order("added_at", { ascending: false })
      .limit(limit * 2),
  ]);

  const events: ActivityEvent[] = [];

  for (const w of watches ?? []) {
    const profile = Array.isArray(w.profiles) ? w.profiles[0] : w.profiles;
    const movie = Array.isArray(w.movies) ? w.movies[0] : w.movies;
    if (!profile || !movie) continue;
    events.push({
      id: `watch-${w.id}`,
      type: "watched",
      createdAt: w.created_at,
      user: profile as any,
      movie: { id: movie.tmdb_id, title: movie.title, poster_path: movie.poster_path },
      rating: w.rating,
    });
  }

  for (const r of reviews ?? []) {
    const profile = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
    const movie = Array.isArray(r.movies) ? r.movies[0] : r.movies;
    if (!profile || !movie) continue;
    events.push({
      id: `review-${r.id}`,
      type: "reviewed",
      createdAt: r.created_at,
      user: profile as any,
      movie: { id: movie.tmdb_id, title: movie.title, poster_path: movie.poster_path },
      rating: r.rating,
      reviewExcerpt: r.body?.slice(0, 140),
    });
  }

  for (const a of watchlistAdds ?? []) {
    const watchlist = Array.isArray(a.watchlists) ? a.watchlists[0] : a.watchlists;
    const profile = watchlist ? (Array.isArray(watchlist.profiles) ? watchlist.profiles[0] : watchlist.profiles) : null;
    const movie = Array.isArray(a.movies) ? a.movies[0] : a.movies;
    if (!profile || !movie || !watchlist || !userIds.includes(watchlist.user_id)) continue;
    events.push({
      id: `wl-${a.id}`,
      type: "watchlist_add",
      createdAt: a.added_at,
      user: profile as any,
      movie: { id: movie.tmdb_id, title: movie.title, poster_path: movie.poster_path },
    });
  }

  return events.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, limit);
}
