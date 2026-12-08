import { latestFxRate } from "./latest-fx-rate.js";

const roles = new Set(["administrator","project_manager","procurement"]);
const statuses = new Set(["review","revision","approved","rejected"]);
const terms = new Set(["EXW","FCA","CPT","CIP","DAP","DPU","DDP","FAS","FOB","CFR","CIF"]);
const currencies = new Set(Intl.supportedValuesOf("currency"));
const maxPdf = 8 * 1024 * 1024;
const reply = (data,status=200) => new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json","cache-control":"private, no-store"}});
const nonempty = (value,max) => typeof value==="string"&&value.trim().length>0&&value.length<=max;
const date = value => typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
const fields = ["supplier_id","reference","quote_date","valid_until","amount","currency","incoterm","lead_days","status","notes"];
function valid(data) {
  return nonempty(data.supplier_id,80)&&nonempty(data.reference,100)&&date(data.quote_date)&&date(data.valid_until)&&
    data.valid_until>=data.quote_date&&typeof data.amount==="string"&&/^(0|[1-9]\d{0,8})(\.\d{1,4})?$/.test(data.amount)&&
    Number(data.amount)>0&&currencies.has(data.currency)&&terms.has(data.incoterm)&&/^\d{1,4}$/.test(data.lead_days)&&
    statuses.has(data.status)&&typeof data.notes==="string"&&data.notes.length<=2000;
}
function inProjectCurrency(amount,rate,currency) {
  const decimal=value=>{
    const [whole,fraction=""]=value.split(".");
    return BigInt(whole+fraction)*10n**BigInt(12-fraction.length);
  };
  const digits=new Intl.NumberFormat("en",{style:"currency",currency}).resolvedOptions().maximumFractionDigits;
  const divisor=10n**BigInt(24-digits);
  const minor=(decimal(amount)*decimal(rate)+divisor/2n)/divisor;
  const power=10n**BigInt(digits);
  return digits?(minor/power)+"."+String(minor%power).padStart(digits,"0"):String(minor);
}
export async function quotationDocumentsApi(request,env,user) {
  if(user?.status!=="active"||!user.roles.some(role=>roles.has(role)))return reply({error:"Forbidden"},403);
  const db=env.DB, bucket=env.QUOTE_DOCUMENTS, params=new URL(request.url).searchParams;
  const projectId=params.get("project_id"), id=params.get("id");
  if(!db||!bucket||!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='quotation_documents'").first())
    return reply({error:"Document storage is not configured"},503);
  if(!nonempty(projectId,80)||(id&&!/^[a-f0-9-]{36}$/.test(id)))return reply({error:"Invalid project or document"},400);
  const project=await db.prepare("SELECT id,base_currency FROM projects WHERE id=?").bind(projectId).first();
  if(!project)return reply({error:"Project not found"},404);
  const current=id?await db.prepare("SELECT id,status FROM quotation_documents WHERE project_id=? AND id=?").bind(projectId,id).first():null;
  if(id&&!current)return reply({error:"Document not found"},404);
  if(request.method==="GET"){
    if(id){
      const object=await bucket.get(projectId+"/"+id);
      if(!object)return reply({error:"PDF not found"},404);
      return new Response(object.body,{headers:{"content-type":"application/pdf","content-disposition":"inline","x-content-type-options":"nosniff","cache-control":"private, no-store"}});
    }
    const {results}=await db.prepare(`SELECT d.*,s.name AS supplier,q.id AS quotation_id FROM quotation_documents d
      JOIN suppliers s ON s.id=d.supplier_id LEFT JOIN quotations q ON q.project_id=d.project_id AND q.supplier_id=d.supplier_id AND q.reference=d.reference
      WHERE d.project_id=? ORDER BY d.quote_date DESC,d.id LIMIT 100`).bind(projectId).all();
    const rates=new Map([[project.base_currency,{rate_decimal:"1"}]]);
    for(const currency of new Set(results.map(row=>row.currency))){
      if(rates.has(currency))continue;
      rates.set(currency,null);
      if(rates.size>12)continue;
    }
    await Promise.all([...rates.keys()].slice(1,12).map(async currency=>{
      try{rates.set(currency,await latestFxRate(currency,project.base_currency));}catch{}
    }));
    return reply({currency:project.base_currency,items:results.map(row=>{
      const rate=rates.get(row.currency);
      return {...row,converted:rate?inProjectCurrency(row.amount,rate.rate_decimal,project.base_currency):null,rate_date:rate?.rate_date||null};
    })});
  }
  if(request.method!=="POST")return reply({error:"Method not allowed"},405);
  if(request.headers.get("origin")!==new URL(request.url).origin)return reply({error:"Forbidden"},403);
  const size=Number(request.headers.get("content-length"));
  if(size>maxPdf+16000)return reply({error:"PDF exceeds 8 MiB"},413);
  let body;
  try{body=await request.formData();}catch{return reply({error:"Invalid form"},400);}
  const data=Object.fromEntries(fields.map(key=>[key,body.get(key)]));
  if(!valid(data))return reply({error:"Check quotation fields"},400);
  if(!await db.prepare("SELECT id FROM suppliers WHERE id=?").bind(data.supplier_id).first())return reply({error:"Supplier not found"},404);
  const values=fields.map(key=>key==="lead_days"?Number(data[key]):data[key].trim());
  try{
    if(id){
      await db.prepare("UPDATE quotation_documents SET "+fields.map(key=>key+"=?").join(",")+" WHERE project_id=? AND id=?").bind(...values,projectId,id).run();
      return reply({id});
    }
    const file=body.get("pdf");
    if(!file||typeof file.arrayBuffer!=="function"||file.size<8||file.size>maxPdf||!file.name.toLowerCase().endsWith(".pdf")||
       new TextDecoder().decode(await file.slice(0,5).arrayBuffer())!=="%PDF-")return reply({error:"Select a valid PDF of up to 8 MiB"},400);
    const key=crypto.randomUUID(), objectKey=projectId+"/"+key;
    await bucket.put(objectKey,file.stream(),{httpMetadata:{contentType:"application/pdf"}});
    try{
      await db.prepare("INSERT INTO quotation_documents(id,project_id,"+fields.join(",")+",filename) VALUES("+Array(fields.length+3).fill("?").join(",")+")")
        .bind(key,projectId,...values,file.name.slice(0,255)).run();
    }catch(error){await bucket.delete(objectKey);throw error;}
    return reply({id:key},201);
  }catch(error){
    if(/UNIQUE constraint failed/.test(String(error)))return reply({error:"This supplier already has that reference in the project"},409);
    throw error;
  }
}
