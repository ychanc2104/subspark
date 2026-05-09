from typing import Optional

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.dependencies import get_current_user, get_db
from app.models.schemas import (
    CreatorPost,
    CreatorProfile,
    CreatorSummary,
    SubscriptionPlan,
)

router = APIRouter(prefix="/api/v1/creators", tags=["creators"])


def _resolve_creator_id_clause(identifier: str) -> tuple[str, object]:
    """
    The frontend uses the creator handle (e.g. 'mindtita') as the URL slug.
    Accept both handle and UUID here for flexibility.
    """
    # Very lightweight — UUID strings are 36 chars with hyphens in specific spots.
    if len(identifier) == 36 and identifier.count("-") == 4:
        return ("id = $1", identifier)
    return ("handle = $1", identifier)


@router.get("/", response_model=list[CreatorSummary])
async def list_public_creators(
    country: Optional[str] = Query(None, description="ISO-2 country code filter"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    conn: asyncpg.Connection = Depends(get_db),
) -> list[CreatorSummary]:
    conditions = ["is_active = true"]
    params: list = []
    idx = 1
    if country is not None:
        conditions.append(f"country_code = ${idx}")
        params.append(country)
        idx += 1

    params.extend([limit, offset])

    rows = await conn.fetch(
        f"""
        SELECT id, handle, display_name, country_code, avatar_color, avatar_url
        FROM creators
        WHERE {' AND '.join(conditions)}
        ORDER BY created_at DESC
        LIMIT ${idx} OFFSET ${idx + 1}
        """,
        *params,
    )
    return [CreatorSummary(**dict(r)) for r in rows]


@router.get("/{identifier}", response_model=CreatorProfile)
async def get_public_creator(
    identifier: str,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> CreatorProfile:
    where, value = _resolve_creator_id_clause(identifier)

    creator = await conn.fetchrow(
        f"""
        SELECT c.id, c.handle, c.display_name, c.bio, c.country_code,
               c.avatar_color, c.banner_color, c.avatar_url, c.banner_url, c.like_count,
               COALESCE(cs.allow_non_subscriber_comment, true) AS allow_non_subscriber_comment
        FROM creators c
        LEFT JOIN creator_settings cs ON cs.creator_id = c.id
        WHERE c.{where} AND c.is_active = true
        """,
        value,
    )
    if creator is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Creator not found.")

    creator_id = creator["id"]

    plan_rows = await conn.fetch(
        """
        SELECT id, slug, name, price, currency, perks
        FROM subscription_plans
        WHERE creator_id = $1 AND is_active = true
        ORDER BY sort_order, price
        """,
        creator_id,
    )

    post_count = await conn.fetchval(
        "SELECT COUNT(*) FROM creator_posts WHERE creator_id = $1",
        creator_id,
    )

    subscriber_count = await conn.fetchval(
        "SELECT COUNT(*) FROM subscriptions WHERE creator_id = $1 AND status = 'active'",
        creator_id,
    ) or 0

    my_sub = await conn.fetchrow(
        """
        SELECT s.status, p.slug AS plan_slug
        FROM subscriptions s
        LEFT JOIN subscription_plans p ON p.id = s.plan_id
        WHERE s.user_id = $1 AND s.creator_id = $2
        """,
        user["id"], creator_id,
    )
    is_subscribed = bool(my_sub and my_sub["status"] == "active")
    my_plan_slug = my_sub["plan_slug"] if my_sub else None
    can_message = bool(creator["allow_non_subscriber_comment"] or is_subscribed)

    return CreatorProfile(
        id=creator["id"],
        handle=creator["handle"],
        display_name=creator["display_name"],
        country_code=creator["country_code"],
        bio=creator["bio"],
        avatar_color=creator["avatar_color"],
        banner_color=creator["banner_color"],
        avatar_url=creator["avatar_url"],
        banner_url=creator["banner_url"],
        subscriber_count=subscriber_count,
        post_count=post_count or 0,
        like_count=creator["like_count"] or 0,
        plans=[SubscriptionPlan(**dict(p)) for p in plan_rows],
        is_subscribed=is_subscribed,
        my_plan_slug=my_plan_slug,
        can_message=can_message,
    )


@router.get("/{identifier}/posts", response_model=list[CreatorPost])
async def list_creator_posts(
    identifier: str,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> list[CreatorPost]:
    where, value = _resolve_creator_id_clause(identifier)

    creator = await conn.fetchrow(
        f"SELECT id FROM creators WHERE {where} AND is_active = true",
        value,
    )
    if creator is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Creator not found.")

    rows = await conn.fetch(
        """
        SELECT p.id, p.creator_id, p.title, p.body,
               p.audience, p.copyright, p.like_count, p.save_count, p.tip_count,
               p.view_count_label, p.published_at,
               EXISTS(SELECT 1 FROM user_likes l WHERE l.user_id = $1 AND l.post_id = p.id) AS is_liked,
               EXISTS(SELECT 1 FROM user_saves s WHERE s.user_id = $1 AND s.post_id = p.id) AS is_saved
        FROM creator_posts p
        WHERE p.creator_id = $2
        ORDER BY p.published_at DESC
        LIMIT $3 OFFSET $4
        """,
        user["id"], creator["id"], limit, offset,
    )
    return [CreatorPost(**dict(r)) for r in rows]
