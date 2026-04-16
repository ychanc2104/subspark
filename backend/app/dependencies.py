from typing import AsyncGenerator
import asyncpg
import redis.asyncio as aioredis
from fastapi import Header, HTTPException, status

from app.config import settings
from app.database import get_pool
from app.redis_client import get_redis as _get_redis


async def get_db() -> AsyncGenerator[asyncpg.Connection, None]:
    """Yield a single connection from the pool for the duration of a request."""
    pool = get_pool()
    async with pool.acquire() as conn:
        yield conn


async def get_redis() -> aioredis.Redis:
    """Return the shared Redis client."""
    return _get_redis()


async def require_admin(x_admin_secret: str = Header(...)) -> None:
    """
    Validate the X-Admin-Secret header against settings.admin_secret.
    Raises HTTP 401 if missing or incorrect.
    """
    if x_admin_secret != settings.admin_secret:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing admin secret.",
        )
