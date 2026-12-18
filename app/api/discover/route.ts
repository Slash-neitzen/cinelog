import { NextResponse, type NextRequest } from "next/server";
import { discoverMovies } from "@/lib/tmdb/discover";
import { searchMovies } from "@/lib/tmdb/search";
import { handleRouteError } from "@/lib/api/respond";
import { rateLimit } from "@/lib/utils/rate-limit";

export async function GET(request: NextRequest) {
  try {
    const ip = request.headers.get("x-forwarded-for") ?? "anon";
    const limited = rateLimit(`discover:${ip}`, 60, 60_000);
    if (!limited.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

    const sp = new URL(request.url).searchParams;
    const q = sp.get("q") ?? "";
    const page = Number(sp.get("page") ?? "1");

    if (q.trim()) {
      const results = await searchMovies(q, page);
      return NextResponse.json(results);
    }

    const genre = sp.get("genre");
    const year = sp.get("year");
    const language = sp.get("language");
    const rating = sp.get("rating");
    const runtime = sp.get("runtime");
    const sort = sp.get("sort");

    const sortMap: Record<string, string> = {
      trending: "popularity.desc",
      popular: "popularity.desc",
      now_playing: "primary_release_date.desc",
      top_rated: "vote_average.desc",
      newest: "primary_release_date.desc",
      rating: "vote_average.desc",
      title: "original_title.asc",
    };

    const runtimeMap: Record<string, [number | undefined, number | undefined]> = {
      short: [undefined, 90],
      medium: [90, 150],
      long: [150, undefined],
    };
    const [minRuntime, maxRuntime] = runtime ? runtimeMap[runtime] ?? [undefined, undefined] : [undefined, undefined];

    const results = await discoverMovies({
      genreIds: genre ? [Number(genre)] : undefined,
      year: year ? Number(year) : undefined,
      language: language || undefined,
      minRating: rating ? Number(rating) : undefined,
      minRuntime,
      maxRuntime,
      sortBy: sort ? sortMap[sort] ?? sort : "popularity.desc",
      page,
    });
    return NextResponse.json(results);
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
