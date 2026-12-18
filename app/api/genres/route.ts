import { NextResponse } from "next/server";
import { getGenres } from "@/lib/tmdb/movies";
import { handleRouteError } from "@/lib/api/respond";

export async function GET() {
  try {
    const genres = await getGenres();
    return NextResponse.json({ genres });
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
