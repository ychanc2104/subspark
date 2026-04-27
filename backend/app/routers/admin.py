import asyncpg
from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_db, require_admin
from app.models.schemas import (
    CreatorCreate,
    CreatorResponse,
    CreatorUpdate,
)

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
        "SELECT id, handle, display_name, bio, is_active, tier, country_code, created_at "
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
            INSERT INTO creators (handle, display_name, bio, country_code)
            VALUES ($1, $2, $3, $4)
            RETURNING id, handle, display_name, bio, is_active, tier, country_code, created_at
            """,
            body.handle,
            body.display_name,
            body.bio,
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
        RETURNING id, handle, display_name, bio, is_active, tier, country_code, created_at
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
