// Authenticated Stage 5 master-data endpoints.
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const schemas={
 product_compliance:{required:{product_id:80,market_country:2,requirement:500},optional:{evidence_url:1000}},
 suppliers:{required:{name:200,country_code:2,city:180},optional:{website:500,contact_name:160,email:254,phone:60}},
 products:{required:{sku:80,name:200,category:120},optional:{model:160,technical_specs:10000,catalogue_url:1000,image_url:1000}}
};
function parseCertificateRequirements(value) {
 if(value===undefined||value==="")return [];
 if(typeof value!=="string"||value.length>12000)return null;
 let items;
 try{items=JSON.parse(value)}catch{return null}
 if(!Array.isArray(items)||items.length>20)return null;
 const names=new Set(),requirements=[];
 for(const item of items){
  const name=typeof item?.name==="string"?item.name.trim():"";
  const description=typeof item?.description==="string"?item.description.trim():"";
  if(!name||name.length>120||description.length>350||
     (item.description!==undefined&&!description)||names.has(name.toLowerCase()))return null;
  names.add(name.toLowerCase());
  requirements.push(description?name+" — "+description:name);
 }
 return requirements;
}
function certificateInsert(db,product,market,requirement,evidence=null){
 return db.prepare("INSERT INTO product_compliance (id,product_id,market_country,requirement,evidence_url) VALUES (?,?,?,?,?)")
  .bind(crypto.randomUUID(),product,market,requirement,evidence);
}

export async function masterDataApi(request,env,actor){
 if(!actor)return json({error:"Unauthorized"},401);
 if(!env.DB)return json({error:"Database unavailable"},503);
 const table=new URL(request.url).pathname.split("/").pop();
 if(!Object.hasOwn(schemas,table))return json({error:"Not found"},404);
 if(request.method==="GET"){
  if(table==="suppliers"){
   const historyId=new URL(request.url).searchParams.get("history");
   if(historyId){
    if(historyId.length>80)return json({error:"Invalid supplier ID"},400);
    const supplier=await env.DB.prepare("SELECT id FROM suppliers WHERE id=?").bind(historyId).first();
    if(!supplier)return json({error:"Supplier not found"},404);
    const history=await env.DB.prepare("SELECT id,supplier_id,actor_id,action,reason,old_values,new_values,created_at FROM supplier_change_history WHERE supplier_id=? ORDER BY created_at DESC,id DESC LIMIT 200").bind(historyId).all();
    return json({items:history.results||[]});
   }
   const rows=await env.DB.prepare("SELECT s.*,a.archived_at FROM suppliers s LEFT JOIN supplier_archives a ON a.supplier_id=s.id ORDER BY s.created_at DESC LIMIT 500").all();
   return json({items:rows.results||[]});
  }
  const r=await env.DB.prepare("SELECT * FROM "+table+" ORDER BY "+(table==="product_compliance"?"id":"created_at")+" DESC LIMIT 500").all();
  return json({items:r.results||[]});
 }
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 let b;try{b=await request.json()}catch{return json({error:"Invalid JSON"},400)}
 if(!b||typeof b!=="object"||Array.isArray(b))return json({error:"Invalid payload"},400);
 if(table==="suppliers"&&["archive","restore"].includes(b.operation)){
  if(typeof b.id!=="string"||!b.id||b.id.length>80)return json({error:"Invalid supplier ID"},400);
  if(typeof b.reason!=="string"||!b.reason.trim()||b.reason.length>500)return json({error:"Change reason required"},400);
  const old=await env.DB.prepare("SELECT * FROM suppliers WHERE id=?").bind(b.id).first();
  if(!old)return json({error:"Supplier not found"},404);
  const archived=await env.DB.prepare("SELECT supplier_id FROM supplier_archives WHERE supplier_id=?").bind(b.id).first();
  if(b.operation==="archive"){
   if(archived)return json({error:"Supplier already archived"},409);
   try{
    await env.DB.batch([
     env.DB.prepare("INSERT INTO supplier_archives(supplier_id,actor_id,reason) VALUES(?,?,?)").bind(b.id,actor,b.reason.trim()),
     env.DB.prepare("INSERT INTO supplier_change_history(id,supplier_id,actor_id,action,reason,old_values,new_values) VALUES(?,?,?,'archive',?,?,?)").bind(crypto.randomUUID(),b.id,actor,b.reason.trim(),JSON.stringify({...old,archived:false}),JSON.stringify({...old,archived:true}))
    ]);
   }catch(e){if(String(e).includes("UNIQUE constraint failed"))return json({error:"Supplier already archived"},409);throw e}
   return json({id:b.id,archived:true});
  }
  if(!archived)return json({error:"Supplier is not archived"},409);
  const [,removed]=await env.DB.batch([
   env.DB.prepare("INSERT INTO supplier_change_history(id,supplier_id,actor_id,action,reason,old_values,new_values) SELECT ?,supplier_id,?,'restore',?,?,? FROM supplier_archives WHERE supplier_id=?").bind(crypto.randomUUID(),actor,b.reason.trim(),JSON.stringify({...old,archived:true}),JSON.stringify({...old,archived:false}),b.id),
   env.DB.prepare("DELETE FROM supplier_archives WHERE supplier_id=?").bind(b.id)
  ]);
  if(!removed.meta?.changes)return json({error:"Supplier is not archived"},409);
  return json({id:b.id,archived:false});
 }
 if(table==="suppliers"&&b.operation==="status"){
  if(typeof b.id!=="string"||!b.id||b.id.length>80)return json({error:"Invalid supplier ID"},400);
  if(!["approved","inactive"].includes(b.status))return json({error:"Invalid supplier status"},400);
  if(typeof b.reason!=="string"||!b.reason.trim()||b.reason.length>500)return json({error:"Change reason required"},400);
  const old=await env.DB.prepare("SELECT * FROM suppliers WHERE id=?").bind(b.id).first();
  if(!old)return json({error:"Supplier not found"},404);
  if(old.status===b.status)return json({error:"Supplier already has requested status"},409);
  const guard="id=? AND status=? AND NOT EXISTS (SELECT 1 FROM supplier_archives WHERE supplier_id=suppliers.id)";
  const history=env.DB.prepare("INSERT INTO supplier_change_history(id,supplier_id,actor_id,action,reason,old_values,new_values) SELECT ?,id,?,?,?,?,? FROM suppliers WHERE "+guard).bind(crypto.randomUUID(),actor,b.status==="approved"?"activate":"deactivate",b.reason.trim(),JSON.stringify(old),JSON.stringify({...old,status:b.status}),b.id,old.status);
  const update=env.DB.prepare("UPDATE suppliers SET status=? WHERE "+guard).bind(b.status,b.id,old.status);
  const result=await env.DB.batch([history,update]);
  if(!result[1].meta?.changes)return json({error:"Supplier archived or changed; refresh and retry"},409);
  return json({id:b.id,status:b.status});
 }
 const certificates=table==="products"||table==="product_compliance"
  ? parseCertificateRequirements(b.certificate_requirements):[];
 if(!certificates)return json({error:"Invalid certificate selection"},400);
 let certificateMarket=b.certificate_market;
 const projectId=b.certificate_project_id;
 if((table==="product_compliance"||(table==="products"&&certificates.length))&&projectId){
  if(typeof projectId!=="string"||projectId.length>80)return json({error:"Invalid project ID"},400);
  const project=await env.DB.prepare("SELECT country_code FROM projects WHERE id=?").bind(projectId).first();
  if(!project)return json({error:"Project not found"},404);
  certificateMarket=project.country_code;
  if(table==="product_compliance")b.market_country=certificateMarket;
 }
 if(table==="products"&&certificates.length&&
   (typeof certificateMarket!=="string"||!/^[A-Z]{2}$/.test(certificateMarket)))
  return json({error:"Invalid country code"},400);
 const schema=schemas[table],fields={...schema.required,...schema.optional},row={};
 for(const [key,max] of Object.entries(fields)){const value=b[key];if(value!=null&&typeof value!=="string")return json({error:"Invalid "+key},400);const s=(value||"").trim();if(s.length>max||(Object.hasOwn(schema.required,key)&&!s&&!(table==="product_compliance"&&key==="requirement"&&certificates.length)))return json({error:"Invalid "+key},400);row[key]=s||null}
 if((table==="suppliers"&&!/^[A-Z]{2}$/.test(row.country_code))||(table==="product_compliance"&&!/^[A-Z]{2}$/.test(row.market_country)))return json({error:"Invalid country code"},400);
 if(row.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email))return json({error:"Invalid email"},400);
 for(const k of ["website","catalogue_url","image_url","evidence_url"]){if(row[k]){try{if(!["https:","http:"].includes(new URL(row[k]).protocol))throw Error()}catch{return json({error:"Invalid "+k},400)}}}
 if(table==="product_compliance"){const product=await env.DB.prepare("SELECT id FROM products WHERE id=?").bind(row.product_id).first();if(!product)return json({error:"Product not found"},404)}
 if(table==="suppliers"&&b.status!==undefined){
  if(!["pending","approved","inactive"].includes(b.status))return json({error:"Invalid supplier status"},400);
  row.status=b.status;
 }
 if(table==="suppliers"&&b.operation==="update"){
  if(typeof b.id!=="string"||!b.id||b.id.length>80)return json({error:"Invalid supplier ID"},400);
  if(typeof b.reason!=="string"||!b.reason.trim()||b.reason.length>500)return json({error:"Change reason required"},400);
  const existing=await env.DB.prepare("SELECT * FROM suppliers WHERE id=?").bind(b.id).first();
  if(!existing)return json({error:"Supplier not found"},404);
  if(row.status!==undefined&&row.status!==existing.status)return json({error:"Use supplier lifecycle operation"},400);
  delete row.status;
  const keys=Object.keys(row), guard=keys.map(k=>k+" IS ?").join(" AND ");
  const values=keys.map(k=>existing[k]??null);
  const history=env.DB.prepare("INSERT INTO supplier_change_history (id,supplier_id,actor_id,action,reason,old_values,new_values) SELECT ?,id,?,'update',?,?,? FROM suppliers WHERE id=? AND status=? AND "+guard+" AND NOT EXISTS (SELECT 1 FROM supplier_archives WHERE supplier_id=suppliers.id)").bind(crypto.randomUUID(),actor,b.reason.trim(),JSON.stringify(existing),JSON.stringify({...existing,...row}),b.id,existing.status,...values);
  const update=env.DB.prepare("UPDATE suppliers SET "+keys.map(k=>k+"=?").join(",")+" WHERE id=? AND status=? AND "+guard+" AND NOT EXISTS (SELECT 1 FROM supplier_archives WHERE supplier_id=suppliers.id)").bind(...Object.values(row),b.id,existing.status,...values);
  const results=await env.DB.batch([history,update]);
  if(!results[1].meta?.changes)return json({error:"Supplier archived or changed; refresh and retry"},409);
  return json({id:b.id,updated:true});
 }
 const id=crypto.randomUUID(),keys=Object.keys(row);
 try{
  if(table==="suppliers"){
   const insert=env.DB.prepare("INSERT INTO suppliers (id,"+keys.join(",")+") VALUES ("+Array(keys.length+1).fill("?").join(",")+")").bind(id,...Object.values(row));
   const history=env.DB.prepare("INSERT INTO supplier_change_history(id,supplier_id,actor_id,action,reason,old_values,new_values) SELECT ?,id,?,'create','Supplier created',NULL,? FROM suppliers WHERE id=?").bind(crypto.randomUUID(),actor,JSON.stringify(row),id);
   await env.DB.batch([insert,history]);
   return json({id},201);
  }
  if(table==="product_compliance"&&certificates.length){
   const requirements=new Set([...certificates,...(row.requirement?[row.requirement]:[])]);
   const statements=[...requirements].map(requirement=>certificateInsert(env.DB,row.product_id,row.market_country,requirement,row.evidence_url));
   await env.DB.batch(statements);
   return json({count:statements.length},201);
  }
  const insert=env.DB.prepare("INSERT INTO "+table+" (id,"+keys.join(",")+") VALUES ("+Array(keys.length+1).fill("?").join(",")+")").bind(id,...Object.values(row));
  if(table==="products"&&certificates.length){
   await env.DB.batch([insert,...certificates.map(requirement=>certificateInsert(env.DB,id,certificateMarket,requirement))]);
  }else await insert.run();
 }catch(e){if(String(e).includes("UNIQUE constraint failed"))return json({error:"Duplicate record"},409);throw e}
 return json({id},201);
}
