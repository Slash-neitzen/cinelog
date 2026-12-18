import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { realEnv } from "@/lib/env";

/**
 * Server-side Supabase client (Server Components, Route Handlers, Server
 * Actions). Respects the signed-in user's session via cookies and is subject
 * to Row Level Security -- this is the client almost everything should use.
 */
export function createClient() {
  const cookieStore = cookies();
  const url = realEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = realEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!url || !key) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }

  return createServerClient(url, key, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value;
      },
      set(name: string, value: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value, ...options });
        } catch {
          // Called from a Server Component with no request context to
          // mutate -- safe to ignore because middleware refreshes sessions.
        }
      },
      remove(name: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value: "", ...options });
        } catch {
          // See above.
        }
      },
    },
  });
}
