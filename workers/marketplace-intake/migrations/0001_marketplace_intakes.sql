PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS marketplace_intakes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_id TEXT NOT NULL UNIQUE,
  idempotency_hash TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('buyer', 'seller')),
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  mobile TEXT NOT NULL CHECK (length(mobile) BETWEEN 11 AND 16),
  product TEXT NOT NULL CHECK (length(product) BETWEEN 1 AND 100),
  category TEXT NOT NULL DEFAULT '',
  quantity REAL NOT NULL CHECK (quantity > 0 AND quantity <= 1000000),
  unit TEXT NOT NULL,
  price_bdt REAL CHECK (price_bdt IS NULL OR price_bdt > 0),
  district TEXT NOT NULL,
  availability TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  required_by TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending_contact_verification'
    CHECK (status IN ('pending_contact_verification', 'verified_pending_review', 'rejected', 'withdrawn', 'expired')),
  contact_verified INTEGER NOT NULL DEFAULT 0 CHECK (contact_verified IN (0, 1)),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_marketplace_intakes_status_created
  ON marketplace_intakes(status, created_at);
CREATE INDEX IF NOT EXISTS idx_marketplace_intakes_expiry
  ON marketplace_intakes(expires_at);

CREATE TABLE IF NOT EXISTS marketplace_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_id TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('intake_received', 'contact_verified', 'review_approved', 'review_rejected', 'withdrawn', 'expired', 'deleted')),
  created_at TEXT NOT NULL,
  FOREIGN KEY (reference_id) REFERENCES marketplace_intakes(reference_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_marketplace_audit_reference
  ON marketplace_audit(reference_id, created_at);

-- No public listing, search, seller directory, admin, OTP or counterparty-contact endpoint is created here.
-- Intake PII is scheduled for 90-day expiry; deploy a separately reviewed retention job before production use.
