-- Subscriptions: tracks active subscriptions per (user, creator).
-- Phase 2: free subscriptions can activate immediately; paid plans stay
-- 'pending' until a payment_request is verified (Phase 3).

CREATE TABLE IF NOT EXISTS subscriptions (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id      UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    creator_id   UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
    plan_id      UUID REFERENCES subscription_plans(id) ON DELETE SET NULL,
    status       TEXT NOT NULL DEFAULT 'active'
                 CHECK (status IN ('pending','active','expired','cancelled')),
    expires_at   TIMESTAMPTZ,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, creator_id)
);
CREATE INDEX IF NOT EXISTS idx_subs_user_created
    ON subscriptions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_subs_creator_active
    ON subscriptions(creator_id) WHERE status = 'active';
