const readGroups={
 project_manager:["projects","products","suppliers","quotations","quotation_lines","quotation_costs","shipments","shipment_events","shipment_summary","dashboard","cost_report"],
 procurement:["projects","products","suppliers","product_compliance","supplier_compliance","project_products","supplier_products","quotation_totals","quotations","quotation_lines","quotation_costs","quotation_decisions","purchase_orders"],
 logistics:["projects","purchase_orders","shipments","shipment_packages","shipment_documents","shipment_events","shipment_summary"],
 finance:["projects","quotations","quotation_totals","quotation_costs","purchase_orders","fx_rates","fx_lookup","cost_entries","cost_conversions","cost_report","dashboard"]
};
const writeGroups={project_manager:["projects"],procurement:["quotations","quotation_lines","quotation_costs","quotation_decisions"],logistics:["shipments","shipment_packages","shipment_documents","shipment_events"],finance:["fx_rates","cost_entries","cost_conversions"]};
const known=new Set(["supplier_price_preview","field_rfq","field_survey","supplier_directory","supplier_resources","purchase_order_preview","product_compliance","project_products","supplier_products","quotation_totals",...Object.values(readGroups).flat(),...Object.values(writeGroups).flat()]);
export function permits(user,resource,method){
 if(!user||user.status!=="active"||!Array.isArray(user.roles)||!known.has(resource))return false;
 if(method!=="GET"&&method!=="POST")return false;
 if(resource==="supplier_price_preview")return user.roles.some(role=>["administrator","procurement"].includes(role));
 if(resource==="supplier_directory"||resource==="supplier_resources")return user.roles.some(role=>["administrator","procurement","project_manager"].includes(role))&&(method==="GET"||user.roles.some(role=>["administrator","procurement"].includes(role)));
 // Final approval and order issuance need separate action-level authorization.
 if(method==="POST"&&resource==="purchase_orders")return false;
 if(resource==="field_survey"||resource==="field_rfq")return user.roles.some(role=>["administrator","project_manager","procurement"].includes(role));
 if(resource==="purchase_order_preview")return method==="POST"&&
   user.roles.some(role=>role==="administrator"||role==="procurement");
 if(user.roles.includes("administrator"))return true;
 if(resource==="dashboard"&&method==="GET")return user.roles.includes("finance")||user.roles.includes("auditor");
 if(method==="GET"&&user.roles.includes("auditor"))return true;
 return user.roles.some(role=>(method==="GET"?readGroups:writeGroups)[role]?.includes(resource)===true);
}
