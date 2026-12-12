import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../worker/index.js';

const payload = { name: 'Test', email: 'test@example.org', category: 'Doors', message: 'Ölçü & fiyat' };
function submit(env, values = payload) {
  return worker.fetch(new Request('https://example.org/api/inquiries', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values)
  }), env);
}

test('An enquiry needs configured storage and valid fields', async () => {
  assert.equal((await submit({})).status, 503);
  assert.equal((await submit({ DB: {} }, { ...payload, email: '' })).status, 400);
});

test('Store the enquiry even when mail is not configured', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(readFileSync(new URL('../database/0001_create_inquiries.sql', import.meta.url), 'utf8'));
  const DB = {
    prepare(sql) {
      const statement = db.prepare(sql);
      return { bind: (...values) => ({ run: () => statement.run(...values) }) };
    }
  };
  const response = await submit({ DB });
  assert.equal(response.status, 201);
  const result = await response.json();
  assert.equal(result.notificationSent, false);
  const row = db.prepare('SELECT * FROM inquiries WHERE id = ?').get(result.id);
  assert.equal(row.details, payload.message);
  assert.equal(row.email, payload.email);
  assert.equal(row.notification_sent, 0);
});
