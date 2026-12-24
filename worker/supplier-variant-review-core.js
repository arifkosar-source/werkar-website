// P2D review-only domain model. No API, storage, network, or price approval.
// All context arguments (actor, catalogue, link, evidence metadata, history) must
// be loaded by a future authorized server adapter, never passed through from JSON.
const plain=v=>v!==null&&typeof v==="object"&&Object.getPrototypeOf(v)===Object.prototype;
const exact=(o,keys)=>plain(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
function assert(ok,code){if(!ok)throw new Error(code)}
const str=(s,n=200)=>typeof s==="string"&&s.length>0&&s.length<=n&&s===s.trim()&&!/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(s);
const id=s=>str(s,80);
const sha=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
const rev=n=>Number.isSafeInteger(n)&&n>0;
const count=n=>Number.isSafeInteger(n)&&n>=0;
const mm=s=>typeof s==="string"&&/^(?:0|[1-9]\d{0,6})(?:\.\d{1,6})?$/.test(s)&&/[1-9]/.test(s);
const canonicalMm=s=>s.includes(".")?s.replace(/0+$/,"").replace(/\.$/,""):s;
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
const encoder=new TextEncoder();
const schema="werkar-supplier-variant-v1";
const identityKeys=["supplier_id","product_id","supplier_reference","variant_label"];
const sameIdentity=(a,b)=>exact(a,identityKeys)&&exact(b,identityKeys)&&identityKeys.every(k=>a[k]===b[k]);
export async function catalogueVariantSnapshot(catalogue){
 assert(plain(catalogue)&&id(catalogue.product_id)&&id(catalogue.sku)&&str(catalogue.brand)&&str(catalogue.code)&&str(catalogue.series,500)&&Object.hasOwn(fields,catalogue.category)&&rev(catalogue.revision)&&sha(catalogue.source_sha256),"CATALOGUE_SNAPSHOT_REQUIRED");
 const record={product_id:catalogue.product_id,sku:catalogue.sku,brand:catalogue.brand,code:catalogue.code,series:catalogue.series,category:catalogue.category,revision:catalogue.revision,source_sha256:catalogue.source_sha256};
 return {...record,catalogue_sha256:await hash(encoder.encode(JSON.stringify(["werkar-catalogue-variant-v1",record])))};
}
// Category is a reviewed server classification, not inferred from a model name.
const fields=Object.freeze({
 window:["width_mm","height_mm","opening","finish","glazing","hardware"],
 door:["width_mm","height_mm","opening","finish","glazing","hardware"],
 profile:["length_mm","finish","profile_section"],
 hardware:["finish","configuration"]
});
const unknown=/^(?:unknown|unspecified|n\/?a|tbd|none|belirsiz|bilinmiyor|unbekannt|inconnu)$/iu;
const specified=s=>str(s,500)&&!unknown.test(s);
export function canonicalVariantScope(scope,category){
 assert(plain(scope)&&Object.hasOwn(fields,category)&&scope.category===category&&scope.schema===schema,"INVALID_CATEGORY_OR_SCHEMA");
 if(scope.kind==="fixed_model"){
  // This is a documented positive assertion, not a default for missing dimensions.
  assert(category==="hardware"&&exact(scope,["schema","kind","category","configuration","fixed_model_confirmed"])&&scope.fixed_model_confirmed===true&&specified(scope.configuration),"FIXED_MODEL_NOT_CONFIRMED");
  return {schema,kind:"fixed_model",category,configuration:scope.configuration,fixed_model_confirmed:true};
 }
 const dimensions=fields[category];
 assert(scope.kind==="configured"&&exact(scope,["schema","kind","category",...dimensions]),"INVALID_CONFIGURED_SCOPE");
 const value={schema,kind:"configured",category};
 for(const field of dimensions){
  const v=scope[field];
  assert(field.endsWith("_mm")?mm(v):specified(v),"INCOMPLETE_EXACT_SCOPE");
  value[field]=field.endsWith("_mm")?canonicalMm(v):v;
 }
 return value;
}
export async function variantScopeDigest(identity,scope,context){
 assert(exact(identity,["supplier_id","product_id","supplier_reference","variant_label"])&&id(identity.supplier_id)&&id(identity.product_id)&&str(identity.supplier_reference)&&str(identity.variant_label,500),"INVALID_IDENTITY");
 assert(plain(context)&&plain(context.link)&&plain(context.catalogue)&&context.link.supplier_id===identity.supplier_id&&context.link.product_id===identity.product_id&&context.link.available===true&&rev(context.link.revision)&&count(context.link.lifecycle_count)&&str(context.link.reference)&&id(context.catalogue.sku)&&str(context.catalogue.brand)&&str(context.catalogue.code)&&str(context.catalogue.series,500)&&context.catalogue.product_id===identity.product_id,"RELATIONSHIP_NOT_CURRENT");
 const canonical=canonicalVariantScope(scope,context.catalogue.category);
 const catalogue=await catalogueVariantSnapshot(context.catalogue);
 const body={schema,identity:{supplier_id:identity.supplier_id,product_id:identity.product_id,supplier_reference:identity.supplier_reference,variant_label:identity.variant_label},catalogue,relationship:{revision:context.link.revision,reference:context.link.reference,lifecycle_count:context.link.lifecycle_count},scope:canonical};
 const json=JSON.stringify(body);
 return {scope_json:JSON.stringify(canonical),scope_sha256:await hash(encoder.encode(json)),canonical_json:json};
}
// The loader must obtain the immutable authorized document revision from private
// storage, not from supplied bytes/metadata in a browser request. This confirms
// byte integrity and relationship access ONLY; human review confirms content.
export async function verifyPrivateVariantEvidence({evidenceRef,identity,loadAuthorizedEvidence}){
 assert(id(evidenceRef)&&typeof loadAuthorizedEvidence==="function","EVIDENCE_REQUIRED");
 const item=await loadAuthorizedEvidence(evidenceRef,identity.supplier_id,identity.product_id);
 assert(plain(item)&&item.ref===evidenceRef&&item.supplier_id===identity.supplier_id&&item.product_id===identity.product_id&&item.private===true&&item.authorized===true&&item.immutable===true&&rev(item.revision)&&sha(item.sha256)&&item.bytes instanceof Uint8Array&&item.bytes.byteLength>0&&item.bytes.byteLength<=20*1024*1024,"EVIDENCE_NOT_AUTHORIZED");
 const actual=await hash(item.bytes);
 assert(actual===item.sha256,"EVIDENCE_BYTES_CHANGED");
 return {ref:evidenceRef,revision:item.revision,sha256:actual};
}
const allowedActor=(actor,action)=>plain(actor)&&id(actor.id)&&actor.active===true&&Array.isArray(actor.roles)&&(actor.roles.includes("administrator")||(action==="proposed"&&actor.roles.includes("procurement")));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export async function prepareVariantReview({action,expectedRevision,identity,scope,evidenceRef,reason,actor,context,previous,loadAuthorizedEvidence,confirmed=false}){
 assert(["proposed","verified","rejected","revoked"].includes(action)&&allowedActor(actor,action)&&str(reason,500),"REVIEW_ROLE_OR_REASON_REQUIRED");
 assert(count(expectedRevision)&&expectedRevision===(previous?.revision??0)&&(!previous||sameIdentity(previous.identity,identity)),"REVISION_CONFLICT");
 if(action!=="proposed"){
  assert(confirmed===true&&previous&&((["verified","rejected"].includes(action)&&previous.state==="proposed")||(action==="revoked"&&previous.state==="verified")),"EXPLICIT_REVIEW_REQUIRED");
 }
 // Rejection/revocation must remain available even when documents or links are
 // no longer accessible. They never create eligible matches or alter snapshots.
 let snapshot;
 if(action==="rejected"||action==="revoked")snapshot=previous.snapshot;
 else{
  assert(action!=="verified"||context?.link?.supplier_status==="approved","SUPPLIER_NOT_APPROVED");
  const digest=await variantScopeDigest(identity,scope,context);
  const evidence=await verifyPrivateVariantEvidence({evidenceRef,identity,loadAuthorizedEvidence});
  snapshot={...digest,evidence};
  if(action==="verified")assert(same(previous.snapshot,snapshot),"PROPOSAL_CHANGED");
 }
 assert(snapshot&&(!previous||rev(previous.revision)),"INVALID_PREVIOUS_REVISION");
 return {identity:{...identity},revision:expectedRevision+1,state:action,snapshot,actor_id:actor.id,reason};
}

// Deliberately does not create the successor or make it eligible: it returns
// an atomic transaction plan, to be implemented only with an approved migration.
// The caller must lock both collision-key and relationship revisions and enforce
// the expected review revision and unique current pointer in the same commit.
export function prepareVariantSupersession({actor,confirmed,reason,previous,expectedRevision,newIdentity}){
 assert(allowedActor(actor,"verified")&&confirmed===true&&str(reason,500),"SUPERSESSION_APPROVAL_REQUIRED");
 assert(plain(previous)&&rev(previous.revision)&&previous.revision===expectedRevision&&["rejected","revoked"].includes(previous.state)&&plain(previous.identity),"OLD_BINDING_MUST_BE_CLOSED");
 const old=previous.identity;
 assert(exact(newIdentity,["supplier_id","product_id","supplier_reference","variant_label"])&&id(newIdentity.product_id)&&newIdentity.product_id!==old.product_id&&newIdentity.supplier_id===old.supplier_id&&newIdentity.supplier_reference===old.supplier_reference&&newIdentity.variant_label===old.variant_label,"SUPERSESSION_IDENTITY_MISMATCH");
 return {operation:"supersede_closed_binding",expected_previous_revision:expectedRevision,previous_identity:{...old},successor_identity:{...newIdentity},actor_id:actor.id,reason,successor_state:"proposed",requires_new_evidence:true,eligible:false};
}

// Collision normalization is intentionally conservative, never an equivalence
// test. Keep exact strings and version this key before a migration is approved.
const collisionText=s=>s.normalize("NFKC").toUpperCase().toLowerCase();
export async function variantCollisionKey(reference,label){
 assert(str(reference)&&str(label,500),"INVALID_VARIANT_LABEL");
 return hash(encoder.encode(JSON.stringify(["werkar-variant-collision-v1",collisionText(reference),collisionText(label)])));
}
const exactTuple=(ref,label)=>JSON.stringify([ref,label]);
const holdTuple=(ref,label)=>exactTuple(collisionText(ref),collisionText(label));
// Pure future mapper, disconnected from current price API. verifiedBindings
// must be an authorized, current, evidence-checked server snapshot. Distinct
// variants of the same SKU may match. A normalized collision is a hold only.
export function matchReviewedVariantTuples({supplierId,rows,verifiedBindings}){
 assert(id(supplierId)&&Array.isArray(rows)&&rows.length<=2000&&Array.isArray(verifiedBindings)&&verifiedBindings.length<=2000,"INVALID_VARIANT_MATCH_INPUT");
 const index=new Map(),inputCounts=new Map();
 for(const b of verifiedBindings){
  if(!plain(b)||b.supplier_id!==supplierId)continue;
  assert(id(b.binding_id)&&id(b.product_id)&&id(b.catalogue_sku)&&rev(b.revision)&&rev(b.relationship_epoch)&&sha(b.scope_sha256)&&sha(b.evidence_sha256)&&str(b.supplier_reference)&&str(b.variant_label,500),"INVALID_VERIFIED_BINDING");
  const key=holdTuple(b.supplier_reference,b.variant_label);
  if(!index.has(key))index.set(key,[]);
  index.get(key).push(b);
 }
 for(const row of rows){
  if(!plain(row)||!str(row.supplier_reference)||!str(row.variant_size,500))continue;
  const key=holdTuple(row.supplier_reference,row.variant_size);
  inputCounts.set(key,(inputCounts.get(key)||0)+1);
 }
 return rows.map((row,indexInFile)=>{
  const result={index:indexInFile,status:"review",binding_id:null,revision:null,relationship_epoch:null};
  if(!plain(row)||!id(row.werkar_sku)||!str(row.supplier_reference)||!str(row.variant_size,500))return {...result,reason:"VARIANT_IDENTITY_REQUIRED"};
  const key=holdTuple(row.supplier_reference,row.variant_size);
  if(inputCounts.get(key)>1)return {...result,reason:"DUPLICATE_VARIANT_TUPLE"};
  const matches=index.get(key)||[];
  if(matches.length>1)return {...result,reason:"AMBIGUOUS_VARIANT_TUPLE"};
  const b=matches[0];
  if(!b||exactTuple(b.supplier_reference,b.variant_label)!==exactTuple(row.supplier_reference,row.variant_size)||b.catalogue_sku!==row.werkar_sku)return {...result,reason:"EXACT_VARIANT_UNCONFIRMED"};
  return {...result,status:"variant_match_preview",reason:null,binding_id:b.binding_id,revision:b.revision,relationship_epoch:b.relationship_epoch,product_id:b.product_id,scope_sha256:b.scope_sha256,evidence_sha256:b.evidence_sha256};
 });
}
