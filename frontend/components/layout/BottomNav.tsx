'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useT } from '@/lib/i18n'
import { useViewerRole } from '@/lib/viewerRole'

const NAV_ITEMS = [
  { labelKey: 'nav.home',          href: '/home',          icon: 'home',         iconActive: 'home' },
  { labelKey: 'nav.messages',      href: '/messages',     icon: 'chat',         iconActive: 'chat' },
  { labelKey: 'nav.notifications', href: '/notifications',icon: 'notifications',iconActive: 'notifications' },
  { labelKey: 'nav.profile',       href: '/profile',      icon: 'person',       iconActive: 'person' },
]

export default function BottomNav() {
  const pathname = usePathname()
  const t = useT()
  const { canUseAuthFeatures } = useViewerRole()

  const navItems = canUseAuthFeatures
    ? NAV_ITEMS
    : [
        { labelKey: 'nav.home', href: '/home', icon: 'home', iconActive: 'home' },
        { labelKey: 'nav.login', href: '/login', icon: 'login', iconActive: 'login' },
      ]

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface-container-lowest/90 backdrop-blur-[10px] border-t border-outline-variant/10">
      <div className="flex">
        {navItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex-1 flex flex-col items-center gap-0.5 py-3 transition-colors ${
                active ? 'text-primary' : 'text-on-surface-variant'
              }`}
            >
              <span className={`material-symbols-outlined text-[22px] ${active ? 'fill-icon' : ''}`}>
                {active ? item.iconActive : item.icon}
              </span>
              <span className="text-[10px] font-medium">{t(item.labelKey)}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
