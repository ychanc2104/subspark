"use client"

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'

import CreatorStudioShell from '@/components/creator/CreatorStudioShell'
import RequireCreator from '@/components/auth/RequireCreator'
import { listCreatorWithdrawals } from '@/lib/api'
import type { CreatorWithdrawal } from '@/lib/types'

function statusLabel(status: CreatorWithdrawal['status']): string {
  if (status === 'pending' || status === 'processing' || status === 'approved') return '審核中'
  if (status === 'paid') return '已入帳'
  if (status === 'rejected') return '已拒絕'
  return '已取消'
}

export default function CreatorWithdrawHistoryPage() {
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
        setError(e instanceof Error ? e.message : '載入提領紀錄失敗')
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
        title="提領流程（步驟 2）"
        subtitle="確認結果與歷史紀錄（對應 specs/創作者提領流程2）"
      >
        <section className="bg-surface-container-lowest rounded-2xl p-6 shadow-card mb-4">
          <h2 className="text-lg font-bold mb-2">提領申請已建立</h2>
          <p className="text-sm text-on-surface-variant mb-4">你的申請已送出，系統會在審核完成後透過通知中心提醒。</p>
          <div className="flex gap-3">
            <Link href="/creator/withdraw" className="px-4 py-2.5 rounded-full bg-surface-container-low text-on-surface">返回修改</Link>
            <Link href="/creator/studio" className="px-4 py-2.5 rounded-full bg-gradient-to-br from-primary to-primary-container text-on-primary">回主控台</Link>
          </div>
        </section>

        <section className="bg-surface-container-lowest rounded-2xl p-6 shadow-card">
          <h3 className="text-base font-bold mb-3">歷史提領紀錄</h3>
          {error && <p className="mb-3 text-sm text-error">{error}</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-on-surface-variant border-b border-outline-variant/20">
                  <th className="py-2 pr-3">申請編號</th>
                  <th className="py-2 pr-3">日期</th>
                  <th className="py-2 pr-3">金額</th>
                  <th className="py-2">狀態</th>
                </tr>
              </thead>
              <tbody>
                {!loading && rows.length === 0 && (
                  <tr>
                    <td className="py-4 text-on-surface-variant" colSpan={4}>目前還沒有提領紀錄。</td>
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
                        {statusLabel(row.status)}
                      </span>
                    </td>
                  </tr>
                ))}
                {loading && (
                  <tr>
                    <td className="py-4 text-on-surface-variant" colSpan={4}>載入中...</td>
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

