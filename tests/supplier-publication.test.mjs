import test from 'node:test'; import assert from 'node:assert/strict'; import {DatabaseSync} from 'node:sqlite'; import fs from 'node:fs';
import {brands,applyRule,defaultRule,visible,idFor} from '../worker/policy.mjs';import {publicationApi} from '../worker/publication-api.mjs';
const create=()=>{const sqlite=new DatabaseSync(':memory:');sqlite.exec(fs.readFileSync(new URL('../database/0024_supplier_publication.sql',import.meta.url),'utf8'));sqlite.exec('UPDATE public_supplier_publication_release SET ready=1 WHERE id=1');return {sqlite,db:{prepare(sql){let args=[];const st=sqlite.prepare(sql);return{bind(...a){args=a;return this},async all(){return{results:st.all(...args)}},async first(){return st.get(...args)??null}}}}}};
const req=(path,method='GET',content,origin='https://management.test',country='TR')=>{let r=new Request('https://management.test'+path,{method,headers:{origin,...(content?{'content-type':'application/json'}:{})},...(content?{body:JSON.stringify(content)}:{})});Object.defineProperty(r,'cf',{value:{country}});return r};
const admin={roles:['administrator'],id:1},path='/api/admin/supplier-publication',pub='/api/public/supplier-publication';
test('worldwide close clears exceptions; reopening selected markets only',()=>{let r=applyRule('kent',defaultRule('kent'),{scope:'countries',countries:['CA'],visible:false});assert.equal(visible('kent',r,'CA'),false);assert.equal(visible('kent',r,'TR'),true);r=applyRule('kent',r,{scope:'global',countries:[],visible:false});assert.deepEqual(r,{defaultVisible:false,exceptions:{}});r=applyRule('kent',r,{scope:'countries',countries:['DE'],visible:true});assert.equal(visible('kent',r,'DE'),true);assert.equal(visible('kent',r,'CA'),false);assert.equal(visible('kent',r,'ZZ'),false)});
test('unknown brand/country rejected, aliases normalize, Dortek stays locked',()=>{assert.equal(idFor('PEKSAN'),'peksan');assert.equal(idFor('Peksan'),'peksan');assert.equal(idFor('__proto__'),null);assert.throws(()=>applyRule('kent',defaultRule('kent'),{scope:'countries',countries:['XX'],visible:true}));assert.throws(()=>applyRule('dortek',defaultRule('dortek'),{scope:'global',countries:[],visible:true}))});
test('admin role, POST origin, revision, audit, public list and independent clients',async()=>{const {sqlite,db}=create();assert.equal((await publicationApi(req(path),db,null)).status,403);assert.equal((await publicationApi(req(path),db,{roles:['procurement'],id:2})).status,403);let command={id:'kent',scope:'global',countries:[],visible:false,revision:0};assert.equal((await publicationApi(req(path,'POST',command,'https://evil.test'),db,admin)).status,403);let r=await publicationApi(req(path,'POST',command),db,admin);assert.equal(r.status,200);assert.equal((await r.json()).revision,1);assert.equal((await publicationApi(req(path,'POST',command),db,admin)).status,409);assert.equal(sqlite.prepare('select count(*) n from public_supplier_visibility_audit').get().n,1);for(const c of ['TR','CA','DE','FR','US']){r=await publicationApi(req(pub,'GET',null,'https://arifkosar-source.github.io',c),db,null);let j=await r.json();assert.equal(j.visible.includes('kent'),false);assert.equal(j.visible.includes('dortek'),false);assert.equal(j.visible.includes('peksan'),true);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(Object.hasOwn(j,'actor'),false)}});
test('missing policy fails closed; no default all visible',async()=>{const {sqlite,db}=create();sqlite.exec('delete from public_supplier_visibility where brand_id=\'kent\'');assert.equal((await publicationApi(req(pub,'GET',null,'https://arifkosar-source.github.io'),db,null)).status,503)});

test("deployment gate keeps writes unavailable until catalogue verification",async()=>{const {sqlite,db}=create();sqlite.exec("UPDATE public_supplier_publication_release SET ready=0 WHERE id=1");assert.equal((await publicationApi(req(path),db,admin)).status,503);assert.equal((await publicationApi(req(pub,"GET",null,"https://arifkosar-source.github.io"),db,null)).status,200)});

test('Dortek administrator can configure its switch independently of the rights gate, preserving the old-reader representation',async()=>{
 const {sqlite,db}=create();
 let r=await publicationApi(req(path),db,admin);let record=(await r.json()).suppliers.find(x=>x.id==='dortek');
 assert.equal(record.publicationLocked,false);assert.equal(record.contentPublicationLocked,false);assert.equal(record.rule.defaultVisible,false);
 r=await publicationApi(req(path,'POST',{id:'dortek',scope:'global',countries:[],visible:true,revision:0}),db,admin);
 assert.equal(r.status,200);assert.equal((await r.json()).rule.defaultVisible,true);
 const stored=JSON.parse(sqlite.prepare("SELECT rule_json FROM public_supplier_visibility WHERE brand_id='dortek'").get().rule_json);
 assert.deepEqual(stored,{defaultVisible:false,exceptions:{},managementRule:{defaultVisible:true,exceptions:{}}});
 // Legacy Workers ignore the optional administrative intention; defaultVisible and exceptions remain safe.
 assert.equal(visible('dortek',stored,'TR'),false);
 r=await publicationApi(req(path),db,admin);record=(await r.json()).suppliers.find(x=>x.id==='dortek');
 assert.equal(record.rule.defaultVisible,true);assert.equal(record.contentPublicationLocked,false);
 for(const country of ['TR','CA','US','DE','FR','ZZ']){
   const out=await publicationApi(req(pub,'GET',null,'https://arifkosar-source.github.io',country),db,null);
   assert.equal(out.status,200);const j=await out.json();assert.equal(j.visible.length,8);assert.equal(j.visible.includes('dortek'),false);
 }
 r=await publicationApi(req(path,'POST',{id:'dortek',scope:'countries',countries:['TR'],visible:false,revision:1}),db,admin);
 assert.equal(r.status,200);assert.equal((await r.json()).rule.exceptions.TR,false);
 assert.equal((await publicationApi(req(path,'POST',{id:'dortek',scope:'global',countries:[],visible:false,revision:1}),db,admin)).status,409);
 r=await publicationApi(req(path,'POST',{id:'dortek',scope:'global',countries:[],visible:false,revision:2}),db,admin);assert.equal(r.status,200);
 assert.equal(sqlite.prepare("select count(*) n from public_supplier_visibility_audit where brand_id='dortek'").get().n,3);
 assert.deepEqual((await (await publicationApi(req(pub,'GET',null,'https://arifkosar-source.github.io','CA'),db,null)).json()).visible.sort(),['enderpen','kent','kleidco','kompen','peksan','saray','tali','variodor']);
});

test('source link preference toggles independently of firm state and keeps content/price gates intact',async()=>{
 const {sqlite,db}=create();
 let r=await publicationApi(req(path),db,admin),list=(await r.json()).suppliers;
 assert.equal(list.find(x=>x.id==='dortek').sourceEnabled,false);
 assert.equal(list.find(x=>x.id==='variodor').sourceEnabled,true);
 const cmd={id:'variodor',sourceEnabled:false,revision:0};
 assert.equal((await publicationApi(req(path,'POST',cmd,'https://evil.test'),db,admin)).status,403);
 r=await publicationApi(req(path,'POST',cmd),db,admin);assert.equal(r.status,200);assert.equal((await r.json()).sourceEnabled,false);
 let j=await (await publicationApi(req(pub,'GET',null,'https://arifkosar-source.github.io','CA'),db,null)).json();
 assert.equal(j.visible.includes('variodor'),true);assert.equal(j.sourceVisible.includes('variodor'),false);assert.equal(j.sourceVisible.includes('kent'),true);
 assert.equal((await publicationApi(req(path,'POST',cmd),db,admin)).status,409);
 r=await publicationApi(req(path,'POST',{id:'variodor',scope:'global',countries:[],visible:false,revision:1}),db,admin);assert.equal(r.status,200);
 r=await publicationApi(req(path,'POST',{id:'variodor',scope:'global',countries:[],visible:true,revision:2}),db,admin);assert.equal(r.status,200);
 assert.equal((await r.json()).sourceEnabled,false);
 r=await publicationApi(req(path,'POST',{id:'variodor',sourceEnabled:true,revision:3}),db,admin);assert.equal(r.status,200);
 r=await publicationApi(req(path,'POST',{id:'dortek',sourceEnabled:true,revision:0}),db,admin);assert.equal(r.status,200);
 assert.equal((await r.json()).sourceEnabled,true);
 j=await (await publicationApi(req(pub,'GET',null,'https://arifkosar-source.github.io','CA'),db,null)).json();
 assert.equal(j.sourceVisible.includes('variodor'),true);assert.equal(j.sourceVisible.includes('dortek'),false);assert.equal(j.visible.includes('dortek'),false);
 assert.equal(sqlite.prepare("select count(*) n from public_supplier_visibility_audit where brand_id='variodor'").get().n,4);
});

test('Dortek name-only follows market switch automatically; price review is independently audited',async()=>{
 const {sqlite,db}=create(), get=async(country='TR')=>(await (await publicationApi(req(pub,'GET',null,'https://arifkosar-source.github.io',country),db,null)).json());
 const post=async(data,user=admin)=>publicationApi(req(path,'POST',data),db,user);
 assert.deepEqual((await get()).nameOnlyVisible,[]);
 assert.equal((await post({id:'dortek',scope:'countries',countries:['TR'],visible:true,revision:0})).status,200);
 assert.deepEqual((await get()).nameOnlyVisible,['dortek']);assert.deepEqual((await get('CA')).nameOnlyVisible,[]);
 assert.equal((await post({id:'dortek',priceAck:'dortek-online-store',revision:1},null)).status,403);
 assert.equal((await publicationApi(req(path,'POST',{id:'dortek',priceAck:'dortek-online-store',revision:1},'https://evil.test'),db,admin)).status,403);
 assert.equal((await post({id:'dortek',priceAck:'not-a-source-id',revision:1})).status,400);
 assert.equal((await post({id:'kent',priceAck:'dortek-online-store',revision:0})).status,400);
 const approved=await post({id:'dortek',priceAck:'dortek-online-store',revision:1});assert.equal(approved.status,200);assert.deepEqual((await approved.json()).priceAcknowledgements,['dortek-online-store']);
 assert.equal((await post({id:'dortek',sourceEnabled:true,revision:1})).status,409);
 assert.equal((await post({id:'dortek',sourceEnabled:true,revision:2})).status,200);
 assert.deepEqual((await get()).nameOnlyVisible,['dortek']);assert.equal((await get()).visible.includes('dortek'),false);assert.equal((await get()).sourceVisible.includes('dortek'),false);
 assert.equal((await post({id:'dortek',scope:'global',countries:[],visible:false,revision:3})).status,200);assert.deepEqual((await get()).nameOnlyVisible,[]);
 assert.equal((await post({id:'dortek',scope:'global',countries:[],visible:true,revision:4})).status,200);assert.deepEqual((await get('CA')).nameOnlyVisible,['dortek']);
 const stored=JSON.parse(sqlite.prepare("select rule_json from public_supplier_visibility where brand_id='dortek'").get().rule_json);assert.equal(stored.defaultVisible,false);assert.equal(stored.sourceEnabled,true);assert.deepEqual(stored.priceAcknowledgements,['dortek-online-store']);
 assert.equal(sqlite.prepare("select count(*) n from public_supplier_visibility_audit where brand_id='dortek'").get().n,5);
 const priceId='abcdef012345abcdef01';assert.equal((await post({id:'variodor',priceAck:priceId,revision:0})).status,200);
 const j=await get();assert.equal(j.visible.includes('variodor'),true);assert.equal(j.sourceVisible.includes('variodor'),true);assert.equal(Object.hasOwn(j,'priceAcknowledgements'),false);
});
