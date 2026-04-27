'use client'

import { useEffect, useState } from 'react'
import { getFeed } from '@/lib/api'
import type { FeedFilter } from '@/lib/types'
import type { Content } from '@/data/mockContent'
import ContentCard from './ContentCard'
import { useT } from '@/lib/i18n'

interface ContentFeedProps {
  filter?: FeedFilter
}

export default function ContentFeed({ filter = 'all' }: ContentFeedProps) {
  const t = useT()
  const [contents, setContents] = useState<Content[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    getFeed(filter).then(data => {
      setContents(data)
      setLoading(false)
    })
  }, [filter])

  const emptyIcon = filter === 'liked' ? 'favorite' : filter === 'saved' ? 'bookmark' : filter === 'subscribed' ? 'star' : 'inbox'

  return (
    <>
      {/* Mobile feed */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="rounded-2xl bg-surface-container-lowest animate-pulse overflow-hidden">
            <div className="h-28 bg-surface-container-high" />
            <div className="p-4 space-y-2">
              <div className="h-3 rounded bg-surface-container w-2/3" />
              <div className="h-3 rounded bg-surface-container w-1/2" />
            </div>
          </div>
        ) : contents.length === 0 ? (
          <div className="flex items-center justify-center rounded-2xl py-20 text-on-surface-variant bg-surface-container-lowest">
            <div className="text-center">
              <span className="material-symbols-outlined text-5xl mb-3 block">{emptyIcon}</span>
              <p className="text-sm">{t(`feed.empty.${filter}`)}</p>
            </div>
          </div>
        ) : (
          contents.map(content => <ContentCard key={content.id} content={content} />)
        )}
      </div>

      {/* Desktop feed */}
      <div className="hidden md:block flex-1 pb-20">
        <h1 className="sr-only">{t(`feed.${filter}`)}</h1>

        {loading && (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-surface-container-lowest rounded-2xl animate-pulse overflow-hidden">
                <div className="h-28 bg-surface-container-high" />
                <div className="p-4 space-y-2">
                  <div className="h-3 bg-surface-container-high rounded w-1/3" />
                  <div className="h-3 bg-surface-container rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && contents.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
            <span className="material-symbols-outlined text-5xl mb-3">{emptyIcon}</span>
            <p className="text-sm font-medium">{t(`feed.empty.${filter}`)}</p>
          </div>
        )}

        {!loading && contents.length > 0 && (
          <div className="space-y-12">
            {contents.map(content => (
              <ContentCard key={content.id} content={content} />
            ))}
          </div>
        )}
      </div>
    </>
  )
}
