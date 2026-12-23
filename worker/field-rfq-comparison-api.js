import {permits} from './access-policy.js';
import {compareRfq} from './field-rfq-comparison.js';
import {quotationSnapshot} from './quotation-snapshot.js';
const path='/api/admin/field_rfq_comparison';
const id=v=>typeof v==='string'&&v.trim()===v&&v.length>=1&&v.length<=80&&!/[\x00-\x1f\x7f]/.test(v);
const text=(v,n)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=n;
const sha=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,'0')).join('');
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff'}});
const keys=(v,allowed)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>allowed.includes(k));
const flags=['glassSupply','factoryGlazing','siteInstallation','freight','tax'];
const incoterms=['EXW','FCA','CPT','CIP','DAP','DPU','DDP','FAS','FOB','CFR','CIF'];
const permittedStatus=['received','reviewed','accepted'];
class Rejected extends Error{constructor(code,status=400){super(code);this.status=status}}
const reject=(code,status)=>{throw new Rejected(code,status)};
async function readBody(request){
 const reader=request.body?.getReader();if(!reader)reject('Invalid payload');let size=0;const parts=[];for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>128000){await reader.cancel();reject('Payload too large',413)}parts.push(value)}
 const merged=new Uint8Array(size);let offset=0;for(const part of parts){merged.set(part,offset);offset+=part.length}try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(merged))}catch{reject('Invalid payload')}
}
async function snapshotFor(db,projectId,snapshotId){
 const row=await db.prepare('SELECT payload_json,sha256 FROM field_rfq_snapshots WHERE project_id=? AND id=?').bind(projectId,snapshotId).first();
 if(!row)reject('RFQ unavailable',404);
 if(!sha(row.sha256)||await hash(row.payload_json)!==row.sha256)reject('RFQ integrity check failed',500);
 let snapshot;try{snapshot=JSON.parse(row.payload_json)}catch{reject('RFQ integrity check failed',500)}
 if(snapshot?.projectId!==projectId||snapshot.id!==snapshotId||snapshot.schema!=='werkar-rfq-v1')reject('RFQ identity mismatch',500);
 return {snapshot,sha256:row.sha256};
}
/* One statement per quote makes metadata, lines and costs a consistent read.
   Bounded subqueries refuse oversized quotes instead of silently truncating them. */
async function quoteFor(db,projectId,quotationId){
 const data=await db.prepare("SELECT q.*,"+
   "(SELECT json_group_array(json_object('id',id,'quotation_id',quotation_id,'product_id',product_id,'variant_id',variant_id,'quantity_decimal',quantity_decimal,'unit',unit,'unit_price_decimal',unit_price_decimal,'notes',notes)) FROM (SELECT * FROM quotation_lines WHERE quotation_id=q.id ORDER BY id LIMIT 201)) AS _lines,"+
   "(SELECT json_group_array(json_object('id',id,'quotation_id',quotation_id,'cost_type',cost_type,'amount_decimal',amount_decimal,'currency',currency,'included_in_price',included_in_price,'notes',notes)) FROM (SELECT * FROM quotation_costs WHERE quotation_id=q.id ORDER BY id LIMIT 201)) AS _costs"+
   " FROM quotations q WHERE q.project_id=? AND q.id=?").bind(projectId,quotationId).first();
 if(!data)reject('Quotation unavailable',404);
 const {_lines,_costs,...quote}=data,lines=JSON.parse(_lines),costs=JSON.parse(_costs);
 if(lines.length>200||costs.length>200)reject('Quotation exceeds preview limit',422);
 return {quote,lines,costs,quoteHash:await quotationSnapshot(quote,lines,costs)};
}
const visibleQuote=({quote,lines,costs,quoteHash})=>({quotationId:quote.id,supplierId:quote.supplier_id,reference:quote.reference,currency:quote.currency,quoteDate:quote.quote_date,validUntil:quote.valid_until,status:quote.status,incoterm:quote.incoterm,namedPlace:quote.named_place,quoteHash,
 lines:lines.map(({id,product_id,variant_id,quantity_decimal,unit,unit_price_decimal})=>({id,product_id,variant_id,quantity_decimal,unit,unit_price_decimal})),costs:costs.map(({id,cost_type,amount_decimal,currency,included_in_price})=>({id,cost_type,amount_decimal,currency,included_in_price}))});
function mappedReply(bundle,mapping,frozen,projectId){
 const {quote,lines,quoteHash}=bundle;if(quoteHash!==mapping.quoteHash)reject('Quotation changed; reload before comparing',409);
 if(!permittedStatus.includes(quote.status))reject('Quotation status not eligible for comparison',409);
 const seen=new Set(),byId=new Map(lines.map(l=>[l.id,l]));
 const mapped=mapping.lines.map(l=>{
  if(!keys(l,['pos','lineId','mode',...flags,'technicalMatch','evidenceRef'])||!id(l.pos)||!id(l.lineId)||!['supply','installed'].includes(l.mode)||!flags.every(f=>['include','exclude','unknown'].includes(l[f]))||!['confirmed-by-supplier','unconfirmed'].includes(l.technicalMatch)||(l.technicalMatch==='confirmed-by-supplier'&&!text(l.evidenceRef,200))||(l.evidenceRef!==undefined&&!text(l.evidenceRef,200)))reject('Invalid response mapping');
  if(seen.has(l.lineId))reject('Quotation line mapped more than once');seen.add(l.lineId);
  const source=byId.get(l.lineId);if(!source)reject('Quotation line unavailable',404);
  if(!['pcs','each','adet'].includes(source.unit.trim().toLowerCase())||!/^([1-9]\d{0,2})(\.0{1,6})?$/.test(source.quantity_decimal))reject('Quotation line must have whole-piece quantity',422);
  return {pos:l.pos,mode:l.mode,...Object.fromEntries(flags.map(f=>[f,l[f]])),technicalMatch:l.technicalMatch,qty:Number(source.quantity_decimal),unitPrice:source.unit_price_decimal};
 });
 return {quote:{quotationId:quote.id,supplierId:quote.supplier_id,projectId,rfqId:frozen.snapshot.id,snapshotSha256:frozen.sha256,currency:quote.currency,quoteDate:quote.quote_date,validUntil:quote.valid_until,lines:mapped},unmappedCount:lines.length-seen.size};
}
export async function fieldRfqComparisonApi(request,env,user){
 if(!user)return reply({error:'Unauthorized'},401);
 if(!['GET','POST'].includes(request.method))return reply({error:'Method not allowed'},405);
 if(!id(user.id)||!permits(user,'field_rfq_comparison',request.method))return reply({error:'Forbidden'},403);
 if(!env.DB)return reply({error:'Database unavailable'},503);
 const url=new URL(request.url);if(url.pathname!==path)return reply({error:'Not found'},404);
 if(request.method==='POST'&&request.headers.get('origin')!==url.origin)return reply({error:'Invalid origin'},403);
 const projectId=url.searchParams.get('project_id'),snapshotId=url.searchParams.get('snapshot_id'),quotationId=url.searchParams.get('quotation_id');
 if(!id(projectId)||!id(snapshotId)||(request.method==='GET'?!id(quotationId):quotationId!==null)||[...url.searchParams.keys()].some(k=>!['project_id','snapshot_id','quotation_id'].includes(k))||['project_id','snapshot_id','quotation_id'].some(k=>url.searchParams.getAll(k).length>1))return reply({error:'Invalid identifier'},400);
 try{
  const frozen=await snapshotFor(env.DB,projectId,snapshotId);
  if(request.method==='GET')return reply({projectId,rfqId:snapshotId,snapshotSha256:frozen.sha256,quotation:visibleQuote(await quoteFor(env.DB,projectId,quotationId))});
  const b=await readBody(request);
  if(!keys(b,['snapshotSha256','basis','rates','baseCurrency','comparisonDate','incoterm','namedPlace','responses'])||!sha(b.snapshotSha256)||!incoterms.includes(b.incoterm)||!text(b.namedPlace,200)||!Array.isArray(b.responses)||!b.responses.length||b.responses.length>12)reject('Invalid payload');
  if(b.snapshotSha256!==frozen.sha256)reject('RFQ changed; reload before comparing',409);
  if(!Array.isArray(b.basis)||!b.basis.every(x=>keys(x,['pos','mode',...flags]))||!Array.isArray(b.rates)||!b.rates.every(x=>keys(x,['currency','rate','asOf','source'])))reject('Invalid options');
  const bundles=[],replies=[],ids=new Set();
  for(const mapping of b.responses){
   if(!keys(mapping,['quotationId','quoteHash','lines'])||!id(mapping.quotationId)||!sha(mapping.quoteHash)||ids.has(mapping.quotationId)||!Array.isArray(mapping.lines)||mapping.lines.length>200)reject('Invalid response mapping');ids.add(mapping.quotationId);
   const bundle=await quoteFor(env.DB,projectId,mapping.quotationId),mapped=mappedReply(bundle,mapping,frozen,projectId);bundles.push({bundle,mapping,unmappedCount:mapped.unmappedCount});replies.push(mapped.quote);
  }
  let result;try{result=compareRfq(frozen,replies,{basis:b.basis,rates:b.rates,baseCurrency:b.baseCurrency,comparisonDate:b.comparisonDate})}catch{reject('Invalid comparison basis or response')}
  result.deliveryBasis={incoterm:b.incoterm,namedPlace:b.namedPlace};
  result.suppliers=result.suppliers.map((r,i)=>{
   const {bundle,mapping,unmappedCount}=bundles[i],{quote,costs,quoteHash}=bundle,blockers=[];
   if(quote.incoterm!==b.incoterm||quote.named_place!==b.namedPlace)blockers.push('delivery-basis-mismatch');
   if(unmappedCount)blockers.push('unmapped-quotation-lines');
   // The selected comparison must not silently omit another mapped price alternative.
   const selectedModes=new Map(result.basis.map(x=>[x.pos.toUpperCase(),x.mode]));
   if(mapping.lines.some(l=>selectedModes.get(l.pos.toUpperCase())!==l.mode))blockers.push('alternative-mode-review-required');
   if(costs.length)blockers.push('supplemental-cost-review-required');
   const lineEvidence=mapping.lines.map(({pos,mode,lineId,technicalMatch,evidenceRef})=>({pos,mode,lineId,technicalMatch,evidenceRef:evidenceRef||null}));
   return {...r,quoteHash,reference:quote.reference,status:quote.status,incoterm:quote.incoterm,namedPlace:quote.named_place,unmappedCount,supplementalCostCount:costs.length,blockers,lineEvidence,
    ...(blockers.length?{fullComparable:false,comparable:0,normalizedTotal:null,lines:r.lines.map(l=>({...l,normalizedAmount:null,reason:l.reason||'quotation-level-review-required'}))}:{})};
  });
  return reply(result);
 }catch(e){return e instanceof Rejected?reply({error:e.message},e.status):reply({error:'Comparison unavailable'},500)}
}

