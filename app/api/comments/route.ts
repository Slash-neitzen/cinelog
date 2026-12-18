import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { commentSchema } from "@/lib/validation";
import { handleRouteError, unauthorized, zodError } from "@/lib/api/respond";
import { rateLimit } from "@/lib/utils/rate-limit";

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const reviewId = new URL(request.url).searchParams.get("reviewId");
    if (!reviewId) return NextResponse.json({ error: "reviewId required" }, { status: 400 });
    const { data, error } = await supabase
      .from("comments")
      .select("*, profiles(username, avatar_url)")
      .eq("review_id", reviewId)
      .eq("is_flagged", false)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return NextResponse.json({ comments: data ?? [] });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const limited = rateLimit(`comment:${user.id}`, 20, 60_000);
    if (!limited.ok) return NextResponse.json({ error: "Too many comments -- slow down." }, { status: 429 });

    const parsed = commentSchema.safeParse(await request.json());
    if (!parsed.success) return zodError(parsed.error);

    const { data, error } = await supabase
      .from("comments")
      .insert({ review_id: parsed.data.reviewId, user_id: user.id, body: parsed.data.body })
      .select("*, profiles(username, avatar_url)")
      .single();
    if (error) throw error;

    return NextResponse.json({ comment: data });
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
