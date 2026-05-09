'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Header from '@/components/layout/Header'
import BottomNav from '@/components/layout/BottomNav'
import {
  getCreatorProfile,
  getCreatorPosts,
  subscribeToCreator,
  unsubscribeFromCreator,
  createPayment,
  redirectToEcpay,
} from '@/lib/api'
import type { CreatorProfile, CreatorPost } from '@/lib/types'
import { countryFlag, formatCount } from '@/lib/utils'
import { useViewerRole } from '@/lib/viewerRole'
import { useT } from '@/lib/i18n'

// ─── Unlock Modal ─────────────────────────────────────────────────────────────

function UnlockModal({
  post,
  creator,
  onClose,
}: {
  post: CreatorPost
  creator: CreatorProfile
  onClose: () => void
}) {
  const t = useT()
  const canFollow = post.audience === 'follow' || post.audience === 'subscribers'
  const plans = creator.plans.filter(p => {
    if (post.audience === 'follow') return false
    if (post.audience === 'subscribers') return true
    return p.price > 0
  })

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className="relative bg-surface-container-lowest rounded-2xl w-full max-w-sm shadow-2xl z-10 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-6 pt-6 pb-4 border-b border-outline-variant/10">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-bold text-on-surface text-base font-headline">{t('creatorPage.unlock.title')}</h2>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
          {post.title && <p className="text-sm text-on-surface-variant line-clamp-2">{post.title}</p>}
        </div>

        <div className="px-6 py-5 space-y-3">
          {canFollow && (
            <button className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-tertiary-container/30 ring-1 ring-tertiary/20 hover:bg-tertiary-container/50 transition-colors text-left">
              <div>
                <p className="text-sm font-semibold text-on-tertiary-container">{t('creatorPage.unlock.followTitle')}</p>
                <p className="text-xs text-on-surface-variant mt-0.5">{t('creatorPage.unlock.followDesc')}</p>
              </div>
              <span className="material-symbols-outlined text-tertiary text-[22px] ml-3">favorite</span>
            </button>
          )}
          {plans.map(plan => (
            <button
              key={plan.id}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-surface-container-low hover:ring-1 hover:ring-primary/20 transition-all text-left"
            >
              <div>
                <p className="text-sm font-semibold text-on-surface">{plan.name}</p>
                <p className="text-xs text-primary mt-0.5">{t('creatorPage.unlock.planPrice', { price: plan.price })}</p>
                {plan.perks.length > 0 && (
                  <p className="text-[11px] text-on-surface-variant mt-0.5">
                    {plan.perks[0]}{plan.perks.length > 1 ? t('creatorPage.unlock.perksMore', { n: plan.perks.length }) : ''}
                  </p>
                )}
              </div>
              <span className="text-xs bg-gradient-to-br from-primary to-primary-container text-on-primary px-3 py-1.5 rounded-full font-medium ml-3 flex-shrink-0">
                {t('nav.subscribe')}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Creator Post Card ────────────────────────────────────────────────────────

function PostCard({ post, creator }: { post: CreatorPost; creator: CreatorProfile }) {
  const t = useT()
  const [showUnlock, setShowUnlock] = useState(false)
  const isLocked = post.audience !== 'public'

  return (
    <>
      <div className="bg-surface-container-lowest rounded-2xl overflow-hidden shadow-[0_8px_30px_rgba(25,28,30,0.04)] border border-outline-variant/10 group cursor-pointer">
        {post.title || isLocked ? (
          <div className="p-5">
            {post.title && (
              <h3 className="font-semibold text-on-surface text-sm mb-2 font-headline">{post.title}</h3>
            )}
            {isLocked ? (
              <div className="flex flex-col items-center justify-center py-6 rounded-xl bg-surface-container-low border border-dashed border-outline-variant/30 gap-3">
                <div className="w-10 h-10 bg-surface-container-lowest/80 backdrop-blur-md rounded-full flex items-center justify-center shadow-sm">
                  <span className="material-symbols-outlined text-primary text-[20px]">lock</span>
                </div>
                <p className="text-xs text-on-surface-variant">{t('creator.locked')}</p>
                <button
                  onClick={() => setShowUnlock(true)}
                  className="text-xs bg-gradient-to-br from-primary to-primary-container text-on-primary px-5 py-2 rounded-full font-medium shadow-sm shadow-primary/20"
                >
                  {t('creatorPage.post.unlockRead')}
                </button>
              </div>
            ) : (
              <p className="text-sm text-on-surface-variant line-clamp-3">{post.body}</p>
            )}
          </div>
        ) : null}

        <div className="p-5 flex justify-between items-center border-t border-outline-variant/10">
          <div className="flex items-center gap-4 text-on-surface-variant">
            <button className="flex items-center gap-1.5 hover:text-primary transition-colors">
              <span className="material-symbols-outlined text-[20px]">favorite</span>
              <span className="text-sm font-medium">{formatCount(post.likes)}</span>
            </button>
            <button className="flex items-center gap-1.5 hover:text-on-surface transition-colors">
              <span className="material-symbols-outlined text-[20px]">chat_bubble</span>
              <span className="text-sm font-medium">{post.viewCount}</span>
            </button>
          </div>
          <button className="text-on-surface-variant hover:text-on-surface transition-colors">
            <span className="material-symbols-outlined text-[20px]">bookmark</span>
          </button>
        </div>
      </div>

      {showUnlock && (
        <UnlockModal post={post} creator={creator} onClose={() => setShowUnlock(false)} />
      )}
    </>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

type PostTab = 'all' | 'locked' | string

export default function CreatorPage({ id }: { id: string }) {
  const t = useT()
  const router = useRouter()
  const { canUseAuthFeatures } = useViewerRole()
  const [creator, setCreator]       = useState<CreatorProfile | null>(null)
  const [posts, setPosts]           = useState<CreatorPost[]>([])
  const [bioExpanded, setBioExpanded] = useState(false)
  const [loading, setLoading]       = useState(true)
  const [postTab, setPostTab]       = useState<PostTab>('all')
  const [busy, setBusy]             = useState(false)

  useEffect(() => {
    Promise.all([getCreatorProfile(id), getCreatorPosts(id)]).then(([c, p]) => {
      setCreator(c)
      setPosts(p)
      setLoading(false)
    })
  }, [id])

  async function handleSubscribe() {
    if (!canUseAuthFeatures) {
      router.push('/login')
      return
    }
    if (!creator || busy) return
    const plan = creator.plans.find(p => p.price > 0) ?? creator.plans[0]
    if (!plan) return
    setBusy(true)
    try {
      if (plan.price === 0) {
        await subscribeToCreator(creator.id, plan.id)
        setCreator(prev => prev ? { ...prev, isSubscribed: true, myPlanSlug: plan.id, subscriberCount: prev.subscriberCount + 1 } : prev)
      } else {
        const session = await createPayment(creator.id, plan.id, 'ALL')
        redirectToEcpay(session)
      }
    } catch (err) {
      console.error('subscribe failed', err)
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <>
        <Header />
        <div className="pt-20 min-h-screen bg-surface">
          <div className="animate-pulse">
            <div className="h-64 md:h-80 bg-surface-container-low" />
            <div className="max-w-[1200px] mx-auto px-6 md:px-12 pt-6 space-y-4">
              <div className="h-24 bg-surface-container-low rounded-xl" />
              <div className="h-48 bg-surface-container-low rounded-xl" />
            </div>
          </div>
        </div>
        <BottomNav />
      </>
    )
  }

  if (!creator) {
    return (
      <>
        <Header />
        <div className="pt-20 min-h-screen flex items-center justify-center">
          <div className="text-center text-on-surface-variant">
            <span className="material-symbols-outlined text-5xl mb-3 block">person_off</span>
            <p className="text-sm">{t('creatorPage.notFound')}</p>
          </div>
        </div>
        <BottomNav />
      </>
    )
  }

  const flag = countryFlag[creator.country] ?? ''
  const subscribePrice = creator.plans.find(p => p.price > 0)?.price

  const filteredPosts = posts.filter(p =>
    postTab === 'locked' ? p.audience !== 'public' : true
  )

  return (
    <>
      <Header />

      <div className="pt-20 min-h-screen bg-surface">
        <div className="max-w-[1200px] mx-auto pb-24">

          {/* ── Hero banner ── */}
          <div className="relative w-full h-64 md:h-80 lg:h-96 rounded-b-3xl overflow-hidden shadow-[0_12px_40px_rgba(25,28,30,0.06)]">
            <div className={`w-full h-full bg-gradient-to-r ${creator.bannerColor}`} />
            <div className="absolute inset-0 bg-gradient-to-t from-surface-container-low/90 via-transparent to-transparent" />
          </div>

          {/* ── Profile info overlay ── */}
          <div className="px-6 md:px-12 -mt-20 relative z-10">
            <div className="flex flex-col md:flex-row gap-6 md:items-end md:justify-between">

              {/* Avatar + name */}
              <div className="flex items-end gap-6">
                <div className="relative">
                  <div className={`w-32 h-32 md:w-40 md:h-40 rounded-full ${creator.avatarColor} border-4 border-surface-container-lowest flex items-center justify-center text-white text-5xl font-bold shadow-[0_8px_24px_rgba(25,28,30,0.08)]`}>
                    {creator.name.charAt(0)}
                  </div>
                  <div className="absolute bottom-2 right-2 bg-surface-container-lowest p-1.5 rounded-full shadow-sm">
                    <span className="material-symbols-outlined text-primary text-sm">public</span>
                  </div>
                </div>
                <div className="mb-2">
                  <h2 className="text-3xl md:text-4xl font-bold font-headline tracking-tight text-on-surface flex items-center gap-2">
                    {creator.name}
                    <span className="material-symbols-outlined text-secondary text-xl fill-icon">verified</span>
                    <span className="text-2xl" suppressHydrationWarning>{flag}</span>
                  </h2>
                  <p className="text-on-surface-variant font-medium mt-1">{creator.handle}</p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap gap-3 mb-2">
                {creator.canMessage && canUseAuthFeatures && (
                  <Link
                    href={`/messages?creator=${id}`}
                    className="bg-surface-container-lowest text-on-surface font-semibold py-2.5 px-6 rounded-full border border-outline-variant/20 shadow-[0_4px_12px_rgba(25,28,30,0.04)] hover:shadow-[0_6px_16px_rgba(25,28,30,0.08)] transition-all flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[20px]">mail</span>
                    {t('creatorPage.actions.message')}
                  </Link>
                )}
                <button className="bg-surface-container-lowest text-on-surface font-semibold py-2.5 px-6 rounded-full border border-outline-variant/20 shadow-[0_4px_12px_rgba(25,28,30,0.04)] hover:shadow-[0_6px_16px_rgba(25,28,30,0.08)] transition-all">
                  {t('creatorPage.actions.follow')}
                </button>
                {subscribePrice && (
                  <button
                    onClick={handleSubscribe}
                    disabled={busy || creator.isSubscribed}
                    className="bg-gradient-to-br from-primary to-primary-container text-on-primary font-bold py-2.5 px-8 rounded-full shadow-[0_8px_24px_rgba(174,47,52,0.25)] hover:shadow-[0_12px_32px_rgba(174,47,52,0.3)] hover:-translate-y-0.5 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {creator.isSubscribed
                      ? t('creatorPage.actions.subscribed')
                      : t('creatorPage.actions.subscribePrice', { price: subscribePrice / 100 || subscribePrice })}
                  </button>
                )}
              </div>
            </div>

            {/* Bio + Stats */}
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                {creator.bio && (
                  <>
                    <p className={`text-lg text-on-surface leading-relaxed max-w-2xl font-body ${bioExpanded ? '' : 'line-clamp-3'}`}>
                      {creator.bio}
                    </p>
                    <button
                      onClick={() => setBioExpanded(v => !v)}
                      className="text-sm text-primary mt-1 hover:underline"
                    >
                      {bioExpanded ? t('creator.collapse') : t('creator.showMore')}
                    </button>
                  </>
                )}
              </div>
              <div className="flex gap-4 lg:justify-end">
                {[
                  { value: formatCount(creator.postCount),       label: t('creatorPage.stats.posts') },
                  { value: formatCount(creator.likeCount),       label: t('creatorPage.stats.likes') },
                  { value: formatCount(creator.subscriberCount), label: t('creatorPage.stats.tips'), highlight: true },
                ].map(stat => (
                  <div key={stat.label} className="bg-surface-container-lowest px-5 py-4 rounded-xl border border-outline-variant/10 shadow-[0_4px_20px_rgba(25,28,30,0.03)] flex-1 lg:flex-none flex flex-col items-center justify-center">
                    <span className={`text-2xl font-bold ${stat.highlight ? 'text-primary' : 'text-on-surface'}`}>{stat.value}</span>
                    <span className="text-xs text-on-surface-variant font-medium uppercase tracking-wider mt-1">{stat.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Filter tabs */}
            <div className="mt-12 flex gap-3 overflow-x-auto pb-4">
              <button
                onClick={() => setPostTab('all')}
                className={`px-6 py-2 rounded-full font-medium whitespace-nowrap transition-colors ${postTab === 'all' ? 'bg-on-surface text-surface' : 'bg-surface-container-lowest text-on-surface border border-outline-variant/20 hover:bg-surface-container-low'}`}
              >
                {t('creatorPage.tabs.allPosts')}
              </button>
              <button
                onClick={() => setPostTab('locked')}
                className={`px-6 py-2 rounded-full font-medium border border-outline-variant/20 whitespace-nowrap flex items-center gap-2 transition-colors ${postTab === 'locked' ? 'bg-on-surface text-surface' : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'}`}
              >
                <span className="material-symbols-outlined text-[18px]">lock</span>
                {t('creatorPage.tabs.lockedContent')}
              </button>
            </div>

            {/* Post grid */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPosts.length === 0 ? (
                <div className="col-span-full text-center py-12 text-on-surface-variant">
                  <span className="material-symbols-outlined text-4xl mb-3 block">article</span>
                  <p className="text-sm">{t('creator.noPosts')}</p>
                </div>
              ) : (
                filteredPosts.map(post => <PostCard key={post.id} post={post} creator={creator} />)
              )}
            </div>
          </div>

        </div>
      </div>

      <BottomNav />
    </>
  )
}
