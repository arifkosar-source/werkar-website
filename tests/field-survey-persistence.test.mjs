import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {fieldRfqApi} from '../worker/field-rfq-api.js';
import {fieldSurveyApi} from '../worker/field-survey-api.js';
import {permits} from '../worker/access-policy.js';
const roles=r=>({id:'test-user-'+r,status:'active',roles:[r]});
const admin=roles('administrator');
const row={pos:'001',zone:'Synthetic',unit:'in',width:'36 1/8',height:'80',qty:1,basis:'opening',category:'door',type:'casement-left',material:'aluminium',scope:'both',glassSupply:'request',factoryGlazing:'exclude',siteInstallation:'request',freight:'request',notes:'Example only'};
function fixture(){
 const db=new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys=ON');
 const dir=new URL('../database/',import.meta.url);
 for(const name of readdirSync(dir).filter(x=>x.endsWith('.sql')).sort())db.exec(readFileSync(new URL(name,dir),'utf8'));
 if(!existsSync(new URL('../database/0026_field_survey_revisions.sql',import.meta.url)))db.exec(readFileSync(new URL('../docs/product-supply/pending-migrations/0026_field_survey_revisions.sql',import.meta.url),'utf8'));
 if(!existsSync(new URL('../database/0027_field_rfq_snapshots.sql',import.meta.url)))db.exec(readFileSync(new URL('../docs/product-supply/pending-migrations/0027_field_rfq_snapshots.sql',import.meta.url),'utf8'));
 db.exec(`INSERT INTO projects(id,code,name,country_code,city,project_type,base_currency,responsible,status) VALUES
 ('A','TEST-A','Synthetic A','CA','Toronto','commercial','CAD','Example','active'),
 ('B','TEST-B','Synthetic B','CA','Toronto','commercial','CAD','Example','draft');`);
 return {db,env:{DB:{prepare(sql){const s=db.prepare(sql);return {bind:(...args)=>({
 first:async()=>s.get(...args)||null,all:async()=>({results:s.all(...args)}),run:async()=>({meta:s.run(...args)})
 })}}}}}
}
const req=(projectId='A',body,origin='https://example.test',revision)=>new Request('https://example.test/api/admin/field_survey?project_id='+projectId+(revision?'&revision='+revision:''),body===undefined?{}:{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
const body=(projectId='A',expectedRevision=0,rows=[row])=>({projectId,expectedRevision,rows});
const call=(env,r,u=admin)=>fieldSurveyApi(r,env,u);
test('revision save/reopen, preserve raw fractional inches, isolate projects and record immutable history',async()=>{
 const {db,env}=fixture();
 assert.equal((await call(env,req('A',body()))).status,201);
 const current=await (await call(env,req('A'))).json();
 assert.equal(current.revision,1);assert.equal(current.rows[0].width,'36 1/8');assert.equal(current.history[0].actor_id,admin.id);
 assert.deepEqual((await (await call(env,req('B'))).json()).rows,[]);
 assert.equal((await call(env,req('A',body('A',1,[{...row,notes:'new revision'}])))).status,201);
 assert.equal((await (await call(env,req('A',undefined,undefined,1))).json()).rows[0].notes,row.notes);
 assert.equal((await call(env,req('B',undefined,undefined,1))).status,404);
 assert.throws(()=>db.exec("UPDATE field_survey_revisions SET rows_json='[]' WHERE project_id='A'"),/immutable/);
 assert.throws(()=>db.exec("DELETE FROM field_survey_revisions WHERE project_id='A'"),/immutable/);
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
});
test('concurrent compare-and-append, stale writes and invalid payload do not overwrite',async()=>{
 const {db,env}=fixture();
 const results=await Promise.all([call(env,req('A',body())),call(env,req('A',body()))]);
 assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
 for(const b of [body('B',1),body('A',1,[row,row]),body('A',1,[{...row,width:'36 1/0'}]),body('A',1,[{...row,notes:'x'.repeat(501)}]),body('A',1,[{...row,secret:'unsupported'}]),{...body('A',1),expectedRevision:'1'}]){
  assert.equal((await call(env,req('A',b))).status,400);
 }
 assert.equal((await call(env,req('A',body('A',0)))).status,409);
 assert.equal(db.prepare('SELECT COUNT(*) n FROM field_survey_revisions').get().n,1);
 assert.equal((await call(env,req('A',body('A',1,[])))).status,201);
 assert.deepEqual((await (await call(env,req('A'))).json()).rows,[]);
});
test('only active administrator, project manager and procurement; cross-origin and lifecycle guarded',async()=>{
 const {db,env}=fixture();
 assert.equal((await call(env,req('A'),null)).status,401);
 for(const r of ['finance','logistics','auditor','unknown']){
  for(const m of ['GET','POST'])assert.equal(permits(roles(r),'field_survey',m),false);
  assert.equal((await call(env,req('A'),roles(r))).status,403);
 }
 for(const r of ['administrator','project_manager','procurement'])assert.equal(permits(roles(r),'field_survey','POST'),true);
 assert.equal((await call(env,req('A',body(),'https://foreign.test'))).status,403);
 assert.equal((await call(env,req('missing'))).status,404);
 assert.equal((await call(env,req('A',body()),roles('procurement'))).status,201);
 db.exec("INSERT INTO project_lifecycle_state(project_id,status,previous_status) VALUES('A','archived','active')");
 assert.equal((await call(env,req('A',body('A',1)))).status,409);
 assert.equal((await call(env,req('A'),roles('project_manager'))).status,200);
 assert.equal(db.prepare('SELECT COUNT(*) n FROM field_survey_revisions').get().n,1);
});
test('oversize body is rejected and cache is private',async()=>{
 const {env}=fixture();
 const huge=new Request('https://example.test/api/admin/field_survey?project_id=A',{method:'POST',headers:{origin:'https://example.test'},body:'x'.repeat(300001)});
 assert.equal((await call(env,huge)).status,413);
 assert.equal((await call(env,req('A'))).headers.get('cache-control'),'private, no-store');
});

test('staging migration follows 0025 and survey JS is excluded from the public Pages artifact',()=>{
 const paths=readdirSync(new URL('../database/',import.meta.url)).sort();
 assert.ok(paths.indexOf('0025_supplier_contact_directory.sql')>=0);
 assert.equal(paths.indexOf('0026_field_survey_revisions.sql'),paths.indexOf('0025_supplier_contact_directory.sql')+1);
 assert.equal(readFileSync(new URL('../database/0026_field_survey_revisions.sql',import.meta.url),'utf8'),readFileSync(new URL('../docs/product-supply/pending-migrations/0026_field_survey_revisions.sql',import.meta.url),'utf8'));
 const workflow=readFileSync(new URL('../.github/workflows/static.yml',import.meta.url),'utf8');
 for(const file of ['field-survey.js','management-field-survey.js','management-field-survey.css'])assert.ok(workflow.includes('test ! -e _site/js/'+file));
 assert.ok(readFileSync(new URL('../.assetsignore',import.meta.url),'utf8').includes('/docs/product-supply/pending-migrations/'));
});

test('immutable private RFQ snapshot preserves revision, output settings, project identity and exact values',async()=>{
 const {db,env}=fixture();
 const rq=(projectId='A',body,source='https://example.test',id)=>new Request('https://example.test/api/admin/field_rfq?project_id='+projectId+(id?'&snapshot_id='+id:''),body===undefined?{}:{method:'POST',headers:{origin:source},body:JSON.stringify(body)});
 const b={projectId:'A',surveyRevision:1,language:'fr',unit:'in'};
 assert.equal((await fieldRfqApi(rq('A',b),env,admin)).status,404);
 assert.equal((await call(env,req('A',body()))).status,201);
 assert.equal((await fieldRfqApi(rq('A',{...b,rows:[row]}),env,admin)).status,400);
 assert.equal((await fieldRfqApi(rq('A',b,'https://foreign.test'),env,admin)).status,403);
 assert.equal((await fieldRfqApi(rq('A',b),env,roles('finance'))).status,403);
 const created=await fieldRfqApi(rq('A',b),env,admin);assert.equal(created.status,201);
 const data=await created.json(),p=data.snapshot;
 assert.equal(p.rows[0].width,'36 1/8');assert.equal(p.rows[0].notes,row.notes);assert.equal(p.rows[0].factoryGlazing,'exclude');assert.equal(p.language,'fr');assert.equal(p.unit,'in');assert.equal(p.actorId,admin.id);assert.equal(p.projectName,'Synthetic A');assert.match(data.sha256,/^[a-f0-9]{64}$/);
 assert.equal((await call(env,req('A',body('A',1,[{...row,notes:'new revision'}])))).status,201);
 db.exec("UPDATE projects SET name='changed' WHERE id='A'");
 assert.deepEqual(await (await fieldRfqApi(rq('A',undefined,undefined,p.id),env,admin)).json(),data);
 assert.equal((await fieldRfqApi(rq('B',undefined,undefined,p.id),env,admin)).status,404);
 assert.deepEqual((await (await fieldRfqApi(rq('B'),env,admin)).json()).items,[]);
 assert.equal((await (await fieldRfqApi(rq('A'),env,admin)).json()).items.length,1);
 assert.throws(()=>db.exec("UPDATE field_rfq_snapshots SET sha256='bad'"),/immutable/);
 assert.throws(()=>db.exec("DELETE FROM field_rfq_snapshots"),/immutable/);
 db.exec("INSERT INTO project_lifecycle_state(project_id,status,previous_status) VALUES('A','archived','active')");
 assert.equal((await fieldRfqApi(rq('A',b),env,admin)).status,409);
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
});
