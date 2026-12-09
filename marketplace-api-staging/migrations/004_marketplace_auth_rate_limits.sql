-- Persistent per-phone resend controls for OTP challenge issuance.
-- HMAC(phone) is stored instead of a second plaintext phone-number copy.

BEGIN;

CREATE TABLE IF NOT EXISTS marketplace_auth_send_limits (
  phone_hmac BYTEA PRIMARY KEY CHECK (octet_length(phone_hmac) = 32),
  sent_at TIMESTAMPTZ[] NOT NULL DEFAULT ARRAY[]::TIMESTAMPTZ[],
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (cardinality(sent_at) <= 10)
);

REVOKE ALL ON marketplace_auth_send_limits FROM PUBLIC;
REVOKE ALL ON marketplace_auth_send_limits FROM marketplace_app;
GRANT SELECT, INSERT, UPDATE ON marketplace_auth_send_limits TO marketplace_auth_service;

ALTER TABLE marketplace_auth_send_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace_auth_send_limits FORCE ROW LEVEL SECURITY;

CREATE POLICY auth_send_limit_service_only ON marketplace_auth_send_limits
  FOR ALL TO marketplace_auth_service USING (true) WITH CHECK (true);

COMMIT;
