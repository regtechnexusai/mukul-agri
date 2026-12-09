"""Transactional PostgreSQL OTP verification repository.

Only the authentication service role may call this repository. No HTTP routes,
SMS delivery, account creation, or session issuance are implemented here.
"""
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Callable
from uuid import UUID

from .auth_core import OTPPurpose, otp_digest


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
                    valid = (
                        created_at <= expires_at
                        and otp_digest(secret, str(row_id), purpose, code) == expected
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
