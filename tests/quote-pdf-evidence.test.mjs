import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {exactMillimetres,reviewPdfEvidence,validateEvidence,dimensionCoverage} from '../worker/quote-pdf-evidence.js';

const dir=mkdtempSync(join(tmpdir(),'werkar-synthetic-pdf-'));
function pdf(name,pages){
 const target=join(dir,name+'.pdf');
 execFileSync('python',['-c',`import json,sys
from reportlab.pdfgen import canvas
c=canvas.Canvas(sys.argv[1])
for page in json.loads(sys.argv[2]):
    for i,line in enumerate(page): c.drawString(40,780-i*24,line)
    c.showPage()
c.save()
`,target,JSON.stringify(pages)]);
 const result=JSON.parse(execFileSync('python',['scripts/extract-quote-pdf.py',target],{encoding:'utf8'}));
 assert.equal(result.sha256,createHash('sha256').update(readFileSync(target)).digest('hex'));
 return result;
}
const p1='POS A7 | Fixed | 18 1/4 x 27 in | QTY 1';
const p2='POS A9 | Fixed | 18 1/4 x 27 in | QTY 2';
test('native actual synthetic PDF exact page evidence, RFQ overlays and separate old reference',()=>{
 const e=pdf('rfq',[[p1,p2],[p1],['POS OLD | Door | 40 x 50 mm | QTY 6']]);
 const r=reviewPdfEvidence(e,{kind:'rfq',selectedPages:[1,2]});
 assert.equal(r.quantityCandidate,3);
 assert.equal(r.rows.length,2);
 assert.equal(r.rows[0].sources.length,2);
 assert.deepEqual(r.rows[0].sources.map(s=>s.page),[1,2]);
 assert.equal(r.rows[0].widthMm.numerator,'9271');
 assert.equal(r.rows[0].widthMm.denominator,'20');
 assert.throws(()=>reviewPdfEvidence(e,{kind:'rfq'}),/classification/);
});
test('supplier grouping by exact size, currency symbol and discrepancy remain review',()=>{
 const a=reviewPdfEvidence(pdf('a',[[p1,p2]]),{kind:'rfq',selectedPages:[1]});
 const e=pdf('b',[['POS V3 | Different opening | 463.55 x 685.8 mm | QTY 3 | TOTAL 976.25','CURRENCY: $','INCOTERM: EXW','GLASS SUPPLY: INCLUDED','FACTORY GLAZING: EXCLUDED','PRODUCT SUBTOTAL: 976.20','PACKAGING COST: 5.20','GRAND TOTAL: 981.40']]);
 const b=reviewPdfEvidence(e,{kind:'supplier-quote',selectedPages:[1]});
 assert.equal(b.currency,null);assert.equal(b.priceComparable,false);assert.equal(b.incoterm,'EXW');
 assert.equal(b.scope['FACTORY GLAZING'].value,'excluded');
 assert.equal(b.issues.find(i=>i.code==='subtotal-mismatch').difference,'0.050000');
 const g=dimensionCoverage(a,b);assert.equal(g.status,'candidate-quantity-match');assert.equal(g.technicalMatch,false);
 assert.deepEqual(g.groups[0].requested.positions,['A7','A9']);
});
test('drawing-only prices and blank scan cannot generate line prices or quantity',()=>{
 const e=pdf('summary',[['System 12 / rate 44.00','CURRENCY: EUR','INCOTERM: DAP','GRAND TOTAL: 550.00'],[]]);
 const b=reviewPdfEvidence(e,{kind:'supplier-quote',selectedPages:[1,2]});
 assert.equal(b.rows.length,0);assert.equal(b.lineSubtotal,null);assert.equal(b.quantityCandidate,null);
 assert.equal(b.issues.some(i=>i.code==='no-native-text'),true);
 assert.equal(b.unclassified.length,1);assert.equal(b.amounts['GRAND TOTAL'].value,'550.00');
});
test('conflicting RFQ overlays and supplier duplicate rows are held',()=>{
 const e=pdf('conflict',[[p1],[p1.replace('QTY 1','QTY 4')]]);
 const r=reviewPdfEvidence(e,{kind:'rfq',selectedPages:[1,2]});assert.equal(r.quantityCandidate,null);
 assert.equal(r.issues[0].code,'conflicting-position');
 const b=reviewPdfEvidence(pdf('dup',[[p1,p1]]),{kind:'supplier-quote',selectedPages:[1]});
 assert.equal(b.quantityCandidate,null);assert.equal(b.issues[0].code,'duplicate-supplier-position');
});
test('reject malformed evidence, unsafe units, page overflow and non-PDF',()=>{
 assert.deepEqual(exactMillimetres('1/16','in'),{numerator:'127',denominator:'80'});
 assert.throws(()=>exactMillimetres('1/0','in'));assert.throws(()=>exactMillimetres('4/3','in'));
 const e=pdf('valid',[[p1]]);
 assert.throws(()=>validateEvidence({...e,pages:[{...e.pages[0],page:2}]}));
 assert.throws(()=>validateEvidence({...e,sha256:'x'}));
 assert.throws(()=>reviewPdfEvidence(e,{kind:'rfq',selectedPages:[1,1]}));
 const bad=join(dir,'bad.pdf');writeFileSync(bad,'not a PDF');
 assert.throws(()=>execFileSync('python',['scripts/extract-quote-pdf.py',bad],{stdio:'pipe'}));
});
test.after(()=>rmSync(dir,{recursive:true,force:true}));
