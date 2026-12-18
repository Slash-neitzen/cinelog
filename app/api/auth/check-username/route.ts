import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { usernameSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const username = new URL(request.url).searchParams.get("username") ?? "";
  const parsed = usernameSchema.safeParse(username);
  if (!parsed.success) {
    return NextResponse.json({ available: false, reason: parsed.error.issues[0]?.message ?? "Invalid username" });
  }
  try {
    const supabase = createAdminClient();
    const { data } = await supabase.from("profiles").select("id").eq("username", username.toLowerCase()).maybeSingle();
    return NextResponse.json({ available: !data });
  } catch {
    // Supabase not configured yet in local dev -- don't block the UI.
    return NextResponse.json({ available: true });
  }
}

export const dynamic = "force-dynamic";
