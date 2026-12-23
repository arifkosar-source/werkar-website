import '../js/field-survey.js';
import {permits} from './access-policy.js';
const core=globalThis.werkarFieldSurvey;
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{
 'content-type':'application/json; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff'
}});
const validId=id=>typeof id==='string'&&id.trim()===id&&id.length>=1&&id.length<=80&&!/[\x00-\x1f\x7f]/.test(id);
const fieldLimits={pos:30,zone:160,series:160,glass:160,finish:160,hardware:160,notes:500};
const enums=['unit','category','basis','type','material','scope','glassSupply','factoryGlazing','siteInstallation','freight'];
const numeric=['width','height','qty'];
const allowedFields=new Set([...Object.keys(fieldLimits),...enums,...numeric]);
function validateRows(value,projectId){
 if(!Array.isArray(value)||value.length>100)throw Error('positions');
 for(const row of value){
  if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(k=>!allowedFields.has(k)))throw Error('position');
  for(const [key,max] of Object.entries(fieldLimits))if(row[key]!==undefined&&(typeof row[key]!=='string'||row[key].length>max))throw Error(key);
  for(const key of enums)if(row[key]!==undefined&&typeof row[key]!=='string')throw Error(key);
  for(const key of numeric){const v=row[key];if(!((typeof v==='number'&&Number.isFinite(v))||(typeof v==='string'&&v.length<=40)))throw Error(key)}
 }
 const rows=core.exportDraft(projectId,value).rows;
 const json=JSON.stringify(rows);if(new TextEncoder().encode(json).length>250000)throw Error('size');
 return json;
}
async function project(db,id){
 return db.prepare(`SELECT p.id,COALESCE(s.status,p.status) AS status
 FROM projects p LEFT JOIN project_lifecycle_state s ON s.project_id=p.id WHERE p.id=?`).bind(id).first();
}
export async function fieldSurveyApi(request,env,user){
 if(!user)return reply({error:'Unauthorized'},401);
 if(!['GET','POST'].includes(request.method))return reply({error:'Method not allowed'},405);
 if(!permits(user,'field_survey',request.method)||!validId(user.id))return reply({error:'Forbidden'},403);
 if(!env.DB)return reply({error:'Database unavailable'},503);
 const url=new URL(request.url);
 if(url.pathname!=='/api/admin/field_survey')return reply({error:'Not found'},404);
 const projectId=url.searchParams.get('project_id');
 if(!validId(projectId))return reply({error:'Invalid project ID'},400);
 if(request.method==='POST'&&request.headers.get('origin')!==url.origin)return reply({error:'Invalid origin'},403);
 const db=env.DB,p=await project(db,projectId);
 if(!p)return reply({error:'Project unavailable'},404);
 if(request.method==='GET'){
   const rev=url.searchParams.get('revision');
   if(rev!==null&&(!/^\d{1,10}$/.test(rev)||+rev<1||+rev>2147483647))return reply({error:'Invalid revision'},400);
   const row=rev===null
     ? await db.prepare('SELECT revision,actor_id,created_at,rows_json FROM field_survey_revisions WHERE project_id=? ORDER BY revision DESC LIMIT 1').bind(projectId).first()
     : await db.prepare('SELECT revision,actor_id,created_at,rows_json FROM field_survey_revisions WHERE project_id=? AND revision=?').bind(projectId,+rev).first();
   if(rev!==null&&!row)return reply({error:'Revision not found'},404);
   const history=await db.prepare('SELECT revision,actor_id,created_at FROM field_survey_revisions WHERE project_id=? ORDER BY revision DESC LIMIT 50').bind(projectId).all();
   return reply({projectId,revision:row?.revision||0,actorId:row?.actor_id||null,createdAt:row?.created_at||null,rows:row?JSON.parse(row.rows_json):[],history:history.results||[]});
 }
 if(!['draft','planning','active','on_hold'].includes(p.status))return reply({error:'Project is not writable'},409);
 // Read with a bounded stream; do not permit unbounded request bodies.
 const reader=request.body?.getReader();if(!reader)return reply({error:'Invalid payload'},400);
 let body;try{
   const chunks=[];let bytes=0;
   while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>300000){await reader.cancel();return reply({error:'Payload too large'},413)}chunks.push(value)}
   const all=new Uint8Array(bytes);let offset=0;for(const c of chunks){all.set(c,offset);offset+=c.byteLength}body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(all));
 }catch{return reply({error:'Invalid JSON'},400)}
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['projectId','expectedRevision','rows'].includes(k))||body.projectId!==projectId||!Number.isSafeInteger(body.expectedRevision)||body.expectedRevision<0||body.expectedRevision>=2147483647)return reply({error:'Invalid payload'},400);
 let rows;try{rows=validateRows(body.rows,projectId)}catch{return reply({error:'Invalid survey positions'},400)}
 const expected=body.expectedRevision;
 // Atomic compare-and-append: concurrent saves cannot silently replace an existing revision.
 const result=await db.prepare(`INSERT INTO field_survey_revisions(project_id,revision,actor_id,rows_json)
 SELECT p.id,?,?,? FROM projects p LEFT JOIN project_lifecycle_state s ON s.project_id=p.id
 WHERE p.id=? AND COALESCE(s.status,p.status) IN ('draft','planning','active','on_hold')
 AND COALESCE((SELECT MAX(revision) FROM field_survey_revisions WHERE project_id=p.id),0)=?
 ON CONFLICT(project_id,revision) DO NOTHING`).bind(expected+1,user.id,rows,projectId,expected).run();
 if(!result.meta?.changes)return reply({error:'Draft changed or project not writable. Reload before saving.'},409);
 return reply({projectId,revision:expected+1},201);
}
