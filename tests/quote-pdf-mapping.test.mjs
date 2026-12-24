import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createPdfMappingPreview,reviewPdfMappings,prepareC2PdfMapping} from '../worker/quote-pdf-mapping.js';
function ev(pages,order,hash){
 return {schema:'werkar-native-pdf-evidence-v1',sha256:hash.repeat(64),byteLength:100,extractionOrder:order,pages:pages.map((lines,i)=>({page:i+1,status:lines.length?'native-text':'no-native-text',lines:lines.map((text,j)=>({line:j+1,text}))}))}
}
const id='synthetic-project';
const block=(p,q)=>['Item #: '+p,'SAMPLE ROOM','Quantity: '+q,'Frame Dimensions:','W: 12 1/2 x H: 33 inch'];
const header=['Width Height','W/mm H/mm QTY',"In'' In''"];
const row=(p,q,amount)=>`${p} 12.5 33.0 318 838 Some configuration 0.45 ${q} set 0.25 m² 0.50 ㎡ $${amount}`;
const actor={id:'reviewer',projectId:id,status:'active',roles:['procurement']};
const make=(grouped=false,ambiguous=false)=>{
 const rfqSource={projectId:id,layout:'item-block',selection:{pages:[1]},evidence:ev([grouped?[...block(71,1),...block(81,2)]:block(71,2)],'object-order','a')};
 const offerSource={projectId:id,layout:'inch-table',selection:{pages:[1]},evidence:ev([[...header,...(ambiguous?[]:['Currency CAD']),'Trade Term DAP',row(52,grouped?3:2,'82.50'),`Qty. ${grouped?3:2} 0.5 ㎡ $82.50`]],'layout','b')};
 return {projectId:id,rfqSource,offerSource}
};
async function reviewFixture(grouped=false,ambiguous=false){
 const src=make(grouped,ambiguous),p=await createPdfMappingPreview(src);
 const decision={previewSha256:p.previewSha256,links:[{rfqPositions:grouped?['71','81']:['71'],offerPositions:['52'],mode:'supply',reviewNote:'checked source pages'}]};
 const r=await reviewPdfMappings({...src,actor,decision});
 return {...src,actor,decision,p,r};
}
test('grouped dimension candidates stay distinct from positional hints, explicit mapping retains both sources',async()=>{
 const {p,r}=await reviewFixture(true,true);
 assert.equal(p.geometryGroups.length,1);assert.equal(p.referenceHints.length,0);
 assert.deepEqual(p.geometryGroups[0].rfqPositions,['71','81']);assert.equal(p.geometryGroups[0].requestedQty,3);
 assert.equal(r.links[0].requestedQty,3);assert.equal(r.links[0].offeredQty,3);
 assert.ok(r.links[0].blockers.includes('grouped-price-not-allocated'));
 assert.equal(r.links[0].technicalMatch,'unconfirmed');assert.equal(r.priceComparable,false);
 assert.equal(r.commercial.currency,null);assert.equal(r.unmappedRequestedQty,0);
 assert.equal(r.links[0].sourceRefs.rfq.length,10);assert.equal(r.links[0].sourceRefs.offer.length,1);
});
test('stale source text, page selection, wrong project or reviewer and duplicate mapping rejected',async()=>{
 const f=await reviewFixture();
 const changed=structuredClone(f.offerSource);changed.evidence.pages[0].lines.at(-1).text='Qty. 2 0.5 ㎡ $82.51';
 await assert.rejects(()=>reviewPdfMappings({...f,offerSource:changed}),/stale-pdf-preview/);
 const wrong=structuredClone(f.offerSource);wrong.projectId='another';
 await assert.rejects(()=>createPdfMappingPreview({...f,offerSource:wrong}),/source-project-mismatch/);
 await assert.rejects(()=>reviewPdfMappings({...f,actor:{...actor,roles:['finance']}}),/not-authorized/);
 const d=structuredClone(f.decision);d.links.push(d.links[0]);
 await assert.rejects(()=>reviewPdfMappings({...f,decision:d}),/duplicate-or-missing-position/);
 const bad=structuredClone(f.decision);bad.links[0].technicalMatch='confirmed-by-supplier';
 await assert.rejects(()=>reviewPdfMappings({...f,decision:bad}),/explicit-link-review/);
});
test('unmapped rows, quantity mismatch and drawing source aggregate stay held',async()=>{
 const f=make(true);
 f.offerSource={projectId:id,layout:'drawing-system',selection:{summaryPages:[1],drawingPages:[2]},evidence:ev([
 ['Currency EUR','Delivery term DAP','SYSTEM   SCOPE   QTY (pcs)   AREA (m²)   ALUMINIUM RATE (EUR/m²) AMOUNT (EUR)','SYSTEM A   Ready-made units -   1   2.50   3.80   7.30   20.00','TOTAL 1 2.50 3.80 20.00'],
 ['Poz: 071, ALPHA','Adt: 1','900 1200']], 'layout','c')};
 const p=await createPdfMappingPreview(f);assert.equal(p.referenceHints.length,1);
 const decision={previewSha256:p.previewSha256,links:[{rfqPositions:['71','81'],offerPositions:['71'],mode:'supply',reviewNote:'needs clarification'}]};
 const r=await reviewPdfMappings({...f,actor,decision});assert.ok(r.links[0].blockers.includes('quantity-mismatch'));assert.ok(r.links[0].blockers.includes('geometry-review-required'));assert.ok(r.links[0].blockers.includes('no-position-price'));assert.equal(r.commercial.systemTotals.length,1);
 const empty=await reviewPdfMappings({...f,actor,decision:{previewSha256:p.previewSha256,links:[]}});assert.equal(empty.unmappedRequestedQty,3);assert.equal(empty.unmappedOfferedQty,1);
});
function storedFixture(review){
 const snapshot={schema:'werkar-rfq-v1',id:'frozen-fixture',projectId:id,rows:[{pos:'71',qty:2,width:'12 1/2',height:'33',unit:'in'}]};
 const sha256=createHash('sha256').update(JSON.stringify(snapshot)).digest('hex');
 return {frozen:{snapshot,sha256},stored:{projectId:id,rfqId:snapshot.id,snapshotSha256:sha256,quotation:{quotationId:'stored-quote',quoteHash:'e'.repeat(64),currency:'CAD',incoterm:'DAP',lines:[{id:'L1',unit:'pcs',quantity_decimal:'2.000000',unit_price_decimal:'41.25'}]}},storedLinks:[{offerPosition:'52',lineId:'L1'}],expectedReviewSha256:review.r.reviewSha256}
}
test('C2 candidate uses only matching stored quantity/amount; cannot confirm price/scope/technical equivalence',async()=>{
 const f=await reviewFixture(),c=storedFixture(f);
 const r=await prepareC2PdfMapping({...f,...c});
 assert.equal(r.mapping.lines.length,1);assert.equal(r.mapping.lines[0].lineId,'L1');assert.equal(r.mapping.lines[0].technicalMatch,'unconfirmed');
 assert.equal(r.mapping.lines[0].glassSupply,'unknown');assert.equal(r.mapping.lines[0].unitPrice,undefined);assert.equal(r.priceComparable,false);
 const b=structuredClone(c);b.stored.quotation.lines[0].unit_price_decimal='1';const bad=await prepareC2PdfMapping({...f,...b});assert.equal(bad.mapping.lines.length,0);assert.ok(bad.blockers.includes('stored-amount-mismatch'));
 const q=structuredClone(c);q.stored.quotation.lines[0].quantity_decimal='3';assert.ok((await prepareC2PdfMapping({...f,...q})).blockers.includes('stored-quantity-mismatch'));
 const g=structuredClone(c);g.frozen.snapshot.rows[0].width='99';await assert.rejects(()=>prepareC2PdfMapping({...f,...g}),/frozen-rfq-integrity/);
 const h=structuredClone(c);h.storedLinks.push(h.storedLinks[0]);await assert.rejects(()=>prepareC2PdfMapping({...f,...h}),/invalid-stored-link/);
 await assert.rejects(()=>prepareC2PdfMapping({...f,...c,expectedReviewSha256:'a'.repeat(64)}),/stale-link-review/);
});
test('ambiguous currency, group or modified frozen position can never yield price mapping',async()=>{
 const f=await reviewFixture(false,true),c=storedFixture(f);
 assert.ok((await prepareC2PdfMapping({...f,...c})).blockers.includes('commercial-source-review-required'));
 const grouped=await reviewFixture(true,false),gc=storedFixture(grouped);
 const r=await prepareC2PdfMapping({...grouped,...gc});assert.equal(r.mapping.lines.length,0);assert.ok(r.blockers.includes('unresolved-or-grouped-link'));
 const f2=await reviewFixture(),c2=storedFixture(f2);c2.frozen.snapshot.rows[0].width='99';c2.frozen.sha256=createHash('sha256').update(JSON.stringify(c2.frozen.snapshot)).digest('hex');c2.stored.snapshotSha256=c2.frozen.sha256;
 assert.ok((await prepareC2PdfMapping({...f2,...c2})).blockers.includes('frozen-position-mismatch'));
});
