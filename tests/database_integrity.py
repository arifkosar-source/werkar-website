import sqlite3
from pathlib import Path
db=sqlite3.connect(":memory:")
db.execute("PRAGMA foreign_keys=ON")
for p in sorted(Path("database").glob("*.sql")):
    db.executescript(p.read_text())
assert db.execute("PRAGMA integrity_check").fetchall()==[("ok",)]
assert db.execute("PRAGMA foreign_key_check").fetchall()==[]
for table, message in [("purchase_orders","Purchase order release locked"),("quotation_final_approvals","Final approval release locked")]:
    try:
        db.execute(f"INSERT INTO {table} DEFAULT VALUES")
    except sqlite3.IntegrityError as exc:
        assert message in str(exc), (table,str(exc))
    else:
        raise AssertionError(f"Release lock missing: {table}")
print("Migration integrity and release locks verified")
