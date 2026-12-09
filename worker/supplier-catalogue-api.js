import { permits } from "./access-policy.js";
import { latestFxRate } from "./latest-fx-rate.js";
import { decimal, simulate } from "../js/management-simulator.js";

const json = (value,status=200) => new Response(JSON.stringify(value),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
const roles = (user,allowed) => user?.status==="active" && user.roles.some(role=>allowed.includes(role));
const supportedCurrencies = new Set(Intl.supportedValuesOf("currency"));
const codes = value => supportedCurrencies.has(value);
const countries = value => typeof value==="string" && /^[A-Z]{2}$/.test(value) && new Intl.DisplayNames(["en"],{type:"region",fallback:"none"}).of(value);
const units = new Set(["each","m2","m"]);
const str = (value,max) => typeof value==="string" && !!value.trim() && value.length<=max;
function webUrl(value) {
  if (!value) return null;
  try { const url=new URL(value); return url.protocol==="https:"&&!url.username&&!url.password&&url.href.length<=1000?url.href:null; }
  catch { return null; }
}
async function rateFor(db,base,target,locked) {
  if (base===target) return {rate_decimal:"1",source_name:"Same currency"};
  if (locked) return db.prepare("SELECT * FROM fx_rates WHERE id=? AND source_currency=? AND target_currency=?").bind(locked,base,target).first();
  try { return await latestFxRate(base,target); } catch { return null; }
}
async function importRows(db,body) {
  if (!str(body.supplier_id,80) || !Array.isArray(body.rows) || !body.rows.length || body.rows.length>14) return json({error:"Invalid import"},400);
  if (!await db.prepare("SELECT id FROM suppliers WHERE id=?").bind(body.supplier_id).first()) return json({error:"Supplier not found"},404);
  const seen=new Set(), errors=[], writes=[];
  for (const [index,row] of body.rows.entries()) {
    if (!row || !str(row.sku,80) || !str(row.name,200) || !str(row.category,120) || !countries(row.origin_country) ||
        !units.has(row.unit) || (row.unit_price!=="" && (decimal(row.unit_price)===null || !codes(row.currency))) ||
        (row.unit_price==="" && row.currency) || (row.catalogue_url && !webUrl(row.catalogue_url)) ||
        (row.image_url && !webUrl(row.image_url)) || (row.model && !str(row.model,160)) ||
        (row.technical_specs && !str(row.technical_specs,10000))) {
      errors.push({index,error:"Invalid product, country, price, currency or URL"}); continue;
    }
    const sku=row.sku.trim();
    if (seen.has(sku.toUpperCase())) {errors.push({index,error:"Duplicate SKU in this import"});continue;}
    seen.add(sku.toUpperCase());
    writes.push(db.prepare(`INSERT INTO products(id,sku,name,category,model,technical_specs)
      VALUES(?,?,?,?,?,?) ON CONFLICT(sku) DO NOTHING`).bind(crypto.randomUUID(),sku,row.name.trim(),row.category.trim(),row.model||null,row.technical_specs||null));
    writes.push(db.prepare(`INSERT INTO supplier_products(supplier_id,product_id) SELECT ?,id FROM products WHERE sku=?
      ON CONFLICT(supplier_id,product_id) DO NOTHING`).bind(body.supplier_id,sku));
    writes.push(db.prepare(`INSERT INTO supplier_catalogue(supplier_id,product_id,origin_country,unit_price,currency,unit,catalogue_url,image_url)
      SELECT ?,id,?,?,?,?,?,? FROM products WHERE sku=? ON CONFLICT(supplier_id,product_id) DO UPDATE SET origin_country=excluded.origin_country,
      unit_price=excluded.unit_price,currency=excluded.currency,unit=excluded.unit,catalogue_url=excluded.catalogue_url,image_url=excluded.image_url`)
      .bind(body.supplier_id,row.origin_country,row.unit_price||null,row.currency||null,row.unit,webUrl(row.catalogue_url),webUrl(row.image_url),sku));
  }
  if (writes.length) await db.batch(writes);
  return json({saved:writes.length/3,errors});
}
async function transfer(db,body,user,canOrder) {
  if (!str(body.project_id,80)||!Array.isArray(body.lines)||!body.lines.length||body.lines.length>20||
    !Array.isArray(body.expenses)||body.expenses.length>40||!str(body.key,80)||
    (body.action==="order"&&(!canOrder||!str(body.named_place,300)))) return json({error:"Invalid transfer or permission"},400);
  const project=await db.prepare("SELECT id,base_currency,status FROM projects WHERE id=?").bind(body.project_id).first();
  if (!project||!["draft","planning","active"].includes(project.status))return json({error:"Choose an open project"},409);
  const key="catalogue:"+user.id+":"+body.key;
  const previous=await db.prepare("SELECT project_id,details_json FROM project_events WHERE id=?").bind(key).first();
  if(previous) {
    const saved=JSON.parse(previous.details_json);
    return previous.project_id===project.id&&saved.action===body.action?json({quotation_id:saved.quotation_id}):json({error:"Transfer key already used"},409);
  }
  const lines=body.lines, target=project.base_currency;
  const chosenRates=new Map(), selected=new Set();
  for(const line of lines){
    if(!line||!str(line.supplier_id,80)||!str(line.product_id,80)||!units.has(line.unit)||
       !codes(line.currency)||decimal(line.unit_price)===null||!decimal(line.quantity)||
       (line.rate_id&&!str(line.rate_id,80))||selected.has(line.product_id)) return json({error:"Invalid or duplicate product"},400);
    selected.add(line.product_id);
    chosenRates.set(line.currency+"/"+(line.rate_id||""),{currency:line.currency,id:line.rate_id});
  }
  const unlinked=await db.prepare(`SELECT 1 FROM json_each(?) j WHERE NOT EXISTS(
    SELECT 1 FROM supplier_products sp WHERE sp.supplier_id=json_extract(j.value,'$.supplier_id')
      AND sp.product_id=json_extract(j.value,'$.product_id')) LIMIT 1`).bind(JSON.stringify(lines)).first();
  if(unlinked)return json({error:"Product is not linked to that supplier"},409);
  const confirmed=new Map(await Promise.all([...chosenRates].map(async ([key,rate])=>[key,await rateFor(db,rate.currency,target,rate.id)])));
  const priced=lines.map(line=>{
    const rate=confirmed.get(line.currency+"/"+(line.rate_id||""));
    return {...line,rate:rate?.rate_decimal,rate_date:rate?.rate_date,rate_source:rate?.source_name,rate_stale:rate?.stale||false};
  });
  const result=simulate({...body,lines:priced});
  if(!result)return json({error:"Missing rate, prices or invalid scenario"},422);
  const quote=body.action==="order"?crypto.randomUUID():null;
  const writes=[];
  if(quote){
    const supplier=lines[0].supplier_id;
    if(lines.some(line=>line.supplier_id!==supplier))return json({error:"Use one supplier per order draft"},409);
    writes.push(db.prepare(`INSERT INTO quotations(id,project_id,supplier_id,reference,quote_date,currency,incoterm,named_place,status)
      VALUES(?,?,?,?,?,?,?,?,'draft')`).bind(quote,project.id,supplier,"SIM-"+quote.slice(0,12),new Date().toISOString().slice(0,10),target,body.term,body.named_place.trim()));
    for(const [index,line] of lines.entries()){
      const unitPrice=(Number(result.rows[index].sale)/Number(line.quantity)).toFixed(6);
      if(decimal(unitPrice)===null)return json({error:"Draft unit price exceeds supported range"},422);
      writes.push(db.prepare("INSERT INTO quotation_lines(id,quotation_id,product_id,quantity_decimal,unit,unit_price_decimal,notes) VALUES(?,?,?,?,?,?,?)")
        .bind(crypto.randomUUID(),quote,line.product_id,line.quantity,line.unit,unitPrice,"Estimated selling price including allocated costs and markup"));
    }
  }else{
    for(const line of lines)writes.push(db.prepare(`INSERT INTO project_products(project_id,product_id,quantity,unit) VALUES(?,?,?,?)
      ON CONFLICT(project_id,product_id) DO NOTHING`).bind(project.id,line.product_id,Number(line.quantity),line.unit));
  }
  writes.push(db.prepare("INSERT INTO project_events(id,project_id,actor_id,action,details_json) VALUES (?,?,?,'updated',?)")
    .bind(key,project.id,user.id,JSON.stringify({kind:"supplier_catalogue_simulation",action:body.action,quotation_id:quote,target,lines:priced,
      expenses:body.expenses,term:body.term,markup:body.markup,allocation:body.allocation,result})));
  try{await db.batch(writes);}catch(error){
    if(/UNIQUE constraint failed: project_events.id/.test(String(error)))return json({error:"Transfer already saved. Refresh before retrying."},409);
    throw error;
  }
  return json({quotation_id:quote,result},201);
}
export async function supplierCatalogueApi(request,env,user) {
  if (!permits(user,"suppliers","GET")||!permits(user,"products","GET"))return json({error:"Forbidden"},403);
  const db=env.DB, params=new URL(request.url).searchParams;
  if (!db)return json({error:"Database unavailable"},503);
  const canPrice=roles(user,["administrator","procurement","project_manager"]);
  const canOrder=roles(user,["administrator","procurement"]);
  const available=Boolean(await db.prepare("SELECT name FROM sqlite_master WHERE name='supplier_catalogue' AND type='table'").first());
  if(request.method==="GET"){
    if(params.get("mode")==="rate"){
      if(!canPrice)return json({error:"Forbidden"},403);
      const base=params.get("base"),target=params.get("target");
      if(!codes(base)||!codes(target))return json({error:"Invalid currency"},400);
      const locked=base===target?[]:(await db.prepare(`SELECT id,rate_date,rate_decimal,source_name FROM fx_rates
        WHERE source_currency=? AND target_currency=? ORDER BY rate_date DESC LIMIT 30`).bind(base,target).all()).results;
      const current=await rateFor(db,base,target,null);
      return json({current,locked});
    }
    const projectId=params.get("project_id");
    if(projectId!==null&&!str(projectId,80))return json({error:"Invalid project ID"},400);
    const itemQuery=db.prepare(`SELECT p.id AS product_id,p.sku,p.name,p.category,p.model,p.technical_specs,
        s.id AS supplier_id,s.name AS supplier,s.country_code AS supplier_country,
        ${available?"c.origin_country, COALESCE(c.catalogue_url,p.catalogue_url) AS catalogue_url, COALESCE(c.image_url,p.image_url) AS image_url":"NULL AS origin_country,p.catalogue_url,p.image_url"},
        ${available?"COALESCE(c.unit,'each')":"'each'"} AS unit,
        ${available&&canPrice?"c.unit_price,c.currency":"NULL AS unit_price,NULL AS currency"}
        FROM supplier_products sp JOIN suppliers s ON s.id=sp.supplier_id JOIN products p ON p.id=sp.product_id
        ${available?"LEFT JOIN supplier_catalogue c ON c.supplier_id=s.id AND c.product_id=p.id":""}
        ${projectId?"WHERE EXISTS (SELECT 1 FROM project_products pp WHERE pp.project_id=? AND pp.product_id=p.id)":""}
        ORDER BY s.name,p.sku LIMIT 2001`);
    const [items,suppliers]=await db.batch([
      projectId?itemQuery.bind(projectId):itemQuery,
      db.prepare("SELECT id,name FROM suppliers ORDER BY name LIMIT 2001")
    ]);
    if(items.results.length>2000||suppliers.results.length>2000)return json({error:"Catalogue capacity exceeded"},413);
    return json({items:items.results.map(row=>({...row,catalogue_url:webUrl(row.catalogue_url),image_url:webUrl(row.image_url)})),
      suppliers:suppliers.results,can_price:canPrice,can_import:canOrder&&available,can_order:canOrder,storage_available:available});
  }
  if(request.method!=="POST")return json({error:"Method not allowed"},405);
  if(!canPrice||request.headers.get("origin")!==new URL(request.url).origin)return json({error:"Forbidden"},403);
  const raw=await request.text();
  if(raw.length>300000)return json({error:"Import exceeds size limit"},413);
  let body;
  try{body=JSON.parse(raw);}catch{return json({error:"Invalid data"},400);}
  if(body?.action==="import"){
    if(!canOrder)return json({error:"Forbidden"},403);
    return available?importRows(db,body):json({error:"Catalogue storage is unavailable"},503);
  }
  if(body?.action==="order"&&!canOrder)return json({error:"Forbidden"},403);
  if(["project","order"].includes(body?.action))return transfer(db,body,user,canOrder);
  return json({error:"Invalid action"},400);
}
