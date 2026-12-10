# MUKUL Marketplace Intake API — staging foundation

This is an isolated Cloudflare Worker + D1 foundation. It is **not deployed** until the dedicated Cloudflare staging resources are provisioned and the deployment checklist below is completed. The public marketplace page remains a browser-only preview until separately approved frontend integration.

## Scope

- Accept buyer purchase-interest and seller product-intake requests.
- Validate all fields server-side, including Bangladesh mobile numbers.
- Require a UUID `Idempotency-Key` to reduce accidental duplicate submissions.
- Apply Cloudflare Rate Limiting using a salted hash of the connecting IP; raw IP addresses are not stored.
- Restrict browser origins through `ALLOWED_ORIGINS`.
- Store submissions as `pending_contact_verification`; return a reference only.
- Keep audit events free of names, phone numbers and submitted content.
- Set a 90-day expiry timestamp for intake records.

## Explicit exclusions

No OTP/SMS verification, admin dashboard, public listing, search, seller/buyer directory, counterparty messaging, payment, file/photo upload, automatic publication, or production deployment. The API does not verify a person or business. Do not describe a record as verified or a listing as published.

## Staging-only deployment

The Wrangler configuration is `wrangler.toml`. Its base Worker name is `marketplace-intake`; the staging environment deploys as `marketplace-intake-staging`. It defines the staging Pages origin, D1 binding and Rate Limiting binding. The D1 database ID is populated for the newly created staging database. The Rate Limiting namespace ID is set to `2026121101`; verify that this numeric ID is not already used by another Worker in this Cloudflare account before deployment.

### Provision resources in Cloudflare

1. Create a new D1 database named `mukul-marketplace-intake-staging`. Do not reuse any production database.
2. Verify that Rate Limiting namespace ID `2026121101` is not already used by another Worker in this Cloudflare account. Rate-limit namespaces with the same ID share counters.
3. Keep the D1 database ID in `wrangler.toml` matched to the newly created staging database. Never commit secrets or API tokens.
4. Review the `ALLOWED_ORIGINS` value. It is restricted to `https://mukul-agri-staging.pages.dev`; add another exact staging origin only if it is intentionally used. Never use `*`.
5. Set the Worker secret from a trusted terminal (do not paste it into GitHub):
   `npx wrangler secret put RATE_LIMIT_SALT --config wrangler.toml --env staging`
   Use a cryptographically random high-entropy value. Never put the value in source control, screenshots or chat.
6. Apply the D1 migration:
   `npx wrangler d1 migrations apply mukul-marketplace-intake-staging --remote --config wrangler.toml --env staging`
7. Deploy only the staging environment:
   `npx wrangler deploy --config wrangler.toml --env staging`
8. Test the returned `*.workers.dev/health` URL. A healthy response requires all bindings and the secret to exist. Do not send real personal data during acceptance testing.

### Cloudflare Workers Builds Git integration fields

When creating the Worker from the GitHub repository, configure:
- Worker name: `marketplace-intake-staging` (matches the Wrangler staging environment name)
- Root directory: `workers/marketplace-intake`
- Build command: leave blank (no compile/build step is required)
- Deploy command: `npx wrangler deploy --env staging`
- Preview command: leave blank unless a separate preview workflow is intentionally configured.

Do not create a Pages project from this Worker configuration. Use Workers & Pages → Create application → GitHub, then configure a Worker build. Do not select the existing `mukul-agri-staging` Pages project.

## Bindings and secrets

- `DB`: dedicated staging D1 database.
- `RATE_LIMIT`: dedicated Cloudflare Rate Limiting binding. The configured threshold is 5 requests per 60 seconds per hashed key. Cloudflare documents these limits as approximate and location-local; they are an abuse-mitigation layer, not a strict global quota.
- Secret `RATE_LIMIT_SALT`: high-entropy random secret.
- Variable `ALLOWED_ORIGINS`: exact staging origin(s), comma-separated; never use `*`.

The Worker fails closed when any required binding or secret is missing.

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

1. Confirm dedicated staging D1 and Rate Limiting resources; verify IDs are not production IDs.
2. Apply migration and deploy Worker to its staging-only `workers.dev` hostname.
3. Test valid buyer and seller payloads; reject invalid mobile, missing seller price/details, oversized body, malformed JSON, invalid origin and missing idempotency key.
4. Verify duplicate idempotency key returns the same reference and creates one intake.
5. Verify rate limiting and that raw IP/name/mobile do not appear in Worker logs.
6. Verify CORS rejects unapproved origins and no wildcard origin is emitted.
7. Verify records are not publicly queryable and no listing or messaging is possible.
8. Implement and test the expiry/deletion job before accepting real personal data.
9. Obtain separate approval before connecting the public page, enabling SMS/OTP, or deploying any production service.

## Privacy and governance

Names and mobile numbers are personal data. Before real-user staging or production use, publish a clear privacy notice covering purpose, lawful basis, access, retention, withdrawal and contact details; restrict D1 access; document incident handling; and confirm applicable Bangladesh legal and telecom requirements. The 90-day timestamp is a proposed operational default, not a claim of statutory retention compliance.

## Local checks

Run `npm install` then `npm test` in this directory. The worker exports `validate` for deterministic unit tests. This source tree intentionally does not configure production bindings or any production deployment.
