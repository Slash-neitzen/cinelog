import { NextResponse, type NextRequest } from "next/server";
import { searchMovies } from "@/lib/tmdb/search";
import { handleRouteError } from "@/lib/api/respond";
import { clientIp } from "@/lib/utils/client-ip";
import { rateLimit } from "@/lib/utils/rate-limit";

export async function GET(request: NextRequest) {
  try {
    const ip = clientIp(request);
    const limited = rateLimit(`search:${ip}`, 30, 60_000);
    if (!limited.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") ?? "";
    const page = Number(searchParams.get("page") ?? "1");
    const results = await searchMovies(query, page);
    return NextResponse.json(results);
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
