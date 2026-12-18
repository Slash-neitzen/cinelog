import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getGenres, getMoviesByIds } from "@/lib/tmdb/movies";
import { cacheMovies } from "@/lib/movies/cache";
import { onboardingSchema } from "@/lib/validation";
import { handleRouteError, unauthorized, zodError } from "@/lib/api/respond";

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const json = await request.json();
    const parsed = onboardingSchema.safeParse(json);
    if (!parsed.success) return zodError(parsed.error);
    const { genreIds, favoriteMovieIds, username, fullName } = parsed.data;

    if (username !== undefined || fullName !== undefined) {
      const updates: Record<string, string> = {};
      if (username !== undefined) updates.username = username;
      if (fullName !== undefined) updates.full_name = fullName;
      const { error } = await supabase.from("profiles").update(updates).eq("id", user.id);
      if (error?.code === "23505") return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
      if (error) throw error;
    }

    const allGenres = await getGenres().catch(() => []);
    const genreNameById = new Map<number, string>(allGenres.map((g) => [g.id, g.name]));

    await supabase.from("favorite_genres").delete().eq("user_id", user.id);
    if (genreIds.length) {
      await supabase.from("favorite_genres").insert(
        genreIds.map((id) => ({ user_id: user.id, genre_id: id, genre_name: genreNameById.get(id) ?? String(id) }))
      );
    }

    if (favoriteMovieIds.length) {
      const movies = await getMoviesByIds(favoriteMovieIds);
      await cacheMovies(movies);
      await supabase.from("favorite_movies").delete().eq("user_id", user.id);
      await supabase.from("favorite_movies").insert(
        favoriteMovieIds.map((id, i) => ({ user_id: user.id, movie_id: id, position: i }))
      );
    }

    await supabase.from("profiles").update({ onboarding_completed: true }).eq("id", user.id);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
