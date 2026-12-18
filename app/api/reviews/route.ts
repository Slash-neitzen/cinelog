import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getMovieDetails } from "@/lib/tmdb/movies";
import { cacheMovie } from "@/lib/movies/cache";
import { reviewSchema } from "@/lib/validation";
import { handleRouteError, unauthorized, zodError } from "@/lib/api/respond";
import { rateLimit } from "@/lib/utils/rate-limit";

const BLOCKED_PATTERNS = [/\b(viagra|porn|xxx)\b/i, /https?:\/\/\S+\.(ru|top|xyz)\b/i];

function moderate(body: string): boolean {
  return BLOCKED_PATTERNS.some((re) => re.test(body));
}

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { searchParams } = new URL(request.url);
    const movieId = searchParams.get("movieId");
    const username = searchParams.get("username");

    let query = supabase
      .from("reviews")
      .select("*, profiles(username, full_name, avatar_url), likes(count), comments(count)")
      .eq("is_flagged", false)
      .order("created_at", { ascending: false });

    if (movieId) query = query.eq("movie_id", Number(movieId));
    if (username) {
      const { data: profile } = await supabase.from("profiles").select("id").eq("username", username).maybeSingle();
      if (!profile) return NextResponse.json({ reviews: [] });
      query = query.eq("user_id", profile.id);
    }

    const { data, error } = await query.limit(50);
    if (error) throw error;
    return NextResponse.json({ reviews: data ?? [] });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const limited = rateLimit(`review:${user.id}`, 10, 60_000);
    if (!limited.ok) return NextResponse.json({ error: "Slow down a little before posting again." }, { status: 429 });

    const parsed = reviewSchema.safeParse(await request.json());
    if (!parsed.success) return zodError(parsed.error);
    const { movieId, rating, body } = parsed.data;

    if (moderate(body)) {
      return NextResponse.json({ error: "Your review couldn't be posted -- it looks like spam." }, { status: 422 });
    }

    const movie = await getMovieDetails(movieId).catch(() => null);
    if (movie) await cacheMovie(supabase, movie);

    if (rating !== null && rating !== undefined) {
      await supabase.from("ratings").upsert({ user_id: user.id, movie_id: movieId, rating }, { onConflict: "user_id,movie_id" });
    }

    const { data, error } = await supabase
      .from("reviews")
      .upsert({ user_id: user.id, movie_id: movieId, rating: rating ?? null, body }, { onConflict: "user_id,movie_id" })
      .select()
      .single();
    if (error) throw error;

    return NextResponse.json({ review: data });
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

    const { reviewId } = await request.json();
    const { error } = await supabase.from("reviews").delete().eq("id", reviewId).eq("user_id", user.id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
