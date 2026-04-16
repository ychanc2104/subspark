from uuid import UUID

import asyncpg
import redis.asyncio as aioredis
from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_db, get_redis, require_admin
from app.models.schemas import (
    CreatorCreate,
    CreatorResponse,
    CreatorUpdate,
    PendingCreatorResponse,
    SyncResult,
)
from app.services.tiktok_scraper import sync_creator

router = APIRouter(
    prefix="/api/v1/admin",
    tags=["admin"],
    dependencies=[Depends(require_admin)],
)


# ---------------------------------------------------------------------------
# Creators
# ---------------------------------------------------------------------------

@router.get("/creators", response_model=list[CreatorResponse])
async def list_creators(conn: asyncpg.Connection = Depends(get_db)) -> list[CreatorResponse]:
    rows = await conn.fetch(
        "SELECT id, handle, display_name, bio, tiktok_url, is_active, tier, country_code, created_at "
        "FROM creators ORDER BY created_at DESC"
    )
    return [CreatorResponse(**dict(row)) for row in rows]


@router.post("/creators", response_model=CreatorResponse, status_code=status.HTTP_201_CREATED)
async def create_creator(
    body: CreatorCreate,
    conn: asyncpg.Connection = Depends(get_db),
) -> CreatorResponse:
    try:
        row = await conn.fetchrow(
            """
            INSERT INTO creators (handle, display_name, bio, tiktok_url, country_code)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, handle, display_name, bio, tiktok_url, is_active, tier, country_code, created_at
            """,
            body.handle,
            body.display_name,
            body.bio,
            body.tiktok_url,
            body.country_code,
        )
    except asyncpg.UniqueViolationError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Creator with handle '{body.handle}' already exists.",
        )
    return CreatorResponse(**dict(row))


@router.patch("/creators/{handle}", response_model=CreatorResponse)
async def update_creator(
    handle: str,
    body: CreatorUpdate,
    conn: asyncpg.Connection = Depends(get_db),
) -> CreatorResponse:
    # Build SET clause dynamically from provided fields only
    updates = body.model_dump(exclude_none=True)
    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields provided for update.",
        )

    set_clauses = ", ".join(
        f"{field} = ${i + 2}" for i, field in enumerate(updates.keys())
    )
    values = list(updates.values())

    row = await conn.fetchrow(
        f"""
        UPDATE creators
        SET {set_clauses}
        WHERE handle = $1
        RETURNING id, handle, display_name, bio, tiktok_url, is_active, tier, country_code, created_at
        """,
        handle,
        *values,
    )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Creator not found.")
    return CreatorResponse(**dict(row))


@router.delete("/creators/{handle}", status_code=status.HTTP_200_OK)
async def soft_delete_creator(
    handle: str,
    conn: asyncpg.Connection = Depends(get_db),
) -> dict:
    row = await conn.fetchrow(
        """
        UPDATE creators
        SET is_active = false
        WHERE handle = $1
        RETURNING id
        """,
        handle,
    )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Creator not found.")
    return {"detail": f"Creator '{handle}' deactivated."}


# ---------------------------------------------------------------------------
# Manual TikTok sync
# ---------------------------------------------------------------------------

@router.post("/sync/{handle}", response_model=SyncResult)
async def trigger_sync(
    handle: str,
    conn: asyncpg.Connection = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
) -> SyncResult:
    """Trigger a manual TikTok sync for one creator by handle."""
    # Verify creator exists and is active
    creator = await conn.fetchrow(
        "SELECT id FROM creators WHERE handle = $1 AND is_active = true",
        handle,
    )
    if creator is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Active creator '{handle}' not found.",
        )

    result = await sync_creator(handle=handle, pool=conn, redis_client=redis)
    return result


# ---------------------------------------------------------------------------
# Pending creators
# ---------------------------------------------------------------------------

@router.get("/pending-creators", response_model=list[PendingCreatorResponse])
async def list_pending_creators(
    conn: asyncpg.Connection = Depends(get_db),
) -> list[PendingCreatorResponse]:
    rows = await conn.fetch(
        """
        SELECT id, tiktok_handle, discovered_via, follower_count, lang_detected, status, created_at
        FROM pending_creators
        WHERE status = 'pending'
        ORDER BY created_at DESC
        """
    )
    return [PendingCreatorResponse(**dict(row)) for row in rows]


@router.patch("/pending-creators/{id}/approve", response_model=PendingCreatorResponse)
async def approve_pending_creator(
    id: UUID,
    conn: asyncpg.Connection = Depends(get_db),
) -> PendingCreatorResponse:
    async with conn.transaction():
        pending = await conn.fetchrow(
            "SELECT * FROM pending_creators WHERE id = $1",
            id,
        )
        if pending is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pending creator not found.")
        if pending["status"] != "pending":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Creator is already '{pending['status']}'.",
            )

        # Insert into creators table (ignore if handle already exists)
        await conn.execute(
            """
            INSERT INTO creators (handle, display_name, country_code)
            VALUES ($1, $2, $3)
            ON CONFLICT (handle) DO NOTHING
            """,
            pending["tiktok_handle"],
            pending["tiktok_handle"],  # use handle as initial display_name
            None,
        )

        # Update pending status
        row = await conn.fetchrow(
            """
            UPDATE pending_creators
            SET status = 'approved', reviewed_at = NOW()
            WHERE id = $1
            RETURNING id, tiktok_handle, discovered_via, follower_count, lang_detected, status, created_at
            """,
            id,
        )

    return PendingCreatorResponse(**dict(row))


@router.patch("/pending-creators/{id}/reject", response_model=PendingCreatorResponse)
async def reject_pending_creator(
    id: UUID,
    conn: asyncpg.Connection = Depends(get_db),
) -> PendingCreatorResponse:
    row = await conn.fetchrow(
        """
        UPDATE pending_creators
        SET status = 'rejected', reviewed_at = NOW()
        WHERE id = $1 AND status = 'pending'
        RETURNING id, tiktok_handle, discovered_via, follower_count, lang_detected, status, created_at
        """,
        id,
    )
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pending creator not found or already reviewed.",
        )
    return PendingCreatorResponse(**dict(row))
