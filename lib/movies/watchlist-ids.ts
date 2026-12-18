import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function getUserWatchlistIds(supabase: SupabaseClient, userId: string): Promise<Set<number>> {
  const { data: watchlist } = await supabase.from("watchlists").select("id").eq("user_id", userId).eq("name", "My Watchlist").maybeSingle();
  if (!watchlist) return new Set();
  const { data: items } = await supabase.from("watchlist_items").select("movie_id").eq("watchlist_id", watchlist.id);
  return new Set((items ?? []).map((i) => i.movie_id));
}
