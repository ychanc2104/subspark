-- Auth-related columns on user_profiles.
-- Supports: Supabase JWT (google/email), phone verification, OAuth providers.

ALTER TABLE user_profiles
    ADD COLUMN IF NOT EXISTS supabase_user_id UUID UNIQUE,
    ADD COLUMN IF NOT EXISTS email            TEXT UNIQUE,
    ADD COLUMN IF NOT EXISTS phone            TEXT UNIQUE,
    ADD COLUMN IF NOT EXISTS phone_verified   BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS oauth_provider   TEXT, -- 'google' | 'instagram' | 'tiktok' | 'email' | 'phone'
    ADD COLUMN IF NOT EXISTS oauth_provider_id TEXT;

CREATE INDEX IF NOT EXISTS idx_userprofiles_supabase ON user_profiles(supabase_user_id);


-- OTP challenges for phone verification. Rows expire via `expires_at`.
-- For dev we keep the code in plaintext; in production hash it (e.g. bcrypt).
CREATE TABLE IF NOT EXISTS phone_otp_challenges (
    id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone      TEXT NOT NULL,
    code       TEXT NOT NULL,
    attempts   INT  NOT NULL DEFAULT 0,
    purpose    TEXT NOT NULL DEFAULT 'creator_verify'
               CHECK (purpose IN ('creator_verify','login','update_phone')),
    consumed   BOOLEAN NOT NULL DEFAULT false,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_otp_phone_created
    ON phone_otp_challenges(phone, created_at DESC);
