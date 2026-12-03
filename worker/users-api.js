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
 if(request.headers.get("origin")!==new URL(request.url).origin)return json({error:"Invalid origin"},403);
 let b;try{b=await request.json()}catch{return json({error:"Invalid JSON"},400)}
 if(!b||typeof b.identity_subject!=="string"||!b.identity_subject.trim()||b.identity_subject.length>255||typeof b.display_name!=="string"||!b.display_name.trim()||b.display_name.length>160||!Array.isArray(b.roles)||!b.roles.length||b.roles.some(r=>!roles.has(r)||r==="administrator"))return json({error:"Invalid account or role"},400);
 const id=crypto.randomUUID();
 try{await env.DB.batch([env.DB.prepare("INSERT INTO management_users(id,identity_subject,display_name,status) VALUES(?,?,?,'disabled')").bind(id,b.identity_subject.trim(),b.display_name.trim()),...[...new Set(b.roles)].map(r=>env.DB.prepare("INSERT INTO management_user_roles(user_id,role) VALUES(?,?)").bind(id,r)),env.DB.prepare("INSERT INTO management_access_events(id,user_id,action,resource,outcome) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),user.id,"provision",id,"allowed")])}catch(e){if(String(e).includes("UNIQUE constraint failed"))return json({error:"Account already exists"},409);throw e}
 return json({id,status:"disabled"},201);
}
