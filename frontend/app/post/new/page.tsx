'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/layout/Header'
import { createPost } from '@/lib/api'
import type { ViewerAudience } from '@/lib/types'
import { useViewerRole } from '@/lib/viewerRole'
import { useT, useLocale } from '@/lib/i18n'

function renderInlinePreview(text: string) {
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~|<u>.*?<\/u>|\[[^\]]+\]\((https?:\/\/[^\s)]+)\))/g
  const parts: React.ReactNode[] = []
  let last = 0
  let i = 0
  for (const m of text.matchAll(pattern)) {
    const token = m[0]
    const idx = m.index ?? 0
    if (idx > last) parts.push(<span key={`t-${i++}`}>{text.slice(last, idx)}</span>)

    if (token.startsWith('**')) {
      parts.push(<strong key={`b-${i++}`}>{token.slice(2, -2)}</strong>)
    } else if (token.startsWith('*')) {
      parts.push(<em key={`i-${i++}`}>{token.slice(1, -1)}</em>)
    } else if (token.startsWith('~~')) {
      parts.push(<span key={`s-${i++}`} className="line-through">{token.slice(2, -2)}</span>)
    } else if (token.startsWith('<u>')) {
      parts.push(<span key={`u-${i++}`} className="underline">{token.slice(3, -4)}</span>)
    } else if (token.startsWith('[')) {
      const lm = token.match(/^\[(.+)\]\((https?:\/\/[^\s)]+)\)$/)
      if (lm) {
        parts.push(<a key={`l-${i++}`} href={lm[2]} target="_blank" rel="noopener noreferrer" className="text-primary underline">{lm[1]}</a>)
      } else {
        parts.push(<span key={`x-${i++}`}>{token}</span>)
      }
    }
    last = idx + token.length
  }
  if (last < text.length) parts.push(<span key={`tail-${i++}`}>{text.slice(last)}</span>)
  return parts
}

function renderLinePreview(line: string, key: string) {
  if (line.startsWith('## ')) return <h2 key={key} className="text-lg font-semibold">{renderInlinePreview(line.slice(3))}</h2>
  if (line.startsWith('# ')) return <h1 key={key} className="text-xl font-bold">{renderInlinePreview(line.slice(2))}</h1>
  return <p key={key}>{renderInlinePreview(line)}</p>
}

export default function NewPostPage() {
  const router = useRouter()
  const t = useT()
  const { locale } = useLocale()
  const { canPost, canUseAuthFeatures, role } = useViewerRole()
  const [title, setTitle]             = useState('')
  const [body, setBody]               = useState('')
  const [audience, setAudience]       = useState<ViewerAudience>('public')
  const [schedule, setSchedule]       = useState<'now' | 'later'>('now')
  const [scheduledAt, setScheduledAt] = useState('')
  const [watermark, setWatermark]     = useState(false)
  const [submitting, setSubmitting]   = useState(false)
  const [editorFont, setEditorFont]   = useState<'body' | 'serif' | 'mono'>('body')
  const [editorSize, setEditorSize]   = useState<'sm' | 'md' | 'lg'>('md')
  const bodyRef = useRef<HTMLTextAreaElement>(null)

  const audienceOptions: { value: ViewerAudience; label: string; desc: string; icon: string }[] = [
    { value: 'public',      label: t('post.audiences.public'),      desc: t('post.editor.audienceDesc.public'),      icon: 'public' },
    { value: 'premium',     label: t('post.audiences.premium'),     desc: t('post.editor.audienceDesc.premium'),     icon: 'lock' },
    { value: 'subscribers', label: t('post.audiences.subscribers'), desc: t('post.editor.audienceDesc.subscribers'), icon: 'star' },
  ]

  async function handleSubmit() {
    if (!body.trim()) return
    setSubmitting(true)
    await createPost({
      title: title.trim() || undefined,
      body: body.trim(),
      audience,
      copyright: 'original',
      scheduledAt: schedule === 'later' ? scheduledAt : null,
    })
    router.push('/home')
  }

  function updateBodyWithSelection(transform: (selected: string) => string) {
    const el = bodyRef.current
    if (!el) return
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = body.slice(start, end)
    const next = body.slice(0, start) + transform(selected) + body.slice(end)
    setBody(next)
    requestAnimationFrame(() => {
      el.focus()
      const cursor = start + transform(selected).length
      el.setSelectionRange(cursor, cursor)
    })
  }

  function wrapSelection(prefix: string, suffix: string = prefix) {
    updateBodyWithSelection((selected) => `${prefix}${selected || t('post.editor.toolbar.placeholder')}${suffix}`)
  }

  function prefixLines(prefix: string) {
    updateBodyWithSelection((selected) => {
      const source = selected || t('post.editor.toolbar.placeholder')
      return source.split('\n').map(line => `${prefix}${line}`).join('\n')
    })
  }

  function insertLink() {
    const url = window.prompt(t('post.editor.toolbar.linkPrompt'), 'https://')
    if (!url) return
    updateBodyWithSelection((selected) => `[${selected || t('post.editor.toolbar.linkText')}](${url})`)
  }

  const editorFontClass = editorFont === 'serif' ? 'font-serif' : editorFont === 'mono' ? 'font-mono' : 'font-body'
  const editorSizeClass = editorSize === 'sm' ? 'text-base' : editorSize === 'lg' ? 'text-xl' : 'text-lg'

  if (!canPost) {
    return (
      <>
        <Header />
        <main className="pt-28 px-6 max-w-3xl mx-auto">
          <div className="bg-surface-container-lowest rounded-2xl p-8 shadow-card">
            <h1 className="text-2xl font-bold text-on-surface mb-3">{t('post.accessDenied.title')}</h1>
            <p className="text-on-surface-variant mb-6">
              {canUseAuthFeatures ? t('post.accessDenied.descMember') : t('post.accessDenied.descGuest')}
            </p>
            <div className="flex gap-3">
              <button onClick={() => router.push('/home')} className="px-5 py-2.5 rounded-full bg-surface-container-low text-on-surface">{t('post.accessDenied.backHome')}</button>
              <button
                onClick={() => router.push(canUseAuthFeatures ? `/become-creator?devRole=${role}` : '/login')}
                className="px-5 py-2.5 rounded-full bg-gradient-to-br from-primary to-primary-container text-on-primary"
              >
                {canUseAuthFeatures ? t('post.accessDenied.toCreator') : t('post.accessDenied.toLogin')}
              </button>
            </div>
          </div>
        </main>
      </>
    )
  }

  return (
    <>
      <Header />
      <main className="pt-28 pb-20 px-8 max-w-[1600px] mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">

          {/* ── Left: Post Settings ── */}
          <aside className="lg:col-span-4 flex flex-col gap-6">

            {/* Back */}
            <button
              onClick={() => router.push('/home')}
              className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors w-fit group mb-2"
            >
              <span className="material-symbols-outlined text-[20px] group-hover:-translate-x-1 transition-transform">arrow_back</span>
              <span className="font-medium text-sm">{t('post.editor.backToContent')}</span>
            </button>

            {/* Settings card */}
            <div className="bg-surface-container-lowest rounded-xl shadow-[0_24px_40px_rgb(25,28,30,0.06)] p-8 flex flex-col gap-8 relative overflow-hidden">
              <h2 className="font-headline text-2xl font-bold text-on-surface mb-2">{t('post.editor.settingsTitle')}</h2>

              {/* Publishing */}
              <div className="flex flex-col gap-3">
                <label className="text-xs font-semibold text-on-surface uppercase tracking-wider">{t('post.editor.publishingLabel')}</label>
                <div
                  className="bg-surface-container-low rounded-lg p-4 flex items-center justify-between cursor-pointer hover:bg-surface-variant transition-colors group"
                  onClick={() => setSchedule(s => s === 'now' ? 'later' : 'now')}
                >
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-primary">calendar_today</span>
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-on-surface">
                        {schedule === 'now' ? t('post.editor.publishNow') : t('post.editor.schedulePost')}
                      </span>
                      {schedule === 'later' && scheduledAt && (
                        <span className="text-xs text-on-surface-variant">
                          {new Date(scheduledAt).toLocaleString(locale)}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors text-[20px]">edit</span>
                </div>
                {schedule === 'later' && (
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={e => setScheduledAt(e.target.value)}
                    className="w-full text-sm border-0 rounded-lg px-4 py-3 bg-surface-container-low text-on-surface focus:outline-none focus:ring-1 focus:ring-primary/30 transition-all"
                  />
                )}
              </div>

              {/* Visibility */}
              <div className="flex flex-col gap-4">
                <label className="text-xs font-semibold text-on-surface uppercase tracking-wider">{t('post.editor.visibilityLabel')}</label>
                <div className="flex flex-col gap-3">
                  {audienceOptions.map(opt => (
                    <label
                      key={opt.value}
                      className="relative flex items-center p-4 rounded-lg bg-surface-container-low cursor-pointer hover:bg-surface-variant transition-colors"
                    >
                      <input
                        type="radio"
                        name="audience"
                        value={opt.value}
                        checked={audience === opt.value}
                        onChange={() => setAudience(opt.value)}
                        className="sr-only"
                      />
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mr-4 flex-shrink-0 transition-colors ${audience === opt.value ? 'border-primary' : 'border-outline'}`}>
                        <div className={`w-2.5 h-2.5 rounded-full bg-primary transition-transform ${audience === opt.value ? 'scale-100' : 'scale-0'}`} />
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-on-surface">{opt.label}</div>
                        <div className="text-xs text-on-surface-variant">{opt.desc}</div>
                      </div>
                      <span className="material-symbols-outlined text-outline-variant">{opt.icon}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Watermark */}
              <div className="flex flex-col gap-3 pt-2">
                <label className="flex items-center justify-between cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors">copyright</span>
                    <span className="text-sm font-medium text-on-surface">{t('post.editor.watermark')}</span>
                  </div>
                  <div className="relative" onClick={() => setWatermark(v => !v)}>
                    <div className={`w-11 h-6 rounded-full transition-colors ${watermark ? 'bg-primary' : 'bg-surface-variant'}`}>
                      <div className={`absolute top-[2px] left-[2px] w-5 h-5 bg-white rounded-full shadow transition-transform ${watermark ? 'translate-x-5' : ''}`} />
                    </div>
                  </div>
                </label>
              </div>

              {/* Publish button */}
              <button
                onClick={handleSubmit}
                disabled={submitting || !body.trim()}
                className="w-full bg-gradient-to-br from-primary to-primary-container text-white font-bold text-base py-4 rounded-full shadow-[0_8px_16px_rgb(174,47,52,0.2)] hover:opacity-95 hover:shadow-[0_12px_24px_rgb(174,47,52,0.3)] transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? t('post.editor.publishing') : t('post.editor.publishPost')}
              </button>
            </div>
          </aside>

          {/* ── Right: Editor ── */}
          <section className="lg:col-span-8 flex flex-col gap-6 min-h-[700px]">
            <div className="bg-surface-container-lowest rounded-xl shadow-[0_24px_40px_rgb(25,28,30,0.04)] flex flex-col flex-1 relative overflow-hidden">
              <div className="p-10 flex flex-col flex-1 gap-8">

                {/* Media upload */}
                <div className="w-full h-48 rounded-xl border border-dashed border-outline-variant bg-surface-container-low/50 hover:bg-surface-container-low transition-colors flex flex-col items-center justify-center cursor-pointer group relative overflow-hidden">
                  <span className="material-symbols-outlined text-4xl text-outline mb-3 group-hover:text-primary transition-colors group-hover:-translate-y-1 transform duration-300">add_photo_alternate</span>
                  <span className="font-medium text-on-surface-variant group-hover:text-on-surface transition-colors">{t('post.editor.dragDrop')}</span>
                  <span className="text-xs text-outline mt-1">{t('post.editor.dragDropHint')}</span>
                </div>

                {/* Title */}
                <input
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder={t('post.editor.editorTitlePlaceholder')}
                  className="w-full bg-transparent border-none p-0 text-4xl lg:text-[3.5rem] font-headline font-bold text-on-surface placeholder:text-surface-dim focus:ring-0 focus:outline-none leading-tight tracking-tight"
                />

                {/* Body */}
                <div className="flex items-center gap-3">
                  <select
                    value={editorFont}
                    onChange={e => setEditorFont(e.target.value as 'body' | 'serif' | 'mono')}
                    className="rounded-lg bg-surface-container-low px-3 py-2 text-xs border-0 focus:outline-none focus:ring-1 focus:ring-primary/30"
                  >
                    <option value="body">{t('post.editor.font.family.body')}</option>
                    <option value="serif">{t('post.editor.font.family.serif')}</option>
                    <option value="mono">{t('post.editor.font.family.mono')}</option>
                  </select>

                  <select
                    value={editorSize}
                    onChange={e => setEditorSize(e.target.value as 'sm' | 'md' | 'lg')}
                    className="rounded-lg bg-surface-container-low px-3 py-2 text-xs border-0 focus:outline-none focus:ring-1 focus:ring-primary/30"
                  >
                    <option value="sm">{t('post.editor.font.size.sm')}</option>
                    <option value="md">{t('post.editor.font.size.md')}</option>
                    <option value="lg">{t('post.editor.font.size.lg')}</option>
                  </select>
                </div>

                <textarea
                  ref={bodyRef}
                  value={body}
                  onChange={e => setBody(e.target.value)}
                  placeholder={t('post.editor.editorBodyPlaceholder')}
                  className={`flex-1 w-full min-h-48 bg-transparent border-none p-0 ${editorSizeClass} ${editorFontClass} text-on-surface placeholder:text-outline-variant focus:ring-0 focus:outline-none resize-none leading-relaxed`}
                />

                <div className="rounded-xl bg-surface-container-low p-4 border border-outline-variant/15">
                  <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-2">{t('post.editor.previewLabel')}</p>
                  <div className="space-y-2 text-on-surface text-sm leading-relaxed whitespace-pre-wrap break-words">
                    {body.trim()
                      ? body.split('\n').map((line, idx) => renderLinePreview(line, `line-${idx}`))
                      : <p className="text-on-surface-variant">{t('post.editor.previewHint')}</p>}
                  </div>
                </div>
              </div>

              {/* Floating formatting toolbar */}
              <div className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-surface-container-lowest/85 backdrop-blur-xl border border-outline-variant/20 rounded-full shadow-[0_16px_32px_rgb(25,28,30,0.1)] px-6 py-3 flex items-center gap-2">
                {[
                  { icon: 'format_h1',        title: t('post.editor.toolbar.heading1') },
                  { icon: 'format_h2',        title: t('post.editor.toolbar.heading2') },
                ].map(btn => (
                  <button
                    key={btn.icon}
                    title={btn.title}
                    onClick={() => prefixLines(btn.icon === 'format_h1' ? '# ' : '## ')}
                    className="p-2 rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
                  >
                    <span className="material-symbols-outlined text-[22px]">{btn.icon}</span>
                  </button>
                ))}
                <div className="w-px h-6 bg-outline-variant/30 mx-2" />
                {[
                  { icon: 'format_bold',       title: t('post.editor.toolbar.bold') },
                  { icon: 'format_italic',     title: t('post.editor.toolbar.italic') },
                  { icon: 'format_underlined', title: t('post.editor.toolbar.underline') },
                  { icon: 'strikethrough_s',   title: t('post.editor.toolbar.strike') },
                ].map(btn => (
                  <button
                    key={btn.icon}
                    title={btn.title}
                    onClick={() => {
                      if (btn.icon === 'format_bold') wrapSelection('**')
                      if (btn.icon === 'format_italic') wrapSelection('*')
                      if (btn.icon === 'format_underlined') wrapSelection('<u>', '</u>')
                      if (btn.icon === 'strikethrough_s') wrapSelection('~~')
                    }}
                    className="p-2 rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
                  >
                    <span className="material-symbols-outlined text-[22px]">{btn.icon}</span>
                  </button>
                ))}
                <div className="w-px h-6 bg-outline-variant/30 mx-2" />
                <button
                  title={t('post.editor.toolbar.link')}
                  onClick={insertLink}
                  className="p-2 rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
                >
                  <span className="material-symbols-outlined text-[22px]">link</span>
                </button>
              </div>
            </div>

            {/* Mobile publish */}
            <div className="lg:hidden">
              <button
                onClick={handleSubmit}
                disabled={submitting || !body.trim()}
                className="w-full bg-gradient-to-br from-primary to-primary-container text-white font-bold py-4 rounded-full shadow-[0_8px_16px_rgb(174,47,52,0.2)] disabled:opacity-50"
              >
                {submitting ? t('post.editor.publishing') : t('post.publish')}
              </button>
            </div>
          </section>

        </div>
      </main>
    </>
  )
}
