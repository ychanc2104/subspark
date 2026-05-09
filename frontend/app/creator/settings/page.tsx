'use client'

import { useEffect, useState } from 'react'

import CreatorStudioShell from '@/components/creator/CreatorStudioShell'
import RequireCreator from '@/components/auth/RequireCreator'
import { getCreatorPortalSettings, updateCreatorPortalSettings } from '@/lib/api'
import { useT } from '@/lib/i18n'

export default function CreatorSettingsPage() {
  const t = useT()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [monthlyPrice, setMonthlyPrice] = useState(199)
  const [singleUnlockPrice, setSingleUnlockPrice] = useState(49)
  const [allowComment, setAllowComment] = useState(true)
  const [watermark, setWatermark] = useState(true)
  const [bankCode, setBankCode] = useState('')
  const [bankAccount, setBankAccount] = useState('')
  const [accountName, setAccountName] = useState('')

  useEffect(() => {
    let mounted = true
    getCreatorPortalSettings()
      .then((data) => {
        if (!mounted) return
        setMonthlyPrice(data.monthlyPrice)
        setSingleUnlockPrice(data.singleUnlockPrice)
        setAllowComment(data.allowNonSubscriberComment)
        setWatermark(data.watermarkEnabled)
        setBankCode(data.payoutAccount?.bankCode ?? '')
        setBankAccount('')
        setAccountName(data.payoutAccount?.accountName ?? '')
      })
      .catch((e) => {
        if (!mounted) return
        setError(e instanceof Error ? e.message : t('creatorSettings.errors.load'))
      })
      .finally(() => {
        if (!mounted) return
        setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  async function handleSave() {
    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      const payoutBankCode = bankCode.trim()
      const payoutBankAccount = bankAccount.trim()
      await updateCreatorPortalSettings({
        monthlyPrice,
        singleUnlockPrice,
        allowNonSubscriberComment: allowComment,
        watermarkEnabled: watermark,
        payoutBankCode: payoutBankCode && payoutBankAccount ? payoutBankCode : undefined,
        payoutBankAccount: payoutBankCode && payoutBankAccount ? payoutBankAccount : undefined,
        payoutAccountName: accountName.trim() || undefined,
      })
      setNotice(t('creatorSettings.saved'))
      setBankAccount('')
    } catch (e) {
      setError(e instanceof Error ? e.message : t('creatorSettings.errors.save'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <RequireCreator>
      <CreatorStudioShell
        active="settings"
        title={t('creatorSettings.title')}
        subtitle={t('creatorSettings.subtitle')}
      >
        {loading && <p className="mb-4 text-sm text-on-surface-variant">{t('creatorSettings.loading')}</p>}
        {error && <p className="mb-4 text-sm text-error">{error}</p>}
        {notice && <p className="mb-4 text-sm text-tertiary">{notice}</p>}
        <div className="space-y-4">
          <section className="bg-surface-container-lowest rounded-2xl p-6 shadow-card">
            <h2 className="text-lg font-bold mb-4">{t('creatorSettings.sections.plan.title')}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-sm text-on-surface-variant">{t('creatorSettings.sections.plan.monthlyLabel')}</span>
                <input type="number" value={monthlyPrice} onChange={e => setMonthlyPrice(Number(e.target.value || 0))} className="mt-1 w-full rounded-xl bg-surface-container-low border-0 px-3 py-3 text-sm" />
              </label>
              <label className="block">
                <span className="text-sm text-on-surface-variant">{t('creatorSettings.sections.plan.singleUnlockLabel')}</span>
                <input type="number" value={singleUnlockPrice} onChange={e => setSingleUnlockPrice(Number(e.target.value || 0))} className="mt-1 w-full rounded-xl bg-surface-container-low border-0 px-3 py-3 text-sm" />
              </label>
            </div>
          </section>

          <section className="bg-surface-container-lowest rounded-2xl p-6 shadow-card">
            <h2 className="text-lg font-bold mb-4">{t('creatorSettings.sections.protection.title')}</h2>
            <div className="space-y-3 text-sm">
              <label className="flex items-center justify-between rounded-xl bg-surface-container-low px-4 py-3">
                <span>{t('creatorSettings.sections.protection.allowNonSubscriberComment')}</span>
                <input type="checkbox" className="rounded" checked={allowComment} onChange={e => setAllowComment(e.target.checked)} />
              </label>
              <label className="flex items-center justify-between rounded-xl bg-surface-container-low px-4 py-3">
                <span>{t('creatorSettings.sections.protection.watermark')}</span>
                <input type="checkbox" className="rounded" checked={watermark} onChange={e => setWatermark(e.target.checked)} />
              </label>
            </div>
          </section>

          <section className="bg-surface-container-lowest rounded-2xl p-6 shadow-card">
            <h2 className="text-lg font-bold mb-4">{t('creatorSettings.sections.payout.title')}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input placeholder={t('creatorSettings.sections.payout.bankCode')} className="rounded-xl bg-surface-container-low border-0 px-3 py-3 text-sm" value={bankCode} onChange={e => setBankCode(e.target.value)} />
              <input placeholder={t('creatorSettings.sections.payout.account')} className="rounded-xl bg-surface-container-low border-0 px-3 py-3 text-sm md:col-span-2" value={bankAccount} onChange={e => setBankAccount(e.target.value)} />
              <input placeholder={t('creatorSettings.sections.payout.accountNameOptional')} className="rounded-xl bg-surface-container-low border-0 px-3 py-3 text-sm md:col-span-3" value={accountName} onChange={e => setAccountName(e.target.value)} />
            </div>
            <button onClick={handleSave} disabled={saving || loading} className="mt-4 px-5 py-2.5 rounded-full bg-gradient-to-br from-primary to-primary-container text-on-primary font-semibold disabled:opacity-50">{saving ? t('creatorSettings.saving') : t('creatorSettings.sections.payout.save')}</button>
          </section>
        </div>
      </CreatorStudioShell>
    </RequireCreator>
  )
}

