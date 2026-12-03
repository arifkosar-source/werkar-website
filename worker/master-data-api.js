// Authenticated Stage 5 master-data endpoints.
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const schemas={
 product_compliance:{required:{product_id:80,market_country:2,requirement:500},optional:{evidence_url:1000}},
 suppliers:{required:{name:200,country_code:2,city:180},optional:{website:500,contact_name:160,email:254,phone:60}},
 products:{required:{sku:80,name:200,category:120},optional:{model:160,technical_specs:10000,catalogue_url:1000,image_url:1000}}
};
export async function masterDataApi(request,env,actor){
 if(!actor)return json({error:"Unauthorized"},401);
 if(!env.DB)return json({error:"Database unavailable"},503);
 const table=new URL(request.url).pathname.split("/").pop();
 if(!Object.hasOwn(schemas,table))return json({error:"Not found"},404);
 if(request.method==="GET"){const r=await env.DB.prepare("SELECT * FROM "+table+" ORDER BY "+(table==="product_compliance"?"id":"created_at")+" DESC LIMIT 500").all();return json({items:r.results||[]})}
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 let b;try{b=await request.json()}catch{return json({error:"Invalid JSON"},400)}
 if(!b||typeof b!=="object"||Array.isArray(b))return json({error:"Invalid payload"},400);
 const schema=schemas[table],fields={...schema.required,...schema.optional},row={};
 for(const [key,max] of Object.entries(fields)){const value=b[key];if(value!=null&&typeof value!=="string")return json({error:"Invalid "+key},400);const s=(value||"").trim();if(s.length>max||(Object.hasOwn(schema.required,key)&&!s))return json({error:"Invalid "+key},400);row[key]=s||null}
 if((table==="suppliers"&&!/^[A-Z]{2}$/.test(row.country_code))||(table==="product_compliance"&&!/^[A-Z]{2}$/.test(row.market_country)))return json({error:"Invalid country code"},400);
 if(row.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email))return json({error:"Invalid email"},400);
 for(const k of ["website","catalogue_url","image_url","evidence_url"]){if(row[k]){try{if(!["https:","http:"].includes(new URL(row[k]).protocol))throw Error()}catch{return json({error:"Invalid "+k},400)}}}
 if(table==="product_compliance"){const product=await env.DB.prepare("SELECT id FROM products WHERE id=?").bind(row.product_id).first();if(!product)return json({error:"Product not found"},404)}
 const id=crypto.randomUUID(),keys=Object.keys(row);
 try{await env.DB.prepare("INSERT INTO "+table+" (id,"+keys.join(",")+") VALUES ("+Array(keys.length+1).fill("?").join(",")+")").bind(id,...Object.values(row)).run()}catch(e){if(String(e).includes("UNIQUE constraint failed"))return json({error:"Duplicate record"},409);throw e}
 return json({id},201);
}
