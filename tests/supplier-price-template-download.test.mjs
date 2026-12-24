import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import '../js/project-catalog-data.js';
import {buildNativePriceTemplate,priceTemplateFilename,XLSX_MIME} from '../worker/supplier-price-template-xlsx.js';
import {readPriceXlsx} from '../worker/supplier-price-xlsx.js';
import {PRICE_COLUMNS,templateRows} from '../worker/supplier-price-list.js';
import {PRICE_LABELS,PRICE_INSTRUCTIONS} from '../worker/supplier-price-template-copy.js';
import {supplierPricePreviewApi} from '../worker/supplier-price-preview-api.js';
const catalogue=globalThis.werkarCatalog;
const brands=[...new Set(catalogue.map(p=>p.brand))];
test('native templates are deterministic, manufacturer-only, all 93 SKU, no entered prices, exact headers',async()=>{
 const seen=new Set();for(const brand of brands){
  const bytes=buildNativePriceTemplate(catalogue,brand),again=buildNativePriceTemplate(catalogue,brand);
  assert.deepEqual(bytes,again);assert.ok(bytes.byteLength<5*1024*1024);
  const parsed=await readPriceXlsx(bytes);assert.equal(parsed.sha256,createHash('sha256').update(bytes).digest('hex'));
  const expected=templateRows(catalogue,brand);assert.equal(parsed.rows.length,expected.length);
  for(const [i,r] of parsed.rows.entries()){
   assert.equal(r.sheet_row,i+8);assert.deepEqual(r.data,expected[i]);assert.deepEqual(r.issues,[]);
   assert.equal(r.data.net_unit_price,'');assert.equal(r.data.currency,'');assert.equal(r.data.manufacturer,brand);assert.ok(!seen.has(r.data.werkar_sku));seen.add(r.data.werkar_sku);
  }
  assert.equal(priceTemplateFilename(brand).endsWith('.xlsx'),true);
 }
 assert.equal(seen.size,93);assert.deepEqual(PRICE_LABELS.map(x=>x[0]),PRICE_COLUMNS);assert.ok(PRICE_LABELS.every(x=>x.length===5&&x.slice(1).every(Boolean)));assert.ok(PRICE_INSTRUCTIONS.every(x=>x.length===5&&x.slice(1).every(Boolean)));
});
test('unknown or duplicate scope rejected; duplicate model code warning follows catalogue group',()=>{
 assert.throws(()=>buildNativePriceTemplate(catalogue,'unverified'));
 const p=catalogue[0];assert.throws(()=>buildNativePriceTemplate([p,p],p.brand));
 const candidate=[{...p,code:'NEW DUP',sku:'synthetic-a'},{...p,code:'NEW DUP',sku:'synthetic-b'}];
 assert.equal(templateRows(candidate,p.brand).filter(r=>r.remarks).length,2);
 assert.equal(templateRows(catalogue,'PEKSAN').filter(r=>r.manufacturer_code==='PKS 012'&&r.remarks).length,2);
});
const actor=role=>({id:'synthetic',status:'active',roles:[role]});
const req=(query,method='GET')=>new Request('https://example.test/api/admin/supplier_price_preview'+query,{method});
const noDbRead={prepare(){throw Error('Template download must not read or write supplier records')}};
test('authorized GET downloads actual blank workbook, no DB access, safe filename and private response',async()=>{
 for(const brand of brands){
  const res=await supplierPricePreviewApi(req('?brand='+encodeURIComponent(brand)),{DB:noDbRead},actor('procurement'));
  assert.equal(res.status,200);assert.equal(res.headers.get('content-type'),XLSX_MIME);assert.equal(res.headers.get('content-disposition'),'attachment; filename="'+priceTemplateFilename(brand)+'"');
  assert.match(res.headers.get('cache-control'),/private, no-store/);
  const parsed=await readPriceXlsx(new Uint8Array(await res.arrayBuffer()));assert.equal(parsed.rows.length,templateRows(catalogue,brand).length);assert.ok(parsed.rows.every(r=>r.data.manufacturer===brand&&!r.data.net_unit_price));
 }
});
test('download rejects unauthenticated and disallowed roles, invalid query, brand and POST misuse',async()=>{
 for(const [user,query,code] of [[null,'?brand=PEKSAN',401],[actor('finance'),'?brand=PEKSAN',403],[actor('auditor'),'?brand=PEKSAN',403],[actor('administrator'),'?brand=unknown',404],[actor('administrator'),'?brand=PEKSAN&brand=KLEIDCO',400],[actor('administrator'),'?brand=PEKSAN&supplier_id=s1',400],[actor('administrator'),'?brand=__proto__',404]]){
  assert.equal((await supplierPricePreviewApi(req(query),{DB:noDbRead},user)).status,code);
 }
});
