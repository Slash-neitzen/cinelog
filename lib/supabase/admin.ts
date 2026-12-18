import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { realEnv } from "@/lib/env";

/**
 * Service-role Supabase client. Bypasses Row Level Security -- NEVER import
 * this into client components, and only use it for operations that must
 * legitimately cross user boundaries (e.g. computing collaborative-filtering
 * candidates across many users' ratings, or trusted background jobs).
 * Every call site must independently enforce its own authorization.
 */
export function createAdminClient() {
  const url = realEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceKey = realEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !serviceKey) {
    throw new Error(
      "Supabase admin client is not configured. Set SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  return createSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
