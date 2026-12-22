import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier !== 'cloudflare:workers') return next(specifier, context);
    const stub = 'export class WorkerEntrypoint {constructor(ctx,env){this.env=env}}';
    return {url:'data:text/javascript,'+encodeURIComponent(stub), shortCircuit:true};
  }
});
const {InquiryReader} = await import('../worker/inquiry-reader.js').finally(() => hooks.deregister());

test('named reader returns at most 50 newest enquiries without exposing unrelated fields or changing records', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(readFileSync(new URL('../database/0001_create_inquiries.sql', import.meta.url), 'utf8'));
  db.exec("ALTER TABLE inquiries ADD COLUMN private_notes TEXT DEFAULT 'do not expose'");
  const DB = {prepare: sql => ({all: () => ({success:true, results:db.prepare(sql).all()})})};
  const reader = new InquiryReader({}, {DB});
  assert.deepEqual(await reader.list(), {items:[]});
  const insert = db.prepare(`INSERT INTO inquiries (id,name,email,category,details,created_at)
     VALUES (?, 'Example', 'test@example.org', 'Doors', 'Ölçü', ?)`);
  for (let i=0; i<55; i++) insert.run('ref-'+i, new Date(1000*i).toISOString());
  db.exec('PRAGMA query_only=ON');
  const {items} = await reader.list();
  assert.equal(items.length, 50);
  assert.deepEqual(items.map(item => item.id), Array.from({length:50}, (_,i) => 'ref-'+(54-i)));
  assert.deepEqual(items[0], {
    id:'ref-54', name:'Example', email:'test@example.org', category:'Doors',
    details:'Ölçü', phone:'', project_type:'', location:'', created_at:new Date(54000).toISOString(),
    status:'new', notification_sent:0
  });
  assert.equal(typeof reader.fetch, 'undefined');
});

test('reader fails closed on missing storage, malformed data, and D1 errors', async () => {
  const error = {message:'Inquiry list unavailable'};
  await assert.rejects(new InquiryReader({},{}).list(), error);
  for (const all of [
    () => { throw new Error('Sensitive D1 details'); },
    () => ({success:false, results:[]}),
    () => ({success:true, results:[{id:'bad'}]}),
    () => ({success:true, results:null})
  ]) {
    const reader = new InquiryReader({}, {DB:{prepare:()=>({all})}});
    await assert.rejects(reader.list(), error);
  }
});
