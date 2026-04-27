from typing import Literal

import asyncpg
from fastapi import APIRouter, Depends, Query

from app.dependencies import get_current_user, get_db
from app.models.schemas import FeedItem

router = APIRouter(prefix="/api/v1/feed", tags=["feed"])

FeedFilter = Literal["all", "liked", "saved", "subscribed"]


# Premium content (paywalled) = posts visible only to subscribers.
_PREMIUM_AUDIENCES = ("subscribers", "premium")


_BASE_COLS = """
    p.id, p.title, p.body, p.audience,
    p.like_count, p.save_count, p.tip_count,
    p.view_count_label, p.published_at,
    c.id           AS creator_id,
    c.handle       AS creator_handle,
    c.display_name AS creator_display_name,
    c.country_code AS creator_country_code,
    c.avatar_color AS creator_avatar_color
"""


@router.get("/", response_model=list[FeedItem])
async def get_feed(
    filter: FeedFilter = Query("all"),
    limit: int = Query(30, ge=1, le=100),
    offset: int = Query(0, ge=0),
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> list[FeedItem]:
    """
    Unified home-feed of native creator posts.

    Filter semantics:
    - all        → every public or subscribers-visible post, newest first
    - liked      → posts the current user has liked, newest-liked first
    - saved      → posts the current user has saved, newest-saved first
    - subscribed → posts from creators the user actively subscribes to
    """
    user_id = user["id"]

    if filter == "liked":
        rows = await conn.fetch(
            f"""
            SELECT {_BASE_COLS},
                   TRUE AS is_liked,
                   EXISTS(SELECT 1 FROM user_saves s WHERE s.user_id = $1 AND s.post_id = p.id) AS is_saved
            FROM user_likes l
            JOIN creator_posts p ON p.id = l.post_id
            JOIN creators c ON c.id = p.creator_id
            WHERE l.user_id = $1 AND c.is_active = true
            ORDER BY l.created_at DESC
            LIMIT $2 OFFSET $3
            """,
            user_id, limit, offset,
        )
    elif filter == "saved":
        rows = await conn.fetch(
            f"""
            SELECT {_BASE_COLS},
                   EXISTS(SELECT 1 FROM user_likes l WHERE l.user_id = $1 AND l.post_id = p.id) AS is_liked,
                   TRUE AS is_saved
            FROM user_saves s
            JOIN creator_posts p ON p.id = s.post_id
            JOIN creators c ON c.id = p.creator_id
            WHERE s.user_id = $1 AND c.is_active = true
            ORDER BY s.created_at DESC
            LIMIT $2 OFFSET $3
            """,
            user_id, limit, offset,
        )
    elif filter == "subscribed":
        rows = await conn.fetch(
            f"""
            SELECT {_BASE_COLS},
                   EXISTS(SELECT 1 FROM user_likes l WHERE l.user_id = $1 AND l.post_id = p.id) AS is_liked,
                   EXISTS(SELECT 1 FROM user_saves s WHERE s.user_id = $1 AND s.post_id = p.id) AS is_saved
            FROM subscriptions sub
            JOIN creators c ON c.id = sub.creator_id
            JOIN creator_posts p ON p.creator_id = c.id
            WHERE sub.user_id = $1
              AND sub.status = 'active'
              AND c.is_active = true
              AND p.audience IN ('public', 'follow', 'subscribers', 'premium')
            ORDER BY p.published_at DESC
            LIMIT $2 OFFSET $3
            """,
            user_id, limit, offset,
        )
    else:
        # filter == "all"
        rows = await conn.fetch(
            f"""
            SELECT {_BASE_COLS},
                   EXISTS(SELECT 1 FROM user_likes l WHERE l.user_id = $1 AND l.post_id = p.id) AS is_liked,
                   EXISTS(SELECT 1 FROM user_saves s WHERE s.user_id = $1 AND s.post_id = p.id) AS is_saved
            FROM creator_posts p
            JOIN creators c ON c.id = p.creator_id
            WHERE c.is_active = true
              AND p.audience IN ('public', 'follow', 'subscribers', 'premium')
            ORDER BY p.published_at DESC
            LIMIT $2 OFFSET $3
            """,
            user_id, limit, offset,
        )

    return [
        FeedItem(
            id=r["id"],
            title=r["title"],
            body=r["body"],
            audience=r["audience"],
            is_premium=r["audience"] in _PREMIUM_AUDIENCES,
            creator_id=r["creator_id"],
            creator_handle=r["creator_handle"],
            creator_display_name=r["creator_display_name"],
            creator_country_code=r["creator_country_code"],
            creator_avatar_color=r["creator_avatar_color"],
            like_count=r["like_count"],
            save_count=r["save_count"],
            tip_count=r["tip_count"],
            is_liked=r["is_liked"],
            is_saved=r["is_saved"],
            view_count_label=r["view_count_label"],
            published_at=r["published_at"],
        )
        for r in rows
    ]
