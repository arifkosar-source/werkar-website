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

function storage(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(readFileSync(new URL('../database/0001_create_inquiries.sql', import.meta.url), 'utf8'));
  const DB = {
    prepare(sql) {
      const statement = db.prepare(sql);
      return { bind: (...values) => ({
        first: () => statement.get(Object.fromEntries(values.map((v,i)=>[String(i+1),v]))),
        run: () => ({meta: statement.run(...values)})
      }) };
    }
  };
  return {db,DB};
}

test('Store the enquiry even when mail is not configured', async t => {
  const {db, DB} = storage(t);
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
  const {db,DB}=storage(t);
  const env={DB,MAIL_FROM:'test@example.org',RESEND_API_KEY:'test-only'};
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

test('Vancouver minute references increment numerically, reset, and preserve earlier UUIDs', async t=>{
  const {db,DB}=storage(t);
  const old='00112233-4455-6677-8899-aabbccddeeff';
  db.prepare("INSERT INTO inquiries(id,name,email,category,details) VALUES(?,?,?,?,?)")
    .run(old,payload.name,payload.email,payload.category,payload.message);
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-07-10T06:59:58Z')});
  const env={DB,ADMIN_TOKEN:'z'.repeat(32)};
  const responses=await Promise.all(Array.from({length:12},()=>submit(env)));
  const ids=await Promise.all(responses.map(async r=>(await r.json()).id));
  assert.deepEqual(ids,Array.from({length:12},(_,i)=>'20260709-2359-'+(i+1)));
  t.mock.timers.tick(2000);
  assert.equal((await (await submit(env)).json()).id,'20260710-0000-1');
  for(const id of [old,ids[0]]){
    const req=new Request('https://example.org/api/admin/inquiries/'+id+'/status',{
      method:'PATCH',headers:{Authorization:'Bearer '+env.ADMIN_TOKEN},body:JSON.stringify({status:'reviewed'})
    });
    assert.equal((await worker.fetch(req,env)).status,200);
    assert.equal(db.prepare('SELECT status FROM inquiries WHERE id=?').get(id).status,'reviewed');
  }
});

test('private tools are excluded from static uploads and never forwarded by the public Worker', async () => {
  const ignored = readFileSync('.assetsignore','utf8').split(/\r?\n/);
  for (const name of ['inquiries.html','js/inquiries-admin.js','worker/','database/','docs/']) assert.ok(ignored.includes(name));
  const env = { ASSETS: { fetch: () => new Response('public') } };
  for (const path of ['inquiries','inquiries/','inquiries.html','js/inquiries-admin.js','database/example.sql','worker/index.js','docs/PROJECT_STATUS.md','wrangler.jsonc']) {
    const response = await worker.fetch(new Request('https://example.org/'+path),env);
    assert.equal(response.status,404,path);
  }
  assert.equal(await (await worker.fetch(new Request('https://example.org/catalogues'),env)).text(),'public');
});

test('timeout, malformed receipt or missing settings keep a single saved reference without claiming delivery',async t=>{
  const {db,DB}=storage(t);
  const env={DB,MAIL_FROM:'sender@example.org',RESEND_API_KEY:'test-only'};
  const failures=[
    ()=>{throw new DOMException('test','TimeoutError')},
    ()=>new Response('invalid'),
    ()=>Response.json({}),
  ];
  const keys=[];
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    keys.push(options.headers['Idempotency-Key']);
    return failures.shift()();
  });
  for(const settings of [env,env,env,{...env,MAIL_FROM:' '},{...env,RESEND_API_KEY:''}]){
    const response=await submit(settings);
    assert.equal(response.status,201);
    const saved=await response.json();
    assert.equal(saved.notificationSent,false);
    assert.equal(db.prepare('SELECT notification_sent FROM inquiries WHERE id=?').get(saved.id).notification_sent,0);
    if(settings===env)assert.equal(keys.at(-1),'inquiry-'+saved.id);
  }
  assert.equal(keys.length,3);
  assert.equal(new Set(keys).size,3);
  assert.equal(db.prepare('SELECT count(*) AS n FROM inquiries').get().n,5);
});
