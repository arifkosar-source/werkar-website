import {permits} from './access-policy.js';
const validId=id=>typeof id==='string'&&id.trim()===id&&id.length>=1&&id.length<=80&&!/[\x00-\x1f\x7f]/.test(id);
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff'}});
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(x=>x.toString(16).padStart(2,'0')).join('');
const languages=['tr','en','de','fr'],units=['original','mm','cm','in'];
const writable=['draft','planning','active','on_hold'];
async function readBody(request) {
 const reader=request.body?.getReader();if(!reader)throw Error('body');
 const parts=[];let size=0;for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();throw Error('size')}parts.push(value)}
 const merged=new Uint8Array(size);let offset=0;for(const p of parts){merged.set(p,offset);offset+=p.length}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(merged));
}
export async function fieldRfqApi(request,env,user){
 if(!user)return reply({error:'Unauthorized'},401);
 if(!['GET','POST'].includes(request.method))return reply({error:'Method not allowed'},405);
 if(!validId(user.id)||!permits(user,'field_rfq',request.method))return reply({error:'Forbidden'},403);
 if(!env.DB)return reply({error:'Database unavailable'},503);
 const url=new URL(request.url),id=url.searchParams.get('project_id'),snapshotId=url.searchParams.get('snapshot_id');
 if(url.pathname!=='/api/admin/field_rfq')return reply({error:'Not found'},404);
 if(!validId(id)||(snapshotId!==null&&!validId(snapshotId)))return reply({error:'Invalid identifier'},400);
 if(request.method==='POST'&&request.headers.get('origin')!==url.origin)return reply({error:'Invalid origin'},403);
 const db=env.DB;
 const project=await db.prepare('SELECT p.id,p.code,p.name,COALESCE(s.status,p.status) AS status FROM projects p LEFT JOIN project_lifecycle_state s ON s.project_id=p.id WHERE p.id=?').bind(id).first();
 if(!project)return reply({error:'Project unavailable'},404);
 if(request.method==='GET'){
  if(snapshotId===null){const entries=await db.prepare('SELECT id,survey_revision,actor_id,created_at,sha256 FROM field_rfq_snapshots WHERE project_id=? ORDER BY created_at DESC,id LIMIT 50').bind(id).all();return reply({projectId:id,items:entries.results||[]})}
  const row=await db.prepare('SELECT payload_json,sha256 FROM field_rfq_snapshots WHERE project_id=? AND id=?').bind(id,snapshotId).first();
  if(!row)return reply({error:'RFQ unavailable'},404);
  if(await hash(row.payload_json)!==row.sha256)return reply({error:'Integrity check failed'},500);
  return reply({snapshot:JSON.parse(row.payload_json),sha256:row.sha256});
 }
 if(!writable.includes(project.status))return reply({error:'Project is not writable'},409);
 let body;try{body=await readBody(request)}catch{return reply({error:'Invalid payload'},400)}
 if(snapshotId!==null||!body||Object.keys(body).some(k=>!['projectId','surveyRevision','language','unit'].includes(k))||body.projectId!==id||!Number.isInteger(body.surveyRevision)||body.surveyRevision<1||body.surveyRevision>2147483647||!languages.includes(body.language)||!units.includes(body.unit))return reply({error:'Invalid payload'},400);
 const saved=await db.prepare('SELECT rows_json,created_at FROM field_survey_revisions WHERE project_id=? AND revision=?').bind(id,body.surveyRevision).first();
 if(!saved)return reply({error:'Survey revision unavailable'},404);
 const rows=JSON.parse(saved.rows_json);
 if(!Array.isArray(rows)||!rows.length)return reply({error:'Survey revision is empty'},409);
 const snapshot={schema:'werkar-rfq-v1',id:crypto.randomUUID(),projectId:id,projectCode:project.code,projectName:project.name,surveyRevision:body.surveyRevision,surveyCreatedAt:saved.created_at,actorId:user.id,createdAt:new Date().toISOString(),language:body.language,unit:body.unit,rows};
 const serialized=JSON.stringify(snapshot),digest=await hash(serialized);
 const result=await db.prepare(`INSERT INTO field_rfq_snapshots(id,project_id,survey_revision,actor_id,created_at,payload_json,sha256)
 SELECT ?,p.id,?,?,?,?,? FROM projects p LEFT JOIN project_lifecycle_state s ON s.project_id=p.id
 WHERE p.id=? AND COALESCE(s.status,p.status) IN ('draft','planning','active','on_hold')`).bind(snapshot.id,body.surveyRevision,user.id,snapshot.createdAt,serialized,digest,id).run();
 if(result.meta?.changes!==1)return reply({error:'Project changed; reload before creating'},409);
 return reply({snapshot,sha256:digest},201);
}
