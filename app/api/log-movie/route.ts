import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getMovieDetails } from "@/lib/tmdb/movies";
import { cacheMovie } from "@/lib/movies/cache";
import { logMovieSchema } from "@/lib/validation";
import { handleRouteError, unauthorized, zodError } from "@/lib/api/respond";

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const parsed = logMovieSchema.safeParse(await request.json());
    if (!parsed.success) return zodError(parsed.error);
    const { movieId, watchedDate, rating, reviewText, isRewatch, postAsReview } = parsed.data;

    const movie = await getMovieDetails(movieId).catch(() => null);
    if (movie) await cacheMovie(supabase, movie);

    const { error: historyError } = await supabase.from("watch_history").insert({
      user_id: user.id,
      movie_id: movieId,
      watched_date: watchedDate,
      is_rewatch: isRewatch,
      rating: rating ?? null,
      review_text: reviewText ?? null,
    });
    if (historyError) throw historyError;

    if (rating !== null && rating !== undefined) {
      await supabase.from("ratings").upsert({ user_id: user.id, movie_id: movieId, rating }, { onConflict: "user_id,movie_id" });
    }

    if (postAsReview && reviewText) {
      await supabase
        .from("reviews")
        .upsert({ user_id: user.id, movie_id: movieId, rating: rating ?? null, body: reviewText }, { onConflict: "user_id,movie_id" });
    }

    // Mark watched in the default watchlist if present, rather than removing it.
    const { data: watchlist } = await supabase.from("watchlists").select("id").eq("user_id", user.id).eq("name", "My Watchlist").maybeSingle();
    if (watchlist) {
      await supabase.from("watchlist_items").update({ watched: true }).eq("watchlist_id", watchlist.id).eq("movie_id", movieId);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
