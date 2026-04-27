import asyncpg
from fastapi import APIRouter, Depends, Query

from app.dependencies import get_current_user, get_db
from app.models.schemas import NotificationResponse

router = APIRouter(prefix="/api/v1/notifications", tags=["notifications"])


@router.get("/", response_model=list[NotificationResponse])
async def list_notifications(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> list[NotificationResponse]:
    rows = await conn.fetch(
        """
        SELECT id, type, actor_name, body, is_read AS read, created_at, link_to
        FROM notifications
        WHERE user_id = $1
        ORDER BY created_at DESC
        LIMIT $2 OFFSET $3
        """,
        user["id"], limit, offset,
    )
    return [NotificationResponse(**dict(r)) for r in rows]


@router.post("/read-all", status_code=200)
async def mark_all_read(
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> dict:
    result = await conn.execute(
        """
        UPDATE notifications
        SET is_read = true
        WHERE user_id = $1 AND is_read = false
        """,
        user["id"],
    )
    # Parse "UPDATE <n>" → n
    try:
        count = int(result.split()[-1])
    except (ValueError, IndexError):
        count = 0
    return {"updated": count}
