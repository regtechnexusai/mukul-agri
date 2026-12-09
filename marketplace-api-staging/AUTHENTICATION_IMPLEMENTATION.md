# Authentication implementation — phase 1

**Status: isolated primitives and migration only. No authentication HTTP routes are exposed.**

## Implemented
- Bangladesh mobile normalization to E.164.
- Six-digit OTP generation using the OS cryptographic random generator.
- HMAC-SHA-256 digest bound to challenge ID and purpose; minimum 256-bit secret.
- Constant-time digest comparison.
- Challenge expiry and attempt-limit guard functions.
- Transactional PostgreSQL OTP verification repository using row-level locking (`SELECT ... FOR UPDATE`), constant-time HMAC comparison, persisted failed attempts and single-use consumption.
- Transactional OTP challenge issuer with per-phone keyed-HMAC rate-limit records, 60-second cooldown, 3 sends per rolling 30 minutes and 10 per rolling 24 hours; issuance invalidates older active challenges for the same phone and purpose.
- Migration 004 adds forced-RLS, service-only rate-limit storage; the raw phone is not duplicated into the rate-limit table.
- Server-side session repository supports opaque token creation, SHA-256 token/CSRF digest storage, idle and absolute expiry, CSRF validation, idle refresh, atomic rotation and revocation.
- Disposable PostgreSQL tests cover challenge issue, cooldown, rolling 30-minute send ceiling, one-time verification, failed-attempt lockout, purpose mismatch, session creation, CSRF checks, revocation and digest-only token storage.
- Disposable-PostgreSQL integration tests for one-time consumption, five-attempt lockout and purpose binding; CI runs these after applying the migrations.
- Opaque session-token helper; only a SHA-256 digest is intended for persistence.
- PostgreSQL migration for OTP challenges and server-side sessions.
- Unit tests for valid/invalid phone inputs, OTP format, purpose/challenge binding, secret length, expiry, consumed challenges, attempt ceiling and session-token digest.

## Deliberately not implemented
- SMS delivery or a real SMS adapter.
- SMS delivery adapter/outbox and IP/device/global abuse controls.
- HTTP request/verify routes, response normalization and session issuance.
- HTTP session middleware and cookie/CSRF transport (Secure, HttpOnly, SameSite cookie attributes; origin validation; cookie clearing).
- Session rotation as one atomic operation and authenticated account-to-phone resolution.
- Persistent IP/device/global rate limiting.
- OTP request/verify routes, cookies, CSRF or session middleware.
- Google OIDC routes or account creation/verification workflows.

The verification and challenge-issuance repositories now serialize operations with database row locks. Per-phone resend limits are persistent and use a keyed HMAC identifier. The issuer returns the generated code only to its trusted in-process caller; no SMS adapter or HTTP route consumes it yet. IP/device/global abuse controls, SMS delivery, HTTP cookie/CSRF middleware, HTTP cookie/CSRF middleware and verified phone-to-account binding remain unimplemented. The session repository is a database primitive only; it does not create a browser session until a trusted authentication workflow calls it. The repository is not wired to HTTP routes. Do not enable endpoints until those controls, managed secrets, cookie/CSRF design, privacy retention controls and broader concurrency/abuse tests are completed.

## Migration order
1. 001_marketplace_core.sql
2. 002_marketplace_rls.sql
3. 003_marketplace_auth.sql
4. 004_marketplace_auth_rate_limits.sql

Apply only to a dedicated disposable/staging database after review. The migration creates a NOLOGIN service role; it does not create credentials, provision a database or grant membership to a login principal.

## Release gates
See AUTHENTICATION_SPEC.md. SMS provider and sender configuration, managed secret storage, persistent staging database, privacy/retention approval, atomic verification tests, CSRF/session tests and explicit approval for staging exposure remain mandatory.
