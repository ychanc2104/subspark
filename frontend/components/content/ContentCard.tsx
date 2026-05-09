'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { Content } from '@/data/mockContent'
import { countryFlag } from '@/data/mockContent'
import TipModal from './TipModal'
import { likePost, unlikePost, savePost, unsavePost } from '@/lib/api'
import { useViewerRole } from '@/lib/viewerRole'
import { useT } from '@/lib/i18n'

function timeAgoFromIso(iso: string, t: (key: string, vars?: Record<string, string | number>) => string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (diff < 60) return t('card.timeAgo.s', { n: diff })
  if (diff < 3600) return t('card.timeAgo.m', { n: Math.floor(diff / 60) })
  if (diff < 86400) return t('card.timeAgo.h', { n: Math.floor(diff / 3600) })
  return t('card.timeAgo.d', { n: Math.floor(diff / 86400) })
}

function formatCount(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M'
  if (n >= 1000)      return (n / 1000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, '') + 'k'
  return String(n)
}

function parseInitialCount(s: string): number {
  const m = s.match(/^([\d.]+)([KM])?$/i)
  if (!m) return 0
  const n = parseFloat(m[1])
  if (m[2]?.toUpperCase() === 'K') return Math.round(n * 1000)
  if (m[2]?.toUpperCase() === 'M') return Math.round(n * 1_000_000)
  return Math.round(n)
}

export default function ContentCard({ content }: { content: Content }) {
  const t = useT()
  const router = useRouter()
  const [isLiked, setIsLiked]     = useState(content.isLiked ?? false)
  const [isSaved, setIsSaved]     = useState(content.isSaved ?? false)
  const [likeCount, setLikeCount] = useState(parseInitialCount(content.likes))
  const [saveCount, setSaveCount] = useState(parseInitialCount(content.saves))
  const [isTipped, setIsTipped]   = useState(false)
  const [tipCount, setTipCount]   = useState(content.tips)
  const [showTip, setShowTip]     = useState(false)

  const { canUseAuthFeatures } = useViewerRole()
  const flag = countryFlag[content.creator.country] ?? ''

  function requireAuth(): boolean {
    if (canUseAuthFeatures) return true
    router.push('/login')
    return false
  }

  async function handleLike() {
    if (!requireAuth()) return
    const next = !isLiked
    setIsLiked(next)
    setLikeCount(c => c + (next ? 1 : -1))
    try {
      const result = next ? await likePost(content.id) : await unlikePost(content.id)
      setIsLiked(result.isLiked)
      setLikeCount(result.likeCount)
    } catch {
      setIsLiked(!next)
      setLikeCount(c => c + (next ? -1 : 1))
    }
  }

  async function handleSave() {
    if (!requireAuth()) return
    const next = !isSaved
    setIsSaved(next)
    setSaveCount(c => c + (next ? 1 : -1))
    try {
      const result = next ? await savePost(content.id) : await unsavePost(content.id)
      setIsSaved(result.isSaved)
      setSaveCount(result.saveCount)
    } catch {
      setIsSaved(!next)
      setSaveCount(c => c + (next ? -1 : 1))
    }
  }

  return (
    <>
      {/* Mobile card */}
      <article
        data-testid="content-card"
        className="md:hidden rounded-2xl overflow-hidden bg-surface-container-lowest"
      >
        <div className="flex items-center gap-3 px-4 pt-4 pb-3 border-b border-surface-container-low">
          <Link href={`/creator/${content.creator.slug}`} className="flex-shrink-0">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${content.creator.avatarColor} hover:opacity-80 transition-opacity`}>
              <span className="text-white font-bold text-sm">{content.creator.name.charAt(0)}</span>
            </div>
          </Link>
          <div className="flex-1 min-w-0">
            <Link href={`/creator/${content.creator.slug}`} className="text-sm font-semibold text-on-surface truncate block hover:text-primary transition-colors">
              {content.creator.name}
            </Link>
            <p className="text-xs text-on-surface-variant">
              {content.creator.handle}
              {content.postedAt && <span suppressHydrationWarning> · {timeAgoFromIso(content.postedAt, t)}</span>}
            </p>
          </div>
          {content.isPremium && (
            <span className="text-[10px] font-bold bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded-full">{t('card.pro')}</span>
          )}
          <span suppressHydrationWarning className="text-base">{flag}</span>
        </div>

        <div className="px-4 py-4">
          <p className="text-sm font-semibold text-on-surface mb-2 leading-snug">{content.description}</p>
          {content.body && (
            <p className="text-sm text-on-surface-variant whitespace-pre-line leading-relaxed">{content.body}</p>
          )}
        </div>

        <div className="flex items-center gap-5 px-4 py-3 border-t border-surface-container-low">
          <button onClick={handleLike} aria-pressed={isLiked}
            className={`flex items-center gap-1.5 transition-colors active:scale-110 ${isLiked ? 'text-primary' : 'text-on-surface-variant hover:text-primary'}`}>
            <span className={`material-symbols-outlined text-[20px] ${isLiked ? 'fill-icon' : ''}`}>favorite</span>
            <span className="text-xs font-medium">{formatCount(likeCount)}</span>
          </button>
          <button onClick={handleSave} aria-pressed={isSaved}
            className={`flex items-center gap-1.5 transition-colors active:scale-110 ${isSaved ? 'text-secondary' : 'text-on-surface-variant hover:text-secondary'}`}>
            <span className={`material-symbols-outlined text-[20px] ${isSaved ? 'fill-icon' : ''}`}>bookmark</span>
            <span className="text-xs font-medium">{formatCount(saveCount)}</span>
          </button>
          <button onClick={() => { if (requireAuth()) setShowTip(true) }}
            className={`flex items-center gap-1.5 transition-colors active:scale-110 ml-auto ${isTipped ? 'text-tertiary' : 'text-on-surface-variant hover:text-tertiary'}`}>
            <span className="material-symbols-outlined text-[20px]">payments</span>
            <span className="text-xs font-medium">{tipCount}</span>
          </button>
        </div>
      </article>

      {/* Desktop card */}
      <article
        data-testid="content-card"
        className="hidden md:block bg-surface-container-lowest rounded-2xl shadow-card overflow-hidden transition-transform duration-300 hover:-translate-y-0.5 group"
      >
        <div className="p-4 flex items-center gap-3">
          <Link href={`/creator/${content.creator.slug}`} className="flex-shrink-0">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${content.creator.avatarColor} hover:opacity-80 transition-opacity`}>
              <span className="text-white font-bold text-sm">{content.creator.name.charAt(0)}</span>
            </div>
          </Link>
          <div className="flex-1 min-w-0">
            <Link href={`/creator/${content.creator.slug}`} className="text-sm font-semibold text-on-surface hover:text-primary transition-colors truncate block">
              {content.creator.name}
            </Link>
            <p className="text-xs text-on-surface-variant">
              {content.postedAt && <span suppressHydrationWarning>{timeAgoFromIso(content.postedAt, t)}</span>}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {content.isPremium && (
              <span className="text-[10px] font-bold bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded-full">{t('card.pro')}</span>
            )}
            <span suppressHydrationWarning className="text-base">{flag}</span>
          </div>
        </div>

        <div className="px-4 pb-2">
          {content.description && (
            <p className="text-sm font-semibold text-on-surface mb-2 leading-snug">{content.description}</p>
          )}
          {content.body && (
            <p className="text-sm text-on-surface-variant leading-relaxed line-clamp-4">{content.body}</p>
          )}
        </div>

        <div className="px-4 py-3 flex items-center gap-4 border-t border-outline-variant/10">
          <button onClick={handleLike} aria-pressed={isLiked}
            className={`flex items-center gap-1 transition-colors ${isLiked ? 'text-primary' : 'text-on-surface-variant hover:text-primary'}`}>
            <span className={`material-symbols-outlined text-[20px] ${isLiked ? 'fill-icon' : ''}`}>favorite</span>
            <span className="text-xs font-medium">{formatCount(likeCount)}</span>
          </button>
          <button onClick={handleSave} aria-pressed={isSaved}
            className={`flex items-center gap-1 transition-colors ${isSaved ? 'text-secondary' : 'text-on-surface-variant hover:text-secondary'}`}>
            <span className={`material-symbols-outlined text-[20px] ${isSaved ? 'fill-icon' : ''}`}>bookmark</span>
            <span className="text-xs font-medium">{formatCount(saveCount)}</span>
          </button>
          <button onClick={() => { if (requireAuth()) setShowTip(true) }}
            className={`flex items-center gap-1 transition-colors ${isTipped ? 'text-tertiary' : 'text-on-surface-variant hover:text-tertiary'}`}>
            <span className="material-symbols-outlined text-[20px]">payments</span>
            <span className="text-xs font-medium">{tipCount}</span>
          </button>
        </div>
      </article>

      {showTip && (
        <TipModal
          creatorName={content.creator.name}
          onClose={() => setShowTip(false)}
          onSuccess={() => { setIsTipped(true); setTipCount(v => v + 1) }}
        />
      )}
    </>
  )
}
