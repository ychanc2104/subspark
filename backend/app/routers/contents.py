from uuid import UUID
from typing import Optional

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.dependencies import get_db
from app.models.schemas import ContentResponse

router = APIRouter(prefix="/api/v1/contents", tags=["contents"])

_SELECT_COLS = (
    "c.id, c.creator_id, c.external_id, c.external_url, c.thumbnail_url, "
    "c.original_desc, c.hashtags, c.lang_detected, c.view_count, c.like_count, "
    "c.published_at, c.scraped_at"
)


@router.get("/", response_model=list[ContentResponse])
async def list_contents(
    creator_handle: Optional[str] = Query(None, description="Filter by creator handle"),
    lang: Optional[str] = Query(None, description="Filter by detected language code"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    conn: asyncpg.Connection = Depends(get_db),
) -> list[ContentResponse]:
    """
    List published, visible content with optional filters.
    Results are ordered by published_at descending.
    """
    # Build query dynamically to avoid unnecessary JOINs when not needed
    conditions: list[str] = ["c.is_visible = true"]
    params: list = []
    param_idx = 1

    if creator_handle is not None:
        conditions.append(f"cr.handle = ${param_idx}")
        params.append(creator_handle)
        param_idx += 1

    if lang is not None:
        conditions.append(f"c.lang_detected = ${param_idx}")
        params.append(lang)
        param_idx += 1

    where_clause = " AND ".join(conditions)

    join_clause = (
        "JOIN creators cr ON cr.id = c.creator_id"
        if creator_handle is not None
        else ""
    )

    params.extend([limit, offset])

    query = f"""
        SELECT {_SELECT_COLS}
        FROM contents c
        {join_clause}
        WHERE {where_clause}
        ORDER BY c.published_at DESC NULLS LAST
        LIMIT ${param_idx} OFFSET ${param_idx + 1}
    """

    rows = await conn.fetch(query, *params)
    return [ContentResponse(**dict(row)) for row in rows]


@router.get("/{id}", response_model=ContentResponse)
async def get_content(
    id: UUID,
    conn: asyncpg.Connection = Depends(get_db),
) -> ContentResponse:
    """Fetch a single content item by UUID."""
    row = await conn.fetchrow(
        f"SELECT {_SELECT_COLS} FROM contents c WHERE c.id = $1 AND c.is_visible = true",
        id,
    )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Content not found.")
    return ContentResponse(**dict(row))
