import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ensureMovieCached } from "@/lib/movies/cache";
import { watchlistItemSchema } from "@/lib/validation";
import { handleRouteError, unauthorized, zodError } from "@/lib/api/respond";

async function getOrCreateWatchlistId(supabase: ReturnType<typeof createClient>, userId: string) {
  const { data } = await supabase.from("watchlists").select("id").eq("user_id", userId).eq("name", "My Watchlist").maybeSingle();
  if (data) return data.id as string;
  const { data: created, error } = await supabase
    .from("watchlists")
    .insert({ user_id: userId, name: "My Watchlist" })
    .select("id")
    .single();
  if (error) throw error;
  return created.id as string;
}

export async function GET() {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const watchlistId = await getOrCreateWatchlistId(supabase, user.id);
    const { data: items } = await supabase
      .from("watchlist_items")
      .select("movie_id, added_at, watched, movies(*)")
      .eq("watchlist_id", watchlistId)
      .order("added_at", { ascending: false });

    return NextResponse.json({ items: items ?? [] });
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

    const body = await request.json();
    const parsed = watchlistItemSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);

    if (!(await ensureMovieCached(parsed.data.movieId, body.movie))) return NextResponse.json({ error: "We couldn't find that movie. Please try again." }, { status: 404 });

    const watchlistId = await getOrCreateWatchlistId(supabase, user.id);
    const { error } = await supabase
      .from("watchlist_items")
      .upsert({ watchlist_id: watchlistId, movie_id: parsed.data.movieId }, { onConflict: "watchlist_id,movie_id" });
    if (error) throw error;

    await supabase.from("recommendation_events").insert({
      user_id: user.id,
      movie_id: parsed.data.movieId,
      source: "for_you",
      action: "added_watchlist",
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { movieId, watched } = await request.json();
    if (typeof movieId !== "number" || typeof watched !== "boolean") {
      return NextResponse.json({ error: "movieId and watched required" }, { status: 400 });
    }

    const watchlistId = await getOrCreateWatchlistId(supabase, user.id);
    const { error } = await supabase.from("watchlist_items").update({ watched }).eq("watchlist_id", watchlistId).eq("movie_id", movieId);
    if (error) throw error;

    return NextResponse.json({ ok: true });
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

    const body = await request.json();
    const parsed = watchlistItemSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);

    const watchlistId = await getOrCreateWatchlistId(supabase, user.id);
    const { error } = await supabase
      .from("watchlist_items")
      .delete()
      .eq("watchlist_id", watchlistId)
      .eq("movie_id", parsed.data.movieId);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
