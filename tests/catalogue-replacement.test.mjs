import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { catalogueApi } from '../worker/catalogue-api.js';

test('a withdrawn catalogue needs a new draft and retains its PDF history', async (t) => {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(readFileSync(new URL('../database/0023_catalogue_revisions.sql', import.meta.url), 'utf8'));

  const db = {
    prepare(query) {
      const statement = sqlite.prepare(query);
      return {
        all: () => ({ results: statement.all() }),
        bind: (...values) => ({ first: () => statement.get(...values) })
      };
    }
  };
  const origin = 'https://example.test';
  const submit = (revision, state, fields = {}) => catalogueApi(
    new Request(origin + '/api/admin/catalogues', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify({ slug: 'pilot', revision, state, ...fields })
    }),
    db,
    { roles: ['administrator'], id: 'synthetic-admin' },
    (body, status) => ({ body, status })
  );

  const original = 'catalogs/pilot/original.pdf';
  const replacement = 'catalogs/pilot/replacement.pdf';
  assert.equal((await submit(0, 'draft', { title: 'Original', path: original })).status, 201);
  assert.equal((await submit(1, 'approved')).status, 201);
  assert.equal((await submit(2, 'withdrawn')).status, 201);
  assert.equal((await submit(3, 'approved')).status, 409);
  assert.equal((await submit(3, 'draft', { title: 'Replacement', path: replacement })).status, 201);
  assert.equal((await submit(4, 'approved')).status, 201);

  const revisions = sqlite.prepare('SELECT revision, state, path FROM catalogue_revisions ORDER BY revision').all();
  assert.deepEqual(revisions.map(row => [row.revision, row.state, row.path]), [
    [1, 'draft', original],
    [2, 'approved', original],
    [3, 'withdrawn', original],
    [4, 'draft', replacement],
    [5, 'approved', replacement]
  ]);

  const history = await catalogueApi(
    new Request(origin + '/api/admin/catalogues'), db,
    { roles: ['administrator'] }, body => body
  );
  assert.deepEqual(history.items.map(({ revision }) => revision), [5, 4, 3, 2, 1]);
  assert.ok(history.items.every(item => !Object.hasOwn(item, 'actor')));
});
