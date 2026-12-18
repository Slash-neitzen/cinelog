import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/lib/utils/safe-redirect";

// Where Supabase sends users back after Google/GitHub sign-in, email
// confirmation and password-reset links.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const redirectTo = safeRedirectPath(searchParams.get("redirectTo"), "/onboarding");

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=link`);
  }

  try {
    const { error } = await createClient().auth.exchangeCodeForSession(code);
    if (error) throw error;
  } catch {
    return NextResponse.redirect(`${origin}/login?error=link`);
  }

  return NextResponse.redirect(`${origin}${redirectTo}`);
}

export const dynamic = "force-dynamic";
