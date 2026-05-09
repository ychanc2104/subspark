// Real API calls when NEXT_PUBLIC_API_URL is set; falls back to mock data
// otherwise (keeps the static-export build self-contained when no backend).

import type {
  CreatorProfile,
  CreatorPost,
  Conversation,
  Message,
  UserProfile,
  AppNotification,
  FeedFilter,
  ViewerAudience,
  CopyrightSetting,
  Subscription,
  PaymentSession,
  PaymentStatus,
  CreatorPortalSettings,
  CreatorStudioSummary,
  CreatorWithdrawalSummary,
  CreatorWithdrawal,
  CreatorPayoutAccount,
} from './types'
import { mockContents, countryFlag, type Content } from '@/data/mockContent'
import { apiFetch, hasApi } from './apiClient'
import { setLocalAccessToken } from './supabase'

// ─── Creator ID constants (must match generateStaticParams in app/creator/[id]/page.tsx) ─
export const CREATOR_IDS = [
  'mindtita', 'linchi', 'rizkipratama',
  'nongfah', 'linhvoice', 'miguel', 'dewi', 'arisa', 'hung',
] as const

// ─── Backend response shapes (snake_case) ─────────────────────────────────────

interface FeedItemDTO {
  id: string
  title: string | null
  body: string
  audience: string
  is_premium: boolean
  creator_id: string
  creator_handle: string
  creator_display_name: string
  creator_country_code: string | null
  creator_avatar_color: string | null
  like_count: number
  save_count: number
  tip_count: number
  is_liked: boolean
  is_saved: boolean
  view_count_label: string | null
  published_at: string
}

interface CreatorProfileDTO {
  id: string
  handle: string
  display_name: string
  country_code: string | null
  bio: string | null
  avatar_color: string | null
  banner_color: string | null
  avatar_url: string | null
  banner_url: string | null
  subscriber_count: number
  post_count: number
  like_count: number
  plans: { id: string; slug: string; name: string; price: number; currency: string; perks: string[] }[]
  is_subscribed?: boolean
  my_plan_slug?: string | null
  can_message?: boolean
}

interface SubscriptionDTO {
  id: string
  creator_id: string
  creator_handle: string
  creator_display_name: string
  creator_avatar_color: string | null
  plan_id: string | null
  plan_name: string | null
  plan_price: number | null
  status: 'pending' | 'active' | 'expired' | 'cancelled'
  expires_at: string | null
  created_at: string
}

interface CreatorPostDTO {
  id: string
  creator_id: string
  title: string | null
  body: string
  audience: string
  copyright: string
  like_count: number
  save_count: number
  tip_count: number
  is_liked: boolean
  is_saved: boolean
  view_count_label: string | null
  published_at: string
}

interface ConversationDTO {
  id: string
  participant_id: string
  participant_name: string
  participant_handle: string
  avatar_color: string | null
  last_message: string
  last_at: string
  unread: number
  is_priority: boolean
  messages?: MessageDTO[]
}

interface MessageDTO {
  id: string
  conversation_id: string
  sender_type: string
  sender_id: string
  body: string
  tip: number | null
  is_read: boolean
  sent_at: string
}

interface NotificationDTO {
  id: string
  type: string
  actor_name: string
  body: string
  read: boolean
  created_at: string
  link_to: string | null
}

interface UserProfileDTO {
  id: string
  handle: string
  nickname: string
  nationality: string | null
  avatar_url: string | null
  banner_url: string | null
  bio: string
  is_creator: boolean
  creator_id: string | null
}

interface InteractionStateDTO {
  post_id: string
  is_liked: boolean
  is_saved: boolean
  like_count: number
  save_count: number
}

interface CreatorPayoutAccountDTO {
  id: string
  bank_code: string
  bank_account_masked: string
  account_name: string | null
  is_active: boolean
  created_at: string
}

interface CreatorPortalSettingsDTO {
  monthly_price: number
  single_unlock_price: number
  allow_non_subscriber_comment: boolean
  watermark_enabled: boolean
  payout_account: CreatorPayoutAccountDTO | null
  updated_at: string
}

interface CreatorStudioPostPerformanceDTO {
  post_id: string
  title: string
  published_at: string
  engagement_label: string
}

interface CreatorStudioSummaryDTO {
  monthly_revenue: number
  monthly_revenue_delta_pct: number
  active_subscribers: number
  active_subscribers_delta_pct: number
  message_engagement_rate: number
  message_engagement_rate_delta_pct: number
  weekly_tip_total: number
  weekly_tip_total_delta_pct: number
  recent_posts: CreatorStudioPostPerformanceDTO[]
  reminders: string[]
  withdrawable_balance: number
  processing_withdrawal: number
  minimum_withdrawal: number
}

interface CreatorWithdrawalSummaryDTO {
  withdrawable_balance: number
  processing_withdrawal: number
  minimum_withdrawal: number
  payout_accounts: CreatorPayoutAccountDTO[]
}

interface CreatorWithdrawalDTO {
  id: string
  request_no: string
  amount: number
  fee: number
  net_amount: number
  status: CreatorWithdrawal['status']
  note: string | null
  bank_code: string
  bank_account_masked: string
  created_at: string
  reviewed_at: string | null
  paid_at: string | null
}

// ─── Mappers ──────────────────────────────────────────────────────────────────

function formatCount(n: number): string {
  if (n >= 1000) return (n / 1000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, '') + 'K'
  return String(n)
}

function feedItemToContent(f: FeedItemDTO): Content {
  return {
    id: f.id,
    platform: 'post',
    creator: {
      name: f.creator_display_name,
      handle: `@${f.creator_handle}`,
      slug: f.creator_handle,
      country: f.creator_country_code ?? '',
      avatarColor: f.creator_avatar_color ?? 'bg-gray-400',
    },
    description: f.title ?? f.body.slice(0, 80),
    body: f.body,
    postedAt: f.published_at,
    originalUrl: '#',
    views: f.view_count_label ?? '0',
    likes: formatCount(f.like_count),
    saves: formatCount(f.save_count),
    tips: f.tip_count,
    isPremium: f.is_premium,
    isLiked: f.is_liked,
    isSaved: f.is_saved,
  }
}

function creatorProfileFromDto(d: CreatorProfileDTO): CreatorProfile {
  return {
    id: d.handle,
    name: d.display_name,
    handle: `@${d.handle}`,
    country: d.country_code ?? '',
    bio: d.bio ?? '',
    avatarColor: d.avatar_color ?? 'bg-gray-400',
    bannerColor: d.banner_color ?? 'from-gray-300 to-gray-400',
    avatarUrl: d.avatar_url,
    bannerUrl: d.banner_url,
    subscriberCount: d.subscriber_count,
    postCount: d.post_count,
    likeCount: d.like_count,
    plans: d.plans.map(p => ({
      id: p.slug,
      name: p.name,
      price: p.price,
      currency: p.currency as 'TWD',
      perks: p.perks,
    })),
    isSubscribed: d.is_subscribed ?? false,
    myPlanSlug: d.my_plan_slug ?? null,
    canMessage: d.can_message ?? true,
  }
}

function subscriptionFromDto(d: SubscriptionDTO): Subscription {
  return {
    id: d.id,
    creatorId: d.creator_handle,
    creatorHandle: d.creator_handle,
    creatorName: d.creator_display_name,
    avatarColor: d.creator_avatar_color,
    planId: d.plan_id,
    planName: d.plan_name,
    planPrice: d.plan_price,
    status: d.status,
    expiresAt: d.expires_at,
    createdAt: d.created_at,
  }
}

function creatorPostFromDto(d: CreatorPostDTO, creatorSlug: string): CreatorPost {
  return {
    id: d.id,
    creatorId: creatorSlug,
    title: d.title ?? undefined,
    body: d.body,
    audience: d.audience as ViewerAudience,
    likes: d.like_count,
    saves: d.save_count,
    tips: d.tip_count,
    isLiked: d.is_liked,
    isSaved: d.is_saved,
    viewCount: d.view_count_label ?? '0',
    publishedAt: d.published_at,
  }
}

function messageFromDto(d: MessageDTO): Message {
  return {
    id: d.id,
    conversationId: d.conversation_id,
    senderId: d.sender_id,
    body: d.body,
    sentAt: d.sent_at,
    tip: d.tip ?? undefined,
    isRead: d.is_read,
  }
}

function conversationFromDto(d: ConversationDTO): Conversation {
  return {
    id: d.id,
    participantId: d.participant_id,
    participantName: d.participant_name,
    participantHandle: d.participant_handle,
    avatarColor: d.avatar_color ?? 'bg-gray-400',
    lastMessage: d.last_message,
    lastAt: d.last_at,
    unread: d.unread,
    isPriority: d.is_priority,
    messages: (d.messages ?? []).map(messageFromDto),
  }
}

function notificationFromDto(d: NotificationDTO): AppNotification {
  return {
    id: d.id,
    type: d.type as AppNotification['type'],
    actorName: d.actor_name,
    body: d.body,
    read: d.read,
    createdAt: d.created_at,
    linkTo: d.link_to ?? undefined,
  }
}

function userProfileFromDto(d: UserProfileDTO): UserProfile {
  return {
    id: d.id,
    nickname: d.nickname,
    handle: d.handle,
    nationality: d.nationality ?? '',
    avatarUrl: d.avatar_url,
    bannerUrl: d.banner_url,
    bio: d.bio,
    isCreator: d.is_creator,
  }
}

function payoutAccountFromDto(d: CreatorPayoutAccountDTO): CreatorPayoutAccount {
  return {
    id: d.id,
    bankCode: d.bank_code,
    bankAccountMasked: d.bank_account_masked,
    accountName: d.account_name,
    isActive: d.is_active,
    createdAt: d.created_at,
  }
}

function creatorSettingsFromDto(d: CreatorPortalSettingsDTO): CreatorPortalSettings {
  return {
    monthlyPrice: d.monthly_price,
    singleUnlockPrice: d.single_unlock_price,
    allowNonSubscriberComment: d.allow_non_subscriber_comment,
    watermarkEnabled: d.watermark_enabled,
    payoutAccount: d.payout_account ? payoutAccountFromDto(d.payout_account) : null,
    updatedAt: d.updated_at,
  }
}

function creatorStudioSummaryFromDto(d: CreatorStudioSummaryDTO): CreatorStudioSummary {
  return {
    monthlyRevenue: d.monthly_revenue,
    monthlyRevenueDeltaPct: d.monthly_revenue_delta_pct,
    activeSubscribers: d.active_subscribers,
    activeSubscribersDeltaPct: d.active_subscribers_delta_pct,
    messageEngagementRate: d.message_engagement_rate,
    messageEngagementRateDeltaPct: d.message_engagement_rate_delta_pct,
    weeklyTipTotal: d.weekly_tip_total,
    weeklyTipTotalDeltaPct: d.weekly_tip_total_delta_pct,
    recentPosts: d.recent_posts.map(p => ({
      postId: p.post_id,
      title: p.title,
      publishedAt: p.published_at,
      engagementLabel: p.engagement_label,
    })),
    reminders: d.reminders,
    withdrawableBalance: d.withdrawable_balance,
    processingWithdrawal: d.processing_withdrawal,
    minimumWithdrawal: d.minimum_withdrawal,
  }
}

function creatorWithdrawalSummaryFromDto(d: CreatorWithdrawalSummaryDTO): CreatorWithdrawalSummary {
  return {
    withdrawableBalance: d.withdrawable_balance,
    processingWithdrawal: d.processing_withdrawal,
    minimumWithdrawal: d.minimum_withdrawal,
    payoutAccounts: d.payout_accounts.map(payoutAccountFromDto),
  }
}

function creatorWithdrawalFromDto(d: CreatorWithdrawalDTO): CreatorWithdrawal {
  return {
    id: d.id,
    requestNo: d.request_no,
    amount: d.amount,
    fee: d.fee,
    netAmount: d.net_amount,
    status: d.status,
    note: d.note,
    bankCode: d.bank_code,
    bankAccountMasked: d.bank_account_masked,
    createdAt: d.created_at,
    reviewedAt: d.reviewed_at,
    paidAt: d.paid_at,
  }
}

// ─── Mock fallbacks ───────────────────────────────────────────────────────────
// Used only when NEXT_PUBLIC_API_URL is unset (e.g. static export without backend).

const MOCK_CREATORS: Record<string, CreatorProfile> = {
  mindtita: {
    id: 'mindtita', name: 'มายด์ ทิตา', handle: '@mindtita', country: 'TH',
    bio: 'ไลฟ์สไตล์ในไต้หวัน 🇹🇭🇹🇼', avatarColor: 'bg-orange-400',
    bannerColor: 'from-orange-300 to-pink-400', avatarUrl: null, bannerUrl: null,
    subscriberCount: 4200, postCount: 142, likeCount: 8300,
    plans: [
      { id: 'mt-free', name: '免費訂閱', price: 0, currency: 'TWD', perks: ['看公開內容'] },
      { id: 'mt-basic', name: '基本方案', price: 99, currency: 'TWD', perks: ['所有貼文'] },
    ],
  },
}

const MOCK_USER: UserProfile = {
  id: 'user-current', nickname: 'CCTin', handle: '@cctin',
  nationality: 'TW', avatarUrl: null, bannerUrl: null, bio: '', isCreator: true,
}

// ─── Feed ─────────────────────────────────────────────────────────────────────

export async function getFeed(filter: FeedFilter = 'all'): Promise<Content[]> {
  if (!hasApi()) {
    if (filter === 'liked') return mockContents.slice(0, 3)
    if (filter === 'saved') return [mockContents[1], mockContents[3], mockContents[5]].filter(Boolean)
    if (filter === 'subscribed') return mockContents.filter(c => c.isPremium)
    return mockContents
  }
  const items = await apiFetch<FeedItemDTO[]>('/api/v1/feed/', { query: { filter } })
  return items.map(feedItemToContent)
}

// ─── Creators ─────────────────────────────────────────────────────────────────

export async function getCreatorProfile(id: string): Promise<CreatorProfile | null> {
  if (!hasApi()) return MOCK_CREATORS[id] ?? null
  try {
    const dto = await apiFetch<CreatorProfileDTO>(`/api/v1/creators/${id}`)
    return creatorProfileFromDto(dto)
  } catch {
    return null
  }
}

export async function getCreatorPosts(id: string): Promise<CreatorPost[]> {
  if (!hasApi()) return []
  const dtos = await apiFetch<CreatorPostDTO[]>(`/api/v1/creators/${id}/posts`)
  return dtos.map(d => creatorPostFromDto(d, id))
}

// ─── Conversations ────────────────────────────────────────────────────────────

export async function getConversations(): Promise<Conversation[]> {
  if (!hasApi()) return []
  const dtos = await apiFetch<ConversationDTO[]>('/api/v1/conversations/')
  return dtos.map(conversationFromDto)
}

export async function getConversation(id: string): Promise<Conversation | null> {
  if (!hasApi()) return null
  try {
    const dto = await apiFetch<ConversationDTO>(`/api/v1/conversations/${id}`)
    return conversationFromDto(dto)
  } catch {
    return null
  }
}

export async function ensureConversationWithCreator(creatorHandle: string): Promise<Conversation | null> {
  if (!hasApi()) return null
  try {
    const dto = await apiFetch<ConversationDTO>(
      `/api/v1/conversations/by-creator/${encodeURIComponent(creatorHandle)}`,
      { method: 'POST' },
    )
    return conversationFromDto(dto)
  } catch {
    return null
  }
}

export async function sendMessage(
  conversationId: string,
  body: string,
  tip?: number,
): Promise<Message> {
  if (!hasApi()) {
    return {
      id: `msg-${Date.now()}`,
      conversationId,
      senderId: 'me',
      body: tip ? `打賞 NT$${tip} 🎁` : body,
      sentAt: new Date().toISOString(),
      tip,
    }
  }
  const dto = await apiFetch<MessageDTO>(
    `/api/v1/conversations/${conversationId}/messages`,
    { method: 'POST', body: { body, tip } },
  )
  return messageFromDto(dto)
}

// ─── Notifications ────────────────────────────────────────────────────────────

export async function getNotifications(): Promise<AppNotification[]> {
  if (!hasApi()) return []
  const dtos = await apiFetch<NotificationDTO[]>('/api/v1/notifications/')
  return dtos.map(notificationFromDto)
}

export async function markAllNotificationsRead(): Promise<void> {
  if (!hasApi()) return
  await apiFetch<void>('/api/v1/notifications/read-all', { method: 'POST' })
}

// ─── User Profile ─────────────────────────────────────────────────────────────

export async function getUserProfile(): Promise<UserProfile> {
  if (!hasApi()) return MOCK_USER
  const dto = await apiFetch<UserProfileDTO>('/api/v1/profile/me')
  return userProfileFromDto(dto)
}

export async function updateUserProfile(patch: Partial<UserProfile>): Promise<UserProfile> {
  if (!hasApi()) return { ...MOCK_USER, ...patch }
  const dto = await apiFetch<UserProfileDTO>('/api/v1/profile/me', {
    method: 'PATCH',
    body: {
      nickname: patch.nickname,
      nationality: patch.nationality,
      avatar_url: patch.avatarUrl,
      banner_url: patch.bannerUrl,
      bio: patch.bio,
    },
  })
  return userProfileFromDto(dto)
}

// ─── Creator Portal ────────────────────────────────────────────────────────────

export async function getCreatorStudioSummary(): Promise<CreatorStudioSummary> {
  if (!hasApi()) {
    return {
      monthlyRevenue: 48200,
      monthlyRevenueDeltaPct: 12.4,
      activeSubscribers: 1284,
      activeSubscribersDeltaPct: 8.1,
      messageEngagementRate: 67,
      messageEngagementRateDeltaPct: 3.2,
      weeklyTipTotal: 6730,
      weeklyTipTotalDeltaPct: 5.8,
      recentPosts: [
        { postId: 'mock-1', title: '城市速寫 #12', publishedAt: new Date().toISOString(), engagementLabel: '1.2k' },
        { postId: 'mock-2', title: '深夜語音日記', publishedAt: new Date().toISOString(), engagementLabel: '860' },
        { postId: 'mock-3', title: '週末 Q&A 回顧', publishedAt: new Date().toISOString(), engagementLabel: '640' },
      ],
      reminders: ['提領申請審核中（預計 1-2 個工作天）'],
      withdrawableBalance: 28560,
      processingWithdrawal: 3400,
      minimumWithdrawal: 500,
    }
  }
  const dto = await apiFetch<CreatorStudioSummaryDTO>('/api/v1/creator/studio/summary')
  return creatorStudioSummaryFromDto(dto)
}

export async function getCreatorPortalSettings(): Promise<CreatorPortalSettings> {
  if (!hasApi()) {
    return {
      monthlyPrice: 199,
      singleUnlockPrice: 49,
      allowNonSubscriberComment: true,
      watermarkEnabled: true,
      payoutAccount: {
        id: 'mock-payout',
        bankCode: '807',
        bankAccountMasked: '****0123',
        accountName: null,
        isActive: true,
        createdAt: new Date().toISOString(),
      },
      updatedAt: new Date().toISOString(),
    }
  }
  const dto = await apiFetch<CreatorPortalSettingsDTO>('/api/v1/creator/settings')
  return creatorSettingsFromDto(dto)
}

export async function updateCreatorPortalSettings(patch: {
  monthlyPrice?: number
  singleUnlockPrice?: number
  allowNonSubscriberComment?: boolean
  watermarkEnabled?: boolean
  payoutBankCode?: string
  payoutBankAccount?: string
  payoutAccountName?: string
}): Promise<CreatorPortalSettings> {
  if (!hasApi()) {
    const current = await getCreatorPortalSettings()
    return {
      ...current,
      monthlyPrice: patch.monthlyPrice ?? current.monthlyPrice,
      singleUnlockPrice: patch.singleUnlockPrice ?? current.singleUnlockPrice,
      allowNonSubscriberComment: patch.allowNonSubscriberComment ?? current.allowNonSubscriberComment,
      watermarkEnabled: patch.watermarkEnabled ?? current.watermarkEnabled,
      updatedAt: new Date().toISOString(),
    }
  }
  const dto = await apiFetch<CreatorPortalSettingsDTO>('/api/v1/creator/settings', {
    method: 'PATCH',
    body: {
      monthly_price: patch.monthlyPrice,
      single_unlock_price: patch.singleUnlockPrice,
      allow_non_subscriber_comment: patch.allowNonSubscriberComment,
      watermark_enabled: patch.watermarkEnabled,
      payout_bank_code: patch.payoutBankCode,
      payout_bank_account: patch.payoutBankAccount,
      payout_account_name: patch.payoutAccountName,
    },
  })
  return creatorSettingsFromDto(dto)
}

export async function getCreatorWithdrawalSummary(): Promise<CreatorWithdrawalSummary> {
  if (!hasApi()) {
    return {
      withdrawableBalance: 28560,
      processingWithdrawal: 3400,
      minimumWithdrawal: 500,
      payoutAccounts: [
        {
          id: 'mock-payout',
          bankCode: '807',
          bankAccountMasked: '****0123',
          accountName: null,
          isActive: true,
          createdAt: new Date().toISOString(),
        },
      ],
    }
  }
  const dto = await apiFetch<CreatorWithdrawalSummaryDTO>('/api/v1/creator/withdrawals/summary')
  return creatorWithdrawalSummaryFromDto(dto)
}

export async function createCreatorWithdrawal(payload: {
  amount: number
  payoutAccountId?: string
  note?: string
}): Promise<CreatorWithdrawal> {
  if (!hasApi()) {
    return {
      id: `wd-mock-${Date.now()}`,
      requestNo: `WD-${new Date().toISOString().slice(0, 7).replace('-', '')}-MOCK01`,
      amount: payload.amount,
      fee: 15,
      netAmount: Math.max(payload.amount - 15, 0),
      status: 'pending',
      note: payload.note ?? null,
      bankCode: '807',
      bankAccountMasked: '****0123',
      createdAt: new Date().toISOString(),
      reviewedAt: null,
      paidAt: null,
    }
  }
  const dto = await apiFetch<CreatorWithdrawalDTO>('/api/v1/creator/withdrawals', {
    method: 'POST',
    body: {
      amount: payload.amount,
      payout_account_id: payload.payoutAccountId,
      note: payload.note,
    },
  })
  return creatorWithdrawalFromDto(dto)
}

export async function listCreatorWithdrawals(): Promise<CreatorWithdrawal[]> {
  if (!hasApi()) return []
  const dtos = await apiFetch<CreatorWithdrawalDTO[]>('/api/v1/creator/withdrawals')
  return dtos.map(creatorWithdrawalFromDto)
}

// ─── Posts (create) ───────────────────────────────────────────────────────────

export async function createPost(data: {
  title?: string
  body: string
  audience: ViewerAudience
  copyright: CopyrightSetting
  scheduledAt: string | null
}): Promise<void> {
  if (!hasApi()) {
    console.log('[mock] createPost', data)
    return
  }
  await apiFetch<unknown>('/api/v1/posts/', {
    method: 'POST',
    body: {
      title: data.title,
      body: data.body,
      audience: data.audience,
      copyright: data.copyright,
      scheduled_at: data.scheduledAt,
    },
  })
}



// ─── Interactions: like / save ────────────────────────────────────────────────

export interface InteractionState {
  postId: string
  isLiked: boolean
  isSaved: boolean
  likeCount: number
  saveCount: number
}

function interactionFromDto(d: InteractionStateDTO): InteractionState {
  return {
    postId: d.post_id,
    isLiked: d.is_liked,
    isSaved: d.is_saved,
    likeCount: d.like_count,
    saveCount: d.save_count,
  }
}

export async function likePost(postId: string): Promise<InteractionState> {
  if (!hasApi()) {
    return { postId, isLiked: true, isSaved: false, likeCount: 1, saveCount: 0 }
  }
  const dto = await apiFetch<InteractionStateDTO>(`/api/v1/posts/${postId}/like`, { method: 'POST' })
  return interactionFromDto(dto)
}

export async function unlikePost(postId: string): Promise<InteractionState> {
  if (!hasApi()) {
    return { postId, isLiked: false, isSaved: false, likeCount: 0, saveCount: 0 }
  }
  const dto = await apiFetch<InteractionStateDTO>(`/api/v1/posts/${postId}/like`, { method: 'DELETE' })
  return interactionFromDto(dto)
}

export async function savePost(postId: string): Promise<InteractionState> {
  if (!hasApi()) {
    return { postId, isLiked: false, isSaved: true, likeCount: 0, saveCount: 1 }
  }
  const dto = await apiFetch<InteractionStateDTO>(`/api/v1/posts/${postId}/save`, { method: 'POST' })
  return interactionFromDto(dto)
}

export async function unsavePost(postId: string): Promise<InteractionState> {
  if (!hasApi()) {
    return { postId, isLiked: false, isSaved: false, likeCount: 0, saveCount: 0 }
  }
  const dto = await apiFetch<InteractionStateDTO>(`/api/v1/posts/${postId}/save`, { method: 'DELETE' })
  return interactionFromDto(dto)
}

// ─── Subscriptions ────────────────────────────────────────────────────────────

export async function subscribeToCreator(
  creatorId: string,
  planId?: string,
): Promise<Subscription> {
  if (!hasApi()) {
    return {
      id: `sub-mock-${Date.now()}`,
      creatorId,
      creatorHandle: creatorId,
      creatorName: creatorId,
      avatarColor: null,
      planId: planId ?? null,
      planName: planId ?? null,
      planPrice: null,
      status: 'active',
      expiresAt: null,
      createdAt: new Date().toISOString(),
    }
  }
  const dto = await apiFetch<SubscriptionDTO>('/api/v1/subscriptions/', {
    method: 'POST',
    body: { creator_id: creatorId, plan_id: planId },
  })
  return subscriptionFromDto(dto)
}

export async function unsubscribeFromCreator(creatorId: string): Promise<void> {
  if (!hasApi()) return
  await apiFetch<void>(`/api/v1/subscriptions/${creatorId}`, { method: 'DELETE' })
}

export async function listSubscriptions(): Promise<Subscription[]> {
  if (!hasApi()) return []
  const dtos = await apiFetch<SubscriptionDTO[]>('/api/v1/subscriptions/')
  return dtos.map(subscriptionFromDto)
}

// ─── Payments (ECPay) ─────────────────────────────────────────────────────────

interface PaymentSessionDTO {
  payment_id: string
  merchant_trade_no: string
  action_url: string
  params: Record<string, string>
}

interface PaymentStatusDTO {
  id: string
  status: PaymentStatus['status']
  amount: number
  currency: string
  merchant_trade_no: string
  provider: string
  provider_payment_type: string | null
  provider_trade_no: string | null
  verified_at: string | null
  created_at: string
}

export async function createPayment(
  creatorId: string,
  planId: string,
  paymentType: 'ALL' | 'Credit' | 'ATM' | 'CVS' | 'WebATM' = 'ALL',
): Promise<PaymentSession> {
  if (!hasApi()) {
    throw new Error('Payment gateway requires backend. NEXT_PUBLIC_API_URL not set.')
  }
  const dto = await apiFetch<PaymentSessionDTO>('/api/v1/payments/', {
    method: 'POST',
    body: { creator_id: creatorId, plan_id: planId, payment_type: paymentType },
  })
  return {
    paymentId: dto.payment_id,
    merchantTradeNo: dto.merchant_trade_no,
    actionUrl: dto.action_url,
    params: dto.params,
  }
}

export async function getPaymentStatus(paymentId: string): Promise<PaymentStatus> {
  const dto = await apiFetch<PaymentStatusDTO>(`/api/v1/payments/${paymentId}`)
  return {
    id: dto.id,
    status: dto.status,
    amount: dto.amount,
    currency: dto.currency,
    merchantTradeNo: dto.merchant_trade_no,
    provider: dto.provider,
    providerPaymentType: dto.provider_payment_type,
    providerTradeNo: dto.provider_trade_no,
    verifiedAt: dto.verified_at,
    createdAt: dto.created_at,
  }
}

// ─── Auth / phone OTP / creator application ──────────────────────────────────

interface AuthMeDTO {
  id: string
  handle: string
  nickname: string
  email: string | null
  phone: string | null
  phone_verified: boolean
  is_creator: boolean
  creator_id: string | null
  avatar_url: string | null
}

interface CreatorApplicationDTO {
  id: string
  status: 'pending' | 'approved' | 'rejected' | 'cancelled'
  handle: string
  display_name: string
  bio: string | null
  country_code: string | null
  category: string | null
  website: string | null
  instagram: string | null
  social_handle: string | null
  review_note: string | null
  created_at: string
  reviewed_at: string | null
}

export interface AuthMe {
  id: string
  handle: string
  nickname: string
  email: string | null
  phone: string | null
  phoneVerified: boolean
  isCreator: boolean
  creatorId: string | null
  avatarUrl: string | null
}

export interface CreatorApplication {
  id: string
  status: 'pending' | 'approved' | 'rejected' | 'cancelled'
  handle: string
  displayName: string
  bio: string | null
  countryCode: string | null
  category: string | null
  website: string | null
  instagram: string | null
  socialHandle: string | null
  reviewNote: string | null
  createdAt: string
  reviewedAt: string | null
}

export interface AuthLoginResult {
  accessToken: string
  tokenType: string
  user: AuthMe
}

function authMeFromDto(d: AuthMeDTO): AuthMe {
  return {
    id: d.id,
    handle: d.handle,
    nickname: d.nickname,
    email: d.email,
    phone: d.phone,
    phoneVerified: d.phone_verified,
    isCreator: d.is_creator,
    creatorId: d.creator_id,
    avatarUrl: d.avatar_url,
  }
}

function creatorApplicationFromDto(d: CreatorApplicationDTO): CreatorApplication {
  return {
    id: d.id,
    status: d.status,
    handle: d.handle,
    displayName: d.display_name,
    bio: d.bio,
    countryCode: d.country_code,
    category: d.category,
    website: d.website,
    instagram: d.instagram,
    socialHandle: d.social_handle,
    reviewNote: d.review_note,
    createdAt: d.created_at,
    reviewedAt: d.reviewed_at,
  }
}

export async function getAuthMe(): Promise<AuthMe | null> {
  if (!hasApi()) return null
  try {
    const dto = await apiFetch<AuthMeDTO>('/api/v1/auth/me')
    return authMeFromDto(dto)
  } catch {
    return null
  }
}

export async function getMyCreatorApplication(): Promise<CreatorApplication | null> {
  if (!hasApi()) return null
  try {
    const dto = await apiFetch<CreatorApplicationDTO | null>('/api/v1/auth/creator/application/me')
    return dto ? creatorApplicationFromDto(dto) : null
  } catch {
    return null
  }
}

export async function sendPhoneOtp(
  phone: string,
  purpose: 'creator_verify' | 'login' | 'update_phone' = 'creator_verify',
): Promise<{ challengeId: string; expiresInSeconds: number }> {
  const dto = await apiFetch<{ challenge_id: string; expires_in_seconds: number }>(
    '/api/v1/auth/phone/send-otp',
    { method: 'POST', body: { phone, purpose } },
  )
  return { challengeId: dto.challenge_id, expiresInSeconds: dto.expires_in_seconds }
}

export async function verifyPhoneOtp(challengeId: string, code: string): Promise<AuthMe> {
  const dto = await apiFetch<AuthMeDTO>('/api/v1/auth/phone/verify-otp', {
    method: 'POST',
    body: { challenge_id: challengeId, code },
  })
  return authMeFromDto(dto)
}

export async function sendPublicPhoneOtp(
  phone: string,
): Promise<{ challengeId: string; expiresInSeconds: number }> {
  const dto = await apiFetch<{ challenge_id: string; expires_in_seconds: number }>(
    '/api/v1/auth/phone/public/send-otp',
    { method: 'POST', body: { phone } },
  )
  return { challengeId: dto.challenge_id, expiresInSeconds: dto.expires_in_seconds }
}

export async function verifyPublicPhoneOtp(
  challengeId: string,
  code: string,
  nickname?: string,
): Promise<AuthLoginResult> {
  const dto = await apiFetch<{ access_token: string; token_type: string; user: AuthMeDTO }>(
    '/api/v1/auth/phone/public/verify-otp',
    {
      method: 'POST',
      body: {
        challenge_id: challengeId,
        code,
        nickname,
      },
    },
  )
  setLocalAccessToken(dto.access_token)
  return {
    accessToken: dto.access_token,
    tokenType: dto.token_type,
    user: authMeFromDto(dto.user),
  }
}

export async function applyAsCreator(data: {
  handle: string
  displayName: string
  bio?: string
  countryCode?: string
  category?: string
  website?: string
  instagram?: string
  socialHandle?: string
}): Promise<AuthMe> {
  const dto = await apiFetch<AuthMeDTO>('/api/v1/auth/creator/apply', {
    method: 'POST',
    body: {
      handle: data.handle,
      display_name: data.displayName,
      bio: data.bio,
      country_code: data.countryCode,
      category: data.category,
      website: data.website,
      instagram: data.instagram,
      social_handle: data.socialHandle,
    },
  })
  return authMeFromDto(dto)
}

/** Submit a hidden form to ECPay — navigates away from the current page. */
export function redirectToEcpay(session: PaymentSession): void {
  const form = document.createElement('form')
  form.method = 'POST'
  form.action = session.actionUrl
  form.style.display = 'none'
  for (const [key, value] of Object.entries(session.params)) {
    const input = document.createElement('input')
    input.type = 'hidden'
    input.name = key
    input.value = String(value)
    form.appendChild(input)
  }
  document.body.appendChild(form)
  form.submit()
}

// Re-export for components that imported countryFlag via api (unused but safe)
export { countryFlag }
