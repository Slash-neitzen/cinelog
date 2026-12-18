import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { runMovieAssistant } from "@/lib/ai/assistant";
import { aiAssistantSchema } from "@/lib/validation";
import { handleRouteError, zodError } from "@/lib/api/respond";
import { rateLimit } from "@/lib/utils/rate-limit";
import { clientIp } from "@/lib/utils/client-ip";

/** Movie assistant. Open to everyone; signed-in members also get films they've watched left out. */
export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const ip = clientIp(request);
    const limited = user ? rateLimit(`ai-assistant:${user.id}`, 20, 60_000) : rateLimit(`ai-assistant-ip:${ip}`, 10, 60_000);
    if (!limited.ok) {
      return NextResponse.json({ error: "You're sending messages too quickly. Try again in a minute." }, { status: 429 });
    }

    const parsed = aiAssistantSchema.safeParse(await request.json());
    if (!parsed.success) return zodError(parsed.error);

    let excludeIds: number[] = [];
    if (user) {
      const { data: watched } = await supabase.from("watch_history").select("movie_id").eq("user_id", user.id);
      excludeIds = (watched ?? []).map((w) => w.movie_id);
    }

    const result = await runMovieAssistant(parsed.data.message, excludeIds, parsed.data.context);

    if (user && result.movies.length) {
      await supabase
        .from("recommendation_events")
        .insert(result.movies.map((m) => ({ user_id: user.id, movie_id: m.id, source: "ai_chat", action: "shown" })));
    }

    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
