-- Phase 1+ feature tables: subscription plans, native posts, user profiles,
-- conversations, messages, notifications.
--
-- Runs after 001_initial.sql (Postgres docker-entrypoint-initdb.d orders by filename).

-- ---------------------------------------------------------------------------
-- Extend creators with display fields the frontend CreatorProfile needs.
-- ---------------------------------------------------------------------------
ALTER TABLE creators
    ADD COLUMN IF NOT EXISTS avatar_color TEXT,
    ADD COLUMN IF NOT EXISTS banner_color TEXT,
    ADD COLUMN IF NOT EXISTS banner_url   TEXT,
    ADD COLUMN IF NOT EXISTS like_count   BIGINT NOT NULL DEFAULT 0;


-- ---------------------------------------------------------------------------
-- Subscription plans (per-creator tiers)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS subscription_plans (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    creator_id  UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
    slug        TEXT NOT NULL,
    name        TEXT NOT NULL,
    price       INT  NOT NULL,
    currency    TEXT NOT NULL DEFAULT 'TWD',
    perks       TEXT[] NOT NULL DEFAULT '{}',
    sort_order  INT  NOT NULL DEFAULT 0,
    is_active   BOOLEAN NOT NULL DEFAULT true,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (creator_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_plans_creator ON subscription_plans(creator_id);


-- ---------------------------------------------------------------------------
-- Creator posts — native articles only (no scraped or embedded video posts).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS creator_posts (
    id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    creator_id       UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
    title            TEXT,
    body             TEXT NOT NULL,
    audience         TEXT NOT NULL DEFAULT 'public'
                     CHECK (audience IN ('public','follow','subscribers','premium','private')),
    copyright        TEXT NOT NULL DEFAULT 'original',
    like_count       INT  NOT NULL DEFAULT 0,
    save_count       INT  NOT NULL DEFAULT 0,
    tip_count        INT  NOT NULL DEFAULT 0,
    view_count_label TEXT,
    published_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    scheduled_at     TIMESTAMPTZ,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cposts_creator_published
    ON creator_posts(creator_id, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_cposts_published
    ON creator_posts(published_at DESC);


-- ---------------------------------------------------------------------------
-- User profiles. Phase 1: populated by a single dev user (see 003_seed.sql).
-- Phase 2+: will be keyed to Supabase auth.users(id).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_profiles (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    handle       TEXT UNIQUE NOT NULL,
    nickname     TEXT NOT NULL,
    nationality  TEXT,
    avatar_url   TEXT,
    banner_url   TEXT,
    bio          TEXT NOT NULL DEFAULT '',
    is_creator   BOOLEAN NOT NULL DEFAULT false,
    creator_id   UUID REFERENCES creators(id) ON DELETE SET NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ---------------------------------------------------------------------------
-- Conversations (1:1 between a user and a creator)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS conversations (
    id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id                UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    participant_creator_id UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
    is_priority            BOOLEAN NOT NULL DEFAULT false,
    last_message_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, participant_creator_id)
);
CREATE INDEX IF NOT EXISTS idx_convs_user_lastmsg
    ON conversations(user_id, last_message_at DESC);


-- ---------------------------------------------------------------------------
-- Messages
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS messages (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_type     TEXT NOT NULL CHECK (sender_type IN ('user','creator','system')),
    body            TEXT NOT NULL,
    tip_amount      INT,
    is_read         BOOLEAN NOT NULL DEFAULT false,
    sent_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_messages_conv_sent
    ON messages(conversation_id, sent_at);


-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id    UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    type       TEXT NOT NULL CHECK (type IN ('like','comment','subscribe','tip','payment','new_post')),
    actor_name TEXT NOT NULL,
    body       TEXT NOT NULL,
    link_to    TEXT,
    is_read    BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifs_user_created
    ON notifications(user_id, created_at DESC);
