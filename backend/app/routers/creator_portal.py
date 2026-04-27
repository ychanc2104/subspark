from __future__ import annotations

from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.dependencies import get_current_user, get_db
from app.models.schemas import (
    CreateCreatorWithdrawalRequest,
    CreatorPayoutAccount,
    CreatorSettingsResponse,
    CreatorSettingsUpdateRequest,
    CreatorStudioPostPerformance,
    CreatorStudioSummaryResponse,
    CreatorWithdrawalResponse,
    CreatorWithdrawalSummaryResponse,
)

router = APIRouter(prefix="/api/v1/creator", tags=["creator-portal"])
_MIN_WITHDRAW_AMOUNT = 500
_WITHDRAW_FEE = 15


def _require_creator_id(user: asyncpg.Record) -> UUID:
    if not user["is_creator"] or user["creator_id"] is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Current user is not linked to a creator profile.",
        )
    return user["creator_id"]


def _mask_account(account: str) -> str:
    digits = "".join(ch for ch in account if ch.isdigit())
    last4 = (digits[-4:] if digits else account[-4:]).rjust(4, "*")
    return f"****{last4}"


def _pct_delta(current: float, previous: float) -> float:
    if previous <= 0:
        return 0.0 if current <= 0 else 100.0
    return round(((current - previous) / previous) * 100, 1)


def _format_short(n: int) -> str:
    if n >= 1_000:
        v = n / 1_000
        return f"{v:.1f}".rstrip("0").rstrip(".") + "k"
    return str(n)


async def _ensure_creator_settings(conn: asyncpg.Connection, creator_id: UUID) -> asyncpg.Record:
    row = await conn.fetchrow(
        """
        INSERT INTO creator_settings (
            creator_id, monthly_price, single_unlock_price,
            allow_non_subscriber_comment, watermark_enabled
        )
        VALUES ($1, 199, 49, true, true)
        ON CONFLICT (creator_id) DO UPDATE
          SET creator_id = EXCLUDED.creator_id
        RETURNING creator_id, monthly_price, single_unlock_price,
                  allow_non_subscriber_comment, watermark_enabled, updated_at
        """,
        creator_id,
    )
    return row


async def _get_active_payout_account(
    conn: asyncpg.Connection, creator_id: UUID
) -> asyncpg.Record | None:
    return await conn.fetchrow(
        """
        SELECT id, bank_code, bank_account_no, account_name, is_active, created_at
        FROM creator_payout_accounts
        WHERE creator_id = $1 AND is_active = true
        ORDER BY created_at DESC
        LIMIT 1
        """,
        creator_id,
    )


def _map_payout_account(row: asyncpg.Record) -> CreatorPayoutAccount:
    return CreatorPayoutAccount(
        id=row["id"],
        bank_code=row["bank_code"],
        bank_account_masked=_mask_account(row["bank_account_no"]),
        account_name=row["account_name"],
        is_active=bool(row["is_active"]),
        created_at=row["created_at"],
    )


async def _compute_withdraw_totals(conn: asyncpg.Connection, creator_id: UUID) -> tuple[int, int]:
    totals = await conn.fetchrow(
        """
        SELECT
            COALESCE(SUM(CASE WHEN status = 'paid' THEN net_amount ELSE 0 END), 0) AS paid_total,
            COALESCE(SUM(CASE WHEN status IN ('pending','processing','approved') THEN net_amount ELSE 0 END), 0) AS processing_total
        FROM withdraw_requests
        WHERE creator_id = $1
        """,
        creator_id,
    )
    return int(totals["paid_total"] or 0), int(totals["processing_total"] or 0)


async def _compute_creator_earnings(conn: asyncpg.Connection, creator_id: UUID) -> int:
    paid_revenue = await conn.fetchval(
        """
        SELECT COALESCE(SUM(amount), 0)
        FROM payment_requests
        WHERE creator_id = $1 AND status = 'paid'
        """,
        creator_id,
    )
    tips = await conn.fetchval(
        """
        SELECT COALESCE(SUM(m.tip_amount), 0)
        FROM messages m
        JOIN conversations c ON c.id = m.conversation_id
        WHERE c.participant_creator_id = $1
          AND m.tip_amount IS NOT NULL
        """,
        creator_id,
    )
    return int((paid_revenue or 0) + (tips or 0))


async def _build_withdraw_summary(
    conn: asyncpg.Connection,
    creator_id: UUID,
) -> tuple[int, int, list[CreatorPayoutAccount]]:
    earnings_total = await _compute_creator_earnings(conn, creator_id)
    paid_total, processing_total = await _compute_withdraw_totals(conn, creator_id)

    withdrawable = max(0, earnings_total - paid_total - processing_total)

    payout_rows = await conn.fetch(
        """
        SELECT id, bank_code, bank_account_no, account_name, is_active, created_at
        FROM creator_payout_accounts
        WHERE creator_id = $1 AND is_active = true
        ORDER BY created_at DESC
        """,
        creator_id,
    )

    return (
        withdrawable,
        processing_total,
        [_map_payout_account(r) for r in payout_rows],
    )


@router.get("/settings", response_model=CreatorSettingsResponse)
async def get_creator_settings(
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> CreatorSettingsResponse:
    creator_id = _require_creator_id(user)
    settings_row = await _ensure_creator_settings(conn, creator_id)
    payout_row = await _get_active_payout_account(conn, creator_id)

    return CreatorSettingsResponse(
        monthly_price=settings_row["monthly_price"],
        single_unlock_price=settings_row["single_unlock_price"],
        allow_non_subscriber_comment=settings_row["allow_non_subscriber_comment"],
        watermark_enabled=settings_row["watermark_enabled"],
        payout_account=_map_payout_account(payout_row) if payout_row else None,
        updated_at=settings_row["updated_at"],
    )


@router.patch("/settings", response_model=CreatorSettingsResponse)
async def update_creator_settings(
    body: CreatorSettingsUpdateRequest,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> CreatorSettingsResponse:
    creator_id = _require_creator_id(user)
    current = await _ensure_creator_settings(conn, creator_id)

    monthly_price = (
        body.monthly_price if body.monthly_price is not None else current["monthly_price"]
    )
    single_unlock_price = (
        body.single_unlock_price
        if body.single_unlock_price is not None
        else current["single_unlock_price"]
    )
    allow_comment = (
        body.allow_non_subscriber_comment
        if body.allow_non_subscriber_comment is not None
        else current["allow_non_subscriber_comment"]
    )
    watermark_enabled = (
        body.watermark_enabled
        if body.watermark_enabled is not None
        else current["watermark_enabled"]
    )

    settings_row = await conn.fetchrow(
        """
        UPDATE creator_settings
        SET monthly_price = $2,
            single_unlock_price = $3,
            allow_non_subscriber_comment = $4,
            watermark_enabled = $5,
            updated_at = NOW()
        WHERE creator_id = $1
        RETURNING creator_id, monthly_price, single_unlock_price,
                  allow_non_subscriber_comment, watermark_enabled, updated_at
        """,
        creator_id,
        monthly_price,
        single_unlock_price,
        allow_comment,
        watermark_enabled,
    )

    if (body.payout_bank_code is None) ^ (body.payout_bank_account is None):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="payout_bank_code and payout_bank_account must be provided together.",
        )

    if body.payout_bank_code and body.payout_bank_account:
        existing = await _get_active_payout_account(conn, creator_id)
        if existing is None:
            await conn.execute(
                """
                INSERT INTO creator_payout_accounts (
                    creator_id, bank_code, bank_account_no, account_name, is_active
                )
                VALUES ($1, $2, $3, $4, true)
                """,
                creator_id,
                body.payout_bank_code.strip(),
                body.payout_bank_account.strip(),
                body.payout_account_name.strip() if body.payout_account_name else None,
            )
        else:
            await conn.execute(
                """
                UPDATE creator_payout_accounts
                SET bank_code = $2,
                    bank_account_no = $3,
                    account_name = $4,
                    updated_at = NOW()
                WHERE id = $1
                """,
                existing["id"],
                body.payout_bank_code.strip(),
                body.payout_bank_account.strip(),
                body.payout_account_name.strip() if body.payout_account_name else existing["account_name"],
            )

    payout_row = await _get_active_payout_account(conn, creator_id)
    return CreatorSettingsResponse(
        monthly_price=settings_row["monthly_price"],
        single_unlock_price=settings_row["single_unlock_price"],
        allow_non_subscriber_comment=settings_row["allow_non_subscriber_comment"],
        watermark_enabled=settings_row["watermark_enabled"],
        payout_account=_map_payout_account(payout_row) if payout_row else None,
        updated_at=settings_row["updated_at"],
    )


@router.get("/studio/summary", response_model=CreatorStudioSummaryResponse)
async def get_creator_studio_summary(
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> CreatorStudioSummaryResponse:
    creator_id = _require_creator_id(user)

    now = datetime.now(UTC)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    prev_month_end = month_start - timedelta(seconds=1)
    prev_month_start = prev_month_end.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    revenue_rows = await conn.fetchrow(
        """
        SELECT
            COALESCE(SUM(CASE WHEN created_at >= $2 THEN amount ELSE 0 END), 0) AS current_month,
            COALESCE(SUM(CASE WHEN created_at >= $3 AND created_at < $2 THEN amount ELSE 0 END), 0) AS prev_month
        FROM payment_requests
        WHERE creator_id = $1
          AND status = 'paid'
          AND created_at >= $3
        """,
        creator_id,
        month_start,
        prev_month_start,
    )

    current_month_revenue = int(revenue_rows["current_month"] or 0)
    prev_month_revenue = int(revenue_rows["prev_month"] or 0)

    active_subscribers = int(
        await conn.fetchval(
            "SELECT COUNT(*) FROM subscriptions WHERE creator_id = $1 AND status = 'active'",
            creator_id,
        )
        or 0
    )

    new_subscriber_rows = await conn.fetchrow(
        """
        SELECT
            COALESCE(SUM(CASE WHEN created_at >= $2 THEN 1 ELSE 0 END), 0) AS current_period,
            COALESCE(SUM(CASE WHEN created_at >= $3 AND created_at < $2 THEN 1 ELSE 0 END), 0) AS prev_period
        FROM subscriptions
        WHERE creator_id = $1
          AND status = 'active'
          AND created_at >= $3
        """,
        creator_id,
        month_start,
        prev_month_start,
    )

    seven_days_ago = now - timedelta(days=7)
    fourteen_days_ago = now - timedelta(days=14)

    tip_rows = await conn.fetchrow(
        """
        SELECT
            COALESCE(SUM(CASE WHEN m.sent_at >= $2 THEN m.tip_amount ELSE 0 END), 0) AS current_week,
            COALESCE(SUM(CASE WHEN m.sent_at >= $3 AND m.sent_at < $2 THEN m.tip_amount ELSE 0 END), 0) AS prev_week
        FROM messages m
        JOIN conversations c ON c.id = m.conversation_id
        WHERE c.participant_creator_id = $1
          AND m.tip_amount IS NOT NULL
          AND m.sent_at >= $3
        """,
        creator_id,
        seven_days_ago,
        fourteen_days_ago,
    )

    engagement_rows = await conn.fetchrow(
        """
        WITH base AS (
            SELECT c.id,
                   MAX(CASE WHEN m.sent_at >= $2 THEN 1 ELSE 0 END) AS active_current,
                   MAX(CASE WHEN m.sent_at >= $3 AND m.sent_at < $2 THEN 1 ELSE 0 END) AS active_prev
            FROM conversations c
            LEFT JOIN messages m ON m.conversation_id = c.id
            WHERE c.participant_creator_id = $1
            GROUP BY c.id
        )
        SELECT
            COALESCE(SUM(active_current), 0) AS active_current,
            COALESCE(SUM(active_prev), 0) AS active_prev,
            COUNT(*) AS total_conversations
        FROM base
        """,
        creator_id,
        seven_days_ago,
        fourteen_days_ago,
    )

    total_conversations = int(engagement_rows["total_conversations"] or 0)
    engagement_current = (
        round((int(engagement_rows["active_current"] or 0) / total_conversations) * 100, 1)
        if total_conversations
        else 0.0
    )
    engagement_prev = (
        round((int(engagement_rows["active_prev"] or 0) / total_conversations) * 100, 1)
        if total_conversations
        else 0.0
    )

    recent_post_rows = await conn.fetch(
        """
        SELECT id, title, body, published_at, like_count, save_count, tip_count
        FROM creator_posts
        WHERE creator_id = $1
        ORDER BY published_at DESC
        LIMIT 3
        """,
        creator_id,
    )

    recent_posts = [
        CreatorStudioPostPerformance(
            post_id=r["id"],
            title=(r["title"] or r["body"][0:24] or "未命名貼文"),
            published_at=r["published_at"],
            engagement_label=_format_short(int(r["like_count"] + r["save_count"] + r["tip_count"])),
        )
        for r in recent_post_rows
    ]

    withdrawable_balance, processing_withdrawal, payout_accounts = await _build_withdraw_summary(
        conn,
        creator_id,
    )

    reminders: list[str] = []
    if not payout_accounts:
        reminders.append("尚未設定提領帳戶，請先到創作者設定完成。")
    if processing_withdrawal > 0:
        reminders.append("目前有提領申請審核中，預計 1-2 個工作天完成。")
    if not recent_posts:
        reminders.append("你尚未發布任何貼文，建議先發布首篇內容。")
    elif recent_posts[0].published_at < now - timedelta(days=14):
        reminders.append("超過 14 天未發文，建議更新內容以維持訂閱活躍。")
    if not reminders:
        reminders.append("一切正常，持續創作就對了。")

    return CreatorStudioSummaryResponse(
        monthly_revenue=current_month_revenue,
        monthly_revenue_delta_pct=_pct_delta(current_month_revenue, prev_month_revenue),
        active_subscribers=active_subscribers,
        active_subscribers_delta_pct=_pct_delta(
            float(new_subscriber_rows["current_period"] or 0),
            float(new_subscriber_rows["prev_period"] or 0),
        ),
        message_engagement_rate=engagement_current,
        message_engagement_rate_delta_pct=_pct_delta(engagement_current, engagement_prev),
        weekly_tip_total=int(tip_rows["current_week"] or 0),
        weekly_tip_total_delta_pct=_pct_delta(
            float(tip_rows["current_week"] or 0),
            float(tip_rows["prev_week"] or 0),
        ),
        recent_posts=recent_posts,
        reminders=reminders,
        withdrawable_balance=withdrawable_balance,
        processing_withdrawal=processing_withdrawal,
        minimum_withdrawal=_MIN_WITHDRAW_AMOUNT,
    )


@router.get("/withdrawals/summary", response_model=CreatorWithdrawalSummaryResponse)
async def get_creator_withdraw_summary(
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> CreatorWithdrawalSummaryResponse:
    creator_id = _require_creator_id(user)
    withdrawable_balance, processing_withdrawal, payout_accounts = await _build_withdraw_summary(
        conn,
        creator_id,
    )
    return CreatorWithdrawalSummaryResponse(
        withdrawable_balance=withdrawable_balance,
        processing_withdrawal=processing_withdrawal,
        minimum_withdrawal=_MIN_WITHDRAW_AMOUNT,
        payout_accounts=payout_accounts,
    )


@router.post(
    "/withdrawals",
    response_model=CreatorWithdrawalResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_creator_withdrawal(
    body: CreateCreatorWithdrawalRequest,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> CreatorWithdrawalResponse:
    creator_id = _require_creator_id(user)

    withdrawable_balance, _, payout_accounts = await _build_withdraw_summary(conn, creator_id)
    if body.amount < _MIN_WITHDRAW_AMOUNT:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Minimum withdraw amount is NT${_MIN_WITHDRAW_AMOUNT}.",
        )
    if body.amount > withdrawable_balance:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Amount exceeds withdrawable balance.",
        )

    if not payout_accounts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active payout account configured.",
        )

    selected_account_id = body.payout_account_id or payout_accounts[0].id
    payout_row = await conn.fetchrow(
        """
        SELECT id, bank_code, bank_account_no, account_name
        FROM creator_payout_accounts
        WHERE id = $1 AND creator_id = $2 AND is_active = true
        """,
        selected_account_id,
        creator_id,
    )
    if payout_row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payout account not found.",
        )

    request_no = f"WD-{datetime.now(UTC):%Y%m}-{uuid4().hex[:6].upper()}"
    fee = _WITHDRAW_FEE
    net_amount = max(body.amount - fee, 0)

    row = await conn.fetchrow(
        """
        INSERT INTO withdraw_requests (
            creator_id,
            payout_account_id,
            request_no,
            amount,
            fee,
            net_amount,
            status,
            note
        )
        VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7)
        RETURNING id, request_no, amount, fee, net_amount, status, note,
                  created_at, reviewed_at, paid_at
        """,
        creator_id,
        payout_row["id"],
        request_no,
        body.amount,
        fee,
        net_amount,
        body.note.strip() if body.note else None,
    )

    return CreatorWithdrawalResponse(
        id=row["id"],
        request_no=row["request_no"],
        amount=row["amount"],
        fee=row["fee"],
        net_amount=row["net_amount"],
        status=row["status"],
        note=row["note"],
        bank_code=payout_row["bank_code"],
        bank_account_masked=_mask_account(payout_row["bank_account_no"]),
        created_at=row["created_at"],
        reviewed_at=row["reviewed_at"],
        paid_at=row["paid_at"],
    )


@router.get("/withdrawals", response_model=list[CreatorWithdrawalResponse])
async def list_creator_withdrawals(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> list[CreatorWithdrawalResponse]:
    creator_id = _require_creator_id(user)

    rows = await conn.fetch(
        """
        SELECT wr.id, wr.request_no, wr.amount, wr.fee, wr.net_amount, wr.status, wr.note,
               wr.created_at, wr.reviewed_at, wr.paid_at,
               pa.bank_code, pa.bank_account_no
        FROM withdraw_requests wr
        JOIN creator_payout_accounts pa ON pa.id = wr.payout_account_id
        WHERE wr.creator_id = $1
        ORDER BY wr.created_at DESC
        LIMIT $2 OFFSET $3
        """,
        creator_id,
        limit,
        offset,
    )

    return [
        CreatorWithdrawalResponse(
            id=r["id"],
            request_no=r["request_no"],
            amount=r["amount"],
            fee=r["fee"],
            net_amount=r["net_amount"],
            status=r["status"],
            note=r["note"],
            bank_code=r["bank_code"],
            bank_account_masked=_mask_account(r["bank_account_no"]),
            created_at=r["created_at"],
            reviewed_at=r["reviewed_at"],
            paid_at=r["paid_at"],
        )
        for r in rows
    ]

