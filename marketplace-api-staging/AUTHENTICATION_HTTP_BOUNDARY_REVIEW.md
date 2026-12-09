# MUKUL Authentication HTTP-Boundary Review

**Review scope:** PR #66 staging API scaffold and authentication repository/specification as at 9 December 2026.

**Decision:** No OTP or session HTTP route should be added or exposed in this change. The current API has no authentication routes; repository methods remain isolated database primitives.

## Current boundary observed

- FastAPI disables Swagger, ReDoc and the OpenAPI document.
- The only currently declared routes are a health check and a read-only payment-provider readiness response.
- No OTP request/verify, logout, session, Google OIDC, registration or account-profile routes exist.
- No SMS adapter, cookie transport, CSRF middleware, authentication middleware, CORS policy or public session issuance is wired into the app.
- The health endpoint returns a fixed environment: staging value. This is informational only and must not be used as proof of deployment environment.
- The app blocks startup only when APP_ENV=production; because the default is staging, deployment configuration must explicitly set and validate the environment rather than relying on the default.
- The payment-provider readiness route reports configuration booleans and a presence flag only; it does not return merchant account values or credentials. Checkout and live payments remain unavailable.

## Required controls before any authentication route is proposed

1. **Environment and deployment guard:** require an explicit recognized environment value; fail closed for missing or unknown values. Production must remain blocked until separately approved.
2. **Request validation:** strict Pydantic request models, bounded body sizes, content-type enforcement, field length limits and rejection of unexpected fields. Never accept account IDs, roles, verification flags or approval state from client input.
3. **Enumeration resistance:** OTP request and verification responses must be generic across known/unknown phone numbers and avoid exposing challenge/account state.
4. **Abuse controls:** enforce phone, IP, device and global limits before challenge creation or provider dispatch. Use trusted proxy configuration only; do not trust arbitrary forwarded-IP headers.
5. **Cookie/session boundary:** Secure, HttpOnly, SameSite cookie; narrow Path/Domain; rotate after authentication and privilege changes; clear on logout; never store bearer credentials in browser storage.
6. **CSRF and origin controls:** CSRF validation for cookie-authenticated state changes, exact allowlisted origins, HTTPS-only transport, and no wildcard credentialed CORS.
7. **Error and logging hygiene:** normalize public errors; do not log OTPs, OTP digests, full phone numbers, session/CSRF tokens, cookies, OAuth codes or provider secrets. Mask identifiers in operational logs.
8. **Authorization:** derive principal, account and role exclusively from a verified server-side session; enforce object-level authorization and database RLS for every operation.
9. **OAuth boundary (later, optional):** exact HTTPS redirect URIs, state, nonce, PKCE, issuer/audience/signature/expiry validation, one-time code handling and safe account linking.
10. **Operational controls:** request correlation IDs without secrets, security audit events, retention/deletion rules, throttling alerts and a tested incident/revocation procedure.

## Findings and disposition

| ID | Finding | Severity | Disposition |
|---|---|---|---|
| HTTP-01 | No authentication HTTP routes or middleware are present. | Informational / safe boundary | Keep routes absent until release gates are met. |
| HTTP-02 | Environment defaults to staging; production is blocked only by an explicit environment value. | Medium configuration risk | Require explicit environment validation before any externally reachable deployment. |
| HTTP-03 | Health response labels itself staging unconditionally. | Low operational accuracy | Treat as a liveness response only; do not use it for environment attestation. |
| HTTP-04 | No CORS, cookie, CSRF, request-size or trusted-proxy policy is implemented. | High before auth exposure | Add and test these controls as part of a separately reviewed HTTP-boundary implementation. |
| HTTP-05 | Provider readiness route is unauthenticated but read-only and exposes only readiness metadata. | Low / monitor | Keep it free of secrets, account identifiers and mutable actions. |

## Release decision

**Not ready for public authentication exposure.** This review does not authorize routes, SMS delivery, production deployment, database migration, Google sign-in or payment processing. The next implementation proposal must include explicit request/response schemas, generic response behavior, gateway and application rate limits, session-cookie and CSRF handling, CORS/origin policy, trusted-proxy handling, and HTTP integration tests.
