from uuid import UUID

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_current_user, get_db
from app.models.schemas import SubscribeRequest, SubscriptionResponse

router = APIRouter(prefix="/api/v1/subscriptions", tags=["subscriptions"])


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
    conn: asyncpg.Connection, creator_id: UUID, plan_identifier: str | None
) -> asyncpg.Record | None:
    if plan_identifier is None:
        return None
    if _looks_like_uuid(plan_identifier):
        row = await conn.fetchrow(
            """
            SELECT id, name, price, creator_id, is_active
            FROM subscription_plans WHERE id = $1
            """,
            UUID(plan_identifier),
        )
    else:
        row = await conn.fetchrow(
            """
            SELECT id, name, price, creator_id, is_active
            FROM subscription_plans WHERE creator_id = $1 AND slug = $2
            """,
            creator_id, plan_identifier,
        )
    if row is None or not row["is_active"] or row["creator_id"] != creator_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found.")
    return row


async def _load_subscription(conn: asyncpg.Connection, sub_id: UUID) -> SubscriptionResponse:
    row = await conn.fetchrow(
        """
        SELECT s.id, s.creator_id, s.plan_id, s.status, s.expires_at, s.created_at,
               c.handle AS creator_handle,
               c.display_name AS creator_display_name,
               c.avatar_color AS creator_avatar_color,
               p.name  AS plan_name,
               p.price AS plan_price
        FROM subscriptions s
        JOIN creators c ON c.id = s.creator_id
        LEFT JOIN subscription_plans p ON p.id = s.plan_id
        WHERE s.id = $1
        """,
        sub_id,
    )
    return SubscriptionResponse(**dict(row))


@router.post("/", response_model=SubscriptionResponse, status_code=status.HTTP_201_CREATED)
async def subscribe(
    req: SubscribeRequest,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> SubscriptionResponse:
    """
    Create or reactivate a subscription.

    Behaviour:
    - plan_id omitted or free plan (price=0) → status=active immediately
    - plan_id with price>0 → status=pending (awaits payment verification in Phase 3)
    """
    creator_id = await _resolve_creator_id(conn, req.creator_id)
    plan = await _resolve_plan(conn, creator_id, req.plan_id) if req.plan_id else None

    is_paid = plan is not None and (plan["price"] or 0) > 0
    initial_status = "pending" if is_paid else "active"

    row = await conn.fetchrow(
        """
        INSERT INTO subscriptions (user_id, creator_id, plan_id, status)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (user_id, creator_id) DO UPDATE
            SET plan_id = EXCLUDED.plan_id,
                status  = EXCLUDED.status
        RETURNING id
        """,
        user["id"], creator_id, plan["id"] if plan else None, initial_status,
    )
    return await _load_subscription(conn, row["id"])


@router.delete("/{creator_id}", status_code=status.HTTP_204_NO_CONTENT)
async def unsubscribe(
    creator_id: str,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> None:
    resolved = await _resolve_creator_id(conn, creator_id)
    result = await conn.execute(
        "DELETE FROM subscriptions WHERE user_id = $1 AND creator_id = $2",
        user["id"], resolved,
    )
    if result.endswith(" 0"):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscription not found.")


@router.get("/", response_model=list[SubscriptionResponse])
async def list_subscriptions(
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> list[SubscriptionResponse]:
    rows = await conn.fetch(
        """
        SELECT s.id, s.creator_id, s.plan_id, s.status, s.expires_at, s.created_at,
               c.handle AS creator_handle,
               c.display_name AS creator_display_name,
               c.avatar_color AS creator_avatar_color,
               p.name  AS plan_name,
               p.price AS plan_price
        FROM subscriptions s
        JOIN creators c ON c.id = s.creator_id
        LEFT JOIN subscription_plans p ON p.id = s.plan_id
        WHERE s.user_id = $1
        ORDER BY s.created_at DESC
        """,
        user["id"],
    )
    return [SubscriptionResponse(**dict(r)) for r in rows]
