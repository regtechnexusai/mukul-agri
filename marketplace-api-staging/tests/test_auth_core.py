from datetime import datetime, timedelta, timezone

import pytest

from app.auth_core import (
    OTPError, OTPPolicy, OTPPurpose, challenge_is_usable,
    generate_otp, increment_attempt_is_locked, normalize_bd_mobile,
    otp_digest, session_token_digest, verify_otp_digest,
)


@pytest.mark.parametrize("raw", [
    "01712345678", "+8801712345678", "8801712345678",
    "008801712345678", "+880 1712-345-678",
])
def test_bd_mobile_normalization(raw):
    assert normalize_bd_mobile(raw) == "+8801712345678"


@pytest.mark.parametrize("raw", [
    "01212345678", "0171234567", "017123456789",
    "+1 2025550123", "01712ABC678", "", "123",
])
def test_rejects_invalid_mobile(raw):
    with pytest.raises(OTPError):
        normalize_bd_mobile(raw)


def test_otp_is_six_digits_and_digest_is_purpose_bound():
    secret = b"x" * 32
    code = generate_otp()
    assert len(code) == 6 and code.isdigit()
    digest = otp_digest(secret, "challenge-1", OTPPurpose.SIGN_IN, code)
    assert verify_otp_digest(secret, "challenge-1", OTPPurpose.SIGN_IN, code, digest)
    assert not verify_otp_digest(secret, "challenge-1", OTPPurpose.REGISTRATION, code, digest)
    assert not verify_otp_digest(secret, "challenge-2", OTPPurpose.SIGN_IN, code, digest)
    assert not verify_otp_digest(secret, "challenge-1", OTPPurpose.SIGN_IN, "00000", digest)


def test_otp_secret_must_be_at_least_32_bytes():
    with pytest.raises(OTPError):
        otp_digest(b"short", "id", OTPPurpose.SIGN_IN, "123456")


def test_challenge_expiry_consumption_and_attempt_limit():
    now = datetime.now(timezone.utc)
    policy = OTPPolicy()
    assert challenge_is_usable(
        created_at=now, expires_at=now + timedelta(minutes=5),
        consumed_at=None, attempts=0, policy=policy, now=now + timedelta(seconds=1),
    )
    assert not challenge_is_usable(
        created_at=now, expires_at=now + timedelta(minutes=5),
        consumed_at=None, attempts=0, policy=policy, now=now + timedelta(minutes=5),
    )
    assert not challenge_is_usable(
        created_at=now, expires_at=now + timedelta(minutes=5),
        consumed_at=now, attempts=0, policy=policy, now=now,
    )
    assert not challenge_is_usable(
        created_at=now, expires_at=now + timedelta(minutes=5),
        consumed_at=None, attempts=5, policy=policy, now=now,
    )
    assert increment_attempt_is_locked(5)
    assert not increment_attempt_is_locked(4)


def test_session_token_storage_uses_digest():
    digest = session_token_digest("A" * 64)
    assert len(digest) == 32
    assert digest != ("A" * 64).encode()
    with pytest.raises(OTPError):
        session_token_digest("short")
