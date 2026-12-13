import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {catalogueApi} from "../worker/catalogue-api.js";

test("withdrawing a catalogue and drafting a replacement preserves both catalogues' histories", async () => {
  const sql = new DatabaseSync(":memory:");
  try {
    sql.exec(readFileSync(new URL("../database/0023_catalogue_revisions.sql", import.meta.url), "utf8"));
    const db = {prepare(query) {
      const statement = sql.prepare(query);
      return {all: () => ({results: statement.all()}), bind: (...args) => ({first: () => statement.get(...args)})};
    }};
    const send = body => catalogueApi(new Request("https://example.test/api/admin/catalogues", body ? {
      method: "POST", headers: {origin: "https://example.test", "content-type": "application/json"},
      body: JSON.stringify(body)
    } : {}), db, {id: "synthetic-editor", roles: ["administrator"]}, (data, status = 200) => Response.json(data, {status}));
    const draft = (slug, revision, path) => send({slug, revision, path, state: "draft", title: slug});
    for (const slug of ["doors", "windows"]) {
      assert.equal((await draft(slug, 0, "catalogs/" + slug + "-v1.pdf")).status, 201);
      assert.equal((await send({slug, revision: 1, state: "approved"})).status, 201);
    }
    assert.equal((await send({slug: "doors", revision: 2, state: "withdrawn"})).status, 201);
    assert.equal((await draft("doors", 3, "catalogs/doors-v2.pdf")).status, 201);
    assert.equal((await send({slug: "doors", revision: 2, state: "approved"})).status, 409);
    const {items} = await (await send()).json();
    assert.deepEqual(items.map(({slug, revision, state, path}) => [slug, revision, state, path]), [
      ["doors", 4, "draft", "catalogs/doors-v2.pdf"],
      ["doors", 3, "withdrawn", "catalogs/doors-v1.pdf"],
      ["doors", 2, "approved", "catalogs/doors-v1.pdf"],
      ["doors", 1, "draft", "catalogs/doors-v1.pdf"],
      ["windows", 2, "approved", "catalogs/windows-v1.pdf"],
      ["windows", 1, "draft", "catalogs/windows-v1.pdf"]
    ]);
  } finally {
    sql.close();
  }
});
