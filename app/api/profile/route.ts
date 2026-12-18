import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { profileUpdateSchema } from "@/lib/validation";
import { handleRouteError, unauthorized, zodError } from "@/lib/api/respond";

export async function PATCH(request: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const parsed = profileUpdateSchema.safeParse(await request.json());
    if (!parsed.success) return zodError(parsed.error);

    const updates: Record<string, unknown> = {};
    if (parsed.data.fullName !== undefined) updates.full_name = parsed.data.fullName;
    if (parsed.data.bio !== undefined) updates.bio = parsed.data.bio;
    if (parsed.data.avatarUrl !== undefined) updates.avatar_url = parsed.data.avatarUrl;

    const { data, error } = await supabase.from("profiles").update(updates).eq("id", user.id).select().single();
    if (error) throw error;

    return NextResponse.json({ profile: data });
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
