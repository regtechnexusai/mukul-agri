"""Apply numbered PostgreSQL migrations safely.

--check is strictly read-only: it never creates the migration ledger.
--apply creates the ledger and applies pending migrations transactionally.
DATABASE_URL must be provided by the hosting environment and is never printed.
"""
from __future__ import annotations

import argparse
import hashlib
import os
import re
from pathlib import Path

import psycopg
from psycopg.rows import dict_row

MIGRATIONS = Path(__file__).resolve().parent.parent / "migrations"
LOCK_KEY = 73190420261209


def migration_files() -> list[Path]:
    files = sorted(MIGRATIONS.glob("[0-9][0-9][0-9]_*.sql"))
    if not files:
        raise RuntimeError("No numbered SQL migrations found")
    return files


def normalized_sql(path: Path) -> str:
    sql = path.read_text(encoding="utf-8")
    # The runner owns the transaction so migration and checksum commit atomically.
    sql = re.sub(r"^\s*BEGIN\s*;\s*", "", sql, count=1, flags=re.I)
    sql = re.sub(r"\s*COMMIT\s*;\s*$", "", sql, count=1, flags=re.I)
    return sql


def read_applied_migrations(conn) -> dict[str, str]:
    """Read the migration ledger without creating or modifying database objects."""
    relation = conn.execute(
        "SELECT to_regclass('public.marketplace_schema_migrations') AS ledger"
    ).fetchone()["ledger"]
    if relation is None:
        return {}
    rows = conn.execute(
        "SELECT migration_name, checksum_sha256 "
        "FROM public.marketplace_schema_migrations"
    ).fetchall()
    return {
        row["migration_name"]: row["checksum_sha256"].strip()
        for row in rows
    }


def pending_migrations(files: list[Path], applied: dict[str, str]):
    pending = []
    for path in files:
        checksum = hashlib.sha256(path.read_bytes()).hexdigest()
        old = applied.get(path.name)
        if old and old != checksum:
            raise RuntimeError(
                f"Checksum mismatch for applied migration {path.name}; refusing to continue"
            )
        if not old:
            pending.append((path, checksum))
    return pending


def main() -> int:
    parser = argparse.ArgumentParser(description="MUKUL PostgreSQL migration runner")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", action="store_true", help="read-only pending migration report")
    mode.add_argument("--apply", action="store_true", help="apply pending migrations")
    args = parser.parse_args()

    database_url = os.getenv("DATABASE_URL", "").strip()
    if not database_url:
        raise SystemExit("DATABASE_URL is not configured; no database changes made")

    files = migration_files()
    with psycopg.connect(
        database_url, connect_timeout=8, row_factory=dict_row, autocommit=True
    ) as conn:
        if args.check:
            # PostgreSQL enforces read-only semantics for every statement in this
            # transaction. An absent ledger means all repository migrations are pending.
            with conn.transaction():
                conn.execute("SET TRANSACTION READ ONLY")
                applied = read_applied_migrations(conn)
                pending = pending_migrations(files, applied)
            print(f"Applied: {len(applied)}; pending: {len(pending)}")
            for path, _ in pending:
                print(f"PENDING {path.name}")
            return 0

        # Apply mode alone may create the ledger or execute migrations.
        conn.execute("SELECT pg_advisory_lock(%s)", (LOCK_KEY,))
        try:
            with conn.transaction():
                conn.execute("""
                    CREATE TABLE IF NOT EXISTS public.marketplace_schema_migrations (
                        migration_name TEXT PRIMARY KEY,
                        checksum_sha256 CHAR(64) NOT NULL,
                        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                    )
                """)
            applied = read_applied_migrations(conn)
            pending = pending_migrations(files, applied)

            for path, checksum in pending:
                with conn.transaction():
                    conn.execute(normalized_sql(path), prepare=False)
                    conn.execute(
                        "INSERT INTO public.marketplace_schema_migrations "
                        "(migration_name, checksum_sha256) VALUES (%s, %s)",
                        (path.name, checksum),
                    )
                print(f"APPLIED {path.name}")
            print(f"Migration complete. Applied {len(pending)} migration(s).")
        finally:
            conn.execute("SELECT pg_advisory_unlock(%s)", (LOCK_KEY,))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
