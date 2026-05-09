'use client'

import Link from 'next/link'
import { useState, useEffect, useRef } from 'react'
import { useTheme } from 'next-themes'
import { getNotifications, markAllNotificationsRead } from '@/lib/api'
import type { AppNotification } from '@/lib/types'
import { timeAgo } from '@/lib/utils'
import { useT, useLocale, LOCALES } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n'
import { useViewerRole, type ViewerRole } from '@/lib/viewerRole'
import { supabase, setLocalAccessToken } from '@/lib/supabase'

// ─── Theme Toggle ────────────────────────────────────────────────────────────

function ThemeToggle() {
  const t = useT()
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  if (!mounted) return <div className="w-10 h-10" />
  const isDark = resolvedTheme === 'dark'
  return (
    <button
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className="w-10 h-10 flex items-center justify-center text-on-surface-variant hover:opacity-80 transition-all duration-300"
      aria-label={isDark ? t('header.theme.toLight') : t('header.theme.toDark')}
    >
      <span className="material-symbols-outlined text-[22px]">
        {isDark ? 'light_mode' : 'dark_mode'}
      </span>
    </button>
  )
}

// ─── Language Switcher ───────────────────────────────────────────────────────

function LangSwitcher() {
  const t = useT()
  const { locale, setLocale } = useLocale()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-outline-variant/50 text-on-surface-variant hover:bg-surface-container-low transition-all text-sm font-medium"
      >
        <span className="material-symbols-outlined text-[18px]">language</span>
        <span className="hidden sm:inline">{t('nav.language')}</span>
        <span className="material-symbols-outlined text-[18px]">expand_more</span>
      </button>
      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-44 bg-surface-container-lowest rounded-xl shadow-card z-50 py-1 border border-outline-variant/10"
          onClick={e => e.stopPropagation()}
        >
          {LOCALES.map(l => (
            <button
              key={l.code}
              onClick={() => { setLocale(l.code as Locale); setOpen(false) }}
              className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${
                locale === l.code
                  ? 'text-primary font-medium bg-primary/5'
                  : 'text-on-surface-variant hover:bg-surface-container-low'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Notification Dropdown ───────────────────────────────────────────────────

function NotifDropdown() {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [notifs, setNotifs] = useState<AppNotification[]>([])
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => { getNotifications().then(setNotifs) }, [])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const unreadCount = notifs.filter(n => !n.read).length

  function handleOpen() {
    setOpen(v => !v)
    if (!open && unreadCount > 0) {
      markAllNotificationsRead()
      setNotifs(n => n.map(x => ({ ...x, read: true })))
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={handleOpen}
        className="relative w-10 h-10 flex items-center justify-center text-on-surface-variant hover:opacity-80 transition-all duration-300"
        aria-label={t('nav.notifications')}
      >
        <span className="material-symbols-outlined text-[22px]">notifications</span>
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 bg-primary text-on-primary text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-80 max-h-96 overflow-y-auto bg-surface-container-lowest rounded-xl shadow-card z-50 border border-outline-variant/10"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-surface-container-low">
            <p className="text-sm font-semibold text-on-surface">{t('notifications.title')}</p>
            <button onClick={() => setOpen(false)} className="text-xs text-on-surface-variant hover:text-on-surface">✕</button>
          </div>
          {notifs.length === 0 ? (
            <p className="text-center text-sm text-on-surface-variant py-8">{t('notifications.empty')}</p>
          ) : (
            notifs.map(n => (
              <div
                key={n.id}
                className={`flex items-start gap-3 px-4 py-3 border-b border-surface-container-low last:border-0 hover:bg-surface-container-low transition-colors ${
                  !n.read ? 'bg-primary/5' : ''
                }`}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-on-surface">{n.actorName}</p>
                  <p className="text-xs text-on-surface-variant mt-0.5 line-clamp-2">{n.body}</p>
                  <p className="text-[10px] text-on-surface-variant/60 mt-1">{timeAgo(n.createdAt)}</p>
                </div>
                {!n.read && <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-1.5" />}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

function DevRoleSwitcher() {
  const t = useT()
  const { role, setRole, showRoleSwitcher } = useViewerRole()

  if (!showRoleSwitcher) return null

  return (
    <label className="hidden lg:flex items-center gap-2 text-xs text-on-surface-variant">
      <span>{t('header.role.label')}</span>
      <select
        value={role}
        onChange={(e) => setRole(e.target.value as ViewerRole)}
        className="bg-surface-container-low rounded-md px-2 py-1 border-0 focus:outline-none focus:ring-1 focus:ring-primary/30 text-on-surface"
      >
        <option value="guest">{t('header.role.guest')}</option>
        <option value="member">{t('header.role.member')}</option>
        <option value="creator">{t('header.role.creator')}</option>
      </select>
    </label>
  )
}

// ─── Main Header ─────────────────────────────────────────────────────────────

export default function Header() {
  const t = useT()
  const { canUseAuthFeatures } = useViewerRole()

  async function handleLogout() {
    // Clear both auth modes: Supabase session + backend app token.
    if (supabase) {
      await supabase.auth.signOut().catch(() => {})
    }
    setLocalAccessToken(null)
    window.location.href = '/login'
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-surface-container-lowest/80 backdrop-blur-[20px] shadow-nav h-20 transition-colors">
      <div className="flex items-center justify-between px-8 h-full max-w-7xl mx-auto">

        {/* Logo */}
        <div className="flex items-center gap-8">
          <Link href="/home" className="text-2xl font-black text-primary tracking-tight font-headline">
            AiQan
          </Link>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-2 mr-1">
            <Link href="/home" className="text-on-surface-variant hover:opacity-80 transition-all duration-300 flex items-center justify-center w-10 h-10" aria-label={t('nav.home')}>
              <span className="material-symbols-outlined">home</span>
            </Link>
            {canUseAuthFeatures && (
              <Link href="/messages" className="text-on-surface-variant hover:opacity-80 transition-all duration-300 flex items-center justify-center w-10 h-10" aria-label={t('nav.messages')}>
                <span className="material-symbols-outlined">chat</span>
              </Link>
            )}
          </div>

          {canUseAuthFeatures && <NotifDropdown />}
          <ThemeToggle />
          <LangSwitcher />
          <DevRoleSwitcher />

          {canUseAuthFeatures ? (
            <>
              <Link
                href="/profile"
                className="w-10 h-10 rounded-full overflow-hidden border-2 border-primary/20 ml-1 flex-shrink-0 bg-surface-container-high flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity"
              >
                <span className="material-symbols-outlined text-on-surface-variant text-[20px]">person</span>
              </Link>
              <button
                onClick={handleLogout}
                className="hidden sm:inline-flex items-center justify-center h-10 px-3 rounded-full border border-outline-variant/30 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
              >
                {t('nav.logout')}
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="bg-gradient-to-br from-primary to-primary-container text-on-primary px-5 py-2 rounded-full font-medium text-sm ml-1"
            >
              {t('nav.login')}
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
