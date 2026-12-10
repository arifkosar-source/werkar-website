import sqlite3
from pathlib import Path
db=sqlite3.connect(":memory:")
db.execute("PRAGMA foreign_keys=ON")
for p in sorted(Path("database").glob("*.sql")):
    db.executescript(p.read_text())
assert db.execute("PRAGMA integrity_check").fetchall()==[("ok",)]
assert db.execute("PRAGMA foreign_key_check").fetchall()==[]
purchase_lock=db.execute("SELECT sql FROM sqlite_master WHERE type='trigger' AND name='purchase_order_release_lock'").fetchone()
assert purchase_lock and "Purchase order release locked" in purchase_lock[0]
for table, messages in [("purchase_orders",("Purchase order release locked","Active supplier required")),("quotation_final_approvals",("Final approval release locked",))]:
    try:
        db.execute(f"INSERT INTO {table} DEFAULT VALUES")
    except sqlite3.IntegrityError as exc:
        assert any(message in str(exc) for message in messages), (table,str(exc))
    else:
        raise AssertionError(f"Release lock missing: {table}")
print("Migration integrity and release locks verified")

# Verify orphan records are rejected independently of API validation.
for sql in [
    "INSERT INTO quotations(id,project_id,supplier_id,reference,quote_date,currency,incoterm,named_place) VALUES('test-q','missing-project','missing-supplier','TEST','2026-12-04','CAD','DDP','Vancouver')",
    "INSERT INTO quotation_lines(id,quotation_id,product_id,quantity_decimal,unit,unit_price_decimal) VALUES('test-l','missing-quote','missing-product','1','each','100')",
    "INSERT INTO shipments(id,purchase_order_id,reference,origin_country,destination_country,destination_place,transport_mode) VALUES('test-s','missing-order','TEST','TR','CA','Vancouver','sea')",
    "INSERT INTO shipment_packages(id,shipment_id,package_reference,length_cm,width_cm,height_cm,gross_weight_kg) VALUES('test-p','missing-shipment','TEST',1,1,1,1)"
]:
    try:
        db.execute(sql)
    except sqlite3.IntegrityError as exc:
        assert "FOREIGN KEY constraint failed" in str(exc), str(exc)
    else:
        raise AssertionError("Orphan record accepted")
print("Cross-module foreign key rejection verified")
