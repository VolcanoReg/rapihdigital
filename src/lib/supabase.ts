/**
 * RapihDigital – Supabase Client
 *
 * Initializes a Supabase client using the service role key for server-side
 * operations (bypasses RLS). Returns null if environment variables are missing,
 * enabling the app to fall back to local JSON file storage.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const supabase: SupabaseClient | null =
  supabaseUrl && supabaseServiceKey
    ? createClient(supabaseUrl, supabaseServiceKey)
    : null;

/** Returns true if Supabase is configured and available */
export function isSupabaseReady(): boolean {
  return supabase !== null;
}
