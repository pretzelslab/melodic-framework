import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Service-role client (server only). Same Supabase project as the portfolio.
// Returns null when unconfigured so callers fail closed.
export function getAdminDb(): SupabaseClient | null {
  const url = process.env.VITE_GOV_SUPABASE_URL;
  const key = process.env.GOV_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
