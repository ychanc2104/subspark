-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Creators table: curated TikTok/IG accounts for Southeast Asian communities
CREATE TABLE IF NOT EXISTS creators (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    handle          TEXT NOT NULL UNIQUE,
    display_name    TEXT NOT NULL,
    bio             TEXT,
    avatar_url      TEXT,
    tiktok_url      TEXT,
    ig_url          TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT true,
    tier            TEXT NOT NULL DEFAULT 'standard',
    country_code    TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Contents table: scraped video records
CREATE TABLE IF NOT EXISTS contents (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    creator_id      UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
    platform        TEXT NOT NULL DEFAULT 'tiktok',
    external_id     TEXT NOT NULL UNIQUE,
    external_url    TEXT,
    thumbnail_url   TEXT,
    original_desc   TEXT,
    translations    JSONB NOT NULL DEFAULT '{}',
    hashtags        TEXT[],
    lang_detected   TEXT,
    view_count      BIGINT NOT NULL DEFAULT 0,
    like_count      BIGINT NOT NULL DEFAULT 0,
    comment_count   INT NOT NULL DEFAULT 0,
    share_count     INT NOT NULL DEFAULT 0,
    music_title     TEXT,
    is_premium      BOOLEAN NOT NULL DEFAULT false,
    is_visible      BOOLEAN NOT NULL DEFAULT true,
    source_type     TEXT NOT NULL DEFAULT 'manual',
    published_at    TIMESTAMPTZ,
    scraped_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Pending creators: discovered but not yet approved accounts
CREATE TABLE IF NOT EXISTS pending_creators (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tiktok_handle   TEXT NOT NULL UNIQUE,
    discovered_via  TEXT,
    sample_video_url TEXT,
    follower_count  INT,
    lang_detected   TEXT,
    status          TEXT NOT NULL DEFAULT 'pending',
    reviewed_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_contents_creator
    ON contents(creator_id);

CREATE INDEX IF NOT EXISTS idx_contents_published
    ON contents(published_at DESC NULLS LAST);

CREATE INDEX IF NOT EXISTS idx_contents_external_id
    ON contents(external_id);

CREATE INDEX IF NOT EXISTS idx_pending_creators_status
    ON pending_creators(status);
