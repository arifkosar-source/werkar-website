/* P4F pending-schema read adapter. It does not create registry records, upload,
 * provide authentication or bind an actual object store. Verified server actor ID
 * only, not a browser-supplied user identity. All reads are project-scoped. */
const id=(v,n=80)=>typeof v==='string'&&v.length>0&&v.length<=n&&v.trim()===v&&!/[\x00-\x1f\x7f]/.test(v);
const hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const epoch=v=>Number.isSafeInteger(v)&&v>0;
const roles=['administrator','project_manager','procurement'];
const assert=(ok,code)=>{if(!ok)throw Error(code)};
const actorSQL=`SELECT a.access_epoch,
 (SELECT json_group_array(role) FROM (SELECT role FROM management_user_roles WHERE user_id=a.user_id AND role IN ('administrator','project_manager','procurement') ORDER BY role)) AS roles_json
 FROM pdf_current_project_access a WHERE a.project_id=? AND a.user_id=?`;
const sourceSQL=`SELECT s.*,a.access_epoch FROM pdf_current_private_source s
 JOIN pdf_current_project_access a ON a.project_id=s.project_id
 WHERE a.user_id=? AND a.access_epoch=? AND s.project_id=? AND s.document_id=?
 AND s.revision=? AND s.kind=? AND s.sha256=? AND s.supplier_id IS ? AND s.quotation_id IS ?`;
function assertActor(a){assert(a?.status==='active'&&id(a.id)&&id(a.projectId)&&epoch(a.accessEpoch)&&Array.isArray(a.roles)&&a.roles.some(r=>roles.includes(r)),'PDF_REGISTRY_AUTHORITY')}
function assertRef(r){assert(id(r?.documentId)&&epoch(r.revision)&&hash(r.sha256)&&['rfq','supplier-quote'].includes(r.kind)&&(r.kind==='rfq'?r.supplierId===null&&r.quotationId===null:id(r.supplierId)&&(r.quotationId===null||id(r.quotationId))),'PDF_REGISTRY_REFERENCE')}
function visible(row,actor){
 if(!row)return null;
 assert(epoch(row.registry_epoch)&&row.access_epoch===actor.accessEpoch&&id(row.object_version,200)&&id(row.object_key,240)&&id(row.storage_version,200),'PDF_REGISTRY_INVALID');
 return {projectId:row.project_id,actorId:actor.id,accessEpoch:row.access_epoch,documentId:row.document_id,kind:row.kind,revision:row.revision,sha256:row.sha256,supplierId:row.supplier_id,quotationId:row.quotation_id,objectVersion:row.object_version,registryEpoch:row.registry_epoch,byteLength:row.byte_length,mime:row.mime,status:'available',authorized:true,private:true,immutable:true,current:true,revoked:false}
}
export function pendingPdfRegistryReader({db,openPrivateVersion}={}){
 assert(typeof db?.prepare==='function'&&typeof openPrivateVersion==='function','PDF_REGISTRY_CONFIG');
 const getActor=async(verifiedUserId,projectId)=>{
  assert(id(verifiedUserId)&&id(projectId),'PDF_REGISTRY_AUTHORITY');
  const r=await db.prepare(actorSQL).bind(projectId,verifiedUserId).first();
  if(!r||!epoch(r.access_epoch))return null;
  const allowed=JSON.parse(r.roles_json);if(!Array.isArray(allowed)||!allowed.length||allowed.some(v=>!roles.includes(v)))return null;
  return {id:verifiedUserId,status:'active',projectId,accessEpoch:r.access_epoch,roles:allowed}
 };
 async function lookupRow(a,r,signal){
  assertActor(a);assertRef(r);assert(!signal?.aborted,'PDF_REGISTRY_ABORTED');
  const row=await db.prepare(sourceSQL).bind(a.id,a.accessEpoch,a.projectId,r.documentId,r.revision,r.kind,r.sha256,r.supplierId,r.quotationId).first();
  assert(!signal?.aborted,'PDF_REGISTRY_ABORTED');return row
 }
 const lookupAuthorizedCurrent=async(a,ref,signal)=>visible(await lookupRow(a,ref,signal),a);
 const openImmutablePrivateObject=async(a,m,signal)=>{
  const current=await lookupRow(a,m,signal),v=visible(current,a);
  assert(v&&['projectId','actorId','accessEpoch','documentId','kind','revision','sha256','supplierId','quotationId','objectVersion','registryEpoch','byteLength'].every(k=>m[k]===v[k]),'PDF_REGISTRY_CHANGED_BEFORE_OPEN');
  // Only the trusted storage adapter sees the opaque private key and storage version.
  const o=await openPrivateVersion({objectKey:current.object_key,storageVersion:current.storage_version,byteLength:v.byteLength,sha256:v.sha256},signal);
  if(!(o?.storageVersion===current.storage_version&&o.byteLength===v.byteLength&&o.stream instanceof ReadableStream&&!signal?.aborted)){
   if(o?.stream instanceof ReadableStream)void o.stream.cancel().catch(()=>{});
   throw Error('PDF_REGISTRY_OBJECT_MISMATCH')
  }
  return {objectVersion:v.objectVersion,byteLength:v.byteLength,stream:o.stream}
 };
 return Object.freeze({getActor,lookupAuthorizedCurrent,openImmutablePrivateObject})
}
