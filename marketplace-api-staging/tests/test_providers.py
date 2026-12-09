from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_healthz_is_staging_only():
    response = client.get("/healthz")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "environment": "staging"}


def test_providers_default_to_disabled(monkeypatch):
    for name in (
        "BKASH_ENABLED", "BKASH_SELLER_DIRECT_APPROVED",
        "NAGAD_ENABLED", "NAGAD_SELLER_DIRECT_APPROVED",
    ):
        monkeypatch.delenv(name, raising=False)

    response = client.get("/v1/payment-providers")
    assert response.status_code == 200
    body = response.json()
    assert body["collection_model"] == "direct_to_seller"
    assert body["platform_holds_funds"] is False
    assert body["checkout_available"] is False
    assert all(p["enabled"] is False for p in body["providers"])
    assert all(p["live_payments_enabled"] is False for p in body["providers"])


def test_flags_do_not_expose_credentials(monkeypatch):
    monkeypatch.setenv("BKASH_ENABLED", "true")
    monkeypatch.setenv("BKASH_SELLER_DIRECT_APPROVED", "true")
    monkeypatch.setenv("BKASH_API_SECRET", "never-return-this-secret")
    monkeypatch.setenv("BKASH_MERCHANT_ACCOUNT_REF", "seller-ref-demo")

    body = client.get("/v1/payment-providers").json()
    bkash = body["providers"][0]
    assert bkash["status"] == "provisioned_pending_credentials"
    assert "never-return-this-secret" not in str(body)
    assert "seller-ref-demo" not in str(body)
    assert "merchant_account_reference_present" in bkash
    assert bkash["live_payments_enabled"] is False
