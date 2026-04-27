from uuid import UUID

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, status

from app.config import settings
from app.dependencies import get_current_user, get_db
from app.models.schemas import (
    CreatePaymentRequest,
    CreatePaymentResponse,
    PaymentStatusResponse,
)
from app.services import ecpay

router = APIRouter(prefix="/api/v1/payments", tags=["payments"])


def _looks_like_uuid(s: str) -> bool:
    return len(s) == 36 and s.count("-") == 4


async def _resolve_creator_id(conn: asyncpg.Connection, identifier: str) -> UUID:
    if _looks_like_uuid(identifier):
        row = await conn.fetchrow(
            "SELECT id FROM creators WHERE id = $1 AND is_active = true",
            UUID(identifier),
        )
    else:
        row = await conn.fetchrow(
            "SELECT id FROM creators WHERE handle = $1 AND is_active = true",
            identifier,
        )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Creator not found.")
    return row["id"]


async def _resolve_plan(
    conn: asyncpg.Connection, creator_id: UUID, plan_identifier: str
) -> asyncpg.Record:
    if _looks_like_uuid(plan_identifier):
        row = await conn.fetchrow(
            "SELECT id, name, price, creator_id, is_active FROM subscription_plans WHERE id = $1",
            UUID(plan_identifier),
        )
    else:
        row = await conn.fetchrow(
            "SELECT id, name, price, creator_id, is_active FROM subscription_plans WHERE creator_id = $1 AND slug = $2",
            creator_id, plan_identifier,
        )
    if row is None or not row["is_active"] or row["creator_id"] != creator_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found.")
    if (row["price"] or 0) <= 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Plan is free; subscribe directly instead.")
    return row


@router.post("/", response_model=CreatePaymentResponse, status_code=status.HTTP_201_CREATED)
async def create_payment(
    req: CreatePaymentRequest,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> CreatePaymentResponse:
    """
    Create a pending ECPay payment for a subscription plan purchase.
    Returns the form params the frontend must POST to ECPay's checkout URL.
    """
    creator_id = await _resolve_creator_id(conn, req.creator_id)
    plan = await _resolve_plan(conn, creator_id, req.plan_id)

    # Unique MerchantTradeNo — 20 chars max per ECPay spec.
    trade_no = ecpay.generate_merchant_trade_no()

    payment_id = await conn.fetchval(
        """
        INSERT INTO payment_requests (
            user_id, creator_id, plan_id, provider, merchant_trade_no, amount, currency
        ) VALUES ($1, $2, $3, 'ecpay', $4, $5, 'TWD')
        RETURNING id
        """,
        user["id"], creator_id, plan["id"], trade_no, plan["price"],
    )

    # Also create a pending subscription row now so that the webhook has
    # a subscription to activate. Upsert on (user, creator).
    await conn.execute(
        """
        INSERT INTO subscriptions (user_id, creator_id, plan_id, status)
        VALUES ($1, $2, $3, 'pending')
        ON CONFLICT (user_id, creator_id) DO UPDATE
            SET plan_id = EXCLUDED.plan_id, status = 'pending'
        """,
        user["id"], creator_id, plan["id"],
    )

    params = ecpay.build_checkout_params(
        merchant_trade_no=trade_no,
        amount=int(plan["price"]),
        item_name=f"AiQan 訂閱 - {plan['name']}"[:200],
        trade_desc=f"AiQan subscription: {plan['name']}",
        return_url=f"{settings.ecpay_return_base.rstrip('/')}/api/v1/webhooks/ecpay",
        client_back_url=f"{settings.ecpay_client_back_base.rstrip('/')}/payment/return?id={payment_id}",
        payment_type=req.payment_type,
    )

    return CreatePaymentResponse(
        payment_id=payment_id,
        merchant_trade_no=trade_no,
        action_url=settings.ecpay_action_url,
        params=params,
    )


@router.get("/{payment_id}", response_model=PaymentStatusResponse)
async def get_payment(
    payment_id: UUID,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> PaymentStatusResponse:
    row = await conn.fetchrow(
        """
        SELECT id, status, amount, currency, merchant_trade_no, provider,
               provider_payment_type, provider_trade_no, verified_at, created_at
        FROM payment_requests
        WHERE id = $1 AND user_id = $2
        """,
        payment_id, user["id"],
    )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found.")
    return PaymentStatusResponse(**dict(row))
