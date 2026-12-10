# MUKUL Marketplace Intake API — staging foundation

This is an isolated Cloudflare Worker + D1 foundation. It is **not deployed** and the public marketplace page remains a browser-only preview until the staging controls below are configured and tested.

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

## Required Cloudflare staging resources

Create a **new, dedicated staging D1 database** and a **new Rate Limiting binding**. Do not reuse production databases, bindings, API tokens or secrets. Apply `migrations/0001_marketplace_intakes.sql` to the staging D1 database.

Configure Worker bindings:
- `DB`: staging D1 database.
- `RATE_LIMIT`: Cloudflare Rate Limiting binding, initially e.g. 5 requests per 10 minutes per key (tune after abuse testing).
- Secret `RATE_LIMIT_SALT`: high-entropy random secret.
- Variable `ALLOWED_ORIGINS`: exact staging origin(s), comma-separated; never use `*`.

The Worker must fail closed when any required binding or secret is missing. Do not place credentials, database IDs, or secrets in source control.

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

1. Create isolated staging D1 and Rate Limiting resources; record their IDs in deployment configuration, not in this repository.
2. Apply migration and deploy Worker to a staging-only hostname.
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

The worker exports `validate` for deterministic unit tests. Add tests before deployment and run them in CI. This source tree intentionally does not configure a deploy workflow or production bindings.
