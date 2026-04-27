'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import Header from '@/components/layout/Header'
import BottomNav from '@/components/layout/BottomNav'
import { getPaymentStatus } from '@/lib/api'
import type { PaymentStatus } from '@/lib/types'

function PaymentReturnContent() {
  const searchParams = useSearchParams()
  const paymentId = searchParams.get('id')
  const [payment, setPayment] = useState<PaymentStatus | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!paymentId) {
      setError('Missing payment id in URL.')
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
        setError(err instanceof Error ? err.message : 'Unknown error')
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
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">發生錯誤</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{error}</p>
        </>
      )}

      {!error && !payment && (
        <>
          <div className="text-5xl mb-4">⏳</div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">查詢付款狀態中…</h1>
        </>
      )}

      {payment && payment.status === 'pending' && (
        <>
          <div className="text-5xl mb-4 animate-pulse">⏳</div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">等待付款確認</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            金額：NT$ {payment.amount}<br />
            {payment.provider === 'ecpay' ? '綠界' : payment.provider} 確認入帳中，請稍候…
          </p>
        </>
      )}

      {payment && payment.status === 'paid' && (
        <>
          <div className="text-5xl mb-4">✅</div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">付款成功！</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            訂閱已啟用，可以開始享受會員權益。
          </p>
          <Link
            href="/"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition-colors"
          >
            回到首頁
          </Link>
        </>
      )}

      {payment && (payment.status === 'failed' || payment.status === 'cancelled' || payment.status === 'expired') && (
        <>
          <div className="text-5xl mb-4">❌</div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">付款未完成</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            請再試一次，或聯絡客服協助。
          </p>
          <Link
            href="/"
            className="inline-block border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 text-sm font-medium px-6 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            回到首頁
          </Link>
        </>
      )}
    </div>
  )
}

export default function PaymentReturnPage() {
  return (
    <>
      <Header />
      <main className="pt-14 min-h-screen flex items-center justify-center px-4 pb-20 md:pb-10 bg-gray-50 dark:bg-gray-950">
        <Suspense fallback={<div className="text-sm text-gray-500">載入中…</div>}>
          <PaymentReturnContent />
        </Suspense>
      </main>
      <BottomNav />
    </>
  )
}
