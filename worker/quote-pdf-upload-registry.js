/* Pending 0031+0032 write adapter; synthetic tests only. Trusted server creates
 * the reservation and verified receipt, never an HTTP/browser payload. */
const assert=(ok,code)=>{if(!ok)throw Error(code)};
const RESERVE=`INSERT INTO pdf_upload_reservations(upload_id,actor_id,project_id,access_epoch,document_id,kind,supplier_id,quotation_id,expected_revision,expected_registry_epoch,object_key,object_version,sha256,byte_length,expires_at)
 VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,CAST(strftime('%s','now') AS INTEGER)+600)`;
const CURRENT=`SELECT u.* FROM pdf_upload_reservations u JOIN pdf_upload_current_guard g ON g.upload_id=u.upload_id
 WHERE u.upload_id=? AND NOT EXISTS(SELECT 1 FROM pdf_upload_receipts r WHERE r.upload_id=u.upload_id)`;
const RECEIPT=`SELECT r.outcome,r.committed_revision,r.verified_sha256,r.verified_byte_length,u.actor_id,u.project_id,u.document_id
 FROM pdf_upload_reservations u JOIN pdf_upload_receipts r ON r.upload_id=u.upload_id WHERE u.upload_id=?`;
const COMMIT=`INSERT INTO pdf_upload_receipts(upload_id,outcome,storage_version,verified_sha256,verified_byte_length,committed_revision) VALUES(?,'committed',?,?,?,?)`;
const ABANDON=`INSERT INTO pdf_upload_receipts(upload_id,outcome) VALUES(?,'abandoned')`;
export function pendingPdfUploadRegistry(db){
 assert(typeof db?.prepare==='function','PDF_UPLOAD_REGISTRY_CONFIG');
 return Object.freeze({
  async reserve(p){await db.prepare(RESERVE).bind(p.uploadId,p.actorId,p.projectId,p.accessEpoch,p.documentId,p.kind,p.supplierId,p.quotationId,p.expectedRevision,p.expectedRegistryEpoch,p.objectKey,p.objectVersion,p.sha256,p.byteLength).run()},
  async current(p){
   const r=await db.prepare(CURRENT).bind(p.uploadId).first();
   return !!r&&[['actor_id','actorId'],['project_id','projectId'],['access_epoch','accessEpoch'],['document_id','documentId'],['kind','kind'],['supplier_id','supplierId'],['quotation_id','quotationId'],['expected_revision','expectedRevision'],['expected_registry_epoch','expectedRegistryEpoch'],['object_key','objectKey'],['object_version','objectVersion'],['sha256','sha256'],['byte_length','byteLength']].every(([a,b])=>r[a]===p[b])
  },
  async commit(p,v){await db.prepare(COMMIT).bind(p.uploadId,v.storageVersion,v.sha256,v.byteLength,p.expectedRevision+1).run()},
  async abandon(p){await db.prepare(ABANDON).bind(p.uploadId).run()},
  async receipt(p){
   const r=await db.prepare(RECEIPT).bind(p.uploadId).first();
   if(!r)return null;
   assert(r.actor_id===p.actorId&&r.project_id===p.projectId&&r.document_id===p.documentId,'PDF_UPLOAD_RECEIPT_IDENTITY');
   return {outcome:r.outcome,revision:r.committed_revision,sha256:r.verified_sha256,byteLength:r.verified_byte_length}
  }
 })
}
