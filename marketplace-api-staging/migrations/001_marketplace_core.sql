-- MUKUL marketplace core schema foundation (PostgreSQL).
-- Design/migration artifact only. Not automatically applied to any database.
-- Requires a dedicated database and a non-owner application role.
-- Authentication/OTP secrets and identity documents must live outside these tables.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS marketplace_accounts (
  account_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_role TEXT NOT NULL CHECK (account_role IN ('buyer','seller','admin','reviewer')),
  display_name TEXT NOT NULL CHECK (length(trim(display_name)) BETWEEN 2 AND 160),
  email_normalized TEXT,
  mobile_e164 TEXT,
  email_verified_at TIMESTAMPTZ,
  mobile_verified_at TIMESTAMPTZ,
  account_status TEXT NOT NULL DEFAULT 'pending_verification'
    CHECK (account_status IN ('pending_verification','active','suspended','closed')),
  preferred_language TEXT NOT NULL DEFAULT 'bn'
    CHECK (preferred_language IN ('bn','en')),
  terms_version TEXT,
  terms_accepted_at TIMESTAMPTZ,
  privacy_version TEXT,
  privacy_acknowledged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (email_normalized IS NOT NULL OR mobile_e164 IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_marketplace_accounts_email
  ON marketplace_accounts(email_normalized) WHERE email_normalized IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_marketplace_accounts_mobile
  ON marketplace_accounts(mobile_e164) WHERE mobile_e164 IS NOT NULL;

CREATE TABLE IF NOT EXISTS marketplace_buyer_profiles (
  account_id UUID PRIMARY KEY REFERENCES marketplace_accounts(account_id) ON DELETE RESTRICT,
  buyer_type TEXT NOT NULL CHECK (buyer_type IN
    ('individual_farmer','retailer','wholesaler','processor','institution','other')),
  district_code TEXT NOT NULL,
  organization_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS marketplace_seller_profiles (
  account_id UUID PRIMARY KEY REFERENCES marketplace_accounts(account_id) ON DELETE RESTRICT,
  seller_type TEXT NOT NULL CHECK (seller_type IN
    ('farmer','cooperative','producer_group','trader','input_supplier','service_provider','other')),
  legal_or_trading_name TEXT NOT NULL,
  district_code TEXT NOT NULL,
  seller_status TEXT NOT NULL DEFAULT 'submitted'
    CHECK (seller_status IN ('submitted','under_review','approved','rejected','suspended')),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((seller_status = 'approved' AND approved_at IS NOT NULL)
      OR seller_status <> 'approved')
);

CREATE TABLE IF NOT EXISTS marketplace_reviews (
  review_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_account_id UUID NOT NULL REFERENCES marketplace_accounts(account_id) ON DELETE RESTRICT,
  review_type TEXT NOT NULL CHECK (review_type IN ('seller_identity','seller_business','payment_method')),
  reviewer_account_id UUID REFERENCES marketplace_accounts(account_id) ON DELETE RESTRICT,
  decision TEXT NOT NULL CHECK (decision IN ('pending','approved','rejected','suspended')),
  reason_code TEXT,
  policy_version TEXT NOT NULL,
  evidence_reference TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((decision = 'pending' AND reviewed_at IS NULL)
      OR (decision <> 'pending' AND reviewed_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_marketplace_reviews_subject
  ON marketplace_reviews(subject_account_id, created_at DESC);

CREATE TABLE IF NOT EXISTS marketplace_listings (
  listing_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_account_id UUID NOT NULL REFERENCES marketplace_accounts(account_id) ON DELETE RESTRICT,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 3 AND 180),
  category_code TEXT NOT NULL,
  crop_or_product_code TEXT NOT NULL,
  district_code TEXT NOT NULL,
  description TEXT NOT NULL CHECK (length(description) <= 5000),
  quantity NUMERIC(14,3) CHECK (quantity > 0),
  unit_code TEXT NOT NULL,
  indicative_price_bdt NUMERIC(14,2) CHECK (indicative_price_bdt >= 0),
  listing_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (listing_status IN ('draft','submitted','under_review','published','rejected','withdrawn','suspended')),
  available_from DATE,
  available_until DATE,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (available_until IS NULL OR available_from IS NULL OR available_until >= available_from),
  CHECK ((listing_status = 'published' AND published_at IS NOT NULL)
      OR listing_status <> 'published')
);
CREATE INDEX IF NOT EXISTS idx_marketplace_listings_public
  ON marketplace_listings(district_code, category_code, crop_or_product_code)
  WHERE listing_status = 'published';
CREATE INDEX IF NOT EXISTS idx_marketplace_listings_seller
  ON marketplace_listings(seller_account_id, created_at DESC);

CREATE TABLE IF NOT EXISTS marketplace_listing_reviews (
  listing_review_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES marketplace_listings(listing_id) ON DELETE RESTRICT,
  reviewer_account_id UUID REFERENCES marketplace_accounts(account_id) ON DELETE RESTRICT,
  decision TEXT NOT NULL CHECK (decision IN ('pending','approved','rejected')),
  reason_code TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((decision = 'pending' AND reviewed_at IS NULL)
      OR (decision <> 'pending' AND reviewed_at IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS marketplace_rfqs (
  rfq_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_account_id UUID NOT NULL REFERENCES marketplace_accounts(account_id) ON DELETE RESTRICT,
  district_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('draft','submitted','matched','quoted','accepted','closed','expired','cancelled')),
  required_by DATE,
  buyer_notes TEXT CHECK (length(buyer_notes) <= 3000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (rfq_id, buyer_account_id)
);
CREATE INDEX IF NOT EXISTS idx_marketplace_rfqs_buyer
  ON marketplace_rfqs(buyer_account_id, created_at DESC);

CREATE TABLE IF NOT EXISTS marketplace_rfq_items (
  rfq_item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rfq_id UUID NOT NULL REFERENCES marketplace_rfqs(rfq_id) ON DELETE RESTRICT,
  crop_or_product_code TEXT NOT NULL,
  quantity NUMERIC(14,3) NOT NULL CHECK (quantity > 0),
  unit_code TEXT NOT NULL,
  specification TEXT CHECK (length(specification) <= 2000)
);

CREATE TABLE IF NOT EXISTS marketplace_quotations (
  quotation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rfq_id UUID NOT NULL REFERENCES marketplace_rfqs(rfq_id) ON DELETE RESTRICT,
  seller_account_id UUID NOT NULL REFERENCES marketplace_accounts(account_id) ON DELETE RESTRICT,
  total_amount_bdt NUMERIC(14,2) NOT NULL CHECK (total_amount_bdt >= 0),
  currency_code CHAR(3) NOT NULL DEFAULT 'BDT' CHECK (currency_code = 'BDT'),
  validity_until TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted','accepted','rejected','withdrawn','expired')),
  seller_terms TEXT CHECK (length(seller_terms) <= 3000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (rfq_id, seller_account_id, quotation_id)
);

CREATE TABLE IF NOT EXISTS marketplace_orders (
  order_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rfq_id UUID NOT NULL REFERENCES marketplace_rfqs(rfq_id) ON DELETE RESTRICT,
  quotation_id UUID NOT NULL REFERENCES marketplace_quotations(quotation_id) ON DELETE RESTRICT,
  buyer_account_id UUID NOT NULL REFERENCES marketplace_accounts(account_id) ON DELETE RESTRICT,
  seller_account_id UUID NOT NULL REFERENCES marketplace_accounts(account_id) ON DELETE RESTRICT,
  order_status TEXT NOT NULL DEFAULT 'confirmed'
    CHECK (order_status IN ('confirmed','processing','ready','dispatched','delivered','completed','cancelled','disputed')),
  agreed_amount_bdt NUMERIC(14,2) NOT NULL CHECK (agreed_amount_bdt >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (quotation_id),
  -- Prevent an order from combining a buyer, seller, RFQ and quotation
  -- that do not belong together.
  FOREIGN KEY (rfq_id, buyer_account_id)
    REFERENCES marketplace_rfqs(rfq_id, buyer_account_id) ON DELETE RESTRICT,
  FOREIGN KEY (rfq_id, seller_account_id, quotation_id)
    REFERENCES marketplace_quotations(rfq_id, seller_account_id, quotation_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS marketplace_order_events (
  event_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES marketplace_orders(order_id) ON DELETE RESTRICT,
  actor_account_id UUID REFERENCES marketplace_accounts(account_id) ON DELETE RESTRICT,
  from_status TEXT,
  to_status TEXT NOT NULL,
  reason_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_marketplace_order_events_order
  ON marketplace_order_events(order_id, created_at);

-- Append-only application audit trail. Do not place raw PII, OTPs, credentials,
-- identity-document contents or full payment account details in event_data.
CREATE TABLE IF NOT EXISTS marketplace_audit_events (
  audit_event_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_account_id UUID REFERENCES marketplace_accounts(account_id) ON DELETE RESTRICT,
  subject_account_id UUID REFERENCES marketplace_accounts(account_id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL,
  object_type TEXT NOT NULL,
  object_id UUID,
  outcome TEXT NOT NULL CHECK (outcome IN ('success','denied','failure')),
  correlation_id UUID,
  event_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_marketplace_audit_subject
  ON marketplace_audit_events(subject_account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_marketplace_audit_object
  ON marketplace_audit_events(object_type, object_id, created_at DESC);

COMMIT;
