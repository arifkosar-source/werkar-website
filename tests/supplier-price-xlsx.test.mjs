import test from 'node:test';import assert from 'node:assert/strict';import {deflateRawSync} from 'node:zlib';import {createHash} from 'node:crypto';
import {readPriceXlsx,WorkbookRejected,MAX_XLSX_BYTES} from '../worker/supplier-price-xlsx.js';
import {supplierPricePreviewApi} from '../worker/supplier-price-preview-api.js';
import {PRICE_COLUMNS} from '../worker/supplier-price-list.js';
import {permits} from '../worker/access-policy.js';
const NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main',REL='http://schemas.openxmlformats.org/officeDocument/2006/relationships',PKG='http://schemas.openxmlformats.org/package/2006/relationships',CT='http://schemas.openxmlformats.org/package/2006/content-types';
const mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;');
function crc32(b){let crc=0xffffffff;for(const n of b){crc^=n;for(let i=0;i<8;i++)crc=(crc&1)?(0xedb88320^(crc>>>1)):crc>>>1}return (crc^0xffffffff)>>>0}
// Tiny synthetic archive writer for tests only; no code in server writes workbooks.
function zip(parts,{descriptor=false,stored=false}={}){
 let offset=0;const locals=[],central=[];
 for(const [name,value] of parts){
  const n=Buffer.from(name),b=Buffer.from(value),c=stored?b:deflateRawSync(b),crc=crc32(b),flags=descriptor?8:0,method=stored?0:8;
  const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(flags,6);h.writeUInt16LE(method,8);if(!descriptor){h.writeUInt32LE(crc,14);h.writeUInt32LE(c.length,18);h.writeUInt32LE(b.length,22)}h.writeUInt16LE(n.length,26);
  let dd=Buffer.alloc(0);if(descriptor){dd=Buffer.alloc(16);dd.writeUInt32LE(0x08074b50,0);dd.writeUInt32LE(crc,4);dd.writeUInt32LE(c.length,8);dd.writeUInt32LE(b.length,12)}
  const ch=Buffer.alloc(46);ch.writeUInt32LE(0x02014b50,0);ch.writeUInt16LE(20,4);ch.writeUInt16LE(20,6);ch.writeUInt16LE(flags,8);ch.writeUInt16LE(method,10);ch.writeUInt32LE(crc,16);ch.writeUInt32LE(c.length,20);ch.writeUInt32LE(b.length,24);ch.writeUInt16LE(n.length,28);ch.writeUInt32LE(offset,42);
  locals.push(h,n,c,dd);central.push(ch,n);offset+=h.length+n.length+c.length+dd.length;
 }
 const cd=Buffer.concat(central),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(parts.length,8);e.writeUInt16LE(parts.length,10);e.writeUInt32LE(cd.length,12);e.writeUInt32LE(offset,16);return Buffer.concat([...locals,cd,e]);
}
const cell=(ref,type,value)=>type==='inlineStr'?'<c r="'+ref+'" t="inlineStr"><is><t>'+escape(value)+'</t></is></c>':'<c r="'+ref+'" t="'+type+'"><v>'+escape(value)+'</v></c>';
const baseCells={B:['str','WK-PEKSAN-1'],C:['str','PEKSAN'],D:['str','PKS 002'],E:['str','Lake'],F:['str','00045'],G:['str','900x2100 mm; plain'],H:['str','pcs'],I:['str','CAD'],J:['n','123.456789'],K:['n','1'],L:['n','0'],M:['n','46357'],N:['d','2027-01-01T00:00:00Z'],O:['str','EXW'],P:['str','Synthetic place'],Q:['str','not_applicable'],R:['str','no'],S:['str','no'],T:['str','no'],U:['str','SYNTHETIC']};
function fixture({cells=baseCells,formula=false,guideFormula=false,external=false,macro=false,hidden=false,wrongHeader=false,extraCol=false,extraZip=false,duplicateCell=false,doctype=false,descriptor=false,stored=false,weirdNamespace=false,shared=false,date1904=false,extraRow=false}={}){
 const head=PRICE_COLUMNS.map((k,i)=>cell(String.fromCharCode(66+i)+'7','inlineStr',wrongHeader&&i===0?'wrong':k)).join('');
 let values=Object.entries(cells).map(([col,[kind,val]])=>cell(col+'8',kind,val)).join('');
 if(formula)values+='<c r="V8"><f>1+1</f><v>2</v></c>';if(extraCol)values+=cell('W8','str','extra');if(duplicateCell)values+=cell('B8','str','DUP');
 const workbook='<workbook xmlns="'+NS+'" xmlns:r="'+REL+'"><workbookPr date1904="'+(date1904?'1':'0')+'"/><sheets><sheet name="PriceList" sheetId="1" r:id="r1"/><sheet name="Guide" sheetId="2" r:id="r2"'+(hidden?' state="hidden"':'')+'/><sheet name="Catalogue" sheetId="3" r:id="r3"/></sheets></workbook>';
 let relationships='<Relationships xmlns="'+PKG+'">'+[1,2,3].map(i=>'<Relationship Id="r'+i+'" Type="'+REL+'/worksheet" Target="worksheets/sheet'+i+'.xml"/>').join('');
 if(external)relationships+='<Relationship Id="bad" Type="'+REL+'/externalLink" TargetMode="External" Target="https://example.invalid"/>';relationships+='</Relationships>';
 const sheet=(body='',ns=NS)=>'<worksheet xmlns="'+ns+'"><sheetData>'+body+'</sheetData></worksheet>';
 const parts=[['[Content_Types].xml','<Types xmlns="'+CT+'"><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/></Types>'],['xl/workbook.xml',doctype?'<!DOCTYPE workbook [<!ENTITY x "bad">]>'+workbook:workbook],['xl/_rels/workbook.xml.rels',relationships],['xl/worksheets/sheet1.xml',sheet('<row r="7">'+head+'</row><row r="8">'+values+'</row>'+(extraRow?'<row r="2008">'+cell('B2008','str','EXTRA')+'</row>':''),weirdNamespace?'https://wrong.invalid':NS)],['xl/worksheets/sheet2.xml',sheet(guideFormula?'<row r="1"><c r="A1"><f>1+1</f></c></row>':'')],['xl/worksheets/sheet3.xml',sheet()]];
 if(shared)parts.push(['xl/sharedStrings.xml','<sst xmlns="'+NS+'"><si><r><t>000</t></r><r><t>45</t></r><rPh sb="0" eb="1"><t>ignored</t></rPh></si></sst>']);
 if(macro)parts.push(['xl/vbaProject.bin','synthetic']);if(extraZip)parts.push(['../escape','not permitted']);
 return zip(parts,{descriptor,stored});
}
test('real ZIP/deflate and stored/descriptor paths preserve exact decimal, identity, typed dates and original hash',async()=>{
 for(const options of [{},{descriptor:true},{stored:true}]){
  const file=fixture(options),r=await readPriceXlsx(file),d=r.rows[0].data;
  assert.equal(r.sha256,createHash('sha256').update(file).digest('hex'));assert.equal(r.rows[0].sheet_row,8);assert.equal(d.supplier_reference,'00045');assert.equal(d.net_unit_price,'123.456789');assert.equal(d.minimum_quantity,'1');assert.equal(d.lead_time_days,'0');assert.equal(d.valid_until,'2027-01-01');assert.deepEqual(r.rows[0].issues,[]);
 }
});
test('shared strings and numeric errors cannot silently lose identity or misread price',async()=>{
 const base=await readPriceXlsx(fixture({cells:{...baseCells,F:['s','0'],J:['n','1.23456789E2']},shared:true}));
 assert.equal(base.rows[0].data.supplier_reference,'00045');assert.equal(base.rows[0].data.net_unit_price,'123.456789');
 const bad=await readPriceXlsx(fixture({cells:{...baseCells,F:['n','45'],J:['str','1,234'],M:['n','60']}}));
 assert.deepEqual(bad.rows[0].issues.map(x=>x.reason),['TEXT_IDENTITY_REQUIRED','AMBIGUOUS_NUMERIC_TEXT','EXCEL_PHANTOM_DAY']);
});
test('blank prices and noncanonical dates',async()=>{
 const r=await readPriceXlsx(fixture({cells:{B:['str','WK-PEKSAN-1'],M:['str','12/24/2026']}}));
 assert.equal(r.rows[0].data.net_unit_price,'');assert.deepEqual(r.rows[0].issues,[{field:'valid_from',reason:'INVALID_DATE_STORAGE'}]);
 const date=new Date('2026-12-24T00:00:00Z');const n=(Number(date)-Date.parse('1904-01-01'))/86400000;
 const other=await readPriceXlsx(fixture({cells:{B:['str','WK-PEKSAN-1'],M:['n',String(n)]},date1904:true}));assert.equal(other.rows[0].data.valid_from,'2026-12-24');
});
test('formula (including other worksheet), macro, hidden sheet, unexpected column and traversal rejected',async()=>{
 for(const options of [{formula:true},{guideFormula:true},{external:true},{macro:true},{hidden:true},{wrongHeader:true},{extraCol:true},{extraZip:true},{duplicateCell:true},{doctype:true},{weirdNamespace:true},{extraRow:true}]){
  await assert.rejects(readPriceXlsx(fixture(options)),WorkbookRejected,JSON.stringify(options));
 }
});
test('bad CRC, oversized and invalid ZIP rejected',async()=>{
 const bad=fixture({stored:true});bad[50]^=0x20;await assert.rejects(readPriceXlsx(bad),WorkbookRejected);
 await assert.rejects(readPriceXlsx(new Uint8Array(MAX_XLSX_BYTES+1)),WorkbookRejected);
 await assert.rejects(readPriceXlsx(Buffer.from('fake spreadsheet')),WorkbookRejected);
});
const admin={id:'a',status:'active',roles:['administrator']},proc={id:'p',status:'active',roles:['procurement']},finance={id:'f',status:'active',roles:['finance']};
const supplier={id:'supplier-1',name:'Synthetic supplier',status:'approved'};
function mockDb({existing=true,links=[{supplier_id:supplier.id,product_id:'p1',sku:'WK-PEKSAN-1',supplier_reference:'00045'}]}={}){
 const calls=[];
 return {calls,prepare(sql){assert.match(sql,/^SELECT /);calls.push({sql});return {bind(...args){calls.at(-1).args=args;return this},first:async()=>existing?supplier:null,all:async()=>({results:sql.includes('FROM supplier_products')?links:[supplier]}),run(){throw Error('WRITE')}}}};
}
const request=(method='POST',body=fixture(),origin='https://example.test',query='?supplier_id=supplier-1',type=mime)=>new Request('https://example.test/api/admin/supplier_price_preview'+query,{method,headers:{'content-type':type,...(origin?{origin}:{})},...(method==='POST'?{body}:{})});
test('permission minimizes suppliers and POST validates raw file and server-derived link; missing reviewed variant holds price',async()=>{
 const db=mockDb();const list=await supplierPricePreviewApi(request('GET',null,null,''),{DB:db},admin);assert.equal(list.status,200);assert.deepEqual((await list.json()).suppliers,[supplier]);
 const r=await supplierPricePreviewApi(request(),{DB:db},proc);assert.equal(r.status,200);const out=await r.json();assert.equal(out.persisted,false);assert.equal(out.summary.total,1);assert.equal(out.summary.review,1);assert.equal(out.rows[0].price,null);assert.equal(out.rows[0].submitted.net_unit_price,'123.456789');assert.ok(out.rows[0].reasons.includes('VARIANT_SCOPE_UNCONFIRMED'));assert.equal(out.rows[0].sheet_row,8);assert.ok(db.calls.every(x=>!x.args||x.args[0]===supplier.id));assert.match(r.headers.get('cache-control'),/no-store/);
});
test('role, origin, bad supplier, unsupported payload, and malformed workbook fail closed',async()=>{
 const db=mockDb();assert.equal(permits(finance,'supplier_price_preview','GET'),false);
 for(const [user,req,code] of [[null,request(),401],[finance,request(),403],[admin,request('POST',fixture(),'https://elsewhere.invalid'),403],[admin,request('POST',JSON.stringify({rows:[]}),'https://example.test','?supplier_id=supplier-1','application/json'),415],[admin,request('POST',fixture(),'https://example.test','?supplier_id=supplier-1&supplier_id=other'),400],[admin,request('POST',fixture({formula:true})),422]]){
  const r=await supplierPricePreviewApi(req,{DB:db},user);assert.equal(r.status,code);
 }
 const missing=mockDb({existing:false});assert.equal((await supplierPricePreviewApi(request(),{DB:missing},admin)).status,404);
});

test('full Worker routing denies unauthenticated and finance sessions; authorized preview has SELECT-only DB access',async()=>{
 const {default:worker}=await import('../worker/index.js');const calls=[];
 const db=role=>({prepare(sql){assert.match(sql,/^SELECT /);calls.push(sql);return{bind(){return this},first:async()=>sql.includes('management_google_sessions')?{id:'synthetic-user',display_name:'Synthetic',status:'active'}:supplier,all:async()=>({results:sql.includes('management_user_roles')?[{role}]:[]}),run(){throw Error('WRITE')}}}});
 const make=()=>new Request('https://example.test/api/admin/supplier_price_preview?supplier_id=supplier-1',{method:'POST',headers:{origin:'https://example.test','content-type':mime,cookie:'__Host-werkar-session='+'a'.repeat(43)},body:fixture()});
 const unauth=await worker.fetch(request(),{AUTH_PROVIDER:'google',DB:db('administrator')});assert.equal(unauth.status,401);
 const denied=await worker.fetch(make(),{AUTH_PROVIDER:'google',DB:db('finance')});assert.equal(denied.status,403);
 const result=await worker.fetch(make(),{AUTH_PROVIDER:'google',DB:db('procurement')});assert.equal(result.status,200);assert.equal((await result.json()).persisted,false);
 assert.ok(calls.every(sql=>sql.startsWith('SELECT ')));
});