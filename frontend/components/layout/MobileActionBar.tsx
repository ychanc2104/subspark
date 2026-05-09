'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useT } from '@/lib/i18n'
import type { FeedFilter } from '@/lib/types'
import { useViewerRole } from '@/lib/viewerRole'
import BecomeCreatorPromptModal from '@/components/creator/BecomeCreatorPromptModal'

interface MobileActionBarProps {
  activeFilter: FeedFilter
  onFilterChange: (f: FeedFilter) => void
}

export default function MobileActionBar({ activeFilter, onFilterChange }: MobileActionBarProps) {
  const t = useT()
  const router = useRouter()
  const { canUseAuthFeatures, canPost, role } = useViewerRole()
  const [showBecomeCreatorModal, setShowBecomeCreatorModal] = useState(false)
  const becomeCreatorPath = `/become-creator?devRole=${role}`

  function toggle(f: FeedFilter) {
    onFilterChange(activeFilter === f ? 'all' : f)
  }

  const items = [
    {
      key: 'post',
      label: canPost ? t('sidebar.post') : canUseAuthFeatures ? t('profile.becomeCreator') : t('nav.login'),
      isActive: false,
      onClick: () => {
        if (canPost) {
          router.push('/post/new')
          return
        }
        if (canUseAuthFeatures) {
          setShowBecomeCreatorModal(true)
          return
        }
        router.push('/login')
      },
    },
    {
      key: 'liked',
      label: t('sidebar.liked'),
      isActive: activeFilter === 'liked',
      onClick: () => toggle('liked'),
    },
    {
      key: 'saved',
      label: t('sidebar.saved'),
      isActive: activeFilter === 'saved',
      onClick: () => toggle('saved'),
    },
    {
      key: 'subscribed',
      label: t('sidebar.subscribed'),
      isActive: activeFilter === 'subscribed',
      onClick: () => toggle('subscribed'),
    },
  ]

  return (
    <div className="md:hidden fixed top-20 left-0 right-0 z-40 bg-surface-container-lowest/90 backdrop-blur-[10px] border-b border-outline-variant/10">
      <div className="flex items-center h-11 overflow-x-auto scrollbar-none px-4 gap-2">
        {items.map(item => (
          <button
            key={item.key}
            onClick={item.onClick}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              item.isActive
                ? 'bg-primary/10 text-primary'
                : 'text-on-surface-variant hover:bg-surface-container-low'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <BecomeCreatorPromptModal
        open={showBecomeCreatorModal}
        onClose={() => setShowBecomeCreatorModal(false)}
        onConfirm={() => {
          setShowBecomeCreatorModal(false)
          router.push(becomeCreatorPath)
        }}
      />
    </div>
  )
}
