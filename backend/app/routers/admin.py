import asyncpg
from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_db, require_admin
from app.models.schemas import (
    CreatorCreate,
    CreatorApplicationResponse,
    CreatorResponse,
    CreatorUpdate,
    ReviewCreatorApplicationRequest,
)

router = APIRouter(
    prefix="/api/v1/admin",
    tags=["admin"],
    dependencies=[Depends(require_admin)],
)


def _application_to_response(row: asyncpg.Record) -> CreatorApplicationResponse:
    return CreatorApplicationResponse(
        id=row["id"],
        status=row["status"],
        handle=row["handle"],
        display_name=row["display_name"],
        bio=row["bio"],
        country_code=row["country_code"],
        category=row["category"],
        website=row["website"],
        instagram=row["instagram"],
        social_handle=row["social_handle"],
        review_note=row["review_note"],
        created_at=row["created_at"],
        reviewed_at=row["reviewed_at"],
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


# ---------------------------------------------------------------------------
# Creator applications (review flow)
# ---------------------------------------------------------------------------

@router.get("/creator-applications", response_model=list[CreatorApplicationResponse])
async def list_creator_applications(
    conn: asyncpg.Connection = Depends(get_db),
) -> list[CreatorApplicationResponse]:
    rows = await conn.fetch(
        """
        SELECT id, status, handle, display_name, bio, country_code,
               category, website, instagram, social_handle,
               review_note, created_at, reviewed_at
        FROM creator_applications
        ORDER BY created_at DESC
        """
    )
    return [_application_to_response(r) for r in rows]


@router.post(
    "/creator-applications/{application_id}/approve",
    response_model=CreatorApplicationResponse,
)
async def approve_creator_application(
    application_id: str,
    body: ReviewCreatorApplicationRequest,
    conn: asyncpg.Connection = Depends(get_db),
) -> CreatorApplicationResponse:
    app_row = await conn.fetchrow(
        """
        SELECT ca.id, ca.user_id, ca.status, ca.handle, ca.display_name, ca.bio, ca.country_code,
               ca.category, ca.website, ca.instagram, ca.social_handle,
               ca.review_note, ca.created_at, ca.reviewed_at,
               up.is_creator
        FROM creator_applications ca
        JOIN user_profiles up ON up.id = ca.user_id
        WHERE ca.id = $1
        """,
        application_id,
    )
    if app_row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Creator application not found.")
    if app_row["status"] != "pending":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Application is not pending.")
    if app_row["is_creator"]:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="User is already a creator.")

    handle_exists = await conn.fetchval("SELECT 1 FROM creators WHERE handle = $1", app_row["handle"])
    if handle_exists:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Creator handle '{app_row['handle']}' is already taken.",
        )

    async with conn.transaction():
        creator_id = await conn.fetchval(
            """
            INSERT INTO creators (handle, display_name, bio, country_code)
            VALUES ($1, $2, $3, $4)
            RETURNING id
            """,
            app_row["handle"],
            app_row["display_name"],
            app_row["bio"],
            app_row["country_code"],
        )
        await conn.execute(
            """
            UPDATE user_profiles
            SET is_creator = true,
                creator_id = $2
            WHERE id = $1
            """,
            app_row["user_id"],
            creator_id,
        )
        reviewed = await conn.fetchrow(
            """
            UPDATE creator_applications
            SET status = 'approved',
                review_note = $2,
                reviewed_at = NOW()
            WHERE id = $1
            RETURNING id, status, handle, display_name, bio, country_code,
                      category, website, instagram, social_handle,
                      review_note, created_at, reviewed_at
            """,
            application_id,
            body.review_note,
        )

    return _application_to_response(reviewed)


@router.post(
    "/creator-applications/{application_id}/reject",
    response_model=CreatorApplicationResponse,
)
async def reject_creator_application(
    application_id: str,
    body: ReviewCreatorApplicationRequest,
    conn: asyncpg.Connection = Depends(get_db),
) -> CreatorApplicationResponse:
    app_row = await conn.fetchrow(
        """
        SELECT id, status
        FROM creator_applications
        WHERE id = $1
        """,
        application_id,
    )
    if app_row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Creator application not found.")
    if app_row["status"] != "pending":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Application is not pending.")

    reviewed = await conn.fetchrow(
        """
        UPDATE creator_applications
        SET status = 'rejected',
            review_note = $2,
            reviewed_at = NOW()
        WHERE id = $1
        RETURNING id, status, handle, display_name, bio, country_code,
                  category, website, instagram, social_handle,
                  review_note, created_at, reviewed_at
        """,
        application_id,
        body.review_note,
    )
    return _application_to_response(reviewed)

