"use client"

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'

import CreatorStudioShell from '@/components/creator/CreatorStudioShell'
import RequireCreator from '@/components/auth/RequireCreator'
import { listCreatorWithdrawals } from '@/lib/api'
import type { CreatorWithdrawal } from '@/lib/types'
import { useT } from '@/lib/i18n'

function statusLabel(
  status: CreatorWithdrawal['status'],
  t: (key: string, vars?: Record<string, string | number>) => string,
): string {
  if (status === 'pending' || status === 'processing' || status === 'approved') return t('creatorWithdrawHistoryPage.status.reviewing')
  if (status === 'paid') return t('creatorWithdrawHistoryPage.status.paid')
  if (status === 'rejected') return t('creatorWithdrawHistoryPage.status.rejected')
  return t('creatorWithdrawHistoryPage.status.cancelled')
}

export default function CreatorWithdrawHistoryPage() {
  const t = useT()
  const [createdId, setCreatedId] = useState<string | null>(null)
  const [rows, setRows] = useState<CreatorWithdrawal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCreatedId(new URLSearchParams(window.location.search).get('id'))
    }
  }, [])

  useEffect(() => {
    let mounted = true
    listCreatorWithdrawals()
      .then((data) => {
        if (!mounted) return
        setRows(data)
      })
      .catch((e) => {
        if (!mounted) return
        setError(e instanceof Error ? e.message : t('creatorWithdrawHistoryPage.errors.load'))
      })
      .finally(() => {
        if (!mounted) return
        setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const highlighted = useMemo(() => new Set(createdId ? [createdId] : []), [createdId])

  return (
    <RequireCreator>
      <CreatorStudioShell
        active="withdraw"
        title={t('creatorWithdrawHistoryPage.title')}
        subtitle={t('creatorWithdrawHistoryPage.subtitle')}
      >
        <section className="bg-surface-container-lowest rounded-2xl p-6 shadow-card mb-4">
          <h2 className="text-lg font-bold mb-2">{t('creatorWithdrawHistoryPage.created.title')}</h2>
          <p className="text-sm text-on-surface-variant mb-4">{t('creatorWithdrawHistoryPage.created.desc')}</p>
          <div className="flex gap-3">
            <Link href="/creator/withdraw" className="px-4 py-2.5 rounded-full bg-surface-container-low text-on-surface">{t('creatorWithdrawHistoryPage.created.backEdit')}</Link>
            <Link href="/creator/studio" className="px-4 py-2.5 rounded-full bg-gradient-to-br from-primary to-primary-container text-on-primary">{t('creatorWithdrawHistoryPage.created.backDashboard')}</Link>
          </div>
        </section>

        <section className="bg-surface-container-lowest rounded-2xl p-6 shadow-card">
          <h3 className="text-base font-bold mb-3">{t('creatorWithdrawHistoryPage.table.title')}</h3>
          {error && <p className="mb-3 text-sm text-error">{error}</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-on-surface-variant border-b border-outline-variant/20">
                  <th className="py-2 pr-3">{t('creatorWithdrawHistoryPage.table.requestNo')}</th>
                  <th className="py-2 pr-3">{t('creatorWithdrawHistoryPage.table.date')}</th>
                  <th className="py-2 pr-3">{t('creatorWithdrawHistoryPage.table.amount')}</th>
                  <th className="py-2">{t('creatorWithdrawHistoryPage.table.status')}</th>
                </tr>
              </thead>
              <tbody>
                {!loading && rows.length === 0 && (
                  <tr>
                    <td className="py-4 text-on-surface-variant" colSpan={4}>{t('creatorWithdrawHistoryPage.table.empty')}</td>
                  </tr>
                )}
                {rows.map(row => (
                  <tr
                    key={row.id}
                    className={`border-b border-outline-variant/10 last:border-0 ${highlighted.has(row.id) ? 'bg-primary/5' : ''}`}
                  >
                    <td className="py-3 pr-3 font-medium">{row.requestNo}</td>
                    <td className="py-3 pr-3 text-on-surface-variant">{new Date(row.createdAt).toLocaleDateString('zh-TW')}</td>
                    <td className="py-3 pr-3">NT$ {row.amount.toLocaleString('zh-TW')}</td>
                    <td className="py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs ${row.status === 'paid' ? 'bg-secondary-container text-on-secondary-container' : 'bg-primary/10 text-primary'}`}>
                        {statusLabel(row.status, t)}
                      </span>
                    </td>
                  </tr>
                ))}
                {loading && (
                  <tr>
                    <td className="py-4 text-on-surface-variant" colSpan={4}>{t('creatorWithdrawHistoryPage.table.loading')}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </CreatorStudioShell>
    </RequireCreator>
  )
}

