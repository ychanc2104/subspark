"""
TikTok scraper using TikTokApi (Playwright-based).

Requires:
1. pip install TikTokApi playwright
2. playwright install chromium
3. A valid ms_token from TikTok cookies (see README for how to get it)

For Phase 1 local testing, falls back to mock data if ms_token is not set.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any
from uuid import UUID

import asyncpg
import redis.asyncio as aioredis

from app.config import settings
from app.models.schemas import SyncResult

logger = logging.getLogger(__name__)

# Redis TTL for dedup keys: 90 days in seconds
_DEDUP_TTL_SECONDS = 7_776_000


def _redis_key(external_id: str) -> str:
    return f"tiktok:video:{external_id}"


# ---------------------------------------------------------------------------
# Mock data — returned when ms_token is not configured
# ---------------------------------------------------------------------------

def _mock_videos(handle: str) -> list[dict]:
    """Return 3 fake video dicts for local testing without a TikTok token."""
    now = datetime.now(tz=timezone.utc)
    return [
        {
            "external_id": f"mock_{handle}_001",
            "external_url": f"https://www.tiktok.com/@{handle}/video/mock_001",
            "thumbnail_url": "https://via.placeholder.com/360x640?text=Mock+Video+1",
            "original_desc": "Sample video 1 #test #mock",
            "hashtags": ["test", "mock"],
            "view_count": 12345,
            "like_count": 678,
            "comment_count": 42,
            "share_count": 10,
            "music_title": "Mock Song - Artist A",
            "published_at": now.isoformat(),
        },
        {
            "external_id": f"mock_{handle}_002",
            "external_url": f"https://www.tiktok.com/@{handle}/video/mock_002",
            "thumbnail_url": "https://via.placeholder.com/360x640?text=Mock+Video+2",
            "original_desc": "Sample video 2 — เนื้อหาทดสอบ #thai",
            "hashtags": ["thai"],
            "view_count": 9876,
            "like_count": 543,
            "comment_count": 21,
            "share_count": 5,
            "music_title": "Mock Song - Artist B",
            "published_at": now.isoformat(),
        },
        {
            "external_id": f"mock_{handle}_003",
            "external_url": f"https://www.tiktok.com/@{handle}/video/mock_003",
            "thumbnail_url": "https://via.placeholder.com/360x640?text=Mock+Video+3",
            "original_desc": "Sample video 3 — Konten uji coba #indonesia",
            "hashtags": ["indonesia"],
            "view_count": 7654,
            "like_count": 321,
            "comment_count": 15,
            "share_count": 3,
            "music_title": "Mock Song - Artist C",
            "published_at": now.isoformat(),
        },
    ]


# ---------------------------------------------------------------------------
# Real scraper — only used when ms_token is configured
# ---------------------------------------------------------------------------

async def _fetch_via_tiktokapi(handle: str, count: int) -> list[dict]:
    """Use TikTokApi (Playwright-based) to fetch videos for a user."""
    from TikTokApi import TikTokApi  # imported lazily to avoid startup cost in mock mode

    videos: list[dict] = []

    async with TikTokApi() as api:
        await api.create_sessions(
            ms_tokens=[settings.tiktok_ms_token],
            num_sessions=1,
            sleep_after=3,
            headless=True,
        )

        user = api.user(username=handle)
        async for video in user.videos(count=count):
            try:
                video_id: str = video.id
                stats: Any = video.stats or {}
                desc: str = video.desc or ""

                # Extract hashtags from challenges / desc words
                hashtags: list[str] = []
                if hasattr(video, "challenges") and video.challenges:
                    hashtags = [c.title for c in video.challenges if hasattr(c, "title")]
                else:
                    hashtags = [
                        word.lstrip("#")
                        for word in desc.split()
                        if word.startswith("#")
                    ]

                # Music info
                music_title: str | None = None
                if hasattr(video, "music") and video.music:
                    music = video.music
                    title = getattr(music, "title", None)
                    author = getattr(music, "author", None)
                    if title:
                        music_title = f"{title} - {author}" if author else title

                # Published timestamp
                published_at: str | None = None
                create_time = getattr(video, "create_time", None)
                if create_time:
                    if isinstance(create_time, (int, float)):
                        published_at = datetime.fromtimestamp(
                            create_time, tz=timezone.utc
                        ).isoformat()
                    elif isinstance(create_time, datetime):
                        published_at = create_time.astimezone(timezone.utc).isoformat()

                # Thumbnail — prefer dynamic cover, fall back to cover
                thumbnail_url: str | None = None
                if hasattr(video, "video") and video.video:
                    thumbnail_url = getattr(video.video, "dynamic_cover", None) or getattr(
                        video.video, "cover", None
                    )

                videos.append(
                    {
                        "external_id": video_id,
                        "external_url": f"https://www.tiktok.com/@{handle}/video/{video_id}",
                        "thumbnail_url": thumbnail_url,
                        "original_desc": desc,
                        "hashtags": hashtags,
                        "view_count": stats.get("playCount", 0),
                        "like_count": stats.get("diggCount", 0),
                        "comment_count": stats.get("commentCount", 0),
                        "share_count": stats.get("shareCount", 0),
                        "music_title": music_title,
                        "published_at": published_at,
                    }
                )
            except Exception as exc:
                logger.warning("Failed to parse video for @%s: %s", handle, exc)
                continue

    return videos


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

async def scrape_user_videos(handle: str, count: int = 30) -> list[dict]:
    """
    Fetch up to `count` recent videos for TikTok `handle`.

    Returns mock data when settings.tiktok_ms_token is not set, which lets
    the full sync pipeline work in local development without a TikTok account.
    """
    if not settings.tiktok_ms_token:
        logger.info(
            "TIKTOK_MS_TOKEN not set — returning mock data for @%s", handle
        )
        return _mock_videos(handle)

    try:
        return await _fetch_via_tiktokapi(handle, count)
    except Exception as exc:
        logger.error("TikTokApi error for @%s: %s", handle, exc)
        return []


async def sync_creator(
    handle: str,
    pool: asyncpg.Connection,
    redis_client: aioredis.Redis,
) -> SyncResult:
    """
    Scrape recent videos for `handle` and persist new ones to the database.

    De-duplication is performed via Redis: each video_id is stored with a
    90-day TTL.  Conflicts on external_id are also handled at the DB level
    via ON CONFLICT DO NOTHING.

    Args:
        handle:       TikTok username (without @).
        pool:         Active asyncpg connection (injected by FastAPI dependency).
        redis_client: Active Redis client (injected by FastAPI dependency).

    Returns:
        SyncResult with counts of synced, skipped, and error messages.
    """
    synced = 0
    skipped = 0
    errors: list[str] = []

    # 1. Fetch creator_id from DB
    creator_row = await pool.fetchrow(
        "SELECT id FROM creators WHERE handle = $1 AND is_active = true",
        handle,
    )
    if creator_row is None:
        return SyncResult(
            handle=handle,
            synced_count=0,
            skipped_count=0,
            errors=[f"Creator '@{handle}' not found or inactive."],
        )

    creator_id: UUID = creator_row["id"]

    # 2. Scrape videos (mock or real)
    try:
        videos = await scrape_user_videos(handle)
    except Exception as exc:
        return SyncResult(
            handle=handle,
            synced_count=0,
            skipped_count=0,
            errors=[f"Scrape failed: {exc}"],
        )

    # 3. Process each video
    for video in videos:
        external_id: str = video.get("external_id", "")
        if not external_id:
            errors.append("Skipped video with no external_id.")
            continue

        redis_key = _redis_key(external_id)

        # Redis dedup check
        try:
            already_seen = await redis_client.exists(redis_key)
        except Exception as exc:
            logger.warning("Redis check failed for %s: %s", redis_key, exc)
            already_seen = False

        if already_seen:
            skipped += 1
            continue

        # Parse published_at
        published_at: datetime | None = None
        raw_ts = video.get("published_at")
        if raw_ts:
            try:
                if isinstance(raw_ts, str):
                    published_at = datetime.fromisoformat(raw_ts)
                elif isinstance(raw_ts, datetime):
                    published_at = raw_ts
            except ValueError:
                logger.warning("Could not parse published_at '%s' for %s", raw_ts, external_id)

        # Insert into DB — ignore on conflict so re-runs are safe
        try:
            result = await pool.execute(
                """
                INSERT INTO contents (
                    creator_id, platform, external_id, external_url,
                    thumbnail_url, original_desc, hashtags,
                    view_count, like_count, comment_count, share_count,
                    music_title, published_at
                )
                VALUES ($1, 'tiktok', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
                ON CONFLICT (external_id) DO NOTHING
                """,
                creator_id,
                external_id,
                video.get("external_url"),
                video.get("thumbnail_url"),
                video.get("original_desc"),
                video.get("hashtags") or [],
                video.get("view_count", 0),
                video.get("like_count", 0),
                video.get("comment_count", 0),
                video.get("share_count", 0),
                video.get("music_title"),
                published_at,
            )

            # asyncpg returns "INSERT 0 <rows>" — parse to check if a row was inserted
            inserted = result.split()[-1] if result else "0"
            if inserted == "1":
                synced += 1
                # Mark in Redis so subsequent syncs skip it
                try:
                    await redis_client.set(redis_key, "1", ex=_DEDUP_TTL_SECONDS)
                except Exception as exc:
                    logger.warning("Redis SET failed for %s: %s", redis_key, exc)
            else:
                # ON CONFLICT — already in DB but not in Redis; backfill Redis
                skipped += 1
                try:
                    await redis_client.set(redis_key, "1", ex=_DEDUP_TTL_SECONDS)
                except Exception as exc:
                    logger.warning("Redis SET (backfill) failed for %s: %s", redis_key, exc)

        except Exception as exc:
            error_msg = f"DB insert failed for {external_id}: {exc}"
            logger.error(error_msg)
            errors.append(error_msg)

    logger.info(
        "Sync complete for @%s: %d synced, %d skipped, %d errors",
        handle,
        synced,
        skipped,
        len(errors),
    )

    return SyncResult(
        handle=handle,
        synced_count=synced,
        skipped_count=skipped,
        errors=errors,
    )
