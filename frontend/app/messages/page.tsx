'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Header from '@/components/layout/Header'
import BottomNav from '@/components/layout/BottomNav'
import TipModal from '@/components/content/TipModal'
import {
  getConversations,
  getConversation,
  ensureConversationWithCreator,
  sendMessage,
  getUserProfile,
} from '@/lib/api'
import type { Conversation, Message, UserProfile } from '@/lib/types'
import { timeAgo } from '@/lib/utils'
import { useViewerRole } from '@/lib/viewerRole'
import { useT } from '@/lib/i18n'

type TabFilter = 'all' | 'priority' | 'unread'
type CallType = 'video' | 'voice'

interface ActiveCall {
  type: CallType
  participantName: string
  limitMinutes: number
  startedAt: Date
}

// ─── Start Call Modal ─────────────────────────────────────────────────────────

const DURATION_OPTIONS = [15, 30, 60, 90] as const

interface SpecialTemplate {
  id: string
  title: string
  body: string
}

function getSpecialTemplates(t: (key: string, vars?: Record<string, string | number>) => string): SpecialTemplate[] {
  return [
    {
      id: 'welcome',
      title: t('messagesPage.special.templates.welcome.title'),
      body: t('messagesPage.special.templates.welcome.body'),
    },
    {
      id: 'reminder',
      title: t('messagesPage.special.templates.reminder.title'),
      body: t('messagesPage.special.templates.reminder.body'),
    },
    {
      id: 'thanks',
      title: t('messagesPage.special.templates.thanks.title'),
      body: t('messagesPage.special.templates.thanks.body'),
    },
  ]
}

function StartCallModal({
  callType,
  participantName,
  onClose,
  onStart,
}: {
  callType: CallType
  participantName: string
  onClose: () => void
  onStart: (minutes: number) => void
}) {
  const t = useT()
  const [duration, setDuration] = useState<number>(30)
  const [custom, setCustom] = useState('')
  const [useCustom, setUseCustom] = useState(false)

  const effectiveMinutes = useCustom ? parseInt(custom) || 0 : duration
  const isVideo = callType === 'video'

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className="relative bg-surface-container-lowest rounded-2xl w-full max-w-sm shadow-2xl z-10"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-outline-variant/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="material-symbols-outlined text-primary text-[22px]">{isVideo ? 'videocam' : 'call'}</span>
              </div>
              <h2 className="font-bold text-on-surface text-base">
                {t('messagesPage.call.startTitle', {
                  type: isVideo ? t('messagesPage.call.video') : t('messagesPage.call.voice'),
                })}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
          <p className="text-sm text-on-surface-variant mt-2">
            {t('messagesPage.call.limitedWith', { name: participantName })}
          </p>
        </div>

        {/* Duration picker */}
        <div className="px-6 py-5">
          <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-3">{t('messagesPage.call.durationLimit')}</p>

          <div className="grid grid-cols-4 gap-2 mb-3">
            {DURATION_OPTIONS.map(mins => (
              <button
                key={mins}
                onClick={() => { setDuration(mins); setUseCustom(false) }}
                className={`py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  !useCustom && duration === mins
                    ? 'bg-primary/10 text-primary ring-1 ring-primary/20'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {t('messagesPage.call.minutesShort', { n: mins })}
              </button>
            ))}
          </div>

          {/* Custom duration */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setUseCustom(true)}
              className={`text-xs px-3 py-2 rounded-xl transition-colors ${
                useCustom
                  ? 'bg-primary/10 text-primary ring-1 ring-primary/20'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              {t('messagesPage.call.custom')}
            </button>
            {useCustom && (
              <input
                type="number"
                min={1}
                max={240}
                value={custom}
                onChange={e => setCustom(e.target.value)}
                placeholder={t('messagesPage.call.minutesPlaceholder')}
                autoFocus
                className="w-24 text-sm border-0 rounded-xl px-3 py-2 bg-surface-container-low text-on-surface focus:outline-none focus:ring-1 focus:ring-primary/30"
              />
            )}
          </div>

          {effectiveMinutes > 0 && (
            <p className="text-xs text-on-surface-variant mt-2">
              {t('messagesPage.call.autoEnd', { minutes: effectiveMinutes })}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="px-6 pb-6 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl bg-surface-container-low text-on-surface-variant text-sm font-medium hover:bg-surface-container transition-colors"
          >
            {t('messagesPage.call.cancel')}
          </button>
          <button
            onClick={() => effectiveMinutes > 0 && onStart(effectiveMinutes)}
            disabled={effectiveMinutes <= 0}
            className="flex-1 py-3 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-primary/20 hover:shadow-primary/30 transition-shadow"
          >
            {t('messagesPage.call.start')}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Call Window (floating popup) ────────────────────────────────────────────

interface CallWindowProps {
  call: ActiveCall
  onEnd: () => void
  onSendMessage: (text: string) => void
  onSendFile: (file: File) => void
}

function CallWindow({ call, onEnd, onSendMessage, onSendFile }: CallWindowProps) {
  const t = useT()
  const [elapsed, setElapsed] = useState(0)
  const [micOn, setMicOn] = useState(true)
  const [camOn, setCamOn] = useState(call.type === 'video')
  const [chatInput, setChatInput] = useState('')
  const callFileRef = useRef<HTMLInputElement>(null)
  const isVideo = call.type === 'video'
  const limitSeconds = call.limitMinutes * 60
  const remaining = Math.max(0, limitSeconds - elapsed)
  const expired = remaining === 0

  useEffect(() => {
    const t = setInterval(() => setElapsed(s => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (elapsed >= limitSeconds) onEnd()
  }, [elapsed, limitSeconds, onEnd])

  const fmt = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  const urgentColor = remaining < 60 ? 'text-red-500' : remaining < 180 ? 'text-yellow-500' : 'text-white'

  function handleChatSend() {
    const text = chatInput.trim()
    if (!text || expired) return
    onSendMessage(text)
    setChatInput('')
  }

  function handleCallFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || expired) return
    onSendFile(file)
    e.target.value = ''
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-end sm:justify-center p-0 sm:p-4 pointer-events-none">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 pointer-events-auto" />

      <div className="relative pointer-events-auto w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl bg-gray-900 z-10 flex flex-col max-h-[90vh]">

        {/* Video / audio area */}
        <div className={`relative flex items-center justify-center flex-shrink-0 ${isVideo ? 'h-48' : 'h-32'} bg-gradient-to-br from-gray-800 to-gray-900`}>
          {/* TODO: mount Agora video stream here */}
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-14 h-14 rounded-full bg-gray-700 flex items-center justify-center text-2xl font-bold text-white">
              {call.participantName.charAt(0)}
            </div>
            <p className="text-sm text-gray-300 font-medium">{call.participantName}</p>
            <p className="text-xs text-gray-500">
              {/* TODO: replace with Agora connection status */}
              {expired ? t('messagesPage.call.ended') : t('messagesPage.call.waiting')}
            </p>
          </div>

          {/* Timer badge */}
          <div className="absolute top-3 right-3 flex items-center gap-1 bg-black/40 backdrop-blur-sm rounded-full px-3 py-1">
            <span className="text-xs text-gray-400">{t('messagesPage.call.remaining')}</span>
            <span className={`text-sm font-mono font-bold ${urgentColor}`}>{fmt(remaining)}</span>
          </div>
        </div>

        {/* Controls row */}
        <div className="flex items-center justify-center gap-4 py-4 bg-gray-900 flex-shrink-0">
          {/* Mic toggle */}
          <button
            onClick={() => setMicOn(v => !v)}
            className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
              micOn ? 'bg-gray-700 hover:bg-gray-600 text-white' : 'bg-red-600 hover:bg-red-700 text-white'
            }`}
            title={micOn ? t('messagesPage.call.micOff') : t('messagesPage.call.micOn')}
          >
            <span className="material-symbols-outlined text-[22px]">{micOn ? 'mic' : 'mic_off'}</span>
          </button>

          {/* End call */}
          <button
            onClick={onEnd}
            className="w-14 h-14 rounded-full bg-red-600 hover:bg-red-700 flex items-center justify-center text-white transition-colors"
            title={t('messagesPage.call.end')}
          >
            <span className="material-symbols-outlined text-[24px]">call_end</span>
          </button>

          {/* Camera toggle (video only) */}
          {isVideo ? (
            <button
              onClick={() => setCamOn(v => !v)}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                camOn ? 'bg-gray-700 hover:bg-gray-600 text-white' : 'bg-red-600 hover:bg-red-700 text-white'
              }`}
              title={camOn ? t('messagesPage.call.cameraOff') : t('messagesPage.call.cameraOn')}
            >
              <span className="material-symbols-outlined text-[22px]">{camOn ? 'videocam' : 'videocam_off'}</span>
            </button>
          ) : (
            <div className="w-11 h-11" />
          )}
        </div>

        {/* In-call chat input */}
        <div className={`border-t border-gray-800 px-3 py-2.5 flex-shrink-0 ${expired ? 'opacity-50' : ''}`}>
          {expired && (
            <p className="text-center text-xs text-gray-500 mb-2">{t('messagesPage.call.expiredHint')}</p>
          )}
          <div className="flex items-center gap-2">
            <input ref={callFileRef} type="file" className="hidden" onChange={handleCallFileChange} disabled={expired} />
            <button
              onClick={() => !expired && callFileRef.current?.click()}
              disabled={expired}
              className="w-8 h-8 flex items-center justify-center rounded-full text-gray-500 hover:text-gray-300 transition-colors disabled:cursor-not-allowed flex-shrink-0"
              aria-label={t('messagesPage.input.uploadFile')}
            >
              <span className="material-symbols-outlined text-[18px]">attach_file</span>
            </button>
            <input
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleChatSend()}
              placeholder={expired ? t('messagesPage.call.ended') : t('messagesPage.call.chatPlaceholder')}
              disabled={expired}
              className="flex-1 text-xs border-0 rounded-xl px-3 py-2 bg-gray-800 text-gray-200 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-primary/50 disabled:cursor-not-allowed"
            />
            <button
              onClick={handleChatSend}
              disabled={expired || !chatInput.trim()}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-container text-on-primary disabled:opacity-40 disabled:cursor-not-allowed transition-opacity flex-shrink-0"
            >
              <span className="material-symbols-outlined text-[16px]">send</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function SpecialMessageModal({
  onClose,
  onSend,
}: {
  onClose: () => void
  onSend: (template: SpecialTemplate) => void
}) {
  const t = useT()
  const templates = getSpecialTemplates(t)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div className="relative z-10 w-full max-w-md rounded-2xl bg-surface-container-lowest shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="px-6 pt-6 pb-4 border-b border-outline-variant/10 flex items-center justify-between">
          <h3 className="text-base font-bold">{t('messagesPage.special.title')}</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-surface-container-low">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="p-5 space-y-3">
          {templates.map(tpl => (
            <button
              key={tpl.id}
              onClick={() => onSend(tpl)}
              className="w-full text-left rounded-xl p-4 bg-surface-container-low hover:bg-primary/5 transition-colors"
            >
              <p className="font-semibold text-sm text-on-surface">{tpl.title}</p>
              <p className="text-xs text-on-surface-variant mt-1">{tpl.body}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function MessagesPage() {
  const t = useT()
  const { canUseAuthFeatures } = useViewerRole()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [showTip, setShowTip] = useState(false)
  const [showSpecialModal, setShowSpecialModal] = useState(false)
  const [callType, setCallType] = useState<CallType | null>(null)
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null)
  const [tab, setTab] = useState<TabFilter>('all')
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    async function loadInitialData() {
      try {
        const targetCreator = typeof window !== 'undefined'
          ? (new URLSearchParams(window.location.search).get('creator')?.trim().toLowerCase() ?? '')
          : ''
        const [convList, profile] = await Promise.all([getConversations(), getUserProfile()])
        if (cancelled) return

        let resolvedConversations = convList
        const preferred = targetCreator
          ? convList.find(c => (
            c.participantId.toLowerCase() === targetCreator
            || c.participantHandle.replace(/^@/, '').toLowerCase() === targetCreator
          ))
          : null
        let nextActiveId = preferred?.id ?? convList[0]?.id ?? null

        if (targetCreator && !preferred) {
          const ensured = await ensureConversationWithCreator(targetCreator)
          if (cancelled) return
          if (ensured) {
            resolvedConversations = [
              ensured,
              ...convList.filter(c => c.id !== ensured.id),
            ]
            nextActiveId = ensured.id
          }
        }

        setConversations(resolvedConversations)
        setUserProfile(profile)
        if (nextActiveId) {
          setActiveId(prev => prev ?? nextActiveId)
        }
      } catch (err) {
        console.error('failed to load messages page', err)
      }
    }
    loadInitialData()
    return () => { cancelled = true }
  }, [])

  const activeConv = conversations.find(c => c.id === activeId)

  useEffect(() => {
    if (activeConv) setMessages(activeConv.messages)
  }, [activeId, activeConv])

  // Poll the active conversation so read receipts animate in as the backend
  // flips is_read on older messages (see conversations.py — simulates the
  // other side reading after ~3 seconds).
  useEffect(() => {
    if (!activeId) return
    const tick = async () => {
      const c = await getConversation(activeId)
      if (c) setMessages(c.messages)
    }
    const t = setInterval(tick, 4000)
    return () => clearInterval(t)
  }, [activeId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const filtered = conversations.filter(c => {
    if (tab === 'priority') return c.isPriority
    if (tab === 'unread') return c.unread > 0
    return true
  })

  const priorityCount = conversations.filter(c => c.isPriority).length
  const unreadCount = conversations.filter(c => c.unread > 0).length

  async function handleSend() {
    if (!activeId) return
    const text = input.trim()
    if (!text) return
    const msg = await sendMessage(activeId, text)
    setMessages(prev => [...prev, msg])
    setInput('')
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !activeId) return
    const msg = await sendMessage(activeId, `${t('messagesPage.messages.filePrefix')}${file.name}`)
    setMessages(prev => [...prev, msg])
    e.target.value = ''
  }

  async function handleTipSuccess() {
    if (!activeId) return
    const msg = await sendMessage(activeId, t('messagesPage.messages.tipSuccess'), 0)
    setMessages(prev => [...prev, msg])
    setShowTip(false)
  }

  async function handleSendSpecial(template: SpecialTemplate) {
    if (!activeId) return
    const msg = await sendMessage(
      activeId,
      t('messagesPage.special.messageFormat', { title: template.title, body: template.body }),
    )
    setMessages(prev => [...prev, msg])
    setShowSpecialModal(false)
  }

  async function handleStartCall(minutes: number) {
    if (!activeId || !callType || !activeConv) return
    const label = callType === 'video' ? t('messagesPage.call.video') : t('messagesPage.call.voice')
    const icon = callType === 'video' ? '📹' : '🎙️'
    // TODO: integrate Agora — POST /api/v1/calls/token → join Agora channel
    const msg = await sendMessage(activeId, t('messagesPage.call.inviteMessage', { icon, label, minutes }))
    setMessages(prev => [...prev, msg])
    setActiveCall({ type: callType, participantName: activeConv.participantName, limitMinutes: minutes, startedAt: new Date() })
    setCallType(null)
  }

  async function handleEndCall() {
    if (!activeId || !activeCall) return
    const label = activeCall.type === 'video' ? t('messagesPage.call.video') : t('messagesPage.call.voice')
    const icon = activeCall.type === 'video' ? '📹' : '🎙️'
    const msg = await sendMessage(activeId, t('messagesPage.call.endedMessage', { icon, label }))
    setMessages(prev => [...prev, msg])
    setActiveCall(null)
  }

  const tabs: { key: TabFilter; label: string; count?: number }[] = [
    { key: 'all', label: t('messages.all') },
    { key: 'priority', label: t('messages.priority'), count: priorityCount },
    { key: 'unread', label: t('messages.unread'), count: unreadCount },
  ]

  if (!canUseAuthFeatures) {
    return (
      <>
        <Header />
        <div className="pt-24 min-h-screen bg-surface px-6">
          <div className="max-w-xl mx-auto bg-surface-container-lowest rounded-2xl p-8 shadow-card text-center">
            <h1 className="text-2xl font-bold text-on-surface mb-3">{t('messagesPage.authRequired.title')}</h1>
            <p className="text-on-surface-variant mb-6">{t('messagesPage.authRequired.desc')}</p>
            <Link href="/login" className="inline-block bg-gradient-to-br from-primary to-primary-container text-on-primary px-6 py-2.5 rounded-full font-medium">
              {t('messagesPage.authRequired.login')}
            </Link>
          </div>
        </div>
        <BottomNav />
      </>
    )
  }

  return (
    <>
      <Header />

      <div className="pt-20 h-screen flex flex-col overflow-hidden">
        <div className="flex flex-1 min-h-0 max-w-[1600px] mx-auto w-full px-4 py-6 gap-6">

          {/* ── Left: conversation list ── */}
          <div className="w-80 flex-shrink-0 flex flex-col gap-4 hidden lg:flex overflow-y-auto">
            <div className="bg-surface-container-lowest rounded-xl shadow-card p-6">
              <h2 className="text-xl font-bold text-on-surface font-headline mb-4">{t('nav.messages')}</h2>

              {/* Search */}
              <div className="relative mb-5">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[18px]">search</span>
                <input
                  className="w-full bg-surface-container-low rounded-lg pl-9 pr-4 py-2.5 text-sm focus:ring-1 focus:ring-outline-variant focus:bg-surface-container-lowest transition-colors placeholder:text-on-surface-variant/50 border-0 focus:outline-none"
                  placeholder={t('messagesPage.searchPlaceholder')}
                />
              </div>

              {/* Tabs */}
              <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1">
                {tabs.map(t => (
                  <button
                    key={t.key}
                    onClick={() => setTab(t.key)}
                    className={`flex-shrink-0 flex items-center gap-1 px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                      tab === t.key
                        ? 'bg-primary/10 text-primary'
                        : 'bg-surface text-on-surface-variant border border-outline-variant/20 hover:bg-surface-container-low'
                    }`}
                  >
                    {t.label}
                    {t.count ? (
                      <span className="bg-primary text-on-primary text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none">
                        {t.count}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>

            {/* Conversation list */}
            <div className="flex flex-col gap-2">
              {filtered.length === 0 ? (
                <p className="text-center text-sm text-on-surface-variant py-8">{t('messages.noConversations')}</p>
              ) : (
                filtered.map(conv => (
                  <button
                    key={conv.id}
                    onClick={() => setActiveId(conv.id)}
                    className={`w-full text-left bg-surface-container-lowest p-4 rounded-xl transition-colors shadow-card-sm ${
                      activeId === conv.id
                        ? 'border-l-4 border-primary shadow-card'
                        : 'border border-transparent hover:border-outline-variant/20'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-full ${conv.avatarColor} flex items-center justify-center text-white text-sm font-bold flex-shrink-0`}>
                        {conv.participantName.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <p className="text-sm font-semibold text-on-surface truncate pr-2">{conv.participantName}</p>
                          <span className="text-xs text-on-surface-variant/70 flex-shrink-0">{timeAgo(conv.lastAt)}</span>
                        </div>
                        <p className="text-sm text-on-surface-variant truncate">{conv.lastMessage}</p>
                      </div>
                      {conv.unread > 0 && (
                        <span className="w-2.5 h-2.5 bg-primary rounded-full flex-shrink-0" />
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* ── Right: chat window ── */}
          <section className="flex-1 flex flex-col bg-surface-container-lowest rounded-2xl shadow-card overflow-hidden relative border border-outline-variant/10">
            {!activeConv ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center text-on-surface-variant">
                  <span className="material-symbols-outlined text-5xl mb-3 block">chat</span>
                  <p className="text-sm">{t('messages.selectConversation')}</p>
                </div>
              </div>
            ) : (
              <>
                {/* Chat header */}
                <header className="h-20 border-b border-surface-container-low px-6 flex items-center justify-between bg-surface-container-lowest/80 backdrop-blur-md absolute top-0 w-full z-10">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => setActiveId(null)}
                      className="lg:hidden text-on-surface-variant"
                      aria-label={t('nav.close')}
                    >
                      <span className="material-symbols-outlined">arrow_back</span>
                    </button>
                    <div className={`w-10 h-10 rounded-full ${activeConv.avatarColor} flex items-center justify-center text-white text-sm font-bold flex-shrink-0`}>
                      {activeConv.participantName.charAt(0)}
                    </div>
                    <div>
                      <p className="font-bold text-lg text-on-surface font-headline">{activeConv.participantName}</p>
                      <p className="text-xs text-on-surface-variant">{activeConv.participantHandle}</p>
                    </div>
                  </div>

                  {/* Creator-only: call buttons */}
                  {userProfile?.isCreator && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCallType('voice')}
                        className="w-10 h-10 flex items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
                        aria-label={t('messagesPage.call.voice')}
                      >
                        <span className="material-symbols-outlined text-[22px]">call</span>
                      </button>
                      <button
                        onClick={() => setCallType('video')}
                        className="w-10 h-10 flex items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
                        aria-label={t('messagesPage.call.video')}
                      >
                        <span className="material-symbols-outlined text-[22px]">videocam</span>
                      </button>
                      <button className="w-10 h-10 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors">
                        <span className="material-symbols-outlined text-[22px]">more_vert</span>
                      </button>
                    </div>
                  )}
                </header>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-6 pt-28 pb-24 flex flex-col gap-6 bg-surface">
                  {messages.map(msg => {
                    const mine = msg.senderId === 'me'
                    const specialPrefix = t('messagesPage.special.prefix')
                    const isSpecial = msg.body.startsWith(specialPrefix) || msg.body.startsWith('✨ 專屬訊息：')
                    return (
                      <div key={msg.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                        {msg.tip ? (
                          <div className="bg-secondary-container/40 border border-secondary/20 rounded-2xl px-5 py-3 text-sm text-on-secondary-container font-medium">
                            {msg.body}
                          </div>
                        ) : isSpecial ? (
                          <div
                            className={`max-w-xs rounded-2xl text-sm px-5 py-3 border ${
                              mine
                                ? 'bg-gradient-to-br from-secondary to-tertiary text-on-secondary border-transparent'
                                : 'bg-secondary-container/35 text-on-secondary-container border-secondary/20'
                            }`}
                          >
                            {msg.body}
                          </div>
                        ) : (
                          <div
                            className={`max-w-xs rounded-2xl text-sm ${
                              mine
                                ? 'bg-gradient-to-br from-primary to-primary-container text-on-primary px-5 py-3 rounded-br-sm shadow-md shadow-primary/10'
                                : 'bg-surface-container-lowest border border-outline-variant/10 text-on-surface px-5 py-3 rounded-bl-sm shadow-sm'
                            }`}
                          >
                            {msg.body}
                          </div>
                        )}
                        {mine && (
                          <span
                            className={`mt-0.5 text-[10px] flex items-center gap-0.5 ${
                              msg.isRead ? 'text-primary' : 'text-on-surface-variant/60'
                            }`}
                            aria-label={msg.isRead ? t('messagesPage.read.read') : t('messagesPage.read.sent')}
                            title={msg.isRead ? t('messagesPage.read.read') : t('messagesPage.read.sent')}
                          >
                            <span className="material-symbols-outlined text-[12px]">
                              {msg.isRead ? 'done_all' : 'done'}
                            </span>
                            <span>{msg.isRead ? t('messagesPage.read.read') : t('messagesPage.read.sent')}</span>
                          </span>
                        )}
                      </div>
                    )
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="absolute bottom-0 w-full bg-surface-container-lowest border-t border-surface-container-low p-4 z-10 shadow-[0_-10px_30px_rgb(0,0,0,0.02)]">
                  <div className="flex items-end gap-3 max-w-4xl mx-auto">
                    {userProfile?.isCreator && (
                      <>
                        <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileChange} />
                        <button
                          onClick={() => setShowSpecialModal(true)}
                          className="p-3 text-on-surface-variant hover:text-primary transition-colors bg-surface-container-low hover:bg-primary/5 rounded-full flex-shrink-0"
                          aria-label={t('messagesPage.special.title')}
                        >
                          <span className="material-symbols-outlined">add</span>
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => setShowTip(true)}
                      className="p-3 text-on-surface-variant hover:text-primary transition-colors bg-surface-container-low hover:bg-primary/5 rounded-full flex-shrink-0"
                      aria-label={t('messages.tipButton')}
                    >
                      <span className="material-symbols-outlined">payments</span>
                    </button>
                    <div className="flex-1 bg-surface-container-low rounded-2xl relative border border-transparent focus-within:border-secondary/30 focus-within:bg-surface-container-lowest transition-all">
                      <textarea
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
                        placeholder={t('messages.inputPlaceholder')}
                        rows={1}
                        className="w-full bg-transparent border-0 rounded-2xl pl-4 pr-12 py-3.5 text-sm resize-none focus:ring-0 placeholder:text-on-surface-variant/50 max-h-32 min-h-[52px]"
                      />
                    </div>
                    <button
                      onClick={handleSend}
                      className="bg-gradient-to-br from-primary to-primary-container text-on-primary h-[52px] w-[52px] rounded-full flex items-center justify-center flex-shrink-0 shadow-md shadow-primary/20 hover:opacity-90 transition-opacity"
                    >
                      <span className="material-symbols-outlined ml-1">send</span>
                    </button>
                  </div>
                </div>

                {/* Tip modal */}
                {showTip && activeConv && (
                  <TipModal
                    creatorName={activeConv.participantName}
                    onClose={() => setShowTip(false)}
                    onSuccess={handleTipSuccess}
                  />
                )}

                {/* Call setup modal */}
                {callType && activeConv && (
                  <StartCallModal
                    callType={callType}
                    participantName={activeConv.participantName}
                    onClose={() => setCallType(null)}
                    onStart={handleStartCall}
                  />
                )}

                {showSpecialModal && userProfile?.isCreator && (
                  <SpecialMessageModal
                    onClose={() => setShowSpecialModal(false)}
                    onSend={handleSendSpecial}
                  />
                )}
              </>
            )}
          </section>
        </div>
      </div>

      {/* Call window — floats over everything when a call is active */}
      {activeCall && activeId && (
        <CallWindow
          call={activeCall}
          onEnd={handleEndCall}
          onSendMessage={async (text) => {
            const msg = await sendMessage(activeId, text)
            setMessages(prev => [...prev, msg])
          }}
          onSendFile={async (file) => {
            const msg = await sendMessage(activeId, `${t('messagesPage.messages.filePrefix')}${file.name}`)
            setMessages(prev => [...prev, msg])
          }}
        />
      )}

      <BottomNav />
    </>
  )
}
