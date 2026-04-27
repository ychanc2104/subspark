'use client'

import { useEffect, useRef, useState } from 'react'
import Header from '@/components/layout/Header'
import BottomNav from '@/components/layout/BottomNav'
import { getUserProfile, updateUserProfile } from '@/lib/api'
import type { UserProfile } from '@/lib/types'
import { useViewerRole } from '@/lib/viewerRole'

const NATIONALITIES = [
  { code: '', label: '未設定' },
  { code: 'TW', label: '🇹🇼 台灣' },
  { code: 'TH', label: '🇹🇭 泰國' },
  { code: 'VN', label: '🇻🇳 越南' },
  { code: 'ID', label: '🇮🇩 印尼' },
  { code: 'PH', label: '🇵🇭 菲律賓' },
  { code: 'MY', label: '🇲🇾 馬來西亞' },
  { code: 'MM', label: '🇲🇲 緬甸' },
  { code: 'KH', label: '🇰🇭 柬埔寨' },
  { code: 'SG', label: '🇸🇬 新加坡' },
]

const CREATOR_CATEGORIES = [
  '生活風格', '科技/3C', '戀愛/兩性', '美妝保養/時尚穿搭',
  '親子', '寵物', '圖文插畫與漫畫', '美食/旅遊', '運動/健身',
  '星座/命理', '正妹/寫真', '成人內容(文章/照片/影片)(男女)',
  '成人內容(文章/照片/影片)(男男)',
]

function Card({ title, subtitle, icon, children }: { title: string; subtitle?: string; icon?: string; children: React.ReactNode }) {
  return (
    <div className="bg-surface-container-lowest rounded-xl shadow-card p-5 mb-4">
      <div className="flex items-center gap-2 mb-1">
        {icon && <span className="material-symbols-outlined text-primary text-[18px]">{icon}</span>}
        <h2 className="font-semibold text-on-surface text-sm">{title}</h2>
      </div>
      {subtitle && <p className="text-xs text-on-surface-variant mb-3">{subtitle}</p>}
      {!subtitle && <div className="mb-3" />}
      {children}
    </div>
  )
}

// ─── 個人設定 Tab ─────────────────────────────────────────────────────────────

function PersonalTab({ profile, form, setForm, onSave, saving, saved }: {
  profile: UserProfile
  form: Partial<UserProfile>
  setForm: React.Dispatch<React.SetStateAction<Partial<UserProfile>>>
  onSave: () => void
  saving: boolean
  saved: boolean
}) {
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const bannerInputRef = useRef<HTMLInputElement>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  return (
    <>
      {/* 暱稱 */}
      <Card title="Nickname" subtitle="您在平台的專屬暱稱" icon="badge">
        <input
          value={form.nickname ?? ''}
          onChange={e => setForm(f => ({ ...f, nickname: e.target.value }))}
          placeholder="輸入暱稱"
          className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm text-on-surface placeholder-on-surface-variant/50 focus:outline-none focus:ring-1 focus:ring-secondary/40 focus:bg-surface-container-lowest transition-all border-0"
        />
      </Card>

      {/* 國籍 */}
      <Card title="Nationality" icon="flag">
        <select
          value={form.nationality ?? ''}
          onChange={e => setForm(f => ({ ...f, nationality: e.target.value }))}
          className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-secondary/40 focus:bg-surface-container-lowest transition-all border-0"
        >
          {NATIONALITIES.map(n => (
            <option key={n.code} value={n.code}>{n.label}</option>
          ))}
        </select>
      </Card>

      {/* Media Assets */}
      <Card title="Media Assets" icon="perm_media">
        {/* Cover photo */}
        <p className="text-xs text-on-surface-variant mb-2">Cover Photo</p>
        <button
          onClick={() => bannerInputRef.current?.click()}
          className="w-full h-32 rounded-xl bg-surface-container-low flex items-center justify-center hover:opacity-80 transition-opacity border-2 border-dashed border-outline-variant/30 mb-4"
          aria-label="上傳封面"
        >
          {form.bannerUrl ? (
            <img src={form.bannerUrl} alt="banner" className="w-full h-full rounded-xl object-cover" />
          ) : (
            <span className="material-symbols-outlined text-3xl text-on-surface-variant/40">add_photo_alternate</span>
          )}
        </button>
        <input ref={bannerInputRef} type="file" accept="image/*" className="hidden" />

        {/* Avatar */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full overflow-hidden flex-shrink-0 bg-surface-container">
            {form.avatarUrl ? (
              <img src={form.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl text-on-surface-variant/40">person</span>
              </div>
            )}
          </div>
          <div>
            <button
              onClick={() => avatarInputRef.current?.click()}
              className="text-sm font-semibold text-primary hover:opacity-80 transition-opacity"
            >
              Upload New Avatar
            </button>
            <p className="text-xs text-on-surface-variant mt-0.5">JPG, GIF or PNG, 1MB max.</p>
          </div>
        </div>
        <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" />
      </Card>

      {/* 自我介紹 */}
      <Card title="Profile Details" icon="person">
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-on-surface-variant mb-1.5">Nickname</label>
            <input
              value={form.nickname ?? ''}
              onChange={e => setForm(f => ({ ...f, nickname: e.target.value }))}
              placeholder="輸入暱稱"
              className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm text-on-surface placeholder-on-surface-variant/50 focus:outline-none focus:ring-1 focus:ring-secondary/40 focus:bg-surface-container-lowest transition-all border-0"
            />
          </div>
          <div>
            <label className="block text-xs text-on-surface-variant mb-1.5">Nationality</label>
            <select
              value={form.nationality ?? ''}
              onChange={e => setForm(f => ({ ...f, nationality: e.target.value }))}
              className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-secondary/40 focus:bg-surface-container-lowest transition-all border-0"
            >
              {NATIONALITIES.map(n => (
                <option key={n.code} value={n.code}>{n.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-on-surface-variant mb-1.5">Bio</label>
            <textarea
              value={form.bio ?? ''}
              onChange={e => setForm(f => ({ ...f, bio: e.target.value.slice(0, 300) }))}
              placeholder="請輸入自我介紹..."
              rows={4}
              maxLength={300}
              className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm text-on-surface placeholder-on-surface-variant/50 focus:outline-none focus:ring-1 focus:ring-secondary/40 focus:bg-surface-container-lowest transition-all resize-none border-0"
            />
            <p className="text-xs text-on-surface-variant/60 text-right mt-1">{(form.bio ?? '').length} / 300</p>
          </div>
        </div>
      </Card>

      {/* Creator-only sections */}
      {profile.isCreator && (
        <>
          <Card title="訂閱與購買頻道設定" subtitle="設定價錢，讓你的支持者訂閱或購買您的頻道" icon="subscriptions">
            <button className="text-sm text-secondary font-semibold hover:opacity-80 transition-opacity">
              管理訂閱方案
            </button>
          </Card>
          <Card title="出金方式設定" subtitle="我們會匯款到您所填寫的銀行帳號" icon="account_balance">
            <button className="bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-medium px-5 py-2.5 rounded-full shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-shadow">
              開始設定
            </button>
          </Card>
        </>
      )}

      {/* 刪除帳號 */}
      <button
        onClick={() => setShowDeleteConfirm(true)}
        className="text-sm text-error font-medium hover:opacity-80 transition-opacity mb-2"
      >
        Delete Account
      </button>

      {/* 儲存 */}
      <button
        onClick={onSave}
        disabled={saving}
        className="w-full bg-gradient-to-br from-primary to-primary-container text-on-primary font-semibold py-3.5 rounded-full shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-shadow disabled:opacity-60"
      >
        {saving ? '儲存中...' : 'Save Changes'}
      </button>

      {saved && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-tertiary text-on-tertiary text-sm font-medium px-5 py-2.5 rounded-full shadow-lg">
          ✓ 設定已儲存
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
          <div className="bg-surface-container-lowest rounded-2xl p-6 max-w-sm w-full shadow-card">
            <h3 className="font-bold text-on-surface text-lg mb-2">確認刪除帳號？</h3>
            <p className="text-sm text-on-surface-variant mb-5">此操作無法復原。請確認已刪除所有頻道貼文。</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 bg-surface-container-low text-on-surface-variant py-2.5 rounded-full text-sm font-medium hover:bg-surface-container transition-colors"
              >
                取消
              </button>
              <button className="flex-1 bg-error text-on-error py-2.5 rounded-full text-sm font-medium hover:opacity-90 transition-opacity">
                確認刪除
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
  const [category, setCategory] = useState('')
  const [socialUrl, setSocialUrl] = useState('')
  const [referralCode, setReferralCode] = useState('')

  const tasks = [
    { label: '設定自我介紹，需超過50字（必須）', done: false, required: true },
    { label: '上傳大頭貼（必須）', done: false, required: true },
  ]

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white text-center mb-6">申請成為創作者</h2>

      {/* 超低手續費 card */}
      <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-5 mb-6">
        <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-3">超低手續費</h3>
        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
          現階段<strong>早鳥優惠</strong>，現在只要您通過創作者申請，您的作品在 FansOne 販售，FansOne 每筆交易手續費只收
          8% ～ 11%，隨著您的等級越高，手續費就越低！錯過這次機會，下次早鳥不知道什麼時候才會再開放！還不趕快來申請～
        </p>
        <button className="mt-4 text-sm text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-600 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
          瞭解更多
        </button>
      </div>

      {/* 創作類型 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">創作類型</label>
        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
          className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
        >
          <option value="">請選擇創作類型</option>
          {CREATOR_CATEGORIES.map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <p className="text-xs text-gray-400 mt-2">
          成人內容分類，限制只能用於發布18禁之內容。如果您選擇，任何不是成人內容的分類，您的創作內容都不受限於此選項，僅嚴格禁止發布成人內容，此選項僅供我們參考了解您的創作方向，並於有相關曝光活動時，優先聯絡您。
        </p>
      </div>

      {/* 社群網址 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
        <input
          value={socialUrl}
          onChange={e => setSocialUrl(e.target.value)}
          placeholder="目前經營的社群是？(請附上網址)"
          className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
        />
        <p className="text-xs text-gray-400 mt-2">目前審核僅能使用Twitter推特/IG/FB粉絲團</p>
      </div>

      {/* 推薦碼 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          推薦碼<span className="text-pink-500 text-xs ml-1">(說明，請參考幫助中心第19條)</span>
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔗</span>
          <input
            value={referralCode}
            onChange={e => setReferralCode(e.target.value)}
            placeholder="推薦碼（可不填）"
            className="w-full border border-gray-200 dark:border-gray-700 rounded-lg pl-8 pr-3 py-2.5 text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          />
        </div>
      </div>

      {/* 任務 */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">任務（不是必須，但完成任務會提高審核通過的機率）</p>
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
          送出
        </button>
        <div className="mt-4 text-xs text-gray-400 space-y-1">
          <p>審核成功我們會透過Email通知您（通常會在3天內）</p>
          <p>如果您沒有收到消息，表示您沒有通過審核，不另外通知</p>
          <p>如果您覺得應該通過審核卻沒有通過，請來信 support@fansone.co</p>
        </div>
      </div>
    </div>
  )
}

// ─── 儲值打賞金 Tab ───────────────────────────────────────────────────────────

function WalletTab() {
  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
        <h2 className="font-bold text-gray-900 dark:text-white text-lg mb-1 pb-2 border-b-2 border-red-500 inline-block">
          FO幸運幣管理
        </h2>

        <div className="grid grid-cols-2 gap-4 mt-4">
          <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4 text-center">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">目前持有</p>
            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl">👑</span>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">0</span>
            </div>
          </div>
          <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4 flex items-center justify-center">
            <button className="bg-pink-500 hover:bg-pink-600 text-white font-semibold px-6 py-3 rounded-full text-sm transition-colors whitespace-nowrap">
              儲值 FO 幸運幣
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
          幸運幣明細<span className="text-xs text-gray-400 ml-1">（僅保留最近三個月）</span>
        </p>
        <div className="flex flex-col items-center justify-center py-10 text-gray-400">
          <span className="text-2xl mb-2">🗂</span>
          <p className="text-sm">這裏目前沒有任何資料</p>
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type ProfileTab = 'personal' | 'creator' | 'wallet'

export default function ProfilePage() {
  const { canUseAuthFeatures } = useViewerRole()
  const [activeTab, setActiveTab] = useState<ProfileTab>('personal')
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [form, setForm] = useState<Partial<UserProfile>>({})
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getUserProfile().then(p => {
      setProfile(p)
      setForm(p)
    })
  }, [])

  async function handleSave() {
    setSaving(true)
    const updated = await updateUserProfile(form)
    setProfile(updated)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  if (!canUseAuthFeatures) {
    return (
      <>
        <Header />
        <div className="pt-24 min-h-screen bg-surface px-6">
          <div className="max-w-xl mx-auto bg-surface-container-lowest rounded-2xl p-8 shadow-card text-center">
            <h1 className="text-2xl font-bold text-on-surface mb-3">請先登入</h1>
            <p className="text-on-surface-variant mb-6">登入後才能查看與編輯個人資料設定。</p>
            <a href="/login" className="inline-block bg-gradient-to-br from-primary to-primary-container text-on-primary px-6 py-2.5 rounded-full font-medium">
              前往登入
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
          <div className="animate-pulse text-on-surface-variant">載入中...</div>
        </div>
        <BottomNav />
      </>
    )
  }

  const tabs: { key: ProfileTab; label: string }[] = [
    { key: 'personal', label: '個人設定' },
    { key: 'creator', label: '成為創作者' },
    { key: 'wallet', label: '儲值打賞金' },
  ]

  return (
    <>
      <Header />

      <div className="pt-20 min-h-screen bg-surface">
        <div className="max-w-2xl mx-auto px-4 py-8 pb-32">

          {/* Page title */}
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-on-surface font-headline">Settings</h1>
            <p className="text-sm text-on-surface-variant mt-1">Manage your profile and account preferences.</p>
          </div>

          {/* "Become a Creator" banner for non-creators */}
          {!profile.isCreator && (
            <div className="bg-surface-container-lowest rounded-xl shadow-card p-5 mb-6 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold text-on-surface">Elevate Your Presence</h3>
                <p className="text-xs text-on-surface-variant mt-0.5">Join our exclusive network of creators and monetize your unique content.</p>
              </div>
              <button
                onClick={() => setActiveTab('creator')}
                className="flex-shrink-0 bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-semibold px-5 py-2.5 rounded-full shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-shadow"
              >
                Apply to be a Creator
              </button>
            </div>
          )}

          {/* Tab bar */}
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

          {activeTab === 'personal' && (
            <PersonalTab
              profile={profile}
              form={form}
              setForm={setForm}
              onSave={handleSave}
              saving={saving}
              saved={saved}
            />
          )}
          {activeTab === 'creator' && <CreatorApplyTab />}
          {activeTab === 'wallet' && <WalletTab />}
        </div>
      </div>

      <BottomNav />
    </>
  )
}
