const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
export async function dashboardApi(request,env,actor){
 if(!actor)return json({error:"Unauthorized"},401);
 if(request.method!=="GET")return json({error:"Method not allowed"},405);
 if(!env.DB)return json({error:"Database unavailable"},503);
 const queries={
 projects:"SELECT status,COUNT(*) AS count FROM projects GROUP BY status",
 quotations:"SELECT status,COUNT(*) AS count FROM quotations GROUP BY status",
 purchase_orders:"SELECT status,COUNT(*) AS count FROM purchase_orders GROUP BY status",
 shipments:"SELECT status,COUNT(*) AS count FROM shipments GROUP BY status",
 suppliers:"SELECT COUNT(*) AS count FROM suppliers",
 products:"SELECT COUNT(*) AS count FROM products",
 documents:"SELECT status,COUNT(*) AS count FROM shipment_documents GROUP BY status",
 overdue_shipments:"SELECT COUNT(*) AS count FROM shipments WHERE planned_arrival < date('now') AND status NOT IN ('delivered','closed','cancelled')"
 };
 const keys=Object.keys(queries),results=await env.DB.batch(keys.map(k=>env.DB.prepare(queries[k])));
 return json({generated_at:new Date().toISOString(),date_basis:"UTC",metrics:Object.fromEntries(keys.map((k,i)=>[k,results[i].results||[]])),financial_totals:null});
}
