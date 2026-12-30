import {brands,visible,validatedRule,configuredRule,configuredVisible,applyManagementRule,storedManagementRule,validCountry} from './policy.mjs';
const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'};
const json=(data,status=200,extra={})=>new Response(JSON.stringify(data),{status,headers:{...headers,...extra}});
async function body(request){
 const reader=request.body?.getReader(); if(!reader)throw Error('Missing body');
 let n=0, str='',d=new TextDecoder();
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>4096){await reader.cancel();throw Error('Body too large')}str+=d.decode(value,{stream:true});}return JSON.parse(str+d.decode());}finally{reader.releaseLock();}
}
function sourceEnabled(row){return typeof row.raw.sourceEnabled==='boolean'?row.raw.sourceEnabled:brands[row.id].published===true;}
function priceAcknowledgements(row){return Array.isArray(row.raw.priceAcknowledgements)?row.raw.priceAcknowledgements.filter(x=>typeof x==='string'&&(/^[a-f0-9]{20}$/.test(x)||(row.id==='dortek'&&x==='dortek-online-store'))).slice(0,200):[];}
async function load(db){
 const {results}=await db.prepare('SELECT brand_id,rule_json,revision FROM public_supplier_visibility').all();
 if(results.length!==Object.keys(brands).length)throw Error('Missing policy');
 const list=results.map(row=>{
   if(!Object.hasOwn(brands,row.brand_id)||!Number.isSafeInteger(row.revision)||row.revision<0)throw Error('Invalid policy');
   const raw=JSON.parse(row.rule_json);return {id:row.brand_id,revision:row.revision,rule:validatedRule(row.brand_id,raw),raw};
 });
 if(new Set(list.map(x=>x.id)).size!==Object.keys(brands).length)throw Error('Duplicate policy');
 return list;
}
export async function publicationApi(request,db,user){
 const url=new URL(request.url), admin=url.pathname==='/api/admin/supplier-publication';
 if(admin){
   if(!user||!Array.isArray(user.roles)||!user.roles.includes('administrator')||!user.id)return json({error:'Forbidden'},403);
   const release=await db.prepare('SELECT ready FROM public_supplier_publication_release WHERE id=1').first();
   if(release?.ready!==1)return json({error:'Publication integration not active'},503);
   if(request.method==='GET')return json({suppliers:(await load(db)).map(r=>({id:r.id,revision:r.revision,rule:configuredRule(r.id,r.raw),label:brands[r.id].label,publicationLocked:false,contentPublicationLocked:r.id!=='dortek'&&!brands[r.id].published,sourceEnabled:sourceEnabled(r),priceAcknowledgements:priceAcknowledgements(r)}))});
   if(request.method!=='POST')return json({error:'Method not allowed'},405);
   if(request.headers.get('Origin')!==url.origin||!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'Invalid origin or type'},403);
   let data;try{data=await body(request);}catch{return json({error:'Invalid request'},400)}
   if(!data||!Object.hasOwn(brands,data.id)||!Number.isSafeInteger(data.revision)||data.revision<0)return json({error:'Invalid request'},400);
   const sourceCommand=Object.keys(data).sort().join(',')==='id,revision,sourceEnabled';
   const priceCommand=Object.keys(data).sort().join(',')==='id,priceAck,revision';
   if(priceCommand?(typeof data.priceAck!=='string'||!(/^[a-f0-9]{20}$/.test(data.priceAck)||(data.id==='dortek'&&data.priceAck==='dortek-online-store'))):sourceCommand?typeof data.sourceEnabled!=='boolean':Object.keys(data).sort().join(',')!=='countries,id,revision,scope,visible')return json({error:'Invalid request'},400);
   const current=(await load(db)).find(x=>x.id===data.id);
   if(current.revision!==data.revision)return json({error:'Publication state changed; reload'},409);
   let rule,stored;try{
     if(priceCommand){rule=configuredRule(data.id,current.raw);const a=[...new Set([...priceAcknowledgements(current),data.priceAck])];if(a.length>200)throw Error('Review limit reached');stored={...current.raw,priceAcknowledgements:a};}
     else if(sourceCommand){rule=configuredRule(data.id,current.raw);stored={...current.raw,sourceEnabled:data.sourceEnabled};}
     else {rule=applyManagementRule(data.id,configuredRule(data.id,current.raw),data);stored={...storedManagementRule(data.id,rule),...(typeof current.raw.sourceEnabled==='boolean'?{sourceEnabled:current.raw.sourceEnabled}:{}),...(priceAcknowledgements(current).length?{priceAcknowledgements:priceAcknowledgements(current)}:{})};}
   }catch(e){return json({error:e.message},400)}
   const actor=String(user.id);if(!actor||actor.length>255)return json({error:'Invalid actor'},403);
   const changed=await db.prepare("UPDATE public_supplier_visibility SET rule_json=?, revision=revision+1, actor=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE brand_id=? AND revision=? RETURNING revision").bind(JSON.stringify(stored),actor,data.id,data.revision).first();
   if(!changed)return json({error:'Publication state changed; reload'},409);
   return json({id:data.id,revision:changed.revision,rule,sourceEnabled:typeof stored.sourceEnabled==='boolean'?stored.sourceEnabled:brands[data.id].published,priceAcknowledgements:priceAcknowledgements({id:data.id,raw:stored})});
 }
 if(url.pathname!=='/api/public/supplier-publication')return json({error:'Not found'},404);
 const origin=request.headers.get('origin');
 const cors={'vary':'Origin','access-control-allow-origin':'https://arifkosar-source.github.io'};
 if(origin&&origin!=='https://arifkosar-source.github.io'&&origin!==url.origin)return json({error:'Invalid origin'},403);
 if(request.method!=='GET')return json({error:'Method not allowed'},405,cors);
 const country=validCountry(request.cf?.country)?request.cf.country:'ZZ';
 try{const rows=await load(db),eligible=rows.filter(r=>visible(r.id,r.rule,country));return json({country,visible:eligible.map(r=>r.id),sourceVisible:eligible.filter(sourceEnabled).map(r=>r.id),nameOnlyVisible:rows.filter(r=>r.id==='dortek'&&configuredVisible(r.id,r.raw,country)).map(r=>r.id)},200,cors)}catch{return json({error:'Publication policy temporarily unavailable'},503,cors)}
}
