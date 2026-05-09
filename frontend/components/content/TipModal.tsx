'use client'

import { useState, useEffect, useRef } from 'react'
import { useT } from '@/lib/i18n'

interface TipModalProps {
  creatorName: string
  onClose: () => void
  onSuccess: () => void
}

const PRESET_AMOUNTS = [50, 100, 200, 500, 1000]

function getPaymentMethods(t: (key: string, vars?: Record<string, string | number>) => string) {
  return [
    {
      group: t('tipModal.groups.taiwan'),
      options: [
        { value: 'credit_tw', label: t('tipModal.methods.creditTw.label'), note: t('tipModal.methods.creditTw.note') },
        { value: 'atm', label: t('tipModal.methods.atm.label'), note: t('tipModal.methods.atm.note') },
        { value: 'familymart', label: t('tipModal.methods.familymart.label'), note: t('tipModal.methods.familymart.note') },
        { value: '711', label: t('tipModal.methods.sevenEleven.label'), note: t('tipModal.methods.sevenEleven.note') },
      ],
    },
    {
      group: t('tipModal.groups.international'),
      options: [
        { value: 'credit_global', label: t('tipModal.methods.creditGlobal.label'), note: t('tipModal.methods.creditGlobal.note') },
      ],
    },
  ]
}

export default function TipModal({ creatorName, onClose, onSuccess }: TipModalProps) {
  const t = useT()
  const [amount, setAmount]   = useState<number>(100)
  const [custom, setCustom]   = useState('')
  const [payment, setPayment] = useState('credit_tw')
  const [message, setMessage] = useState('')
  const [step, setStep]       = useState<'select' | 'confirm' | 'done'>('select')
  const [payOpen, setPayOpen] = useState(false)
  const payRef                = useRef<HTMLDivElement>(null)

  const finalAmount = custom ? Number(custom) : amount

  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (payRef.current && !payRef.current.contains(e.target as Node)) setPayOpen(false)
    }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [])

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  const PAYMENT_METHODS = getPaymentMethods(t)
  const selectedPayment = PAYMENT_METHODS.flatMap(g => g.options).find(o => o.value === payment)!

  function handleConfirm() {
    if (!finalAmount || finalAmount < 30) return
    setStep('confirm')
  }

  function handlePay() {
    // TODO: hook into real payment gateway
    setStep('done')
    onSuccess()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-surface-container-lowest rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/10">
          <h2 className="font-bold text-on-surface font-headline">
            {step === 'done' ? t('tipModal.done.title') : t('tipModal.title', { name: creatorName })}
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Done state */}
        {step === 'done' && (
          <div className="px-6 py-10 flex flex-col items-center gap-3 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-1">
              <span className="material-symbols-outlined text-primary text-[32px] fill-icon">favorite</span>
            </div>
            <p className="font-semibold text-on-surface text-lg">{t('tipModal.done.amountThanks', { amount: finalAmount })}</p>
            <p className="text-sm text-on-surface-variant">{t('tipModal.done.desc')}</p>
            <button
              onClick={onClose}
              className="mt-4 px-8 py-2.5 bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-full text-sm font-semibold shadow-md shadow-primary/20"
            >
              {t('nav.close')}
            </button>
          </div>
        )}

        {/* Confirm state */}
        {step === 'confirm' && (
          <div className="px-6 py-5 flex flex-col gap-4">
            <div className="bg-surface-container-low rounded-xl p-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">{t('tipModal.confirm.amount')}</span>
                <span className="font-bold text-on-surface">NT$ {finalAmount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">{t('tipModal.confirm.paymentMethod')}</span>
                <span className="font-medium text-on-surface">{selectedPayment.label}</span>
              </div>
              {message && (
                <div className="flex justify-between gap-4">
                  <span className="text-on-surface-variant flex-shrink-0">{t('tipModal.confirm.message')}</span>
                  <span className="text-on-surface text-right text-xs">{message}</span>
                </div>
              )}
            </div>
            <p className="text-xs text-on-surface-variant text-center">{t('tipModal.confirm.noteEta', { eta: selectedPayment.note })}</p>
            <button
              onClick={handlePay}
              className="w-full py-3 bg-gradient-to-br from-secondary to-secondary-container text-on-secondary font-bold rounded-full shadow-md transition-shadow hover:shadow-lg"
            >
              {t('tipModal.confirm.payCta', { amount: finalAmount })}
            </button>
            <button
              onClick={() => setStep('select')}
              className="w-full py-2 text-sm text-on-surface-variant hover:text-on-surface transition-colors"
            >
              {t('tipModal.confirm.backEdit')}
            </button>
          </div>
        )}

        {/* Select state */}
        {step === 'select' && (
          <div className="px-6 py-5 flex flex-col gap-4">

            {/* Amount presets */}
            <div>
              <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-3">{t('tipModal.select.amountTitle')}</p>
              <div className="grid grid-cols-5 gap-2">
                {PRESET_AMOUNTS.map(a => (
                  <button
                    key={a}
                    onClick={() => { setAmount(a); setCustom('') }}
                    className={`py-2 rounded-xl text-sm font-bold transition-all ${
                      amount === a && !custom
                        ? 'bg-secondary/15 text-secondary ring-1 ring-secondary/30'
                        : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
              <div className="mt-2 relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-on-surface-variant/60">NT$</span>
                <input
                  type="number"
                  min={30}
                  value={custom}
                  onChange={e => { setCustom(e.target.value); setAmount(0) }}
                  placeholder={t('tipModal.select.customPlaceholder')}
                  className="w-full pl-12 pr-3 py-2.5 text-sm border-0 rounded-xl bg-surface-container-low text-on-surface placeholder-on-surface-variant/50 focus:outline-none focus:ring-1 focus:ring-secondary/30 transition-colors"
                />
              </div>
            </div>

            {/* Payment method */}
            <div ref={payRef} className="relative">
              <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-2">{t('tipModal.select.paymentMethod')}</p>
              <button
                onClick={() => setPayOpen(v => !v)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-surface-container-low text-sm text-on-surface hover:bg-surface-container transition-colors"
              >
                <span>{selectedPayment.label}</span>
                <div className="flex items-center gap-1 text-on-surface-variant">
                  <span className="text-xs">{selectedPayment.note}</span>
                  <span className="material-symbols-outlined text-[16px]">expand_more</span>
                </div>
              </button>

              {payOpen && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-surface-container-lowest rounded-xl shadow-card z-10 overflow-hidden border border-outline-variant/10">
                  {PAYMENT_METHODS.map(group => (
                    <div key={group.group}>
                      <p className="px-4 py-2 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider bg-surface-container-low/50">
                        {group.group}
                      </p>
                      {group.options.map(opt => (
                        <button
                          key={opt.value}
                          onClick={() => { setPayment(opt.value); setPayOpen(false) }}
                          className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between transition-colors ${
                            payment === opt.value
                              ? 'bg-primary/8 text-primary'
                              : 'text-on-surface hover:bg-surface-container-low'
                          }`}
                        >
                          <span>{opt.label}</span>
                          <span className="text-xs text-on-surface-variant">{opt.note}</span>
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Optional message */}
            <div>
              <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-2">{t('tipModal.select.messageOptional')}</p>
              <textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                maxLength={100}
                rows={2}
                placeholder={t('tipModal.select.messagePlaceholder')}
                className="w-full px-4 py-2.5 text-sm border-0 rounded-xl bg-surface-container-low text-on-surface placeholder-on-surface-variant/50 focus:outline-none focus:ring-1 focus:ring-secondary/30 resize-none transition-colors"
              />
              <p className="text-right text-xs text-on-surface-variant/60 mt-0.5">{message.length}/100</p>
            </div>

            <button
              onClick={handleConfirm}
              disabled={!finalAmount || finalAmount < 30}
              className="w-full py-3 bg-gradient-to-br from-secondary to-secondary-container text-on-secondary font-bold rounded-full shadow-md shadow-secondary/20 disabled:opacity-40 disabled:cursor-not-allowed transition-shadow hover:shadow-secondary/30"
            >
              {finalAmount && finalAmount >= 30 ? t('tipModal.select.tipCta', { amount: finalAmount }) : t('tipModal.select.tipCtaDisabled')}
            </button>

            <p className="text-xs text-on-surface-variant text-center">
              {t('tipModal.select.notice')}
            </p>
          </div>
        )}

      </div>
    </div>
  )
}
