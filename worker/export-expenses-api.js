import { latestFxRate } from "./latest-fx-rate.js";
import { permits } from "./access-policy.js";
import { convertCost } from "./fx-calculator.js";
import catalog from "../js/management-export-costs.json" with { type:"json" };
const items=new Map(catalog.flatMap(group=>group.items).map(item=>[item.id,item]));
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
const string=(v,max)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
const validDate=value=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
export async function exportExpensesApi(request,env,user){
  const roles=user?.roles||[];
  if(user?.status!=="active"||!roles.some(role=>role==="administrator"||role==="finance"))return reply({error:"Forbidden"},403);
  if(!env.DB)return reply({error:"Database unavailable"},503);
  if(!["GET","POST"].includes(request.method))return reply({error:"Method not allowed"},405);
  if(request.method==="POST"&&request.headers.get("origin")!==new URL(request.url).origin)return reply({error:"Invalid origin"},403);
  const db=env.DB, params=new URL(request.url).searchParams;
  let body={};
  if(request.method==="POST"){try{body=await request.json();}catch{return reply({error:"Invalid JSON"},400);}}
  const id=request.method==="GET"?params.get("project_id"):body?.project_id;
  if(!string(id,80))return reply({error:"Invalid project ID"},400);
  const project=await db.prepare("SELECT id,base_currency FROM projects WHERE id=?").bind(id).first();
  if(!project)return reply({error:"Project not found"},404);
  if(request.method==="GET"){
    const [expenses,notes,orders]=await db.batch([
      db.prepare(`SELECT c.*,e.details_json,r.rate_decimal,r.rate_date,r.source_currency,r.target_currency,r.source_name,r.id AS rate_id
        FROM cost_entries c JOIN project_events e ON e.project_id=c.project_id
          AND json_extract(e.details_json,'$.kind')='export_expense' AND json_extract(e.details_json,'$.cost_id')=c.id
        LEFT JOIN cost_conversions v ON v.cost_id=c.id AND v.target_currency=?
        LEFT JOIN fx_rates r ON r.id=v.fx_rate_id WHERE c.project_id=? ORDER BY c.transaction_date DESC,c.id LIMIT 500`).bind(project.base_currency,id),
      db.prepare("SELECT details_json FROM project_events WHERE project_id=? AND json_extract(details_json,'$.kind')='export_expense_notes' ORDER BY rowid DESC LIMIT 1").bind(id),
      db.prepare("SELECT o.id,o.order_number FROM purchase_orders o JOIN quotations q ON q.id=o.quotation_id WHERE q.project_id=? AND o.status<>'cancelled' ORDER BY o.order_number").bind(id)
    ]);
    const date=params.get("date"), currency=params.get("currency");
    const availableRates=validDate(date)&&/^[A-Z]{3}$/.test(currency||"")&&currency!==project.base_currency
      ?(await db.prepare(`SELECT id,rate_decimal,source_name FROM fx_rates WHERE rate_date=? AND source_currency=? AND target_currency=?
         ORDER BY source_name LIMIT 100`).bind(date,currency,project.base_currency).all()).results||[]:[];
    const rows=(expenses.results||[]).map(row=>{
      const meta=JSON.parse(row.details_json);
      let converted=null;
      try{converted=convertCost(row,row.rate_id?{...row,id:row.rate_id}:null,project.base_currency);}catch{}
      return {id:row.id,item:meta.item,custom_name:meta.custom_name||null,description:meta.description,
        order_id:meta.order_id||null,currency:row.currency,amount:row.amount_decimal,date:row.transaction_date,basis:row.cost_basis,
        rate:row.rate_decimal||null,rate_source:row.source_name||null,converted};
    });
    return reply({items:rows,base_currency:project.base_currency,rates:availableRates,orders:orders.results||[],
      notes:notes.results?.length?JSON.parse(notes.results[0].details_json).notes:""});
  }
  if(!permits(user,"cost_entries","POST"))return reply({error:"Forbidden"},403);
  if(body.action==="notes"){
    if(typeof body.notes!=="string"||body.notes.length>6000)return reply({error:"Invalid notes"},400);
    await db.prepare("INSERT INTO project_events(id,project_id,actor_id,action,details_json) VALUES (?,?,?,'updated',?)")
      .bind(crypto.randomUUID(),id,user.id,JSON.stringify({kind:"export_expense_notes",notes:body.notes.trim()})).run();
    return reply({saved:true});
  }
  const {item,custom_name="",description="",date,currency,amount,basis,order_id="",rate_id=""}=body;
  if((!items.has(item)&&item!=="other")||(item==="other"&&!string(custom_name,160))||
    typeof description!=="string"||description.length>3000||!validDate(date)||!(/^[A-Z]{3}$/).test(currency||"")||
    typeof amount!=="string"||!(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/).test(amount)||Number(amount)<=0||
    !["estimated","actual"].includes(basis)||typeof order_id!=="string"||order_id.length>80||typeof rate_id!=="string"||rate_id.length>80)
    return reply({error:"Invalid expense"},400);
  if(order_id&&!await db.prepare(`SELECT o.id FROM purchase_orders o JOIN quotations q ON q.id=o.quotation_id
      WHERE o.id=? AND q.project_id=? AND o.status<>'cancelled'`).bind(order_id,id).first())return reply({error:"Order does not belong to this project"},400);
  let selectedRate, publishedRate;
  if(currency!==project.base_currency){
    const rates=(await db.prepare(`SELECT * FROM fx_rates WHERE source_currency=? AND target_currency=? AND rate_date=?`+
      (rate_id?" AND id=?":" LIMIT 2")).bind(currency,project.base_currency,date,...(rate_id?[rate_id]:[])).all()).results||[];
    if(rate_id&&!rates.length)return reply({error:"Matching historical rate required"},400);
    if(!rate_id&&rates.length>1)return reply({error:"Choose a recorded exchange rate"},409);
    selectedRate=rates[0];
    if(!selectedRate&&date===new Date().toISOString().slice(0,10)){
      try{
        const candidate=await latestFxRate(currency,project.base_currency);
        if(candidate.rate_date===date&&!candidate.stale)publishedRate=candidate;
      }catch{}
    }
  }
  const cost=crypto.randomUUID();
  const metadata={kind:"export_expense",cost_id:cost,item,custom_name:item==="other"?custom_name.trim():"",description:description.trim(),order_id};
  const batch=[
    db.prepare("INSERT INTO cost_entries(id,project_id,transaction_date,cost_type,amount_decimal,currency,cost_basis,reference,recorded_by) VALUES(?,?,?,?,?,?,?,?,?)")
      .bind(cost,id,date,items.get(item)?.type||"other",amount,currency,basis,"Export expense · "+(items.get(item)?.name[0]||custom_name.trim()),user.id),
    db.prepare("INSERT INTO project_events(id,project_id,actor_id,action,details_json) VALUES(?,?,?,'updated',?)")
      .bind(crypto.randomUUID(),id,user.id,JSON.stringify(metadata))
  ];
  if(selectedRate)batch.push(db.prepare("INSERT INTO cost_conversions(cost_id,target_currency,fx_rate_id) VALUES(?,?,?)")
    .bind(cost,project.base_currency,selectedRate.id));
  if(publishedRate){
    batch.push(db.prepare(`INSERT INTO fx_rates(id,rate_date,source_currency,target_currency,rate_decimal,source_name,source_reference,recorded_by)
      VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(rate_date,source_currency,target_currency,source_name) DO NOTHING`)
      .bind(crypto.randomUUID(),date,currency,project.base_currency,publishedRate.rate_decimal,publishedRate.source_name,publishedRate.source_reference,user.id));
    batch.push(db.prepare(`INSERT INTO cost_conversions(cost_id,target_currency,fx_rate_id)
      SELECT ?,target_currency,id FROM fx_rates WHERE rate_date=? AND source_currency=? AND target_currency=? AND source_name=?`)
      .bind(cost,date,currency,project.base_currency,publishedRate.source_name));
  }
  await db.batch(batch);
  return reply({id:cost,conversion_missing:currency!==project.base_currency&&!selectedRate&&!publishedRate},201);
}
