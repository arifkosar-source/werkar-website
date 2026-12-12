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

# Project archival is reversible, and inactive or cancelled projects cannot receive new orders.
db.execute("INSERT INTO projects(id,code,name,country_code,city,project_type,base_currency,responsible,status) VALUES('life-p','LIFE-1','Lifecycle test','CA','Toronto','commercial','CAD','Test','active')")
db.execute("INSERT INTO suppliers(id,name,country_code,city,status) VALUES('life-s','Lifecycle supplier','CA','Toronto','approved')")
# Exercise the lifecycle trigger in isolation from the pre-existing accepted-quote release lock.
db.execute("DROP TRIGGER purchase_order_accepted_quote")
db.execute("DROP TRIGGER purchase_order_release_lock")
db.execute("INSERT INTO quotations(id,project_id,supplier_id,reference,quote_date,currency,incoterm,named_place,status) VALUES('life-q','life-p','life-s','LIFE-Q','2026-12-01','CAD','DDP','Toronto','reviewed')")
for status in ("inactive", "cancelled", "archived"):
    db.execute("INSERT INTO project_lifecycle_state(project_id,status,previous_status) VALUES('life-p',?, 'active') ON CONFLICT(project_id) DO UPDATE SET status=excluded.status", (status,))
    try:
        db.execute("INSERT INTO purchase_orders(id,quotation_id,order_number,created_by) VALUES(?,?,?,?)", (f"life-o-{status}","life-q",f"LIFE-{status}","test"))
    except sqlite3.IntegrityError as exc:
        assert "Project is inactive" in str(exc), str(exc)
    else:
        raise AssertionError(f"Order was accepted for {status} project")
db.execute("UPDATE project_lifecycle_state SET status='active' WHERE project_id='life-p'")
db.execute("INSERT INTO purchase_orders(id,quotation_id,order_number,created_by) VALUES('life-order','life-q','LIFE-ACTIVE','test')")
try:
    db.execute("DELETE FROM projects WHERE id='life-p'")
except sqlite3.IntegrityError as exc:
    assert "FOREIGN KEY constraint failed" in str(exc), str(exc)
else:
    raise AssertionError("Project with linked records was physically deleted")
assert db.execute("SELECT COUNT(*) FROM quotations WHERE id='life-q'").fetchone()[0] == 1
assert db.execute("SELECT COUNT(*) FROM purchase_orders WHERE id='life-order'").fetchone()[0] == 1
print("Project lifecycle order guard and linked-record preservation verified")

# Supplier eligibility applies only to new orders; existing orders remain intact.
db.execute("UPDATE suppliers SET status='inactive' WHERE id='life-s'")
for order_id, order_number in [("life-order-inactive", "LIFE-INACTIVE-SUPPLIER")]:
    try:
        db.execute("INSERT INTO purchase_orders(id,quotation_id,order_number,created_by) VALUES(?,?,?,?)", (order_id,"life-q",order_number,"test"))
    except sqlite3.IntegrityError as exc:
        assert "Active supplier required" in str(exc), str(exc)
    else:
        raise AssertionError("Order was accepted for an inactive supplier")
db.execute("UPDATE suppliers SET status='approved' WHERE id='life-s'")
db.execute("INSERT INTO supplier_archives(supplier_id,actor_id,reason) VALUES('life-s','test','archive guard test')")
try:
    db.execute("INSERT INTO purchase_orders(id,quotation_id,order_number,created_by) VALUES('life-order-archived','life-q','LIFE-ARCHIVED-SUPPLIER','test')")
except sqlite3.IntegrityError as exc:
    assert "Active supplier required" in str(exc), str(exc)
else:
    raise AssertionError("Order was accepted for an archived supplier")
assert db.execute("SELECT COUNT(*) FROM purchase_orders WHERE id='life-order'").fetchone()[0] == 1
print("Supplier order guard and existing order preservation verified")
