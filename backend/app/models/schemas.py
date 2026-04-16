from __future__ import annotations

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel


# ---------------------------------------------------------------------------
# Creator schemas
# ---------------------------------------------------------------------------

class CreatorCreate(BaseModel):
    handle: str
    display_name: str
    bio: Optional[str] = None
    tiktok_url: Optional[str] = None
    country_code: Optional[str] = None


class CreatorUpdate(BaseModel):
    display_name: Optional[str] = None
    bio: Optional[str] = None
    tiktok_url: Optional[str] = None
    is_active: Optional[bool] = None
    country_code: Optional[str] = None


class CreatorResponse(BaseModel):
    id: UUID
    handle: str
    display_name: str
    bio: Optional[str]
    tiktok_url: Optional[str]
    is_active: bool
    tier: str
    country_code: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Content schemas
# ---------------------------------------------------------------------------

class ContentResponse(BaseModel):
    id: UUID
    creator_id: UUID
    external_id: str
    external_url: Optional[str]
    thumbnail_url: Optional[str]
    original_desc: Optional[str]
    hashtags: Optional[list[str]]
    lang_detected: Optional[str]
    view_count: int
    like_count: int
    published_at: Optional[datetime]
    scraped_at: datetime

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Pending creator schemas
# ---------------------------------------------------------------------------

class PendingCreatorResponse(BaseModel):
    id: UUID
    tiktok_handle: str
    discovered_via: Optional[str]
    follower_count: Optional[int]
    lang_detected: Optional[str]
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Sync result schema
# ---------------------------------------------------------------------------

class SyncResult(BaseModel):
    handle: str
    synced_count: int
    skipped_count: int
    errors: list[str]
