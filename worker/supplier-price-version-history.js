// P3 review-only domain. No database writes, actual quote or order creation.
// Server-only inputs: original workbook bytes, current verified binding snapshots,
// historical heads/source-row lookups, trusted UTC date and authenticated actor.
import {PRICE_COLUMNS,previewSupplierPrices} from "./supplier-price-list.js";
import {readPriceXlsx} from "./supplier-price-xlsx.js";
import {matchReviewedVariantTuples,variantScopeDigest} from "./supplier-variant-review-core.js";
const plain=v=>v!==null&&typeof v==="object"&&Object.getPrototypeOf(v)===Object.prototype;
const id=v=>typeof v==="string"&&v.length>0&&v.length<=80&&v.trim()===v&&!/[\u0000-\u001f\u007f]/.test(v);
const sha=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const date=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const rev=v=>Number.isSafeInteger(v)&&v>0;
const assert=(ok,code)=>{if(!ok)throw new Error(code)};
const digest=async v=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(v)))),b=>b.toString(16).padStart(2,"0")).join("");
const commercialKeys=PRICE_COLUMNS.slice(6);
const exactRow=r=>plain(r)&&Object.keys(r).length===PRICE_COLUMNS.length&&PRICE_COLUMNS.every(k=>Object.hasOwn(r,k)&&typeof r[k]==="string");
const immutable=v=>{const r=structuredClone(v);function freeze(x){if(x&&typeof x==="object"){Object.values(x).forEach(freeze);Object.freeze(x)}return x}return freeze(r)};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
async function verifyBinding(b,supplierId){
 assert(plain(b)&&b.supplier_id===supplierId&&b.state==="verified"&&b.current===true&&id(b.binding_id)&&id(b.product_id)&&id(b.catalogue_sku)&&rev(b.revision)&&rev(b.relationship_epoch)&&sha(b.scope_sha256)&&sha(b.evidence_sha256)&&plain(b.snapshot)&&sha(b.snapshot_sha256),"VERIFIED_BINDING_REQUIRED");
 const snap=b.snapshot,canonical=JSON.parse(snap.canonical_json),identity=canonical.identity,c=canonical.catalogue,link=canonical.relationship;
 assert(identity.supplier_id===supplierId&&identity.product_id===b.product_id&&identity.supplier_reference===b.supplier_reference&&identity.variant_label===b.variant_label&&c.sku===b.catalogue_sku&&link.revision===b.relationship_epoch&&snap.scope_sha256===b.scope_sha256&&snap.evidence.sha256===b.evidence_sha256&&id(snap.evidence.ref)&&rev(snap.evidence.revision)&&await digest(snap)===b.snapshot_sha256,"BINDING_SNAPSHOT_MISMATCH");
 const rebuilt=await variantScopeDigest(identity,JSON.parse(snap.scope_json),{catalogue:c,link:{supplier_id:supplierId,product_id:b.product_id,available:true,revision:link.revision,reference:link.reference,lifecycle_count:link.lifecycle_count}});
 assert(rebuilt.canonical_json===snap.canonical_json&&rebuilt.scope_json===snap.scope_json&&rebuilt.scope_sha256===snap.scope_sha256,"BINDING_CANONICAL_HASH_MISMATCH");
 return {binding_id:b.binding_id,product_id:b.product_id,supplier_id:supplierId,revision:b.revision,relationship_epoch:b.relationship_epoch,catalogue_sku:b.catalogue_sku,supplier_reference:b.supplier_reference,variant_label:b.variant_label,scope_sha256:b.scope_sha256,evidence_sha256:b.evidence_sha256,snapshot_sha256:b.snapshot_sha256,catalogue:c,evidence:snap.evidence};
}
function validHead(h,supplierId){
 return plain(h)&&h.supplier_id===supplierId&&id(h.binding_id)&&sha(h.version_id)&&rev(h.revision)&&date(h.effective_from)&&sha(h.payload_sha256);
}
// Internal read-only mapping of a trusted parser result. For binary input use
// previewPriceVersionWorkbook, which obtains the SHA and rows from original bytes.
export async function previewParsedPriceVersions({parsed,supplierId,verifiedBindings,heads=[],existingSourceRows=[],asOf}){
 assert(id(supplierId)&&date(asOf)&&parsed?.schema==="werkar-price-workbook-v1"&&sha(parsed.sha256)&&Array.isArray(parsed.rows)&&parsed.rows.length<=2000&&Array.isArray(verifiedBindings)&&verifiedBindings.length<=2000&&Array.isArray(heads)&&heads.length<=2000&&Array.isArray(existingSourceRows)&&existingSourceRows.length<=2000,"INVALID_PRICE_HISTORY_CONTEXT");
 const bindings=await Promise.all(verifiedBindings.map(b=>verifyBinding(b,supplierId)));
 const bindingById=new Map();
 for(const b of bindings){assert(!bindingById.has(b.binding_id),"DUPLICATE_BINDING_ID");bindingById.set(b.binding_id,b)}
 const headById=new Map();
 for(const h of heads){assert(validHead(h,supplierId)&&!headById.has(h.binding_id),"INVALID_PRICE_HEAD");headById.set(h.binding_id,h)}
 const replay=new Map();
 for(const r of existingSourceRows){assert(plain(r)&&r.supplier_id===supplierId&&r.source_sha256===parsed.sha256&&Number.isSafeInteger(r.sheet_row)&&r.sheet_row>=8&&r.sheet_row<=2007&&sha(r.version_id)&&!replay.has(r.sheet_row),"INVALID_SOURCE_ROW_HISTORY");replay.set(r.sheet_row,r.version_id)}
 let previous=7;
 for(const row of parsed.rows){assert(plain(row)&&Number.isSafeInteger(row.sheet_row)&&row.sheet_row>previous&&row.sheet_row<=2007&&exactRow(row.data)&&Array.isArray(row.issues)&&row.issues.length<=21&&row.issues.every(x=>plain(x)&&PRICE_COLUMNS.includes(x.field)&&typeof x.reason==="string"&&x.reason.length<=80),"INVALID_PARSED_ROW");previous=row.sheet_row}
 const priced=parsed.rows.map(r=>r.data.net_unit_price.trim()?r.data:{});
 // Exact supplier ref+variant label+SKU. Different sizes of same SKU are independent;
 // normalized collision is only a hold. Blank prices do not create duplicate price rows.
 const matches=matchReviewedVariantTuples({supplierId,rows:priced,verifiedBindings:bindings});
 const results=[];
 for(const [i,entry] of parsed.rows.entries()){
  const row=entry.data,base={sheet_row:entry.sheet_row,source_sha256:parsed.sha256,source_row:{...row},cell_issues:entry.issues};
  if(replay.has(entry.sheet_row)){results.push({...base,status:"already_recorded",reasons:["SOURCE_ROW_ALREADY_RECORDED"],version_id:replay.get(entry.sheet_row),candidate:null});continue}
  if(!row.net_unit_price.trim()&&!entry.issues.length){results.push({...base,status:"no_price",reasons:["PRICE_NOT_PROVIDED"],candidate:null});continue}
  const reasons=[];
  if(entry.issues.length)reasons.push("WORKBOOK_CELL_REVIEW");
  if(PRICE_COLUMNS.some(k=>row[k]!==row[k].trim()||row[k].length>1000||/[\u0000-\u001f\u007f]/.test(row[k])))reasons.push("INVALID_EXACT_CELL_TEXT");
  const match=matches[i],binding=bindingById.get(match.binding_id);
  if(!binding)reasons.push(match.reason??"EXACT_VARIANT_UNCONFIRMED");
  if(binding){
   // Existing commercial validator reused, but one row at a time after exact
   // tuple matcher to avoid the old SKU-wide duplicate heuristic.
   const c=binding.catalogue,checkDate=date(row.valid_from)&&row.valid_from>asOf?row.valid_from:asOf;
   const check=previewSupplierPrices({supplierId,catalogue:[{sku:c.sku,brand:c.brand,code:c.code,series:c.series}],authorizedLinks:[{supplier_id:supplierId,product_id:binding.product_id,sku:c.sku,supplier_reference:binding.supplier_reference,confirmed_variant_size:binding.variant_label}],rows:[row],asOf:checkDate})[0];
   reasons.push(...check.reasons);
  }
  const effective_from=date(row.valid_from)&&row.valid_from>asOf?row.valid_from:asOf;
  const head=binding?headById.get(binding.binding_id)??null:null;
  if(head&&effective_from<head.effective_from)reasons.push("SCHEDULED_VERSION_CONFLICT");
  if(date(row.valid_until)&&row.valid_until<asOf)reasons.push("EXPIRED_SOURCE_PRICE");
  if(reasons.length){results.push({...base,status:"review",reasons:[...new Set(reasons)],candidate:null});continue}
  const version={schema:"werkar-price-version-v1",supplier_id:supplierId,binding_id:binding.binding_id,product_id:binding.product_id,variant:{revision:binding.revision,relationship_epoch:binding.relationship_epoch,scope_sha256:binding.scope_sha256,evidence_sha256:binding.evidence_sha256,snapshot_sha256:binding.snapshot_sha256,catalogue_sha256:binding.catalogue.catalogue_sha256,evidence_ref:binding.evidence.ref,evidence_revision:binding.evidence.revision},
   source:{sha256:parsed.sha256,sheet:"PriceList",row:entry.sheet_row,original:{...row}},commercial:Object.fromEntries(commercialKeys.map(k=>[k,row[k]])),
   revision:(head?.revision??0)+1,previous_version_id:head?.version_id??null,recorded_as_of:asOf,effective_from};
  const payload_sha256=await digest(version);
  results.push({...base,status:"candidate",reasons:[],candidate:{...version,payload_sha256,version_id:await digest(["werkar-price-version-id-v1",supplierId,binding.binding_id,payload_sha256]),expected_head:head?{version_id:head.version_id,revision:head.revision,payload_sha256:head.payload_sha256,effective_from:head.effective_from}:null}});
 }
 const payload={schema:"werkar-price-version-preview-v1",supplier_id:supplierId,source_sha256:parsed.sha256,as_of:asOf,rows:results,writes_performed:false,eligible_for_order:false};
 return immutable({...payload,preview_sha256:await digest(payload)});
}
export async function previewPriceVersionWorkbook({bytes,...context}){return previewParsedPriceVersions({...context,parsed:await readPriceXlsx(bytes)})}
// Approval requires a separately recomputed trusted preview, exact selected rows,
// active administrator and explicit confirmation. Returns a conditional plan only.
// Future atomic persistence must repeat actor epoch and head/source/variant checks.
export async function preparePriceVersionApproval({previousPreviewSha256,freshPreview,selectedRows,actor,confirmed,reason}){
 assert(sha(previousPreviewSha256)&&freshPreview?.schema==="werkar-price-version-preview-v1"&&freshPreview.preview_sha256===previousPreviewSha256&&freshPreview.writes_performed===false&&freshPreview.eligible_for_order===false&&plain(actor)&&id(actor.id)&&rev(actor.epoch)&&actor.active===true&&Array.isArray(actor.roles)&&actor.roles.includes("administrator")&&confirmed===true&&typeof reason==="string"&&reason.trim()===reason&&reason.length>0&&reason.length<=500&&!/[\u0000-\u001f\u007f]/.test(reason),"PRICE_APPROVAL_REQUIRED");
 const {preview_sha256,...payload}=freshPreview;
 assert(await digest(payload)===preview_sha256,"PREVIEW_DIGEST_CHANGED");
 assert(Array.isArray(selectedRows)&&selectedRows.length>0&&selectedRows.length<=2000&&selectedRows.every(Number.isSafeInteger)&&new Set(selectedRows).size===selectedRows.length,"INVALID_SELECTED_ROWS");
 const selected=[...selectedRows].sort((a,b)=>a-b),versions=selected.map(n=>{
  const item=freshPreview.rows.find(x=>x.sheet_row===n);
  assert(item?.status==="candidate"&&item.candidate,"PRICE_ROW_NOT_ELIGIBLE");return item.candidate;
 });
 assert(new Set(versions.map(v=>v.binding_id)).size===versions.length,"DUPLICATE_SELECTED_VARIANT");
 return immutable({schema:"werkar-price-version-approval-plan-v1",supplier_id:freshPreview.supplier_id,source_sha256:freshPreview.source_sha256,preview_sha256,as_of:freshPreview.as_of,actor_id:actor.id,actor_epoch:actor.epoch,reason,selected_rows:selected,versions,writes_performed:false,eligible_for_order:false});
}
// Read current effective price only from an authorized exact current binding and
// its immutable approved history. A later effective revision that expires/has a
// stale binding NEVER falls back to an older price; return review/none instead.
export async function effectivePriceVersion({supplierId,binding,versions,asOf}){
 assert(id(supplierId)&&plain(binding)&&binding.supplier_id===supplierId&&binding.current===true&&binding.state==="verified"&&id(binding.binding_id)&&rev(binding.revision)&&rev(binding.relationship_epoch)&&sha(binding.snapshot_sha256)&&Array.isArray(versions)&&versions.length<=10000&&date(asOf),"INVALID_PRICE_LOOKUP");
 const history=versions.filter(v=>v.supplier_id===supplierId&&v.binding_id===binding.binding_id);
 let prior=0,previousId=null,priorEffective="",priorRecorded="";
 for(const v of [...history].sort((a,b)=>a.revision-b.revision)){
  assert(v.approved===true&&rev(v.revision)&&v.revision===prior+1&&v.previous_version_id===previousId&&sha(v.version_id)&&date(v.effective_from)&&date(v.recorded_as_of)&&v.effective_from>=v.recorded_as_of&&v.effective_from>=priorEffective&&v.recorded_as_of>=priorRecorded&&date(v.commercial?.valid_from)&&date(v.commercial?.valid_until)&&v.effective_from>=v.commercial.valid_from&&v.effective_from<=v.commercial.valid_until&&plain(v.variant)&&sha(v.payload_sha256),"INVALID_PRICE_HISTORY");
  const canonical=Object.fromEntries(["schema","supplier_id","binding_id","product_id","variant","source","commercial","revision","previous_version_id","recorded_as_of","effective_from"].map(k=>[k,v[k]]));
  assert(v.schema==="werkar-price-version-v1"&&await digest(canonical)===v.payload_sha256&&await digest(["werkar-price-version-id-v1",supplierId,v.binding_id,v.payload_sha256])===v.version_id,"PRICE_VERSION_HASH_MISMATCH");
  prior=v.revision;previousId=v.version_id;priorEffective=v.effective_from;priorRecorded=v.recorded_as_of;
 }
 const effective=history.filter(v=>v.recorded_as_of<=asOf&&v.effective_from<=asOf).sort((a,b)=>b.revision-a.revision)[0];
 if(!effective)return {status:"no_effective_price",version:null};
 if(effective.commercial.valid_until<asOf)return {status:"expired",version:null,expired_version_id:effective.version_id};
 if(effective.variant.revision!==binding.revision||effective.variant.relationship_epoch!==binding.relationship_epoch||effective.variant.snapshot_sha256!==binding.snapshot_sha256)return {status:"review",version:null,reason:"VARIANT_REVIEW_CHANGED"};
 return {status:"effective",version:immutable(effective)};
}
