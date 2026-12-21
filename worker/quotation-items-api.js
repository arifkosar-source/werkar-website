import {variantIds} from "./project-variants.js";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const decimal=v=>typeof v==="string"&&/^(0|[1-9]\d{0,11})(\.\d{1,6})?$/.test(v);
const str=(v,max)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
export async function quotationItemsApi(request,env,actor){
 if(!actor)return json({error:"Unauthorized"},401);
 if(!env.DB)return json({error:"Database unavailable"},503);
 const table=new URL(request.url).pathname.split("/").pop(),line=table==="quotation_lines";
 if(!line&&table!=="quotation_costs")return json({error:"Not found"},404);
 if(request.method==="GET"){const r=await env.DB.prepare("SELECT * FROM "+table+" LIMIT 500").all();return json({items:r.results||[]})}
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 let b;try{b=await request.json()}catch{return json({error:"Invalid JSON"},400)}
 if(!b||!str(b.quotation_id,80)||(b.notes!=null&&(typeof b.notes!=="string"||b.notes.length>2000)))return json({error:"Invalid payload"},400);
 if(line){if(!str(b.product_id,80)||!str(b.unit,40)||!decimal(b.quantity_decimal)||Number(b.quantity_decimal)<=0||!decimal(b.unit_price_decimal))return json({error:"Invalid quotation line"},400)}
 else if(!["packing","insurance","freight","customs","tax","local_delivery","other"].includes(b.cost_type)||!decimal(b.amount_decimal)||typeof b.currency!=="string"||!/^[A-Z]{3}$/.test(b.currency)||![0,1].includes(b.included_in_price))return json({error:"Invalid cost"},400);
 const q=await env.DB.prepare("SELECT id,project_id,status FROM quotations WHERE id=?").bind(b.quotation_id).first();
 if(!q)return json({error:"Quotation not found"},404);
 if(!["draft","received"].includes(q.status))return json({error:"Quotation locked"},409);
 if(line&&!await env.DB.prepare("SELECT product_id FROM project_products WHERE project_id=? AND product_id=?").bind(q.project_id,b.product_id).first())return json({error:"Product not assigned to project"},400);
 let variantsJson=null;
 if(line){
   const spec=await env.DB.prepare("SELECT variants_json FROM project_product_specs WHERE project_id=? AND product_id=?").bind(q.project_id,b.product_id).first();
   variantsJson=spec?.variants_json??null;
   const ids=await variantIds(b.product_id,JSON.parse(variantsJson||"[]"));
   if(ids.length?!ids.includes(b.variant_id):b.variant_id!=null&&b.variant_id!=="")return json({error:"Select a valid project variant"},400);
   b.variant_id=b.variant_id||null;
 }
 const id=crypto.randomUUID();
 const fields=line?["product_id","variant_id","quantity_decimal","unit","unit_price_decimal"]:["cost_type","amount_decimal","currency","included_in_price"];
 const values=[id,b.quotation_id,...fields.map(k=>b[k]),b.notes||null];
 const lineGuard=line?` AND EXISTS (SELECT 1 FROM project_products WHERE project_id=? AND product_id=?)
   AND (SELECT variants_json FROM project_product_specs WHERE project_id=? AND product_id=?) IS ?`:"";
 const guardValues=line?[q.project_id,b.product_id,q.project_id,b.product_id,variantsJson]:[];
 const result=await env.DB.prepare("INSERT INTO "+table+" (id,quotation_id,"+fields.join(",")+",notes) SELECT "+values.map(()=>"?").join(",")+" WHERE EXISTS (SELECT 1 FROM quotations WHERE id=? AND project_id=? AND status IN ('draft','received'))"+lineGuard)
   .bind(...values,b.quotation_id,q.project_id,...guardValues).run();
 if(!result.meta?.changes)return json({error:line?"Quotation or project product changed. Refresh and try again":"Quotation locked"},409);
 return json({id},201);
}
