import test from 'node:test';import assert from 'node:assert/strict';
import {matchesXlsxDraft,xlsxDraftRoute,xlsxDraftLink} from '../worker/xlsx-draft-route.js';
import {localReview} from '../management-xlsx-draft/local-review.mjs';
import {PRICE_COLUMNS} from '../management-xlsx-draft/supplier-price-list.js';
import {buildNativePriceTemplate} from '../management-xlsx-draft/supplier-price-template-xlsx.js';
import {readPriceXlsx} from '../management-xlsx-draft/supplier-price-xlsx.js';
import {readFileSync} from 'node:fs';
const cat=JSON.parse(readFileSync(new URL('../js/project-catalog-data.js',import.meta.url),'utf8').trim().replace(/^window\.werkarCatalog=/,'').replace(/;$/,''));
test('blank native template actual catalogue rows never zero',async()=>{
 assert.equal(cat.length,93);const w=await readPriceXlsx(buildNativePriceTemplate(cat,'PEKSAN'));assert.ok(w.rows.length>0);assert.ok(localReview(w,cat,'2026-12-25').rows.every(r=>r.status==='blank'&&r.data.net_unit_price===''));
});
test('candidate review never verifies supplier, exact SKU and duplicates',()=>{
 const p=cat.find(x=>cat.filter(c=>c.brand===x.brand&&c.code===x.code).length===1);
 const row={...Object.fromEntries(PRICE_COLUMNS.map(k=>[k,''])),werkar_sku:p.sku,manufacturer:p.brand,manufacturer_code:p.code,series_finish:p.series,supplier_reference:'00045',variant_size:'900x2100',unit:'pcs',currency:'CAD',net_unit_price:'123.456789',minimum_quantity:'1',lead_time_days:'0',valid_from:'2026-12-01',valid_until:'2027-01-01',incoterm:'EXW',named_place:'Sample',glass_included:'yes',installation_included:'no',freight_included:'no',tax_included:'no',price_list_reference:'SAMPLE'};
 const run=rows=>localReview({schema:'werkar-price-workbook-v1',sha256:'a'.repeat(64),rows:rows.map((data,i)=>({sheet_row:i+8,data,issues:[]}))},cat,'2026-12-25');
 assert.equal(run([row]).rows[0].status,'candidate');for(const [field,reason] of [['supplier_reference','MISSING_SUPPLIER_REFERENCE'],['variant_size','MISSING_VARIANT_SIZE']]){const out=run([{...row,[field]:'   '}]).rows[0];assert.equal(out.status,'held');assert.ok(out.reasons.includes(reason))}assert.equal(run([row]).rows[0].data.supplier_reference,'00045');assert.equal(run([row,{...row}]).rows[0].status,'held');assert.equal(run([{...row,werkar_sku:row.werkar_sku.toLowerCase()}]).rows[0].status,'held')
});
test('feature gate every asset and encoded alias; no production flag, no POST',async()=>{
 let reads=0;const env={ASSETS:{fetch:async()=>{reads++;return new Response('asset')}}},auth=async()=>({roles:['procurement']});const req=new Request('https://stage.example/management-xlsx-draft/parse-worker.mjs');
 assert.equal((await xlsxDraftRoute(req,env,auth)).status,404);env.XLSX_DEVICE_DRAFT_ENABLED='true';
 assert.equal((await xlsxDraftRoute(req,env,async()=>null)).status,401);assert.equal((await xlsxDraftRoute(req,env,async()=>({roles:['finance']}))).status,403);
 assert.equal((await xlsxDraftRoute(new Request(req.url,{method:'POST'}),env,auth)).status,405);
 const r=await xlsxDraftRoute(req,env,auth);assert.equal(r.status,200);assert.match(r.headers.get('content-security-policy'),/connect-src 'none'/);assert.equal(r.headers.get('cache-control'),'private, no-store');
 const {default:w}=await import('../worker/index.js');for(const path of ['/management-xlsx-draft/','/management-xlsx-draft/parse-worker.mjs','/%6danagement-xlsx-draft/index.html']){assert.ok(matchesXlsxDraft(path));assert.equal((await w.fetch(new Request('https://stage.example'+path),{ASSETS:env.ASSETS})).status,404)}
 assert.equal(reads,1);for(const lang of ['tr','en','de','fr'])assert.ok(xlsxDraftLink(env,{roles:['administrator']},new URL('https://stage.example/management?lang='+lang)).href.endsWith(lang));
});

test('protected Excel and PDF canonical entry aliases preserve language and role',async()=>{
 const {deviceDraftRoute,deviceDraftLink}=await import('../worker/device-draft-route.js');
 const actor={roles:['administrator']},auth=async()=>actor;
 let reads=0;const env={XLSX_DEVICE_DRAFT_ENABLED:'true',PDF_DEVICE_DRAFT_ENABLED:'true',ASSETS:{fetch:async()=>{reads++;return new Response('expected document',{headers:{'content-type':'text/html'}})}}};
 for(const [prefix,route,link] of [['/management-xlsx-draft',xlsxDraftRoute,xlsxDraftLink],['/management-pdf-draft',deviceDraftRoute,deviceDraftLink]]){
  for(const suffix of ['', '/index.html']){
   const req=new Request('https://stage.example'+prefix+suffix+'?lang=tr');
   assert.equal((await route(req,env,async()=>null)).status,401);
   assert.equal((await route(req,env,async()=>({roles:['finance']}))).status,403);
   const r=await route(req,env,auth);assert.equal(r.status,303);assert.equal(r.headers.get('location'),prefix+'/?lang=tr');assert.match(r.headers.get('cache-control'),/no-store/);
  }
  for(const lang of ['tr','en','de','fr'])assert.equal(link(env,actor,new URL('https://stage.example/management?lang='+lang)).href,prefix+'/?lang='+lang);
  const r=await route(new Request('https://stage.example'+prefix+'/?lang=tr'),env,auth);assert.equal(r.status,200);assert.equal(await r.text(),'expected document');
 }
 assert.equal(reads,2);assert.equal(xlsxDraftLink(env,actor,new URL('https://stage.example/management?lang=tr')).label,'Excel Fiyat Listesi');
});
