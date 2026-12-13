import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {masterDataApi} from "../worker/master-data-api.js";

test("supplier history is scoped to one supplier and remains append-only", async () => {
  const sql = new DatabaseSync(":memory:");
  try {
    for (const file of ["0003_create_suppliers_products.sql", "0019_supplier_lifecycle_audit.sql"]) {
      sql.exec(readFileSync(new URL("../database/" + file, import.meta.url), "utf8"));
    }
    sql.exec(`
      INSERT INTO suppliers(id,name,country_code,city) VALUES ('a','Pilot A','CA','Toronto'),('b','Pilot B','CA','Vancouver');
      INSERT INTO supplier_change_history(id,supplier_id,actor_id,action,reason,new_values) VALUES
        ('event-a','a','synthetic-user','create','Test A','{}'),
        ('event-b','b','synthetic-user','create','Test B','{}');
    `);
    const DB = {prepare(query) {
      const statement = sql.prepare(query);
      return {bind: (...values) => ({
        first: () => statement.get(...values),
        all: () => ({results: statement.all(...values)})
      })};
    }};
    const get = id => masterDataApi(new Request("https://example.test/api/admin/suppliers?history=" + id), {DB}, "synthetic-user");
    const response = await get("a");
    assert.equal(response.status, 200);
    const {items} = await response.json();
    assert.deepEqual(items.map(row => row.id), ["event-a"]);
    assert.equal((await get("missing")).status, 404);
    assert.throws(() => sql.exec("UPDATE supplier_change_history SET reason='changed' WHERE id='event-a'"), /append-only/);
    assert.throws(() => sql.exec("DELETE FROM supplier_change_history WHERE id='event-a'"), /append-only/);
  } finally {
    sql.close();
  }
});
