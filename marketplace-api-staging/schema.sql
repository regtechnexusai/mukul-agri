-- MUKUL marketplace staging schema baseline.
-- Apply only to a dedicated disposable/staging database after review.
-- Never store provider API secrets, PINs, OTPs, card data or private keys here.

CREATE TABLE IF NOT EXISTS marketplace_sellers (
    seller_id UUID PRIMARY KEY,
    legal_name TEXT NOT NULL,
    business_type TEXT NOT NULL,
    district TEXT NOT NULL,
    seller_status TEXT NOT NULL DEFAULT 'draft'
      CHECK (seller_status IN ('draft','submitted','under_review','approved','rejected','suspended')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seller_payment_methods (
    payment_method_id UUID PRIMARY KEY,
    seller_id UUID NOT NULL REFERENCES marketplace_sellers(seller_id),
    provider TEXT NOT NULL CHECK (provider IN ('bkash','nagad')),
    merchant_account_reference TEXT,
    provider_approval_reference TEXT,
    verification_status TEXT NOT NULL DEFAULT 'not_submitted'
      CHECK (verification_status IN ('not_submitted','pending_verification','verified','rejected','suspended')),
    provider_capability TEXT NOT NULL DEFAULT 'unknown'
      CHECK (provider_capability IN ('unknown','merchant_only','online_checkout','api_enabled')),
    enabled_for_checkout BOOLEAN NOT NULL DEFAULT FALSE,
    verified_by TEXT,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (seller_id, provider),
    CHECK (
      enabled_for_checkout = FALSE
      OR (
        verification_status = 'verified'
        AND provider_capability IN ('online_checkout','api_enabled')
        AND merchant_account_reference IS NOT NULL
        AND provider_approval_reference IS NOT NULL
        AND verified_at IS NOT NULL
      )
    )
);

CREATE INDEX IF NOT EXISTS idx_seller_payment_methods_seller
  ON seller_payment_methods (seller_id);

CREATE INDEX IF NOT EXISTS idx_seller_payment_methods_status
  ON seller_payment_methods (verification_status, enabled_for_checkout);
