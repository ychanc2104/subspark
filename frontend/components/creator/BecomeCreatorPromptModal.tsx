'use client'

import { useT } from '@/lib/i18n'

interface BecomeCreatorPromptModalProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
}

export default function BecomeCreatorPromptModal({ open, onClose, onConfirm }: BecomeCreatorPromptModalProps) {
  const t = useT()
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-on-surface/40 backdrop-blur-md px-4"
      onClick={onClose}
    >
      <div
        className="bg-surface-container-lowest w-full max-w-md rounded-3xl p-8 shadow-[0_24px_40px_-8px_rgba(25,28,30,0.08)] relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-6 right-6 text-on-surface-variant hover:text-on-surface transition-colors"
          aria-label={t('nav.close')}
        >
          <span className="material-symbols-outlined">close</span>
        </button>

        <div className="w-16 h-16 rounded-full bg-surface-container-low flex items-center justify-center mb-6 mx-auto">
          <span className="material-symbols-outlined text-4xl text-primary fill-icon">stars</span>
        </div>

        <div className="text-center mb-8">
          <h2 className="text-2xl font-headline font-bold text-on-surface mb-3 tracking-tight">{t('profile.creatorLocked')}</h2>
          <p className="text-on-surface-variant leading-relaxed text-sm px-2">
            {t('becomeCreator.ctaDesc')}
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={onConfirm}
            className="w-full py-3.5 rounded-full bg-gradient-to-br from-primary to-primary-container text-on-primary font-semibold text-base shadow-md hover:shadow-lg transition-all"
          >
            {t('profile.becomeCreator')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3.5 rounded-full bg-surface-container-lowest text-on-surface font-medium text-base border border-outline-variant/20 hover:bg-surface-container-low transition-colors"
          >
            {t('profile.cancel')}
          </button>
        </div>
      </div>
    </div>
  )
}

