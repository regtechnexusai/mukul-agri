# MUKUL Marketplace Backend Foundation

**Status:** Architecture and schema foundation prepared on an isolated branch. Not deployed and not connected to the public marketplace. No database has been created or migrated.

## Architecture decision

Use a dedicated PostgreSQL database and the existing FastAPI service as a separate marketplace backend. Keep the static GitHub Pages frontend as the presentation layer. The backend must have its own database, credentials, backups, monitoring and release lifecycle. Do not reuse the quiz database, Farm Records browser storage, or any other MUKUL product database.

This is a design decision for the next implementation phase; it does not authorize provisioning a hosting service, database, secrets, DNS, Cloudflare resources or production deployment.

## Included in this change

- A PostgreSQL schema foundation for buyer and seller accounts, seller review, listings and listing moderation, RFQs, quotations, orders, order events and audit events.
- Explicit status constraints and foreign-key relationships.
- Unique normalized email/mobile constraints where provided.
- Numeric amount/quantity checks and BDT-only quotation currency.
- Separate seller approval and payment-method verification decisions.
- Audit-event structure designed to exclude raw PII, OTPs, credentials and identity-document contents.

## Required before any public API is enabled

1. **Identity and authentication:** select a managed identity provider or implement a reviewed passwordless flow. OTP delivery, expiry, single-use semantics, rate limits, abuse monitoring and account recovery must be server-side. Never store plaintext OTPs.
2. **Authorization:** enforce role-based and object-level authorization on every endpoint. Sellers may modify only their own drafts; only assigned reviewers/admins may make approval decisions. Privileged roles require MFA. Prevent self-approval.
3. **Database isolation:** use a dedicated PostgreSQL instance and a non-owner application role with least privilege. Add and test row-level security or equivalent transaction-scoped tenant/ownership enforcement before storing real data.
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

## Acceptance criteria for the next backend increment

- Buyer and seller account creation is verified and idempotent.
- Contact ownership is verified before activation.
- No user can set their own role, approval status or verification status.
- Seller approval and listing approval are independent.
- No unapproved seller/listing is publicly queryable.
- RFQs expose buyer contact details only to matched sellers and authorized staff.
- Order transitions are validated and audited.
- Audit records contain no secrets or raw identity evidence.
- Every endpoint has positive, negative, cross-account and privilege-boundary tests.
