import {quotationTotals} from "./quotation-totals.js";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const terms=new Set("EXW FCA CPT CIP DAP DPU DDP FAS FOB CFR CIF".split(" "));
const validDate=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const str=(s,max)=>typeof s==="string"&&s.trim().length>0&&s.length<=max;
export async function quotationsApi(request,env,actor){
 if(!actor)return json({error:"Unauthorized"},401);
 if(!env.DB)return json({error:"Database unavailable"},503);
 const url=new URL(request.url), projectId=url.searchParams.get("project_id");
 if(request.method==="GET"&&projectId!==null&&!str(projectId,80))return json({error:"Invalid project ID"},400);
 if(request.method==="GET"&&url.pathname.endsWith("/quotation_totals")){
 const id=url.searchParams.get("id");
 if(!str(id,80))return json({error:"Invalid quotation ID"},400);
 const [q,l,c]=await env.DB.batch([env.DB.prepare("SELECT * FROM quotations WHERE id=?").bind(id),env.DB.prepare("SELECT * FROM quotation_lines WHERE quotation_id=?").bind(id),env.DB.prepare("SELECT * FROM quotation_costs WHERE quotation_id=?").bind(id)]);
 if(!q.results?.length||(projectId!==null&&q.results[0].project_id!==projectId))return json({error:"Quotation not found"},404);
 return json(quotationTotals(q.results[0],l.results||[],c.results||[]));
 }
 if(request.method==="GET"){
 const query=env.DB.prepare("SELECT * FROM quotations"+(projectId===null?"":" WHERE project_id=?")+" ORDER BY created_at DESC LIMIT 500");
 const r=await (projectId===null?query:query.bind(projectId)).all();
 return json({items:r.results||[]});
 }
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 let b;try{b=await request.json()}catch{return json({error:"Invalid JSON"},400)}
 if(!b||typeof b!=="object"||Array.isArray(b))return json({error:"Invalid payload"},400);
 for(const [k,max] of Object.entries({project_id:80,supplier_id:80,reference:200,named_place:300})){if(!str(b[k],max))return json({error:"Invalid "+k},400)}
 if(!validDate(b.quote_date)||(b.valid_until&&(!validDate(b.valid_until)||b.valid_until<b.quote_date)))return json({error:"Invalid quotation dates"},400);
 if(typeof b.currency!=="string"||!/^[A-Z]{3}$/.test(b.currency)||!terms.has(b.incoterm))return json({error:"Invalid currency or Incoterm"},400);
 for(const [table,id] of [["projects",b.project_id],["suppliers",b.supplier_id]]){if(!await env.DB.prepare("SELECT id FROM "+table+" WHERE id=?").bind(id).first())return json({error:"Referenced record not found"},404)}
 const id=crypto.randomUUID();
 try{await env.DB.prepare("INSERT INTO quotations(id,project_id,supplier_id,reference,quote_date,valid_until,currency,incoterm,named_place) VALUES(?,?,?,?,?,?,?,?,?)").bind(id,b.project_id,b.supplier_id,b.reference.trim(),b.quote_date,b.valid_until||null,b.currency,b.incoterm,b.named_place.trim()).run()}catch(e){if(String(e).includes("UNIQUE constraint failed"))return json({error:"Duplicate quotation"},409);throw e}
 return json({id},201);
}
