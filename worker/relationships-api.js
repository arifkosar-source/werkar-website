import {assign,listProjectProducts,validVariants} from "./project-variants.js";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
export async function relationshipsApi(request,env,actor){
 if(!actor)return json({error:"Unauthorized"},401);
 if(!env.DB)return json({error:"Database unavailable"},503);
 const table=new URL(request.url).pathname.split("/").pop();
 if(!["project_products","supplier_products"].includes(table))return json({error:"Not found"},404);
 const project=table==="project_products",parent=project?"project_id":"supplier_id",parentTable=project?"projects":"suppliers";
 if(project&&request.method==="GET")return json({items:await listProjectProducts(env.DB)});
 if(request.method==="GET"){const rows=await env.DB.prepare("SELECT * FROM "+table+" LIMIT 500").all();return json({items:rows.results||[]})}
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 let b;try{b=await request.json()}catch{return json({error:"Invalid JSON"},400)}
 if(!b||typeof b!=="object"||Array.isArray(b))return json({error:"Invalid payload"},400);
 for(const k of [parent,"product_id"]){if(typeof b[k]!=="string"||!b[k].trim()||b[k].length>80)return json({error:"Invalid "+k},400)}
 if(project&&(!Number.isFinite(b.quantity)||b.quantity<=0||typeof b.unit!=="string"||!b.unit.trim()||b.unit.length>40))return json({error:"Invalid quantity or unit"},400);
 if(project&&b.variants!==undefined&&!validVariants(b.variants,b.quantity))return json({error:"Invalid project variants or quantity mismatch"},400);
 if(!project&&b.supplier_reference!=null&&(typeof b.supplier_reference!=="string"||b.supplier_reference.length>200))return json({error:"Invalid supplier reference"},400);
 const a=await env.DB.prepare("SELECT id FROM "+parentTable+" WHERE id=?").bind(b[parent]).first(),p=await env.DB.prepare("SELECT id FROM products WHERE id=?").bind(b.product_id).first();
 if(!a||!p)return json({error:"Referenced record not found"},404);
 try{if(project)await assign(env.DB,b);else await env.DB.prepare("INSERT INTO supplier_products(supplier_id,product_id,supplier_reference) VALUES(?,?,?)").bind(b[parent],b.product_id,b.supplier_reference?.trim()||null).run()}catch(e){if(String(e).includes("UNIQUE constraint failed"))return json({error:"Duplicate relationship"},409);throw e}
 return json({ok:true},201);
}
