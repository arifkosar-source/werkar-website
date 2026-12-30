// Project administration routes. Mount only behind authenticated admin routing.
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const classifications=new Map([["residential_low_rise","residential"],["residential_multi_unit","residential"],["commercial_retail","commercial"],["institutional_assembly","other"],["industrial_warehouse","industrial"],["infrastructure_civil","other"],["renovation_tenant_improvement","other"]]);
const fields={code:40,name:200,country_code:2,city:180,project_type:30,base_currency:3,responsible:160};
const statusSql="COALESCE(lifecycle.status, projects.status)";
function validFields(body){
 const values={};for(const [key,limit] of Object.entries(fields)){if(body[key]!==undefined){if(typeof body[key]!=="string")return null;values[key]=body[key].trim();if(!values[key]||values[key].length>limit)return null}}
 if(values.country_code&&!/^[A-Z]{2}$/.test(values.country_code))return null;
 if(values.base_currency&&!/^[A-Z]{3}$/.test(values.base_currency))return null;
 if(values.project_type&&!['residential','commercial','industrial','other'].includes(values.project_type))return null;
 if(body.project_classification!==undefined&&classifications.get(body.project_classification)!==(values.project_type||body.project_type))return null;
 return values;
}
async function bodyJson(request){try{const body=await request.json();return body&&typeof body==='object'&&!Array.isArray(body)?body:null}catch{return null}}
async function getProject(env,id){return env.DB.prepare(`SELECT projects.id,projects.code,projects.name,projects.country_code,projects.city,projects.project_type,projects.base_currency,projects.responsible,${statusSql} AS status,projects.created_at,projects.updated_at,projects.version,(SELECT json_extract(details_json,'$.project_classification') FROM project_events WHERE project_id=projects.id AND action='created' ORDER BY created_at,id LIMIT 1) AS project_classification FROM projects LEFT JOIN project_lifecycle_state lifecycle ON lifecycle.project_id=projects.id WHERE projects.id=?`).bind(id).first()}
export async function projectApi(request,env,actorId){
 if(!actorId)return reply({error:'Unauthorized'},401);if(!env.DB)return reply({error:'Database unavailable'},503);
 const path=new URL(request.url).pathname,match=path.match(/^\/api\/admin\/projects\/([^/]+)(?:\/(history|impact))?$/);
 if(path==='/api/admin/projects'){
  if(request.method==='GET'){const rows=await env.DB.prepare(`SELECT projects.id,projects.code,projects.name,projects.country_code,projects.city,projects.project_type,projects.base_currency,projects.responsible,${statusSql} AS status,projects.created_at,projects.updated_at,projects.version,(SELECT json_extract(details_json,'$.project_classification') FROM project_events WHERE project_id=projects.id AND action='created' ORDER BY created_at,id LIMIT 1) AS project_classification FROM projects LEFT JOIN project_lifecycle_state lifecycle ON lifecycle.project_id=projects.id ORDER BY projects.created_at DESC LIMIT 500`).all();return reply({projects:rows.results||[]})}
  if(request.method!=='POST')return reply({error:'Method not allowed'},405);
  const body=await bodyJson(request);if(!body)return reply({error:'Invalid JSON or payload'},400);const values=validFields(body);
  if(!values||Object.keys(values).length!==Object.keys(fields).length)return reply({error:'Invalid required fields'},400);
  const details=body.project_classification===undefined?'{}':JSON.stringify({project_classification:body.project_classification}),id=crypto.randomUUID();
  try{await env.DB.batch([env.DB.prepare('INSERT INTO projects(id,code,name,country_code,city,project_type,base_currency,responsible) VALUES(?,?,?,?,?,?,?,?)').bind(id,...Object.keys(fields).map(k=>values[k])),env.DB.prepare('INSERT INTO project_events(id,project_id,actor_id,action,details_json) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),id,actorId,'created',details)])}catch(e){if(String(e).includes('UNIQUE constraint failed: projects.code'))return reply({error:'Duplicate project code'},409);throw e}
  return reply({id,status:'draft'},201);
 }
 if(!match)return reply({error:'Not found'},404);const id=decodeURIComponent(match[1]),sub=match[2];
 if(sub==='history'){
  if(request.method!=='GET')return reply({error:'Method not allowed'},405);
  const result=await env.DB.prepare('SELECT e.id,e.action,e.reason,e.old_values_json,e.new_values_json,e.created_at,e.actor_id,u.display_name FROM project_change_events e LEFT JOIN management_users u ON u.id=e.actor_id WHERE e.project_id=? ORDER BY e.created_at DESC,e.id DESC LIMIT 200').bind(id).all();
  if(!result.results?.length&&!await getProject(env,id))return reply({error:'Project not found'},404);
  return reply({items:result.results||[]});
 }
 if(sub==='impact'){
  if(request.method!=='GET')return reply({error:'Method not allowed'},405);if(!await getProject(env,id))return reply({error:'Project not found'},404);
  const counts=await env.DB.prepare(`SELECT (SELECT COUNT(*) FROM project_products WHERE project_id=?) AS products,(SELECT COUNT(*) FROM quotations WHERE project_id=?) AS quotations,(SELECT COUNT(*) FROM quotations q JOIN purchase_orders o ON o.quotation_id=q.id WHERE q.project_id=?) AS orders,(SELECT COUNT(*) FROM cost_entries WHERE project_id=?) AS financial_records,(SELECT COUNT(*) FROM (SELECT q.supplier_id FROM quotations q WHERE q.project_id=? UNION SELECT sp.supplier_id FROM project_products pp JOIN supplier_products sp ON sp.product_id=pp.product_id WHERE pp.project_id=?)) AS suppliers`).bind(id,id,id,id,id,id).first();return reply({counts});
 }
 if(request.method!=='POST')return reply({error:'Method not allowed'},405);const body=await bodyJson(request);if(!body)return reply({error:'Invalid JSON or payload'},400);
 const reason=typeof body.reason==='string'?body.reason.trim():'';if(!reason||reason.length>2000)return reply({error:'A change reason is required'},400);
 const project=await getProject(env,id);if(!project)return reply({error:'Project not found'},404);
 const action=body.action;if(!['update','activate','deactivate','cancel','archive','restore'].includes(action))return reply({error:'Invalid project action'},400);
 if(action==='activate'&&['active','cancelled','archived','completed'].includes(project.status))return reply({error:'Project cannot be activated from its current status'},409);
 if(action==='deactivate'&&['inactive','cancelled','archived'].includes(project.status))return reply({error:'Project cannot be deactivated from its current status'},409);
 if(action==='cancel'&&['cancelled','archived'].includes(project.status))return reply({error:'Project cannot be cancelled from its current status'},409);
 const old={code:project.code,name:project.name,country_code:project.country_code,city:project.city,project_type:project.project_type,base_currency:project.base_currency,responsible:project.responsible,status:project.status};
 let next={...old},eventAction=action==='update'?'updated':({activate:'activated',deactivate:'deactivated',cancel:'cancelled',archive:'archived',restore:'restored'})[action];
 if(action==='update'){const values=validFields(body);if(!values||!Object.keys(values).length)return reply({error:'Invalid project fields'},400);next={...old,...values}}
 else if(action==='activate')next.status='active';else if(action==='deactivate')next.status='inactive';else if(action==='cancel')next.status='cancelled';else if(action==='archive')next.status='archived';else {if(old.status!=='archived')return reply({error:'Only archived projects can be restored'},409);const prior=await env.DB.prepare('SELECT previous_status FROM project_lifecycle_state WHERE project_id=?').bind(id).first();next.status=prior?.previous_status||'draft'}
 if(action==='archive'&&old.status==='archived')return reply({error:'Project is already archived'},409);
 const updates=Object.keys(fields).filter(key=>next[key]!==old[key]),eventId=crypto.randomUUID();
 const state=action==='update'?null:action==='activate'?{status:'active',previous:old.status}:action==='deactivate'?{status:'inactive',previous:old.status}:action==='cancel'?{status:'cancelled',previous:old.status}:action==='archive'?{status:'archived',previous:old.status}:{status:next.status,previous:next.status};
 const setSql=updates.length?updates.map(key=>`${key}=?`).join(',')+',':'';
 const setArgs=updates.map(key=>next[key]);
 // D1 batch is one transaction. Claim this exact revision by inserting a
 // unique audit event first; every subsequent write requires that event.
 // A stale revision inserts nothing, so 409 cannot change the project or audit.
 // If any subsequent statement fails, D1 rolls back the entire batch.
 const eventGuard='EXISTS(SELECT 1 FROM project_change_events WHERE id=? AND project_id=?)';
 const audit=env.DB.prepare(`INSERT INTO project_change_events(id,project_id,actor_id,action,reason,old_values_json,new_values_json) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM projects WHERE id=? AND version=?)`).bind(eventId,id,actorId,eventAction,reason,JSON.stringify(old),JSON.stringify(next),id,project.version);
 const update=env.DB.prepare(`UPDATE projects SET ${setSql}updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),version=version+1 WHERE id=? AND version=? AND ${eventGuard}`).bind(...setArgs,id,project.version,eventId,id);
 const stateSql=state?`INSERT INTO project_lifecycle_state(project_id,status,previous_status,changed_at) SELECT ?,?,?,strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE ${eventGuard} ON CONFLICT(project_id) DO UPDATE SET status=excluded.status,previous_status=excluded.previous_status,changed_at=excluded.changed_at`:null;
 const batch=state?[audit,update,env.DB.prepare(stateSql).bind(id,state.status,state.previous,eventId,id)]:[audit,update];const result=await env.DB.batch(batch);if(!result[0]?.meta?.changes)return reply({error:'Project changed; refresh and try again'},409);
 return reply({id,status:next.status,version:project.version+1});
}
