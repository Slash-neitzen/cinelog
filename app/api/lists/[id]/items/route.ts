import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getMovieDetails } from "@/lib/tmdb/movies";
import { cacheMovie } from "@/lib/movies/cache";
import { handleRouteError, unauthorized } from "@/lib/api/respond";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { movieId, note } = await request.json();
    if (typeof movieId !== "number") return NextResponse.json({ error: "movieId required" }, { status: 400 });

    const { data: list } = await supabase.from("lists").select("user_id").eq("id", params.id).single();
    if (!list || list.user_id !== user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const movie = await getMovieDetails(movieId).catch(() => null);
    if (movie) await cacheMovie(supabase, movie);

    const { count } = await supabase.from("list_items").select("id", { count: "exact", head: true }).eq("list_id", params.id);

    const { error } = await supabase
      .from("list_items")
      .upsert({ list_id: params.id, movie_id: movieId, position: count ?? 0, note: note ?? null }, { onConflict: "list_id,movie_id" });
    if (error) throw error;

    await supabase.from("lists").update({ updated_at: new Date().toISOString() }).eq("id", params.id);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { movieId } = await request.json();

    const { data: list } = await supabase.from("lists").select("user_id").eq("id", params.id).single();
    if (!list || list.user_id !== user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const { error } = await supabase.from("list_items").delete().eq("list_id", params.id).eq("movie_id", movieId);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
