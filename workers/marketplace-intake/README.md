# MUKUL Marketplace Intake API — staging foundation

This is an isolated Cloudflare Worker + D1 foundation. The public marketplace page remains a browser-only preview until the staging controls below are configured and tested.

## Scope

- Accept buyer purchase-interest and seller product-intake requests.
- Validate fields server-side, including Bangladesh mobile numbers; international +880/880 formats are normalized to local 01XXXXXXXXX format.
- Require a UUID `Idempotency-Key` to reduce accidental duplicate submissions.
- Apply Cloudflare Rate Limiting using a salted hash of the connecting IP; raw IP addresses are not stored.
- Restrict browser origins through `ALLOWED_ORIGINS`.
- Store submissions as `pending_contact_verification`; return a reference only.
- Keep audit events free of names, phone numbers and submitted content.
- Set a 90-day expiry timestamp for intake records.

## Explicit exclusions

No OTP/SMS verification, admin dashboard, public listing, search, seller/buyer directory, counterparty messaging, payment, file/photo upload, automatic publication, or production deployment. The API does not verify a person or business. Do not describe a record as verified or a listing as published.

## Staging configuration

`wrangler.toml` defines only the named `staging` environment for the actual database and rate-limit bindings. The default environment has no database binding. The staging D1 database ID in this file is the ID supplied by the project owner for `mukul-marketplace-intake-staging`.

Cloudflare Workers Builds settings for the dedicated Worker project:

- Repository: `regtechnexusai/mukul-agri`
- Root directory: `workers/marketplace-intake`
- Deploy command: `npx wrangler deploy --env staging`
- Preview command: `npx wrangler preview --env staging`
- Keep Preview Builds disabled until a separate preview database/binding strategy has been configured and verified.

The pinned Wrangler version is `4.135.0`, which supports the Workers Builds Preview command.

### Required runtime secret

Set `RATE_LIMIT_SALT` as a **Worker runtime secret** in the Cloudflare dashboard for `marketplace-intake-staging`. Use a high-entropy random value. Do not put the secret in GitHub, Wrangler vars, build variables, screenshots, or chat. The selected Workers Builds API token is for deployment authorization; it is not the runtime salt.

### Runtime bindings

- `DB`: the dedicated staging D1 database `mukul-marketplace-intake-staging`.
- `RATE_LIMIT`: dedicated staging rate-limit namespace; configured initially to 5 requests per 60 seconds per hashed key. Cloudflare rate limits are approximate and applied per Cloudflare location.
- `ALLOWED_ORIGINS`: exact staging origin `https://mukul-agri-staging.pages.dev`; no wildcard.

Do not reuse production databases, bindings, secrets or routes. The Worker is configured for `workers.dev`; no custom domain or production route is declared.

## Migration

After reviewing the PR and confirming the D1 database ID in Cloudflare, apply the schema once:

```sh
npm run db:migrate:staging
```

This targets the named staging database remotely. It is a separate operation from Worker deployment. Verify the migration status and confirm the two tables and indexes exist before testing submissions.

## Routes

- `GET /health`: service/configuration health only.
- `POST /v1/marketplace/intakes`: accepts JSON with `kind` (`buyer` or `seller`), `name`, `mobile`, `product`, `quantity`, `unit`, `district`; seller submissions additionally require `priceBdt` and `details`. Optional fields: `category`, `availability`, `requiredBy`.
- `OPTIONS`: CORS preflight for allowlisted origins.

Example request headers:

```
Content-Type: application/json
Idempotency-Key: 4f8c7d6e-3f21-4c6e-8c8d-123456789abc
```

## Staging acceptance gates

1. Confirm the dedicated staging D1 database ID and apply the migration.
2. Confirm the Worker runtime secret is set; never expose its value.
3. Deploy only the `staging` environment to its `workers.dev` hostname.
4. Test valid buyer and seller payloads; reject invalid mobile, missing seller price/details, oversized body, malformed JSON, invalid origin and missing idempotency key.
5. Verify duplicate idempotency key returns the same reference and creates one intake.
6. Verify rate limiting and that raw IP/name/mobile do not appear in Worker logs.
7. Verify CORS rejects unapproved origins and no wildcard origin is emitted.
8. Verify records are not publicly queryable and no listing or messaging is possible.
9. Implement and test the expiry/deletion job before accepting real personal data.
10. Obtain separate approval before connecting the public page, enabling SMS/OTP, or deploying any production service.

## Privacy and governance

Names and mobile numbers are personal data. Before real-user staging or production use, publish a clear privacy notice covering purpose, lawful basis, access, retention, withdrawal and contact details; restrict D1 access; document incident handling; and confirm applicable Bangladesh legal and telecom requirements. The 90-day timestamp is a proposed operational default, not a claim of statutory retention compliance.

## Local checks

The worker exports `validate` for deterministic unit tests. Run `npm test` in this directory. This source tree intentionally does not configure a production binding or production deployment.
