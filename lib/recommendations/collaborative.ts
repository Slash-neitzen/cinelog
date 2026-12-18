import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Phase 3 (hybrid): once enough users exist, find people whose highly-rated
 * movies overlap with the current user's, then surface movies they loved
 * that the current user hasn't seen yet. Degrades gracefully to an empty
 * result (never an error) when the user base is too small -- the caller
 * blends this with content-based results either way.
 */
export async function getCollaborativeCandidates(
  supabase: SupabaseClient,
  userId: string,
  likedMovieIds: number[],
  excludeIds: number[],
  limit = 20
): Promise<{ movieId: number; supporters: number }[]> {
  if (likedMovieIds.length === 0) return [];

  const { data: overlapping } = await supabase
    .from("ratings")
    .select("user_id, movie_id, rating")
    .in("movie_id", likedMovieIds)
    .gte("rating", 4)
    .neq("user_id", userId)
    .limit(2000);

  if (!overlapping || overlapping.length === 0) return [];

  const similarUserScores = new Map<string, number>();
  for (const row of overlapping) {
    similarUserScores.set(row.user_id, (similarUserScores.get(row.user_id) ?? 0) + 1);
  }

  const similarUserIds = Array.from(similarUserScores.entries())
    .filter(([, overlap]) => overlap >= 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 50)
    .map(([id]) => id);

  if (similarUserIds.length === 0) return [];

  const exclude = new Set([...excludeIds, ...likedMovieIds]);
  const { data: theirLikes } = await supabase
    .from("ratings")
    .select("movie_id, rating, user_id")
    .in("user_id", similarUserIds)
    .gte("rating", 4)
    .limit(5000);

  const support = new Map<number, number>();
  for (const row of theirLikes ?? []) {
    if (exclude.has(row.movie_id)) continue;
    const weight = similarUserScores.get(row.user_id) ?? 1;
    support.set(row.movie_id, (support.get(row.movie_id) ?? 0) + weight);
  }

  return Array.from(support.entries())
    .map(([movieId, supporters]) => ({ movieId, supporters }))
    .sort((a, b) => b.supporters - a.supporters)
    .slice(0, limit);
}
