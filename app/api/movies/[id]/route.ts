import { NextResponse, type NextRequest } from "next/server";
import { getMovieDetails } from "@/lib/tmdb/movies";
import { handleRouteError, jsonError } from "@/lib/api/respond";
import { TMDBError } from "@/lib/tmdb/client";

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = Number(params.id);
    if (!Number.isFinite(id)) return jsonError("Invalid movie id");
    const movie = await getMovieDetails(id);
    return NextResponse.json(movie);
  } catch (err) {
    if (err instanceof TMDBError && err.status === 404) return jsonError("Movie not found", 404);
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
