# MUKUL Marketplace Authentication Specification

**Status:** Approved design direction for the staging implementation. Mobile OTP is the primary sign-in method; Google sign-in is optional. This document does not enable public registration, send SMS, create sessions, or authorize production deployment.

## 1. Authentication decision

- Primary: phone-number OTP, normalized to E.164. Bangladesh mobile numbers are normalized to `+8801XXXXXXXXX` after strict validation.
- Optional: Google sign-in using OpenID Connect Authorization Code flow with PKCE. It is an alternative authentication method, not a substitute for phone ownership verification where a verified mobile is required for marketplace operations.
- Email: optional account contact/recovery channel; not the primary sign-in method in this phase.
- Buyer and seller are marketplace account roles, not separate authentication systems. One verified identity may hold buyer and seller profiles, subject to explicit role/profile activation and review.
- Admin/reviewer access is separate, requires MFA and must not be granted through public self-registration.

## 2. Phone OTP flow

1. Client submits a phone number to request a challenge.
2. API normalizes and validates the number; applies IP, device, phone and global rate limits before sending.
3. API creates a cryptographically random six-digit code using a CSPRNG. Store only a keyed HMAC/hash of the code, never plaintext.
4. Challenge record contains a random challenge ID, normalized phone, keyed digest, created/expiry timestamps, attempt count, send count, resend cooldown, purpose, and consumed timestamp.
5. SMS adapter sends the code. The adapter is provider-neutral; provider credentials are held only in a managed secret store.
6. Client submits challenge ID and code. API checks expiry, single-use state, attempt ceiling, purpose binding and phone binding in constant-time comparison.
7. On success, challenge is atomically consumed; phone ownership is marked verified for the matching account or a short-lived, single-use registration proof is issued.
8. API creates a server-side session and returns a Secure, HttpOnly, SameSite cookie. Do not place bearer tokens in localStorage/sessionStorage.
9. All subsequent requests derive account ID and role from the server-side session. Never accept account ID, role, verified flag or approval status from client input.

## 3. Minimum security controls

- Six-digit code generated with a cryptographically secure random generator.
- Maximum challenge lifetime: 5 minutes.
- Maximum verification attempts: 5 per challenge; lock challenge after limit.
- Resend cooldown: 60 seconds; maximum 3 sends per phone per 30 minutes and 10 per phone per 24 hours. Add IP/device/global abuse controls and tune only with security review.
- Do not reveal whether a phone number already has an account. Return the same generic response for known and unknown numbers.
- Apply progressive throttling and abuse detection; avoid permanent account lockout that enables denial of service.
- OTP digest must be keyed (HMAC-SHA-256 with a server-side secret) and compared in constant time. Keep HMAC key outside the database and rotate it under a documented procedure.
- Bind challenge to purpose (sign-in vs registration vs phone-change); a challenge issued for one purpose cannot be reused for another.
- Invalidate older active challenges when a new challenge is issued, subject to resend controls.
- Atomic consume/update to prevent replay and concurrent verification races.
- Never log OTP values, digests, full phone numbers, session cookies, OAuth authorization codes, access tokens or refresh tokens.
- Mask phone numbers in operational logs and admin views.
- Session cookie: Secure, HttpOnly, SameSite=Lax or Strict as compatible with OAuth callback; rotate session ID after authentication and privilege changes; enforce idle and absolute expiry; revoke on logout, suspension and credential/security events.
- CSRF protection for cookie-authenticated state-changing requests; exact-origin CORS; HTTPS only.
- No public endpoint may set account role, account status, phone_verified_at, seller_status, reviewer/admin flags or payment verification state.
- Account recovery and phone-number change require re-authentication and a separate verified workflow.

## 4. Google sign-in (optional)

- Use Google OpenID Connect Authorization Code flow with PKCE; validate issuer, audience, signature, expiry, nonce and state.
- Use the stable `sub` claim as the external identity key. Do not use email address alone as the identity key.
- Do not auto-link an existing phone account solely because Google returns the same email. Require the user to authenticate to the existing account or complete a controlled account-linking challenge.
- Store only required identity metadata (issuer, subject, verified email status, timestamps); never store Google access/refresh tokens unless a later approved feature strictly requires them.
- Restrict OAuth redirect URIs to exact registered HTTPS callbacks. No wildcard redirects.
- Google sign-in remains disabled until OAuth client registration, secrets management, callback review and test coverage are complete.

## 5. API contract (future; not currently exposed)

| Method | Route | Purpose | Gate |
|---|---|---|---|
| POST | `/v1/auth/otp/request` | Request phone challenge | SMS provider configured; abuse controls active |
| POST | `/v1/auth/otp/verify` | Verify challenge and establish session | Atomic consume + session store |
| POST | `/v1/auth/logout` | Revoke current session | Session store |
| GET | `/v1/auth/session` | Return minimal current account/session state | Authenticated session |
| GET | `/v1/auth/google/start` | Start OIDC flow | Optional Google OAuth configured |
| GET | `/v1/auth/google/callback` | Validate OIDC response and establish session | PKCE/state/nonce validation |
| POST | `/v1/auth/phone/change/request` | Start phone-change verification | Recent re-authentication |
| POST | `/v1/auth/phone/change/verify` | Confirm new phone | Single-use challenge |

Request and verify responses must be generic and must not disclose account existence. Rate-limit responses should not reveal sensitive account state.

## 6. Account and role lifecycle

- Authentication proves control of a sign-in method; it does not prove farmer/business identity or seller eligibility.
- First successful sign-in may create a minimal pending account only after the user accepts the versioned terms and privacy notice.
- Buyer profile activation is separate from authentication.
- Seller profile submission enters `submitted` / `under_review`; only an authorized reviewer/admin may approve or reject it.
- Seller identity approval, listing approval and seller payment-method verification are three independent decisions.
- Google sign-in does not bypass mobile verification if the selected marketplace action requires a verified mobile.
- Staff accounts are provisioned out-of-band, protected by MFA and reviewed periodically.

## 7. Required tests before enabling endpoints

- OTP expiry, wrong code, attempt ceiling, resend cooldown, per-phone/IP throttling and generic account-enumeration response.
- Replay, concurrent verify race, duplicate challenge, purpose mismatch and phone mismatch.
- HMAC key missing/rotation behavior; no plaintext OTP in database, logs or API responses.
- Session rotation, cookie flags, expiry, logout revocation, suspension revocation and CSRF.
- IDOR, mass assignment, role escalation, phone ownership changes and account-linking abuse.
- Google invalid signature, issuer/audience mismatch, nonce/state mismatch, PKCE failure, replayed authorization code and unsafe redirect.
- Database RLS and transaction-scoped account context derived exclusively from the verified session.
- All tests use synthetic identities and a fake SMS adapter; no real SMS is sent in CI.

## 8. Release gates

Do not enable public authentication until:
1. The platform owner selects and provisions an SMS gateway account and approves the sender ID/template and cost controls.
2. The SMS provider's current Bangladesh delivery coverage and sender requirements are verified.
3. A managed secret store and persistent session/challenge store are provisioned in isolated staging.
4. Privacy notice, consent, retention, deletion and abuse-response procedures are approved.
5. API security, RLS, rate-limit, session and account-recovery tests pass.
6. A separate explicit approval is given for public staging exposure and, later, production deployment.

No SMS provider, Google OAuth client, database, Cloudflare resource, DNS, production service or live payment has been provisioned by this design step.
