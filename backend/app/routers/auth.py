import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

import asyncpg
import jwt
from fastapi import APIRouter, Depends, HTTPException, status

from app.config import settings
from app.dependencies import get_current_user, get_db
from app.models.schemas import (
    ApplyCreatorRequest,
    AuthLoginResponse,
    AuthMeResponse,
    CreatorApplicationResponse,
    PublicSendOtpRequest,
    PublicVerifyOtpRequest,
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


def _issue_app_access_token(user_id: UUID) -> str:
    exp = datetime.now(timezone.utc) + timedelta(days=7)
    payload = {
        "sub": str(user_id),
        "aud": "aiqan-app",
        "typ": "app",
        "exp": exp,
    }
    return jwt.encode(payload, settings.app_jwt_secret, algorithm="HS256")


async def _get_test_otp_override(conn: asyncpg.Connection, phone: str) -> asyncpg.Record | None:
    if not settings.enable_test_otp_override:
        return None
    return await conn.fetchrow(
        """
        SELECT phone, code
        FROM test_otp_overrides
        WHERE phone = $1 AND is_active = true
        LIMIT 1
        """,
        phone,
    )


@router.post("/phone/send-otp", response_model=SendOtpResponse)
async def send_phone_otp(
    req: SendOtpRequest,
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> SendOtpResponse:
    override = await _get_test_otp_override(conn, req.phone)

    # Simple rate-limit: reject if a non-consumed, unexpired challenge exists within 30s.
    if override is None:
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

    code = override["code"] if override is not None else _generate_otp(settings.otp_code_length)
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


@router.post("/phone/public/send-otp", response_model=SendOtpResponse)
async def send_public_phone_otp(
    req: PublicSendOtpRequest,
    conn: asyncpg.Connection = Depends(get_db),
) -> SendOtpResponse:
    override = await _get_test_otp_override(conn, req.phone)
    if override is None:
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

    code = override["code"] if override is not None else _generate_otp(settings.otp_code_length)
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=settings.otp_ttl_seconds)
    challenge_id = await conn.fetchval(
        """
        INSERT INTO phone_otp_challenges (phone, code, purpose, expires_at)
        VALUES ($1, $2, 'login', $3)
        RETURNING id
        """,
        req.phone,
        code,
        expires_at,
    )

    provider = get_sms_provider()
    message = f"【AiQan】驗證碼：{code}，{settings.otp_ttl_seconds // 60} 分鐘內有效。"
    try:
        await provider.send(req.phone, message)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to send SMS: {exc.__class__.__name__}",
        ) from exc

    return SendOtpResponse(challenge_id=challenge_id, expires_in_seconds=settings.otp_ttl_seconds)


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

    override = await _get_test_otp_override(conn, challenge["phone"])
    is_override = override is not None and req.code.strip() == override["code"]

    if challenge["consumed"] and not is_override:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Challenge already used.")
    if challenge["expires_at"] < datetime.now(timezone.utc) and not is_override:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Challenge expired.")
    if challenge["attempts"] >= settings.otp_max_attempts and not is_override:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many attempts.")

    if not is_override and challenge["code"] != req.code.strip():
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


@router.post("/phone/public/verify-otp", response_model=AuthLoginResponse)
async def verify_public_phone_otp(
    req: PublicVerifyOtpRequest,
    conn: asyncpg.Connection = Depends(get_db),
) -> AuthLoginResponse:
    challenge = await conn.fetchrow(
        """
        SELECT id, phone, code, attempts, consumed, expires_at
        FROM phone_otp_challenges
        WHERE id = $1
        """,
        req.challenge_id,
    )
    if challenge is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Challenge not found.")
    override = await _get_test_otp_override(conn, challenge["phone"])
    is_override = override is not None and req.code.strip() == override["code"]

    if challenge["consumed"] and not is_override:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Challenge already used.")
    if challenge["expires_at"] < datetime.now(timezone.utc) and not is_override:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Challenge expired.")
    if challenge["attempts"] >= settings.otp_max_attempts and not is_override:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many attempts.")

    if not is_override and challenge["code"] != req.code.strip():
        await conn.execute(
            "UPDATE phone_otp_challenges SET attempts = attempts + 1 WHERE id = $1",
            challenge["id"],
        )
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid code.")

    phone = challenge["phone"]

    async with conn.transaction():
        await conn.execute(
            "UPDATE phone_otp_challenges SET consumed = true WHERE id = $1",
            challenge["id"],
        )

        user = await conn.fetchrow(
            """
            SELECT id, handle, nickname, email, phone, phone_verified,
                   is_creator, creator_id, avatar_url
            FROM user_profiles
            WHERE phone = $1
            """,
            phone,
        )

        if user is None:
            nickname = (req.nickname or f"user-{phone[-4:]}").strip() or f"user-{phone[-4:]}"
            handle_seed = "".join(ch for ch in nickname.lower() if ch.isalnum())[:12] or "user"
            handle = f"@{handle_seed}-{secrets.randbelow(10000):04d}"

            user = await conn.fetchrow(
                """
                INSERT INTO user_profiles (
                    handle, nickname, phone, phone_verified, oauth_provider
                ) VALUES ($1, $2, $3, true, 'phone')
                RETURNING id, handle, nickname, email, phone, phone_verified,
                          is_creator, creator_id, avatar_url
                """,
                handle,
                nickname,
                phone,
            )
        else:
            user = await conn.fetchrow(
                """
                UPDATE user_profiles
                SET phone_verified = true,
                    oauth_provider = COALESCE(oauth_provider, 'phone')
                WHERE id = $1
                RETURNING id, handle, nickname, email, phone, phone_verified,
                          is_creator, creator_id, avatar_url
                """,
                user["id"],
            )

    token = _issue_app_access_token(user["id"])
    return AuthLoginResponse(access_token=token, user=AuthMeResponse(**dict(user)))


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

    pending = await conn.fetchval(
        """
        SELECT 1
        FROM creator_applications
        WHERE user_id = $1 AND status = 'pending'
        LIMIT 1
        """,
        user["id"],
    )
    if pending:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You already have a pending creator application.",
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

    await conn.execute(
        """
        INSERT INTO creator_applications (
            user_id,
            status,
            handle,
            display_name,
            bio,
            country_code,
            category,
            website,
            instagram,
            social_handle
        )
        VALUES ($1, 'pending', $2, $3, $4, $5, $6, $7, $8, $9)
        """,
        user["id"],
        handle,
        req.display_name,
        req.bio,
        req.country_code,
        req.category,
        req.website,
        req.instagram,
        req.social_handle,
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


@router.get("/creator/application/me", response_model=CreatorApplicationResponse | None)
async def get_my_creator_application(
    conn: asyncpg.Connection = Depends(get_db),
    user: asyncpg.Record = Depends(get_current_user),
) -> CreatorApplicationResponse | None:
    row = await conn.fetchrow(
        """
        SELECT id, status, handle, display_name, bio, country_code,
               category, website, instagram, social_handle,
               review_note, created_at, reviewed_at
        FROM creator_applications
        WHERE user_id = $1
        ORDER BY created_at DESC
        LIMIT 1
        """,
        user["id"],
    )
    if row is None:
        return None

    return CreatorApplicationResponse(**dict(row))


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
