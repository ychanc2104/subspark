'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/layout/Header'
import BottomNav from '@/components/layout/BottomNav'
import {
  getUserProfile,
  updateUserProfile,
  getCreatorPortalSettings,
  updateCreatorPortalSettings,
} from '@/lib/api'
import type { UserProfile } from '@/lib/types'
import { useViewerRole } from '@/lib/viewerRole'
import { useT } from '@/lib/i18n'

const NATIONALITY_CODES = ['', 'TW', 'TH', 'VN', 'ID', 'PH', 'MY', 'MM', 'KH', 'SG']

const CREATOR_CATEGORY_KEYS = [
  'lifestyle', 'tech', 'relationship', 'beauty',
  'parenting', 'pets', 'illustration', 'foodTravel', 'fitness',
  'astrology', 'photoModel', 'adultMF', 'adultMM',
] as const


// ─── 個人設定 Tab ─────────────────────────────────────────────────────────────

function PersonalTab({ form, setForm, onSave, saving, saved, isCreatorView, onGoCreatorTab }: {
  form: Partial<UserProfile>
  setForm: React.Dispatch<React.SetStateAction<Partial<UserProfile>>>
  onSave: () => void
  saving: boolean
  saved: boolean
  isCreatorView: boolean
  onGoCreatorTab: () => void
}) {
  const t = useT()
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const bannerInputRef = useRef<HTMLInputElement>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  return (
    <>
      <div className="bg-gradient-to-br from-primary to-primary-container rounded-xl p-8 shadow-[0_16px_40px_-12px_rgba(174,47,52,0.3)] relative overflow-hidden group">
        <div className="absolute inset-0 opacity-10 mix-blend-overlay" />
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-white text-center md:text-left">
            <h3 className="text-2xl font-bold mb-2">{t('profilePage.banner.title')}</h3>
            <p className="text-white/80 font-medium">{t('profilePage.banner.desc')}</p>
          </div>
          <button
            type="button"
            onClick={onGoCreatorTab}
            className="bg-surface-container-lowest text-primary font-bold px-8 py-3 rounded-full shadow-[0_8px_24px_-8px_rgba(0,0,0,0.15)] hover:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.2)] hover:-translate-y-0.5 transition-all duration-300 whitespace-nowrap"
          >
            {isCreatorView ? t('profilePage.banner.toCreatorSettings') : t('profilePage.banner.applyNow')}
          </button>
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-xl p-8 shadow-[0_8px_32px_-8px_rgba(25,28,30,0.04)]">
        <h3 className="text-lg font-bold text-on-surface mb-6">{t('profilePage.visual.title')}</h3>
        <div className="space-y-8">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="w-24 h-24 rounded-full overflow-hidden border-2 border-surface-container-low shadow-inner relative group cursor-pointer bg-surface-variant flex items-center justify-center"
            >
              {form.avatarUrl ? (
                <img src={form.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="material-symbols-outlined text-3xl text-on-surface-variant/50">person</span>
              )}
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <span className="material-symbols-outlined text-white">photo_camera</span>
              </div>
            </button>
            <div>
              <p className="font-medium text-on-surface mb-1">{t('profilePage.visual.avatar.title')}</p>
              <p className="text-sm text-on-surface-variant mb-3">{t('profilePage.visual.avatar.hint')}</p>
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="px-4 py-2 border border-outline-variant/30 rounded-lg text-sm font-medium hover:bg-surface-container-low transition-colors"
              >
                {t('profilePage.visual.avatar.change')}
              </button>
            </div>
            <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" />
          </div>

          <hr className="border-outline-variant/10" />

          <div>
            <p className="font-medium text-on-surface mb-3">{t('profilePage.visual.banner.title')}</p>
            <button
              type="button"
              onClick={() => bannerInputRef.current?.click()}
              className="w-full h-48 rounded-xl overflow-hidden border-2 border-surface-container-low border-dashed relative group cursor-pointer bg-surface flex flex-col items-center justify-center transition-colors hover:bg-surface-container-low"
            >
              {form.bannerUrl && (
                <img src={form.bannerUrl} alt="banner" className="absolute inset-0 w-full h-full object-cover opacity-60" />
              )}
              <div className="relative z-10 flex flex-col items-center p-4 bg-surface-container-lowest/80 backdrop-blur-sm rounded-lg shadow-sm">
                <span className="material-symbols-outlined text-primary-container text-3xl mb-2">cloud_upload</span>
                <span className="font-medium text-on-surface">{t('profilePage.visual.banner.upload')}</span>
                <span className="text-xs text-on-surface-variant mt-1">{t('profilePage.visual.banner.hint')}</span>
              </div>
            </button>
            <input ref={bannerInputRef} type="file" accept="image/*" className="hidden" />
          </div>
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-xl p-8 shadow-[0_8px_32px_-8px_rgba(25,28,30,0.04)]">
        <h3 className="text-lg font-bold text-on-surface mb-6">{t('profilePage.basic.title')}</h3>
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-on-surface mb-2" htmlFor="displayName">{t('profilePage.basic.displayName')}</label>
            <input
              id="displayName"
              value={form.nickname ?? ''}
              onChange={e => setForm(f => ({ ...f, nickname: e.target.value }))}
              type="text"
              className="w-full bg-surface-container-low border border-transparent focus:border-secondary focus:bg-surface-container-lowest rounded-lg px-4 py-3 outline-none transition-all duration-300 text-on-surface placeholder:text-on-surface-variant/50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-on-surface mb-2" htmlFor="nationality">{t('profilePage.basic.nationality')} <span className="text-primary">*</span></label>
            <div className="relative">
              <select
                id="nationality"
                value={form.nationality ?? ''}
                onChange={e => setForm(f => ({ ...f, nationality: e.target.value }))}
                className="w-full bg-surface-container-low border border-transparent focus:border-secondary focus:bg-surface-container-lowest rounded-lg px-4 py-3 outline-none transition-all duration-300 text-on-surface appearance-none cursor-pointer"
              >
                {NATIONALITY_CODES.map(code => (
                  <option key={code} value={code}>{t(`profilePage.nationalities.${code || 'none'}`)}</option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant">expand_more</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-on-surface mb-2" htmlFor="bio">{t('profilePage.basic.bio')}</label>
            <textarea
              id="bio"
              value={form.bio ?? ''}
              onChange={e => setForm(f => ({ ...f, bio: e.target.value.slice(0, 500) }))}
              placeholder={t('profilePage.basic.bioPlaceholder')}
              rows={4}
              maxLength={500}
              className="w-full bg-surface-container-low border border-transparent focus:border-secondary focus:bg-surface-container-lowest rounded-lg px-4 py-3 outline-none transition-all duration-300 text-on-surface placeholder:text-on-surface-variant/50 resize-y"
            />
            <div className="text-right mt-1">
              <span className="text-xs text-on-surface-variant">{(form.bio ?? '').length} / 500</span>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="bg-gradient-to-br from-primary to-primary-container text-white px-8 py-3 rounded-full font-bold shadow-[0_4px_16px_-4px_rgba(174,47,52,0.4)] hover:shadow-[0_8px_24px_-4px_rgba(174,47,52,0.5)] hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-60"
            >
              {saving ? t('profilePage.basic.saving') : t('profilePage.basic.save')}
            </button>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center gap-2 px-6 py-2 rounded-lg text-error hover:bg-error/5 transition-colors duration-300 font-medium"
            >
              <span className="material-symbols-outlined text-xl">delete_forever</span>
              <span>{t('profilePage.delete.title')}</span>
            </button>
          </div>
        </div>
      </div>

      {saved && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-tertiary text-on-tertiary text-sm font-medium px-5 py-2.5 rounded-full shadow-lg">
          {t('profilePage.saved')}
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
          <div className="bg-surface-container-lowest rounded-2xl p-6 max-w-sm w-full shadow-card">
            <h3 className="font-bold text-on-surface text-lg mb-2">{t('profilePage.delete.confirmTitle')}</h3>
            <p className="text-sm text-on-surface-variant mb-5">{t('profilePage.delete.confirmDesc')}</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 bg-surface-container-low text-on-surface-variant py-2.5 rounded-full text-sm font-medium hover:bg-surface-container transition-colors"
              >
                {t('profile.cancel')}
              </button>
              <button className="flex-1 bg-error text-on-error py-2.5 rounded-full text-sm font-medium hover:opacity-90 transition-opacity">
                {t('profile.deleteConfirmButton')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

// ─── 成為創作者 Tab ───────────────────────────────────────────────────────────

function CreatorApplyTab() {
  const t = useT()
  const [category, setCategory] = useState('')
  const [socialUrl, setSocialUrl] = useState('')
  const [referralCode, setReferralCode] = useState('')

  const tasks = [
    { label: t('profilePage.creatorApply.tasks.bioRequired'), done: false, required: true },
    { label: t('profilePage.creatorApply.tasks.avatarRequired'), done: false, required: true },
  ]

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white text-center mb-6">{t('profilePage.creatorApply.title')}</h2>

      {/* 超低手續費 card */}
      <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-5 mb-6">
        <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-3">{t('profilePage.creatorApply.lowFeeTitle')}</h3>
        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
          {t('profilePage.creatorApply.lowFeeDesc')}
        </p>
        <button className="mt-4 text-sm text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-600 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
          {t('profilePage.creatorApply.learnMore')}
        </button>
      </div>

      {/* 創作類型 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">{t('profilePage.creatorApply.category')}</label>
        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
          className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
        >
          <option value="">{t('profilePage.creatorApply.categoryPlaceholder')}</option>
          {CREATOR_CATEGORY_KEYS.map(c => (
            <option key={c} value={c}>{t(`profilePage.creatorApply.categories.${c}`)}</option>
          ))}
        </select>
        <p className="text-xs text-gray-400 mt-2">{t('profilePage.creatorApply.categoryHint')}</p>
      </div>

      {/* 社群網址 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
        <input
          value={socialUrl}
          onChange={e => setSocialUrl(e.target.value)}
          placeholder={t('profilePage.creatorApply.socialPlaceholder')}
          className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
        />
        <p className="text-xs text-gray-400 mt-2">{t('profilePage.creatorApply.socialHint')}</p>
      </div>

      {/* 推薦碼 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          {t('profilePage.creatorApply.referral')}<span className="text-pink-500 text-xs ml-1">{t('profilePage.creatorApply.referralHint')}</span>
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔗</span>
          <input
            value={referralCode}
            onChange={e => setReferralCode(e.target.value)}
            placeholder={t('profilePage.creatorApply.referralPlaceholder')}
            className="w-full border border-gray-200 dark:border-gray-700 rounded-lg pl-8 pr-3 py-2.5 text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          />
        </div>
      </div>

      {/* 任務 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">{t('profilePage.creatorApply.tasksTitle')}</p>
        <div className="space-y-2">
          {tasks.map((task, i) => (
            <div key={i} className="flex items-center justify-between gap-3 border border-gray-100 dark:border-gray-800 rounded-lg px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer">
              <span className="text-sm text-gray-700 dark:text-gray-300">{task.label}</span>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="text-base">{task.done ? '✅' : task.required ? '❌' : '⬜'}</span>
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
                </svg>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 送出 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
        <button className="w-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-semibold py-3.5 rounded-xl hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors text-base">
          {t('profilePage.creatorApply.submit')}
        </button>
        <div className="mt-4 text-xs text-gray-400 space-y-1">
          <p>{t('profilePage.creatorApply.note1')}</p>
          <p>{t('profilePage.creatorApply.note2')}</p>
          <p>{t('profilePage.creatorApply.note3')}</p>
        </div>
      </div>
    </div>
  )
}

function CreatorSettingsTab({
  loading,
  saving,
  monthlyPrice,
  setMonthlyPrice,
  allowNonSubscriberComment,
  setAllowNonSubscriberComment,
  bankCode,
  setBankCode,
  bankAccount,
  setBankAccount,
  onSave,
}: {
  loading: boolean
  saving: boolean
  monthlyPrice: number
  setMonthlyPrice: React.Dispatch<React.SetStateAction<number>>
  allowNonSubscriberComment: boolean
  setAllowNonSubscriberComment: React.Dispatch<React.SetStateAction<boolean>>
  bankCode: string
  setBankCode: React.Dispatch<React.SetStateAction<string>>
  bankAccount: string
  setBankAccount: React.Dispatch<React.SetStateAction<string>>
  onSave: () => void
}) {
  const t = useT()
  const presetPrices = [99, 199, 299]

  return (
    <div className="space-y-8">
      <section className="bg-surface-container-lowest rounded-xl p-6 md:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-outline-variant/10">
        <h2 className="text-2xl font-headline font-bold text-on-surface mb-2">{t('profilePage.creatorSettings.planTitle')}</h2>
        <p className="text-on-surface-variant mb-6 text-sm">{t('profilePage.creatorSettings.planDesc')}</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          {presetPrices.map((price) => (
            <button
              type="button"
              key={price}
              onClick={() => setMonthlyPrice(price)}
              className={`rounded-xl p-4 flex flex-col items-center justify-center transition-all relative ${
                monthlyPrice === price
                  ? 'border-2 border-primary bg-primary-container/5'
                  : 'border border-outline-variant/30 hover:border-primary/50 hover:bg-primary-container/5'
              }`}
            >
              {monthlyPrice === price && (
                <div className="absolute -top-3 -right-3 bg-surface-container-lowest rounded-full p-0.5 shadow-sm">
                  <span className="material-symbols-outlined text-primary fill-icon">check_circle</span>
                </div>
              )}
              <span className={`text-lg font-bold ${monthlyPrice === price ? 'text-primary' : 'text-on-surface'}`}>NT$ {price}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-on-surface whitespace-nowrap">{t('profilePage.creatorSettings.custom')}</label>
          <div className="relative w-full sm:w-64">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant font-medium">NT$</span>
            <input
              type="number"
              value={monthlyPrice || ''}
              onChange={(e) => setMonthlyPrice(Number(e.target.value || 0))}
              placeholder={t('profilePage.creatorSettings.amountPlaceholder')}
              className="w-full bg-surface-container-low border-0 rounded-lg py-3 pl-12 pr-4 text-on-surface focus:ring-2 focus:ring-secondary focus:bg-surface-container-lowest transition-all outline-none"
            />
          </div>
        </div>
      </section>

      <section className="bg-surface-container-lowest rounded-xl p-6 md:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-outline-variant/10 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-headline font-bold text-on-surface mb-1">{t('profilePage.creatorSettings.dmTitle')}</h2>
          <p className="text-on-surface-variant text-sm">{t('profilePage.creatorSettings.dmDesc')}</p>
        </div>
        <label className="relative inline-flex items-center cursor-pointer ml-4">
          <input
            type="checkbox"
            className="sr-only peer"
            checked={allowNonSubscriberComment}
            onChange={(e) => setAllowNonSubscriberComment(e.target.checked)}
          />
          <div className="w-11 h-6 bg-surface-container-high rounded-full peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
        </label>
      </section>

      <section className="bg-surface-container-lowest rounded-xl p-6 md:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-outline-variant/10">
        <h2 className="text-xl font-headline font-bold text-on-surface mb-2">{t('profilePage.creatorSettings.bankTitle')}</h2>
        <p className="text-on-surface-variant mb-6 text-sm">{t('profilePage.creatorSettings.bankDesc')}</p>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 mb-6">
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-on-surface-variant mb-2 uppercase tracking-wider">{t('profilePage.creatorSettings.bankCode')}</label>
            <input
              type="text"
              value={bankCode}
              onChange={(e) => setBankCode(e.target.value)}
              placeholder={t('profilePage.creatorSettings.bankCodePlaceholder')}
              className="w-full bg-surface-container-low border-0 rounded-lg py-3 px-4 text-on-surface focus:ring-2 focus:ring-secondary focus:bg-surface-container-lowest transition-all outline-none"
            />
          </div>
          <div className="sm:col-span-8">
            <label className="block text-xs font-semibold text-on-surface-variant mb-2 uppercase tracking-wider">{t('profilePage.creatorSettings.bankAccount')}</label>
            <input
              type="text"
              value={bankAccount}
              onChange={(e) => setBankAccount(e.target.value)}
              placeholder={t('profilePage.creatorSettings.bankAccountPlaceholder')}
              className="w-full bg-surface-container-low border-0 rounded-lg py-3 px-4 text-on-surface focus:ring-2 focus:ring-secondary focus:bg-surface-container-lowest transition-all outline-none"
            />
          </div>
        </div>
        <div className="flex items-start gap-3 bg-secondary/5 rounded-lg p-4 border border-secondary/10">
          <span className="material-symbols-outlined text-secondary text-sm mt-0.5 fill-icon">info</span>
          <p className="text-sm text-secondary">{t('profilePage.creatorSettings.bankNotice')}</p>
        </div>
      </section>

      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={onSave}
          disabled={loading || saving}
          className="bg-gradient-to-r from-primary to-primary-container text-on-primary px-8 py-3.5 rounded-full font-bold shadow-[0_4px_14px_rgba(255,107,107,0.3)] hover:shadow-[0_6px_20px_rgba(255,107,107,0.4)] transition-all w-full sm:w-auto disabled:opacity-60"
        >
          {saving ? t('profilePage.creatorSettings.saving') : t('profilePage.creatorSettings.save')}
        </button>
      </div>
    </div>
  )
}

// ─── 儲值打賞金 Tab ───────────────────────────────────────────────────────────

function WalletTab() {
  const t = useT()
  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
        <h2 className="font-bold text-gray-900 dark:text-white text-lg mb-1 pb-2 border-b-2 border-red-500 inline-block">
          {t('profilePage.wallet.title')}
        </h2>

        <div className="grid grid-cols-2 gap-4 mt-4">
          <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4 text-center">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">{t('profilePage.wallet.current')}</p>
            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl">👑</span>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">0</span>
            </div>
          </div>
          <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4 flex items-center justify-center">
            <button className="bg-pink-500 hover:bg-pink-600 text-white font-semibold px-6 py-3 rounded-full text-sm transition-colors whitespace-nowrap">
              {t('profilePage.wallet.topup')}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
          {t('profilePage.wallet.records')}<span className="text-xs text-gray-400 ml-1">{t('profilePage.wallet.recordsHint')}</span>
        </p>
        <div className="flex flex-col items-center justify-center py-10 text-gray-400">
          <span className="text-2xl mb-2">🗂</span>
          <p className="text-sm">{t('profilePage.wallet.empty')}</p>
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type ProfileTab = 'personal' | 'creator' | 'wallet'

export default function ProfilePage() {
  const router = useRouter()
  const t = useT()
  const { canUseAuthFeatures, canPost, role, showRoleSwitcher } = useViewerRole()
  const [activeTab, setActiveTab] = useState<ProfileTab>('personal')
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [form, setForm] = useState<Partial<UserProfile>>({})
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [creatorLoading, setCreatorLoading] = useState(false)
  const [creatorSaving, setCreatorSaving] = useState(false)
  const [monthlyPrice, setMonthlyPrice] = useState(199)
  const [allowNonSubscriberComment, setAllowNonSubscriberComment] = useState(true)
  const [bankCode, setBankCode] = useState('')
  const [bankAccount, setBankAccount] = useState('')

  useEffect(() => {
    getUserProfile().then(p => {
      setProfile(p)
      setForm(p)
    })
  }, [])

  const isCreatorView = !!profile && (
    showRoleSwitcher
      ? role !== 'member' && (profile.isCreator || canPost)
      : profile.isCreator
  )

  useEffect(() => {
    if (!isCreatorView) return
    setActiveTab('creator')
  }, [isCreatorView])

  useEffect(() => {
    if (!isCreatorView) return
    setCreatorLoading(true)
    getCreatorPortalSettings()
      .then((data) => {
        setMonthlyPrice(data.monthlyPrice)
        setAllowNonSubscriberComment(data.allowNonSubscriberComment)
        setBankCode(data.payoutAccount?.bankCode ?? '')
      })
      .catch(() => {
        // If creator linkage is stale, gracefully fall back to personal-only tabs.
      })
      .finally(() => setCreatorLoading(false))
  }, [isCreatorView])

  async function handleSave() {
    setSaving(true)
    const updated = await updateUserProfile(form)
    setProfile(updated)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  async function handleSaveCreatorSettings() {
    setCreatorSaving(true)
    try {
      await updateCreatorPortalSettings({
        monthlyPrice,
        allowNonSubscriberComment,
        payoutBankCode: bankCode.trim() || undefined,
        payoutBankAccount: bankAccount.trim() || undefined,
      })
    } finally {
      setCreatorSaving(false)
    }
  }

  if (!canUseAuthFeatures) {
    return (
      <>
        <Header />
        <div className="pt-24 min-h-screen bg-surface px-6">
          <div className="max-w-xl mx-auto bg-surface-container-lowest rounded-2xl p-8 shadow-card text-center">
            <h1 className="text-2xl font-bold text-on-surface mb-3">{t('profilePage.authRequired.title')}</h1>
            <p className="text-on-surface-variant mb-6">{t('profilePage.authRequired.desc')}</p>
            <a href="/login" className="inline-block bg-gradient-to-br from-primary to-primary-container text-on-primary px-6 py-2.5 rounded-full font-medium">
              {t('profilePage.authRequired.login')}
            </a>
          </div>
        </div>
        <BottomNav />
      </>
    )
  }

  if (!profile) {
    return (
      <>
        <Header />
        <div className="pt-20 min-h-screen flex items-center justify-center bg-surface">
          <div className="animate-pulse text-on-surface-variant">{t('profilePage.loading')}</div>
        </div>
        <BottomNav />
      </>
    )
  }

  const tabs: { key: ProfileTab; label: string }[] = isCreatorView
    ? [
        { key: 'personal', label: t('profilePage.tabs.general') },
        { key: 'creator', label: t('profilePage.tabs.creatorSettings') },
        { key: 'wallet', label: t('profilePage.tabs.creatorStudio') },
      ]
    : [
        { key: 'personal', label: t('profilePage.tabs.general') },
      ]

  return (
    <>
      <Header />

      <div className="pt-20 min-h-screen bg-surface">
        <div className="max-w-2xl mx-auto px-4 py-8 pb-32">

          {/* Page title */}
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-on-surface font-headline">{t('profile.title')}</h1>
            <p className="text-sm text-on-surface-variant mt-1">{t('profilePage.subtitle')}</p>
          </div>

          {/* "Become a Creator" banner for non-creators */}
          {!isCreatorView && (
            <div className="bg-surface-container-lowest rounded-xl shadow-card p-5 mb-6 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold text-on-surface">{t('profilePage.joinBanner.title')}</h3>
                <p className="text-xs text-on-surface-variant mt-0.5">{t('profilePage.joinBanner.desc')}</p>
              </div>
              <button
                onClick={() => setActiveTab('creator')}
                className="flex-shrink-0 bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-semibold px-5 py-2.5 rounded-full shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-shadow"
              >
                {t('profilePage.joinBanner.cta')}
              </button>
            </div>
          )}

          {/* Tab bar */}
          {tabs.length > 1 && (
            <div className="flex gap-6 mb-6 border-b border-outline-variant/20">
              {tabs.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`pb-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
                    activeTab === tab.key
                      ? 'border-primary text-on-surface'
                      : 'border-transparent text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {activeTab === 'personal' && (
            <PersonalTab
              form={form}
              setForm={setForm}
              onSave={handleSave}
              saving={saving}
              saved={saved}
              isCreatorView={isCreatorView}
              onGoCreatorTab={() => {
                if (isCreatorView) {
                  setActiveTab('creator')
                  return
                }
                router.push(`/become-creator?devRole=${role}`)
              }}
            />
          )}
          {activeTab === 'creator' && (
            isCreatorView
              ? (
                <CreatorSettingsTab
                  loading={creatorLoading}
                  saving={creatorSaving}
                  monthlyPrice={monthlyPrice}
                  setMonthlyPrice={setMonthlyPrice}
                  allowNonSubscriberComment={allowNonSubscriberComment}
                  setAllowNonSubscriberComment={setAllowNonSubscriberComment}
                  bankCode={bankCode}
                  setBankCode={setBankCode}
                  bankAccount={bankAccount}
                  setBankAccount={setBankAccount}
                  onSave={handleSaveCreatorSettings}
                />
              )
              : <CreatorApplyTab />
          )}
          {activeTab === 'wallet' && <WalletTab />}
        </div>
      </div>

      <BottomNav />
    </>
  )
}
