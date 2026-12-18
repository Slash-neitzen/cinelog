import { NextResponse, type NextRequest } from "next/server";
import { getSimilarMovies } from "@/lib/tmdb/movies";
import { handleRouteError, jsonError } from "@/lib/api/respond";

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = Number(params.id);
    if (!Number.isFinite(id)) return jsonError("Invalid movie id");
    const page = Number(new URL(request.url).searchParams.get("page") ?? "1");
    const results = await getSimilarMovies(id, page);
    return NextResponse.json(results);
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
