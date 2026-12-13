import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { catalogueApi } from "../worker/catalogue-api.js";

test("concurrent editorial decisions preserve exactly one new revision", async () => {
  const sql = new DatabaseSync(":memory:");
  try {
    sql.exec(readFileSync(new URL("../database/0023_catalogue_revisions.sql", import.meta.url), "utf8"));
    sql.exec("INSERT INTO catalogue_revisions(slug,revision,title,path,state,actor) VALUES('pilot',1,'Pilot','catalogs/pilot.pdf','draft','author')");
    let readers = 0;
    let release;
    const bothRead = new Promise(resolve => { release = resolve; });
    const db = {
      prepare(query) {
        const statement = sql.prepare(query);
        return {
          bind(...values) {
            return { async first() {
              const row = statement.get(...values);
              if (query.startsWith("SELECT")) {
                if (++readers === 2) release();
                await bothRead;
              }
              return row;
            } };
          }
        };
      }
    };
    const approve = id => catalogueApi(new Request("https://test.example/api/admin/catalogues", {
      method: "POST",
      headers: { origin: "https://test.example", "content-type": "application/json" },
      body: JSON.stringify({slug: "pilot", revision: 1, state: "approved"})
    }), db, {id, roles: ["administrator"]}, (body, status) => ({body, status}));
    const results = await Promise.all([approve("reviewer-a"), approve("reviewer-b")]);
    assert.deepEqual(results.map(result => result.status).sort(), [201, 409]);
    const revisions = sql.prepare("SELECT revision,state,path FROM catalogue_revisions ORDER BY revision").all();
    assert.deepEqual(revisions.map(row => [row.revision, row.state, row.path]), [
      [1, "draft", "catalogs/pilot.pdf"],
      [2, "approved", "catalogs/pilot.pdf"]
    ]);
  } finally {
    sql.close();
  }
});
