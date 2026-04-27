import asyncpg
from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_current_user, get_db
from app.models.schemas import UserProfileResponse, UserProfileUpdate

router = APIRouter(prefix="/api/v1/profile", tags=["profile"])


@router.get("/me", response_model=UserProfileResponse)
async def get_my_profile(
    user: asyncpg.Record = Depends(get_current_user),
) -> UserProfileResponse:
    return UserProfileResponse(**dict(user))


@router.patch("/me", response_model=UserProfileResponse)
async def update_my_profile(
    patch: UserProfileUpdate,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> UserProfileResponse:
    updates = patch.model_dump(exclude_none=True)
    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields provided for update.",
        )

    set_clauses = ", ".join(
        f"{field} = ${i + 2}" for i, field in enumerate(updates.keys())
    )

    row = await conn.fetchrow(
        f"""
        UPDATE user_profiles
        SET {set_clauses}
        WHERE id = $1
        RETURNING id, handle, nickname, nationality, avatar_url, banner_url, bio,
                  is_creator, creator_id
        """,
        user["id"], *updates.values(),
    )
    return UserProfileResponse(**dict(row))
