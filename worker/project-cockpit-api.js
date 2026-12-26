import { permits } from "./access-policy.js";
import { convertCost } from "./fx-calculator.js";
import { quotationTotals } from "./quotation-totals.js";
import catalog from "../js/management-form-certifications.json" with { type: "json" };

const json=(payload,status=200)=>new Response(JSON.stringify(payload),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
const eu=new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE".split(" "));
const scale=10n**18n;
const decimal=value=>{
  const [whole,fraction=""]=value.split(".");
  return BigInt(whole)*scale+BigInt(fraction.padEnd(18,"0"));
};
const money=value=>{
  const cents=(value+scale/200n)/(scale/100n);
  return (cents/100n)+"."+String(cents%100n).padStart(2,"0");
};
function group(rows,key){
  const groups=new Map();
  for(const row of rows){
    const id=row[key];
    if(!groups.has(id))groups.set(id,[]);
    groups.get(id).push(row);
  }
  return groups;
}
function productGroup(category){
  const name=category.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().replaceAll("ı","i");
  if(name.includes("pvc"))return "pvc";
  if(/alumini?um|aluminyum/.test(name))return "aluminium";
  if(/^08\b|\b(?:openings|doors?|windows?|pencere|kapi|fenetres?|portes?|fenster|turen?)\b/.test(name))return "openings";
  return "";
}

// A percentage measures recorded milestones, not physical completion or elapsed time.
export function recordedMilestones({defined,products,suppliers,required,missing,quotes,orders,shipments,access}) {
  const state=(allowed,known,done)=>!allowed?'restricted':!known?'unassessed':done?'complete':'pending';
  const issued=orders.filter(o=>['issued','acknowledged','closed'].includes(o.status));
  const nonCancelled=shipments.filter(s=>s.status!=='cancelled');
  const covered=issued.length>0&&issued.every(o=>nonCancelled.some(s=>s.purchase_order_id===o.id));
  const production=covered&&nonCancelled.length>0&&nonCancelled.every(s=>['packed','dispatched','customs','delivered','closed'].includes(s.status));
  const delivered=covered&&nonCancelled.length>0&&nonCancelled.every(s=>['delivered','closed'].includes(s.status));
  const steps=[state(true,true,defined),state(access.products,true,products>0&&suppliers>0),state(access.certificates,required>0,missing===0),state(access.quotes,true,quotes.some(q=>q.status==='accepted')),state(access.orders,true,issued.length>0&&issued.length===orders.length),state(access.shipments&&access.orders,covered,production),state(access.shipments&&access.orders,covered,delivered)];
  const complete=steps.filter(s=>s==='complete').length;
  return {steps,complete,total:steps.length,progress:steps.some(s=>s==='restricted'||s==='unassessed')?null:Math.round(complete*100/steps.length),next_step:steps.findIndex(s=>s==='pending'||s==='unassessed'),planned_arrivals:access.shipments?[...new Set(nonCancelled.map(s=>s.planned_arrival).filter(v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)))].sort():null};
}

export async function projectCockpitApi(request,env,user){
  if(!permits(user,"projects","GET"))return json({error:"Forbidden"},403);
  if(request.method!=="GET")return json({error:"Method not allowed"},405);
  if(!env.DB)return json({error:"Database unavailable"},503);
  const currency=new URL(request.url).searchParams.get("currency")||"CAD";
  if(!/^[A-Z]{3}$/.test(currency))return json({error:"Invalid currency"},400);
  const canFinance=user.roles.some(role=>role==="administrator"||role==="finance");
  const canOrder=permits(user,"purchase_order_preview","POST");
  const canSeeProducts=permits(user,"products","GET");
  const access={products:canSeeProducts&&permits(user,"project_products","GET")&&permits(user,"supplier_products","GET")&&permits(user,"suppliers","GET"),certificates:canSeeProducts&&permits(user,"project_products","GET")&&permits(user,"product_compliance","GET"),quotes:permits(user,"quotations","GET"),orders:permits(user,"purchase_orders","GET"),shipments:permits(user,"shipments","GET")};
  const db=env.DB;
  const queries={
    projects:db.prepare(`SELECT p.id,p.code,p.name,p.country_code,p.city,p.project_type,p.base_currency,p.responsible,COALESCE(ls.status,p.status) AS status,
      (SELECT json_extract(details_json,'$.project_classification') FROM project_events e
        WHERE e.project_id=p.id AND action='created' ORDER BY created_at,id LIMIT 1) AS project_classification
      FROM projects p LEFT JOIN project_lifecycle_state ls ON ls.project_id=p.id ORDER BY code LIMIT 501`),
    links:db.prepare(`SELECT pp.project_id,p.id AS product_id,p.name,p.category FROM project_products pp
      JOIN products p ON p.id=pp.product_id LIMIT 10001`),
    suppliers:db.prepare(`SELECT project_id,COUNT(DISTINCT supplier_id) AS count FROM (
      SELECT q.project_id,s.id AS supplier_id FROM quotations q JOIN suppliers s ON s.id=q.supplier_id
      UNION ALL SELECT pp.project_id,s.id FROM project_products pp JOIN supplier_products sp ON sp.product_id=pp.product_id
        JOIN suppliers s ON s.id=sp.supplier_id
      ) GROUP BY project_id`),
    certificates:db.prepare(`SELECT project_id,product_id,requirement,status FROM (
      SELECT pp.project_id,c.product_id,c.requirement,c.status,c.market_country,p.country_code
      FROM project_products pp JOIN projects p ON p.id=pp.project_id JOIN product_compliance c ON c.product_id=pp.product_id
    ) WHERE market_country=country_code OR (market_country='EU' AND country_code IN
      ('AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE')) LIMIT 10001`),
    orders:db.prepare(`SELECT q.project_id,q.id AS quotation_id,q.currency,q.quote_date,o.id,o.order_number,o.status,
      (SELECT COUNT(*) FROM shipments s WHERE s.purchase_order_id=o.id AND s.status IN ('delivered','closed')) AS delivered
      FROM purchase_orders o JOIN quotations q ON q.id=o.quotation_id WHERE o.status<>'cancelled' LIMIT 10001`),
    candidates:db.prepare("SELECT id,project_id FROM quotations WHERE status IN ('received','reviewed','accepted') ORDER BY id LIMIT 10001")
  };
  if(access.quotes)queries.quotes=db.prepare("SELECT q.id,q.reference,q.project_id,q.supplier_id,q.status,q.quote_date,s.name AS supplier_name FROM quotations q JOIN suppliers s ON s.id=q.supplier_id LIMIT 10001");
  if(access.shipments)queries.shipments=db.prepare("SELECT s.id,s.reference,s.purchase_order_id,s.status,s.planned_arrival,q.project_id FROM shipments s JOIN purchase_orders o ON o.id=s.purchase_order_id JOIN quotations q ON q.id=o.quotation_id WHERE o.status<>'cancelled' LIMIT 10001");
  if(canFinance){
    queries.costs=db.prepare("SELECT id,project_id,transaction_date,amount_decimal,currency,cost_basis FROM cost_entries LIMIT 10001");
    queries.rates=db.prepare(`SELECT c.cost_id,r.id,r.rate_date,r.source_currency,r.target_currency,r.rate_decimal,r.source_name FROM cost_conversions c
      JOIN fx_rates r ON r.id=c.fx_rate_id WHERE c.target_currency=? LIMIT 10001`).bind(currency);
    queries.orderRates=db.prepare(`SELECT r.id,r.rate_date,r.source_currency,r.target_currency,r.rate_decimal,r.source_name FROM fx_rates r
      WHERE r.target_currency=? AND EXISTS(SELECT 1 FROM quotations q JOIN purchase_orders o ON o.quotation_id=q.id
        WHERE o.status<>'cancelled' AND q.quote_date=r.rate_date) LIMIT 10001`).bind(currency);
    queries.lines=db.prepare("SELECT l.* FROM quotation_lines l JOIN purchase_orders o ON o.quotation_id=l.quotation_id WHERE o.status<>'cancelled' LIMIT 10001");
    queries.costLines=db.prepare("SELECT c.* FROM quotation_costs c JOIN purchase_orders o ON o.quotation_id=c.quotation_id WHERE o.status<>'cancelled' LIMIT 10001");
  }
  const names=Object.keys(queries);
  const results=await db.batch(Object.values(queries));
  const rows=Object.fromEntries(names.map((name,i)=>[name,results[i].results||[]]));
  if(rows.projects.length>500||Object.values(rows).some(list=>list.length>10000))return json({error:"Report capacity exceeded"},413);
  const links=group(rows.links,"project_id"), certificates=group(rows.certificates,"project_id"), orders=group(rows.orders,"project_id");
  const projectQuotes=group(rows.quotes||[],"project_id"),projectShipments=group(rows.shipments||[],"project_id");
  const candidates=group(rows.candidates,"project_id"), supplierCount=new Map(rows.suppliers.map(item=>[item.project_id,item.count]));
  const costs=group(rows.costs||[],"project_id"), rates=new Map((rows.rates||[]).map(item=>[item.cost_id,item]));
  const lines=group(rows.lines||[],"quotation_id"), costLines=group(rows.costLines||[],"quotation_id");
  const orderRates=new Map();
  for(const rate of rows.orderRates||[]){
    const key=rate.rate_date+"/"+rate.source_currency;
    if(!orderRates.has(key))orderRates.set(key,[]);
    orderRates.get(key).push(rate);
  }
  let budget=0n, orderTotal=0n, missingCosts=0, missingOrders=0;
  let budgetCount=0, orderCount=0;
  const projects=rows.projects.map(project=>{
    const selected=links.get(project.id)||[];
    const evidence=group(certificates.get(project.id)||[],"product_id");
    const market=eu.has(project.country_code)?"EU":project.country_code;
    const required=selected.flatMap(product=>catalog.certificates
      .filter(cert=>cert.defaultMarkets?.includes(market)&&cert.groups.includes(productGroup(product.category)))
      .map(cert=>({product:product.name,product_id:product.product_id,certificate:cert.name})));
    const missing=required.filter(item=>!(evidence.get(item.product_id)||[])
      .some(document=>document.status==="verified"&&document.requirement===item.certificate));
    const projectOrders=orders.get(project.id)||[], projectCosts=costs.get(project.id)||[];
    const suppliers=supplierCount.get(project.id)||0;
    let estimated=0n,actual=0n,ordered=0n,gaps=0,orderGaps=0,estimates=0,actuals=0,pricedOrders=0;
    const applied=new Map();
    for(const entry of projectCosts){
      try{
        const rate=rates.get(entry.id);
        const converted=convertCost(entry,rate,currency);
        const amount=BigInt(converted.numerator)*scale/BigInt(converted.denominator);
        if(entry.cost_basis==="estimated"){estimated+=amount;estimates++;}
        else {actual+=amount;actuals++;}
        if(converted.rateId)applied.set(rate.id,{source:rate.source_currency,target:rate.target_currency,
          value:rate.rate_decimal,date:rate.rate_date,name:rate.source_name});
      }catch{gaps++;}
    }
    if(canFinance){
      for(const order of projectOrders){
        try{
          const orderLines=lines.get(order.quotation_id)||[];
          const totals=quotationTotals(order,orderLines,costLines.get(order.quotation_id)||[]).amounts;
          if(!orderLines.length||!Object.keys(totals).length)throw Error("No order lines");
          let subtotal=0n;
          const converted=[];
          for(const [source,value] of Object.entries(totals)){
            if(source===currency){subtotal+=decimal(value);continue;}
            const matches=orderRates.get(order.quote_date+"/"+source)||[];
            if(matches.length!==1)throw Error("No unambiguous recorded order conversion");
            const rate=matches[0];
            subtotal+=decimal(value)*decimal(rate.rate_decimal)/scale;
            converted.push(rate);
          }
          ordered+=subtotal;pricedOrders++;
          for(const rate of converted)applied.set(rate.id,{source:rate.source_currency,target:rate.target_currency,
            value:rate.rate_decimal,date:rate.rate_date,name:rate.source_name});
        }catch{orderGaps++;}
      }
      budget+=estimated;budgetCount+=estimates;orderTotal+=ordered;orderCount+=pricedOrders;
      missingCosts+=gaps;missingOrders+=orderGaps;
    }
    const quotes=projectQuotes.get(project.id)||[],shipments=projectShipments.get(project.id)||[];
    const milestones=recordedMilestones({defined:Boolean(project.project_classification),products:selected.length,suppliers,required:required.length,missing:missing.length,quotes,orders:projectOrders,shipments,access});
    const candidate=candidates.get(project.id)||[];
    return {...project,supplier_count:access.products?suppliers:null,product_count:access.products?selected.length:null,order_count:access.orders?projectOrders.length:null,
      certification:access.certificates?(required.length?missing.length?"missing":"complete":"unassessed"):"restricted",
      missing:access.certificates?missing:[],...milestones,
      quotes:access.quotes?quotes.map(({reference,status,quote_date,supplier_name})=>({reference,status,quote_date,...(permits(user,"suppliers","GET")?{supplier_name}: {})})):null,
      orders:access.orders?projectOrders.map(({order_number,status})=>({order_number,status})):null,
      shipments:access.shipments?shipments.map(({reference,status,planned_arrival})=>({reference,status,planned_arrival})):null,
      ...(canOrder?{order_quotation_id:candidate.length===1?candidate[0].id:null}:{}),
      ...(canFinance?{finance:{target:currency,estimated:estimates?money(estimated):null,actual:actuals?money(actual):null,
        orders:pricedOrders?money(ordered):null,missing_costs:gaps,missing_orders:orderGaps,rates:[...applied.values()]}}:{})
    };
  });
  const active=projects.filter(project=>project.status==="active");
  const countries={};
  for(const project of active)countries[project.country_code]=(countries[project.country_code]||0)+1;
  const assessed=projects.filter(project=>["missing","complete"].includes(project.certification));
  const complete=assessed.filter(project=>project.certification==="complete").length;
  const queue={available:false};
  if(env.JOB_QUEUE_ENABLED==="true"&&await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='management_jobs'").first()){
    const isAdmin=user.roles.includes("administrator");
    const stats=await db.prepare(`SELECT SUM(CASE WHEN status IN ('queued','retrying') THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status='running' THEN 1 ELSE 0 END) AS running,
      SUM(CASE WHEN status='completed' AND finished_at>=? THEN 1 ELSE 0 END) AS completed FROM management_jobs`+
      (isAdmin?"":" WHERE actor_id=?")).bind(Date.now()-86400000,...(isAdmin?[]:[user.id])).first();
    Object.assign(queue,{available:true,scope:isAdmin?"all":"own",pending:stats?.pending||0,running:stats?.running||0,completed:stats?.completed||0});
  }
  return json({projects,can_order:canOrder,finance_allowed:canFinance,kpis:{active:active.length,countries,
    compliance:{percent:assessed.length?Math.round(complete*100/assessed.length):null,assessed:assessed.length,
      missing:assessed.length-complete,unassessed:projects.length-assessed.length},queue,
    ...(canFinance?{finance:{currency,budget:budgetCount?money(budget):null,orders:orderCount?money(orderTotal):null,
      missing_costs:missingCosts,missing_orders:missingOrders}}:{})
  }});
}
