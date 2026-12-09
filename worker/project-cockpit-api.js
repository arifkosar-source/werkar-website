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

export async function projectCockpitApi(request,env,user){
  if(!permits(user,"projects","GET"))return json({error:"Forbidden"},403);
  if(request.method!=="GET")return json({error:"Method not allowed"},405);
  if(!env.DB)return json({error:"Database unavailable"},503);
  const currency=new URL(request.url).searchParams.get("currency")||"CAD";
  if(!/^[A-Z]{3}$/.test(currency))return json({error:"Invalid currency"},400);
  const canFinance=user.roles.some(role=>role==="administrator"||role==="finance");
  const canOrder=permits(user,"purchase_order_preview","POST");
  const canSeeProducts=permits(user,"products","GET");
  const db=env.DB;
  const queries={
    projects:db.prepare(`SELECT p.id,p.code,p.name,p.country_code,p.city,p.project_type,p.base_currency,p.responsible,p.status,
      (SELECT json_extract(details_json,'$.project_classification') FROM project_events e
        WHERE e.project_id=p.id AND (action='created' OR (action='updated' AND json_extract(details_json,'$.kind')='project_profile'))
        ORDER BY e.rowid DESC LIMIT 1) AS project_classification
      FROM projects p ORDER BY code LIMIT 501`),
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
    orders:db.prepare(`SELECT q.project_id,q.id AS quotation_id,q.currency,q.quote_date,o.id,o.status,
      (SELECT COUNT(*) FROM shipments s WHERE s.purchase_order_id=o.id AND s.status IN ('delivered','closed')) AS delivered
      FROM purchase_orders o JOIN quotations q ON q.id=o.quotation_id WHERE o.status<>'cancelled' LIMIT 10001`),
    candidates:db.prepare("SELECT id,project_id FROM quotations WHERE status IN ('received','reviewed','accepted') ORDER BY id LIMIT 10001")
  };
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
    const steps=[
      project.project_classification?"complete":"pending",
      selected.length&&suppliers?"complete":"pending",
      required.length?missing.length?"pending":"complete":"unassessed",
      canFinance?projectCosts.length&&!gaps?"complete":"pending":"restricted",
      projectOrders.some(order=>order.delivered>0)?"complete":"pending"
    ];
    const assessable=steps.filter(status=>status!=="restricted"&&status!=="unassessed").length;
    const candidate=candidates.get(project.id)||[];
    return {...project,supplier_count:suppliers,product_count:selected.length,order_count:projectOrders.length,
      certification:required.length?missing.length?"missing":"complete":"unassessed",
      missing:canSeeProducts?missing:missing.map(({certificate})=>({certificate})),
      steps,progress:Math.round(steps.filter(status=>status==="complete").length*100/assessable),
      ...(canOrder?{order_quotation_id:candidate.length===1?candidate[0].id:null}:{}),
      ...(canFinance?{finance:{target:currency,estimated:estimates?money(estimated):null,actual:actuals?money(actual):null,
        orders:pricedOrders?money(ordered):null,missing_costs:gaps,missing_orders:orderGaps,rates:[...applied.values()]}}:{})
    };
  });
  const active=projects.filter(project=>project.status==="active");
  const countries={};
  for(const project of active)countries[project.country_code]=(countries[project.country_code]||0)+1;
  const assessed=projects.filter(project=>project.certification!=="unassessed");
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
