const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});

// The current entitlement is single-user. Keep the account directory read-only;
// multi-user provisioning and role administration remain unavailable until the
// owner explicitly changes the access entitlement and deployment configuration.
export async function usersApi(request,env,user){
 if(user?.status!=="active"||!user.roles?.includes("administrator"))return json({error:"Forbidden"},403);
 if(!env.DB)return json({error:"Database unavailable"},503);
 if(request.method==="GET"){
  const r=await env.DB.prepare("SELECT u.id,u.display_name,u.status,u.created_at,group_concat(r.role) AS roles FROM management_users u LEFT JOIN management_user_roles r ON r.user_id=u.id GROUP BY u.id ORDER BY u.display_name LIMIT 500").all();
  return json({items:r.results||[]});
 }
 if(request.method==="POST"){
  if(request.headers.get("origin")!==new URL(request.url).origin)return json({error:"Invalid origin"},403);
  return json({error:"Single-user access is enabled; account provisioning and role changes are disabled."},403);
 }
 return json({error:"Method not allowed"},405);
}
