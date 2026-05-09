'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/layout/Header'
import BottomNav from '@/components/layout/BottomNav'
import { useT } from '@/lib/i18n'
import {
  getAuthMe,
  getMyCreatorApplication,
  sendPhoneOtp,
  verifyPhoneOtp,
  applyAsCreator,
  type AuthMe,
} from '@/lib/api'

type Step = 'phone' | 'otp' | 'profile' | 'pending' | 'done'

const CREATOR_CATEGORY_KEYS = ['digitalArt', 'photography', 'music', 'video', 'lifestyle', 'travelFood', 'education', 'other'] as const

function slugifyHandle(input: string): string {
  const normalized = input
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9._-]/g, '')
  return normalized.slice(0, 24) || `creator${Math.floor(Date.now() / 1000)}`
}

export default function BecomeCreatorPage() {
  const router = useRouter()
  const t = useT()
  const [me, setMe] = useState<AuthMe | null>(null)
  const [step, setStep] = useState<Step>('phone')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reviewNote, setReviewNote] = useState<string | null>(null)

  const [phone, setPhone] = useState('+886')
  const [challengeId, setChallengeId] = useState<string | null>(null)
  const [code, setCode] = useState('')

  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')
  const [countryCode, setCountryCode] = useState('TW')
  const [category, setCategory] = useState('')
  const [website, setWebsite] = useState('')
  const [instagram, setInstagram] = useState('')
  const [socialHandle, setSocialHandle] = useState('')

  useEffect(() => {
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
    const devRole = params?.get('devRole')
    const forceMemberApplyView = devRole === 'member'

    Promise.all([getAuthMe(), getMyCreatorApplication()]).then(([m, app]) => {
      setMe(m)
      if (m?.nickname) setDisplayName(m.nickname)

      if (forceMemberApplyView) {
        setStep('profile')
        return
      }

      if (m?.isCreator) {
        setStep('done')
        return
      }

      if (app?.status === 'pending') {
        setStep('pending')
        return
      }

      if (app?.status === 'rejected') {
        setReviewNote(app.reviewNote)
      }

      if (m?.phoneVerified) {
        setStep('profile')
      }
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
      setError(err instanceof Error ? err.message : t('becomeCreator.errors.sendOtp'))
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
      setError(err instanceof Error ? err.message : t('becomeCreator.errors.verifyOtp'))
    } finally {
      setBusy(false)
    }
  }

  async function handleApply(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const finalHandle = slugifyHandle(me?.handle || displayName)
      const updated = await applyAsCreator({
        handle: finalHandle,
        displayName,
        bio: bio || undefined,
        countryCode,
        category: category || undefined,
        website: website || undefined,
        instagram: instagram || undefined,
        socialHandle: socialHandle || undefined,
      })
      setMe(updated)
      if (updated.isCreator) {
        setStep('done')
        setTimeout(() => {
          const creatorSlug = updated.creatorId || finalHandle
          router.push(`/creator/${creatorSlug}`)
        }, 1200)
        return
      }

      const latest = await getMyCreatorApplication()
      if (latest?.status === 'pending') {
        setStep('pending')
      } else {
        setStep('profile')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('becomeCreator.errors.apply'))
    } finally {
      setBusy(false)
    }
  }

  const profileReady = {
    avatar: true,
    bio: bio.trim().length >= 50,
    cover: true,
  }

  return (
    <>
      <Header />
      <main className="pt-20 md:pt-24 min-h-screen pb-24 md:pb-10 bg-background">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
          <header className="text-center mb-10 md:mb-12">
            <h1 className="text-4xl md:text-[3.5rem] leading-tight font-headline font-black tracking-[-0.02em] text-on-surface mb-4">
              {t('becomeCreator.heroTitle')}
            </h1>
            <p className="text-base md:text-lg text-on-surface-variant max-w-xl mx-auto">
              {t('becomeCreator.heroDesc')}
            </p>
          </header>

          <div className="bg-gradient-to-br from-primary to-primary-container p-6 md:p-8 rounded-3xl shadow-[0_24px_40px_rgba(25,28,30,0.08)] mb-8 md:mb-12">
            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-on-primary text-center md:text-left">
                <h2 className="text-2xl font-bold font-headline mb-1">{t('becomeCreator.ctaTitle')}</h2>
                <p className="text-on-primary/90">{t('becomeCreator.ctaDesc')}</p>
              </div>
              <div className="bg-surface-container-lowest text-primary-container font-black text-3xl px-6 py-3 rounded-full shadow-lg">
                80%
              </div>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-3xl shadow-[0_24px_40px_rgba(25,28,30,0.04)] p-6 md:p-10">
            {step === 'phone' && (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <h3 className="text-2xl font-headline font-semibold text-on-surface">{t('becomeCreator.phone.title')}</h3>
                <p className="text-sm text-on-surface-variant">{t('becomeCreator.phone.desc')}</p>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  placeholder="+886912345678"
                  className="block w-full bg-surface-container-low rounded-xl px-4 py-4 text-on-surface placeholder-on-surface-variant/50 border border-transparent focus:bg-surface-container-lowest focus:border-secondary focus:ring-0"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full bg-gradient-to-br from-primary to-primary-container text-on-primary font-semibold py-3.5 rounded-full shadow-md hover:shadow-lg transition-shadow disabled:opacity-60"
                >
                  {busy ? t('becomeCreator.phone.sending') : t('becomeCreator.phone.send')}
                </button>
              </form>
            )}

            {step === 'otp' && (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <h3 className="text-2xl font-headline font-semibold text-on-surface">{t('becomeCreator.otp.title')}</h3>
                <p className="text-sm text-on-surface-variant">{t('becomeCreator.otp.sentTo', { phone })}</p>
                <input
                  inputMode="numeric"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  autoFocus
                  className="block w-full bg-surface-container-low rounded-xl px-4 py-4 text-center text-2xl tracking-[0.3em] font-mono text-on-surface border border-transparent focus:bg-surface-container-lowest focus:border-secondary focus:ring-0"
                />
                <button
                  type="submit"
                  disabled={busy || code.length < 6}
                  className="w-full bg-gradient-to-br from-primary to-primary-container text-on-primary font-semibold py-3.5 rounded-full shadow-md hover:shadow-lg transition-shadow disabled:opacity-60"
                >
                  {busy ? t('becomeCreator.otp.verifying') : t('becomeCreator.otp.verify')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep('phone')
                    setCode('')
                    setError(null)
                  }}
                  className="w-full py-3 rounded-full border border-outline-variant/20 text-on-surface-variant hover:bg-surface-container-low transition-colors"
                >
                  {t('becomeCreator.otp.back')}
                </button>
              </form>
            )}

            {step === 'profile' && (
              <form onSubmit={handleApply}>
                <div className="mb-10">
                  <h3 className="text-[1.75rem] font-headline font-semibold text-on-surface mb-6">
                    {t('becomeCreator.form.displayName')} <span className="text-sm font-normal text-error ml-2">{t('becomeCreator.form.required')}</span>
                  </h3>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                    placeholder={t('becomeCreator.form.displayNamePlaceholder')}
                    className="block w-full bg-surface-container-low rounded-xl px-4 py-4 text-on-surface placeholder-on-surface-variant/50 border border-transparent focus:bg-surface-container-lowest focus:border-secondary focus:ring-0"
                  />
                </div>

                <div className="h-px bg-surface-container-low my-10" />

                <div className="mb-10">
                  <h3 className="text-[1.75rem] font-headline font-semibold text-on-surface mb-6">{t('becomeCreator.form.category')}</h3>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="block w-full bg-surface-container-low rounded-xl px-4 py-4 text-on-surface border border-transparent focus:bg-surface-container-lowest focus:border-secondary focus:ring-0"
                  >
                    <option value="">{t('becomeCreator.form.categoryPlaceholder')}</option>
                    {CREATOR_CATEGORY_KEYS.map((key) => (
                      <option key={key} value={key}>{t(`becomeCreator.categories.${key}`)}</option>
                    ))}
                  </select>
                </div>

                <div className="h-px bg-surface-container-low my-10" />

                <div className="mb-10">
                  <h3 className="text-[1.75rem] font-headline font-semibold text-on-surface mb-2">{t('becomeCreator.form.footprint')}</h3>
                  <p className="text-sm text-on-surface-variant mb-6">{t('becomeCreator.form.footprintDesc')}</p>
                  <div className="space-y-4">
                    <input
                      type="url"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder={t('becomeCreator.form.website')}
                      className="block w-full bg-surface-container-low rounded-xl px-4 py-4 text-on-surface placeholder-on-surface-variant/50 border border-transparent focus:bg-surface-container-lowest focus:border-secondary focus:ring-0"
                    />
                    <input
                      type="text"
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      placeholder={t('becomeCreator.form.instagram')}
                      className="block w-full bg-surface-container-low rounded-xl px-4 py-4 text-on-surface placeholder-on-surface-variant/50 border border-transparent focus:bg-surface-container-lowest focus:border-secondary focus:ring-0"
                    />
                    <input
                      type="text"
                      value={socialHandle}
                      onChange={(e) => setSocialHandle(e.target.value)}
                      placeholder={t('becomeCreator.form.social')}
                      className="block w-full bg-surface-container-low rounded-xl px-4 py-4 text-on-surface placeholder-on-surface-variant/50 border border-transparent focus:bg-surface-container-lowest focus:border-secondary focus:ring-0"
                    />
                  </div>
                </div>

                <div className="h-px bg-surface-container-low my-10" />

                <div className="mb-10">
                  <h3 className="text-[1.75rem] font-headline font-semibold text-on-surface mb-6">{t('becomeCreator.form.readiness')}</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-5 bg-surface-container-low rounded-xl">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-secondary-container/30 flex items-center justify-center text-secondary">
                          <span className="material-symbols-outlined fill-icon">check_circle</span>
                        </div>
                        <span className="font-medium text-on-surface">{t('becomeCreator.form.readinessAvatar')}</span>
                      </div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-secondary">{t('becomeCreator.form.done')}</span>
                    </div>

                    <div className={`flex items-center justify-between p-5 rounded-xl ${profileReady.bio ? 'bg-surface-container-low' : 'bg-error-container/20 border border-error-container/50'}`}>
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${profileReady.bio ? 'bg-secondary-container/30 text-secondary' : 'bg-error-container text-error'}`}>
                          <span className="material-symbols-outlined fill-icon">{profileReady.bio ? 'check_circle' : 'cancel'}</span>
                        </div>
                        <span className="font-medium text-on-surface">{t('becomeCreator.form.readinessBio')}</span>
                      </div>
                      {!profileReady.bio && <span className="text-sm font-semibold text-error">{t('becomeCreator.form.complete')}</span>}
                    </div>

                    <div className="flex items-center justify-between p-5 bg-surface-container-low rounded-xl">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-secondary-container/30 flex items-center justify-center text-secondary">
                          <span className="material-symbols-outlined fill-icon">check_circle</span>
                        </div>
                        <span className="font-medium text-on-surface">{t('becomeCreator.form.readinessCover')}</span>
                      </div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">{t('becomeCreator.form.noAction')}</span>
                    </div>
                  </div>
                </div>

                <div className="h-px bg-surface-container-low my-10" />

                <div className="mb-10">
                  <h3 className="text-[1.75rem] font-headline font-semibold text-on-surface mb-6">{t('becomeCreator.form.bio')}</h3>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value.slice(0, 500))}
                    rows={5}
                    placeholder={t('becomeCreator.form.bioPlaceholder')}
                    className="block w-full bg-surface-container-low rounded-xl px-4 py-4 text-on-surface placeholder-on-surface-variant/50 border border-transparent focus:bg-surface-container-lowest focus:border-secondary focus:ring-0 resize-none"
                  />
                  <p className="text-right text-xs text-on-surface-variant mt-1">{t('becomeCreator.form.bioCount', { n: bio.length })}</p>
                </div>

                <div className="mb-8">
                  <label className="block text-sm text-on-surface-variant mb-2">{t('becomeCreator.form.country')}</label>
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="block w-full bg-surface-container-low rounded-xl px-4 py-4 text-on-surface border border-transparent focus:bg-surface-container-lowest focus:border-secondary focus:ring-0"
                  >
                    <option value="TW">{t('becomeCreator.countries.TW')}</option>
                    <option value="VN">{t('becomeCreator.countries.VN')}</option>
                    <option value="ID">{t('becomeCreator.countries.ID')}</option>
                    <option value="TH">{t('becomeCreator.countries.TH')}</option>
                    <option value="PH">{t('becomeCreator.countries.PH')}</option>
                  </select>
                </div>

                <div className="mt-10 text-center">
                  <button
                    type="submit"
                    disabled={busy || !displayName.trim() || !profileReady.bio}
                    className="w-full md:w-auto bg-gradient-to-br from-primary to-primary-container text-on-primary font-bold text-lg px-12 py-4 rounded-full shadow-[0_8px_24px_rgba(25,28,30,0.08)] hover:shadow-[0_12px_32px_rgba(25,28,30,0.12)] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {busy ? t('becomeCreator.form.submitting') : t('becomeCreator.form.submit')}
                  </button>
                  <p className="text-sm text-on-surface-variant mt-6">
                    {t('becomeCreator.form.agreementPrefix')} <a className="text-primary hover:underline" href="#">{t('becomeCreator.form.terms')}</a> {t('becomeCreator.form.agreementAnd')} <a className="text-primary hover:underline" href="#">{t('becomeCreator.form.guideline')}</a>。
                  </p>
                </div>
              </form>
            )}

            {step === 'done' && (
              <div className="text-center py-10">
                <div className="w-16 h-16 rounded-full bg-secondary-container/40 flex items-center justify-center mx-auto mb-4">
                  <span className="material-symbols-outlined text-secondary text-4xl fill-icon">check_circle</span>
                </div>
                <h2 className="text-2xl font-headline font-bold text-on-surface mb-2">{t('becomeCreator.done.title')}</h2>
                <p className="text-on-surface-variant">{t('becomeCreator.done.desc')}</p>
              </div>
            )}

            {step === 'pending' && (
              <div className="text-center py-10">
                <div className="w-16 h-16 rounded-full bg-secondary-container/40 flex items-center justify-center mx-auto mb-4">
                  <span className="material-symbols-outlined text-secondary text-4xl fill-icon">hourglass_top</span>
                </div>
                <h2 className="text-2xl font-headline font-bold text-on-surface mb-2">{t('becomeCreator.pending.title')}</h2>
                <p className="text-on-surface-variant">{t('becomeCreator.pending.desc')}</p>
                {reviewNote && <p className="mt-4 text-sm text-on-surface-variant">{reviewNote}</p>}
              </div>
            )}

            {error && (
              <p className="mt-4 text-sm text-error">{error}</p>
            )}
          </div>
        </div>
      </main>
      <BottomNav />
    </>
  )
}
