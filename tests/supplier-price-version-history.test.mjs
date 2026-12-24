import test from "node:test";
import assert from "node:assert/strict";
import {PRICE_COLUMNS} from "../worker/supplier-price-list.js";
import {variantScopeDigest} from "../worker/supplier-variant-review-core.js";
import {previewParsedPriceVersions,preparePriceVersionApproval,effectivePriceVersion,previewPriceVersionWorkbook} from "../worker/supplier-price-version-history.js";
import {buildNativePriceTemplate} from "../worker/supplier-price-template-xlsx.js";
const asOf="2026-12-24",supplierId="s1",baseIdentity={supplier_id:supplierId,product_id:"p1",supplier_reference:"00045",variant_label:"900x2100"};
const digest=async v=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(v)))),b=>b.toString(16).padStart(2,"0")).join("");
async function binding(id="b1",label=baseIdentity.variant_label,width="900",revision=2,epoch=1){
 const identity={...baseIdentity,variant_label:label};
 const scope={schema:"werkar-supplier-variant-v1",kind:"configured",category:"door",width_mm:width,height_mm:"2100",opening:"O1",finish:"F1",glazing:"G1",hardware:"H1"};
 const context={link:{supplier_id:supplierId,product_id:"p1",available:true,revision:epoch,lifecycle_count:0,reference:"MODEL",supplier_status:"approved"},catalogue:{product_id:"p1",sku:"WK-SYN-1",brand:"DEMO",code:"MODEL",series:"SERIES",category:"door",revision:1,source_sha256:"c".repeat(64)}};
 const d=await variantScopeDigest(identity,scope,context),evidence={ref:"E1",revision:1,sha256:"e".repeat(64)},snapshot={...d,evidence};
 return {binding_id:id,supplier_id:supplierId,product_id:"p1",catalogue_sku:"WK-SYN-1",supplier_reference:"00045",variant_label:label,revision,relationship_epoch:epoch,scope_sha256:d.scope_sha256,evidence_sha256:evidence.sha256,snapshot_sha256:await digest(snapshot),snapshot,state:"verified",current:true};
}
const a=await binding(),b=await binding("b2","1000x2100","1000");
const row={...Object.fromEntries(PRICE_COLUMNS.map(k=>[k,""])),werkar_sku:"WK-SYN-1",manufacturer:"DEMO",manufacturer_code:"MODEL",series_finish:"SERIES",supplier_reference:"00045",variant_size:"900x2100",unit:"pcs",currency:"CAD",net_unit_price:"123.456789",minimum_quantity:"1",lead_time_days:"0",valid_from:"2026-12-01",valid_until:"2027-01-01",incoterm:"EXW",named_place:"Synthetic place",glass_included:"not_applicable",installation_included:"no",freight_included:"no",tax_included:"no",price_list_reference:"SYNTHETIC",remarks:"Synthetic"};
const parsed=(rows,hash="a".repeat(64))=>({schema:"werkar-price-workbook-v1",sha256:hash,rows:rows.map((data,i)=>({sheet_row:i+8,data,issues:[]}))});
const preview=(rows,ctx={})=>previewParsedPriceVersions({supplierId,verifiedBindings:[a,b],parsed:parsed(rows),asOf,...ctx});
const admin={id:"a1",active:true,epoch:1,roles:["administrator"]};
const approve=(freshPreview,selectedRows=[8],patch={})=>preparePriceVersionApproval({previousPreviewSha256:freshPreview.preview_sha256,freshPreview,selectedRows,actor:admin,confirmed:true,reason:"Synthetic explicit selection",...patch});
test("exact tuple permits same SKU different verified sizes, preserves source and decimal",async()=>{
 const result=await preview([row,{...row,variant_size:"1000x2100",net_unit_price:"125.01"},{...row,net_unit_price:""}]);
 assert.deepEqual(result.rows.map(x=>x.status),["candidate","candidate","no_price"]);
 const [x,y]=result.rows.map(r=>r.candidate);
 assert.equal(x.commercial.net_unit_price,"123.456789");assert.equal(x.source.original.supplier_reference,"00045");
 assert.equal(x.source.row,8);assert.equal(x.binding_id,"b1");assert.equal(y.binding_id,"b2");assert.equal(x.effective_from,asOf);assert.equal(x.variant.snapshot_sha256,a.snapshot_sha256);
 const plan=await approve(result,[9,8]);assert.deepEqual(plan.selected_rows,[8,9]);assert.equal(plan.eligible_for_order,false);assert.equal(plan.writes_performed,false);
});
test("ambiguous, normalized collisions, wrong catalogue and commercial inputs hold; blank never zero",async()=>{
 for(const rows of [[row,row],[row,{...row,variant_size:"900X2100"}]])assert.ok((await preview(rows)).rows.every(r=>r.status==="review"&&r.reasons.includes("DUPLICATE_VARIANT_TUPLE")));
 for(const patch of [{supplier_reference:"０００４５"},{variant_size:"900X2100"},{werkar_sku:"wk-syn-1"},{manufacturer_code:"OTHER"},{series_finish:"OTHER"},{net_unit_price:"0"},{net_unit_price:"1e3"},{currency:"ZZZ"},{valid_until:"2026-12-23"},{valid_from:"2026-02-30"},{tax_included:""},{price_list_reference:""}]){
  const out=(await preview([{...row,...patch}])).rows[0];assert.equal(out.status,"review",JSON.stringify(patch));assert.equal(out.candidate,null)
 }
 const broken=parsed([row]);broken.rows[0].issues=[{field:"supplier_reference",reason:"TEXT_IDENTITY_REQUIRED"}];
 assert.equal((await preview([], {parsed:broken})).rows[0].status,"review");
 await assert.rejects(preview([row],{verifiedBindings:[{...a,snapshot_sha256:"a".repeat(64)}]}));
});
test("source row idempotency, conditional head, scheduled version precedence and explicit selected approval",async()=>{
 const first=await preview([row]),v1=first.rows[0].candidate;
 const head={supplier_id:supplierId,binding_id:v1.binding_id,version_id:v1.version_id,revision:v1.revision,payload_sha256:v1.payload_sha256,effective_from:v1.effective_from};
 const replay=await preview([row],{existingSourceRows:[{supplier_id:supplierId,source_sha256:first.source_sha256,sheet_row:8,version_id:v1.version_id}]});
 assert.equal(replay.rows[0].status,"already_recorded");await assert.rejects(approve(replay));
 const next=await preview([{...row,net_unit_price:"130.25",valid_from:"2027-01-02",valid_until:"2027-02-01"}],{heads:[head],parsed:parsed([{...row,net_unit_price:"130.25",valid_from:"2027-01-02",valid_until:"2027-02-01"}],"b".repeat(64))});
 const v2=next.rows[0].candidate;assert.equal(v2.previous_version_id,v1.version_id);assert.equal(v2.revision,2);assert.equal(v2.effective_from,"2027-01-02");
 assert.equal((await preview([row],{heads:[{...head,effective_from:"2027-01-02"}]})).rows[0].reasons.includes("SCHEDULED_VERSION_CONFLICT"),true);
 await assert.rejects(approve(next,[8],{previousPreviewSha256:first.preview_sha256}));
 await assert.rejects(approve(next,[8],{actor:{...admin,roles:["procurement"]}}));
 await assert.rejects(approve(next,[8],{confirmed:false}));
 await assert.rejects(approve(next,[8,8]));
 const historical=[{...v1,approved:true},{...v2,approved:true}];
 assert.equal((await effectivePriceVersion({supplierId,binding:a,versions:historical,asOf:"2026-12-30"})).version.version_id,v1.version_id);
 assert.equal((await effectivePriceVersion({supplierId,binding:a,versions:historical,asOf:"2027-01-03"})).version.version_id,v2.version_id);
 assert.equal((await effectivePriceVersion({supplierId,binding:a,versions:historical,asOf:"2027-02-02"})).status,"expired");
 assert.equal((await effectivePriceVersion({supplierId,binding:{...a,revision:3},versions:historical,asOf:"2027-01-03"})).status,"review");
});
test("no fallback when newer price expires or changes exact variant; previous history not overwritten",async()=>{
 const v1=(await preview([{...row,valid_until:"2027-12-31"}])).rows[0].candidate;
 const head={supplier_id:supplierId,binding_id:v1.binding_id,version_id:v1.version_id,revision:1,payload_sha256:v1.payload_sha256,effective_from:v1.effective_from};
 const nextRow={...row,net_unit_price:"140",valid_from:"2027-01-01",valid_until:"2027-01-10"};
 const v2=(await preview([],{parsed:parsed([nextRow],"b".repeat(64)),heads:[head]})).rows[0].candidate;
 const history=[{...v1,approved:true},{...v2,approved:true}];
 assert.equal((await effectivePriceVersion({supplierId,binding:a,versions:history,asOf:"2027-01-11"})).status,"expired");
 await assert.rejects(effectivePriceVersion({supplierId,binding:a,versions:[{...v2,approved:true}],asOf:"2027-01-05"}),/INVALID_PRICE_HISTORY/);
 await assert.rejects(effectivePriceVersion({supplierId,binding:a,versions:[history[0],{...history[1],commercial:{...v2.commercial,net_unit_price:"1"}}],asOf:"2027-01-05"}),/PRICE_VERSION_HASH_MISMATCH/);
});
test("actual native blank workbook bytes produce no price, source SHA calculated by native reader",async()=>{
 const bytes=buildNativePriceTemplate([{sku:"WK-SYN-1",brand:"DEMO",code:"MODEL",series:"SERIES",source:"https://example.invalid/synthetic"}],"DEMO");
 const result=await previewPriceVersionWorkbook({bytes,supplierId,verifiedBindings:[a,b],asOf});
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
 assert.equal(result.source_sha256,hash);assert.equal(result.rows.length,1);assert.equal(result.rows[0].status,"no_price");assert.equal(result.rows[0].candidate,null);
});

// Test-only ZIP STORE re-packer for the native template: replace the blank input
// cells with synthetic value-only strings, never use a real supplier workbook.
function filledSyntheticWorkbook(template,row){
 const bytes=Buffer.from(template),entries=[];let offset=0;
 while(bytes.readUInt32LE(offset)===0x04034b50){
  const size=bytes.readUInt32LE(offset+18),nl=bytes.readUInt16LE(offset+26),el=bytes.readUInt16LE(offset+28),start=offset+30+nl+el;
  const name=bytes.subarray(offset+30,offset+30+nl).toString(),data=bytes.subarray(start,start+size);
  entries.push([name,data]);offset=start+size;
 }
 const sheet=entries.find(([name])=>name==="xl/worksheets/sheet1.xml");
 let xml=sheet[1].toString();
 const escape=v=>v.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
 for(const [i,key] of PRICE_COLUMNS.entries()){
  const ref=String.fromCharCode(66+i)+"8",cell=new RegExp('<c r="'+ref+'"[^>]*(?:/>|>[\\s\\S]*?</c>)');
  assert.ok(cell.test(xml),ref);xml=xml.replace(cell,'<c r="'+ref+'" t="inlineStr"><is><t>'+escape(row[key])+'</t></is></c>');
 }
 sheet[1]=Buffer.from(xml);const locals=[],central=[];offset=0;
 function crc32(b){let crc=0xffffffff;for(const n of b){crc^=n;for(let i=0;i<8;i++)crc=(crc&1)?(0xedb88320^(crc>>>1)):crc>>>1}return (crc^0xffffffff)>>>0}
 for(const [name,b] of entries){
  const n=Buffer.from(name),crc=crc32(b),h=Buffer.alloc(30),ch=Buffer.alloc(46);
  h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt32LE(crc,14);h.writeUInt32LE(b.length,18);h.writeUInt32LE(b.length,22);h.writeUInt16LE(n.length,26);
  ch.writeUInt32LE(0x02014b50,0);ch.writeUInt16LE(20,4);ch.writeUInt16LE(20,6);ch.writeUInt32LE(crc,16);ch.writeUInt32LE(b.length,20);ch.writeUInt32LE(b.length,24);ch.writeUInt16LE(n.length,28);ch.writeUInt32LE(offset,42);
  locals.push(h,n,b);central.push(ch,n);offset+=h.length+n.length+b.length;
 }
 const cd=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(cd.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...locals,cd,end]);
}
test("native XLSX filled with synthetic typed source → exact candidate and explicit approval",async()=>{
 const template=buildNativePriceTemplate([{sku:"WK-SYN-1",brand:"DEMO",code:"MODEL",series:"SERIES",source:"https://example.invalid/synthetic"}],"DEMO");
 const bytes=filledSyntheticWorkbook(template,row);
 const result=await previewPriceVersionWorkbook({bytes,supplierId,verifiedBindings:[a,b],asOf});
 assert.equal(result.rows[0].status,"candidate",JSON.stringify(result.rows[0].reasons));assert.equal(result.rows[0].candidate.source.original.supplier_reference,"00045");
 assert.equal(result.rows[0].candidate.commercial.net_unit_price,"123.456789");assert.equal((await approve(result)).versions.length,1);
});
