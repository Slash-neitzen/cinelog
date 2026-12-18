"use client";

import { createBrowserClient } from "@supabase/ssr";
import { realEnv } from "@/lib/env";

/**
 * Browser-side Supabase client. Uses the public anon key only -- safe to
 * ship to the client. All privileged operations happen in server code using
 * lib/supabase/admin.ts instead.
 */
export function createClient() {
  const url = realEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = realEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!url || !key) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }
  return createBrowserClient(url, key);
}
