-- Creator portal tables for /creator/studio, /creator/settings, and /creator/withdraw pages.

CREATE TABLE IF NOT EXISTS creator_settings (
	creator_id UUID PRIMARY KEY REFERENCES creators(id) ON DELETE CASCADE,
	monthly_price INT NOT NULL DEFAULT 199,
	single_unlock_price INT NOT NULL DEFAULT 49,
	allow_non_subscriber_comment BOOLEAN NOT NULL DEFAULT true,
	watermark_enabled BOOLEAN NOT NULL DEFAULT true,
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS creator_payout_accounts (
	id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
	creator_id UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
	bank_code TEXT NOT NULL,
	bank_account_no TEXT NOT NULL,
	account_name TEXT,
	is_active BOOLEAN NOT NULL DEFAULT true,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_payout_creator_created
	ON creator_payout_accounts(creator_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payout_one_active_per_creator
	ON creator_payout_accounts(creator_id)
	WHERE is_active = true;

CREATE TABLE IF NOT EXISTS withdraw_requests (
	id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
	creator_id UUID NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
	payout_account_id UUID NOT NULL REFERENCES creator_payout_accounts(id) ON DELETE RESTRICT,
	request_no TEXT NOT NULL UNIQUE,
	amount INT NOT NULL CHECK (amount > 0),
	fee INT NOT NULL DEFAULT 0 CHECK (fee >= 0),
	net_amount INT NOT NULL CHECK (net_amount >= 0),
	status TEXT NOT NULL DEFAULT 'pending'
		   CHECK (status IN ('pending','processing','approved','paid','rejected','cancelled')),
	note TEXT,
	reviewed_note TEXT,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	reviewed_at TIMESTAMPTZ,
	paid_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_withdraw_creator_created
	ON withdraw_requests(creator_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_withdraw_status
	ON withdraw_requests(status);

-- Local dev convenience: link the seeded dev user to a creator profile if missing.
UPDATE user_profiles
SET creator_id = '10000000-0000-0000-0000-000000000001'
WHERE id = '00000000-0000-0000-0000-000000000001'
  AND is_creator = true
  AND creator_id IS NULL;

