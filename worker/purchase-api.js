import {quotationSnapshot} from "./quotation-snapshot.js";
import {reviewReadiness} from "./review-readiness.js";
import {approvalChecks} from "./approval-checks.js";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
export async function purchaseApi(request,env,actor){
 if(!actor)return json({error:"Unauthorized"},401);
 if(!env.DB)return json({error:"Database unavailable"},503);
 const path=new URL(request.url).pathname.split("/").pop();
 if(path==="purchase_order_preview"){
   if(request.method!=="POST")return json({error:"Method not allowed"},405);
   let input;try{input=await request.json()}catch{return json({error:"Invalid JSON"},400)}
   const id=input?.quotation_id, number=input?.order_number;
   if(typeof id!=="string"||!id.trim()||id.length>80||typeof number!=="string"||!number.trim()||number.length>80)
     return json({error:"Invalid quotation or order number"},400);
   const quote=await env.DB.prepare("SELECT q.id,q.status,COALESCE(s.status,p.status) AS project_status FROM quotations q JOIN projects p ON p.id=q.project_id LEFT JOIN project_lifecycle_state s ON s.project_id=p.id WHERE q.id=?").bind(id).first();
   if(!quote)return json({error:"Quotation not found"},404);
   if(["inactive","cancelled","archived"].includes(quote.project_status))return json({error:"Project is inactive, cancelled, or archived"},409);
   const duplicate=await env.DB.prepare("SELECT id FROM purchase_orders WHERE order_number=?").bind(number.trim()).first();
   if(duplicate)return json({error:"Duplicate purchase order"},409);
   return json({quotationAccepted:quote.status==="accepted",releaseEnabled:false});
 }
 if(!["quotation_decisions","purchase_orders"].includes(path))return json({error:"Not found"},404);
 if(request.method==="GET"&&path==="quotation_decisions"&&new URL(request.url).searchParams.has("check")){
 const id=new URL(request.url).searchParams.get("check");
 if(!id||id.length>80)return json({error:"Invalid quotation ID"},400);
 const [q,l,c,e]=await env.DB.batch(["quotations","quotation_lines","quotation_costs","quotation_review_evidence"].map((t,i)=>env.DB.prepare("SELECT * FROM "+t+" WHERE "+(i?"quotation_id":"id")+"=?").bind(id)));
 if(!q.results?.length)return json({error:"Quotation not found"},404);
 const checks=approvalChecks(q.results[0],l.results||[],c.results||[],new Date().toISOString().slice(0,10));
 const hash=await quotationSnapshot(q.results[0],l.results||[],c.results||[]);
 const reviews=reviewReadiness(hash,e.results||[]);
 return json({...checks,issues:[...checks.issues,...reviews.issues],reviews,recordChecksPassed:checks.recordChecksPassed&&reviews.currentReviewsPassed,approvalEnabled:false});
 }
 if(path==="purchase_orders"&&request.method==="GET"){
   const rows=await env.DB.prepare(`SELECT o.*,q.project_id FROM purchase_orders o
     JOIN quotations q ON q.id=o.quotation_id ORDER BY o.created_at DESC,o.id LIMIT 500`).all();
   return json({items:rows.results||[]});
 }
 if(request.method==="GET"){const r=await env.DB.prepare("SELECT * FROM quotation_events ORDER BY created_at DESC LIMIT 500").all();return json({items:r.results||[]})}
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 let b;try{b=await request.json()}catch{return json({error:"Invalid JSON"},400)}
 if(!b||typeof b.quotation_id!=="string"||!b.quotation_id||b.quotation_id.length>80)return json({error:"Invalid quotation ID"},400);
 const q=await env.DB.prepare("SELECT q.*,COALESCE(s.status,p.status) AS project_status FROM quotations q JOIN projects p ON p.id=q.project_id LEFT JOIN project_lifecycle_state s ON s.project_id=p.id WHERE q.id=?").bind(b.quotation_id).first();
 if(!q)return json({error:"Quotation not found"},404);
 if(path==="quotation_decisions"){
 const transitions={draft:["received"],received:["reviewed","rejected"],reviewed:["accepted","rejected"]};
 if(!transitions[q.status]?.includes(b.status)||typeof b.reason!=="string"||!b.reason.trim()||b.reason.length>2000)return json({error:"Invalid decision or reason"},400);
 // Final acceptance requires verified completeness and individual approval, not yet available.
 if(b.status==="accepted")return json({error:"Final approval not enabled"},409);
 const event=crypto.randomUUID();
 const result=await env.DB.batch([env.DB.prepare("INSERT INTO quotation_events(id,quotation_id,previous_status,new_status,actor_id,reason) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM quotations WHERE id=? AND status=?)").bind(event,q.id,q.status,b.status,actor,b.reason.trim(),q.id,q.status),env.DB.prepare("UPDATE quotations SET status=? WHERE id=? AND status=? AND EXISTS(SELECT 1 FROM quotation_events WHERE id=?)").bind(b.status,q.id,q.status,event)]);
 if(!result[1].meta?.changes)return json({error:"Quotation changed"},409);
 return json({id:event},201);
 }
 if(q.status!=="accepted")return json({error:"Accepted quotation required"},409);
 if(["inactive","cancelled","archived"].includes(q.project_status))return json({error:"Project is inactive, cancelled, or archived"},409);
 if(typeof b.order_number!=="string"||!b.order_number.trim()||b.order_number.length>80)return json({error:"Invalid order number"},400);
 const id=crypto.randomUUID();
 try{await env.DB.prepare("INSERT INTO purchase_orders(id,quotation_id,order_number,created_by) VALUES(?,?,?,?)").bind(id,q.id,b.order_number.trim(),actor).run()}catch(e){if(String(e).includes("UNIQUE constraint failed"))return json({error:"Duplicate purchase order"},409);throw e}
 return json({id},201);
}
