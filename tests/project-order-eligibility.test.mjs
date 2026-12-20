import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";

test("project lifecycle state takes precedence when checking new order eligibility", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(`
      PRAGMA foreign_keys=ON;
      CREATE TABLE projects(id TEXT PRIMARY KEY, status TEXT NOT NULL);
      CREATE TABLE quotations(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id));
      CREATE TABLE purchase_orders(id TEXT PRIMARY KEY, quotation_id TEXT NOT NULL REFERENCES quotations(id));
      INSERT INTO projects VALUES('pilot','active'),('control','active');
      INSERT INTO quotations VALUES('offer','pilot'),('control-offer','control');
      INSERT INTO purchase_orders VALUES('historical','offer');
    `);
    db.exec(readFileSync(new URL("../database/0021_project_lifecycle.sql", import.meta.url), "utf8"));
    const change = db.prepare("INSERT INTO project_lifecycle_state(project_id,status,previous_status) VALUES('pilot',?,'active') ON CONFLICT(project_id) DO UPDATE SET status=excluded.status");
    const insert = db.prepare("INSERT INTO purchase_orders VALUES(?,?)");
    const countPilotOrders = db.prepare("SELECT COUNT(*) AS total FROM purchase_orders WHERE quotation_id=?");
    for (const state of ["inactive", "cancelled", "archived"]) {
      change.run(state);
      assert.throws(() => insert.run("blocked", "offer"), /Project is inactive, cancelled, or archived/);
      assert.equal(countPilotOrders.get("offer").total, 1, `${state} must leave pilot orders unchanged`);
    }
    assert.equal(insert.run("unrelated", "control-offer").changes, 1);
    assert.equal(db.prepare("SELECT quotation_id FROM purchase_orders WHERE id='historical'").get().quotation_id, "offer");
    change.run("active");
    assert.equal(insert.run("restored", "offer").changes, 1);
  } finally {
    db.close();
  }
});
