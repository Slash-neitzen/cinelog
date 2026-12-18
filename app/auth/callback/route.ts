import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/lib/utils/safe-redirect";

// Where Supabase sends users back after Google sign-in, email
// confirmation and password-reset links.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const redirectTo = safeRedirectPath(searchParams.get("redirectTo"), "/onboarding");

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=link`);
  }

  let destination = redirectTo;
  try {
    const supabase = createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;

    // Brand-new accounts (first Google sign-in, just-confirmed email) finish
    // onboarding first -- except password-reset links, which go straight on.
    if (!redirectTo.startsWith("/reset-password") && data.user) {
      const { data: profile } = await supabase.from("profiles").select("onboarding_completed").eq("id", data.user.id).maybeSingle();
      if (profile && !profile.onboarding_completed) destination = "/onboarding";
    }
  } catch {
    return NextResponse.redirect(`${origin}/login?error=link`);
  }

  return NextResponse.redirect(`${origin}${destination}`);
}

export const dynamic = "force-dynamic";
