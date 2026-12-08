import { strict as assert } from "node:assert";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { latestFxRate } from "../worker/latest-fx-rate.js";
import { convertCost } from "../worker/fx-calculator.js";
import { exportExpensesApi } from "../worker/export-expenses-api.js";
import { projectCockpitApi } from "../worker/project-cockpit-api.js";
import certificates from "../js/management-form-certifications.json" with {type:"json"};
import expenseCatalog from "../js/management-export-costs.json" with {type:"json"};

const args = process.argv.slice(2);
if (args.some(arg => arg !== "--offline")) throw new Error("Usage: node scripts/seed-management-demo.mjs [--offline]");
const offline = args.includes("--offline");
const output = new URL("../.werkar-demo/", import.meta.url);
const migrations = new URL("../database/", import.meta.url);
const prefix = "demo-wrk-2026-ca01";
const id = suffix => prefix + "-" + suffix;
const projectId = id("project"), actor = id("actor"), supplierId = id("supplier");
const today = new Date().toISOString().slice(0,10);
const rates = new Map();
const currencyPairs = [["USD","1.3700"],["TRY","0.0315"]];
await Promise.all(currencyPairs.map(async ([source,fixture]) => {
  if (offline) {
    rates.set(source,{rate_date:today,rate_decimal:fixture,source_name:"WERKAR synthetic fixture",source_reference:"Offline demonstration only"});
    return;
  }
  try { rates.set(source,await latestFxRate(source,"CAD")); }
  catch { console.warn(source + "/CAD unavailable. Related calculations remain pending."); }
}));
const date = rates.get("USD")?.rate_date || today;
const event = (suffix,action,details) => insert("project_events",["id","project_id","actor_id","action","details_json"],
  [id(suffix),projectId,actor,action,JSON.stringify(details)]);
const statements = [];
const literal = value => value === null ? "NULL" : typeof value === "number" ? String(value) : "'" + value.replaceAll("'","''") + "'";
function insert(table, columns, values, conflict = "id") {
  statements.push("INSERT INTO " + table + " (" + columns.join(",") + ") VALUES (" + values.map(literal).join(",") + ") ON CONFLICT(" + conflict + ") DO NOTHING;");
}
insert("projects",["id","code","name","country_code","city","project_type","base_currency","responsible","status"],
  [projectId,"WRK-2026-CA01","Maple Leaf Residence — Toronto Konut Projesi","CA","Toronto, ON","residential","CAD","Arif Koşar","active"]);
event("created","created",{project_classification:"residential_multi_unit",synthetic:true});
insert("suppliers",["id","name","country_code","city","contact_name","email","phone"],
  [supplierId,"Anadolu Alüminyum & PVC Sistemleri A.Ş.","TR","İstanbul","Ahmet Yılmaz","satis@anadoludograma-test.com","+90 212 555 0101"]);
const products = [
  ["alu","ALU-TH80-CA","Isı Yalıtımlı Alüminyum Sürme Pencere Sistemi","TH80","80mm Profil, Üçlü Isıcam (Triple Glazing), Argon Gazlı, Low-E Kaplama",12,"1100"],
  ["pvc","PVC-PRO76-CA","76mm 6 Odacıklı PVC Açılır Pencere","PRO76","U-Factor: 1.1 W/m²K, EPDM Conta, Çelik Destek Saclı",24,"650"]
];
const required = ["nafs","a440s1","energy-star"].map(key => certificates.certificates.find(cert => cert.id === key));
const notes = required.map(cert => cert.fullName + " — " + cert.notes[1]).join("\n");
event("certification-notes","updated",{kind:"demo_certification_notes",product_ids:products.map(([key])=>id(key)),notes});
const expiration = new Date(Date.parse(today) + 60*86400000).toISOString().slice(0,10);
for (const [suffix,term] of [["dap","DAP"],["ddp","DDP"]]) {
  insert("quotations",["id","project_id","supplier_id","reference","quote_date","valid_until","currency","incoterm","named_place","status"],
    [id(suffix),projectId,supplierId,"DEMO-CA01-"+term,date,expiration,"USD",term,"Toronto, ON","received"]);
}
for (const [key,sku,name,model,specs,qty,price] of products) {
  insert("products",["id","sku","name","category","model","technical_specs"],
    [id(key),sku,name,"08 - Openings - Doors & Windows",model,specs]);
  insert("project_products",["project_id","product_id","quantity","unit"],[projectId,id(key),qty,"adet"],"project_id,product_id");
  insert("supplier_products",["supplier_id","product_id","supplier_reference"],[supplierId,id(key),sku],"supplier_id,product_id");
  insert("supplier_catalogue",["supplier_id","product_id","origin_country","unit_price","currency","unit"],
    [supplierId,id(key),"TR",price,"USD","each"],"supplier_id,product_id");
  for (const cert of required) {
    insert("product_compliance",["id","product_id","market_country","requirement","status"],
      [id(key+"-"+cert.id),id(key),"CA",cert.name,"unverified"]);
  }
  for (const term of ["dap","ddp"]) {
    insert("quotation_lines",["id","quotation_id","product_id","quantity_decimal","unit","unit_price_decimal"],
      [id(term+"-"+key),id(term),id(key),String(qty),"adet",price]);
  }
}
for (const [source,rate] of rates) {
  insert("fx_rates",["id","rate_date","source_currency","target_currency","rate_decimal","source_name","source_reference","recorded_by"],
    [id("rate-"+source+"-"+rate.rate_date+"-"+(offline?"fixture":"live")),rate.rate_date,source,"CAD",rate.rate_decimal,rate.source_name,rate.source_reference,actor],
    "rate_date,source_currency,target_currency,source_name");
}
const items = new Map(expenseCatalog.flatMap(group=>group.items.map(item=>[item.id,item])));
const expenses = [
  ["ispm15","1850","USD","12 adet özel ölçü pencere sandığı ve mühürleme bedeli."],
  ["main-freight","4200","USD","Ambarlı - Montreal Limanı 1x40' HC Konteyner Navlunu."],
  ["aci","150","CAD","Kanada gümrük güvenlik ön beyanı."],
  ["cargo","480","USD","Cam kırılma teminatı dahil tam kapsamlı sigorta."]
];
for (const [key,amount,currency,description] of expenses) {
  const item = items.get(key), costId = id(key);
  insert("cost_entries",["id","project_id","transaction_date","cost_type","amount_decimal","currency","cost_basis","reference","recorded_by"],
    [costId,projectId,date,item.type,amount,currency,"estimated",item.name[1],actor]);
  event(key+"-event","updated",{kind:"export_expense",cost_id:costId,item:key,description,order_id:""});
  const rate = rates.get(currency);
  if (rate) {
    statements.push(`INSERT INTO cost_conversions(cost_id,target_currency,fx_rate_id)
      SELECT c.id,r.target_currency,r.id FROM fx_rates r CROSS JOIN cost_entries c
      WHERE c.id=${literal(costId)} AND r.rate_date=c.transaction_date AND r.source_currency=c.currency
        AND r.target_currency='CAD' AND r.source_name=${literal(rate.source_name)}
      ON CONFLICT(cost_id,target_currency) DO NOTHING;`);
  }
}
event("expense-notes","updated",{kind:"export_expense_notes",notes:"Sentetik test projesi. Ödeme, sipariş veya gönderi başlatılmaz."});

mkdirSync(output,{recursive:true});
const dbPath = new URL(offline ? "management-offline.sqlite" : "management.sqlite",output);
const work = mkdtempSync(fileURLToPath(new URL("build-",output)));
const tempDb = join(work,"management.sqlite");
const db = new DatabaseSync(tempDb);
let ready = false;
try {
  db.exec("PRAGMA foreign_keys=ON; BEGIN IMMEDIATE");
  for (const file of readdirSync(migrations).filter(name=>/^\d{4}_.*\.sql$/.test(name)).sort()) {
    db.exec(readFileSync(new URL(file,migrations),"utf8"));
  }
  db.exec(statements.join("\n"));
  db.exec(statements.join("\n"));
  function prepare(sql, values = []) {
    const query = db.prepare(sql);
    return {bind:(...args)=>prepare(sql,args),all:async()=>({results:query.all(...values)}),
      first:async()=>query.get(...values)};
  }
  const env = { DB:{prepare,batch:statements=>Promise.all(statements.map(statement=>statement.all()))} };
  const user = {id:actor,roles:["administrator"],status:"active"};
  const root = "https://local.invalid/api/admin/";
  const exportResult = await exportExpensesApi(new Request(root+"export_expenses?project_id="+projectId),env,user);
  assert.equal(exportResult.status,200);
  const ledger = await exportResult.json();
  assert.equal(ledger.items.length,4);
  const cockpitResult = await projectCockpitApi(new Request(root+"project_cockpit"),env,user);
  assert.equal(cockpitResult.status,200);
  const cockpit = (await cockpitResult.json()).projects.find(project=>project.id===projectId);
  assert.equal(cockpit.product_count,2);
  assert.equal(cockpit.supplier_count,1);
  assert.equal(cockpit.missing.length,4);
  const usd = ledger.items.find(item=>item.currency==="USD"&&item.converted);
  if (usd) assert.deepEqual(usd.converted,convertCost(
    {transaction_date:usd.date,currency:"USD",amount_decimal:usd.amount},
    {id:usd.converted.rateId,source_currency:"USD",target_currency:"CAD",rate_date:usd.date,rate_decimal:usd.rate},"CAD"));
  db.exec("COMMIT");
  ready = true;
  console.log(JSON.stringify({database:fileURLToPath(dbPath),project:cockpit.code,expenses:ledger.items.length,
    missing_conversions:cockpit.finance.missing_costs,estimated_cad:cockpit.finance.estimated,
    rates:[...rates.entries()].map(([source,rate])=>[source,rate.rate_date,rate.source_name])},null,2));
} finally {
  db.close();
  try { if (ready) renameSync(tempDb,fileURLToPath(dbPath)); }
  finally { rmSync(work,{recursive:true,force:true}); }
}
writeFileSync(new URL(offline ? "management-seed-offline.sql" : "management-seed.sql",output),statements.join("\n")+"\n");
writeFileSync(new URL("certificate-notes.txt",output),notes+"\n");
