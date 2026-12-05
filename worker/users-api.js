const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
const roles=new Set(["administrator","project_manager","procurement","logistics","finance","auditor"]);
export async function usersApi(request,env,user){
 if(user?.status!=="active"||!user.roles?.includes("administrator"))return json({error:"Forbidden"},403);
 if(!env.DB)return json({error:"Database unavailable"},503);
 if(request.method==="GET"){
 const r=await env.DB.prepare("SELECT u.id,u.display_name,u.status,u.created_at,group_concat(r.role) AS roles FROM management_users u LEFT JOIN management_user_roles r ON r.user_id=u.id GROUP BY u.id ORDER BY u.display_name LIMIT 500").all();
 return json({items:r.results||[]});
 }
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 return json({error:"Single-user access is enabled; account provisioning and role changes are disabled."},403);
 /* Multi-user administration is retained for a future entitlement, but is not active in single-user mode.

 if(request.headers.get("origin")!==new URL(request.url).origin)return json({error:"Invalid origin"},403);
 let b;try{b=await request.json()}catch{return json({error:"Invalid JSON"},400)}
 if(b?.action==="set_roles"){
 if(typeof b.id!=="string"||!b.id||b.id.length>80||b.id===user.id||!Array.isArray(b.roles)||!b.roles.length||b.roles.some(r=>!roles.has(r)||r==="administrator"))return json({error:"Invalid role change"},400);
 const target=await env.DB.prepare("SELECT id,status FROM management_users WHERE id=?").bind(b.id).first();
 if(!target)return json({error:"Account not found"},404);
 const assigned=[...new Set(b.roles)];
 const guard="EXISTS(SELECT 1 FROM management_users WHERE id=? AND status='disabled') AND NOT EXISTS(SELECT 1 FROM management_user_roles WHERE user_id=? AND role='administrator')";
 const result=await env.DB.batch([
 env.DB.prepare("DELETE FROM management_user_roles WHERE user_id=? AND "+guard).bind(b.id,b.id,b.id),
 ...assigned.map(role=>env.DB.prepare("INSERT INTO management_user_roles(user_id,role) SELECT ?,? WHERE "+guard).bind(b.id,role,b.id,b.id)),
 env.DB.prepare("INSERT INTO management_access_events(id,user_id,action,resource,outcome) SELECT ?,?,?,?,'allowed' WHERE changes()=1").bind(crypto.randomUUID(),user.id,"set_roles:"+assigned.join(","),b.id)
 ]);
 if(result[1].meta?.changes!==1)return json({error:"Disable normal account before changing roles"},409);
 return json({id:b.id,roles:assigned,status:"disabled"});
 }
 if(b?.action==="set_status"){
 if(typeof b.id!=="string"||b.id.length>80||!["active","disabled"].includes(b.status)||b.id===user.id)return json({error:"Invalid status change"},400);
 const target=await env.DB.prepare("SELECT id FROM management_users WHERE id=?").bind(b.id).first();
 if(!target)return json({error:"Account not found"},404);
 const result=await env.DB.batch([
 env.DB.prepare("UPDATE management_users SET status=? WHERE id=? AND NOT EXISTS(SELECT 1 FROM management_user_roles WHERE user_id=? AND role='administrator')").bind(b.status,b.id,b.id),
 env.DB.prepare("INSERT INTO management_access_events(id,user_id,action,resource,outcome) SELECT ?,?,?,?,'allowed' WHERE changes()=1").bind(crypto.randomUUID(),user.id,"set_status:"+b.status,b.id)
 ]);
 if(result[0].meta?.changes!==1)return json({error:"Protected account"},403);
 return json({id:b.id,status:b.status});
 }
 if(!b||typeof b.identity_subject!=="string"||!b.identity_subject.trim()||b.identity_subject.length>255||typeof b.display_name!=="string"||!b.display_name.trim()||b.display_name.length>160||!Array.isArray(b.roles)||!b.roles.length||b.roles.some(r=>!roles.has(r)||r==="administrator"))return json({error:"Invalid account or role"},400);
 const id=crypto.randomUUID();
 try{await env.DB.batch([env.DB.prepare("INSERT INTO management_users(id,identity_subject,display_name,status) VALUES(?,?,?,'disabled')").bind(id,b.identity_subject.trim(),b.display_name.trim()),...[...new Set(b.roles)].map(r=>env.DB.prepare("INSERT INTO management_user_roles(user_id,role) VALUES(?,?)").bind(id,r)),env.DB.prepare("INSERT INTO management_access_events(id,user_id,action,resource,outcome) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),user.id,"provision",id,"allowed")])}catch(e){if(String(e).includes("UNIQUE constraint failed"))return json({error:"Account already exists"},409);throw e}
 return json({id,status:"disabled"},201);
 */
}
