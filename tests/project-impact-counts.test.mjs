import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {projectApi} from "../worker/project-api.js";

test("project impact counts distinct suppliers across links and quotes", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(readFileSync(new URL("../database/0002_create_projects.sql", import.meta.url), "utf8"));
    db.exec(`
      CREATE TABLE project_lifecycle_state(project_id TEXT,status TEXT);
      CREATE TABLE project_products(project_id TEXT,product_id TEXT);
      CREATE TABLE supplier_products(supplier_id TEXT,product_id TEXT);
      CREATE TABLE quotations(id TEXT,project_id TEXT,supplier_id TEXT);
      CREATE TABLE purchase_orders(quotation_id TEXT);
      CREATE TABLE cost_entries(project_id TEXT);
      INSERT INTO projects(id,code,name,country_code,city,project_type,base_currency,responsible)
        VALUES ('a','A','Pilot','CA','Toronto','other','CAD','Test'),
               ('b','B','Control','CA','Toronto','other','CAD','Test');
      INSERT INTO project_products VALUES ('a','door'),('b','window');
      INSERT INTO supplier_products VALUES ('shared','door'),('linked-only','door'),('other','window');
      INSERT INTO quotations VALUES ('q1','a','shared'),('q2','a','shared'),('q3','b','other');
      INSERT INTO purchase_orders VALUES ('q1'),('q3');
      INSERT INTO cost_entries VALUES ('a'),('b'),('b');
    `);
    const DB = {prepare(query) {
      const statement = db.prepare(query);
      return {bind: (...values) => ({first: () => statement.get(...values)})};
    }};
    const response = await projectApi(new Request("https://example.test/api/admin/projects/a/impact"), {DB}, "synthetic-user");
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {counts: {products: 1, quotations: 2, orders: 1, financial_records: 1, suppliers: 2}});
  } finally {
    db.close();
  }
});
