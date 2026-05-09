'use client'

import Link from 'next/link'
import { useState, useRef, useEffect } from 'react'
import { useT, useLocale, LOCALES } from '@/lib/i18n'
import type { Locale } from '@/lib/i18n'

const RECOMMENDED_CREATORS = [
  {
    name: 'Sarah Jenkins',
    bioKey: 'landing.creators.items.sarah',
    avatar:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Marcus Doe',
    bioKey: 'landing.creators.items.marcus',
    avatar:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Elena Rostova',
    bioKey: 'landing.creators.items.elena',
    avatar:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80',
  },
]

// ─── Language Picker ──────────────────────────────────────────────────────────

function LanguagePicker() {
  const t = useT()
  const { locale, setLocale } = useLocale()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const current = LOCALES.find(l => l.code === locale)

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-outline-variant/50 text-on-surface-variant hover:bg-surface-container-low transition-all text-sm font-medium"
      >
        <span className="material-symbols-outlined text-[18px]">language</span>
        <span className="hidden sm:inline">{current?.label ?? t('nav.language')}</span>
        <span className="material-symbols-outlined text-[18px]">expand_more</span>
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 w-44 rounded-xl bg-surface-container-lowest shadow-card border border-outline-variant/10 py-1">
          {LOCALES.map(l => (
            <button
              key={l.code}
              onClick={() => { setLocale(l.code as Locale); setOpen(false) }}
              className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${
                l.code === locale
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

// ─── Landing Header ───────────────────────────────────────────────────────────

function LandingHeader() {
  const t = useT()
  return (
    <header className="sticky top-0 left-0 right-0 z-40 h-20 bg-surface-container-lowest/80 backdrop-blur-[20px] shadow-nav">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 h-full flex items-center justify-between">
        <Link href="/" className="font-black text-primary text-2xl tracking-tight font-headline">AiQan</Link>

        <div className="flex items-center gap-3">
          <Link href="/home" aria-label={t('nav.home')} className="hidden md:flex items-center justify-center w-10 h-10 text-on-surface-variant hover:text-on-surface transition-colors">
            <span className="material-symbols-outlined">home</span>
          </Link>
          <Link href="/messages" aria-label={t('nav.messages')} className="hidden md:flex items-center justify-center w-10 h-10 text-on-surface-variant hover:text-on-surface transition-colors">
            <span className="material-symbols-outlined">mail</span>
          </Link>
          <Link
            href="/login"
            className="bg-gradient-to-br from-primary to-primary-container text-on-primary px-6 py-2.5 rounded-full font-medium hover:opacity-90 transition-all shadow-lg shadow-primary/20"
          >
            {t('nav.login')}
          </Link>
          <LanguagePicker />
        </div>
      </div>
    </header>
  )
}

function HeroSection() {
  const t = useT()

  return (
    <section className="relative pt-20 pb-24 px-6 lg:px-12 max-w-7xl mx-auto overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        <div className="order-2 lg:order-1">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary-container text-on-secondary-container text-sm font-semibold mb-5">
            <span className="material-symbols-outlined text-[18px]">verified</span>
            {t('landing.badge')}
          </div>
          <h1 className="text-on-surface font-black font-headline text-[2.5rem] md:text-[3.2rem] lg:text-[3.5rem] leading-[1.1] tracking-[-0.02em]">
            {t('landing.hero.titlePrefix')} <span className="text-transparent bg-clip-text bg-gradient-to-br from-primary to-primary-container">{t('landing.hero.titleHighlight')}</span> {t('landing.hero.titleSuffix')}
          </h1>
          <p className="mt-6 text-on-surface-variant text-base md:text-lg leading-relaxed max-w-xl">
            {t('landing.hero.description')}
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4">
            <Link href="/become-creator" className="bg-gradient-to-br from-primary to-primary-container text-on-primary px-8 py-4 rounded-full font-bold text-lg hover:-translate-y-0.5 hover:shadow-xl shadow-primary/25 transition-all duration-300 flex items-center justify-center gap-2">
              {t('landing.hero.primaryCta')}
              <span className="material-symbols-outlined">arrow_forward</span>
            </Link>
            <Link href="/faq" className="bg-surface-container-lowest text-on-surface px-8 py-4 rounded-full font-bold text-lg hover:shadow-card transition-all duration-300">
              {t('landing.hero.secondaryCta')}
            </Link>
          </div>
        </div>

        <div className="order-1 lg:order-2 relative">
          <div className="absolute -inset-4 bg-gradient-to-br from-primary-container/30 to-secondary-container/30 blur-3xl -z-10 rounded-full opacity-50" />
          <div className="relative rounded-[2rem] overflow-hidden shadow-[0_24px_40px_rgba(25,28,30,0.08)] aspect-[4/5] lg:aspect-square">
            <img
              src="https://images.unsplash.com/photo-1545239351-1141bd82e8a6?auto=format&fit=crop&w=1400&q=80"
              alt={t('landing.heroImageAlt')}
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-6 left-6 right-6 bg-surface-container-lowest/80 backdrop-blur-[24px] p-5 rounded-2xl shadow-[0_16px_34px_rgba(25,28,30,0.1)] flex items-center gap-4">
              <div className="w-11 h-11 rounded-full bg-tertiary-container text-on-tertiary-container flex items-center justify-center">
                <span className="material-symbols-outlined">trending_up</span>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant">{t('landing.hero.revenueLabel')}</p>
                <p className="text-xl font-bold text-on-surface">$4,250.00</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function FeaturesBento() {
  const t = useT()

  return (
    <section className="py-20 bg-surface-container-low px-6 lg:px-12">
      <div className="max-w-7xl mx-auto">
        <div className="mb-12 max-w-2xl">
          <h2 className="font-headline text-[2.2rem] font-bold text-on-surface leading-tight mb-3">{t('landing.features.heading')}</h2>
          <p className="text-on-surface-variant text-lg">{t('landing.features.subheading')}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-[minmax(220px,auto)]">
          <article className="lg:col-span-2 rounded-[1.5rem] bg-surface-container-lowest p-8 lg:p-10 shadow-[0_14px_28px_rgba(25,28,30,0.04)] relative overflow-hidden">
            <div className="absolute top-0 right-0 w-56 h-56 bg-gradient-to-br from-primary-container/20 to-transparent rounded-bl-[100%]" />
            <div className="relative z-10 h-full flex flex-col justify-between gap-6">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary flex items-center justify-center shadow-lg shadow-primary/20">
                <span className="material-symbols-outlined text-[28px]">payments</span>
              </div>
              <div>
                <h3 className="font-headline text-2xl font-bold text-on-surface mb-2">{t('landing.features.revenue.title')}</h3>
                <p className="text-on-surface-variant text-lg max-w-md">{t('landing.features.revenue.description')}</p>
              </div>
            </div>
          </article>

          <article className="rounded-[1.5rem] bg-surface-container-lowest p-8 shadow-[0_14px_28px_rgba(25,28,30,0.04)]">
            <div className="w-12 h-12 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center mb-6">
              <span className="material-symbols-outlined text-[24px]">shield</span>
            </div>
            <h3 className="font-headline text-xl font-bold text-on-surface mb-2">{t('landing.features.secure.title')}</h3>
            <p className="text-on-surface-variant">{t('landing.features.secure.description')}</p>
          </article>

          <article className="rounded-[1.5rem] bg-surface-container-lowest p-8 shadow-[0_14px_28px_rgba(25,28,30,0.04)]">
            <div className="w-12 h-12 rounded-xl bg-tertiary-container text-on-tertiary-container flex items-center justify-center mb-6">
              <span className="material-symbols-outlined text-[24px]">bolt</span>
            </div>
            <h3 className="font-headline text-xl font-bold text-on-surface mb-2">{t('landing.features.fast.title')}</h3>
            <p className="text-on-surface-variant">{t('landing.features.fast.description')}</p>
          </article>

          <article className="md:col-span-2 lg:col-span-2 rounded-[1.5rem] bg-surface-container-lowest p-8 shadow-[0_14px_28px_rgba(25,28,30,0.04)] flex flex-col sm:flex-row gap-6 items-center">
            <div className="flex-1">
              <div className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center mb-6 text-on-surface">
                <span className="material-symbols-outlined text-[24px]">group_add</span>
              </div>
              <h3 className="font-headline text-xl font-bold text-on-surface mb-2">{t('landing.features.audience.title')}</h3>
              <p className="text-on-surface-variant">{t('landing.features.audience.description')}</p>
            </div>
            <img
              src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1000&q=80"
              alt={t('landing.features.audienceImageAlt')}
              className="w-full sm:w-1/2 h-40 rounded-xl object-cover"
            />
          </article>
        </div>
      </div>
    </section>
  )
}

function RecommendedCreators() {
  const t = useT()
  const [idx, setIdx] = useState(0)
  const creator = RECOMMENDED_CREATORS[idx]

  const prev = () => setIdx(v => (v - 1 + RECOMMENDED_CREATORS.length) % RECOMMENDED_CREATORS.length)
  const next = () => setIdx(v => (v + 1) % RECOMMENDED_CREATORS.length)

  return (
    <section className="py-20 px-6 lg:px-12 bg-surface">
      <div className="max-w-7xl mx-auto text-center">
        <h2 className="font-headline text-[2.2rem] font-bold text-on-surface mb-4">{t('landing.creators.heading')}</h2>
        <p className="text-on-surface-variant text-lg mb-10">{t('landing.creators.subheading')}</p>

        <div className="max-w-md mx-auto bg-surface-container-lowest p-8 rounded-[1.5rem] shadow-[0_14px_28px_rgba(25,28,30,0.04)]">
          <img src={creator.avatar} alt={creator.name} className="w-24 h-24 rounded-full object-cover mx-auto mb-4" />
          <h3 className="font-headline font-bold text-xl text-on-surface mb-1">{creator.name}</h3>
          <p className="text-on-surface-variant text-sm mb-6 min-h-[40px]">{t(creator.bioKey)}</p>
          <button className="w-full py-2.5 rounded-full bg-surface-container-low text-primary font-bold hover:shadow-card transition-shadow">{t('landing.creators.follow')}</button>
        </div>

        <div className="flex justify-center items-center gap-6 mt-8">
          <button aria-label={t('landing.a11y.prevCreator')} onClick={prev} className="w-10 h-10 rounded-full bg-surface-container-low text-on-surface-variant hover:text-on-surface transition-colors">
            <span className="material-symbols-outlined text-[20px]">chevron_left</span>
          </button>

          <div className="flex gap-2 items-center">
            {RECOMMENDED_CREATORS.map((_, i) => (
              <button
                key={i}
                onClick={() => setIdx(i)}
                aria-label={t('landing.a11y.goToCreator', { n: i + 1 })}
                className={`w-2 h-2 rounded-full transition-colors ${idx === i ? 'bg-primary' : 'bg-outline-variant/50'}`}
              />
            ))}
          </div>

          <button aria-label={t('landing.a11y.nextCreator')} onClick={next} className="w-10 h-10 rounded-full bg-surface-container-low text-on-surface-variant hover:text-on-surface transition-colors">
            <span className="material-symbols-outlined text-[20px]">chevron_right</span>
          </button>
        </div>
      </div>
    </section>
  )
}

function CTASection() {
  const t = useT()

  return (
    <section className="py-24 px-6 relative overflow-hidden bg-surface">
      <div className="absolute -top-[20%] -right-[10%] w-[60%] h-[140%] bg-gradient-to-bl from-primary-container/15 to-transparent rounded-full blur-[100px] z-0" />
      <div className="max-w-4xl mx-auto relative z-10 text-center">
        <h2 className="font-headline text-[2.4rem] md:text-[3rem] font-bold text-on-surface mb-5 leading-tight">{t('landing.cta.headline')}</h2>
        <p className="text-lg md:text-xl text-on-surface-variant mb-10 max-w-2xl mx-auto">{t('landing.cta.description')}</p>
        <Link href="/become-creator" className="bg-gradient-to-br from-primary to-primary-container text-on-primary px-10 py-5 rounded-full font-bold text-xl hover:shadow-xl shadow-primary/20 transition-all duration-300 hover:scale-[1.02] inline-block">
          {t('landing.cta.button')}
        </Link>
      </div>
    </section>
  )
}

function Footer() {
  const t = useT()
  return (
    <footer className="bg-surface-container-low">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div>
          <div className="font-black text-2xl text-primary font-headline tracking-tight">AiQan</div>
          <p className="text-sm text-on-surface-variant mt-4 max-w-xs leading-relaxed">{t('landing.footerTagline')}</p>
          <p className="text-xs text-on-surface-variant/70 mt-6">{t('landing.footerCopyright')}</p>
        </div>

        <div className="flex flex-1 gap-8 md:gap-16 flex-wrap">
            <div>
              <h3 className="text-on-surface font-semibold mb-3 text-sm">{t('landing.footerExplore')}</h3>
              <ul className="space-y-2 text-sm">
                <li><Link href="/" className="text-on-surface-variant hover:text-primary transition-colors">{t('landing.footerWelcome')}</Link></li>
                <li><Link href="/home" className="text-on-surface-variant hover:text-primary transition-colors">{t('landing.footerHome')}</Link></li>
                <li><Link href="/faq" className="text-on-surface-variant hover:text-primary transition-colors">{t('landing.footerFaq')}</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-on-surface font-semibold mb-3 text-sm">{t('landing.footerLinks')}</h3>
              <ul className="space-y-2 text-sm">
                <li><Link href="#" className="text-on-surface-variant hover:text-primary transition-colors">{t('landing.footerPrivacy')}</Link></li>
                <li><Link href="#" className="text-on-surface-variant hover:text-primary transition-colors">{t('landing.footerTerms')}</Link></li>
                <li><Link href="#" className="text-on-surface-variant hover:text-primary transition-colors">{t('landing.footerRefund')}</Link></li>
              </ul>
            </div>
        </div>

        <div>
          <h3 className="text-on-surface font-semibold mb-3 text-sm">{t('landing.footerContacts')}</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="#" className="text-on-surface-variant hover:text-primary transition-colors">{t('landing.footerReport')}</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  )
}

// ─── Main Export ──────────────────────────────────────────────────────────────

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <LandingHeader />
      <main>
        <HeroSection />
        <FeaturesBento />
        <RecommendedCreators />
        <CTASection />
      </main>

      <Footer />
    </div>
  )
}
