export function finalApprovalEligibility(user,checks,reviews,reviewerIds,priorReviewerIds){
 const issues=[];
 if(user?.status!=="active"||!user.roles?.includes("administrator")||!user.id)issues.push("ADMINISTRATOR_REQUIRED");
 if(!checks?.recordChecksPassed)issues.push("RECORD_CHECKS_REQUIRED");
 if(!reviews?.currentReviewsPassed)issues.push("CURRENT_REVIEWS_REQUIRED");
 if(!Array.isArray(reviewerIds)||new Set(reviewerIds).size!==2||reviewerIds.some(id=>!id)||!Array.isArray(priorReviewerIds))issues.push("REVIEWER_IDENTITIES_REQUIRED");
 if(user?.id&&[...(reviewerIds||[]),...(priorReviewerIds||[])].includes(user.id))issues.push("INDEPENDENT_ADMINISTRATOR_REQUIRED");
 return {eligible:issues.length===0,issues,approvalEnabled:false};
}
