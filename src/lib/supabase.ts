import { createClient } from "@supabase/supabase-js";

// Same Supabase project and table (melodic_song_requests) as the portfolio.
// Anon key: RLS allows reading approved songs and inserting new requests only.
const SUPABASE_URL = import.meta.env.VITE_GOV_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_GOV_SUPABASE_ANON_KEY as string;

export const db = createClient(SUPABASE_URL || "http://localhost", SUPABASE_ANON_KEY || "anon");
