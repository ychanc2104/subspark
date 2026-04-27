'use client'

import { useState, type ReactNode } from 'react'
import Script from 'next/script'
import Header from '@/components/layout/Header'
import Sidebar from '@/components/layout/Sidebar'
import BottomNav from '@/components/layout/BottomNav'
import type { FeedFilter } from '@/lib/types'

interface AppShellProps {
  children: ReactNode
  showSidebar?: boolean
  filter?: FeedFilter
  onFilterChange?: (next: FeedFilter) => void
}

export default function AppShell({ children, showSidebar = false, filter = 'all', onFilterChange }: AppShellProps) {
  const [internalFilter, setInternalFilter] = useState<FeedFilter>(filter)

  const activeFilter = onFilterChange ? filter : internalFilter
  const handleFilterChange = onFilterChange ?? setInternalFilter

  return (
    <>
      <Script src="https://www.tiktok.com/embed.js" strategy="lazyOnload" />
      <Header />

      <div className="pt-20 min-h-screen bg-surface pb-20 md:pb-0">
        {showSidebar ? (
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-0 gap-8 md:flex">
            <Sidebar activeFilter={activeFilter} onFilterChange={handleFilterChange} />
            <main className="flex-1 min-w-0 max-w-2xl mx-auto px-4 py-8">{children}</main>
          </div>
        ) : (
          <main>{children}</main>
        )}
      </div>

      <BottomNav />
    </>
  )
}


