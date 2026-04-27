import asyncpg
from fastapi import APIRouter, Depends, status
from uuid import UUID

from app.dependencies import get_current_user, get_db
from app.models.schemas import CreatePostRequest, CreatorPost

router = APIRouter(prefix="/api/v1/posts", tags=["posts"])

_VALID_AUDIENCES = {"public", "follow", "subscribers", "premium", "private"}


def _creator_handle_from_user(user: asyncpg.Record) -> str:
    raw_handle = (user["handle"] or "").lstrip("@").strip().lower()
    if raw_handle:
        return raw_handle
    return f"creator-{str(user['id'])[:8]}"


async def _ensure_creator_for_user(conn: asyncpg.Connection, user: asyncpg.Record) -> UUID:
    if user["is_creator"] and user["creator_id"] is not None:
        return user["creator_id"]

    # First post can bootstrap a creator profile for this user.
    base_handle = _creator_handle_from_user(user)
    candidate_handle = base_handle

    if await conn.fetchval("SELECT 1 FROM creators WHERE handle = $1", candidate_handle):
        candidate_handle = f"{base_handle}-{str(user['id'])[:8]}"

    creator_id = await conn.fetchval(
        """
        INSERT INTO creators (handle, display_name, bio, country_code)
        VALUES ($1, $2, $3, $4)
        RETURNING id
        """,
        candidate_handle,
        user["nickname"] or candidate_handle,
        user["bio"] or None,
        user["nationality"] or None,
    )

    await conn.execute(
        """
        UPDATE user_profiles
        SET is_creator = true,
            creator_id = $2
        WHERE id = $1
        """,
        user["id"],
        creator_id,
    )
    return creator_id


@router.post("/", response_model=CreatorPost, status_code=status.HTTP_201_CREATED)
async def create_post(
    body: CreatePostRequest,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> CreatorPost:
    """Create a native article authored by the current user (as a creator)."""
    creator_id = await _ensure_creator_for_user(conn, user)

    if body.audience not in _VALID_AUDIENCES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid audience '{body.audience}'.",
        )
    if not body.body.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Post body cannot be empty.",
        )

    row = await conn.fetchrow(
        """
        INSERT INTO creator_posts (
            creator_id, title, body, audience, copyright, scheduled_at
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, creator_id, title, body, audience, copyright,
                  like_count, save_count, tip_count,
                  view_count_label, published_at
        """,
        creator_id,
        body.title,
        body.body,
        body.audience,
        body.copyright,
        body.scheduled_at,
    )
    return CreatorPost(**dict(row))
