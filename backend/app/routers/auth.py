import secrets
from datetime import datetime, timedelta, timezone

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, status

from app.config import settings
from app.dependencies import get_current_user, get_db
from app.models.schemas import (
    ApplyCreatorRequest,
    AuthMeResponse,
    SendOtpRequest,
    SendOtpResponse,
    VerifyOtpRequest,
)
from app.services.sms import get_sms_provider

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


@router.get("/me", response_model=AuthMeResponse)
async def get_me(user: asyncpg.Record = Depends(get_current_user)) -> AuthMeResponse:
    return AuthMeResponse(
        id=user["id"],
        handle=user["handle"],
        nickname=user["nickname"],
        email=user["email"],
        phone=user["phone"],
        phone_verified=user["phone_verified"],
        is_creator=user["is_creator"],
        creator_id=user["creator_id"],
        avatar_url=user["avatar_url"],
    )


# ---------------------------------------------------------------------------
# Phone OTP
# ---------------------------------------------------------------------------

def _generate_otp(length: int) -> str:
    # Zero-padded numeric code.
    return f"{secrets.randbelow(10 ** length):0{length}d}"


@router.post("/phone/send-otp", response_model=SendOtpResponse)
async def send_phone_otp(
    req: SendOtpRequest,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> SendOtpResponse:
    # Simple rate-limit: reject if a non-consumed, unexpired challenge exists within 30s.
    recent = await conn.fetchrow(
        """
        SELECT id FROM phone_otp_challenges
        WHERE phone = $1 AND consumed = false AND created_at > NOW() - INTERVAL '30 seconds'
        """,
        req.phone,
    )
    if recent is not None:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="OTP already sent recently. Please wait before retrying.",
        )

    code = _generate_otp(settings.otp_code_length)
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=settings.otp_ttl_seconds)

    challenge_id = await conn.fetchval(
        """
        INSERT INTO phone_otp_challenges (phone, code, purpose, expires_at)
        VALUES ($1, $2, $3, $4)
        RETURNING id
        """,
        req.phone, code, req.purpose, expires_at,
    )

    provider = get_sms_provider()
    message = f"【AiQan】驗證碼：{code}，{settings.otp_ttl_seconds // 60} 分鐘內有效。"
    try:
        await provider.send(req.phone, message)
    except Exception as exc:
        # Don't leak provider details; log is in service.
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to send SMS: {exc.__class__.__name__}",
        ) from exc

    return SendOtpResponse(
        challenge_id=challenge_id,
        expires_in_seconds=settings.otp_ttl_seconds,
    )


@router.post("/phone/verify-otp", response_model=AuthMeResponse)
async def verify_phone_otp(
    req: VerifyOtpRequest,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> AuthMeResponse:
    challenge = await conn.fetchrow(
        """
        SELECT id, phone, code, attempts, consumed, expires_at, purpose
        FROM phone_otp_challenges
        WHERE id = $1
        """,
        req.challenge_id,
    )
    if challenge is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Challenge not found.")

    if challenge["consumed"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Challenge already used.")
    if challenge["expires_at"] < datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Challenge expired.")
    if challenge["attempts"] >= settings.otp_max_attempts:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many attempts.")

    if challenge["code"] != req.code.strip():
        await conn.execute(
            "UPDATE phone_otp_challenges SET attempts = attempts + 1 WHERE id = $1",
            challenge["id"],
        )
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid code.")

    async with conn.transaction():
        await conn.execute(
            "UPDATE phone_otp_challenges SET consumed = true WHERE id = $1",
            challenge["id"],
        )
        await conn.execute(
            """
            UPDATE user_profiles
               SET phone = $1, phone_verified = true
             WHERE id = $2
            """,
            challenge["phone"], user["id"],
        )

    updated = await conn.fetchrow(
        """
        SELECT id, handle, nickname, email, phone, phone_verified,
               is_creator, creator_id, avatar_url
        FROM user_profiles WHERE id = $1
        """,
        user["id"],
    )
    return AuthMeResponse(**dict(updated))


# ---------------------------------------------------------------------------
# Creator application — phone verification required.
# ---------------------------------------------------------------------------

@router.post("/creator/apply", response_model=AuthMeResponse, status_code=status.HTTP_201_CREATED)
async def apply_as_creator(
    req: ApplyCreatorRequest,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> AuthMeResponse:
    if not user["phone_verified"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Phone verification required before applying as a creator.",
        )
    if user["is_creator"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Already a creator.",
        )

    handle = req.handle.lstrip("@").strip().lower()
    if not handle:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="handle cannot be empty")

    # Reject duplicate handle on creators.
    exists = await conn.fetchval(
        "SELECT 1 FROM creators WHERE handle = $1", handle,
    )
    if exists:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Handle '{handle}' is already taken.",
        )

    async with conn.transaction():
        creator_id = await conn.fetchval(
            """
            INSERT INTO creators (handle, display_name, bio, country_code)
            VALUES ($1, $2, $3, $4)
            RETURNING id
            """,
            handle, req.display_name, req.bio, req.country_code,
        )
        await conn.execute(
            """
            UPDATE user_profiles
               SET is_creator = true, creator_id = $1
             WHERE id = $2
            """,
            creator_id, user["id"],
        )

    updated = await conn.fetchrow(
        """
        SELECT id, handle, nickname, email, phone, phone_verified,
               is_creator, creator_id, avatar_url
        FROM user_profiles WHERE id = $1
        """,
        user["id"],
    )
    return AuthMeResponse(**dict(updated))


# ---------------------------------------------------------------------------
# OAuth stubs — Instagram + TikTok.
# Google OAuth is handled entirely by Supabase Auth on the frontend; the
# backend just validates the JWT (see dependencies.get_current_user).
# ---------------------------------------------------------------------------

@router.get("/oauth/instagram/start")
async def instagram_oauth_start() -> dict:
    if not settings.instagram_oauth_client_id:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="Instagram OAuth not yet configured. Apply for Facebook Login for Business first.",
        )
    # TODO: return an authorize URL. Full flow:
    #   https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login
    return {"message": "Not implemented — Instagram app approval required."}


@router.get("/oauth/tiktok/start")
async def tiktok_oauth_start() -> dict:
    if not settings.tiktok_oauth_client_key:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="TikTok OAuth not yet configured. Apply for TikTok Login Kit first.",
        )
    # TODO: https://developers.tiktok.com/doc/login-kit-web/
    return {"message": "Not implemented — TikTok app approval required."}
