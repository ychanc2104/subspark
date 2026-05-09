'use client'

import Link from 'next/link'
import { useViewerRole } from '@/lib/viewerRole'
import { useT } from '@/lib/i18n'

export default function RequireCreator({ children }: { children: React.ReactNode }) {
  const { canUseAuthFeatures, canPost, role } = useViewerRole()
  const t = useT()

  if (canPost) return <>{children}</>

  return (
			<div className="max-w-2xl mx-auto mt-8 bg-surface-container-lowest rounded-2xl p-8 shadow-card">
			  <h2 className="text-2xl font-bold text-on-surface mb-2">{t('requireCreator.title')}</h2>
			  <p className="text-on-surface-variant mb-6">
				{canUseAuthFeatures ? t('requireCreator.descMember') : t('requireCreator.descGuest')}
			  </p>
			  <div className="flex gap-3">
				<Link href="/home" className="px-4 py-2.5 rounded-full bg-surface-container-low text-on-surface">{t('requireCreator.backHome')}</Link>
				<Link
				  href={canUseAuthFeatures ? `/become-creator?devRole=${role}` : '/login'}
				  className="px-4 py-2.5 rounded-full bg-gradient-to-br from-primary to-primary-container text-on-primary"
				>
				  {canUseAuthFeatures ? t('requireCreator.toCreator') : t('requireCreator.toLogin')}
				</Link>
			  </div>
			</div>
  )
}

