import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {reviewItemBlockRfq,reviewInchTableOffer,reviewDrawingSystemOffer} from '../worker/quote-pdf-layouts.js';
import {dimensionCoverage} from '../worker/quote-pdf-evidence.js';

function e(pages,order='layout'){
 return {schema:'werkar-native-pdf-evidence-v1',sha256:'3'.repeat(64),byteLength:100,extractionOrder:order,pages:pages.map((lines,i)=>({page:i+1,status:lines.length?'native-text':'no-native-text',lines:lines.map((text,j)=>({line:j+1,text}))}))}
}
const block=(id,q,w,h)=>['Item #: '+id,'SIDE ROOM','Quantity: '+q,'NAFS label Width:90000 Height:77777','Frame Dimensions:',`W: ${w} x H: ${h} inch`];
test('real object-order synthetic PDF with separate RFQ service and repeated exact blocks',()=>{
 const dir=mkdtempSync(join(tmpdir(),'werkar-layout-synthetic-'));
 try{
  const target=join(dir,'fake.pdf'),pages=[block(41,2,'17 1/4','29'),[...block(41,2,'17 1/4','29'),...block(42,1,'17 1/4','29'),'Item #: 43','INSTALLATION','Quantity: 1','Description:']];
  execFileSync('python',['-c',`import json,sys
from reportlab.pdfgen import canvas
c=canvas.Canvas(sys.argv[1])
for page in json.loads(sys.argv[2]):
    for i,line in enumerate(page): c.drawString(40,780-i*18,line)
    c.showPage()
c.save()
`,target,JSON.stringify(pages)]);
  const native=JSON.parse(execFileSync('python',['scripts/extract-quote-pdf.py',target,'--object-order'],{encoding:'utf8'}));
  assert.equal(native.sha256,createHash('sha256').update(readFileSync(target)).digest('hex'));
  assert.equal(native.extractionOrder,'object-order');
  const r=reviewItemBlockRfq(native,[1,2]);
  assert.equal(r.rows.length,2);assert.equal(r.quantityCandidate,3);assert.equal(r.services.length,1);
  assert.equal(r.rows[0].sources.length,10);assert.equal(r.rows[0].widthMm.numerator,'8763');assert.equal(r.rows[0].widthMm.denominator,'20');
  assert.equal(r.priceComparable,false);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
const hdr=["Width    Height","NO    W/mm   H/mm    QTY","In''    In''"];
const row=(id,q,price='555.75')=>`${id}  17.25  29.0  438  737  Some configuration  0.42  ${q} set  0.47 m²  1.40 ㎡  $${price}`;
test('table exact grouped dimensions, printed rounded mm, ambiguous currency and subtotal',()=>{
 const rfq=reviewItemBlockRfq(e([[...block(41,2,'17 1/4','29'),...block(42,1,'17 1/4','29')]],'object-order'),[1]);
 const offer=reviewInchTableOffer(e([[...hdr,'Trade Term EXW',row('70',3),'Qty. 3  1.40 ㎡  $555.00','Export Wooden Case Fee   $12.10','Total Order Amount   $567.10']]),[1]);
 assert.equal(offer.quantityCandidate,3);
 assert.equal(offer.rows[0].printedWidthMm,'438');assert.equal(offer.incoterm,'EXW');assert.equal(offer.currency,null);
 assert.equal(offer.issues.find(i=>i.code==='subtotal-mismatch').difference,'0.750000');
 assert.equal(offer.issues.some(i=>i.code==='ambiguous-currency-symbol'),true);
 assert.equal(dimensionCoverage(rfq,offer).status,'candidate-quantity-match');assert.equal(dimensionCoverage(rfq,offer).technicalMatch,false)
});
test('RFQ conflict, malformed dimension and wrong extraction order fail closed',()=>{
 const source=e([block(65,1,'13','50'),block(65,2,'13','50')],'object-order');
 const r=reviewItemBlockRfq(source,[1,2]);assert.equal(r.quantityCandidate,null);
 assert.equal(r.issues[0].code,'position-conflict');
 assert.throws(()=>reviewItemBlockRfq({...source,extractionOrder:'layout'},[1]));
 const missing=reviewItemBlockRfq(e([block(14,1,'13','50').slice(0,4)],'object-order'),[1]);assert.equal(missing.quantityCandidate,null)
});
const summary=['Currency EUR','Delivery term DAP','Scope READY-MADE UNITS - GLASS INCLUDED','SYSTEM   SCOPE   QTY (pcs)   AREA (m²)   ALUMINIUM RATE (EUR/m²)   AMOUNT (EUR)','SYSTEM A   Ready-made units -   3   6.50   33.80   87.30   624.50','TOTAL   3   6.50   33.80   624.50','✕ Factory glazing','✕ Installation labor'];
test('multi-column drawing counts maintain aggregate pricing and no fabricated geometry',()=>{
 const drawing=['Poz: 081, ALPHA     Poz: 089, ALPHA','Adt: 2              Adt: 1','900 1200 511 602'];
 const r=reviewDrawingSystemOffer(e([summary,drawing]),{summaryPages:[1],drawingPages:[2]});
 assert.equal(r.quantityCandidate,3);assert.equal(r.reportedQty,3);assert.equal(r.systemTotals.length,1);assert.equal(r.currency,'EUR');
 assert.equal(r.scope.factoryGlazing.value,'excluded');assert.equal(r.scope.glassSupply.value,'included');assert.equal(r.rows.every(x=>x.lineTotal===null&&x.widthMm===null),true);
 assert.equal(r.priceComparable,false);assert.equal(dimensionCoverage({kind:'rfq',status:'manual-review-required',quantityCandidate:3,rows:[]},r).status,'unresolved')
});
test('ambiguous drawing alignment, missing table header, duplicate quantity, anomalous selected text hold',()=>{
 const r=reviewDrawingSystemOffer(e([summary,['Poz: 091, Poz: 092,','     Adt: 3']]),{summaryPages:[1],drawingPages:[2]});assert.equal(r.quantityCandidate,null);
 assert.equal(reviewInchTableOffer(e([[row('70',3)]]),[1]).quantityCandidate,null);
 assert.equal(reviewInchTableOffer(e([[...hdr,row('70',3),row('70',3)]]),[1]).quantityCandidate,null);
 assert.equal(reviewInchTableOffer(e([[...hdr,row('70',3),'unknown \ufffd']]),[1]).quantityCandidate,null);
 assert.throws(()=>reviewDrawingSystemOffer(e([summary,['Poz: 1,','Adt: 1']]),{summaryPages:[1],drawingPages:[1]}))
});
