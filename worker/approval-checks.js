import {quotationTotals} from "./quotation-totals.js";
export function approvalChecks(q,lines,costs,today){
 const issues=[];
 if(q.status!=="reviewed")issues.push("NOT_REVIEWED");
 if(!q.valid_until||q.valid_until<today)issues.push("VALIDITY_MISSING_OR_EXPIRED");
 if(!q.named_place?.trim()||!q.incoterm)issues.push("DELIVERY_TERMS_MISSING");
 if(!lines.length)issues.push("NO_PRODUCT_LINES");
 for(const type of ["packing","insurance","freight","customs","tax","local_delivery"])if(!costs.some(c=>c.cost_type===type))issues.push("MISSING_COST:"+type);
 let totals=null;
 try{totals=quotationTotals(q,lines,costs);if(totals.requiresFx)issues.push("FX_REVIEW_REQUIRED")}catch{issues.push("INVALID_AMOUNTS")}
 return {issues,recordChecksPassed:issues.length===0,approvalEnabled:false,totals};
}
