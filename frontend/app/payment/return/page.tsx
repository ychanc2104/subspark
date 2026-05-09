'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import Header from '@/components/layout/Header'
import BottomNav from '@/components/layout/BottomNav'
import { getPaymentStatus } from '@/lib/api'
import type { PaymentStatus } from '@/lib/types'
import { useT } from '@/lib/i18n'

function PaymentReturnContent() {
  const t = useT()
  const searchParams = useSearchParams()
  const paymentId = searchParams.get('id')
  const [payment, setPayment] = useState<PaymentStatus | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!paymentId) {
      setError(t('paymentReturnPage.errors.missingId'))
      return
    }

    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null

    async function poll() {
      if (!paymentId) return
      try {
        const status = await getPaymentStatus(paymentId)
        if (cancelled) return
        setPayment(status)
        if (status.status === 'pending') {
          timer = setTimeout(poll, 2000)
        }
      } catch (err) {
        if (cancelled) return
        setError(err instanceof Error ? err.message : t('paymentReturnPage.errors.unknown'))
      }
    }

    poll()
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [paymentId])

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-8 max-w-md w-full text-center">
      {error && (
        <>
          <div className="text-5xl mb-4">⚠️</div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{t('paymentReturnPage.errorTitle')}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{error}</p>
        </>
      )}

      {!error && !payment && (
        <>
          <div className="text-5xl mb-4">⏳</div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{t('paymentReturnPage.loadingTitle')}</h1>
        </>
      )}

      {payment && payment.status === 'pending' && (
        <>
          <div className="text-5xl mb-4 animate-pulse">⏳</div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{t('paymentReturnPage.pending.title')}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {t('paymentReturnPage.pending.amount', { amount: payment.amount })}<br />
            {t('paymentReturnPage.pending.providerChecking', { provider: payment.provider === 'ecpay' ? t('paymentReturnPage.providers.ecpay') : payment.provider })}
          </p>
        </>
      )}

      {payment && payment.status === 'paid' && (
        <>
          <div className="text-5xl mb-4">✅</div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{t('paymentReturnPage.paid.title')}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            {t('paymentReturnPage.paid.desc')}
          </p>
          <Link
            href="/"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition-colors"
          >
            {t('paymentReturnPage.backHome')}
          </Link>
        </>
      )}

      {payment && (payment.status === 'failed' || payment.status === 'cancelled' || payment.status === 'expired') && (
        <>
          <div className="text-5xl mb-4">❌</div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{t('paymentReturnPage.failed.title')}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            {t('paymentReturnPage.failed.desc')}
          </p>
          <Link
            href="/"
            className="inline-block border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 text-sm font-medium px-6 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            {t('paymentReturnPage.backHome')}
          </Link>
        </>
      )}
    </div>
  )
}

export default function PaymentReturnPage() {
  const t = useT()

  return (
    <>
      <Header />
      <main className="pt-14 min-h-screen flex items-center justify-center px-4 pb-20 md:pb-10 bg-gray-50 dark:bg-gray-950">
        <Suspense fallback={<div className="text-sm text-gray-500">{t('paymentReturnPage.loading')}</div>}>
          <PaymentReturnContent />
        </Suspense>
      </main>
      <BottomNav />
    </>
  )
}
