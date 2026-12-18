import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listCreateSchema } from "@/lib/validation";
import { handleRouteError, unauthorized, zodError } from "@/lib/api/respond";

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const username = new URL(request.url).searchParams.get("username");
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let query = supabase.from("lists").select("*, profiles(username, avatar_url), list_items(count)").order("updated_at", { ascending: false });

    if (username) {
      const { data: profile } = await supabase.from("profiles").select("id").eq("username", username).maybeSingle();
      if (!profile) return NextResponse.json({ lists: [] });
      query = query.eq("user_id", profile.id);
    } else if (user) {
      query = query.eq("user_id", user.id);
    } else {
      query = query.eq("visibility", "public");
    }

    const { data, error } = await query.limit(50);
    if (error) throw error;
    return NextResponse.json({ lists: data ?? [] });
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

    const parsed = listCreateSchema.safeParse(await request.json());
    if (!parsed.success) return zodError(parsed.error);

    const { data, error } = await supabase
      .from("lists")
      .insert({
        user_id: user.id,
        name: parsed.data.name,
        description: parsed.data.description,
        visibility: parsed.data.visibility,
        cover_image_url: parsed.data.coverImageUrl ?? null,
      })
      .select()
      .single();
    if (error) throw error;

    return NextResponse.json({ list: data });
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
