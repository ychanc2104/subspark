'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Header from '@/components/layout/Header'
import BottomNav from '@/components/layout/BottomNav'
import { supabase, hasSupabase } from '@/lib/supabase'

type Mode = 'landing' | 'email-sent'

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>('landing')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!supabase) return
    // If already signed in, bounce home.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session && typeof window !== 'undefined') {
        window.location.href = '/home'
      }
    })
  }, [])

  async function handleGoogle() {
    if (!supabase) return
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/home` },
    })
    if (error) setError(error.message)
    setBusy(false)
  }

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault()
    if (!supabase || !email.trim()) return
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/home` },
    })
    if (error) setError(error.message)
    else setMode('email-sent')
    setBusy(false)
  }

  if (!hasSupabase()) {
    return (
      <>
        <Header />
        <main className="pt-14 min-h-screen flex items-center justify-center px-4 pb-20">
          <div className="text-center max-w-md">
            <h1 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">Auth 尚未啟用</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              請設定 <code>NEXT_PUBLIC_SUPABASE_URL</code> 和{' '}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> 環境變數。
            </p>
          </div>
        </main>
        <BottomNav />
      </>
    )
  }

  return (
    <>
      <Header />
      <main className="pt-14 min-h-screen flex items-center justify-center px-4 pb-20 md:pb-10 bg-gray-50 dark:bg-gray-950">
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-8 max-w-md w-full">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">登入 AiQan</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            選擇你偏好的登入方式
          </p>

          {mode === 'email-sent' ? (
            <div className="text-center py-6">
              <div className="text-4xl mb-3">📧</div>
              <h2 className="font-semibold text-gray-900 dark:text-white mb-2">請查收信箱</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                已寄出登入連結到 <strong>{email}</strong>，點擊即可登入。
              </p>
            </div>
          ) : (
            <>
              {/* OAuth buttons */}
              <div className="space-y-2 mb-6">
                <button
                  disabled={busy}
                  onClick={handleGoogle}
                  className="w-full flex items-center justify-center gap-3 border border-gray-300 dark:border-gray-700 rounded-xl py-2.5 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-50"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.61z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>
                  </svg>
                  使用 Google 登入
                </button>

                <button
                  disabled
                  className="w-full flex items-center justify-center gap-3 border border-gray-200 dark:border-gray-800 rounded-xl py-2.5 text-sm font-medium text-gray-400 cursor-not-allowed"
                >
                  📷 使用 Instagram 登入（準備中）
                </button>

                <button
                  disabled
                  className="w-full flex items-center justify-center gap-3 border border-gray-200 dark:border-gray-800 rounded-xl py-2.5 text-sm font-medium text-gray-400 cursor-not-allowed"
                >
                  🎵 使用 TikTok 登入（準備中）
                </button>
              </div>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200 dark:border-gray-700" />
                </div>
                <div className="relative flex justify-center">
                  <span className="px-3 bg-white dark:bg-gray-900 text-xs text-gray-400">或</span>
                </div>
              </div>

              {/* Email magic link */}
              <form onSubmit={handleEmail} className="space-y-3">
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  placeholder="your@email.com"
                  className="w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-xl py-2.5 px-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  disabled={busy || !email.trim()}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors"
                >
                  {busy ? '寄送中…' : '寄送登入連結'}
                </button>
              </form>

              {error && (
                <p className="mt-4 text-xs text-red-500">{error}</p>
              )}

              <p className="mt-6 text-xs text-gray-400 dark:text-gray-500 text-center">
                還不是創作者？登入後到{' '}
                <Link href="/become-creator" className="text-blue-600 dark:text-blue-400 hover:underline">
                  成為創作者
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
      <BottomNav />
    </>
  )
}
