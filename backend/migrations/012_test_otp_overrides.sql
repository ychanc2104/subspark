-- Test-only fixed OTP overrides.
-- Enable at runtime with ENABLE_TEST_OTP_OVERRIDE=true.

CREATE TABLE IF NOT EXISTS test_otp_overrides (
    phone      TEXT PRIMARY KEY,
    code       TEXT NOT NULL,
    is_active  BOOLEAN NOT NULL DEFAULT true,
    note       TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO test_otp_overrides (phone, code, is_active, note)
VALUES ('+886900123456', '298198', true, 'Local test fixed login OTP')
ON CONFLICT (phone) DO UPDATE
SET code = EXCLUDED.code,
    is_active = EXCLUDED.is_active,
    note = EXCLUDED.note,
    updated_at = NOW();

