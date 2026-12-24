import test from 'node:test';
import assert from 'node:assert/strict';
import {validatePagePng} from '../worker/quote-pdf-page-image.js';
import {fixture,clean} from './helpers/quote-pdf-http-fixture.mjs';
test('loopback HTTP actual native PDFs: upload → registry → preview → explicit link review; receipt and private boundaries',async()=>{
 const f=await fixture();try{
  for(const i of [0,1]){const r=await f.push(i);assert.equal(r.status,201,JSON.stringify(r));assert.equal(r.value.revision,1);assert.equal(r.value.objectKey,undefined)}
  const p=await f.request('preview',{request:f.selection});assert.equal(p.status,200,JSON.stringify(p));assert.equal(p.value.preview.rfq.quantityCandidate,2);assert.equal(p.value.preview.offer.quantityCandidate,2,JSON.stringify(p.value.preview.offer));
  const d={expectedBindingSha256:p.value.bindingSha256,previewSha256:p.value.preview.previewSha256,links:[{rfqPositions:['71'],offerPositions:['52'],mode:'supply',reviewNote:'synthetic source checked'}]};
  const rev=await f.request('review',{request:f.selection,decision:d});assert.equal(rev.status,200,JSON.stringify(rev));assert.equal(rev.value.review.links[0].requestedQty,2);assert.equal(rev.value.review.links[0].technicalMatch,'unconfirmed');assert.equal(rev.value.priceComparable,false);
  assert.ok(!JSON.stringify(rev.value).includes('quote-pdf/'));assert.equal(f.objects.size,2);assert.equal(f.sql.prepare('SELECT COUNT(*) n FROM pdf_upload_receipts').get().n,2);
  assert.equal((await f.push(0)).status,422);assert.equal(f.objects.size,2);
  const head=f.sql.prepare("SELECT registry_epoch FROM pdf_current_private_source WHERE document_id='R'").get();
  const replacement=await f.push(0,{expectedRevision:1,expectedRegistryEpoch:head.registry_epoch});
  assert.equal(replacement.status,201);assert.equal(replacement.value.revision,2);
  assert.equal((await f.request('preview',{request:f.selection})).status,422);
  const next={...f.selection,rfq:{...f.selection.rfq,revision:2}};
  assert.equal((await f.request('review',{request:next,decision:d})).status,422);
  const invalid=await f.request('review',{request:next,decision:{...d,expectedBindingSha256:'0'.repeat(64)}});assert.equal(invalid.status,422);
  f.sql.exec("INSERT INTO pdf_project_membership_events(project_id,user_id,actor_id,action,reason) VALUES('P','B','A','revoke','fixture')");
  assert.equal((await f.request('review',{request:f.selection,decision:d})).status,403);
 }finally{await f.close()}
});
test('loopback HTTP fails closed for origin/session/project/type, metadata and browser evidence injection',async()=>{
 const f=await fixture();try{
  assert.equal((await f.push(0,{}, {origin:'https://other.invalid'})).status,403);
  assert.equal((await f.push(0,{}, {'sec-fetch-site':'cross-site'})).status,403);
  assert.equal((await f.push(0,{}, {authorization:'bogus','x-user-id':'B'})).status,401);
  assert.equal((await f.push(0,{}, {authorization:'fixture-c'})).status,403);
  assert.equal((await f.push(0,{}, {authorization:'fixture-a'})).status,403);
  assert.equal((await f.push(0,{projectId:'Q'})).status,400);
  assert.equal((await f.push(0,{byteLength:5})).status,400);
  assert.equal((await f.push(0,{objectKey:'unsafe'})).status,400);
  assert.equal((await f.push(0,{sha256:'0'.repeat(64)})).status,422);
  assert.equal((await f.request('upload',{})).status,415);
  assert.equal((await f.request('preview',{request:f.selection,evidence:{}})).status,400);
  assert.equal((await f.request('preview',{request:{...f.selection,rfq:{...f.selection.rfq,evidence:{}}}})).status,422);
  assert.equal(f.objects.size,0);
 }finally{await f.close()}
});
test('private page route returns only bounded no-store PNG, with binding and permission checks',async()=>{
 const f=await fixture();try{
  for(const i of [0,1])assert.equal((await f.push(i)).status,201);
  const request={...f.selection,rfq:{...f.selection.rfq,selection:{pages:[1],commercialPages:[2]}}};
  const p=await f.request('preview',{request});assert.equal(p.status,200);
  const pageRequest={side:'rfq',page:2,expectedBindingSha256:p.value.bindingSha256};
  const img=await f.request('page',{request,pageRequest});assert.equal(img.status,200,JSON.stringify(img.value));assert.equal(img.headers.get('content-type'),'image/png');assert.equal(img.headers.get('x-werkar-page'),'2');assert.equal(img.headers.get('x-werkar-binding'),p.value.bindingSha256);
  assert.ok(validatePagePng(img.value).width>0);
  assert.equal((await f.request('page',{request,pageRequest:{...pageRequest,page:3}})).status,422);
  assert.equal((await f.request('page',{request,pageRequest:{...pageRequest,expectedBindingSha256:'0'.repeat(64)}})).status,422);
  assert.equal((await f.request('page',{request,pageRequest},{authorization:'fixture-c'})).status,403);
  assert.equal((await f.request('page',{request,pageRequest},{origin:'https://other.invalid'})).status,403);
  f.sql.exec("INSERT INTO pdf_project_membership_events(project_id,user_id,actor_id,action,reason) VALUES('P','B','A','revoke','fixture')");
  assert.equal((await f.request('page',{request,pageRequest})).status,403)
 }finally{await f.close()}
});
test('manual current commercial source evidence requires verified session, page, binding and explicit interpretation',async()=>{
 const f=await fixture();try{
  for(const i of [0,1])assert.equal((await f.push(i)).status,201);
  const request={...f.selection,rfq:{...f.selection.rfq,selection:{pages:[1],commercialPages:[2]}},offer:{...f.selection.offer,selection:{pages:[1],commercialPages:[2]}}};
  const p=await f.request('preview',{request});assert.equal(p.status,200);
  const base={side:'offer',page:2,expectedBindingSha256:p.value.bindingSha256};
  const evidence=await f.request('manual-commercial',{request,manualRequest:{...base,offset:0}});assert.equal(evidence.status,200);
  const line=evidence.value.result.lines.find(x=>x.text?.includes('Cartons are included'));assert.ok(line);
  const manualRequest={...base,field:'packaging',lineIds:[line.line],interpretation:'Packaging included (reviewer)',note:'Checked the current source line',confirmed:true};
  const c=await f.request('manual-commercial',{request,manualRequest});assert.equal(c.status,200);assert.equal(c.value.result.sources[0].text,line.text);assert.equal(c.value.result.priceComparable,false);
  assert.equal(c.value.result.automaticStatus,'unknown');
  assert.equal((await f.request('manual-commercial',{request,manualRequest:{...manualRequest,field:'currency'}})).status,422);
  assert.equal((await f.request('manual-commercial',{request,manualRequest:{...manualRequest,sourceText:'forged'}})).status,422);
  assert.equal((await f.request('manual-commercial',{request,manualRequest:{...manualRequest,page:1}})).status,422);
  assert.equal((await f.request('manual-commercial',{request,manualRequest:{...manualRequest,expectedBindingSha256:'f'.repeat(64)}})).status,422);
  assert.equal((await f.request('manual-commercial',{request,manualRequest},{authorization:'fixture-c'})).status,403);
  const preview=await f.request('preview',{request});assert.equal(preview.value.preview.currentCommercial.offer.fields.packaging.status,'unknown');
 }finally{await f.close()}
});
test.after(clean);
