import test from 'node:test';
import assert from 'node:assert/strict';
import {deviceDraftRoute,matchesDeviceDraft,deviceDraftLink} from '../worker/device-draft-route.js';
import {browserEvidence,candidateRows,compareCandidates,localCommercial} from '../management-pdf-draft/local-evidence.mjs';
function ev(pages){return browserEvidence({sha256:'a'.repeat(64),byteLength:100,pageCount:pages.length,pages:pages.map((rows,i)=>({page:i+1,lines:rows.map((text,j)=>({text,line:j+1}))}))})}
test('device draft never returns trusted evidence, unknown quantity stays held, historical terms excluded',()=>{
 const a=ev([['Item #: 6','SAMPLE','Quantity: 2','Frame Dimensions:','W: 12 1/2 x H: 33 inch'],['Currency CAD','Delivery destination: Sample office'],['Currency EUR','Delivery destination: Historical depot']]);
 const b=ev([['Width Height','W/mm H/mm QTY',"In'' In''",'16 12.5 33.0 318 838 Configuration 0.45 2 set 0.25 m² 0.50 m² $82.50'],['Currency CAD','Named place: Sample warehouse']]);
 const r=candidateRows(a,'item-block',[1]),o=candidateRows(b,'inch-table',[1]),c=compareCandidates(r,o);
 assert.equal(c.requested,2);assert.equal(c.offered,2);assert.equal(c.geometryCandidates[0].requested,2);assert.equal(c.verified,false);assert.equal(c.priceComparable,false);
 assert.equal(localCommercial(a,[2]).destination.value,'Sample office');assert.equal(localCommercial(a,[2]).currency.value,'CAD');
 assert.equal(candidateRows(ev([['Poz: 001, A Poz: 002, A','Adt: 1 Adt: 1']]),'drawing-system',[1]).quantity,null);
 assert.throws(()=>candidateRows({...a,schema:'werkar-native-pdf-evidence-v1'},'item-block',[1]),/candidate/)
});
test('device draft gate is off by default and every asset is authenticated, role scoped, no POST or network CSP',async()=>{
 let reads=0,lookups=0;
 const env={ASSETS:{fetch:async()=>{reads++;return new Response('asset')}}};
 const req=new Request('https://stage.example/management-pdf-draft/vendor/pdf.worker.min.mjs');
 const auth=async()=>{lookups++;return {roles:['procurement']}};
 assert.equal(matchesDeviceDraft('/management-pdf-draft/vendor/pdf.worker.min.mjs'),true);
 assert.equal((await deviceDraftRoute(req,env,auth)).status,404);assert.equal(lookups,0);
 env.PDF_DEVICE_DRAFT_ENABLED='true';
 assert.equal((await deviceDraftRoute(req,env,async()=>null)).status,401);
 assert.equal((await deviceDraftRoute(req,env,async()=>({roles:['finance']}))).status,403);
 assert.equal((await deviceDraftRoute(new Request(req.url,{method:'POST'}),env,auth)).status,405);
 assert.equal((await deviceDraftRoute(new Request('https://stage.example/management-pdf-draft/unknown'),env,auth)).status,404);
 assert.equal(reads,0);
 const r=await deviceDraftRoute(req,env,auth);assert.equal(r.status,200);assert.equal(reads,1);assert.equal(r.headers.get('cache-control'),'private, no-store');assert.match(r.headers.get('content-security-policy'),/connect-src 'none'/);assert.doesNotMatch(r.headers.get('content-security-policy'),/unsafe-eval/);
 env.ASSETS.fetch=async()=>new Response(null,{status:302,headers:{location:'https://other.example/secret'}});
 assert.equal((await deviceDraftRoute(req,env,auth)).status,404)
});

test('actual Worker dispatcher gates draft routes in every state without exposing ASSETS',async()=>{
 const {default:worker}=await import('../worker/index.js');
 let reads=0;const env={ASSETS:{fetch:async()=>{reads++;return new Response('asset')}},AUTH_PROVIDER:'google'};
 for(const suffix of ['/management-pdf-draft','/management-pdf-draft/','/management-pdf-draft/vendor/pdf.worker.min.mjs']){
  assert.equal((await worker.fetch(new Request('https://stage.example'+suffix),env)).status,404);
  assert.equal((await worker.fetch(new Request('https://stage.example'+suffix),{...env,PDF_DEVICE_DRAFT_ENABLED:'true'})).status,401)
 }
 assert.equal((await worker.fetch(new Request('https://stage.example/%6danagement-pdf-draft/index.html'),{...env,PDF_DEVICE_DRAFT_ENABLED:'true'})).status,404);
 assert.equal(reads,0)
});

test('management entry link only appears when enabled and authorized, with four language paths',()=>{
 const actor={roles:['procurement']},env={PDF_DEVICE_DRAFT_ENABLED:'true'};
 assert.equal(deviceDraftLink({},actor,new URL('https://stage.example/management?lang=tr')),null);
 assert.equal(deviceDraftLink(env,{roles:['finance']},new URL('https://stage.example/management?lang=tr')),null);
 for(const lang of ['tr','en','de','fr']){const x=deviceDraftLink(env,actor,new URL('https://stage.example/management?lang='+lang));assert.equal(x.href,'/management-pdf-draft/index.html?lang='+lang);assert.ok(x.label)}
});
