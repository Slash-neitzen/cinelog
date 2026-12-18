import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { runMovieAssistant } from "@/lib/ai/assistant";
import { aiAssistantSchema } from "@/lib/validation";
import { handleRouteError, unauthorized, zodError } from "@/lib/api/respond";
import { rateLimit } from "@/lib/utils/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const limited = rateLimit(`ai-assistant:${user.id}`, 15, 60_000);
    if (!limited.ok) {
      return NextResponse.json({ error: "You're sending messages too quickly. Try again in a minute." }, { status: 429 });
    }

    const parsed = aiAssistantSchema.safeParse(await request.json());
    if (!parsed.success) return zodError(parsed.error);

    const { data: watched } = await supabase.from("watch_history").select("movie_id").eq("user_id", user.id);
    const excludeIds = (watched ?? []).map((w) => w.movie_id);

    const result = await runMovieAssistant(parsed.data.message, excludeIds);

    await Promise.all(
      result.movies.map((m) =>
        supabase.from("recommendation_events").insert({ user_id: user.id, movie_id: m.id, source: "ai_chat", action: "shown" })
      )
    );

    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
