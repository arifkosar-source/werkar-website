// LOCAL SYNTHETIC REVIEW ONLY: deliberately not included in panel/public assets.
import {mountReview} from "./review.js";
import {createVariantReviewPlanner} from "../../../../worker/supplier-variant-review-plan.js";
import {prepareVariantReview,variantCollisionKey,catalogueVariantSnapshot} from "../../../../worker/supplier-variant-review-core.js";
const contexts=new Map(),docs=new Map(),bindings=new Map(),slots=new Map(),fixtures=[],challenges=new Map();
const sessions=Object.fromEntries(["administrator","procurement","finance"].map(role=>[role,{id:"fixture-"+role}]));
const actors=Object.fromEntries(Object.entries(sessions).map(([role,s])=>[s.id,{id:s.id,active:true,epoch:1,roles:[role]}]));
const actor=actors[sessions.administrator.id];
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
const schema="werkar-supplier-variant-v1";
const identity=(s,p,ref,label)=>({supplier_id:s,product_id:p,supplier_reference:ref,variant_label:label});
async function add(suffix,kind,status,supplier_id="SYN-S1"){
 const product_id="SYN-P"+suffix,id="SYN-B"+suffix,ref="000"+suffix;
 const category=kind==="fixed_model"?"hardware":"window";
 const scope=category==="hardware"?{schema,kind,category,configuration:"FIX-01",fixed_model_confirmed:true}:{schema,kind,category,width_mm:"1200",height_mm:"900",opening:"FIX-01",finish:"RAL 9016",glazing:"G-01",hardware:"H-01"};
 const label=category==="hardware"?"FIX-01":"1200 × 900 mm / FIX-01";
 const item=identity(supplier_id,product_id,ref,label);
 const src=new TextEncoder().encode("SYNTHETIC CATALOGUE "+suffix),bytes=new TextEncoder().encode("SYNTHETIC DOCUMENT "+suffix);
 const catalogue={product_id,sku:"WK-SYN-"+suffix,brand:"DEMO",code:"CAT-"+suffix,series:"SYN-SERIES",category,revision:1,source_sha256:await hash(src)};
 const ctx={link:{supplier_id,product_id,available:true,revision:1,lifecycle_count:0,reference:ref,supplier_status:"approved"},catalogue};
 const evidence={ref:"SYN-D"+suffix,supplier_id,product_id,private:true,authorized:true,immutable:true,revision:1,bytes,sha256:await hash(bytes)};
 contexts.set(product_id,ctx);docs.set(evidence.ref,evidence);
 const args={identity:item,scope,evidenceRef:evidence.ref,actor,context:ctx,previous:null,loadAuthorizedEvidence:async r=>docs.get(r),reason:"Synthetic",expectedRevision:0,action:"proposed"};
 let latest=null;
 if(status!=="draft"){
  latest=await prepareVariantReview(args);
  if(status==="verified")latest=await prepareVariantReview({...args,previous:latest,expectedRevision:1,action:"verified",confirmed:true});
  if(status==="closed")latest=await prepareVariantReview({...args,previous:latest,expectedRevision:1,action:"rejected",confirmed:true});
  const key=await variantCollisionKey(ref,label);bindings.set(id,{binding_id:id,current:true,collision_key:key,latest});slots.set(supplier_id+":"+key,id);
 }
 return {id,supplier_id,identity:item,scope,catalogue:await catalogueVariantSnapshot(catalogue),evidence:{ref:evidence.ref,revision:evidence.revision,sha256:evidence.sha256},status,revision:latest?.revision??0,epoch:ctx.link.revision};
}
fixtures.push(await add("1","configured","draft"),await add("2","configured","proposed"),await add("3","fixed_model","verified"),await add("4","configured","closed"),await add("5","configured","draft","SYN-S2"));
const successor=await add("6","configured","draft");
fixtures[3].successor={...successor,identity:{...fixtures[3].identity,product_id:successor.identity.product_id}};
const adapter={
 loadActor:async session=>actors[session.id],
 loadBinding:async (a,id)=>bindings.get(id)??null,
 loadContext:async (a,s,p)=>contexts.get(p),
 loadEvidence:async (a,r,s,p)=>docs.get(r),
 loadCollisionSlot:async(a,s,k)=>slots.get(s+":"+k)??null
};
const store={issue:async record=>{const id=crypto.randomUUID();challenges.set(id,record);return id},take:async id=>{const record=challenges.get(id);challenges.delete(id);return record}};
const planner=createVariantReviewPlanner({adapter,challengeStore:store});
mountReview({fixtures,preview:(role,input)=>planner.preview(sessions[role],input),confirm:(role,input)=>planner.confirm(sessions[role],input)});
// Deliberate mutation-free test seam: browser tests may inject a delayed result
// through the exported UI adapter in an isolated synthetic page, never real API.
