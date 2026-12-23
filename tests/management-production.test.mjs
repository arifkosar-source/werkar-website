import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {packagePanel} from '../worker/panel-assets.mjs';
import app from '../worker/production.js';
const config=JSON.parse(readFileSync('wrangler.management.jsonc'));
const host=new URL(config.vars.GOOGLE_REDIRECT_URI).origin;
const env={...config.vars,GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',ASSETS:{fetch:()=>new Response('asset')}};
const get=(path,e=env)=>app.fetch(new Request(host+path),e);
test('management production fails closed and does not handle public enquiries',async()=>{
 assert.equal((await get('/management',{})).status,503);
 for(const path of ['/management','/management.html','/management/']){
   const response=await get(path);
   assert.equal(response.status,303);
   assert.match(response.headers.get('location'),/\/auth\/google\/start$/);
 }
 assert.equal((await get('/api/admin/session')).status,401);
 for(const path of ['/api/inquiries','/api/admin/inquiries','/worker/index.js','/management%2ehtml'])assert.equal((await get(path)).status,404);
 assert.equal((await get('/js/project-results.js')).status,200);
 assert.equal((await get('/js/qr-runtime/jsQR.js')).status,200);
 assert.equal((await get('/js/qr-runtime/other.js')).status,404);
});
test('management production bindings are isolated and package has only panel files',()=>{
 for(const f of ['wrangler.staging.jsonc','wrangler.website.jsonc']){
   const other=JSON.parse(readFileSync(f));
   assert.notEqual(other.name,config.name);
   assert.notEqual(other.d1_databases[0].database_id,config.d1_databases[0].database_id);
 }
 assert.equal(config.assets.run_worker_first,true);
 assert.deepEqual(config.previews,{});
 assert.equal(config.name,"werkar-management-production");
 assert.equal(config.main,"worker/production.js");
 const out=mkdtempSync(join(tmpdir(),'wk-check-'));
 try{
   packagePanel(process.cwd(),out);
   for(const [,file] of readFileSync(join(out,'management.html'),'utf8').matchAll(/(?:src|href)="((?:js\/|images\/|project-catalog\.css)[^"?]*)/g))assert.ok(existsSync(join(out,file)),file);
   for(const f of ['js/qr-runtime/jsQR.js','js/qr-runtime/LICENSE','js/qr-runtime/NOTICE','js/qr-runtime/SHA256SUMS','js/business-card-qr.js'])assert.ok(existsSync(join(out,f)),f);
   for(const f of ['worker','database','index.html','inquiries.html','.git','wrangler.jsonc'])assert.ok(!existsSync(join(out,f)));
 }finally{rmSync(out,{recursive:true,force:true})}
});

test('default Wrangler asset directory exists and contains no management or customer files',async()=>{
 const {readdirSync}=await import('node:fs');
 const preview=JSON.parse(readFileSync('wrangler.jsonc'));
 assert.equal(preview.name,config.name);
 assert.equal(preview.main,config.main);
 assert.deepEqual(preview.assets,config.assets);
 for(const key of ['account_id','d1_databases','triggers','vars','routes'])assert.ok(!(key in preview));
 assert.equal(config.assets.directory,'./.panel-assets');
 assert.deepEqual(readdirSync(config.assets.directory),['robots.txt']);
 assert.equal((await get('/management.html',{})).status,503);
});
