import {reviewReadiness} from "./review-readiness.js";
import {quotationSnapshot} from "./quotation-snapshot.js";
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
export async function reviewEvidenceApi(request,env,user){
 if(user?.status!=="active")return json({error:"Unauthorized"},401);
 const roles=user.roles||[],technical=roles.includes("project_manager"),financial=roles.includes("finance");
 if(!technical&&!financial&&!roles.includes("administrator")&&!roles.includes("auditor"))return json({error:"Forbidden"},403);
 if(request.method==="GET"){
 const id=new URL(request.url).searchParams.get("quotation_id");
 if(!id||id.length>80)return json({error:"Invalid quotation"},400);
 const snapshotQueries=["quotations","quotation_lines","quotation_costs","quotation_review_evidence"].map((t,i)=>env.DB.prepare("SELECT * FROM "+t+" WHERE "+(i?"quotation_id":"id")+"=?").bind(id));
 const history=env.DB.prepare("SELECT * FROM quotation_review_evidence WHERE quotation_id=? ORDER BY created_at DESC,id DESC LIMIT 200").bind(id);
 const [q,l,c,e,r]=await env.DB.batch([...snapshotQueries,history]);
 if(!q.results?.length)return json({error:"Quotation not found"},404);
 const hash=await quotationSnapshot(q.results[0],l.results||[],c.results||[]);
 return json({items:r.results||[],limit:200,readiness:reviewReadiness(hash,e.results||[]),snapshot:hash});
 }
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 if(request.headers.get("origin")!==new URL(request.url).origin)return json({error:"Invalid origin"},403);
 let b;try{b=await request.json()}catch{return json({error:"Invalid JSON"},400)}
 const valid=(s,n)=>typeof s==="string"&&s.trim().length>0&&s.length<=n;
 if(!b||!valid(b.quotation_id,80)||!["technical","financial"].includes(b.review_type)||!["passed","failed"].includes(b.outcome)||!valid(b.evidence_reference,1000)||!valid(b.notes,2000))return json({error:"Invalid review"},400);
 if(!(b.review_type==="technical"?technical:financial))return json({error:"Forbidden"},403);
 const [q,l,c]=await env.DB.batch(["quotations","quotation_lines","quotation_costs"].map((t,i)=>env.DB.prepare("SELECT * FROM "+t+" WHERE "+(i?"quotation_id":"id")+"=?").bind(b.quotation_id)));
 if(!q.results?.length)return json({error:"Quotation not found"},404);
 if(q.results[0].status!=="reviewed")return json({error:"Reviewed quotation required"},409);
 const hash=await quotationSnapshot(q.results[0],l.results||[],c.results||[]);
 const id=crypto.randomUUID();
 try{
 await env.DB.prepare("INSERT INTO quotation_review_evidence(id,quotation_id,review_type,reviewer_id,outcome,evidence_reference,notes,quotation_snapshot_hash) VALUES(?,?,?,?,?,?,?,?)").bind(id,b.quotation_id,b.review_type,user.id,b.outcome,b.evidence_reference.trim(),b.notes.trim(),hash).run();
 }catch(e){if(String(e).includes("Independent reviewer required"))return json({error:"Independent reviewer required"},409);throw e}
 return json({id,snapshot:hash,approvalEnabled:false},201);
}
