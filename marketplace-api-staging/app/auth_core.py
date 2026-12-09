"""Provider-neutral authentication primitives; no SMS, persistence, sessions or routes."""
from __future__ import annotations

import hashlib
import hmac
import re
import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from enum import Enum


class OTPPurpose(str, Enum):
    SIGN_IN = "sign_in"
    REGISTRATION = "registration"
    PHONE_CHANGE = "phone_change"


class OTPError(ValueError):
    """Safe domain error; public endpoints must map errors to generic responses."""


def normalize_bd_mobile(value: str) -> str:
    if not isinstance(value, str):
        raise OTPError("invalid phone")
    raw = value.strip()
    if not re.fullmatch(r"[+0-9()\\-\\s]+", raw):
        raise OTPError("invalid phone")
    digits = re.sub(r"\\D", "", raw)
    if digits.startswith("00880"):
        digits = digits[2:]
    if digits.startswith("880"):
        national = digits[3:]
    elif digits.startswith("0"):
        national = digits[1:]
    else:
        national = digits
    if not re.fullmatch(r"1[3-9]\\d{8}", national):
        raise OTPError("invalid phone")
    return "+880" + national


def generate_otp() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def otp_digest(secret: bytes, challenge_id: str, purpose: OTPPurpose, code: str) -> bytes:
    if not isinstance(secret, bytes) or len(secret) < 32:
        raise OTPError("OTP secret unavailable")
    if not re.fullmatch(r"\\d{6}", code or ""):
        raise OTPError("invalid code")
    message = f"mukul-otp:v1:{challenge_id}:{purpose.value}:{code}".encode()
    return hmac.new(secret, message, hashlib.sha256).digest()


def verify_otp_digest(secret: bytes, challenge_id: str, purpose: OTPPurpose,
                      code: str, expected: bytes) -> bool:
    try:
        candidate = otp_digest(secret, challenge_id, purpose, code)
    except OTPError:
        return False
    return hmac.compare_digest(candidate, expected)


def new_challenge_id() -> str:
    return secrets.token_urlsafe(24)


def new_session_token() -> str:
    return secrets.token_urlsafe(48)


def session_token_digest(token: str) -> bytes:
    if not isinstance(token, str) or len(token) < 40:
        raise OTPError("invalid session token")
    return hashlib.sha256(token.encode()).digest()


@dataclass(frozen=True)
class OTPPolicy:
    lifetime: timedelta = timedelta(minutes=5)
    max_attempts: int = 5
    resend_cooldown: timedelta = timedelta(seconds=60)
    max_sends_30m: int = 3
    max_sends_24h: int = 10


def challenge_is_usable(*, created_at: datetime, expires_at: datetime,
                         consumed_at: datetime | None, attempts: int,
                         policy: OTPPolicy = OTPPolicy(),
                         now: datetime | None = None) -> bool:
    current = now or datetime.now(timezone.utc)
    if current.tzinfo is None or created_at.tzinfo is None or expires_at.tzinfo is None:
        return False
    if consumed_at is not None or attempts >= policy.max_attempts:
        return False
    return created_at <= current < expires_at and expires_at <= created_at + policy.lifetime


def increment_attempt_is_locked(attempts_after_increment: int,
                                policy: OTPPolicy = OTPPolicy()) -> bool:
    return attempts_after_increment >= policy.max_attempts
