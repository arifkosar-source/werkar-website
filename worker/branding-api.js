import { permits } from "./access-policy.js";

const organization="werkar";
const slots=new Set(["main","light","dark","favicon"]);
const defaults={
  organization_id:organization, brand_name:"WERKAR", primary_color:"#142b3b",
  website:"https://arifkosar-source.github.io/werkar-website/", contact:"", revision:"default"
};
const images={
  main:"/images/brand/werkar-logo-acik-yatay.svg",
  light:"/images/brand/werkar-logo-acik-yatay.svg",
  dark:"/images/brand/werkar-logo-koyu-yatay.svg",
  favicon:"/images/brand/werkar-amblem-kare.svg"
};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
async function enabled(db){
  return Boolean(db&&await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='organization_brand_assets'").first());
}
async function branding(db,available){
  if(!available)return {...defaults,images};
  const [config,media]=await db.batch([
    db.prepare("SELECT organization_id,brand_name,primary_color,website,contact,revision FROM organization_branding WHERE organization_id=?").bind(organization),
    db.prepare("SELECT slot FROM organization_brand_assets WHERE organization_id=?").bind(organization)
  ]);
  const state=config.results?.[0]||defaults;
  const uploaded=Object.fromEntries((media.results||[]).map(({slot})=>[
    slot,"/api/branding/assets/"+slot+"/"+state.revision
  ]));
  return {...state,images:{...images, ...(uploaded.main ? {light:uploaded.main,dark:uploaded.main} : {}), ...uploaded}};
}
function publicConfig(state){
  const {contact,website,...visible}=state;
  return visible;
}
function safeMedia(type,text){
  if(!["image/png","image/svg+xml"].includes(type)||typeof text!=="string"||text.length>175000||
     !/^[A-Za-z0-9+/]+={0,2}$/.test(text)||text.length%4!==0)return false;
  let bytes;
  try{bytes=Uint8Array.from(atob(text),character=>character.charCodeAt(0));}catch{return false;}
  if(type==="image/png"){
    if(bytes.length<33||!([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82].every((value,index)=>bytes[index]===value)))return false;
    const view=new DataView(bytes.buffer);
    return view.getUint32(16)>0&&view.getUint32(16)<=4096&&view.getUint32(20)>0&&view.getUint32(20)<=4096;
  }
  let svg;
  try{svg=new TextDecoder("utf-8",{fatal:true}).decode(bytes).trim().replace(/^<\?xml[^?]*\?>\s*/,"");}catch{return false;}
  if(!/^<svg(?:\s|>)/.test(svg)||!/<\/svg>\s*$/.test(svg)||/[&]|<!|<\?|\b(?:href|src|style|on[a-z]+)\s*=|url\s*\(|javascript:/i.test(svg))return false;
  const allowed=new Set(["svg","g","path","rect","circle","ellipse","line","polyline","polygon","text","tspan","title","desc"]);
  return [...svg.matchAll(/<\/?([A-Za-z][\w:-]*)/g)].every(match=>allowed.has(match[1]));
}
export async function brandingPublicApi(request,env){
  if(request.method!=="GET"&&request.method!=="HEAD")return reply({error:"Method not allowed"},405);
  const db=env.DB, path=new URL(request.url).pathname, available=await enabled(db);
  if(path==="/api/branding")return reply(publicConfig(await branding(db,available)));
  const match=/^\/api\/branding\/assets\/(main|light|dark|favicon)\/([a-f0-9-]{36})$/.exec(path);
  if(!match||!available)return reply({error:"Not found"},404);
  const asset=await db.prepare(`SELECT a.media_type,a.content_base64 FROM organization_brand_assets a
    JOIN organization_branding b USING(organization_id) WHERE a.organization_id=? AND a.slot=? AND b.revision=?`)
    .bind(organization,match[1],match[2]).first();
  if(!asset)return reply({error:"Not found"},404);
  return new Response(request.method==="HEAD"?null:Uint8Array.from(atob(asset.content_base64),c=>c.charCodeAt(0)),{headers:{
    "content-type":asset.media_type,"cache-control":"public,max-age=31536000,immutable",
    "content-security-policy":"default-src 'none'; sandbox","x-content-type-options":"nosniff"
  }});
}
export async function brandingAdminApi(request,env,user){
  if(user?.status!=="active"||!user.roles.includes("administrator"))return reply({error:"Forbidden"},403);
  const db=env.DB, available=await enabled(db);
  if(request.method==="GET")return reply({...await branding(db,available),editable:available});
  if(request.method!=="POST")return reply({error:"Method not allowed"},405);
  if(!available)return reply({error:"Brand storage is unavailable"},503);
  if(request.headers.get("origin")!==new URL(request.url).origin)return reply({error:"Invalid origin"},403);
  const raw=await request.text();
  if(raw.length>715000)return reply({error:"Brand assets too large"},413);
  let body;
  try{body=JSON.parse(raw);}catch{return reply({error:"Invalid brand data"},400);}
  const {name,color,website,contact,assets={},revision}=body||{};
  if(typeof name!=="string"||!name.trim()||name.length>100||!/^#[a-f0-9]{6}$/i.test(color||"")||
     typeof contact!=="string"||contact.length>1000||typeof website!=="string"||website.length>500||
     !assets||typeof assets!=="object"||Array.isArray(assets))return reply({error:"Invalid brand data"},400);
  if(website){try{if(new URL(website).protocol!=="https:")throw Error();}catch{return reply({error:"Website must use HTTPS"},400);}}
  const current=await branding(db,available);
  if(revision!==current.revision)return reply({error:"Brand settings changed. Reload and retry."},409);
  const next=crypto.randomUUID();
  const writes=[db.prepare(`INSERT INTO organization_branding(organization_id,brand_name,primary_color,website,contact,revision)
    VALUES(?,?,?,?,?,?) ON CONFLICT(organization_id) DO UPDATE SET brand_name=excluded.brand_name,
    primary_color=excluded.primary_color,website=excluded.website,contact=excluded.contact,
    revision=CASE WHEN organization_branding.revision=? THEN excluded.revision ELSE NULL END,updated_at=CURRENT_TIMESTAMP`)
    .bind(organization,name.trim(),color,website,contact.trim(),next,revision)];
  for(const [slot,media] of Object.entries(assets)){
    if(!slots.has(slot)||!safeMedia(media?.type,media?.base64))return reply({error:"Unsupported or unsafe logo file"},400);
    writes.push(db.prepare(`INSERT INTO organization_brand_assets(organization_id,slot,media_type,content_base64)
      VALUES(?,?,?,?) ON CONFLICT(organization_id,slot) DO UPDATE SET media_type=excluded.media_type,content_base64=excluded.content_base64`)
      .bind(organization,slot,media.type,media.base64));
  }
  try{await db.batch(writes);}catch(error){
    if(/NOT NULL constraint failed: organization_branding.revision/.test(String(error)))return reply({error:"Brand settings changed. Reload and retry."},409);
    throw error;
  }
  return reply(await branding(db,true));
}

export async function brandedDocumentApi(request,env,user){
  if(request.method!=="GET")return reply({error:"Method not allowed"},405);
  if(!env.DB)return reply({error:"Database unavailable"},503);
  const params=new URL(request.url).searchParams, type=params.get("type"), id=params.get("id");
  const definitions={
    quotation:["quotations","SELECT q.reference,q.quote_date,q.valid_until,q.currency,q.incoterm,q.named_place,q.status,p.name AS project FROM quotations q JOIN projects p ON p.id=q.project_id WHERE q.id=?"],
    order:["purchase_orders","SELECT o.order_number,o.status,o.created_at,q.reference,p.name AS project FROM purchase_orders o JOIN quotations q ON q.id=o.quotation_id JOIN projects p ON p.id=q.project_id WHERE o.id=?"],
    certificate:["product_compliance","SELECT c.requirement,c.market_country,c.status,c.evidence_url,c.verified_at,p.name AS product FROM product_compliance c JOIN products p ON p.id=c.product_id WHERE c.id=?"]
  };
  if(!Object.hasOwn(definitions,type)||!id||id.length>80)return reply({error:"Invalid document"},400);
  const [resource,sql]=definitions[type];
  if(!permits(user,resource,"GET"))return reply({error:"Forbidden"},403);
  const record=await env.DB.prepare(sql).bind(id).first();
  if(!record)return reply({error:"Record not found"},404);
  const state=await branding(env.DB,await enabled(env.DB));
  return reply({type,record,branding:state});
}
