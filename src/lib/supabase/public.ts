import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Anonymous, cookie-less client for public data. Safe to use inside
 * "use cache" functions because it never reads the request.
 */
export function createPublicClient() {
  return createSupabaseClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export function publicAssetUrl(path: string | null | undefined) {
  return path ? `${SUPABASE_URL}/storage/v1/object/public/team-assets/${path}` : null;
}
