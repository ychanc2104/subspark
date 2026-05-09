// Supabase client — used for Google OAuth + email magic-link auth.
// When the env vars are unset, `supabase` is null and the app falls back to
// "anonymous" mode (the backend returns the dev user).

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const LOCAL_ACCESS_TOKEN_KEY = 'aiqan:access-token'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null

export function hasSupabase(): boolean {
  return supabase !== null
}

export function setLocalAccessToken(token: string | null): void {
  if (typeof window === 'undefined') return
  if (!token) {
    localStorage.removeItem(LOCAL_ACCESS_TOKEN_KEY)
    return
  }
  localStorage.setItem(LOCAL_ACCESS_TOKEN_KEY, token)
}

/** Retrieve the current access token (Supabase JWT) or null if unauthenticated. */
export async function getAccessToken(): Promise<string | null> {
  if (supabase) {
    const { data } = await supabase.auth.getSession()
    const supabaseToken = data.session?.access_token ?? null
    if (supabaseToken) return supabaseToken
  }
  if (typeof window === 'undefined') return null
  return localStorage.getItem(LOCAL_ACCESS_TOKEN_KEY)
}
