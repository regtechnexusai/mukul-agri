# Authentication implementation — phase 1

**Status: isolated primitives and migration only. No authentication HTTP routes are exposed.**

## Implemented
- Bangladesh mobile normalization to E.164.
- Six-digit OTP generation using the OS cryptographic random generator.
- HMAC-SHA-256 digest bound to challenge ID and purpose; minimum 256-bit secret.
- Constant-time digest comparison.
- Challenge expiry and attempt-limit guard functions.
- Opaque session-token helper; only a SHA-256 digest is intended for persistence.
- PostgreSQL migration for OTP challenges and server-side sessions.
- Unit tests for valid/invalid phone inputs, OTP format, purpose/challenge binding, secret length, expiry, consumed challenges, attempt ceiling and session-token digest.

## Deliberately not implemented
- SMS delivery or a real SMS adapter.
- Challenge/session repository and atomic consume transaction.
- Persistent IP/device/global rate limiting.
- OTP request/verify routes, cookies, CSRF or session middleware.
- Google OIDC routes or account creation/verification workflows.

Pure Python guards are not concurrency controls. The eventual repository must use database transactions and row locking or conditional updates to increment attempts and consume a challenge exactly once. Do not enable endpoints until the SMS gateway, managed secrets, persistent rate-limit store, cookie/CSRF design, privacy retention controls and concurrency tests are completed.

## Migration order
1. 001_marketplace_core.sql
2. 002_marketplace_rls.sql
3. 003_marketplace_auth.sql

Apply only to a dedicated disposable/staging database after review. The migration creates a NOLOGIN service role; it does not create credentials, provision a database or grant membership to a login principal.

## Release gates
See AUTHENTICATION_SPEC.md. SMS provider and sender configuration, managed secret storage, persistent staging database, privacy/retention approval, atomic verification tests, CSRF/session tests and explicit approval for staging exposure remain mandatory.
