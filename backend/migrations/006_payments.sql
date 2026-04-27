-- Payment requests — tracks a subscription purchase from creation to completion.
-- Initially supports ECPay (綠界); `provider` column leaves room for other gateways
-- (LINE Pay, SinoPac VA, etc) later.

CREATE TABLE IF NOT EXISTS payment_requests (
    id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id               UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    creator_id            UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
    plan_id               UUID NOT NULL REFERENCES subscription_plans(id) ON DELETE CASCADE,

    provider              TEXT NOT NULL DEFAULT 'ecpay'
                          CHECK (provider IN ('ecpay','sinopac','line_pay','manual')),
    -- ECPay `MerchantTradeNo` (max 20 chars, unique per merchant).
    merchant_trade_no     TEXT NOT NULL UNIQUE,
    amount                INT NOT NULL,
    currency              TEXT NOT NULL DEFAULT 'TWD',

    status                TEXT NOT NULL DEFAULT 'pending'
                          CHECK (status IN ('pending','paid','failed','cancelled','expired')),
    -- Gateway-reported data (populated by webhook)
    provider_payment_type TEXT,
    provider_trade_no     TEXT,
    raw_callback          JSONB,

    verified_at           TIMESTAMPTZ,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_payreq_user_created
    ON payment_requests(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payreq_status
    ON payment_requests(status);
