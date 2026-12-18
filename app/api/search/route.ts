import { NextResponse, type NextRequest } from "next/server";
import { searchMovies, searchPeople } from "@/lib/tmdb/search";
import { createClient } from "@/lib/supabase/server";
import { handleRouteError } from "@/lib/api/respond";
import { rateLimit } from "@/lib/utils/rate-limit";

export async function GET(request: NextRequest) {
  try {
    const ip = request.headers.get("x-forwarded-for") ?? "anon";
    const limited = rateLimit(`globalsearch:${ip}`, 40, 60_000);
    if (!limited.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

    const query = new URL(request.url).searchParams.get("q") ?? "";
    if (query.trim().length < 2) {
      return NextResponse.json({ movies: [], people: [], lists: [] });
    }

    const supabase = createClient();
    const [movies, people, listsRes] = await Promise.all([
      searchMovies(query).catch(() => ({ results: [] })),
      searchPeople(query).catch(() => ({ results: [] })),
      supabase
        .from("lists")
        .select("id, name, user_id, profiles(username)")
        .eq("visibility", "public")
        .ilike("name", `%${query}%`)
        .limit(5),
    ]);

    const lists = (listsRes.data ?? []).map((l: any) => ({
      id: l.id,
      name: l.name,
      owner_username: l.profiles?.username ?? "unknown",
    }));

    return NextResponse.json({
      movies: movies.results.slice(0, 8),
      people: people.results.slice(0, 5),
      lists,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
