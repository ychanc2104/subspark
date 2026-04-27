// Thin fetch wrapper. Reads NEXT_PUBLIC_API_URL; when unset, callers should
// fall back to mock data (this keeps the static-export build usable without
// a running backend).
//
// When a Supabase session exists, the access token is automatically attached
// as a Bearer Authorization header so the backend can resolve the current user.

import { getAccessToken } from './supabase'

const BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? ''

export function hasApi(): boolean {
  return BASE.length > 0
}

type Json = Record<string, unknown> | unknown[] | null

interface FetchOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'PUT'
  body?: Json
  query?: Record<string, string | number | boolean | undefined | null>
  signal?: AbortSignal
}

export async function apiFetch<T>(path: string, opts: FetchOptions = {}): Promise<T> {
  if (!BASE) {
    throw new Error('NEXT_PUBLIC_API_URL is not set; cannot call backend')
  }

  const url = new URL(BASE + (path.startsWith('/') ? path : `/${path}`))
  if (opts.query) {
    for (const [k, v] of Object.entries(opts.query)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v))
    }
  }

  const headers: Record<string, string> = {}
  if (opts.body) headers['Content-Type'] = 'application/json'
  const token = await getAccessToken()
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(url.toString(), {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal,
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`API ${opts.method ?? 'GET'} ${path} → ${res.status}: ${text}`)
  }

  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}
