import Link from 'next/link'

interface CreatorStudioShellProps {
  title: string
  subtitle?: string
  active: 'studio' | 'withdraw' | 'settings'
  children: React.ReactNode
}

const NAV_ITEMS = [
  { key: 'studio', href: '/creator/studio', icon: 'insights', label: '數據分析' },
  { key: 'withdraw', href: '/creator/withdraw', icon: 'account_balance_wallet', label: '提領管理' },
  { key: 'settings', href: '/creator/settings', icon: 'settings_suggest', label: '創作者設定' },
] as const

export default function CreatorStudioShell({ title, subtitle, active, children }: CreatorStudioShellProps) {
  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <header className="sticky top-0 z-40 h-16 bg-surface-container-lowest/80 backdrop-blur-[20px] border-b border-outline-variant/10">
        <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/home" className="text-xl font-black text-primary tracking-tight">AiQan Creator Studio</Link>
            <nav className="hidden md:flex items-center gap-4 text-sm">
              {NAV_ITEMS.map(item => (
                <Link
                  key={item.key}
                  href={item.href}
                  className={active === item.key ? 'text-primary font-semibold' : 'text-on-surface-variant hover:text-on-surface'}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <Link href="/creator/withdraw" className="px-4 py-2 rounded-full bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-semibold">
            提領資金
          </Link>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6">
        <aside className="hidden md:block bg-surface-container-low rounded-2xl p-4 h-fit">
          <div className="text-sm text-on-surface-variant mb-3">創作者中心</div>
          <div className="space-y-1">
            {NAV_ITEMS.map(item => (
              <Link
                key={item.key}
                href={item.href}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                  active === item.key
                    ? 'bg-surface-container-lowest text-primary font-semibold shadow-card-sm'
                    : 'text-on-surface-variant hover:bg-surface-container-lowest'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>
        </aside>

        <main>
          <div className="mb-6">
            <h1 className="text-2xl font-bold font-headline">{title}</h1>
            {subtitle && <p className="text-sm text-on-surface-variant mt-1">{subtitle}</p>}
          </div>
          {children}
        </main>
      </div>
    </div>
  )
}

