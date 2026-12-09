# Authentication implementation — phase 1

**Status: isolated primitives and migration only. No authentication HTTP routes are exposed.**

## Implemented
- Bangladesh mobile normalization to E.164.
- Six-digit OTP generation using the OS cryptographic random generator.
- HMAC-SHA-256 digest bound to challenge ID and purpose; minimum 256-bit secret.
- Constant-time digest comparison.
- Challenge expiry and attempt-limit guard functions.
- Transactional PostgreSQL OTP verification repository using row-level locking (`SELECT ... FOR UPDATE`), constant-time HMAC comparison, persisted failed attempts and single-use consumption.
- Disposable-PostgreSQL integration tests for one-time consumption, five-attempt lockout and purpose binding; CI runs these after applying the migrations.
- Opaque session-token helper; only a SHA-256 digest is intended for persistence.
- PostgreSQL migration for OTP challenges and server-side sessions.
- Unit tests for valid/invalid phone inputs, OTP format, purpose/challenge binding, secret length, expiry, consumed challenges, attempt ceiling and session-token digest.

## Deliberately not implemented
- SMS delivery or a real SMS adapter.
- OTP request/challenge-creation repository, send throttling and SMS outbox delivery.
- Session creation/rotation/revocation service and authenticated account binding.
- Persistent IP/device/global rate limiting.
- OTP request/verify routes, cookies, CSRF or session middleware.
- Google OIDC routes or account creation/verification workflows.

The verification repository now serializes attempts per challenge using a database row lock. It does not yet implement challenge issuance, phone/IP/global send throttling, SMS delivery, session creation, or account binding. The repository is not wired to HTTP routes. Do not enable endpoints until those controls, managed secrets, cookie/CSRF design, privacy retention controls and broader concurrency/abuse tests are completed.

## Migration order
1. 001_marketplace_core.sql
2. 002_marketplace_rls.sql
3. 003_marketplace_auth.sql

Apply only to a dedicated disposable/staging database after review. The migration creates a NOLOGIN service role; it does not create credentials, provision a database or grant membership to a login principal.

## Release gates
See AUTHENTICATION_SPEC.md. SMS provider and sender configuration, managed secret storage, persistent staging database, privacy/retention approval, atomic verification tests, CSRF/session tests and explicit approval for staging exposure remain mandatory.
