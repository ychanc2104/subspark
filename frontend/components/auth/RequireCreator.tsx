'use client'

import Link from 'next/link'
import { useViewerRole } from '@/lib/viewerRole'

export default function RequireCreator({ children }: { children: React.ReactNode }) {
  const { canUseAuthFeatures, canPost } = useViewerRole()

  if (canPost) return <>{children}</>

  return (
	<div className="max-w-2xl mx-auto mt-8 bg-surface-container-lowest rounded-2xl p-8 shadow-card">
	  <h2 className="text-2xl font-bold text-on-surface mb-2">此頁面僅開放創作者</h2>
	  <p className="text-on-surface-variant mb-6">
		{canUseAuthFeatures ? '請先完成創作者申請後再使用後台功能。' : '請先登入，並完成創作者申請後再使用後台功能。'}
	  </p>
	  <div className="flex gap-3">
		<Link href="/home" className="px-4 py-2.5 rounded-full bg-surface-container-low text-on-surface">回首頁</Link>
		<Link
		  href={canUseAuthFeatures ? '/become-creator' : '/login'}
		  className="px-4 py-2.5 rounded-full bg-gradient-to-br from-primary to-primary-container text-on-primary"
		>
		  {canUseAuthFeatures ? '前往申請創作者' : '前往登入'}
		</Link>
	  </div>
	</div>
  )
}

