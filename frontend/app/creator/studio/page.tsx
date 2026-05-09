"use client"

import { useEffect, useMemo, useState } from 'react'

import RequireCreator from '@/components/auth/RequireCreator'
import CreatorStudioShell from '@/components/creator/CreatorStudioShell'
import { getCreatorStudioSummary } from '@/lib/api'
import type { CreatorStudioSummary } from '@/lib/types'
import { useT } from '@/lib/i18n'

export default function CreatorStudioPage() {
  const t = useT()
  const [summary, setSummary] = useState<CreatorStudioSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    getCreatorStudioSummary()
      .then((data) => {
        if (!mounted) return
        setSummary(data)
      })
      .catch((e) => {
        if (!mounted) return
        setError(e instanceof Error ? e.message : t('creatorStudioPage.errors.load'))
      })
    return () => {
      mounted = false
    }
  }, [])

  const cards = useMemo(() => {
    if (!summary) return []
    const money = new Intl.NumberFormat('zh-TW')
    return [
      { label: t('creatorStudioPage.cards.monthlyRevenue'), value: `NT$ ${money.format(summary.monthlyRevenue)}`, delta: summary.monthlyRevenueDeltaPct },
      { label: t('creatorStudioPage.cards.activeSubscribers'), value: money.format(summary.activeSubscribers), delta: summary.activeSubscribersDeltaPct },
      { label: t('creatorStudioPage.cards.messageEngagement'), value: `${summary.messageEngagementRate}%`, delta: summary.messageEngagementRateDeltaPct },
      { label: t('creatorStudioPage.cards.weeklyTips'), value: `NT$ ${money.format(summary.weeklyTipTotal)}`, delta: summary.weeklyTipTotalDeltaPct },
    ]
  }, [summary, t])

  return (
    <RequireCreator>
      <CreatorStudioShell
        active="studio"
        title={t('creatorStudioPage.title')}
        subtitle={t('creatorStudioPage.subtitle')}
      >
        {error && <div className="mb-4 rounded-xl bg-error-container/30 px-4 py-3 text-sm text-on-error-container">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {cards.map(card => (
            <article key={card.label} className="bg-surface-container-lowest rounded-2xl p-5 shadow-card">
              <p className="text-sm text-on-surface-variant">{card.label}</p>
              <p className="text-2xl font-bold mt-2">{card.value}</p>
              <p className={`text-xs mt-1 ${card.delta >= 0 ? 'text-tertiary' : 'text-error'}`}>
                {card.delta >= 0 ? '+' : ''}{card.delta}%
              </p>
            </article>
          ))}
          {!summary && !error && (
            <article className="bg-surface-container-lowest rounded-2xl p-5 shadow-card col-span-full text-sm text-on-surface-variant">
              {t('creatorStudioPage.loading')}
            </article>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <section className="lg:col-span-2 bg-surface-container-lowest rounded-2xl p-6 shadow-card min-h-[320px]">
            <h2 className="text-lg font-bold mb-3">{t('creatorStudioPage.recent.title')}</h2>
            <div className="space-y-3">
              {(summary?.recentPosts ?? []).map((post) => (
                <div key={post.postId} className="flex items-center justify-between rounded-xl bg-surface-container-low px-4 py-3">
                  <div>
                    <p className="font-medium">{post.title}</p>
                    <p className="text-xs text-on-surface-variant">{t('creatorStudioPage.recent.publishedAt', { date: new Date(post.publishedAt).toLocaleDateString('zh-TW') })}</p>
                  </div>
                  <span className="text-sm text-on-surface-variant">{t('creatorStudioPage.recent.engagement', { label: post.engagementLabel })}</span>
                </div>
              ))}
              {summary && summary.recentPosts.length === 0 && <p className="text-sm text-on-surface-variant">{t('creatorStudioPage.recent.empty')}</p>}
            </div>
          </section>

          <section className="bg-surface-container-lowest rounded-2xl p-6 shadow-card min-h-[320px]">
            <h2 className="text-lg font-bold mb-3">{t('creatorStudioPage.reminders.title')}</h2>
            <ul className="space-y-3 text-sm text-on-surface-variant">
              {(summary?.reminders ?? []).map(reminder => (
                <li key={reminder} className="rounded-xl bg-surface-container-low p-3">{reminder}</li>
              ))}
            </ul>
          </section>
        </div>
      </CreatorStudioShell>
    </RequireCreator>
  )
}

