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

    const { followingId } = await request.json();
    if (!followingId || followingId === user.id) return NextResponse.json({ error: "Invalid target" }, { status: 400 });

    const { error } = await supabase.from("follows").upsert({ follower_id: user.id, following_id: followingId }, { onConflict: "follower_id,following_id", ignoreDuplicates: true });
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

    const { followingId } = await request.json();
    const { error } = await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", followingId);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
