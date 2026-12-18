import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { handleRouteError, unauthorized } from "@/lib/api/respond";

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { reviewId } = await request.json();
    if (!reviewId) return NextResponse.json({ error: "reviewId required" }, { status: 400 });

    const { error } = await supabase.from("likes").upsert({ user_id: user.id, review_id: reviewId }, { onConflict: "user_id,review_id", ignoreDuplicates: true });
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { reviewId } = await request.json();
    const { error } = await supabase.from("likes").delete().eq("user_id", user.id).eq("review_id", reviewId);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
