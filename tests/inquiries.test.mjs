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

test('Invalid fields never become truncated or malformed records',async()=>{
  for(const value of [null,[],{...payload,message:'x'.repeat(5001)},{...payload,category:['Doors']}]){
    assert.equal((await submit({DB:{}},value)).status,400);
  }
});

test('Mail provider acceptance and failure are distinct from database storage',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(readFileSync(new URL('../database/0001_create_inquiries.sql',import.meta.url),'utf8'));
  const env={DB:{prepare(sql){
    return {bind:(...args)=>({run:()=>db.prepare(sql).run(...args)})};
  }},MAIL_FROM:'test@example.org',RESEND_API_KEY:'test-only'};
  let accepted=true;
  const calls=[];
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    calls.push(JSON.parse(options.body));
    return accepted?Response.json({id:'message-id'}):Response.json({error:'rejected'},{status:422});
  });
  for(const success of [true,false]){
    accepted=success;
    const res=await submit(env);
    assert.equal(res.status,201);
    const body=await res.json();
    assert.equal(body.notificationSent,success);
    assert.equal(db.prepare('SELECT notification_sent FROM inquiries WHERE id=?').get(body.id).notification_sent,Number(success));
  }
  assert.equal(calls.length,2);
  for(const mail of calls){
    assert.deepEqual(mail.to,['info@werkar.ca']);
    assert.equal(mail.reply_to,payload.email);
    assert.ok(mail.text.includes(payload.message));
  }
});

test('Large PDF stays accessible from the Worker',async()=>{
  const res=await worker.fetch(new Request('https://example.org/catalogs/turkey/peksan/peksan.pdf'),{});
  assert.equal(res.headers.get('location'),'https://arifkosar-source.github.io/werkar-website/catalogs/turkey/peksan/peksan.pdf');
});

test('Public channel check reports availability without exposing settings', async()=>{
  const request=new Request('https://example.org/api/inquiries/channels');
  const env={RESEND_API_KEY:'test-key',MAIL_FROM:'  '};
  assert.deepEqual(await (await worker.fetch(request,env)).json(),{automaticEmailConfigured:false});
  env.MAIL_FROM='sender@example.org';
  assert.deepEqual(await (await worker.fetch(request,env)).json(),{automaticEmailConfigured:true});
});

test('Missing provider settings are listed only for authenticated administrators',async()=>{
  const url='https://example.org/api/admin/inquiries';
  const env={ADMIN_TOKEN:'x'.repeat(32),DB:{prepare:()=>({all:async()=>({results:[]})})}};
  assert.equal((await worker.fetch(new Request(url),env)).status,401);
  const request=new Request(url,{headers:{Authorization:'Bearer '+env.ADMIN_TOKEN}});
  const data=await (await worker.fetch(request,env)).json();
  assert.deepEqual(data.missingMailSettings,['RESEND_API_KEY','MAIL_FROM']);
});
