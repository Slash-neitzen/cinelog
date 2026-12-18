import { NextResponse, type NextRequest } from "next/server";
import { discoverMovies } from "@/lib/tmdb/discover";
import { discoverFiltersFromParams } from "@/lib/tmdb/discover-params";
import { searchMovies } from "@/lib/tmdb/search";
import { handleRouteError } from "@/lib/api/respond";
import { rateLimit } from "@/lib/utils/rate-limit";
import { clientIp } from "@/lib/utils/client-ip";

// "Load more" on the Discover page.
export async function GET(request: NextRequest) {
  try {
    const limited = rateLimit(`discover:${clientIp(request)}`, 60, 60_000);
    if (!limited.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

    const sp = new URL(request.url).searchParams;
    const q = (sp.get("q") ?? "").trim();
    // TMDB only serves pages 1-500.
    const page = Math.min(Math.max(Math.floor(Number(sp.get("page")) || 1), 1), 500);

    if (q) {
      return NextResponse.json(await searchMovies(q, page));
    }
    return NextResponse.json(await discoverMovies(discoverFiltersFromParams((k) => sp.get(k), page)));
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
