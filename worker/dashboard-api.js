import {costReport} from "./cost-report.js";
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
export async function dashboardApi(request,env,actor){
 if(!actor)return json({error:"Unauthorized"},401);
 if(request.method!=="GET")return json({error:"Method not allowed"},405);
 if(!env.DB)return json({error:"Database unavailable"},503);
 const view=new URL(request.url).searchParams.get("view");
 if(view==="finance"){
 const target=new URL(request.url).searchParams.get("currency")||"CAD";
 if(!["CAD","USD","EUR","TRY","CNY","GBP"].includes(target))return json({error:"Invalid currency"},400);
 const p=new URL(request.url).searchParams,from=p.get("from")||null,to=p.get("to")||null;
 const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 if(from&&!date(from)||to&&!date(to)||from&&to&&from>to)return json({error:"Invalid report date range"},400);
 const filters=(from?" AND e.transaction_date>=?":"")+(to?" AND e.transaction_date<=?":""),bounds=[...(from?[from]:[]),...(to?[to]:[])];
 const [entries,rates]=await env.DB.batch([env.DB.prepare("SELECT e.* FROM cost_entries e WHERE 1=1"+filters+" LIMIT 10001").bind(...bounds),env.DB.prepare("SELECT c.cost_id,r.* FROM cost_conversions c JOIN fx_rates r ON r.id=c.fx_rate_id JOIN cost_entries e ON e.id=c.cost_id WHERE c.target_currency=?"+filters+" LIMIT 10001").bind(target,...bounds)]);
 if(entries.results.length>10000||rates.results.length>10000)return json({error:"Report capacity exceeded"},413);
 return json({...costReport(entries.results,new Map(rates.results.map(r=>[r.cost_id,r])),target),scope:"all projects",from,to,generated_at:new Date().toISOString()});
 }
 if(view==="performance"){
 const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Vancouver"}).format(new Date());
 if(!/^\d{4}-\d{2}-\d{2}$/.test(today))throw Error("Invalid report date");
 const queries=[
 "SELECT p.id,p.code,p.name,p.status,(SELECT COUNT(*) FROM quotations q WHERE q.project_id=p.id) AS quotation_count,(SELECT COUNT(*) FROM purchase_orders o JOIN quotations q ON q.id=o.quotation_id WHERE q.project_id=p.id) AS order_count,(SELECT COUNT(*) FROM shipments s JOIN purchase_orders o ON o.id=s.purchase_order_id JOIN quotations q ON q.id=o.quotation_id WHERE q.project_id=p.id AND s.planned_arrival<'" + today + "' AND s.status NOT IN ('delivered','closed','cancelled')) AS overdue_count FROM projects p ORDER BY p.code LIMIT 500",
 `WITH departures AS (
    SELECT shipment_id,MIN(event_date) AS actual FROM shipment_events
    WHERE event_type='dispatched' AND event_date<='${today}' GROUP BY shipment_id
 ), summary AS (
    SELECT q.supplier_id,
      COUNT(d.actual) AS measured,
      SUM(CASE WHEN d.actual<=s.planned_departure THEN 1 ELSE 0 END) AS on_time,
      SUM(CASE WHEN s.status IN ('planned','production','quality_review','packed')
          AND s.planned_departure<'${today}' AND d.actual IS NULL THEN 1 ELSE 0 END) AS overdue_departures
    FROM shipments s JOIN purchase_orders o ON o.id=s.purchase_order_id
    JOIN quotations q ON q.id=o.quotation_id LEFT JOIN departures d ON d.shipment_id=s.id
    WHERE s.status!='cancelled' AND o.status!='cancelled' AND s.planned_departure IS NOT NULL
    GROUP BY q.supplier_id
 ) SELECT s.id,s.name,s.country_code,
    (SELECT COUNT(*) FROM quotations q WHERE q.supplier_id=s.id) AS quotation_count,
    (SELECT COUNT(*) FROM purchase_orders o JOIN quotations q ON q.id=o.quotation_id WHERE q.supplier_id=s.id) AS order_count,
    COALESCE(a.measured,0) AS measured,COALESCE(a.on_time,0) AS on_time,COALESCE(a.overdue_departures,0) AS overdue_departures
    FROM suppliers s LEFT JOIN summary a ON s.id=a.supplier_id ORDER BY s.name LIMIT 500`,
 "SELECT COUNT(*) AS count FROM quotations WHERE valid_until<'" + today + "' AND status IN ('draft','received','reviewed')",
 "SELECT COUNT(*) AS count FROM shipment_documents WHERE status IN ('pending','rejected')"
 ];
 const r=await env.DB.batch(queries.map(q=>env.DB.prepare(q)));
 return json({projects:r[0].results||[],suppliers:r[1].results||[],expired_quotations:r[2].results?.[0]?.count??0,unresolved_document_records:r[3].results?.[0]?.count??0,limit:500,date_basis:"America/Vancouver",as_of:today});
 }
 if(view!==null)return json({error:"Unknown report"},400);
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
