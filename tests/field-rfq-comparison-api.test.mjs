import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {fieldRfqComparisonApi} from '../worker/field-rfq-comparison-api.js';
import {fieldSurveyApi} from '../worker/field-survey-api.js';
import {fieldRfqApi} from '../worker/field-rfq-api.js';
import {permits} from '../worker/access-policy.js';
const active=role=>({id:'fixture-'+role,status:'active',roles:[role]});
const user=active('administrator');
const origin='https://example.test';
const scope={mode:'installed',glassSupply:'include',factoryGlazing:'include',siteInstallation:'include',freight:'exclude',tax:'exclude'};
const row={pos:'D1',zone:'Synthetic',unit:'in',width:'36 1/8',height:'80',qty:2,basis:'opening',category:'door',type:'casement-left',material:'aluminium',scope:'both',glassSupply:'include',factoryGlazing:'include',siteInstallation:'request',freight:'exclude'};
const fixture=async()=>{
 const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');
 const dir=new URL('../database/',import.meta.url);for(const name of readdirSync(dir).filter(x=>x.endsWith('.sql')).sort())db.exec(readFileSync(new URL(name,dir),'utf8'));
 db.exec("INSERT INTO projects(id,code,name,country_code,city,project_type,base_currency,responsible,status) VALUES ('A','A','Synthetic A','CA','Toronto','commercial','CAD','Sample','active'),('B','B','Synthetic B','CA','Toronto','commercial','CAD','Sample','active');"+
 "INSERT INTO suppliers(id,name,country_code,city,status) VALUES ('S','Synthetic Firm','CA','Toronto','approved');"+
 "INSERT INTO products(id,sku,name,category) VALUES ('P','P','Synthetic product','door');"+
 "INSERT INTO quotations(id,project_id,supplier_id,reference,quote_date,valid_until,currency,incoterm,named_place,status) VALUES ('Q','A','S','SAMPLE','2026-12-20','2026-12-31','CAD','DAP','Toronto','received'),('OTHER','B','S','OTHER','2026-12-20','2026-12-31','CAD','DAP','Toronto','received');"+
 "INSERT INTO quotation_lines(id,quotation_id,product_id,quantity_decimal,unit,unit_price_decimal,notes) VALUES ('L','Q','P','2.000000','pcs','100.123456','private synthetic note'),('FOREIGN','OTHER','P','2','pcs','1',NULL);");
 let writes=0;const env={DB:{prepare(sql){const s=db.prepare(sql);return{bind:(...args)=>({first:async()=>s.get(...args)||null,all:async()=>({results:s.all(...args)}),run:async()=>{writes++;return{meta:s.run(...args)}}})}}}};
 const post=(url,body,source=origin)=>new Request(url,{method:'POST',headers:{origin:source,'content-type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await fieldSurveyApi(post(origin+'/api/admin/field_survey?project_id=A',{projectId:'A',expectedRevision:0,rows:[row]}),env,user)).status,201);
 const saved=await fieldRfqApi(post(origin+'/api/admin/field_rfq?project_id=A',{projectId:'A',surveyRevision:1,language:'tr',unit:'mm'}),env,user);assert.equal(saved.status,201);
 const rfq=await saved.json(); const url=origin+'/api/admin/field_rfq_comparison?project_id=A&snapshot_id='+rfq.snapshot.id;
 const get=(quote='Q',who=user)=>fieldRfqComparisonApi(new Request(url+'&quotation_id='+quote),env,who);
 const initial=await get();assert.equal(initial.status,200);const q=(await initial.json()).quotation;
 const body={snapshotSha256:rfq.sha256,basis:[{pos:'D1',...scope}],rates:[],baseCurrency:'CAD',comparisonDate:'2026-12-23',incoterm:'DAP',namedPlace:'Toronto',responses:[{quotationId:'Q',quoteHash:q.quoteHash,lines:[{pos:'D1',lineId:'L',...scope,technicalMatch:'confirmed-by-supplier',evidenceRef:'Synthetic quotation page 1'}]}]};
 const run=(b=body,who=user,src=origin,target=url)=>fieldRfqComparisonApi(post(target,b,src),env,who);
 return {db,env,rfq,url,body,get,run,q,writes:()=>writes};
};
test('stored six-decimal price only, project-bound quote and RFQ, no writes or notes leakage',async()=>{
 const f=await fixture();assert.equal(f.q.lines[0].unit_price_decimal,'100.123456');assert.equal(f.q.lines[0].notes,undefined);const n=f.writes();
 const r=await f.run();assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'private, no-store');const preview=await r.json();assert.equal(preview.suppliers[0].normalizedTotal,'200.25');assert.equal(preview.suppliers[0].quoteHash,f.q.quoteHash);assert.equal(preview.suppliers[0].lineEvidence[0].evidenceRef,'Synthetic quotation page 1');assert.equal(f.writes(),n);
 assert.equal((await f.get('OTHER')).status,404);
 const tampered=structuredClone(f.body);tampered.responses[0].lines[0].unitPrice='1';assert.equal((await f.run(tampered)).status,400);
});
test('role, origin, invalid and cross-project access guards',async()=>{
 const f=await fixture();
 for(const role of ['administrator','project_manager','procurement']){assert.ok(permits(active(role),'field_rfq_comparison','POST'));assert.equal((await f.run(f.body,active(role))).status,200)}
 for(const role of ['finance','auditor','logistics','unknown']){assert.equal((await f.get('Q',active(role))).status,403);assert.equal((await f.run(f.body,active(role))).status,403)}
 assert.equal((await f.run(f.body,null)).status,401);assert.equal((await f.run(f.body,{...user,status:'disabled'})).status,403);assert.equal((await f.run(f.body,user,'https://foreign.test')).status,403);
 assert.equal((await f.run(f.body,user,origin,f.url.replace('project_id=A','project_id=B'))).status,404);
 assert.equal((await f.run({...f.body,snapshotSha256:'b'.repeat(64)})).status,409);
});
test('quote and quote-line hash protects reviewed source and detects new costs',async()=>{
 const f=await fixture();f.db.exec("UPDATE quotation_lines SET unit_price_decimal='999' WHERE id='L'");assert.equal((await f.run()).status,409);const fresh=(await (await f.get()).json()).quotation;assert.notEqual(fresh.quoteHash,f.q.quoteHash);
 const b=structuredClone(f.body);b.responses[0].quoteHash=fresh.quoteHash;assert.equal((await (await f.run(b)).json()).suppliers[0].normalizedTotal,'1998.00');
 f.db.exec("INSERT INTO quotation_costs(id,quotation_id,cost_type,amount_decimal,currency,included_in_price) VALUES('C','Q','freight','5','CAD',0)");assert.equal((await f.run(b)).status,409);
 b.responses[0].quoteHash=(await (await f.get()).json()).quotation.quoteHash;const r=await (await f.run(b)).json();assert.equal(r.suppliers[0].normalizedTotal,null);assert.deepEqual(r.suppliers[0].blockers,['supplemental-cost-review-required']);assert.equal(r.suppliers[0].comparable,0);
});
test('delivery basis, missing lines, unsupported units and duplicated mapping do not become full totals',async()=>{
 const f=await fixture();
 const r=await (await f.run({...f.body,namedPlace:'Vancouver'})).json();assert.equal(r.suppliers[0].normalizedTotal,null);assert.deepEqual(r.suppliers[0].blockers,['delivery-basis-mismatch']);
 let b=structuredClone(f.body);b.responses[0].lines.push({...b.responses[0].lines[0],mode:'supply'});assert.equal((await f.run(b)).status,400);
 b=structuredClone(f.body);b.responses[0].lines[0].lineId='FOREIGN';assert.equal((await f.run(b)).status,404);
 b=structuredClone(f.body);delete b.responses[0].lines[0].evidenceRef;assert.equal((await f.run(b)).status,400);
 f.db.exec("INSERT INTO quotation_lines(id,quotation_id,product_id,quantity_decimal,unit,unit_price_decimal) VALUES('EXTRA','Q','P','1','pcs','10')");b=structuredClone(f.body);b.responses[0].quoteHash=(await (await f.get()).json()).quotation.quoteHash;const missing=await (await f.run(b)).json();assert.deepEqual(missing.suppliers[0].blockers,['unmapped-quotation-lines']);assert.equal(missing.suppliers[0].normalizedTotal,null);
 f.db.exec("UPDATE quotation_lines SET unit='m2' WHERE id='L'");b.responses[0].quoteHash=(await (await f.get()).json()).quotation.quoteHash;assert.equal((await f.run(b)).status,422);
});
test('draft not eligible, duplicate quote and very large body rejected',async()=>{
 const f=await fixture();const b=structuredClone(f.body);b.responses.push(b.responses[0]);assert.equal((await f.run(b)).status,400);
 f.db.exec("UPDATE quotations SET status='draft' WHERE id='Q'");b.responses.pop();b.responses[0].quoteHash=(await (await f.get()).json()).quotation.quoteHash;assert.equal((await f.run(b)).status,409);
 assert.equal((await f.run({extra:'x'.repeat(128100)})).status,413);
});

test('a mapped alternate supply price cannot silently disappear from an installed quote total',async()=>{
 const f=await fixture();f.db.exec("INSERT INTO quotation_lines(id,quotation_id,product_id,quantity_decimal,unit,unit_price_decimal) VALUES('ALT','Q','P','2','pcs','80')");const b=structuredClone(f.body);b.responses[0].quoteHash=(await (await f.get()).json()).quotation.quoteHash;b.responses[0].lines.push({...b.responses[0].lines[0],lineId:'ALT',mode:'supply',siteInstallation:'exclude'});const r=await (await f.run(b)).json();assert.equal(r.suppliers[0].normalizedTotal,null);assert.equal(r.suppliers[0].unmappedCount,0);assert.deepEqual(r.suppliers[0].blockers,['alternative-mode-review-required']);
});
