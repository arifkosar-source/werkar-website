import {test} from 'node:test';
import assert from 'node:assert/strict';
import {supplierDirectoryApi} from '../worker/supplier-directory-api.js';
import {permits} from '../worker/access-policy.js';
const url='https://example.test/api/admin/supplier_directory';
const request=body=>new Request(url,{method:'POST',headers:{origin:'https://example.test'},body:JSON.stringify(body)});
const user=roles=>({id:'a',roles,status:'active'});
test('private role bounds',()=>{
 for(const role of ['administrator','procurement'])for(const method of ['GET','POST'])assert.equal(permits(user([role]),'supplier_directory',method),true);
 assert.equal(permits(user(['project_manager']),'supplier_directory','GET'),true);
 assert.equal(permits(user(['project_manager']),'supplier_directory','POST'),false);
 for(const role of ['finance','logistics','auditor'])assert.equal(permits(user([role]),'supplier_directory','GET'),false);
 assert.equal(permits(null,'supplier_directory','GET'),false);
});
const company={kind:'company',name:'Example',status:'prospect'};
const calls=[];
const db={prepare(sql){calls.push(sql);return {sql,bind(...args){this.args=args;return this},first:async()=>({id:'example'}),run:async()=>({meta:{changes:1}})}},batch:async()=>[{results:[]},{results:[]}]};
test('validates email and phone, requires actor',async()=>{
 assert.equal((await supplierDirectoryApi(request(company),{DB:db},null)).status,401);
 for(const body of [{...company,email:'a@example.com?subject=b'},{...company,phone:'javascript:alert(1)'},{...company,status:'approved'}])assert.equal((await supplierDirectoryApi(request(body),{DB:db},user(['administrator']))).status,400);
});
test('separate companies and contacts, bound values and optimistic revision',async()=>{
 assert.equal((await supplierDirectoryApi(request(company),{DB:db},user(['administrator']))).status,201);
 const contact={kind:'contact',company_id:'example',first_name:'Example',last_name:'Contact',status:'active',email:'person@example.com'};
 assert.equal((await supplierDirectoryApi(request(contact),{DB:db},user(['administrator']))).status,201);
 assert.equal((await supplierDirectoryApi(request({...contact,id:'x',version:1}),{DB:db},user(['administrator']))).status,200);
 assert.ok(calls.some(s=>s.includes('WHERE id=? AND version=?')));
 assert.ok(!calls.some(s=>s.includes('UPDATE suppliers ')));
 const r=await supplierDirectoryApi(new Request(url),{DB:db},user(['administrator']));
 assert.equal(r.headers.get('cache-control'),'private, no-store');
});

test('handler independently denies unauthorized roles and cross-origin writes',async()=>{
 assert.equal((await supplierDirectoryApi(request(company),{DB:db},user(['project_manager']))).status,403);
 assert.equal((await supplierDirectoryApi(new Request(url),{DB:db},user(['finance']))).status,403);
 assert.equal((await supplierDirectoryApi(new Request(url,{method:'POST',headers:{origin:'https://untrusted.test'},body:JSON.stringify(company)}),{DB:db},user(['administrator']))).status,403);
});

test('company fax and website accept safe optional values and reject unsafe schemes',async()=>{
 const admin=user(['administrator']);
 assert.equal((await supplierDirectoryApi(request({...company,fax:'+90 312 123 4567',website:'www.example.com'}),{DB:db},admin)).status,201);
 for(const website of ['javascript:alert(1)','data:text/html,test','//example.com','https://user:secret@example.com','https://bad host.example.com'])assert.equal((await supplierDirectoryApi(request({...company,website}),{DB:db},admin)).status,400);
 assert.equal((await supplierDirectoryApi(request({...company,fax:'text'}),{DB:db},admin)).status,400);
});

test('standard title is optional and enum-validated, raw title is independent',async()=>{
 const c={kind:'contact',company_id:'example',first_name:'Test',last_name:'Example',status:'active',title:'  Director of Sales  ',standard_title:'sales_director'};
 assert.equal((await supplierDirectoryApi(request(c),{DB:db},user(['administrator']))).status,201);
 assert.equal((await supplierDirectoryApi(request({...c,standard_title:'invented_rank'}),{DB:db},user(['administrator']))).status,400);
 assert.equal((await supplierDirectoryApi(request({...c,standard_title:''}),{DB:db},user(['administrator']))).status,201);
});
