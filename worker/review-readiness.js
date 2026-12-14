export function reviewReadiness(hash,evidence){
 const current=evidence.filter(e=>e.quotation_snapshot_hash===hash);
 const latest=type=>current.filter(e=>e.review_type===type).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))||String(b.id).localeCompare(String(a.id)))[0];
 const technical=latest("technical"),financial=latest("financial");
 const issues=[];
 for(const [type,r] of [["technical",technical],["financial",financial]]){
 if(r&&current.some(e=>e.review_type===type&&e.created_at===r.created_at&&e.id!==r.id))issues.push(type.toUpperCase()+"_REVIEW_AMBIGUOUS");
 else if(!r||r.outcome!=="passed")issues.push(type.toUpperCase()+"_REVIEW_REQUIRED");
 }
 if(technical&&financial&&technical.reviewer_id===financial.reviewer_id)issues.push("INDEPENDENT_REVIEW_REQUIRED");
 return {issues,currentReviewsPassed:issues.length===0,staleCount:evidence.length-current.length,approvalEnabled:false};
}
