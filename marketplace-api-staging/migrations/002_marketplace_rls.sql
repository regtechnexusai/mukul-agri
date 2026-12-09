-- MUKUL marketplace row-level security baseline.
-- Apply only after 001_marketplace_core.sql in a dedicated staging database.
-- The API must set transaction-local app.account_id only after authenticating
-- the caller. Staff access uses a separately authenticated database principal
-- that may SET ROLE marketplace_staff; never grant that membership to the
-- ordinary application login. Use parameterized SQL and narrow DB privileges.

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'marketplace_app') THEN
    CREATE ROLE marketplace_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'marketplace_staff') THEN
    CREATE ROLE marketplace_staff NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE INHERIT NOBYPASSRLS;
  END IF;
END
$$;

GRANT marketplace_app TO marketplace_staff;
GRANT USAGE ON SCHEMA public TO marketplace_app;
GRANT SELECT, INSERT, UPDATE ON
  marketplace_accounts,
  marketplace_buyer_profiles,
  marketplace_seller_profiles,
  marketplace_reviews,
  marketplace_listings,
  marketplace_listing_reviews,
  marketplace_rfqs,
  marketplace_rfq_items,
  marketplace_quotations,
  marketplace_orders,
  marketplace_order_events,
  marketplace_audit_events
TO marketplace_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO marketplace_app;

-- Remove broad UPDATE privileges and grant only ordinary user-editable fields.
-- Role, verification, account/seller/listing/order status and approval timestamps
-- must be changed only by separately reviewed administrative workflows.
REVOKE INSERT ON marketplace_accounts, marketplace_buyer_profiles, marketplace_seller_profiles FROM marketplace_app;
REVOKE INSERT ON marketplace_reviews, marketplace_listing_reviews FROM marketplace_app;
REVOKE INSERT ON marketplace_orders FROM marketplace_app;
REVOKE UPDATE ON marketplace_orders, marketplace_order_events FROM marketplace_app;
REVOKE INSERT ON marketplace_order_events FROM marketplace_app;

GRANT INSERT (account_id, buyer_type, district_code, organization_name)
  ON marketplace_buyer_profiles TO marketplace_app;
GRANT INSERT (account_id, seller_type, legal_or_trading_name, district_code)
  ON marketplace_seller_profiles TO marketplace_app;

REVOKE UPDATE ON
  marketplace_accounts,
  marketplace_buyer_profiles,
  marketplace_seller_profiles,
  marketplace_reviews,
  marketplace_listings,
  marketplace_listing_reviews,
  marketplace_rfqs,
  marketplace_rfq_items,
  marketplace_quotations,
  marketplace_orders,
  marketplace_order_events,
  marketplace_audit_events
FROM marketplace_app;

GRANT UPDATE (display_name, email_normalized, mobile_e164, preferred_language,
              terms_version, terms_accepted_at, privacy_version, privacy_acknowledged_at)
  ON marketplace_accounts TO marketplace_app;
GRANT UPDATE (buyer_type, district_code, organization_name)
  ON marketplace_buyer_profiles TO marketplace_app;
GRANT UPDATE (seller_type, legal_or_trading_name, district_code)
  ON marketplace_seller_profiles TO marketplace_app;
GRANT UPDATE (title, category_code, crop_or_product_code, district_code, description,
              quantity, unit_code, indicative_price_bdt, available_from, available_until)
  ON marketplace_listings TO marketplace_app;
GRANT UPDATE (required_by, buyer_notes)
  ON marketplace_rfqs TO marketplace_app;
GRANT UPDATE (total_amount_bdt, validity_until, seller_terms)
  ON marketplace_quotations TO marketplace_app;
GRANT UPDATE (reason_code)
  ON marketplace_reviews TO marketplace_app;
GRANT UPDATE (reason_code)
  ON marketplace_listing_reviews TO marketplace_app;

CREATE OR REPLACE FUNCTION marketplace_current_account_id()
RETURNS UUID
LANGUAGE SQL STABLE
AS $$
  SELECT NULLIF(current_setting('app.account_id', true), '')::UUID
$$;

CREATE OR REPLACE FUNCTION marketplace_is_staff()
RETURNS BOOLEAN
LANGUAGE SQL STABLE
AS $$
  SELECT current_user = 'marketplace_staff'
$$;

-- Enable and force RLS so table ownership alone does not silently bypass it.
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'marketplace_accounts',
    'marketplace_buyer_profiles',
    'marketplace_seller_profiles',
    'marketplace_reviews',
    'marketplace_listings',
    'marketplace_listing_reviews',
    'marketplace_rfqs',
    'marketplace_rfq_items',
    'marketplace_quotations',
    'marketplace_orders',
    'marketplace_order_events',
    'marketplace_audit_events'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
  END LOOP;
END
$$;

CREATE POLICY accounts_read_self_or_staff ON marketplace_accounts
  FOR SELECT TO marketplace_app
  USING (account_id = marketplace_current_account_id() OR marketplace_is_staff());
CREATE POLICY accounts_update_self_or_staff ON marketplace_accounts
  FOR UPDATE TO marketplace_app
  USING (account_id = marketplace_current_account_id() OR marketplace_is_staff())
  WITH CHECK (account_id = marketplace_current_account_id() OR marketplace_is_staff());

CREATE POLICY buyer_profiles_self_or_staff ON marketplace_buyer_profiles
  FOR ALL TO marketplace_app
  USING (account_id = marketplace_current_account_id() OR marketplace_is_staff())
  WITH CHECK (account_id = marketplace_current_account_id() OR marketplace_is_staff());
CREATE POLICY seller_profiles_self_or_staff ON marketplace_seller_profiles
  FOR ALL TO marketplace_app
  USING (account_id = marketplace_current_account_id() OR marketplace_is_staff())
  WITH CHECK (account_id = marketplace_current_account_id() OR marketplace_is_staff());

CREATE POLICY reviews_subject_or_staff ON marketplace_reviews
  FOR SELECT TO marketplace_app
  USING (subject_account_id = marketplace_current_account_id() OR marketplace_is_staff());
CREATE POLICY reviews_staff_write ON marketplace_reviews
  FOR ALL TO marketplace_app
  USING (marketplace_is_staff())
  WITH CHECK (marketplace_is_staff());

CREATE POLICY listings_public_owner_staff_read ON marketplace_listings
  FOR SELECT TO marketplace_app
  USING (
    listing_status = 'published'
    OR seller_account_id = marketplace_current_account_id()
    OR marketplace_is_staff()
  );
CREATE POLICY listings_owner_insert_draft ON marketplace_listings
  FOR INSERT TO marketplace_app
  WITH CHECK (
    seller_account_id = marketplace_current_account_id()
    AND listing_status = 'draft'
  );
CREATE POLICY listings_owner_update_draft_or_staff ON marketplace_listings
  FOR UPDATE TO marketplace_app
  USING (
    marketplace_is_staff()
    OR (seller_account_id = marketplace_current_account_id() AND listing_status = 'draft')
  )
  WITH CHECK (
    marketplace_is_staff()
    OR (seller_account_id = marketplace_current_account_id() AND listing_status = 'draft')
  );

CREATE POLICY listing_reviews_staff_only ON marketplace_listing_reviews
  FOR ALL TO marketplace_app
  USING (marketplace_is_staff())
  WITH CHECK (marketplace_is_staff());

CREATE POLICY rfqs_buyer_or_staff_read ON marketplace_rfqs
  FOR SELECT TO marketplace_app
  USING (buyer_account_id = marketplace_current_account_id() OR marketplace_is_staff());
CREATE POLICY rfqs_buyer_insert ON marketplace_rfqs
  FOR INSERT TO marketplace_app
  WITH CHECK (buyer_account_id = marketplace_current_account_id() AND status = 'draft');
CREATE POLICY rfqs_buyer_update_draft_or_staff ON marketplace_rfqs
  FOR UPDATE TO marketplace_app
  USING (
    marketplace_is_staff()
    OR (buyer_account_id = marketplace_current_account_id() AND status = 'draft')
  )
  WITH CHECK (
    marketplace_is_staff()
    OR (buyer_account_id = marketplace_current_account_id() AND status = 'draft')
  );

CREATE POLICY rfq_items_buyer_or_staff ON marketplace_rfq_items
  FOR SELECT TO marketplace_app
  USING (
    marketplace_is_staff()
    OR EXISTS (
      SELECT 1 FROM marketplace_rfqs r
      WHERE r.rfq_id = marketplace_rfq_items.rfq_id
        AND r.buyer_account_id = marketplace_current_account_id()
    )
  );
CREATE POLICY rfq_items_buyer_insert ON marketplace_rfq_items
  FOR INSERT TO marketplace_app
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM marketplace_rfqs r
      WHERE r.rfq_id = marketplace_rfq_items.rfq_id
        AND r.buyer_account_id = marketplace_current_account_id()
        AND r.status = 'draft'
    )
  );

CREATE POLICY quotations_seller_buyer_or_staff_read ON marketplace_quotations
  FOR SELECT TO marketplace_app
  USING (
    seller_account_id = marketplace_current_account_id()
    OR marketplace_is_staff()
    OR EXISTS (
      SELECT 1 FROM marketplace_rfqs r
      WHERE r.rfq_id = marketplace_quotations.rfq_id
        AND r.buyer_account_id = marketplace_current_account_id()
    )
  );
-- Deliberately no quotation INSERT policy yet. RFQ-to-seller dispatch/matching
-- is not implemented; allowing any seller to quote a discoverable RFQ would
-- expose buyer demand and permit unsolicited quotations. Add a policy only
-- after a persisted, authorized seller-to-RFQ match is implemented and tested.
CREATE POLICY quotations_seller_update_or_staff ON marketplace_quotations
  FOR UPDATE TO marketplace_app
  USING (seller_account_id = marketplace_current_account_id() OR marketplace_is_staff())
  WITH CHECK (seller_account_id = marketplace_current_account_id() OR marketplace_is_staff());

CREATE POLICY orders_parties_or_staff_read ON marketplace_orders
  FOR SELECT TO marketplace_app
  USING (
    buyer_account_id = marketplace_current_account_id()
    OR seller_account_id = marketplace_current_account_id()
    OR marketplace_is_staff()
  );
CREATE POLICY orders_buyer_or_staff_insert ON marketplace_orders
  FOR INSERT TO marketplace_app
  WITH CHECK ((buyer_account_id = marketplace_current_account_id() AND order_status = 'confirmed') OR marketplace_is_staff());
CREATE POLICY orders_parties_or_staff_update ON marketplace_orders
  FOR UPDATE TO marketplace_app
  USING (
    buyer_account_id = marketplace_current_account_id()
    OR seller_account_id = marketplace_current_account_id()
    OR marketplace_is_staff()
  )
  WITH CHECK (
    buyer_account_id = marketplace_current_account_id()
    OR seller_account_id = marketplace_current_account_id()
    OR marketplace_is_staff()
  );

CREATE POLICY order_events_party_or_staff_read ON marketplace_order_events
  FOR SELECT TO marketplace_app
  USING (
    marketplace_is_staff()
    OR EXISTS (
      SELECT 1 FROM marketplace_orders o
      WHERE o.order_id = marketplace_order_events.order_id
        AND (
          o.buyer_account_id = marketplace_current_account_id()
          OR o.seller_account_id = marketplace_current_account_id()
        )
    )
  );
CREATE POLICY order_events_party_or_staff_insert ON marketplace_order_events
  FOR INSERT TO marketplace_app
  WITH CHECK (
    marketplace_is_staff()
    OR (
      actor_account_id = marketplace_current_account_id()
      AND EXISTS (
        SELECT 1 FROM marketplace_orders o
        WHERE o.order_id = marketplace_order_events.order_id
          AND (
            o.buyer_account_id = marketplace_current_account_id()
            OR o.seller_account_id = marketplace_current_account_id()
          )
      )
    )
  );

CREATE POLICY audit_staff_read ON marketplace_audit_events
  FOR SELECT TO marketplace_app
  USING (marketplace_is_staff());
CREATE POLICY audit_actor_insert ON marketplace_audit_events
  FOR INSERT TO marketplace_app
  WITH CHECK (
    actor_account_id = marketplace_current_account_id()
    OR marketplace_is_staff()
  );

-- Application role cannot alter/delete audit history.
REVOKE UPDATE, DELETE, TRUNCATE ON marketplace_audit_events FROM marketplace_app;
REVOKE DELETE, TRUNCATE ON
  marketplace_accounts,
  marketplace_buyer_profiles,
  marketplace_seller_profiles,
  marketplace_reviews,
  marketplace_listings,
  marketplace_listing_reviews,
  marketplace_rfqs,
  marketplace_rfq_items,
  marketplace_quotations,
  marketplace_orders,
  marketplace_order_events
FROM marketplace_app;

COMMIT;
