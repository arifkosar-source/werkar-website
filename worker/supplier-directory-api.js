import '../js/business-card-parser.js';
const standardTitles=new Set(globalThis.werkarCardParser.titleKeys);
import {permits} from "./access-policy.js";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'private, no-store'}});
const specs={
 company:{table:'supplier_directory_companies',fields:{name:200,status:12,sector:30,phone:60,fax:60,website:400,email:254,notes:1000},required:['name','status'],statuses:['prospect','active','passive']},
 contact:{table:'supplier_directory_contacts',fields:{first_name:100,last_name:100,title:160,standard_title:40,email:254,mobile:60,phone:60,notes:1000,status:12},required:['first_name','last_name','status'],statuses:['active','passive']}
};
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=80;
function normalize(spec,body){
 const row={};
 for(const [k,max] of Object.entries(spec.fields)){
  const value=body[k];if(value!=null&&typeof value!=='string')throw Error(k);
  let s=k==='title'?(value||''):(value||'').trim();if(s.length>max||(spec.required.includes(k)&&!s))throw Error(k);
  if(s&&k==='standard_title'&&!standardTitles.has(s))throw Error(k);
  if(s&&k==='sector'&&!['windows_doors','glass','hardware','construction','logistics','food','retail','services','other'].includes(s))throw Error(k);
  if(s&&k==='email'&&!/^[A-Za-z0-9.!#$%&'*+/=^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(s))throw Error(k);
  if(s&&['mobile','phone','fax'].includes(k)&&!/^[+0-9 ().-]{3,60}$/.test(s))throw Error(k);
  if(s&&k==='website'){
   if(!/^https?:\/\//i.test(s)){if(/^[a-z][a-z0-9+.-]*:/i.test(s)||s.startsWith('//'))throw Error(k);s='https://'+s;}
   const u=new URL(s);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||!u.hostname.includes('.')||/\s/.test(s)||u.href.length>max)throw Error(k);s=u.href;
  }
  row[k]=s||null;
 }
 if(!spec.statuses.includes(row.status))throw Error('status');
 return row;
}
// Preserve original display values; compare only server-generated identities.
const nameKey=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/i\u0307/g,'i').replace(/ı/g,'i').trim().replace(/\s+/gu,' ');
const emailKey=value=>value?String(value).normalize('NFKC').trim().toLowerCase():null;
function mobileKey(value){
 if(!value)return null;const v=String(value).trim();if(!/^\+?[0-9 ().-]+$/.test(v))return null;
 const digits=v.replace(/\D/g,'');if(digits.length<7||digits.length>15)return null;
 return v.startsWith('+')?'intl:'+digits:digits.startsWith('00')&&digits.length>8?'intl:'+digits.slice(2):'local:'+digits;
}
const samePersonClause=`((? IS NOT NULL AND email_key=?) OR (? IS NOT NULL AND mobile_key=?) OR NOT ((? IS NOT NULL AND email_key IS NOT NULL AND email_key<>?) OR (? IS NOT NULL AND mobile_key IS NOT NULL AND mobile_key<>?)))`;
async function duplicateResponse(db,kind,row,parent,exclude=null){
 if(kind==='company'){
  const same=await db.prepare('SELECT id FROM supplier_directory_companies WHERE name_key=? AND (? IS NULL OR id<>?) LIMIT 1').bind(row.name_key,exclude,exclude).first();
  return json({error:'Company name already exists; review existing company. Distinct legal entities need manual disambiguation.',code:'directory-company-duplicate',existingId:same?.id||null},409);
 }
 const same=await db.prepare('SELECT id FROM supplier_directory_contacts WHERE company_id=? AND name_key=? AND (? IS NULL OR id<>?) AND '+samePersonClause+' ORDER BY id LIMIT 1').bind(parent,row.name_key,exclude,exclude,row.email_key,row.email_key,row.mobile_key,row.mobile_key,row.email_key,row.email_key,row.mobile_key,row.mobile_key).first();
 return json({error:'Possible same person already exists; review existing contact. No records merged.',code:'directory-person-duplicate',existingId:same?.id||null},409);
}
export async function supplierDirectoryApi(request,env,user){
 if(!user)return json({error:'Unauthorized'},401);
 if(!['GET','POST'].includes(request.method))return json({error:'Method not allowed'},405);
 if(!permits(user,'supplier_directory',request.method)||!validId(user.id))return json({error:'Forbidden'},403);
 if(new URL(request.url).pathname!=='/api/admin/supplier_directory')return json({error:'Not found'},404);
 if(request.method==='POST'&&request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Invalid origin'},403);
 if(!env.DB)return json({error:'Database unavailable'},503);
 const db=env.DB;
 if(request.method==='GET'){
  const [companies,contacts]=await db.batch([
   db.prepare('SELECT id,supplier_id,'+Object.keys(specs.company.fields).join(',')+',version,created_at,updated_at FROM supplier_directory_companies ORDER BY name COLLATE NOCASE,id'),
   db.prepare('SELECT id,company_id,'+Object.keys(specs.contact.fields).join(',')+',version,created_at,updated_at FROM supplier_directory_contacts ORDER BY last_name COLLATE NOCASE,first_name COLLATE NOCASE,id')
  ]);
  return json({companies:companies.results||[],contacts:contacts.results||[]});
 }
 if(request.method!=='POST')return json({error:'Method not allowed'},405);
 let body;
 try{const raw=await request.text();if(raw.length>12000)return json({error:'Invalid payload'},400);body=JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
 if(!body||typeof body!=='object'||!Object.hasOwn(specs,body.kind))return json({error:'Invalid kind'},400);
 const spec=specs[body.kind];let row;
 try{row=normalize(spec,body)}catch{return json({error:'Invalid field'},400)}
 row.name_key=nameKey(body.kind==='company'?row.name:row.first_name+' '+row.last_name);if(!row.name_key)return json({error:'Invalid name'},400);
 if(body.kind==='contact'){row.email_key=emailKey(row.email);row.mobile_key=mobileKey(row.mobile)}
 const columns=Object.keys(row),values=Object.values(row);
 if(body.id!=null){
  if(!validId(body.id)||!Number.isInteger(body.version)||body.version<1)return json({error:'Invalid revision'},400);
  let parent=null;if(body.kind==='contact'){const existing=await db.prepare('SELECT company_id FROM supplier_directory_contacts WHERE id=?').bind(body.id).first();parent=existing?.company_id||null;}
  let update;try{update=await db.prepare('UPDATE '+spec.table+' SET '+columns.map(k=>k+'=?').join(',')+', version=version+1, updated_at=CURRENT_TIMESTAMP WHERE id=? AND version=?').bind(...values,body.id,body.version).run()}catch(e){if(String(e).includes('Directory person duplicate')||String(e).includes('supplier_directory_companies.name_key'))return duplicateResponse(db,body.kind,row,parent,body.id);throw e}
  if(update.meta?.changes!==1)return json({error:'Record changed; reload before editing'},409);
  return json({id:body.id,version:body.version+1});
 }
 const id=crypto.randomUUID();let parent=null,parentColumn='supplier_id';
 if(body.kind==='contact'){
  parent=body.company_id;parentColumn='company_id';
  if(!validId(parent)||!await db.prepare('SELECT id FROM supplier_directory_companies WHERE id=?').bind(parent).first())return json({error:'Company not found'},404);
 }else if(body.supplier_id!=null&&body.supplier_id!==''){
  parent=body.supplier_id;
  if(!validId(parent)||!await db.prepare('SELECT id FROM suppliers WHERE id=?').bind(parent).first())return json({error:'Supplier not found'},404);
 }
 try{
 await db.prepare('INSERT INTO '+spec.table+' (id,'+parentColumn+','+columns.join(',')+') VALUES ('+Array(columns.length+2).fill('?').join(',')+')').bind(id,parent,...values).run();
 }catch(e){if(String(e).includes('Directory person duplicate')||String(e).includes('supplier_directory_companies.name_key'))return duplicateResponse(db,body.kind,row,parent);if(String(e).includes('UNIQUE constraint failed'))return json({error:'Supplier already linked'},409);throw e}
 return json({id,version:1},201);
}
