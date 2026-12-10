from pathlib import Path

from app.migrate import pending_migrations, read_applied_migrations


class FakeConnection:
    def __init__(self, ledger=None, rows=None):
        self.ledger = ledger
        self.rows = rows or []
        self.statements = []

    def execute(self, sql, params=None):
        self.statements.append(sql)
        if "to_regclass" in sql:
            return FakeResult({"ledger": self.ledger})
        if "SELECT migration_name" in sql:
            return FakeResult(self.rows)
        raise AssertionError(f"Unexpected SQL during read-only ledger inspection: {sql}")


class FakeResult:
    def __init__(self, value):
        self.value = value

    def fetchone(self):
        return self.value

    def fetchall(self):
        return self.value


def test_read_only_check_does_not_create_missing_ledger():
    conn = FakeConnection(ledger=None)
    assert read_applied_migrations(conn) == {}
    assert len(conn.statements) == 1
    assert "CREATE" not in conn.statements[0].upper()
    assert "INSERT" not in conn.statements[0].upper()


def test_read_only_check_reads_existing_ledger():
    conn = FakeConnection(
        ledger="marketplace_schema_migrations",
        rows=[
            {"migration_name": "001_core.sql", "checksum_sha256": "a" * 64},
            {"migration_name": "002_rls.sql", "checksum_sha256": "b" * 64},
        ],
    )
    assert read_applied_migrations(conn) == {
        "001_core.sql": "a" * 64,
        "002_rls.sql": "b" * 64,
    }
    assert len(conn.statements) == 2
    assert all("CREATE" not in sql.upper() for sql in conn.statements)


def test_pending_migrations_reports_all_when_ledger_is_absent(tmp_path: Path):
    first = tmp_path / "001_core.sql"
    second = tmp_path / "002_rls.sql"
    first.write_text("SELECT 1;", encoding="utf-8")
    second.write_text("SELECT 2;", encoding="utf-8")

    pending = pending_migrations([first, second], {})

    assert [path.name for path, _ in pending] == ["001_core.sql", "002_rls.sql"]
    assert all(len(checksum) == 64 for _, checksum in pending)


def test_pending_migrations_rejects_changed_applied_migration(tmp_path: Path):
    migration = tmp_path / "001_core.sql"
    migration.write_text("SELECT 1;", encoding="utf-8")

    try:
        pending_migrations([migration], {"001_core.sql": "0" * 64})
    except RuntimeError as exc:
        assert "Checksum mismatch" in str(exc)
    else:
        raise AssertionError("Changed applied migration must be rejected")
