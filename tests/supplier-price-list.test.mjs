import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {templateRows,templateCsv,previewSupplierPrices,previewParsedPriceWorkbook,PRICE_COLUMNS} from '../worker/supplier-price-list.js';
const source=readFileSync(new URL('../js/project-catalog-data.js',import.meta.url),'utf8'),catalogue=JSON.parse(source.slice(source.indexOf('['),source.lastIndexOf(']')+1));
const p=catalogue.find(x=>x.id==='peksan-22');
const link={supplier_id:'s1',product_id:'p1',sku:p.sku,supplier_reference:'R-45',confirmed_variant_size:'900x2100 mm; plain'};
const good={...templateRows(catalogue,'PEKSAN').find(x=>x.werkar_sku===p.sku),supplier_reference:'R-45',variant_size:'900x2100 mm; plain',unit:'pcs',currency:'CAD',net_unit_price:'123.456789',minimum_quantity:'1',lead_time_days:'0',valid_from:'2026-12-01',valid_until:'2027-01-01',incoterm:'EXW',named_place:'Test location',glass_included:'not_applicable',installation_included:'no',freight_included:'no',tax_included:'no',price_list_reference:'SYNTHETIC'};
const run=(rows,authorizedLinks=[link],supplierId='s1')=>previewSupplierPrices({supplierId,catalogue,authorizedLinks,rows,asOf:'2026-12-24'});
test('all 93 catalog rows exported supplier by supplier; no invented prices; duplicate PKS 012 flagged',()=>{
 const groups=[...new Set(catalogue.map(p=>p.brand))].map(b=>templateRows(catalogue,b));assert.equal(groups.flat().length,93);assert.equal(new Set(groups.flat().map(r=>r.werkar_sku)).size,93);
 for(const r of groups.flat())assert.equal(r.net_unit_price,'');
 assert.equal(groups.flat().filter(r=>r.manufacturer_code==='PKS 012'&&r.remarks.includes('Duplicate')).length,2);
 assert.ok(templateCsv(groups[0]).startsWith('\uFEFF'+PRICE_COLUMNS.join(',')));
 assert.ok(templateCsv([{remarks:'=SUM(1,2)'}]).includes("'=SUM"));
});
test('exact supplier, SKU, manufacturer, variant, currency and source produce read-only exact decimal preview',()=>{assert.deepEqual(run([good])[0],{index:0,sku:p.sku,status:'matched_preview',reasons:[],productId:'p1',price:'123.456789',currency:'CAD'})});
test('blank price never becomes zero; invalid amounts, unknown identities and scope require review',()=>{
 assert.equal(run([{...good,net_unit_price:''}])[0].status,'no_price');
 for(const patch of [{net_unit_price:'0'},{net_unit_price:'1,50'},{net_unit_price:'1e3'},{currency:'ZZZ'},{manufacturer_code:'PKS 012'},{series_finish:'Melamin'},{variant_size:'other'},{valid_until:'2026-12-23'},{valid_from:'2026-02-30'},{incoterm:'FOB',named_place:''},{glass_included:''},{price_list_reference:''},{werkar_sku:'MISSING'}])assert.equal(run([{...good,...patch}])[0].status,'review');
});
test('unlinked supplier, repeated rows and ambiguous reference cannot auto-match',()=>{
 assert.equal(run([good],[{...link,supplier_id:'s2'}])[0].status,'review');
 assert.ok(run([{...good,supplier_reference:'r-45'}])[0].reasons.includes('SUPPLIER_REFERENCE_UNCONFIRMED'));
 assert.ok(run([good,good]).every(x=>x.reasons.includes('DUPLICATE_PRICE_ROW')));
 assert.ok(run([good],[link,{...link,sku:'OTHER'}])[0].reasons.includes('AMBIGUOUS_SUPPLIER_REFERENCE'));
 assert.ok(run([good],[{...link,confirmed_variant_size:undefined}])[0].reasons.includes('VARIANT_SCOPE_UNCONFIRMED'));
});

test('numeric price outside canonical workbook parser is review, never treated as blank',()=>{
 assert.equal(run([{...good,net_unit_price:123.45}])[0].status,'review');
});
test('trusted workbook envelope preserves hash and row, typed issues and duplicates block match',()=>{
 const parsed={schema:'werkar-price-workbook-v1',sha256:'a'.repeat(64),rows:[{sheet_row:8,data:good,issues:[]}]};
 const invoke=parsed=>previewParsedPriceWorkbook({supplierId:'s1',catalogue,authorizedLinks:[link],parsed,asOf:'2026-12-24'});
 const out=invoke(parsed);assert.equal(out.source_sha256,parsed.sha256);assert.equal(out.rows[0].sheet_row,8);assert.equal(out.rows[0].status,'matched_preview');
 const bad={...parsed,rows:[{...parsed.rows[0],issues:[{field:'supplier_reference',reason:'TEXT_IDENTITY_REQUIRED'}]}]};
 assert.equal(invoke(bad).rows[0].status,'review');assert.equal(invoke(bad).rows[0].price,null);assert.equal(invoke(bad).rows[0].productId,null);
 const dup={...parsed,rows:[parsed.rows[0],{...bad.rows[0],sheet_row:9}]};assert.ok(invoke(dup).rows.every(r=>r.status==='review'&&r.reasons.includes('DUPLICATE_PRICE_ROW')));
 assert.throws(()=>invoke({...parsed,sha256:'invalid'}));assert.throws(()=>invoke({...parsed,rows:[parsed.rows[0],parsed.rows[0]]}));
});
