import { NextResponse, type NextRequest } from "next/server";
import { searchMovies, searchPeople } from "@/lib/tmdb/search";
import { createClient } from "@/lib/supabase/server";
import { handleRouteError } from "@/lib/api/respond";
import { clientIp } from "@/lib/utils/client-ip";
import { rateLimit } from "@/lib/utils/rate-limit";

export async function GET(request: NextRequest) {
  try {
    const ip = clientIp(request);
    const limited = rateLimit(`globalsearch:${ip}`, 40, 60_000);
    if (!limited.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

    const query = (new URL(request.url).searchParams.get("q") ?? "").slice(0, 100);
    if (query.trim().length < 2) {
      return NextResponse.json({ movies: [], people: [], lists: [] });
    }

    const q = query.trim();
    // Escape LIKE wildcards so "100%" or "my_list" match literally.
    const likePattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    const [movies, people, listsRes] = await Promise.all([
      // Movies are the core of search: if TMDB fails, report the error
      // instead of pretending there were no matches.
      searchMovies(q),
      searchPeople(q).catch(() => ({ results: [] })),
      // Lists are a bonus: a database hiccup must not break movie search.
      (async () => {
        try {
          return await createClient()
            .from("lists")
            .select("id, name, user_id, profiles(username)")
            .eq("visibility", "public")
            .ilike("name", likePattern)
            .limit(5);
        } catch {
          return { data: [] };
        }
      })(),
    ]);

    const lists = (listsRes.data ?? []).map((l: any) => ({
      id: l.id,
      name: l.name,
      owner_username: l.profiles?.username ?? "unknown",
    }));

    return NextResponse.json({
      movies: movies.results.slice(0, 8),
      // Several people can share a name; keep the best-known one of each (TMDB returns them most popular first).
      people: people.results.filter((p, i, all) => all.findIndex((q) => q.name === p.name) === i).slice(0, 5),
      lists,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
