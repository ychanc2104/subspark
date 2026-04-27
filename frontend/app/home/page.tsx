'use client'

import { useState } from 'react'
import AppShell from '@/components/layout/AppShell'
import ContentFeed from '@/components/content/ContentFeed'
import type { FeedFilter } from '@/lib/types'

export default function HomePage() {
  const [filter, setFilter] = useState<FeedFilter>('all')

  return (
    <AppShell showSidebar filter={filter} onFilterChange={setFilter}>
      <ContentFeed filter={filter} />
    </AppShell>
  )
}
