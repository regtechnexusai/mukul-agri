"""Disposable-PostgreSQL integration tests for atomic OTP verification."""
import os
import uuid
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import psycopg
import pytest

from app.auth_core import OTPPurpose, otp_digest
from app.auth_repository import (
    IssueResult, PostgresOTPChallengeIssuer, PostgresOTPRepository,
    PostgresSessionRepository, SessionResult, VerificationResult,
)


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



def _issuer():
    return PostgresOTPChallengeIssuer(
        _connect,
        lambda version: _SECRET if version == "ci-v1" else None,
        b"ci-only-phone-rate-key-32-bytes!!",
        "ci-v1",
    )


def test_challenge_issue_persists_only_keyed_phone_and_enforces_cooldown():
    phone = "+88017" + str(uuid.uuid4().int % 100_000_000).zfill(8)
    issuer = _issuer()
    result, challenge = issuer.issue(phone, OTPPurpose.SIGN_IN)
    assert result == IssueResult.ISSUED
    assert challenge is not None and len(challenge.code) == 6

    result, duplicate = issuer.issue(phone, OTPPurpose.SIGN_IN)
    assert result == IssueResult.COOLDOWN
    assert duplicate is None

    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT count(*) FROM marketplace_auth_send_limits WHERE octet_length(phone_hmac) = 32"
            )
            assert cur.fetchone()[0] >= 1


def test_challenge_issue_enforces_three_sends_per_rolling_30_minutes():
    phone = "+88018" + str(uuid.uuid4().int % 100_000_000).zfill(8)
    issuer = _issuer()
    result, first = issuer.issue(phone, OTPPurpose.REGISTRATION)
    assert result == IssueResult.ISSUED

    # Advance only this synthetic phone's stored timestamps to just beyond
    # the resend cooldown while keeping them inside the 30-minute window.
    for _ in range(2):
        with _connect() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE marketplace_auth_send_limits
                       SET sent_at = ARRAY(
                         SELECT value - INTERVAL '61 seconds'
                           FROM unnest(sent_at) AS value
                       )
                     WHERE phone_hmac = %s
                    """,
                    (__import__("hmac").new(
                        b"ci-only-phone-rate-key-32-bytes!!",
                        phone.encode(), __import__("hashlib").sha256
                    ).digest(),),
                )
        result, _ = issuer.issue(phone, OTPPurpose.REGISTRATION)
        assert result == IssueResult.ISSUED

    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE marketplace_auth_send_limits
                   SET sent_at = ARRAY(
                     SELECT value - INTERVAL '61 seconds'
                       FROM unnest(sent_at) AS value
                   )
                 WHERE phone_hmac = %s
                """,
                (__import__("hmac").new(
                    b"ci-only-phone-rate-key-32-bytes!!",
                    phone.encode(), __import__("hashlib").sha256
                ).digest(),),
            )
    result, blocked = issuer.issue(phone, OTPPurpose.REGISTRATION)
    assert result == IssueResult.LIMIT_30M
    assert blocked is None



def _active_account():
    account_id = uuid.uuid4()
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO marketplace_accounts
                  (account_id, account_role, display_name, mobile_e164,
                   account_status, mobile_verified_at)
                VALUES (%s, 'buyer', 'Session Test Buyer', '+88019' ||
                        lpad((floor(random() * 100000000))::text, 8, '0'),
                        'active', NOW())
                """,
                (account_id,),
            )
    return account_id


def test_session_create_csrf_validation_idle_refresh_and_revocation():
    account_id = _active_account()
    sessions = PostgresSessionRepository(_connect)
    issued = sessions.create(account_id)
    assert len(issued.session_token) >= 40
    assert len(issued.csrf_token) >= 40

    status, principal = sessions.authenticate(
        issued.session_token, require_csrf=True
    )
    assert status == SessionResult.CSRF_INVALID
    assert principal is None

    status, principal = sessions.authenticate(
        issued.session_token, issued.csrf_token, require_csrf=True
    )
    assert status == SessionResult.ACTIVE
    assert principal is not None and principal.account_id == account_id

    assert sessions.revoke(issued.session_token, "logout") is True
    status, principal = sessions.authenticate(issued.session_token)
    assert status == SessionResult.REVOKED
    assert principal is None


def test_session_tokens_are_not_stored_in_plaintext():
    account_id = _active_account()
    sessions = PostgresSessionRepository(_connect)
    issued = sessions.create(account_id)
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT token_digest, csrf_token_digest
                  FROM marketplace_auth_sessions
                 WHERE session_id = %s
                """,
                (issued.session_id,),
            )
            token_digest, csrf_digest = cur.fetchone()
    assert token_digest != issued.session_token.encode()
    assert csrf_digest != issued.csrf_token.encode()
    assert len(token_digest) == 32 and len(csrf_digest) == 32



def test_session_rotation_revokes_old_and_preserves_absolute_expiry():
    account_id = _active_account()
    sessions = PostgresSessionRepository(_connect)
    old = sessions.create(account_id)
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT absolute_expires_at FROM marketplace_auth_sessions WHERE session_id = %s",
                (old.session_id,),
            )
            original_absolute_expiry = cur.fetchone()[0]

    replacement = sessions.rotate(old.session_token)
    assert replacement is not None
    assert replacement.session_token != old.session_token
    assert replacement.absolute_expires_at == original_absolute_expiry
    assert replacement.idle_expires_at <= original_absolute_expiry

    old_status, _ = sessions.authenticate(old.session_token)
    new_status, principal = sessions.authenticate(replacement.session_token)
    assert old_status == SessionResult.REVOKED
    assert new_status == SessionResult.ACTIVE
    assert principal is not None and principal.account_id == account_id



def _run_concurrently(call, workers=8):
    """Start independent repository calls together; each call opens its own DB connection."""
    barrier = Barrier(workers)

    def invoke(_):
        barrier.wait(timeout=15)
        return call()

    with ThreadPoolExecutor(max_workers=workers) as pool:
        return list(pool.map(invoke, range(workers)))


def test_concurrent_correct_verification_consumes_challenge_exactly_once():
    challenge_id = _new_challenge()
    repo = _repo()

    results = _run_concurrently(
        lambda: repo.verify(challenge_id, OTPPurpose.SIGN_IN, "123456")
    )

    assert Counter(results) == {
        VerificationResult.VERIFIED: 1,
        VerificationResult.CONSUMED: 7,
    }
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT consumed_at, attempt_count
                  FROM marketplace_auth_challenges
                 WHERE challenge_id = %s
                """,
                (challenge_id,),
            )
            consumed_at, attempts = cur.fetchone()
    assert consumed_at is not None
    assert attempts == 0


def test_concurrent_failed_verification_attempts_are_capped_at_five():
    challenge_id = _new_challenge()
    repo = _repo()

    results = _run_concurrently(
        lambda: repo.verify(challenge_id, OTPPurpose.SIGN_IN, "000000")
    )

    assert Counter(results) == {
        VerificationResult.INVALID: 4,
        VerificationResult.LOCKED: 4,
    }
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT attempt_count
                  FROM marketplace_auth_challenges
                 WHERE challenge_id = %s
                """,
                (challenge_id,),
            )
            attempts = cur.fetchone()[0]
    assert attempts == 5
    assert repo.verify(challenge_id, OTPPurpose.SIGN_IN, "123456") == VerificationResult.LOCKED


def test_concurrent_otp_issuance_obeys_single_phone_cooldown():
    phone = "+88016" + str(uuid.uuid4().int % 100_000_000).zfill(8)
    issuer = _issuer()

    results = _run_concurrently(
        lambda: issuer.issue(phone, OTPPurpose.SIGN_IN)[0]
    )

    assert Counter(results) == {
        IssueResult.ISSUED: 1,
        IssueResult.COOLDOWN: 7,
    }
    with _connect() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT count(*)
                  FROM marketplace_auth_challenges
                 WHERE phone_e164 = %s
                   AND purpose = 'sign_in'
                   AND consumed_at IS NULL
                   AND invalidated_at IS NULL
                """,
                (phone,),
            )
            active_challenges = cur.fetchone()[0]
    assert active_challenges == 1
