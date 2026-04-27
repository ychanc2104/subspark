from uuid import UUID

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_current_user, get_db
from app.models.schemas import InteractionState

router = APIRouter(prefix="/api/v1/posts", tags=["interactions"])


async def _fetch_state(
    conn: asyncpg.Connection, user_id: UUID, post_id: UUID
) -> InteractionState:
    row = await conn.fetchrow(
        """
        SELECT
            p.id,
            p.like_count,
            p.save_count,
            EXISTS(SELECT 1 FROM user_likes WHERE user_id = $1 AND post_id = p.id) AS is_liked,
            EXISTS(SELECT 1 FROM user_saves WHERE user_id = $1 AND post_id = p.id) AS is_saved
        FROM creator_posts p
        WHERE p.id = $2
        """,
        user_id,
        post_id,
    )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found.")
    return InteractionState(
        post_id=row["id"],
        is_liked=row["is_liked"],
        is_saved=row["is_saved"],
        like_count=row["like_count"],
        save_count=row["save_count"],
    )


@router.post("/{post_id}/like", response_model=InteractionState)
async def like_post(
    post_id: UUID,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> InteractionState:
    await conn.execute(
        "INSERT INTO user_likes (user_id, post_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        user["id"],
        post_id,
    )
    return await _fetch_state(conn, user["id"], post_id)


@router.delete("/{post_id}/like", response_model=InteractionState)
async def unlike_post(
    post_id: UUID,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> InteractionState:
    await conn.execute(
        "DELETE FROM user_likes WHERE user_id = $1 AND post_id = $2",
        user["id"],
        post_id,
    )
    return await _fetch_state(conn, user["id"], post_id)


@router.post("/{post_id}/save", response_model=InteractionState)
async def save_post(
    post_id: UUID,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> InteractionState:
    await conn.execute(
        "INSERT INTO user_saves (user_id, post_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        user["id"],
        post_id,
    )
    return await _fetch_state(conn, user["id"], post_id)


@router.delete("/{post_id}/save", response_model=InteractionState)
async def unsave_post(
    post_id: UUID,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> InteractionState:
    await conn.execute(
        "DELETE FROM user_saves WHERE user_id = $1 AND post_id = $2",
        user["id"],
        post_id,
    )
    return await _fetch_state(conn, user["id"], post_id)
