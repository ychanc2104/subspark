"use client"

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'

import CreatorStudioShell from '@/components/creator/CreatorStudioShell'
import RequireCreator from '@/components/auth/RequireCreator'
import { createCreatorWithdrawal, getCreatorWithdrawalSummary } from '@/lib/api'
import type { CreatorWithdrawalSummary } from '@/lib/types'
import { useT } from '@/lib/i18n'

export default function CreatorWithdrawPage() {
  const t = useT()
  const router = useRouter()
  const [summary, setSummary] = useState<CreatorWithdrawalSummary | null>(null)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [accountId, setAccountId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    getCreatorWithdrawalSummary()
      .then((data) => {
        if (!mounted) return
        setSummary(data)
        setAccountId(data.payoutAccounts[0]?.id ?? '')
      })
      .catch((e) => {
        if (!mounted) return
        setError(e instanceof Error ? e.message : t('creatorWithdrawPage.errors.load'))
      })
    return () => {
      mounted = false
    }
  }, [])

  const amountValue = useMemo(() => Number(amount || 0), [amount])

  async function handleSubmit() {
    if (!summary) return
    setSubmitting(true)
    setError(null)
    try {
      const created = await createCreatorWithdrawal({
        amount: amountValue,
        payoutAccountId: accountId || undefined,
        note: note.trim() || undefined,
      })
      router.push(`/creator/withdraw/history?id=${created.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('creatorWithdrawPage.errors.create'))
    } finally {
      setSubmitting(false)
    }
  }

  const canSubmit = Boolean(
    summary
    && accountId
    && amountValue >= (summary?.minimumWithdrawal ?? 500)
    && amountValue <= (summary?.withdrawableBalance ?? 0)
    && !submitting,
  )

  return (
    <RequireCreator>
      <CreatorStudioShell
        active="withdraw"
        title={t('creatorWithdrawPage.title')}
        subtitle={t('creatorWithdrawPage.subtitle')}
      >
        {error && <div className="mb-4 rounded-xl bg-error-container/30 px-4 py-3 text-sm text-on-error-container">{error}</div>}
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-4">
          <section className="bg-surface-container-lowest rounded-2xl p-6 shadow-card">
            <h2 className="text-lg font-bold mb-4">{t('creatorWithdrawPage.form.title')}</h2>
            <div className="space-y-4">
              <label className="block">
                <span className="text-sm text-on-surface-variant">{t('creatorWithdrawPage.form.account')}</span>
                <select value={accountId} onChange={e => setAccountId(e.target.value)} className="mt-1 w-full rounded-xl bg-surface-container-low border-0 px-3 py-3 text-sm">
                  {(summary?.payoutAccounts ?? []).map(acc => (
                    <option key={acc.id} value={acc.id}>{acc.bankCode} / {acc.bankAccountMasked}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm text-on-surface-variant">{t('creatorWithdrawPage.form.amount')}</span>
                <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder={t('creatorWithdrawPage.form.amountPlaceholder')} className="mt-1 w-full rounded-xl bg-surface-container-low border-0 px-3 py-3 text-sm" />
              </label>
              <label className="block">
                <span className="text-sm text-on-surface-variant">{t('creatorWithdrawPage.form.note')}</span>
                <textarea rows={3} value={note} onChange={e => setNote(e.target.value)} placeholder={t('creatorWithdrawPage.form.notePlaceholder')} className="mt-1 w-full rounded-xl bg-surface-container-low border-0 px-3 py-3 text-sm resize-none" />
              </label>
              <div className="flex gap-3 pt-2">
                <button onClick={() => router.push('/creator/studio')} className="px-5 py-2.5 rounded-full bg-surface-container-low text-on-surface">{t('creatorWithdrawPage.form.cancel')}</button>
                <button onClick={handleSubmit} disabled={!canSubmit} className="px-5 py-2.5 rounded-full bg-gradient-to-br from-primary to-primary-container text-on-primary font-semibold disabled:opacity-50">
                  {submitting ? t('creatorWithdrawPage.form.submitting') : t('creatorWithdrawPage.form.next')}
                </button>
              </div>
            </div>
          </section>

          <section className="bg-surface-container-lowest rounded-2xl p-6 shadow-card">
            <h2 className="text-lg font-bold mb-4">{t('creatorWithdrawPage.summary.title')}</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-on-surface-variant">{t('creatorWithdrawPage.summary.withdrawable')}</span><span className="font-semibold">NT$ {(summary?.withdrawableBalance ?? 0).toLocaleString('zh-TW')}</span></div>
              <div className="flex justify-between"><span className="text-on-surface-variant">{t('creatorWithdrawPage.summary.processing')}</span><span>NT$ {(summary?.processingWithdrawal ?? 0).toLocaleString('zh-TW')}</span></div>
              <div className="flex justify-between"><span className="text-on-surface-variant">{t('creatorWithdrawPage.summary.minimum')}</span><span>NT$ {(summary?.minimumWithdrawal ?? 500).toLocaleString('zh-TW')}</span></div>
              <div className="pt-3 border-t border-outline-variant/20 text-on-surface-variant">{t('creatorWithdrawPage.summary.note')}</div>
            </div>
          </section>
        </div>
      </CreatorStudioShell>
    </RequireCreator>
  )
}

