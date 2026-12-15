import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Same setup as Trainer Quest: one browser client, session kept in this browser.
// Returns null when the environment variables aren't set, so the demo still works without them.
let client: SupabaseClient | null = null;

export function supabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
  });
  return client;
}

/** The account that can open /admin/results. */
export const ADMIN_EMAIL = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || "richard@designsbyrich.com").toLowerCase();
