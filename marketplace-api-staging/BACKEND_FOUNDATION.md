# MUKUL Marketplace Backend Foundation

**Status:** Architecture and schema foundation prepared on an isolated branch. Not deployed and not connected to the public marketplace. No database has been created or migrated.

## Architecture decision

Use a dedicated PostgreSQL database and the existing FastAPI service as a separate marketplace backend. Keep the static GitHub Pages frontend as the presentation layer. The backend must have its own database, credentials, backups, monitoring and release lifecycle. Do not reuse the quiz database, Farm Records browser storage, or any other MUKUL product database.

This is a design decision for the next implementation phase; it does not authorize provisioning a hosting service, database, secrets, DNS, Cloudflare resources or production deployment.

## Included in this change

- A PostgreSQL schema foundation for buyer and seller accounts, seller review, listings and listing moderation, RFQs, quotations, orders, order events and audit events.\n- A second migration enabling and forcing row-level security across all 12 core tables, with buyer/seller ownership policies and staff-only review/audit access.\n- A non-login `marketplace_app` database role, restricted column-level updates, and blocked direct changes to account roles, verification/approval states and order states.
- Explicit status constraints and foreign-key relationships.
- Unique normalized email/mobile constraints where provided.
- Numeric amount/quantity checks and BDT-only quotation currency.
- Separate seller approval and payment-method verification decisions.
- Audit-event structure designed to exclude raw PII, OTPs, credentials and identity-document contents.

## Required before any public API is enabled

1. **Identity and authentication:** select a managed identity provider or implement a reviewed passwordless flow. OTP delivery, expiry, single-use semantics, rate limits, abuse monitoring and account recovery must be server-side. Never store plaintext OTPs.
2. **Authorization:** enforce role-based and object-level authorization on every endpoint. Sellers may modify only their own drafts; only assigned reviewers/admins may make approval decisions. Privileged roles require MFA. Prevent self-approval.
3. **Database isolation:** use a dedicated PostgreSQL instance and the non-login `marketplace_app` role through a separately managed login principal. The RLS migration uses transaction-scoped `app.account_id` context, which the API must derive from a verified server-side identity, never from request fields. Staff access uses a separate `marketplace_staff` database role; only a separately authenticated staff service principal may assume it. Never grant staff-role membership to the ordinary application login. Parameterized SQL, strict connection-pool transaction cleanup, least privilege and independent API authorization tests remain mandatory. Neither role may be an owner, superuser or BYPASSRLS role.
4. **API security:** exact-origin CORS, HTTPS, request size limits, schema validation, output encoding, rate limiting, idempotency for state-changing operations, safe error messages and redacted structured logs.
5. **Evidence handling:** use private object storage with short-lived access grants; store references only. Do not accept identity documents or bank/wallet secrets through the public static page.
6. **Operational controls:** approved privacy notice and retention/deletion schedule, consent versioning, backup/restore test, incident response, admin access review, complaint and dispute handling.
7. **Payment boundary:** seller-direct only. MUKUL must not collect, pool, hold, escrow, split or settle seller funds. No payment initiation, webhook, refund or checkout route is in scope until written provider approval and separate production authorization.
8. **Testing:** migration tests on disposable PostgreSQL; authorization/IDOR, privilege escalation, injection, replay/idempotency, abuse/rate-limit and audit-integrity tests; restore test; independent security review.

## Release gates

- This migration is not automatically applied.
- Do not deploy this API publicly or connect the frontend until the controls above pass.
- Keep buyer/seller preview forms disabled until end-to-end tests pass in an isolated staging environment.
- Production database provisioning, Cloudflare/Render changes, DNS, secrets, payment activation and production release require separate explicit approval.
- Existing homepage, Farm Records, crop guidance, vision model, calculators and other MUKUL features are out of scope and must remain unchanged.

## RLS limitations and implementation notes\n\n- The `app.account_id` context is trusted only when set by the authenticated API inside a transaction. It can be changed by a database session that already has arbitrary SQL execution; therefore RLS is defense in depth and does not replace injection prevention or object-level authorization. Staff access is tied to the separately authenticated `marketplace_staff` database role, not a client-supplied role flag.\n- Account creation, contact verification, seller approval, listing publication, order-state transitions and reviewer assignment remain controlled workflows; direct application writes to sensitive role/status columns are intentionally withheld.\n- RFQ visibility for matched sellers is not enabled yet. A future matching/dispatch model must be implemented and tested before sellers can read buyer RFQ details.\n- The migration is a staging artifact and has not been applied to any persistent database.\n\n## Acceptance criteria for the next backend increment

- Buyer and seller account creation is verified and idempotent.
- Contact ownership is verified before activation.
- No user can set their own role, approval status or verification status.
- Seller approval and listing approval are independent.
- No unapproved seller/listing is publicly queryable.
- RFQs expose buyer contact details only to matched sellers and authorized staff.
- Order transitions are validated and audited.
- Audit records contain no secrets or raw identity evidence.
- Every endpoint has positive, negative, cross-account and privilege-boundary tests.
