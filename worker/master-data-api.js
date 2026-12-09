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
 if(request.method==="GET"){const r=await env.DB.prepare("SELECT * FROM "+table+" ORDER BY "+(table==="product_compliance"?"id":"created_at")+" DESC LIMIT 500").all();return json({items:r.results||[]})}
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 let b;try{b=await request.json()}catch{return json({error:"Invalid JSON"},400)}
 if(!b||typeof b!=="object"||Array.isArray(b))return json({error:"Invalid payload"},400);
 const certificates=table==="products"||table==="product_compliance"
  ? parseCertificateRequirements(b.certificate_requirements):[];
 if(!certificates)return json({error:"Invalid certificate selection"},400);
 let certificateMarket=b.certificate_market;
 const projectId=b.certificate_project_id;
 if((table==="product_compliance"||table==="products")&&projectId){
  if(typeof projectId!=="string"||projectId.length>80)return json({error:"Invalid project ID"},400);
  const project=await env.DB.prepare("SELECT country_code FROM projects WHERE id=?").bind(projectId).first();
  if(!project)return json({error:"Project not found"},404);
  certificateMarket=project.country_code;
  if(table==="product_compliance"){
   b.market_country=certificateMarket;
   const link=await env.DB.prepare("SELECT product_id FROM project_products WHERE project_id=? AND product_id=?").bind(projectId,b.product_id??"").first();
   if(!link)return json({error:"Product is not linked to this project"},400);
  }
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
 const id=crypto.randomUUID(),keys=Object.keys(row);
 const links=[];
 if(table==="products"&&projectId){
   if(!Number.isFinite(b.project_quantity)||b.project_quantity<=0||typeof b.project_unit!=="string"||!b.project_unit.trim()||b.project_unit.length>40)
     return json({error:"Invalid quantity or unit"},400);
   links.push(env.DB.prepare("INSERT INTO project_products(project_id,product_id,quantity,unit) VALUES(?,?,?,?)")
     .bind(projectId,id,b.project_quantity,b.project_unit.trim()));
 }
 if(table==="suppliers"&&b.project_id){
   if(typeof b.project_id!=="string"||b.project_id.length>80||typeof b.project_product_id!=="string"||b.project_product_id.length>80)
     return json({error:"Invalid project product"},400);
   const product=await env.DB.prepare("SELECT product_id FROM project_products WHERE project_id=? AND product_id=?").bind(b.project_id,b.project_product_id).first();
   if(!product)return json({error:"Product is not linked to this project"},400);
   links.push(env.DB.prepare("INSERT INTO supplier_products(supplier_id,product_id) VALUES(?,?)").bind(id,product.product_id));
 }
 try{
  if(table==="product_compliance"&&certificates.length){
   const requirements=new Set([...certificates,...(row.requirement?[row.requirement]:[])]);
   const statements=[...requirements].map(requirement=>certificateInsert(env.DB,row.product_id,row.market_country,requirement,row.evidence_url));
   await env.DB.batch(statements);
   return json({count:statements.length},201);
  }
  const insert=env.DB.prepare("INSERT INTO "+table+" (id,"+keys.join(",")+") VALUES ("+Array(keys.length+1).fill("?").join(",")+")").bind(id,...Object.values(row));
  if(links.length||(table==="products"&&certificates.length)){
   await env.DB.batch([insert,...links,...certificates.map(requirement=>certificateInsert(env.DB,id,certificateMarket,requirement))]);
  }else await insert.run();
 }catch(e){if(String(e).includes("UNIQUE constraint failed"))return json({error:"Duplicate record"},409);throw e}
 return json({id},201);
}
