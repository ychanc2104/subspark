from typing import AsyncGenerator, Optional
from uuid import UUID

import asyncpg
import jwt
import redis.asyncio as aioredis
from fastapi import Depends, Header, HTTPException, status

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


def _decode_bearer(authorization: Optional[str]) -> Optional[dict]:
    """
    If an Authorization header is present and the token is a valid Supabase JWT,
    return the decoded claims. Returns None when no header is present.
    Raises 401 when a header is present but invalid.
    """
    if authorization is None:
        return None
    if not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Malformed Authorization header.")
    token = authorization.split(" ", 1)[1].strip()

    if settings.supabase_jwt_secret:
        try:
            claims = jwt.decode(
                token,
                settings.supabase_jwt_secret,
                algorithms=["HS256"],
                # Supabase tokens use `aud="authenticated"` for signed-in users.
                audience="authenticated",
                options={"require": ["exp", "sub"]},
            )
            return {"token_type": "supabase", "claims": claims}
        except jwt.PyJWTError:
            pass

    try:
        claims = jwt.decode(
            token,
            settings.app_jwt_secret,
            algorithms=["HS256"],
            audience="aiqan-app",
            options={"require": ["exp", "sub"]},
        )
        if claims.get("typ") == "app":
            return {"token_type": "app", "claims": claims}
    except jwt.PyJWTError:
        pass

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid token.",
    )


async def get_current_user(
    authorization: Optional[str] = Header(default=None),
    conn: asyncpg.Connection = Depends(get_db),
) -> asyncpg.Record:
    """
    Resolve the active user for this request.

    Resolution order:
    1. Decode Supabase JWT from the Authorization header → look up by supabase_user_id
       (auto-provision a user_profiles row on first sight).
    2. No Authorization header → return the seeded dev user (local dev convenience).
    3. Authorization header present but invalid → 401.
    """
    auth_payload = _decode_bearer(authorization)

    if auth_payload is not None:
        claims = auth_payload["claims"]
        if auth_payload["token_type"] == "supabase":
            supa_id = UUID(claims["sub"])
            email = claims.get("email")
            row = await conn.fetchrow(
                "SELECT id, handle, nickname, nationality, avatar_url, banner_url, bio, "
                "       is_creator, creator_id, phone_verified, email, phone "
                "FROM user_profiles WHERE supabase_user_id = $1",
                supa_id,
            )
            if row is None:
                # First request with this Supabase user — auto-provision.
                nickname = email.split("@")[0] if email else f"user-{str(supa_id)[:8]}"
                handle = f"@{nickname}"
                row = await conn.fetchrow(
                    """
                    INSERT INTO user_profiles (
                        supabase_user_id, email, handle, nickname, oauth_provider
                    ) VALUES ($1, $2, $3, $4, $5)
                    ON CONFLICT (handle) DO UPDATE
                        SET supabase_user_id = EXCLUDED.supabase_user_id
                    RETURNING id, handle, nickname, nationality, avatar_url, banner_url, bio,
                              is_creator, creator_id, phone_verified, email, phone
                    """,
                    supa_id,
                    email,
                    handle,
                    nickname,
                    claims.get("app_metadata", {}).get("provider", "email"),
                )
            return row

        if auth_payload["token_type"] == "app":
            user_uuid = UUID(claims["sub"])
            row = await conn.fetchrow(
                """
                SELECT id, handle, nickname, nationality, avatar_url, banner_url, bio,
                       is_creator, creator_id, phone_verified, email, phone
                FROM user_profiles
                WHERE id = $1
                """,
                user_uuid,
            )
            if row is None:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="User not found for app token.",
                )
            return row

    # Fallback: dev user (no auth configured or no header sent)
    try:
        user_uuid = UUID(settings.dev_user_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Invalid DEV_USER_ID configured: {settings.dev_user_id}",
        )

    row = await conn.fetchrow(
        """
        SELECT id, handle, nickname, nationality, avatar_url, banner_url, bio,
               is_creator, creator_id, phone_verified, email, phone
        FROM user_profiles
        WHERE id = $1
        """,
        user_uuid,
    )
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Dev user not found. Did seed migration 003 run?",
        )
    return row
