"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { safeRedirectPath } from "@/lib/utils/safe-redirect";

/**
 * Which sign-in methods are switched on in Supabase. Asking first lets us show
 * a friendly message instead of sending people to Supabase's raw error page
 * when, say, Google sign-in hasn't been configured yet.
 */
export async function getEnabledProviders(): Promise<{ google: boolean; phone: boolean }> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return { google: false, phone: false };
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
    if (!res.ok) throw new Error();
    const data = await res.json();
    return { google: !!data.external?.google, phone: !!data.external?.phone };
  } catch {
    // If we can't tell, let the attempt go ahead and surface its own error.
    return { google: true, phone: true };
  }
}

/** Where to go after signing in: onboarding for brand-new accounts, otherwise the requested page. */
export async function destinationAfterSignIn(supabase: SupabaseClient, redirectTo: string | null | undefined): Promise<string> {
  const target = safeRedirectPath(redirectTo);
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return target;
    const { data } = await supabase.from("profiles").select("onboarding_completed").eq("id", user.id).maybeSingle();
    return data && !data.onboarding_completed ? "/onboarding" : target;
  } catch {
    return target;
  }
}

/**
 * Start Google sign-in (also creates the account the first time). Returns an
 * error message, or null when the browser is on its way to Google.
 */
export async function startGoogleSignIn(supabase: SupabaseClient, redirectTo: string | null | undefined): Promise<string | null> {
  const { google } = await getEnabledProviders();
  if (!google) return "Google sign-in isn't set up yet. Please use email or phone for now.";
  const next = encodeURIComponent(safeRedirectPath(redirectTo));
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/auth/callback?redirectTo=${next}`,
      // Let people pick which Google account to use.
      queryParams: { prompt: "select_account" },
    },
  });
  return error ? "Google sign-in isn't available right now. Please try again." : null;
}
