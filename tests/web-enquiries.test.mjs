import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import panel from '../worker/production.js';
import { webEnquiriesApi } from '../worker/web-enquiries.js';

const origin = 'https://panel.example.org';
const endpoint = origin + '/api/admin/web-enquiries';
const admin = {id:'u1', display_name:'Manager', status:'active', roles:['administrator']};
const request = (method='GET') => new Request(endpoint, {method, headers:{origin}});
function check(response, status) {
  assert.equal(response.status, status);
  assert.match(response.headers.get('cache-control') || '', /\bno-store\b/);
}

test('web enquiry data stays private even for read-only auditors', async () => {
  let calls = 0;
  const env = {WEB_ENQUIRIES:{async list(){ calls++; return {items:[]}; }}};
  check(await webEnquiriesApi(request(),env,null),401);
  for (const user of [
    ...['auditor','procurement','finance','logistics','project_manager'].map(role=>({...admin,roles:[role]})),
    {...admin,status:'disabled'}, {...admin,roles:[]}, {...admin,roles:'administrator'}
  ]) check(await webEnquiriesApi(request(),env,user),403);
  for (const method of ['POST','PUT','PATCH','DELETE'])
    check(await webEnquiriesApi(request(method),env,admin),405);
  assert.equal(calls,0);
});

test('missing or unavailable enquiry service never discloses upstream errors', async () => {
  const secret = 'SYNTHETIC_PRIVATE_VALUE';
  const down = {async list(){ throw new Error(secret); }};
  for (const env of [{}, {WEB_ENQUIRIES:down}]) {
    const response = await webEnquiriesApi(request(),env,admin);
    check(response,503);
    assert.ok(!(await response.text()).includes(secret));
  }
});

test('RPC payloads are bounded and extra fields stay out of the panel', async () => {
  const read=items=>webEnquiriesApi(request(),{WEB_ENQUIRIES:{list:async()=>({items})}},admin);
  for (const malformed of [null, [{}], [{id:'sample',phone:{}}], Array(51).fill({id:'sample'})])
    check(await read(malformed),503);
  const response=await read([{id:'sample',details:'Selected product',private_note:'private',notification_sent:0}]);
  check(response,200);
  const {items}=await response.json();
  assert.equal(items[0].details,'Selected product');
  assert.ok(!Object.hasOwn(items[0],'private_note'));
  assert.ok(!Object.hasOwn(items[0],'notification_sent'));
});

test('production route uses the current Google user role and keeps old inquiry endpoints blocked', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(()=>db.close());
  for (const file of ['0008_create_access_control.sql','0015_google_management_sessions.sql'])
    db.exec(readFileSync(new URL('../database/'+file,import.meta.url),'utf8'));
  const token = 'a'.repeat(43);
  const hash = createHash('sha256').update(token).digest('base64url');
  db.exec("INSERT INTO management_users(id,identity_subject,display_name,status) VALUES('u1','test','Manager','active'); INSERT INTO management_user_roles VALUES('u1','auditor')");
  db.prepare('INSERT INTO management_google_sessions VALUES(?,?,?)').run(hash,'u1',Math.floor(Date.now()/1000)+3600);
  const item = {
    id:'00000000-0000-4000-8000-000000000001', name:'Sample', email:'sample@example.org',
    phone:'',category:'Doors',project_type:'',location:'',details:'PEKSAN PKS 002',
    created_at:'2026-12-21T09:00:00.000Z',status:'new',notification_sent:0
  };
  let calls = 0;
  const env = {
    AUTH_PROVIDER:'google', GOOGLE_CLIENT_ID:'test', GOOGLE_CLIENT_SECRET:'test',
    GOOGLE_REDIRECT_URI:origin+'/auth/google/callback',
    WEB_ENQUIRIES:{async list(){ calls++; return {items:[item]}; }},
    DB:{prepare(sql){
      const stmt = db.prepare(sql);
      return {bind:(...args)=>({
        first:async()=>stmt.get(...args),
        all:async()=>({results:stmt.all(...args)}),
        run:async()=>({meta:stmt.run(...args)})
      })};
    }}
  };
  const get=(url=endpoint)=>panel.fetch(new Request(url,{headers:{cookie:'__Host-werkar-session='+token}}),env);
  check(await panel.fetch(request(),env),401);
  check(await get(),403);
  assert.equal(calls,0);
  db.exec("UPDATE management_user_roles SET role='administrator'");
  const response = await get();
  check(response,200);
  const {items} = await response.json();
  assert.equal(items.length,1);
  assert.equal(items[0].id,item.id);
  assert.equal(items[0].details,item.details);
  for (const path of ['/api/inquiries','/api/admin/inquiries'])
    assert.equal((await get(origin+path)).status,404);
  db.exec("UPDATE management_users SET status='disabled'");
  check(await get(),401);
  assert.equal(calls,1);
});
