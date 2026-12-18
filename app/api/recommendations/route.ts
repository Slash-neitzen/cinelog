import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getRecommendations } from "@/lib/recommendations/engine";
import type { RecommendationMode } from "@/lib/recommendations/types";
import { handleRouteError, unauthorized } from "@/lib/api/respond";

const VALID_MODES: RecommendationMode[] = [
  "for_you",
  "similar_taste",
  "taste",
  "hidden_gems",
  "because_you_watched",
  "same_director",
  "same_actor",
  "similar_themes",
  "new_releases",
];

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") as RecommendationMode | null;
    if (!mode || !VALID_MODES.includes(mode)) {
      return NextResponse.json({ error: `mode must be one of ${VALID_MODES.join(", ")}` }, { status: 400 });
    }
    const referenceMovieId = searchParams.get("movieId") ? Number(searchParams.get("movieId")) : undefined;
    const page = searchParams.get("page") ? Number(searchParams.get("page")) : undefined;

    const result = await getRecommendations(supabase, user.id, mode, { referenceMovieId, page });

    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
