// Supabase client — used for Google OAuth + email magic-link auth.
// When the env vars are unset, `supabase` is null and the app falls back to
// "anonymous" mode (the backend returns the dev user).

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null

export function hasSupabase(): boolean {
  return supabase !== null
}

/** Retrieve the current access token (Supabase JWT) or null if unauthenticated. */
export async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token ?? null
}
