import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";

test("production check uses only the management dry run and keeps build inputs out of Wrangler", t => {
  const bin = mkdtempSync(join(tmpdir(), "werkar-dry-run-"));
  t.after(() => rmSync(bin, {recursive: true, force: true}));
  writeFileSync(join(bin, "npx"), `#!/bin/sh
test -z "${"$"}{GOOGLE_CLIENT_ID+x}${"$"}{GOOGLE_CLIENT_SECRET+x}${"$"}{GOOGLE_BOOTSTRAP_ADMIN_EMAIL+x}" || exit 91
case "$*" in
 *fixture-google*|*--secrets-file*) exit 92 ;;
 *"wrangler.management.jsonc deploy --assets "*--dry-run*) echo synthetic-dry-run ;;
 *) exit 93 ;;
esac
`, {mode: 0o700});
  const result = spawnSync(process.execPath, ["worker/deploy-production.mjs", "--check"], {
    env: {PATH: bin, GOOGLE_CLIENT_ID: "fixture-google-id", GOOGLE_CLIENT_SECRET: "fixture-google-secret",
      GOOGLE_BOOTSTRAP_ADMIN_EMAIL: "fixture-google@example.test"},
    encoding: "utf8"
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.split("synthetic-dry-run").length, 2);
  assert.match(result.stdout, /Dry run only/);
  assert.doesNotMatch(result.stdout + result.stderr, /fixture-google/);
});
