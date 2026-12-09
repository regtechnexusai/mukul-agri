# MUKUL Marketplace API — provider provisioning scaffold

**Status: isolated staging scaffold only.** Not deployed, not connected to the marketplace frontend, and not authorized for live transactions.

## Purpose
Reserve the configuration and data-model structure for seller-owned bKash and Nagad payment methods. Merchant account details and provider credentials are intentionally blank. Providers remain disabled until written approval, seller-specific merchant eligibility, API credentials, and security review are complete.

## Important model
- Each seller is the payee and uses their own provider-approved receiving arrangement.
- MUKUL does not collect, pool, hold, escrow, split or settle seller funds.
- MUKUL's platform merchant accounts are not substituted for seller accounts.
- The existing `quiz-api-staging` is unrelated and is not reused.

## Included
- FastAPI health and non-sensitive provider-readiness endpoint.
- bKash and Nagad feature flags default to disabled.
- No checkout, payment-initiation, callback, refund, payout or settlement endpoints.
- SQL baseline for seller records and seller-owned payment-method references.
- No provider credentials or merchant account details in source control.

## Authentication direction
Phone OTP is the primary marketplace sign-in method. Google OpenID Connect sign-in is optional and must not bypass phone verification required for marketplace actions. See [AUTHENTICATION_SPEC.md](./AUTHENTICATION_SPEC.md) for the security model, API contract, test requirements and release gates. No SMS is sent and no authentication endpoint is enabled by this specification.

## Local run
Use Python 3.11+:
```sh
cd marketplace-api-staging
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --host 127.0.0.1 --port 8092
```
Check `http://127.0.0.1:8092/healthz` and `http://127.0.0.1:8092/v1/payment-providers`.
Do not expose this scaffold to the internet. Do not use production data.

## Later configuration
Only after written provider approval and seller onboarding:
1. Obtain provider-issued seller-direct API/integration documentation and sandbox credentials.
2. Verify the seller's legal identity and provider merchant ownership.
3. Store credentials in a managed secret manager, never in Git, browser code, SQL rows, or logs.
4. Add a reviewed provider adapter and signed server-to-server verification.
5. Implement idempotent payment attempts, reconciliation, refund/dispute controls and tests.
6. Complete privacy, security, operational and legal reviews.
7. Obtain separate approval before any production deployment or live payment activation.

The environment file contains blank placeholders; setting a flag alone must not be treated as provider approval or enable a payment route.
