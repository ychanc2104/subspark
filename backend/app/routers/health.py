from fastapi import APIRouter
from app.database import get_pool
from app.redis_client import get_redis

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check() -> dict:
    """
    Liveness check. Tests both PostgreSQL and Redis connectivity.
    Returns {"status": "ok", "db": "ok"|"error", "redis": "ok"|"error"}.
    """
    db_status = "error"
    redis_status = "error"

    # Check PostgreSQL
    try:
        pool = get_pool()
        async with pool.acquire() as conn:
            await conn.fetchval("SELECT 1")
        db_status = "ok"
    except Exception:
        pass

    # Check Redis
    try:
        redis = get_redis()
        await redis.ping()
        redis_status = "ok"
    except Exception:
        pass

    overall = "ok" if db_status == "ok" and redis_status == "ok" else "degraded"

    return {
        "status": overall,
        "db": db_status,
        "redis": redis_status,
    }
