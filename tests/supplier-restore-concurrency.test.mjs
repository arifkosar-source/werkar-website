import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {masterDataApi} from "../worker/master-data-api.js";

test("concurrent restores record one supplier history event", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    for (const file of ["0003_create_suppliers_products.sql", "0019_supplier_lifecycle_audit.sql"]) {
      db.exec(readFileSync(new URL("../database/" + file, import.meta.url), "utf8"));
    }
    db.exec(`
      INSERT INTO suppliers(id,name,country_code,city) VALUES ('pilot','Synthetic supplier','CA','Toronto');
      INSERT INTO supplier_archives(supplier_id,actor_id,reason) VALUES ('pilot','test-admin','Test archive');
    `);
    let reads = 0;
    let release;
    const ready = new Promise(resolve => { release = resolve; });
    const DB = {
      prepare(query) {
        const statement = db.prepare(query);
        return {bind(...values) {
          return {
            async first() {
              const row = statement.get(...values);
              if (query.startsWith("SELECT supplier_id FROM supplier_archives")) {
                if (++reads === 2) release();
                await ready;
              }
              return row;
            },
            run: () => ({meta: statement.run(...values)})
          };
        }};
      },
      async batch(statements) {
        db.exec("BEGIN");
        try {
          const result = statements.map(statement => statement.run());
          db.exec("COMMIT");
          return result;
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
      }
    };
    const restore = actor => masterDataApi(new Request("https://example.test/api/admin/suppliers", {
      method: "POST", body: JSON.stringify({id: "pilot", operation: "restore", reason: "Test restore"})
    }), {DB}, actor);
    const responses = await Promise.all([restore("test-admin-a"), restore("test-admin-b")]);
    assert.deepEqual(responses.map(response => response.status).sort(), [200, 409]);
    assert.equal(db.prepare("SELECT COUNT(*) AS total FROM supplier_change_history WHERE action='restore'").get().total, 1);
    assert.equal(db.prepare("SELECT COUNT(*) AS total FROM supplier_archives").get().total, 0);
  } finally {
    db.close();
  }
});
