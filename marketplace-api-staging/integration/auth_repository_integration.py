"""Disposable-PostgreSQL integration tests for atomic OTP verification."""
import os
import uuid

import psycopg
import pytest

from app.auth_core import OTPPurpose, otp_digest
from app.auth_repository import PostgresOTPRepository, VerificationResult


pytestmark = pytest.mark.skipif(
    not os.getenv("PGHOST"),
    reason="requires the disposable PostgreSQL service configured in CI",
)

_SECRET = b"ci-only-test-secret-material-32-bytes!"


def _connect():
    return psycopg.connect()


def _new_challenge(code="123456"):
    challenge_id = uuid.uuid4()
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO marketplace_auth_challenges
                  (challenge_id, phone_e164, purpose, otp_hmac,
                   hmac_key_version, expires_at)
                VALUES (%s, '+8801712345678', 'sign_in', %s, 'ci-v1',
                        NOW() + INTERVAL '5 minutes')
                """,
                (challenge_id, otp_digest(_SECRET, str(challenge_id),
                                          OTPPurpose.SIGN_IN, code)),
            )
    return challenge_id


def _repo():
    return PostgresOTPRepository(_connect, lambda version: _SECRET if version == "ci-v1" else None)


def test_correct_code_is_consumed_once():
    challenge_id = _new_challenge()
    repo = _repo()
    assert repo.verify(challenge_id, OTPPurpose.SIGN_IN, "123456") == VerificationResult.VERIFIED
    assert repo.verify(challenge_id, OTPPurpose.SIGN_IN, "123456") == VerificationResult.CONSUMED


def test_wrong_attempts_are_persisted_and_lock_at_five():
    challenge_id = _new_challenge()
    repo = _repo()
    for _ in range(4):
        assert repo.verify(challenge_id, OTPPurpose.SIGN_IN, "000000") == VerificationResult.INVALID
    assert repo.verify(challenge_id, OTPPurpose.SIGN_IN, "000000") == VerificationResult.LOCKED
    assert repo.verify(challenge_id, OTPPurpose.SIGN_IN, "123456") == VerificationResult.LOCKED


def test_purpose_mismatch_does_not_consume_challenge():
    challenge_id = _new_challenge()
    repo = _repo()
    assert repo.verify(challenge_id, OTPPurpose.REGISTRATION, "123456") == VerificationResult.INVALID
    assert repo.verify(challenge_id, OTPPurpose.SIGN_IN, "123456") == VerificationResult.VERIFIED
