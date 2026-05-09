'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { FeedFilter } from '@/lib/types'
import { useT } from '@/lib/i18n'
import { useViewerRole } from '@/lib/viewerRole'
import BecomeCreatorPromptModal from '@/components/creator/BecomeCreatorPromptModal'

interface SidebarProps {
  activeFilter?: FeedFilter
  onFilterChange?: (f: FeedFilter) => void
}

const FILTER_ITEMS = [
  { filter: 'all' as FeedFilter, icon: 'dynamic_feed', labelKey: 'feed.latest' },
  { filter: 'liked' as FeedFilter, icon: 'favorite', labelKey: 'sidebar.liked' },
  { filter: 'saved' as FeedFilter, icon: 'bookmarks', labelKey: 'sidebar.saved' },
  { filter: 'subscribed' as FeedFilter, icon: 'group_add', labelKey: 'sidebar.subscribed' },
]

export default function Sidebar({ activeFilter = 'all', onFilterChange }: SidebarProps) {
  const t = useT()
  const router = useRouter()
  const { canUseAuthFeatures, canPost, role } = useViewerRole()
  const [showBecomeCreatorModal, setShowBecomeCreatorModal] = useState(false)
  const becomeCreatorPath = `/become-creator?devRole=${role}`

  function handleFilter(f: FeedFilter) {
    onFilterChange?.(activeFilter === f ? 'all' : f)
  }

  return (
    <aside className="hidden md:flex flex-col gap-2 p-4 sticky top-20 h-[calc(100vh-80px)] w-64 bg-surface">
      <div className="mb-6 px-4">
        <h2 className="text-xl font-bold bg-gradient-to-br from-primary to-primary-container bg-clip-text text-transparent">AiQan</h2>
        <p className="text-on-surface-variant text-xs mt-1">{t('sidebar.gallery')}</p>
      </div>

      <nav className="flex flex-col gap-1">
        {FILTER_ITEMS.filter(item => canUseAuthFeatures || item.filter === 'all').map(item => {
          const isActive = activeFilter === item.filter
          return (
            <button
              key={item.filter}
              onClick={() => handleFilter(item.filter)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-left transition-all duration-200 ${
                isActive
                  ? 'bg-surface-container-lowest text-primary shadow-card-sm'
                  : 'text-on-surface-variant hover:bg-surface-container-low hover:translate-x-1'
              }`}
            >
              <span className={`material-symbols-outlined text-[22px] ${isActive ? 'fill-icon' : ''}`}>
                {item.icon}
              </span>
              {t(item.labelKey)}
            </button>
          )
        })}

        {canPost ? (
          <button
            onClick={() => router.push('/post/new')}
            className="mt-4 w-full py-3.5 bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-full font-bold shadow-md hover:shadow-lg transition-shadow"
          >
            {t('sidebar.post')}
          </button>
        ) : canUseAuthFeatures ? (
          <button
            onClick={() => setShowBecomeCreatorModal(true)}
            className="mt-4 w-full py-3.5 bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-full font-bold shadow-md hover:shadow-lg transition-shadow"
          >
            {t('profile.becomeCreator')}
          </button>
        ) : !canUseAuthFeatures ? (
          <button
            onClick={() => router.push('/login')}
            className="mt-4 w-full py-3.5 bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-full font-bold shadow-md hover:shadow-lg transition-shadow"
          >
            {t('nav.login')}
          </button>
        ) : null}
      </nav>

      <div className="mt-auto px-4 pb-4">
        {canPost && (
          <div className="mb-3 flex flex-wrap gap-2">
            <Link href="/creator/studio" className="text-xs px-2.5 py-1.5 rounded-full bg-surface-container-lowest text-on-surface-variant hover:text-primary transition-colors">
              {t('sidebar.creatorStudio')}
            </Link>
            <Link href="/creator/settings" className="text-xs px-2.5 py-1.5 rounded-full bg-surface-container-lowest text-on-surface-variant hover:text-primary transition-colors">
              {t('sidebar.creatorSettings')}
            </Link>
          </div>
        )}

        <div className="flex flex-wrap gap-x-3 gap-y-2 text-xs text-on-surface-variant/70">
          <Link href="/" className="hover:text-primary transition-colors">{t('landing.footerWelcome')}</Link>
          <Link href="/home" className="hover:text-primary transition-colors">{t('landing.footerHome')}</Link>
          <Link href="/faq" className="hover:text-primary transition-colors">{t('landing.footerFaq')}</Link>
          <Link href="#" className="hover:text-primary transition-colors">{t('landing.footerPrivacy')}</Link>
          <Link href="#" className="hover:text-primary transition-colors">{t('landing.footerTerms')}</Link>
          <Link href="#" className="hover:text-primary transition-colors">{t('landing.footerRefund')}</Link>
        </div>
        <p className="text-xs text-on-surface-variant/50 mt-4">© 2024 AiQan.</p>
      </div>

      <BecomeCreatorPromptModal
        open={showBecomeCreatorModal}
        onClose={() => setShowBecomeCreatorModal(false)}
        onConfirm={() => {
          setShowBecomeCreatorModal(false)
          router.push(becomeCreatorPath)
        }}
      />
    </aside>
  )
}
