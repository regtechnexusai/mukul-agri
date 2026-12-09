-- MUKUL authentication persistence schema. Not applied to any database.
-- Never persist raw OTPs, raw session tokens, cookies or provider credentials.

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'marketplace_auth_service') THEN
    CREATE ROLE marketplace_auth_service NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS marketplace_auth_challenges (
  challenge_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_e164 TEXT NOT NULL CHECK (phone_e164 ~ '^\\+8801[3-9][0-9]{8}$'),
  purpose TEXT NOT NULL CHECK (purpose IN ('sign_in','registration','phone_change')),
  otp_hmac BYTEA NOT NULL CHECK (octet_length(otp_hmac) = 32),
  hmac_key_version TEXT NOT NULL CHECK (length(hmac_key_version) BETWEEN 1 AND 40),
  attempt_count SMALLINT NOT NULL DEFAULT 0 CHECK (attempt_count BETWEEN 0 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  invalidated_at TIMESTAMPTZ,
  CHECK (expires_at > created_at AND expires_at <= created_at + INTERVAL '5 minutes'),
  CHECK (consumed_at IS NULL OR consumed_at >= created_at),
  CHECK (invalidated_at IS NULL OR invalidated_at >= created_at)
);
CREATE INDEX IF NOT EXISTS idx_marketplace_auth_challenges_phone_created
  ON marketplace_auth_challenges(phone_e164, purpose, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_marketplace_auth_challenges_expiry
  ON marketplace_auth_challenges(expires_at)
  WHERE consumed_at IS NULL AND invalidated_at IS NULL;

CREATE TABLE IF NOT EXISTS marketplace_auth_sessions (
  session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES marketplace_accounts(account_id) ON DELETE RESTRICT,
  token_digest BYTEA NOT NULL UNIQUE CHECK (octet_length(token_digest) = 32),
  csrf_token_digest BYTEA NOT NULL CHECK (octet_length(csrf_token_digest) = 32),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  idle_expires_at TIMESTAMPTZ NOT NULL,
  absolute_expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  revoke_reason TEXT CHECK (revoke_reason IS NULL OR revoke_reason IN
    ('logout','rotation','account_suspended','security_event','admin_action')),
  CHECK (idle_expires_at > created_at),
  CHECK (absolute_expires_at > created_at),
  CHECK (idle_expires_at <= absolute_expires_at),
  CHECK (revoked_at IS NULL OR revoked_at >= created_at)
);
CREATE INDEX IF NOT EXISTS idx_marketplace_auth_sessions_account
  ON marketplace_auth_sessions(account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_marketplace_auth_sessions_expiry
  ON marketplace_auth_sessions(idle_expires_at, absolute_expires_at)
  WHERE revoked_at IS NULL;

REVOKE ALL ON marketplace_auth_challenges, marketplace_auth_sessions FROM PUBLIC;
REVOKE ALL ON marketplace_auth_challenges, marketplace_auth_sessions FROM marketplace_app;
GRANT USAGE ON SCHEMA public TO marketplace_auth_service;
GRANT SELECT, INSERT, UPDATE ON marketplace_auth_challenges TO marketplace_auth_service;
GRANT SELECT, INSERT, UPDATE ON marketplace_auth_sessions TO marketplace_auth_service;

ALTER TABLE marketplace_auth_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace_auth_challenges FORCE ROW LEVEL SECURITY;
ALTER TABLE marketplace_auth_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace_auth_sessions FORCE ROW LEVEL SECURITY;

CREATE POLICY auth_challenge_service_only ON marketplace_auth_challenges
  FOR ALL TO marketplace_auth_service USING (true) WITH CHECK (true);
CREATE POLICY auth_session_service_only ON marketplace_auth_sessions
  FOR ALL TO marketplace_auth_service USING (true) WITH CHECK (true);

COMMIT;
