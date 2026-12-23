import {permits} from './access-policy.js';
const endpoint='/api/admin/supplier_resources';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'private, no-store'}});
const validId=v=>typeof v==='string'&&v.length>0&&v.length<=80;
const types=['catalog','technical','certificate','website','other'];
const unsafe=/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
const clean=(v,max,required=false)=>{if(v==null&&!required)return '';if(typeof v!=='string'||v.length>max||unsafe.test(v)||required&&!v.trim())throw Error('field');return v.trim()};
export function safeResourceTarget(kind,value){
 if(typeof value!=='string'||unsafe.test(value)||value.length>400||!value)return '';
 if(kind==='catalog_ref')return /^[a-z0-9][a-z0-9._/-]{0,119}$/i.test(value)&&!value.split('/').some(x=>!x||x==='..'||x==='.')?value:'';
 if(kind!=='https'||!/^https:\/\//i.test(value)||/\s|\\/.test(value))return '';
 try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.')||u.hostname.endsWith('.')||u.hostname.startsWith('[')||/^(?:\d+\.){3}\d+$/.test(u.hostname)||/\.(?:localhost|local|internal)$/i.test(u.hostname)||[...u.searchParams.keys()].some(k=>/^(?:password|passwd|secret|access_token|token|api[_-]?key|signature|sig|credential|auth)$/i.test(k))||u.href.length>400)return '';return u.href}catch{return ''}
}
function normalize(body){
 const kind=clean(body.kind,20,true),title=clean(body.title,200,true),target_kind=clean(body.target_kind,20,true),edition=clean(body.edition,120),source=clean(body.source,20,true),status=clean(body.status,20,true),target=safeResourceTarget(target_kind,clean(body.target,400,true));
 if(!types.includes(kind)||!target||!['manual','qr','existing'].includes(source)||!['active','archived'].includes(status))throw Error('field');
 return {kind,title,target_kind,target,edition,edition_key:edition.normalize('NFKC').toLowerCase().replace(/\s+/g,' '),source,status};
}
const columns='id,company_id,kind,title,target_kind,target,edition,source,status,version,created_at,updated_at';
async function duplicate(db,parent,row,exclude){
 const same=await db.prepare('SELECT id FROM supplier_directory_resources WHERE company_id=? AND kind=? AND target_kind=? AND target=? AND edition_key=? AND (? IS NULL OR id<>?) LIMIT 1').bind(parent,row.kind,row.target_kind,row.target,row.edition_key,exclude,exclude).first();
 return json({error:'Resource already exists; review existing reference',code:'resource-duplicate',existingId:same?.id||null},409);
}
export async function supplierResourcesApi(request,env,user){
 if(!user)return json({error:'Unauthorized'},401);
 if(!['GET','POST'].includes(request.method))return json({error:'Method not allowed'},405);
 if(!permits(user,'supplier_resources',request.method)||!validId(user.id))return json({error:'Forbidden'},403);
 const url=new URL(request.url);
 if(url.pathname!==endpoint)return json({error:'Not found'},404);
 if(request.method==='POST'&&request.headers.get('origin')!==url.origin)return json({error:'Invalid origin'},403);
 if(!env.DB)return json({error:'Database unavailable'},503);
 const db=env.DB,parent=url.searchParams.get('company_id');
 if(!validId(parent)||url.searchParams.getAll('company_id').length!==1)return json({error:'Invalid company'},400);
 if(!await db.prepare('SELECT id FROM supplier_directory_companies WHERE id=?').bind(parent).first())return json({error:'Company not found'},404);
 if(request.method==='GET'){
  const result=await db.prepare('SELECT '+columns+' FROM supplier_directory_resources WHERE company_id=? ORDER BY status,title COLLATE NOCASE,id').bind(parent).all();
  return json({items:result.results||[]});
 }
 let body,row;try{const raw=await request.text();if(raw.length>6000)throw Error('size');body=JSON.parse(raw);if(!body||typeof body!=='object'||Array.isArray(body)||body.company_id!==parent)throw Error('company');row=normalize(body)}catch{return json({error:'Invalid field or company'},400)}
 const keys=Object.keys(row),values=Object.values(row);
 if(body.id!=null){
  if(!validId(body.id)||!Number.isInteger(body.version)||body.version<1)return json({error:'Invalid revision'},400);
  let result;try{result=await db.prepare('UPDATE supplier_directory_resources SET '+keys.map(k=>k+'=?').join(',')+',updated_by=?,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND company_id=? AND version=?').bind(...values,user.id,body.id,parent,body.version).run()}catch(e){if(String(e).includes('UNIQUE constraint failed: supplier_directory_resources.'))return duplicate(db,parent,row,body.id);throw e}
  if(result.meta?.changes!==1)return json({error:'Record changed or not in this company; reload',code:'resource-revision-conflict'},409);
  return json({id:body.id,version:body.version+1});
 }
 if(body.version!=null)return json({error:'Invalid revision'},400);
 const id=crypto.randomUUID();
 try{await db.prepare('INSERT INTO supplier_directory_resources (id,company_id,'+keys.join(',')+',created_by,updated_by) VALUES ('+Array(keys.length+4).fill('?').join(',')+')').bind(id,parent,...values,user.id,user.id).run()}catch(e){if(String(e).includes('UNIQUE constraint failed: supplier_directory_resources.'))return duplicate(db,parent,row,null);throw e}
 return json({id,version:1},201);
}
