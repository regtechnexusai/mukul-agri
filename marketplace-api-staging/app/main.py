"""MUKUL marketplace provider-provisioning scaffold.

No payment initiation, callback, refund, payout, or settlement routes exist.
Providers remain disabled by default. This service is not production-ready.
"""
from __future__ import annotations

import os
from fastapi import FastAPI
from fastapi.responses import JSONResponse

if os.getenv("APP_ENV", "staging").strip().lower() == "production":
    raise RuntimeError(
        "Marketplace API production startup is blocked until security, provider, "
        "privacy, operational and release approvals are completed."
    )

app = FastAPI(
    title="MUKUL Marketplace API — Staging Provisioning",
    version="0.1.0",
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)


def _flag(name: str) -> bool:
    return os.getenv(name, "false").strip().lower() == "true"


def _provider_status(provider: str) -> dict[str, object]:
    prefix = provider.upper()
    enabled = _flag(f"{prefix}_ENABLED")
    approved = _flag(f"{prefix}_SELLER_DIRECT_APPROVED")
    # A configuration flag is not proof of provider approval. Keep readiness
    # false until both flags are explicitly set in a controlled environment.
    ready = enabled and approved
    return {
        "provider": provider,
        "enabled": enabled,
        "seller_direct_approval_recorded": approved,
        "status": "provisioned_pending_credentials" if ready else "not_configured",
        "merchant_account_reference_present": bool(
            os.getenv(f"{prefix}_MERCHANT_ACCOUNT_REF", "").strip()
        ),
        "live_payments_enabled": False,
    }


@app.get("/healthz", include_in_schema=False)
def healthz() -> dict[str, str]:
    return {"status": "ok", "environment": "staging"}


@app.get("/v1/payment-providers")
def payment_providers() -> JSONResponse:
    """Expose non-secret setup status only; never return credentials or account data."""
    return JSONResponse(
        status_code=200,
        content={
            "collection_model": "direct_to_seller",
            "platform_holds_funds": False,
            "providers": [
                _provider_status("bkash"),
                _provider_status("nagad"),
            ],
            "checkout_available": False,
            "note": (
                "Provisioning only. No payment initiation or live transaction "
                "capability is implemented."
            ),
        },
    )
