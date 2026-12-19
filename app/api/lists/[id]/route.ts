import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listCreateSchema } from "@/lib/validation";
import { handleRouteError, jsonError, unauthorized, zodError } from "@/lib/api/respond";

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = createClient();
    const { data: list, error } = await supabase
      .from("lists")
      .select("*, profiles(username, avatar_url), list_items(*, movies(*))")
      .eq("id", params.id)
      .single();
    if (error || !list) return NextResponse.json({ error: "List not found" }, { status: 404 });

    if (list.visibility === "private") {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || user.id !== list.user_id) return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({ list });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const parsed = listCreateSchema.partial().safeParse(await request.json());
    if (!parsed.success) return zodError(parsed.error);

    const { data, error } = await supabase
      .from("lists")
      .update({
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.visibility !== undefined ? { visibility: parsed.data.visibility } : {}),
        ...(parsed.data.coverImageUrl !== undefined ? { cover_image_url: parsed.data.coverImageUrl } : {}),
      })
      .eq("id", params.id)
      .eq("user_id", user.id)
      .select()
      .maybeSingle();
    if (error) throw error;
    // Not found, or someone else's list (row-level security hides it either way).
    if (!data) return jsonError("List not found", 404);

    return NextResponse.json({ list: data });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return unauthorized();

    const { data, error } = await supabase.from("lists").delete().eq("id", params.id).eq("user_id", user.id).select("id");
    if (error) throw error;
    if (!data?.length) return jsonError("List not found", 404);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}

export const dynamic = "force-dynamic";
