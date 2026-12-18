import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getMovieDetails } from "@/lib/tmdb/movies";
import { cacheMovie } from "@/lib/movies/cache";
import { ratingSchema } from "@/lib/validation";
import { handleRouteError, unauthorized, zodError } from "@/lib/api/respond";

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const parsed = ratingSchema.safeParse(await request.json());
    if (!parsed.success) return zodError(parsed.error);
    const { movieId, rating } = parsed.data;

    const movie = await getMovieDetails(movieId).catch(() => null);
    if (movie) await cacheMovie(supabase, movie);

    const { error } = await supabase
      .from("ratings")
      .upsert({ user_id: user.id, movie_id: movieId, rating }, { onConflict: "user_id,movie_id" });
    if (error) throw error;

    await supabase.from("recommendation_events").insert({ user_id: user.id, movie_id: movieId, source: "for_you", action: "rated" });

    return NextResponse.json({ ok: true, rating });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { movieId } = await request.json();
    if (typeof movieId !== "number") return NextResponse.json({ error: "movieId required" }, { status: 400 });

    const { error } = await supabase.from("ratings").delete().eq("user_id", user.id).eq("movie_id", movieId);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
