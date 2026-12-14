import test from "node:test";
import assert from "node:assert/strict";
import {existsSync,mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {packagePanel} from "../worker/panel-assets.mjs";

test("management package includes HTML dependencies and excludes private source files", t => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const assets = mkdtempSync(join(tmpdir(), "werkar-panel-assets-test-"));
  t.after(() => rmSync(assets, {recursive: true, force: true}));
  packagePanel(root, assets);
  const page = readFileSync(join(assets, "management.html"), "utf8");
  const dependencies = [...page.matchAll(/<(?:script|link|img)\b[^>]*\b(?:src|href)="([^"]+)"/gi)]
    .map(([,url]) => new URL(url, "https://panel.example.test/management.html"))
    .filter(url => url.origin === "https://panel.example.test");
  assert.ok(dependencies.some(url => url.pathname === "/js/management.js"));
  for (const dependency of dependencies) {
    assert.ok(existsSync(join(assets, decodeURIComponent(dependency.pathname.slice(1)))), dependency.pathname);
  }
  for (const name of ["docs", "database", "worker", "wrangler.management.jsonc", "inquiries.html"]) {
    assert.equal(existsSync(join(assets, name)), false, name);
  }
});
