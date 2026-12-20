import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";

test("archived suppliers cannot receive new orders and historical orders remain readable", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(`
      CREATE TABLE suppliers(id TEXT PRIMARY KEY, status TEXT NOT NULL);
      CREATE TABLE supplier_archives(supplier_id TEXT PRIMARY KEY);
      CREATE TABLE quotations(id TEXT PRIMARY KEY, supplier_id TEXT NOT NULL);
      CREATE TABLE purchase_orders(id TEXT PRIMARY KEY, quotation_id TEXT NOT NULL);
      INSERT INTO suppliers VALUES('pilot','approved');
      INSERT INTO quotations VALUES('offer','pilot');
      INSERT INTO purchase_orders VALUES('historical','offer');
    `);
    db.exec(readFileSync(new URL("../database/0020_supplier_purchase_guard.sql", import.meta.url), "utf8"));
    const insertOrder = db.prepare("INSERT INTO purchase_orders VALUES(?,'offer')");
    db.exec("INSERT INTO supplier_archives VALUES('pilot')");
    assert.throws(() => insertOrder.run("new"), /Active supplier required/);
    assert.equal(db.prepare("SELECT id FROM purchase_orders").get().id, "historical");
    db.exec("DELETE FROM supplier_archives WHERE supplier_id='pilot'");
    assert.equal(insertOrder.run("new").changes, 1);
  } finally {
    db.close();
  }
});
