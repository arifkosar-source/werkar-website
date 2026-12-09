// Stage 4 project API; mount only behind authenticated admin routing.
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const classifications = new Map([
 ["residential_low_rise", "residential"], ["residential_multi_unit", "residential"],
 ["commercial_retail", "commercial"], ["institutional_assembly", "other"],
 ["industrial_warehouse", "industrial"], ["infrastructure_civil", "other"],
 ["renovation_tenant_improvement", "other"]
]);
export async function projectApi(request,env,actorId,canReadCertificates=false){
 if(!actorId)return reply({error:"Unauthorized"},401);
 if(!env.DB)return reply({error:"Database unavailable"},503);
 const path=new URL(request.url).pathname;
 if(path!=="/api/admin/projects")return reply({error:"Not found"},404);
 if(request.method==="GET"){
 const rows=await env.DB.prepare(`SELECT projects.*,
   (SELECT details_json FROM project_events WHERE project_id=projects.id AND (action='created' OR (action='updated' AND json_extract(details_json,'$.kind')='project_profile'))
    ORDER BY rowid DESC LIMIT 1) AS project_details
   FROM projects ORDER BY created_at DESC LIMIT 500`).all();
 const legacy=new Map();
 if(canReadCertificates){
   const linked=await env.DB.prepare(`SELECT DISTINCT pp.project_id,p.category,c.requirement
     FROM project_products pp JOIN projects pr ON pr.id=pp.project_id
     JOIN products p ON p.id=pp.product_id
     LEFT JOIN product_compliance c ON c.product_id=p.id AND (c.market_country=pr.country_code OR
       (c.market_country='EU' AND pr.country_code IN ('AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE')))
     WHERE pp.project_id IN (SELECT id FROM projects ORDER BY created_at DESC LIMIT 500)
     ORDER BY pp.project_id,p.category,c.requirement`).all();
   for(const row of linked.results||[]){
     if(!legacy.has(row.project_id))legacy.set(row.project_id,{categories:new Set(),requirements:new Map()});
     const item=legacy.get(row.project_id);
     item.categories.add(row.category);
     if(row.requirement){
       const [name,...rest]=row.requirement.split(" — ");
       const description=rest.join(" — ");
       if(name.length<=120&&description.length<=350)item.requirements.set(name,{name,...(description?{description}:{})});
     }
   }
 }
 const projects=(rows.results||[]).map(({project_details,...project})=>{
   const details=JSON.parse(project_details||"{}");
   return {...project,project_classification:details.project_classification??null,
     owner_reference:details.owner_reference??null,certificate_group:details.certificate_group??null,
     certificate_requirements:details.certificate_requirements??(legacy.has(project.id)?[...legacy.get(project.id).requirements.values()].slice(0,30):null),
     linked_product_categories:[...(legacy.get(project.id)?.categories||[])]};
 });
 return reply({projects});
 }
 if(request.method!=="POST")return reply({error:"Method not allowed"},405);
 let b;try{b=await request.json()}catch{return reply({error:"Invalid JSON"},400)}
 if(!b||typeof b!=="object"||Array.isArray(b))return reply({error:"Invalid payload"},400);
 const keys=["code","name","country_code","city","project_type","base_currency","responsible"];
 // Keep explicit codes for existing API clients. The panel leaves this field unset.
 if(b.code!==undefined&&typeof b.code!=="string")return reply({error:"Invalid project code"},400);
 const updating=b.id!==undefined;
 if(updating&&(typeof b.id!=="string"||!b.id.trim()||b.id.length>80||!Number.isSafeInteger(b.version)||b.version<1))
   return reply({error:"Invalid project version"},400);
 const code=updating?"unchanged":b.code?.trim()||"WRK-"+crypto.randomUUID().replaceAll("-","").toUpperCase();
 if(b.owner_reference!==undefined&&(typeof b.owner_reference!=="string"||b.owner_reference.trim().length>120))return reply({error:"Invalid owner reference"},400);
 const limits=[40,200,2,180,30,3,160];
 const v=keys.map(k=>k==="code"?code:typeof b[k]==="string"?b[k].trim():"");
 if(v.some((s,i)=>!s||s.length>limits[i])||!/^[A-Z]{2}$/.test(v[2])||!/^[A-Z]{3}$/.test(v[5])||!["residential","commercial","industrial","other"].includes(v[4]))return reply({error:"Invalid required fields"},400);
 const classification=b.project_classification;
 if(classification!==undefined&&classifications.get(classification)!==v[4])return reply({error:"Invalid project classification"},400);
 const group=b.certificate_group||null;
 if(group!==null&&!["openings","pvc","aluminium"].includes(group))
   return reply({error:"Invalid certificate group"},400);
 const requirements=b.certificate_requirements??null;
 if(requirements!==null&&(!Array.isArray(requirements)||requirements.length>30||requirements.some(item=>
   typeof item?.name!=="string"||!item.name.trim()||item.name.length>120||
   (item.description!==undefined&&(typeof item.description!=="string"||item.description.length>350)))))
   return reply({error:"Invalid certificate requirements"},400);
 const details=JSON.stringify({kind:updating?"project_profile":undefined,project_classification:classification,owner_reference:b.owner_reference?.trim()||undefined,
   certificate_group:group??undefined,certificate_requirements:requirements??undefined});
 if(updating){
   const eventId=crypto.randomUUID();
   const [event]=await env.DB.batch([
     env.DB.prepare(`INSERT INTO project_events(id,project_id,actor_id,action,details_json)
       SELECT ?,id,?,'updated',? FROM projects WHERE id=? AND version=?`).bind(eventId,actorId,details,b.id,b.version),
     env.DB.prepare(`UPDATE projects SET name=?,country_code=?,city=?,project_type=?,base_currency=?,responsible=?,
       updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),version=version+1
       WHERE id=? AND version=? AND EXISTS (SELECT 1 FROM project_events WHERE id=?)`).bind(...v.slice(1),b.id,b.version,eventId)
   ]);
   if(!event.meta?.changes)return reply({error:"Project changed. Reload and try again."},409);
   return reply({id:b.id,version:b.version+1});
 }
 const id=crypto.randomUUID();
 try{
 await env.DB.batch([
 env.DB.prepare("INSERT INTO projects(id,code,name,country_code,city,project_type,base_currency,responsible) VALUES(?,?,?,?,?,?,?,?)").bind(id,...v),
 env.DB.prepare("INSERT INTO project_events(id,project_id,actor_id,action,details_json) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),id,actorId,"created",details)
 ]);
 }catch(e){if(String(e).includes("UNIQUE constraint failed: projects.code"))return reply({error:"Duplicate project code"},409);throw e}
 return reply({id,code,status:"draft"},201);
}
