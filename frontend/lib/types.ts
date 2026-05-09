// TypeScript interfaces mirroring backend API response shapes (see design.md §5)
// When NEXT_PUBLIC_API_URL is set, these types should match the OpenAPI spec.

// ─── Feed ─────────────────────────────────────────────────────────────────────
export type FeedFilter = 'all' | 'liked' | 'saved' | 'subscribed'

// ─── Post Visibility (matches 4-option radio in /post/new) ────────────────────
export type ViewerAudience = 'public' | 'follow' | 'subscribers' | 'premium' | 'private'

// ─── Copyright ────────────────────────────────────────────────────────────────
export type CopyrightSetting = 'original' | 'cc-by' | 'cc-by-nc' | 'all-rights-reserved'

// ─── Creator ──────────────────────────────────────────────────────────────────
export interface SubscriptionPlan {
  id: string
  name: string
  /** Monthly price in TWD; 0 = free */
  price: number
  currency: 'TWD'
  perks: string[]
}

export interface CreatorProfile {
  /** URL slug: /creator/[id] */
  id: string
  name: string
  handle: string
  /** ISO 2-letter country code */
  country: string
  bio: string
  /** Tailwind bg-* class, used when avatarUrl is null */
  avatarColor: string
  /** Tailwind gradient classes for banner background */
  bannerColor: string
  avatarUrl: string | null
  bannerUrl: string | null
  subscriberCount: number
  postCount: number
  likeCount: number
  plans: SubscriptionPlan[]
  /** Whether the current viewer is subscribed to this creator */
  isSubscribed?: boolean
  /** The plan slug the viewer is subscribed to, if any */
  myPlanSlug?: string | null
  /** Whether current viewer is allowed to send private messages to this creator */
  canMessage?: boolean
}

export interface Subscription {
  id: string
  creatorId: string
  creatorHandle: string
  creatorName: string
  avatarColor: string | null
  planId: string | null
  planName: string | null
  planPrice: number | null
  status: 'pending' | 'active' | 'expired' | 'cancelled'
  expiresAt: string | null
  createdAt: string
}

export interface PaymentSession {
  paymentId: string
  merchantTradeNo: string
  actionUrl: string
  params: Record<string, string>
}

export interface PaymentStatus {
  id: string
  status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'expired'
  amount: number
  currency: string
  merchantTradeNo: string
  provider: string
  providerPaymentType: string | null
  providerTradeNo: string | null
  verifiedAt: string | null
  createdAt: string
}

// ─── Creator Posts ────────────────────────────────────────────────────────────
// Distinct from Content (curated social embeds in data/mockContent.ts)
export interface CreatorPost {
  id: string
  creatorId: string
  title?: string
  body: string
  audience: ViewerAudience
  likes: number
  saves: number
  tips: number
  isLiked?: boolean
  isSaved?: boolean
  viewCount: string
  publishedAt: string
}

// ─── Messaging ────────────────────────────────────────────────────────────────
export interface Message {
  id: string
  conversationId: string
  senderId: string
  body: string
  sentAt: string
  /** NT$ tip amount, present when this is a tip message */
  tip?: number
  /** For messages I sent: true once the other side has read it. */
  isRead?: boolean
}

export interface Conversation {
  id: string
  participantId: string
  participantName: string
  participantHandle: string
  avatarColor: string
  lastMessage: string
  lastAt: string
  unread: number
  isPriority: boolean
  messages: Message[]
}

// ─── User Profile ─────────────────────────────────────────────────────────────
export interface UserProfile {
  id: string
  nickname: string
  handle: string
  /** ISO 2-letter, '' if not set */
  nationality: string
  avatarUrl: string | null
  bannerUrl: string | null
  bio: string
  isCreator: boolean
}

// ─── Notifications ────────────────────────────────────────────────────────────
export type NotificationType = 'like' | 'comment' | 'subscribe' | 'tip' | 'payment' | 'new_post'

export interface AppNotification {
  id: string
  type: NotificationType
  actorName: string
  body: string
  read: boolean
  createdAt: string
  linkTo?: string
}

// ─── Creator Portal (studio/settings/withdraw) ───────────────────────────────
export interface CreatorPayoutAccount {
  id: string
  bankCode: string
  bankAccountMasked: string
  accountName: string | null
  isActive: boolean
  createdAt: string
}

export interface CreatorPortalSettings {
  monthlyPrice: number
  singleUnlockPrice: number
  allowNonSubscriberComment: boolean
  watermarkEnabled: boolean
  payoutAccount: CreatorPayoutAccount | null
  updatedAt: string
}

export interface CreatorStudioPostPerformance {
  postId: string
  title: string
  publishedAt: string
  engagementLabel: string
}

export interface CreatorStudioSummary {
  monthlyRevenue: number
  monthlyRevenueDeltaPct: number
  activeSubscribers: number
  activeSubscribersDeltaPct: number
  messageEngagementRate: number
  messageEngagementRateDeltaPct: number
  weeklyTipTotal: number
  weeklyTipTotalDeltaPct: number
  recentPosts: CreatorStudioPostPerformance[]
  reminders: string[]
  withdrawableBalance: number
  processingWithdrawal: number
  minimumWithdrawal: number
}

export interface CreatorWithdrawalSummary {
  withdrawableBalance: number
  processingWithdrawal: number
  minimumWithdrawal: number
  payoutAccounts: CreatorPayoutAccount[]
}

export interface CreatorWithdrawal {
  id: string
  requestNo: string
  amount: number
  fee: number
  netAmount: number
  status: 'pending' | 'processing' | 'approved' | 'paid' | 'rejected' | 'cancelled'
  note: string | null
  bankCode: string
  bankAccountMasked: string
  createdAt: string
  reviewedAt: string | null
  paidAt: string | null
}

