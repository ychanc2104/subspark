-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Creators table: registered creator profiles.
-- Additional display/metadata fields are added in 002_features.sql.
CREATE TABLE IF NOT EXISTS creators (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    handle          TEXT NOT NULL UNIQUE,
    display_name    TEXT NOT NULL,
    bio             TEXT,
    avatar_url      TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT true,
    tier            TEXT NOT NULL DEFAULT 'standard',
    country_code    TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
