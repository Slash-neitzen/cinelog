import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export interface SessionData {
  userId: string;
  email: string | null;
  profile: Profile | null;
}

/**
 * Resolves the current authenticated user + their profile row, for use in
 * Server Components and Route Handlers. Returns null when signed out.
 */
export async function getSession(): Promise<SessionData | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();

  return { userId: user.id, email: user.email ?? null, profile: (profile as Profile) ?? null };
}

export async function requireSession(): Promise<SessionData> {
  const session = await getSession();
  if (!session) {
    throw new Error("UNAUTHENTICATED");
  }
  return session;
}
