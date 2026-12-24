import test from 'node:test';
import assert from 'node:assert/strict';
import {commercialEvidencePage,manualCommercialCandidate,validateCommercialManualRequest} from '../worker/quote-pdf-manual-commercial-review.js';
const src={selection:{pages:[1],commercialPages:[2]},evidence:{schema:'werkar-native-pdf-evidence-v1',sha256:'a'.repeat(64),byteLength:123,pages:[
 {page:1,status:'native-text',lines:[{line:1,text:'Historical price and delivery'}]},
 {page:2,status:'native-text',lines:[{line:1,text:'Cartons are included in the quoted price.'},{line:3,text:'Unclear',anomalous:true},{line:4,text:'A'.repeat(501)}]},
 {page:3,status:'no-native-text',lines:[]}
]}};
const input={source:src,side:'offer',field:'packaging',page:2,lineIds:[1],interpretation:'Cartons included per reviewer',note:'Examined current page',confirmed:true,reviewerId:'reviewer',automatic:{status:'unknown'},bindingSha256:'b'.repeat(64)};
test('manual candidate preserves trusted original excerpt and analyst interpretation, never modifies automatic values',()=>{
 const e=commercialEvidencePage(src,{page:2,offset:0});assert.equal(e.lines[0].text,src.evidence.pages[1].lines[0].text);
 assert.equal(e.lines[1].selectable,false);assert.equal(e.lines[2].text,null);
 const c=manualCommercialCandidate(input);assert.equal(c.status,'reviewer-interpretation-only');assert.equal(c.sources[0].text,src.evidence.pages[1].lines[0].text);assert.equal(c.sources[0].sha256,src.evidence.sha256);assert.equal(c.priceComparable,false);assert.equal(input.automatic.status,'unknown')
});
test('historical, unselected, malformed, anomaly, duplicate and oversized lines and stated field rejected',()=>{
 for(const changes of [{page:1},{page:3},{lineIds:[3]},{lineIds:[4]},{lineIds:[1,1]},{lineIds:[2]},{confirmed:false},{interpretation:''},{note:''},{automatic:{status:'stated'}},{field:'made-up'}])assert.throws(()=>manualCommercialCandidate({...input,...changes}),/PDF_MANUAL/);
 assert.throws(()=>commercialEvidencePage(src,{page:1,offset:0}),/CURRENT_PAGE/);assert.throws(()=>commercialEvidencePage(src,{page:2,offset:-1}),/OFFSET/)
});
test('manual request accepts only coordinate selection, never supplied raw source or explicit price approval',()=>{
 const r={side:'rfq',page:2,expectedBindingSha256:'b'.repeat(64),offset:0};assert.equal(validateCommercialManualRequest(r),'evidence');
 const c={side:'offer',page:2,expectedBindingSha256:'b'.repeat(64),field:'packaging',lineIds:[1],interpretation:'Candidate',note:'Checked',confirmed:true};assert.equal(validateCommercialManualRequest(c),'candidate');
 for(const x of [{...c,sourceText:'fake'},{...r,field:'packaging'},{...c,priceComparable:true}])assert.throws(()=>validateCommercialManualRequest(x),/MANUAL_REQUEST/)
});
