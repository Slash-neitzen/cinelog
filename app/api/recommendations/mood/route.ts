import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getRecommendations } from "@/lib/recommendations/engine";
import { moodRecommendationSchema } from "@/lib/validation";
import { handleRouteError, unauthorized, zodError } from "@/lib/api/respond";

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const parsed = moodRecommendationSchema.safeParse(await request.json());
    if (!parsed.success) return zodError(parsed.error);
    const { mood, genre, maxRuntime, language, yearFrom, yearTo, watchProviderIds } = parsed.data;

    const result = await getRecommendations(supabase, user.id, "mood", {
      mood,
      filters: {
        genre: genre ?? undefined,
        maxRuntime: maxRuntime ?? undefined,
        language: language ?? undefined,
        yearFrom: yearFrom ?? undefined,
        yearTo: yearTo ?? undefined,
        watchProviderIds: watchProviderIds ?? undefined,
      },
    });

    const { data: existingPrefs } = await supabase.from("user_preferences").select("mood_history").eq("user_id", user.id).maybeSingle();
    const history = Array.isArray(existingPrefs?.mood_history) ? existingPrefs.mood_history : [];
    const nextHistory = [...history, { mood, at: new Date().toISOString() }].slice(-20);

    await supabase
      .from("user_preferences")
      .upsert(
        { user_id: user.id, last_mood: mood, mood_history: nextHistory, updated_at: new Date().toISOString() },
        { onConflict: "user_id" }
      );

    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
