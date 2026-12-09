# MUKUL Marketplace API — Free-tier staging foundation

**Status: isolated staging foundation.** The API is not connected to the marketplace frontend and is not authorized for live transactions.

## Free-tier deployment boundary
- Use only Render Free resources. Do not upgrade the database or API service to a paid plan.
- PostgreSQL database: `mukul-marketplace-free-db`, Singapore region.
- Render Free PostgreSQL has a limited lifetime. Export and verify backups before the expiry date shown in the Render dashboard.
- Keep the API in Singapore so it can use the database's internal connection URL.
- Set `DATABASE_URL` only in the Render service's encrypted environment settings. Never commit it or paste it into chat, source files, tickets, or logs.
- Do not use the External Database URL from a same-region Render service.

## Current business/payment model
- Each seller is the payee and uses their own provider-approved receiving arrangement.
- MUKUL does not collect, pool, hold, escrow, split or settle seller funds.
- bKash and Nagad remain disabled. No checkout, payment initiation, callback, refund, payout or settlement endpoints exist.
- The user's own mobile number must not be configured as a shared merchant account for all sellers.
- The existing `quiz-api-staging` is unrelated and is not reused.

## Migration runner
Numbered SQL migrations live in `migrations/`. The runner:
- checksums each migration and records successful application in `marketplace_schema_migrations`;
- serializes concurrent runs with a PostgreSQL advisory lock;
- runs each migration and its ledger entry in one transaction;
- refuses to continue if an already-applied migration file has changed;
- never prints the connection URL.

From this directory, with `DATABASE_URL` set in the environment:
```sh
python -m app.migrate --check
python -m app.migrate --apply
```
Run `--check` first. `--apply` changes the database and must only be run against the dedicated MUKUL Free staging database, never a production or unrelated database. The Render read-only SQL query feature cannot apply migrations.

## Local API run
Use Python 3.11+:
```sh
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8092
```
Check `/healthz` and `/v1/payment-providers`. Do not expose this scaffold to the internet.

## Authentication boundary
Phone OTP is the intended primary sign-in method. Existing OTP/session repository code is not yet exposed through HTTP routes; no SMS is sent and no authentication endpoint is enabled. Do not expose OTP codes or create a production login flow until a verified SMS delivery provider, secret management, route-level controls and security tests are in place.

## Later payment activation gates
Only after written provider approval and seller onboarding:
1. Obtain provider-issued seller-direct integration documentation and sandbox credentials.
2. Verify the seller's legal identity and provider merchant ownership.
3. Store credentials in encrypted hosting secrets, never in Git, browser code, SQL rows, or logs.
4. Add a reviewed provider adapter and signed server-to-server verification.
5. Implement idempotent payment attempts, reconciliation, refund/dispute controls and tests.
6. Complete privacy, security, operational and legal reviews.
7. Obtain separate approval before any production deployment or live payment activation.


## Running migrations on Render Free without Shell

Render Free compute does not provide Shell or One-Off Jobs. This repository includes a manual GitHub Actions workflow at **Actions → MUKUL staging database migrations**.

1. In GitHub repository Settings → Secrets and variables → Actions, create the repository secret `MUKUL_STAGING_DATABASE_URL`.
2. Copy the **Internal Database URL** from the dedicated `mukul-marketplace-free-db` Render PostgreSQL service directly into that secret. Do not put it in source code, workflow inputs, issues, or chat.
3. In GitHub Actions, select **MUKUL staging database migrations** → **Run workflow** → choose `check`.
4. Review the output. Only if the check succeeds and the target is confirmed as the dedicated MUKUL staging database, run the workflow again with `apply`.
5. Confirm all four migrations are recorded as applied in the workflow log. The workflow never prints the database URL.

The workflow is manual-only, serializes runs, defaults to read-only `check`, and does not run during deploys. It does not enable payments or authentication routes. Never use a production or unrelated database URL.
