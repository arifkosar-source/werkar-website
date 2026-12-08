// Stage 4 project API; mount only behind authenticated admin routing.
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const classifications = new Map([
 ["residential_low_rise", "residential"], ["residential_multi_unit", "residential"],
 ["commercial_retail", "commercial"], ["institutional_assembly", "other"],
 ["industrial_warehouse", "industrial"], ["infrastructure_civil", "other"],
 ["renovation_tenant_improvement", "other"]
]);
export async function projectApi(request,env,actorId){
 if(!actorId)return reply({error:"Unauthorized"},401);
 if(!env.DB)return reply({error:"Database unavailable"},503);
 const path=new URL(request.url).pathname;
 if(path!=="/api/admin/projects")return reply({error:"Not found"},404);
 if(request.method==="GET"){
 const rows=await env.DB.prepare("SELECT projects.*, (SELECT json_extract(details_json, '$.project_classification') FROM project_events WHERE project_id=projects.id AND action='created' ORDER BY created_at, id LIMIT 1) AS project_classification, (SELECT json_extract(details_json, '$.owner_reference') FROM project_events WHERE project_id=projects.id AND action='created' ORDER BY created_at, id LIMIT 1) AS owner_reference FROM projects ORDER BY created_at DESC LIMIT 500").all();
 return reply({projects:rows.results||[]});
 }
 if(request.method!=="POST")return reply({error:"Method not allowed"},405);
 let b;try{b=await request.json()}catch{return reply({error:"Invalid JSON"},400)}
 if(!b||typeof b!=="object"||Array.isArray(b))return reply({error:"Invalid payload"},400);
 const keys=["code","name","country_code","city","project_type","base_currency","responsible"];
 // Keep explicit codes for existing API clients. The panel leaves this field unset.
 if(b.code!==undefined&&typeof b.code!=="string")return reply({error:"Invalid project code"},400);
 const code=b.code?.trim()||"WRK-"+crypto.randomUUID().replaceAll("-","").toUpperCase();
 if(b.owner_reference!==undefined&&(typeof b.owner_reference!=="string"||b.owner_reference.trim().length>120))return reply({error:"Invalid owner reference"},400);
 const limits=[40,200,2,180,30,3,160];
 const v=keys.map(k=>k==="code"?code:typeof b[k]==="string"?b[k].trim():"");
 if(v.some((s,i)=>!s||s.length>limits[i])||!/^[A-Z]{2}$/.test(v[2])||!/^[A-Z]{3}$/.test(v[5])||!["residential","commercial","industrial","other"].includes(v[4]))return reply({error:"Invalid required fields"},400);
 const classification=b.project_classification;
 if(classification!==undefined&&classifications.get(classification)!==v[4])return reply({error:"Invalid project classification"},400);
 const details=JSON.stringify({project_classification:classification,owner_reference:b.owner_reference?.trim()||undefined});
 const id=crypto.randomUUID();
 try{
 await env.DB.batch([
 env.DB.prepare("INSERT INTO projects(id,code,name,country_code,city,project_type,base_currency,responsible) VALUES(?,?,?,?,?,?,?,?)").bind(id,...v),
 env.DB.prepare("INSERT INTO project_events(id,project_id,actor_id,action,details_json) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),id,actorId,"created",details)
 ]);
 }catch(e){if(String(e).includes("UNIQUE constraint failed: projects.code"))return reply({error:"Duplicate project code"},409);throw e}
 return reply({id,code,status:"draft"},201);
}
