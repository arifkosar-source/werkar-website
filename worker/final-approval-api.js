import {approvalChecks} from "./approval-checks.js";
import {quotationSnapshot} from "./quotation-snapshot.js";
import {reviewReadiness} from "./review-readiness.js";
import {finalApprovalEligibility} from "./final-approval-policy.js";
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
export async function finalApprovalApi(request,env,user){
 if(user?.status!=="active"||!user.roles?.includes("administrator"))return json({error:"Forbidden"},403);
 if(request.method!=="GET")return json({error:"Final approval not enabled"},405);
 const id=new URL(request.url).searchParams.get("quotation_id");
 if(!id||id.length>80)return json({error:"Invalid quotation"},400);
 const [q,l,c,e,p]=await env.DB.batch([
 ...["quotations","quotation_lines","quotation_costs","quotation_review_evidence"].map((t,i)=>env.DB.prepare("SELECT * FROM "+t+" WHERE "+(i?"quotation_id":"id")+"=?").bind(id)),
 env.DB.prepare("SELECT actor_id FROM quotation_events WHERE quotation_id=? AND new_status='reviewed'").bind(id)
 ]);
 if(!q.results?.length)return json({error:"Quotation not found"},404);
 const quote=q.results[0],lines=l.results||[],costs=c.results||[],evidence=e.results||[];
 const hash=await quotationSnapshot(quote,lines,costs);
 const checks=approvalChecks(quote,lines,costs,new Date().toISOString().slice(0,10)),reviews=reviewReadiness(hash,evidence);
 const current=evidence.filter(x=>x.quotation_snapshot_hash===hash);
 const reviewers=["technical","financial"].map(t=>current.filter(x=>x.review_type===t).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)))[0]?.reviewer_id);
 const eligibility=finalApprovalEligibility(user,checks,reviews,reviewers,[...(p.results||[]).map(x=>x.actor_id),...evidence.map(x=>x.reviewer_id)]);
 return json({...eligibility,issues:[...new Set([...checks.issues,...reviews.issues,...eligibility.issues])],snapshot:hash});
}
