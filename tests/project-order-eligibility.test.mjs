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


test("reviewed quotes cannot be accepted or create purchase orders while final approval is disabled", async () => {
  const { purchaseApi } = await import("../worker/purchase-api.js");
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(`
      CREATE TABLE projects(id TEXT PRIMARY KEY, status TEXT NOT NULL);
      CREATE TABLE project_lifecycle_state(project_id TEXT PRIMARY KEY, status TEXT NOT NULL);
      CREATE TABLE quotations(id TEXT PRIMARY KEY, project_id TEXT NOT NULL, status TEXT NOT NULL);
      CREATE TABLE purchase_orders(id TEXT PRIMARY KEY, quotation_id TEXT, order_number TEXT UNIQUE, created_by TEXT);
      CREATE TABLE quotation_events(id TEXT PRIMARY KEY);
      INSERT INTO projects VALUES('pilot','active');
      INSERT INTO quotations VALUES('offer','pilot','reviewed');
    `);
    const DB = {
      prepare: sql => ({ bind: (...args) => ({
        first: () => db.prepare(sql).get(...args),
        run: () => db.prepare(sql).run(...args)
      }) })
    };
    const submit = (path, fields) => purchaseApi(new Request("https://werkar.example/api/admin/" + path, {
      method: "POST",
      body: JSON.stringify({ quotation_id: "offer", ...fields })
    }), { DB }, "synthetic-actor");

    const decision = await submit("quotation_decisions", { status: "accepted", reason: "Pilot" });
    assert.equal(decision.status, 409);
    assert.equal((await decision.json()).error, "Final approval not enabled");

    const preview = await submit("purchase_order_preview", { order_number: "PILOT-1" });
    assert.equal(preview.status, 200);
    assert.deepEqual(await preview.json(), { quotationAccepted: false, releaseEnabled: false });

    const order = await submit("purchase_orders", { order_number: "PILOT-1" });
    assert.equal(order.status, 409);
    assert.equal((await order.json()).error, "Accepted quotation required");
    assert.equal(db.prepare("SELECT status FROM quotations WHERE id='offer'").get().status, "reviewed");
    assert.equal(db.prepare("SELECT COUNT(*) AS total FROM quotation_events").get().total, 0);
    assert.equal(db.prepare("SELECT COUNT(*) AS total FROM purchase_orders").get().total, 0);
  } finally {
    db.close();
  }
});
