"""Transactional PostgreSQL OTP verification repository.

Only the authentication service role may call this repository. No HTTP routes,
SMS delivery, account creation, or session issuance are implemented here.
"""
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from datetime import timedelta
import hashlib
import hmac
import secrets
from uuid import uuid4

from .auth_core import OTPError, generate_otp, normalize_bd_mobile, otp_digest
from typing import Callable
from uuid import UUID

from .auth_core import OTPPurpose, verify_otp_digest


class VerificationResult(str, Enum):
    VERIFIED = "verified"
    INVALID = "invalid"
    EXPIRED = "expired"
    LOCKED = "locked"
    CONSUMED = "consumed"
    NOT_FOUND = "not_found"


@dataclass(frozen=True)
class ChallengeRecord:
    challenge_id: UUID
    purpose: OTPPurpose
    otp_hmac: bytes
    hmac_key_version: str
    attempt_count: int
    max_attempts: int
    created_at: object
    expires_at: object
    consumed_at: object
    invalidated_at: object


class PostgresOTPRepository:
    """Uses a DB-API connection factory (psycopg 3 compatible).

    Verification is serialized by SELECT ... FOR UPDATE. A wrong attempt is
    committed before returning; a correct code is consumed in the same
    transaction. The caller must supply a server-side HMAC key resolver.
    """

    def __init__(
        self,
        connect: Callable,
        key_resolver: Callable[[str], bytes | None],
    ) -> None:
        self._connect = connect
        self._key_resolver = key_resolver

    def verify(
        self,
        challenge_id: str | UUID,
        purpose: OTPPurpose,
        code: str,
    ) -> VerificationResult:
        try:
            challenge_uuid = UUID(str(challenge_id))
        except (ValueError, TypeError, AttributeError):
            return VerificationResult.NOT_FOUND

        # The connection context commits on success and rolls back on errors.
        with self._connect() as conn:
            with conn.cursor() as cur:
                # This role has only the challenge/session permissions granted
                # by migration 003 and remains subject to forced RLS.
                cur.execute("SET LOCAL ROLE marketplace_auth_service")
                cur.execute(
                    """
                    SELECT challenge_id, purpose, otp_hmac, hmac_key_version,
                           attempt_count, created_at, expires_at, consumed_at,
                           invalidated_at, (expires_at > NOW()) AS is_unexpired
                      FROM marketplace_auth_challenges
                     WHERE challenge_id = %s
                     FOR UPDATE
                    """,
                    (challenge_uuid,),
                )
                row = cur.fetchone()
                if row is None:
                    return VerificationResult.NOT_FOUND

                (row_id, stored_purpose, expected, key_version, attempts,
                 created_at, expires_at, consumed_at, invalidated_at,
                 is_unexpired) = row

                if consumed_at is not None:
                    return VerificationResult.CONSUMED
                if invalidated_at is not None:
                    return VerificationResult.CONSUMED
                if not is_unexpired:
                    return VerificationResult.EXPIRED
                if stored_purpose != purpose.value:
                    return VerificationResult.INVALID
                if attempts >= 5:
                    return VerificationResult.LOCKED

                secret = self._key_resolver(key_version)
                valid = False
                if secret is not None:
                    valid = verify_otp_digest(
                        secret, str(row_id), purpose, code, expected
                    )

                if valid:
                    cur.execute(
                        """
                        UPDATE marketplace_auth_challenges
                           SET consumed_at = NOW()
                         WHERE challenge_id = %s
                           AND consumed_at IS NULL
                           AND invalidated_at IS NULL
                        """,
                        (challenge_uuid,),
                    )
                    if cur.rowcount != 1:
                        # Defensive: row lock should make this unreachable.
                        return VerificationResult.CONSUMED
                    return VerificationResult.VERIFIED

                cur.execute(
                    """
                    UPDATE marketplace_auth_challenges
                       SET attempt_count = attempt_count + 1
                     WHERE challenge_id = %s
                       AND consumed_at IS NULL
                       AND invalidated_at IS NULL
                       AND attempt_count < 5
                    """,
                    (challenge_uuid,),
                )
                if cur.rowcount != 1:
                    return VerificationResult.LOCKED
                return (
                    VerificationResult.LOCKED
                    if attempts + 1 >= 5
                    else VerificationResult.INVALID
                )



class IssueResult(str, Enum):
    ISSUED = "issued"
    COOLDOWN = "cooldown"
    LIMIT_30M = "limit_30m"
    LIMIT_24H = "limit_24h"


@dataclass(frozen=True)
class IssuedChallenge:
    challenge_id: UUID
    code: str  # In-memory handoff only; never log, persist, or return publicly.


class PostgresOTPChallengeIssuer:
    """Atomically creates OTP challenges and enforces per-phone send limits.

    This component deliberately does not send SMS or expose an HTTP route.
    The caller must keep the returned code in memory and pass it to an approved
    SMS adapter only after the transaction commits.
    """

    def __init__(
        self,
        connect: Callable,
        otp_key_resolver: Callable[[str], bytes | None],
        phone_rate_key: bytes,
        otp_key_version: str,
    ) -> None:
        if not isinstance(phone_rate_key, bytes) or len(phone_rate_key) < 32:
            raise ValueError("phone rate-limit key must be at least 32 bytes")
        if not otp_key_version or len(otp_key_version) > 40:
            raise ValueError("invalid OTP key version")
        self._connect = connect
        self._otp_key_resolver = otp_key_resolver
        self._phone_rate_key = phone_rate_key
        self._otp_key_version = otp_key_version

    def issue(
        self, phone: str, purpose: OTPPurpose
    ) -> tuple[IssueResult, IssuedChallenge | None]:
        normalized = normalize_bd_mobile(phone)
        phone_hmac = hmac.new(
            self._phone_rate_key, normalized.encode(), hashlib.sha256
        ).digest()
        secret = self._otp_key_resolver(self._otp_key_version)
        if secret is None:
            raise OTPError("OTP secret unavailable")

        # One transaction serializes sends for the same keyed phone identifier.
        with self._connect() as conn:
            with conn.cursor() as cur:
                cur.execute("SET LOCAL ROLE marketplace_auth_service")
                cur.execute(
                    """
                    INSERT INTO marketplace_auth_send_limits (phone_hmac)
                    VALUES (%s)
                    ON CONFLICT (phone_hmac) DO NOTHING
                    """,
                    (phone_hmac,),
                )
                cur.execute(
                    """
                    SELECT sent_at
                      FROM marketplace_auth_send_limits
                     WHERE phone_hmac = %s
                     FOR UPDATE
                    """,
                    (phone_hmac,),
                )
                sent_at = list(cur.fetchone()[0])
                cur.execute("SELECT NOW()")
                now = cur.fetchone()[0]
                recent_30m = [t for t in sent_at if t > now - timedelta(minutes=30)]
                recent_24h = [t for t in sent_at if t > now - timedelta(hours=24)]

                if sent_at and sent_at[-1] > now - timedelta(seconds=60):
                    return IssueResult.COOLDOWN, None
                if len(recent_30m) >= 3:
                    return IssueResult.LIMIT_30M, None
                if len(recent_24h) >= 10:
                    return IssueResult.LIMIT_24H, None

                # Keep only the rolling 24-hour window; the table remains bounded.
                retained = recent_24h + [now]
                cur.execute(
                    """
                    UPDATE marketplace_auth_send_limits
                       SET sent_at = %s, updated_at = NOW()
                     WHERE phone_hmac = %s
                    """,
                    (retained, phone_hmac),
                )

                # A new challenge invalidates older outstanding challenges
                # for the same phone and purpose in this same transaction.
                cur.execute(
                    """
                    UPDATE marketplace_auth_challenges
                       SET invalidated_at = NOW()
                     WHERE phone_e164 = %s
                       AND purpose = %s
                       AND consumed_at IS NULL
                       AND invalidated_at IS NULL
                    """,
                    (normalized, purpose.value),
                )

                challenge_id = uuid4()
                code = generate_otp()
                digest = otp_digest(secret, str(challenge_id), purpose, code)
                cur.execute(
                    """
                    INSERT INTO marketplace_auth_challenges
                      (challenge_id, phone_e164, purpose, otp_hmac,
                       hmac_key_version, expires_at)
                    VALUES (%s, %s, %s, %s, %s, NOW() + INTERVAL '5 minutes')
                    """,
                    (challenge_id, normalized, purpose.value, digest,
                     self._otp_key_version),
                )
                return IssueResult.ISSUED, IssuedChallenge(challenge_id, code)



class SessionResult(str, Enum):
    ACTIVE = "active"
    INVALID = "invalid"
    EXPIRED = "expired"
    REVOKED = "revoked"
    CSRF_INVALID = "csrf_invalid"


@dataclass(frozen=True)
class IssuedSession:
    session_id: UUID
    session_token: str       # Set only as a Secure, HttpOnly cookie by a future route.
    csrf_token: str          # Return only through a CSRF response channel; never HttpOnly cookie.
    idle_expires_at: object
    absolute_expires_at: object


@dataclass(frozen=True)
class SessionPrincipal:
    account_id: UUID
    session_id: UUID
    idle_expires_at: object
    absolute_expires_at: object


class PostgresSessionRepository:
    """Server-side session lifecycle; HTTP cookie/CSRF middleware remains separate."""

    def __init__(self, connect: Callable) -> None:
        self._connect = connect

    @staticmethod
    def _token_digest(value: str) -> bytes:
        if not isinstance(value, str) or len(value) < 40:
            raise ValueError("invalid opaque token")
        return hashlib.sha256(value.encode()).digest()

    def create(
        self, account_id: str | UUID, *, idle_minutes: int = 30,
        absolute_hours: int = 12,
    ) -> IssuedSession:
        account_uuid = UUID(str(account_id))
        if not (1 <= idle_minutes <= 60 and 1 <= absolute_hours <= 24):
            raise ValueError("session lifetime outside policy")
        session_token = secrets.token_urlsafe(48)
        csrf_token = secrets.token_urlsafe(32)
        token_digest = self._token_digest(session_token)
        csrf_digest = self._token_digest(csrf_token)

        with self._connect() as conn:
            with conn.cursor() as cur:
                cur.execute("SET LOCAL ROLE marketplace_auth_service")
                cur.execute(
                    """
                    INSERT INTO marketplace_auth_sessions
                      (account_id, token_digest, csrf_token_digest,
                       idle_expires_at, absolute_expires_at)
                    VALUES (%s, %s, %s,
                            NOW() + (%s * INTERVAL '1 minute'),
                            NOW() + (%s * INTERVAL '1 hour'))
                    RETURNING session_id, idle_expires_at, absolute_expires_at
                    """,
                    (account_uuid, token_digest, csrf_digest,
                     idle_minutes, absolute_hours),
                )
                session_id, idle_expiry, absolute_expiry = cur.fetchone()
        return IssuedSession(
            session_id, session_token, csrf_token, idle_expiry, absolute_expiry
        )

    def authenticate(
        self, session_token: str, csrf_token: str | None = None,
        *, require_csrf: bool = False,
    ) -> tuple[SessionResult, SessionPrincipal | None]:
        try:
            token_digest = self._token_digest(session_token)
        except (ValueError, TypeError):
            return SessionResult.INVALID, None

        with self._connect() as conn:
            with conn.cursor() as cur:
                cur.execute("SET LOCAL ROLE marketplace_auth_service")
                cur.execute(
                    """
                    SELECT session_id, account_id, csrf_token_digest,
                           idle_expires_at, absolute_expires_at, revoked_at,
                           (idle_expires_at > NOW()) AS idle_valid,
                           (absolute_expires_at > NOW()) AS absolute_valid
                      FROM marketplace_auth_sessions
                     WHERE token_digest = %s
                     FOR UPDATE
                    """,
                    (token_digest,),
                )
                row = cur.fetchone()
                if row is None:
                    return SessionResult.INVALID, None
                (session_id, account_id, expected_csrf, idle_expiry,
                 absolute_expiry, revoked_at, idle_valid, absolute_valid) = row
                if revoked_at is not None:
                    return SessionResult.REVOKED, None
                if not absolute_valid or not idle_valid:
                    return SessionResult.EXPIRED, None
                if require_csrf:
                    if not isinstance(csrf_token, str):
                        return SessionResult.CSRF_INVALID, None
                    try:
                        supplied = self._token_digest(csrf_token)
                    except ValueError:
                        return SessionResult.CSRF_INVALID, None
                    if not hmac.compare_digest(supplied, expected_csrf):
                        return SessionResult.CSRF_INVALID, None

                cur.execute(
                    """
                    UPDATE marketplace_auth_sessions
                       SET last_seen_at = NOW(),
                           idle_expires_at = LEAST(
                             NOW() + INTERVAL '30 minutes', absolute_expires_at
                           )
                     WHERE session_id = %s
                    RETURNING idle_expires_at
                    """,
                    (session_id,),
                )
                refreshed_idle = cur.fetchone()[0]
                return SessionResult.ACTIVE, SessionPrincipal(
                    account_id, session_id, refreshed_idle, absolute_expiry
                )

    def revoke(self, session_token: str, reason: str = "logout") -> bool:
        if reason not in {
            "logout", "rotation", "account_suspended",
            "security_event", "admin_action",
        }:
            raise ValueError("invalid revocation reason")
        try:
            digest = self._token_digest(session_token)
        except (ValueError, TypeError):
            return False
        with self._connect() as conn:
            with conn.cursor() as cur:
                cur.execute("SET LOCAL ROLE marketplace_auth_service")
                cur.execute(
                    """
                    UPDATE marketplace_auth_sessions
                       SET revoked_at = NOW(), revoke_reason = %s
                     WHERE token_digest = %s AND revoked_at IS NULL
                    """,
                    (reason, digest),
                )
                return cur.rowcount == 1

    def rotate(self, session_token: str) -> IssuedSession | None:
        """Atomically revoke a valid session and replace it with a fresh one."""
        try:
            old_digest = self._token_digest(session_token)
        except (ValueError, TypeError):
            return None
        new_token = secrets.token_urlsafe(48)
        new_csrf = secrets.token_urlsafe(32)
        new_digest = self._token_digest(new_token)
        new_csrf_digest = self._token_digest(new_csrf)

        with self._connect() as conn:
            with conn.cursor() as cur:
                cur.execute("SET LOCAL ROLE marketplace_auth_service")
                cur.execute("""
                    SELECT session_id, account_id, absolute_expires_at,
                           (idle_expires_at > NOW()) AS idle_valid,
                           (absolute_expires_at > NOW()) AS absolute_valid,
                           revoked_at
                      FROM marketplace_auth_sessions
                     WHERE token_digest = %s
                     FOR UPDATE
                """, (old_digest,))
                row = cur.fetchone()
                if row is None:
                    return None
                old_id, account_id, absolute_expiry, idle_valid, absolute_valid, revoked_at = row
                if revoked_at is not None or not idle_valid or not absolute_valid:
                    return None
                cur.execute("""
                    UPDATE marketplace_auth_sessions
                       SET revoked_at = NOW(), revoke_reason = 'rotation'
                     WHERE session_id = %s AND revoked_at IS NULL
                """, (old_id,))
                if cur.rowcount != 1:
                    return None
                cur.execute("""
                    INSERT INTO marketplace_auth_sessions
                      (account_id, token_digest, csrf_token_digest,
                       idle_expires_at, absolute_expires_at)
                    VALUES (%s, %s, %s,
                            LEAST(NOW() + INTERVAL '30 minutes', %s),
                            %s)
                    RETURNING session_id, idle_expires_at, absolute_expires_at
                """, (account_id, new_digest, new_csrf_digest,
                      absolute_expiry, absolute_expiry))
                new_id, idle_expiry, absolute_expiry = cur.fetchone()
        return IssuedSession(new_id, new_token, new_csrf, idle_expiry, absolute_expiry)
