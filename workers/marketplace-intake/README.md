# MUKUL Marketplace — content-moderated listings

This Worker extends the existing isolated staging intake service into a public agricultural listing API with a content-only administrator review gate. The legacy intake tables and records remain untouched.

## Operating model

- Anyone may submit a product listing without an account, OTP, seller registration, subscription or payment.
- Every new listing is stored as `pending_review`; it is never visible in the public listing API before approval.
- An administrator reviews only the submitted title, description, product details, image URL and listing content. Approve publishes it; reject prevents publication.
- The seller's Bangladesh mobile/WhatsApp number is public only after approval and only after the seller ticks explicit public-contact consent.
- Buyers contact sellers directly. MUKUL does not collect payments, arrange delivery, guarantee product quality or verify seller identity/business documents.
- Automated request validation, body-size limits, CORS allowlisting and rate limiting are technical abuse controls, not seller approval requirements.

## Routes

- `GET /health`: reports whether D1, rate limiting, salt and admin token are configured.
- `GET /v1/marketplace/listings`: returns only published listings. Supports `q`, `category` and `district` query filters.
- `POST /v1/marketplace/listings`: anonymous public submission; returns a reference and `pending_review`.
- `GET /v1/marketplace/admin/pending`: protected pending review queue.
- `POST /v1/marketplace/admin/listings/{reference}/approve`: protected approval and publication.
- `POST /v1/marketplace/admin/listings/{reference}/reject`: protected rejection.
- `OPTIONS`: CORS preflight.

## Required Cloudflare staging configuration

Existing staging D1 and rate-limit bindings remain in `wrangler.toml`. The new migration `0002_marketplace_listings.sql` creates separate listing and listing-audit tables and does not alter the legacy intake schema.

1. Set a high-entropy administrator token as a Worker runtime secret for `marketplace-intake-staging`: `npx wrangler secret put ADMIN_TOKEN --env staging`. Use at least 32 random characters. Do not commit it or paste it into source files.
2. Confirm `RATE_LIMIT_SALT` is already configured as a runtime secret.
3. Apply the new migration to the existing staging D1 database: `npx wrangler d1 migrations apply mukul-marketplace-intake-staging --remote --env staging`.
4. Deploy the staging Worker: `npx wrangler deploy --env staging`.
5. Verify `GET /health` returns 200 and all four configuration checks are true.
6. Keep the exact staging Pages origin in `ALLOWED_ORIGINS`. Do not add production origin or production resources until production configuration is separately prepared and approved.

The staging Worker must not be connected to a production database. GitHub Pages deployment does not deploy the Worker or apply D1 migrations.

## Admin console

The restricted review console is `/ecosystem/marketplace-admin.html`. It sends the administrator token as a Bearer credential over HTTPS and keeps it only in the current page memory. The page is marked noindex/nofollow. The API enforces authorization server-side; hiding the page URL is not treated as security.

## Image handling

The current submission accepts an optional HTTPS image URL and validates the URL scheme. It does not upload image files or proxy remote images. Before accepting user-uploaded files, configure a dedicated R2 bucket, enforce MIME/size limits, scan or moderate files, and serve images from a controlled origin.

## Tests

Run `npm test` from this directory. Tests cover validation, public-contact consent, HTTPS image URLs, published-only public queries, and admin access denial.

## Production readiness boundary

This branch is a code implementation for staging review. It is not production-active until the staging migration, runtime secrets, Worker deployment and end-to-end tests are completed. Production requires its own Worker environment, D1 database, rate-limit namespace, secrets and exact CORS allowlist. Do not reuse staging identifiers or credentials.
