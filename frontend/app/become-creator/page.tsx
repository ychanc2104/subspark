'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/layout/Header'
import BottomNav from '@/components/layout/BottomNav'
import {
  getAuthMe,
  sendPhoneOtp,
  verifyPhoneOtp,
  applyAsCreator,
  type AuthMe,
} from '@/lib/api'

type Step = 'phone' | 'otp' | 'profile' | 'done'

export default function BecomeCreatorPage() {
  const router = useRouter()
  const [me, setMe] = useState<AuthMe | null>(null)
  const [step, setStep] = useState<Step>('phone')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // phone step
  const [phone, setPhone] = useState('+886')
  const [challengeId, setChallengeId] = useState<string | null>(null)
  const [code, setCode] = useState('')

  // profile step
  const [handle, setHandle] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')
  const [countryCode, setCountryCode] = useState('TW')

  useEffect(() => {
    getAuthMe().then(m => {
      setMe(m)
      if (m?.isCreator) setStep('done')
      else if (m?.phoneVerified) setStep('profile')
    })
  }, [])

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const { challengeId: cid } = await sendPhoneOtp(phone, 'creator_verify')
      setChallengeId(cid)
      setStep('otp')
    } catch (err) {
      setError(err instanceof Error ? err.message : '發送失敗')
    } finally {
      setBusy(false)
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault()
    if (!challengeId) return
    setBusy(true)
    setError(null)
    try {
      const updated = await verifyPhoneOtp(challengeId, code)
      setMe(updated)
      setStep('profile')
    } catch (err) {
      setError(err instanceof Error ? err.message : '驗證失敗')
    } finally {
      setBusy(false)
    }
  }

  async function handleApply(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const updated = await applyAsCreator({
        handle,
        displayName,
        bio: bio || undefined,
        countryCode,
      })
      setMe(updated)
      setStep('done')
      setTimeout(() => router.push(`/creator/${updated.creatorId ? handle.replace(/^@/, '') : ''}`), 1500)
    } catch (err) {
      setError(err instanceof Error ? err.message : '申請失敗')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Header />
      <main className="pt-14 min-h-screen flex items-center justify-center px-4 pb-20 md:pb-10 bg-gray-50 dark:bg-gray-950">
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-8 max-w-md w-full">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">成為創作者</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            需要驗證手機才能開始接受訂閱
          </p>

          {/* step indicator */}
          <div className="flex items-center gap-2 mb-6 text-xs">
            {(['phone', 'otp', 'profile', 'done'] as Step[]).map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center font-semibold ${
                    step === s
                      ? 'bg-blue-600 text-white'
                      : i < (['phone', 'otp', 'profile', 'done'] as Step[]).indexOf(step)
                        ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-400'
                  }`}
                >
                  {i + 1}
                </span>
                {i < 3 && <span className="text-gray-300 dark:text-gray-700">—</span>}
              </div>
            ))}
          </div>

          {step === 'phone' && (
            <form onSubmit={handleSendOtp} className="space-y-3">
              <label className="block">
                <span className="text-sm text-gray-700 dark:text-gray-300">手機號碼</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  required
                  placeholder="+886912345678"
                  className="mt-1 w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-xl py-2.5 px-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors"
              >
                {busy ? '送出中…' : '發送驗證碼'}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-3">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                已將 6 位數驗證碼發送到 <strong>{phone}</strong>
              </p>
              <input
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-xl py-2.5 px-3 text-center text-lg font-mono tracking-widest text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <button
                type="submit"
                disabled={busy || code.length < 6}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors"
              >
                {busy ? '驗證中…' : '驗證'}
              </button>
              <button
                type="button"
                onClick={() => { setStep('phone'); setCode(''); setError(null) }}
                className="w-full text-xs text-gray-500 dark:text-gray-400 hover:text-blue-500"
              >
                重新輸入手機號碼
              </button>
            </form>
          )}

          {step === 'profile' && (
            <form onSubmit={handleApply} className="space-y-3">
              <p className="text-sm text-green-600 dark:text-green-400 mb-2">
                ✅ 手機驗證成功！請填寫創作者資料。
              </p>
              <label className="block">
                <span className="text-sm text-gray-700 dark:text-gray-300">Handle（@ 後名稱）</span>
                <input
                  type="text"
                  value={handle}
                  onChange={e => setHandle(e.target.value.replace(/[^a-z0-9_.]/gi, '').toLowerCase())}
                  required
                  placeholder="yourname"
                  className="mt-1 w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-xl py-2.5 px-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </label>
              <label className="block">
                <span className="text-sm text-gray-700 dark:text-gray-300">顯示名稱</span>
                <input
                  type="text"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  required
                  className="mt-1 w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-xl py-2.5 px-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </label>
              <label className="block">
                <span className="text-sm text-gray-700 dark:text-gray-300">國家 / 地區</span>
                <select
                  value={countryCode}
                  onChange={e => setCountryCode(e.target.value)}
                  className="mt-1 w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-xl py-2.5 px-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="TW">🇹🇼 台灣</option>
                  <option value="VN">🇻🇳 越南</option>
                  <option value="ID">🇮🇩 印尼</option>
                  <option value="TH">🇹🇭 泰國</option>
                  <option value="PH">🇵🇭 菲律賓</option>
                </select>
              </label>
              <label className="block">
                <span className="text-sm text-gray-700 dark:text-gray-300">簡介</span>
                <textarea
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                  rows={3}
                  className="mt-1 w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-xl py-2.5 px-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors"
              >
                {busy ? '建立中…' : '完成申請'}
              </button>
            </form>
          )}

          {step === 'done' && (
            <div className="text-center py-6">
              <div className="text-5xl mb-3">🎉</div>
              <h2 className="font-semibold text-gray-900 dark:text-white mb-1">歡迎加入創作者！</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                正在將你帶到創作者頁面…
              </p>
            </div>
          )}

          {error && (
            <p className="mt-4 text-xs text-red-500">{error}</p>
          )}
        </div>
      </main>
      <BottomNav />
    </>
  )
}
