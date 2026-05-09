from __future__ import annotations

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Creator schemas
# ---------------------------------------------------------------------------

class CreatorCreate(BaseModel):
    handle: str
    display_name: str
    bio: Optional[str] = None
    country_code: Optional[str] = None


class CreatorUpdate(BaseModel):
    display_name: Optional[str] = None
    bio: Optional[str] = None
    is_active: Optional[bool] = None
    country_code: Optional[str] = None


class CreatorResponse(BaseModel):
    """Admin view of a creator row."""
    id: UUID
    handle: str
    display_name: str
    bio: Optional[str]
    is_active: bool
    tier: str
    country_code: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class SubscriptionPlan(BaseModel):
    id: UUID
    slug: str
    name: str
    price: int
    currency: str
    perks: list[str]

    model_config = {"from_attributes": True}


class CreatorProfile(BaseModel):
    """Public creator profile consumed by the frontend CreatorPage."""
    id: UUID
    handle: str
    display_name: str
    country_code: Optional[str]
    bio: Optional[str]
    avatar_color: Optional[str]
    banner_color: Optional[str]
    avatar_url: Optional[str]
    banner_url: Optional[str]
    subscriber_count: int
    post_count: int
    like_count: int
    plans: list[SubscriptionPlan]
    is_subscribed: bool = False
    my_plan_slug: Optional[str] = None
    can_message: bool = True


class CreatorSummary(BaseModel):
    """Lightweight creator record for list endpoints."""
    id: UUID
    handle: str
    display_name: str
    country_code: Optional[str]
    avatar_color: Optional[str]
    avatar_url: Optional[str]


# ---------------------------------------------------------------------------
# Creator posts (native + creator-linked embeds)
# ---------------------------------------------------------------------------

class CreatorPost(BaseModel):
    id: UUID
    creator_id: UUID
    title: Optional[str]
    body: str
    audience: str  # 'public' | 'follow' | 'subscribers' | 'premium' | 'private'
    copyright: str
    like_count: int
    save_count: int
    tip_count: int
    is_liked: bool = False
    is_saved: bool = False
    view_count_label: Optional[str]
    published_at: datetime

    model_config = {"from_attributes": True}


class CreatePostRequest(BaseModel):
    title: Optional[str] = None
    body: str
    audience: str = "public"
    copyright: str = "original"
    scheduled_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# Feed (unified scrolling feed — native posts + creator-linked embeds)
# ---------------------------------------------------------------------------

class FeedItem(BaseModel):
    id: UUID
    title: Optional[str]
    body: str
    audience: str
    is_premium: bool
    creator_id: UUID
    creator_handle: str
    creator_display_name: str
    creator_country_code: Optional[str]
    creator_avatar_color: Optional[str]
    like_count: int
    save_count: int
    tip_count: int
    is_liked: bool = False
    is_saved: bool = False
    view_count_label: Optional[str]
    published_at: datetime


class InteractionState(BaseModel):
    """Response for like/save toggle — reports the resulting state."""
    post_id: UUID
    is_liked: bool
    is_saved: bool
    like_count: int
    save_count: int


# ---------------------------------------------------------------------------
# Subscriptions
# ---------------------------------------------------------------------------

class SubscribeRequest(BaseModel):
    creator_id: str  # creator handle or UUID — resolved server-side
    plan_id: Optional[str] = None  # plan slug or UUID; omit for free follow


class SubscriptionResponse(BaseModel):
    id: UUID
    creator_id: UUID
    creator_handle: str
    creator_display_name: str
    creator_avatar_color: Optional[str]
    plan_id: Optional[UUID]
    plan_name: Optional[str]
    plan_price: Optional[int]
    status: str
    expires_at: Optional[datetime]
    created_at: datetime


# ---------------------------------------------------------------------------
# Payments (ECPay)
# ---------------------------------------------------------------------------

class CreatePaymentRequest(BaseModel):
    creator_id: str
    plan_id: str          # plan slug or UUID
    payment_type: str = "ALL"  # 'ALL' | 'Credit' | 'ATM' | 'CVS' | 'WebATM'


class CreatePaymentResponse(BaseModel):
    payment_id: UUID
    merchant_trade_no: str
    action_url: str
    params: dict[str, str]


class PaymentStatusResponse(BaseModel):
    id: UUID
    status: str           # 'pending' | 'paid' | 'failed' | 'cancelled' | 'expired'
    amount: int
    currency: str
    merchant_trade_no: str
    provider: str
    provider_payment_type: Optional[str]
    provider_trade_no: Optional[str]
    verified_at: Optional[datetime]
    created_at: datetime


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------

class AuthMeResponse(BaseModel):
    id: UUID
    handle: str
    nickname: str
    email: Optional[str]
    phone: Optional[str]
    phone_verified: bool
    is_creator: bool
    creator_id: Optional[UUID]
    avatar_url: Optional[str]


class SendOtpRequest(BaseModel):
    phone: str  # E.164 format (e.g. +886912345678)
    purpose: str = "creator_verify"  # 'creator_verify' | 'login' | 'update_phone'


class SendOtpResponse(BaseModel):
    challenge_id: UUID
    expires_in_seconds: int


class VerifyOtpRequest(BaseModel):
    challenge_id: UUID
    code: str


class PublicSendOtpRequest(BaseModel):
    phone: str


class PublicVerifyOtpRequest(BaseModel):
    challenge_id: UUID
    code: str
    nickname: Optional[str] = None


class AuthLoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: AuthMeResponse


class ApplyCreatorRequest(BaseModel):
    handle: str              # the creator handle (@username)
    display_name: str
    bio: Optional[str] = None
    country_code: Optional[str] = None
    category: Optional[str] = None
    website: Optional[str] = None
    instagram: Optional[str] = None
    social_handle: Optional[str] = None


class CreatorApplicationResponse(BaseModel):
    id: UUID
    status: str
    handle: str
    display_name: str
    bio: Optional[str]
    country_code: Optional[str]
    category: Optional[str]
    website: Optional[str]
    instagram: Optional[str]
    social_handle: Optional[str]
    review_note: Optional[str]
    created_at: datetime
    reviewed_at: Optional[datetime]


class ReviewCreatorApplicationRequest(BaseModel):
    review_note: Optional[str] = None


# ---------------------------------------------------------------------------
# User profile
# ---------------------------------------------------------------------------

class UserProfileResponse(BaseModel):
    id: UUID
    handle: str
    nickname: str
    nationality: Optional[str]
    avatar_url: Optional[str]
    banner_url: Optional[str]
    bio: str
    is_creator: bool
    creator_id: Optional[UUID]

    model_config = {"from_attributes": True}


class UserProfileUpdate(BaseModel):
    nickname: Optional[str] = None
    nationality: Optional[str] = None
    avatar_url: Optional[str] = None
    banner_url: Optional[str] = None
    bio: Optional[str] = None


# ---------------------------------------------------------------------------
# Creator portal (studio/settings/withdraw)
# ---------------------------------------------------------------------------

class CreatorPayoutAccount(BaseModel):
    id: UUID
    bank_code: str
    bank_account_masked: str
    account_name: Optional[str]
    is_active: bool
    created_at: datetime


class CreatorSettingsResponse(BaseModel):
    monthly_price: int
    single_unlock_price: int
    allow_non_subscriber_comment: bool
    watermark_enabled: bool
    payout_account: Optional[CreatorPayoutAccount]
    updated_at: datetime


class CreatorSettingsUpdateRequest(BaseModel):
    monthly_price: Optional[int] = Field(default=None, ge=0, le=1_000_000)
    single_unlock_price: Optional[int] = Field(default=None, ge=0, le=1_000_000)
    allow_non_subscriber_comment: Optional[bool] = None
    watermark_enabled: Optional[bool] = None
    payout_bank_code: Optional[str] = None
    payout_bank_account: Optional[str] = None
    payout_account_name: Optional[str] = None


class CreatorStudioPostPerformance(BaseModel):
    post_id: UUID
    title: str
    published_at: datetime
    engagement_label: str


class CreatorStudioSummaryResponse(BaseModel):
    monthly_revenue: int
    monthly_revenue_delta_pct: float
    active_subscribers: int
    active_subscribers_delta_pct: float
    message_engagement_rate: float
    message_engagement_rate_delta_pct: float
    weekly_tip_total: int
    weekly_tip_total_delta_pct: float
    recent_posts: list[CreatorStudioPostPerformance]
    reminders: list[str]
    withdrawable_balance: int
    processing_withdrawal: int
    minimum_withdrawal: int


class CreatorWithdrawalSummaryResponse(BaseModel):
    withdrawable_balance: int
    processing_withdrawal: int
    minimum_withdrawal: int
    payout_accounts: list[CreatorPayoutAccount]


class CreateCreatorWithdrawalRequest(BaseModel):
    amount: int = Field(ge=1, le=10_000_000)
    payout_account_id: Optional[UUID] = None
    note: Optional[str] = None


class CreatorWithdrawalResponse(BaseModel):
    id: UUID
    request_no: str
    amount: int
    fee: int
    net_amount: int
    status: str
    note: Optional[str]
    bank_code: str
    bank_account_masked: str
    created_at: datetime
    reviewed_at: Optional[datetime]
    paid_at: Optional[datetime]


# ---------------------------------------------------------------------------
# Conversations + messages
# ---------------------------------------------------------------------------

class MessageResponse(BaseModel):
    id: UUID
    conversation_id: UUID
    sender_type: str
    sender_id: str  # 'me' or creator handle, mirrors frontend shape
    body: str
    tip: Optional[int] = None
    is_read: bool = False
    sent_at: datetime


class ConversationSummary(BaseModel):
    id: UUID
    participant_id: str  # creator handle — matches frontend `participantId`
    participant_name: str
    participant_handle: str
    avatar_color: Optional[str]
    last_message: str
    last_at: datetime
    unread: int
    is_priority: bool


class ConversationDetail(ConversationSummary):
    messages: list[MessageResponse]


class SendMessageRequest(BaseModel):
    body: str = ""
    tip: Optional[int] = Field(default=None, ge=1, le=100_000)


# ---------------------------------------------------------------------------
# Notifications
# ---------------------------------------------------------------------------

class NotificationResponse(BaseModel):
    id: UUID
    type: str
    actor_name: str
    body: str
    read: bool
    created_at: datetime
    link_to: Optional[str]
