import redis.asyncio as aioredis
from typing import Optional
from app.config import settings

_redis: Optional[aioredis.Redis] = None


async def init_redis() -> None:
    """Create the Redis client. Called once at startup."""
    global _redis
    _redis = aioredis.from_url(
        settings.redis_url,
        encoding="utf-8",
        decode_responses=True,
    )


async def close_redis() -> None:
    """Close the Redis connection. Called once at shutdown."""
    global _redis
    if _redis is not None:
        await _redis.aclose()
        _redis = None


def get_redis() -> aioredis.Redis:
    """Return the active Redis client. Raises RuntimeError if not initialized."""
    if _redis is None:
        raise RuntimeError("Redis client is not initialized. Call init_redis() first.")
    return _redis
