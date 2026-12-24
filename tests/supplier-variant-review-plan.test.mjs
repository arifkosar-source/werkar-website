import test from "node:test";
import assert from "node:assert/strict";
import {createVariantReviewPlanner} from "../worker/supplier-variant-review-plan.js";
import {variantCollisionKey} from "../worker/supplier-variant-review-core.js";
const identity={supplier_id:"s1",product_id:"p1",supplier_reference:"00045",variant_label:"900x2100"};
const scope={schema:"werkar-supplier-variant-v1",kind:"configured",category:"window",width_mm:"900",height_mm:"2100",opening:"fixed",finish:"white",glazing:"G1",hardware:"fixed frame"};
const proposal={action:"proposed",binding_id:"b1",expected_revision:0,reason:"Synthetic catalogue evidence",identity,scope,evidence_ref:"e1",successor_id:null};
const action=(name,rev)=>({action:name,binding_id:"b1",expected_revision:rev,reason:"Synthetic explicit review",identity:null,scope:null,evidence_ref:null,successor_id:null});
const admin={id:"session-a"},procurement={id:"session-p"};
async function fixture(){
 let time=1000;
 const state={actors:new Map([[admin.id,{id:"a",active:true,epoch:1,roles:["administrator"]}],[procurement.id,{id:"p",active:true,epoch:1,roles:["procurement"]}]]),bindings:new Map(),slots:new Map(),contexts:new Map(),evidence:new Map(),events:[]};
 for(const product_id of ["p1","p2"]){
  const suffix=product_id.slice(-1),bytes=new TextEncoder().encode("Synthetic private document "+suffix),sha256=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
  state.contexts.set(product_id,{link:{supplier_id:"s1",product_id,available:true,revision:1,lifecycle_count:0,reference:"MODEL-"+suffix,supplier_status:"approved"},catalogue:{product_id,sku:"SYN-"+suffix,brand:"Synthetic",code:"MODEL-"+suffix,series:"Test",category:"window",revision:1,source_sha256:"b".repeat(64)}});
  state.evidence.set("e"+suffix,{ref:"e"+suffix,supplier_id:"s1",product_id,private:true,authorized:true,immutable:true,revision:1,bytes,sha256});
 }
 const adapter={
  loadActor:async s=>structuredClone(state.actors.get(s.id)),
  loadBinding:async(a,id)=>structuredClone(state.bindings.get(id)??null),
  loadContext:async(a,s,p)=>structuredClone(state.contexts.get(p)),
  loadEvidence:async(a,ref,s,p)=>structuredClone(state.evidence.get(ref)),
  loadCollisionSlot:async(a,s,k)=>state.slots.get(s+":"+k)??null
 };
 const challenges=new Map();
 const store={issue:async record=>{const id=crypto.randomUUID();challenges.set(id,record);return id},take:async id=>{const r=challenges.get(id);challenges.delete(id);return r}};
 const planner=createVariantReviewPlanner({adapter,challengeStore:store,now:()=>time,ttlMs:1000});
 // Test-only simulation of the future atomic CAS contract. This is not D1,
 // not exported code, and no real storage or evidence is ever accessed.
 const applySynthetic=(plan,{fail=false}={})=>{
  const pre=plan.preconditions,op=plan.operation,b=state.bindings.get(pre.binding_id),actor=state.actors.get(pre.actor.session_id),slotKey=(op.proposal?.identity??op.review.identity).supplier_id+":"+pre.collision_key;
  if(!actor?.active||actor.id!==pre.actor.actor_id||JSON.stringify([...actor.roles].sort())!==JSON.stringify(pre.actor.roles)||(b?.latest?.revision??0)!==pre.expected_revision||(state.slots.get(slotKey)??null)!==pre.expected_slot||pre.expected_successor_absent&&state.bindings.has(pre.expected_successor_absent))throw Error("CAS_CONFLICT");
  if(pre.relationship){
   const current=state.contexts.get(pre.relationship.product_id),source=state.evidence.get(pre.evidence.ref);
   if(current.link.revision!==pre.relationship.epoch||current.link.reference!==pre.relationship.reference||current.link.supplier_status!==pre.relationship.supplier_status||current.link.lifecycle_count!==pre.relationship.lifecycle_count||current.catalogue.revision!==pre.catalogue.revision||current.catalogue.source_sha256!==pre.catalogue.source_sha256||!source.authorized||source.revision!==pre.evidence.revision||source.sha256!==pre.evidence.sha256)throw Error("CAS_CONFLICT");
  }
  const copy=structuredClone({bindings:state.bindings,slots:state.slots,events:state.events});
  if(op.type==="supersede_closed_binding"){
   copy.bindings.get(op.old_binding_id).current=false;
   copy.bindings.set(op.new_binding_id,{binding_id:op.new_binding_id,current:true,collision_key:pre.collision_key,latest:op.proposal});
   if(fail)throw Error("SYNTHETIC_ROLLBACK");
   copy.events.push(op.event);copy.slots.set(slotKey,op.new_binding_id);
  }else{
   copy.bindings.set(op.binding_id,{binding_id:op.binding_id,current:true,collision_key:pre.collision_key,latest:op.review});
   copy.slots.set(slotKey,op.binding_id);
  }
  Object.assign(state,copy);
 };
 const confirm=async(session,input)=>{
  const {challenge_id}=await planner.preview(session,input);
  return planner.confirm(session,{challenge_id,confirm:true});
 };
 return {state,planner,confirm,applySynthetic,advance:ms=>time+=ms};
}
test("read-only proposal and stored-scope approval, strict input and actor controls",async()=>{
 const f=await fixture();
 const draft=await f.planner.preview(procurement,proposal);
 assert.equal(draft.plan.writes_performed,false);assert.equal(draft.plan.eligible,false);assert.equal(f.state.bindings.size,0);
 assert.ok(Object.isFrozen(draft.plan.operation.review.snapshot));
 await assert.rejects(f.planner.confirm(procurement,{challenge_id:draft.challenge_id,confirm:false}));
 const plan=await f.planner.confirm(procurement,{challenge_id:draft.challenge_id,confirm:true});
 await assert.rejects(f.planner.confirm(procurement,{challenge_id:draft.challenge_id,confirm:true}));
 f.applySynthetic(plan);
 await assert.rejects(f.planner.preview(procurement,action("verified",1)));
 await assert.rejects(f.planner.preview(admin,{...action("verified",1),scope}));
 await assert.rejects(f.planner.preview(admin,{...action("verified",1),actor:{id:"a"}}));
 const v=await f.confirm(admin,action("verified",1));assert.equal(v.operation.review.state,"verified");
 f.applySynthetic(v);
 assert.equal(f.state.bindings.get("b1").latest.revision,2);
});
test("challenge expiry, session binding, access revocation, changed catalogue and link/evidence",async()=>{
 const f=await fixture();
 let p=await f.planner.preview(procurement,proposal);f.advance(1000);
 await assert.rejects(f.planner.confirm(procurement,{challenge_id:p.challenge_id,confirm:true}));
 p=await f.planner.preview(procurement,proposal);await assert.rejects(f.planner.confirm(admin,{challenge_id:p.challenge_id,confirm:true}));
 p=await f.planner.preview(procurement,proposal);f.state.actors.get(procurement.id).active=false;
 await assert.rejects(f.planner.confirm(procurement,{challenge_id:p.challenge_id,confirm:true}));f.state.actors.get(procurement.id).active=true;
 for(const mutate of [
  ()=>f.state.contexts.get("p1").catalogue.revision++,
  ()=>f.state.contexts.get("p1").catalogue.source_sha256="a".repeat(64),
  ()=>f.state.contexts.get("p1").link.revision++,
  ()=>f.state.evidence.get("e1").revision++,
  ()=>f.state.evidence.get("e1").authorized=false
 ]){
  p=await f.planner.preview(procurement,proposal);mutate();
  await assert.rejects(f.planner.confirm(procurement,{challenge_id:p.challenge_id,confirm:true}));
 }
 assert.equal(f.state.bindings.size,0);
});
test("competing plans CAS, supersession rollback and successor remains proposed",async()=>{
 const f=await fixture(),p1=await f.confirm(procurement,proposal),p2=await f.confirm(procurement,proposal);
 f.applySynthetic(p1);assert.throws(()=>f.applySynthetic(p2),/CAS_CONFLICT/);
 const v=await f.confirm(admin,action("verified",1));f.applySynthetic(v);
 // Closing the old binding works even if its document becomes unavailable.
 f.state.evidence.get("e1").authorized=false;
 f.applySynthetic(await f.confirm(admin,action("revoked",2)));
 const fix={...proposal,action:"supersede",expected_revision:3,successor_id:"b2",identity:{...identity,product_id:"p2"},evidence_ref:"e2"};
 const plan=await f.confirm(admin,fix);
 assert.equal(plan.operation.proposal.state,"proposed");assert.equal(plan.eligible,false);
 assert.throws(()=>f.applySynthetic(plan,{fail:true}),/ROLLBACK/);
 assert.equal(f.state.bindings.has("b2"),false);assert.equal(f.state.bindings.get("b1").current,true);assert.equal(f.state.events.length,0);
 f.applySynthetic(plan);assert.equal(f.state.bindings.get("b1").current,false);assert.equal(f.state.bindings.get("b2").latest.state,"proposed");assert.equal(f.state.events.length,1);
 assert.throws(()=>f.applySynthetic(plan),/CAS_CONFLICT/);
 await assert.rejects(f.planner.preview(admin,action("proposed",3)));
});
test("post-confirmation drift still needs final transactional CAS",async()=>{
 const f=await fixture(),plan=await f.confirm(procurement,proposal);
 f.state.contexts.get("p1").link.revision++;
 assert.throws(()=>f.applySynthetic(plan),/CAS_CONFLICT/);assert.equal(f.state.bindings.size,0);
 const plan2=await f.confirm(procurement,proposal);
 f.state.evidence.get("e1").authorized=false;
 assert.throws(()=>f.applySynthetic(plan2),/CAS_CONFLICT/);
});
