import {latestFxRate} from "./latest-fx-rate.js";
import {costReport} from "./cost-report.js";
import {lookupCadRate} from "./boc-rates.js";
import {convertCost} from "./fx-calculator.js";
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
const str=(v,n)=>typeof v==="string"&&v.trim().length>0&&v.length<=n;
const date=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const currency=v=>typeof v==="string"&&/^[A-Z]{3}$/.test(v);
const decimal=(v,n)=>typeof v==="string"&&new RegExp("^(0|[1-9][0-9]{0,11})(\\.[0-9]{1,"+n+"})?$").test(v);
export async function fxApi(request,env,actor){
 if(!actor)return json({error:"Unauthorized"},401);
 if(!env.DB)return json({error:"Database unavailable"},503);
 const table=new URL(request.url).pathname.split("/").pop();
 if(table==="cost_report"){
 if(request.method!=="GET")return json({error:"Method not allowed"},405);
 const p=new URL(request.url).searchParams,id=p.get("project_id"),target=p.get("currency");
 const from=p.get("from")||null,to=p.get("to")||null;
 if(!str(id,80)||!currency(target)||from&&!date(from)||to&&!date(to)||from&&to&&from>to)return json({error:"Invalid report parameters"},400);
 const filters=(from?" AND e.transaction_date>=?":"")+(to?" AND e.transaction_date<=?":""),bounds=[...(from?[from]:[]),...(to?[to]:[])];
 const [project,entries,rates]=await env.DB.batch([env.DB.prepare("SELECT id FROM projects WHERE id=?").bind(id),env.DB.prepare("SELECT e.* FROM cost_entries e WHERE e.project_id=?"+filters).bind(id,...bounds),env.DB.prepare("SELECT c.cost_id,r.* FROM cost_conversions c JOIN fx_rates r ON r.id=c.fx_rate_id JOIN cost_entries e ON e.id=c.cost_id WHERE e.project_id=? AND c.target_currency=?"+filters).bind(id,target,...bounds)]);
 if(!project.results?.length)return json({error:"Project not found"},404);
 return json({...costReport(entries.results||[],new Map((rates.results||[]).map(r=>[r.cost_id,r])),target),scope:"project",from,to});
 }
 if(table==="fx_lookup"){
 if(request.method!=="GET")return json({error:"Method not allowed"},405);
 const p=new URL(request.url).searchParams;
 if(p.get("mode")==="latest"){
 const base=p.get("base"),quote=p.get("quote");
 if(!currency(base)||!currency(quote)||base===quote)return json({error:"Invalid currency pair"},400);
 try{return json(await latestFxRate(base,quote,fetch,Date.now,p.get("refresh")==="1"))}catch{return json({error:"Reference provider unavailable"},502)}
 }
 const c=p.get("currency"),d=p.get("date");
 if(!currency(c)||c==="CAD"||!date(d))return json({error:"Invalid currency or date"},400);
 try{const rate=await lookupCadRate(c,d);return rate?json(rate):json({error:"No published rate for requested date"},404)}catch{return json({error:"Reference provider unavailable"},502)}
 }
 if(!["fx_rates","cost_entries","cost_conversions"].includes(table))return json({error:"Not found"},404);
 if(request.method==="GET"){const r=await env.DB.prepare("SELECT * FROM "+table+" LIMIT 500").all();return json({items:r.results||[]})}
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 let b;try{b=await request.json()}catch{return json({error:"Invalid JSON"},400)}
 if(!b||typeof b!=="object"||Array.isArray(b))return json({error:"Invalid payload"},400);
 let fields;
 if(table==="fx_rates"){
 if(!date(b.rate_date)||!currency(b.source_currency)||!currency(b.target_currency)||b.source_currency===b.target_currency||!decimal(b.rate_decimal,12)||Number(b.rate_decimal)<=0||!str(b.source_name,200)||!str(b.source_reference,500))return json({error:"Invalid rate"},400);
 fields=["rate_date","source_currency","target_currency","rate_decimal","source_name","source_reference"];
 }else if(table==="cost_entries"){
 if(!str(b.project_id,80)||!date(b.transaction_date)||!currency(b.currency)||!decimal(b.amount_decimal,6)||!["estimated","actual"].includes(b.cost_basis)||!["product","packing","insurance","freight","customs","tax","local_delivery","installation","other"].includes(b.cost_type)||!str(b.reference,300))return json({error:"Invalid cost"},400);
 if(!await env.DB.prepare("SELECT id FROM projects WHERE id=?").bind(b.project_id).first())return json({error:"Project not found"},404);
 fields=["project_id","transaction_date","cost_type","amount_decimal","currency","cost_basis","reference"];
 }else{
 if(!str(b.cost_id,80)||!str(b.fx_rate_id,80)||!currency(b.target_currency))return json({error:"Invalid conversion"},400);
 const cost=await env.DB.prepare("SELECT * FROM cost_entries WHERE id=?").bind(b.cost_id).first(),rate=await env.DB.prepare("SELECT * FROM fx_rates WHERE id=?").bind(b.fx_rate_id).first();
 if(!cost||!rate)return json({error:"Record not found"},404);
 if(cost.currency===b.target_currency)return json({error:"Conversion unnecessary"},400);
 let result;try{result=convertCost(cost,rate,b.target_currency)}catch{return json({error:"Matching historical rate required"},400)}
 try{await env.DB.prepare("INSERT INTO cost_conversions(cost_id,target_currency,fx_rate_id) VALUES(?,?,?)").bind(b.cost_id,b.target_currency,b.fx_rate_id).run()}catch(e){if(String(e).includes("UNIQUE constraint failed"))return json({error:"Conversion already recorded"},409);throw e}
 return json(result,201);
 }
 const id=crypto.randomUUID();
 try{await env.DB.prepare("INSERT INTO "+table+"(id,"+fields.join(",")+",recorded_by) VALUES("+Array(fields.length+2).fill("?").join(",")+")").bind(id,...fields.map(k=>b[k]),actor).run()}catch(e){if(String(e).includes("UNIQUE constraint failed"))return json({error:"Duplicate record"},409);throw e}
 return json({id},201);
}
