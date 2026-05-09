-- Creator application workflow table.
-- Keeps registration/application payload and review state before granting creator role.

CREATE TABLE IF NOT EXISTS creator_applications (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id       UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    status        TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','approved','rejected','cancelled')),
    handle        TEXT NOT NULL,
    display_name  TEXT NOT NULL,
    bio           TEXT,
    country_code  TEXT,
    category      TEXT,
    website       TEXT,
    instagram     TEXT,
    social_handle TEXT,
    review_note   TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_at   TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_creator_applications_user_created
    ON creator_applications(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_creator_applications_status
    ON creator_applications(status);

-- At most one pending application per user.
CREATE UNIQUE INDEX IF NOT EXISTS idx_creator_applications_one_pending_per_user
    ON creator_applications(user_id)
    WHERE status = 'pending';

