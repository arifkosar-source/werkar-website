// Approval is an internal editorial decision. Public release remains separate.
export async function catalogueApi(request,db,user,json){
 if(!user.roles.includes('administrator'))return json({error:'Forbidden'},403);
 if(request.method==='GET'){
  const rows=await db.prepare('SELECT slug,revision,title,path,state,created_at FROM catalogue_revisions ORDER BY slug,revision DESC').all();
  return json({items:rows.results});
 }
 if(request.method!=='POST')return json({error:'Method not allowed'},405);
 if(request.headers.get('origin')!==new URL(request.url).origin ||
    request.headers.get('content-type')?.split(';')[0]!=='application/json')return json({error:'Forbidden'},403);
 const data=await request.json().catch(()=>null);
 if(typeof data?.slug!=='string'||!/^[a-z0-9-]{1,64}$/.test(data.slug))return json({error:'Invalid ID'},400);
 const {slug,revision,state}=data;
 if(!Number.isSafeInteger(revision)||revision<0)return json({error:'Invalid revision'},400);
 if(!['draft','approved','withdrawn'].includes(state))return json({error:'Invalid state'},400);
 const last=await db.prepare('SELECT * FROM catalogue_revisions WHERE slug=? ORDER BY revision DESC LIMIT 1').bind(slug).first();
 if(revision!==(last?.revision??0))return json({error:'Refresh required'},409);
 let {title,path}=data;
 if(state==='draft'){
  if(typeof title!=='string'||!title.trim()||title.length>150||typeof path!=='string'||path.length>250||
   !/^catalogs\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.pdf$/i.test(path))return json({error:'Invalid title or PDF path'},400);
  title=title.trim();
 }else{
  if(!last||!(state==='approved'&&last.state==='draft'||state==='withdrawn'&&last.state==='approved'))return json({error:'Invalid transition'},409);
  ({title,path}=last);
 }
 const row=await db.prepare('INSERT INTO catalogue_revisions(slug,revision,title,path,state,actor) VALUES(?,?,?,?,?,?) ON CONFLICT(slug,revision) DO NOTHING RETURNING revision')
  .bind(slug,revision+1,title,path,state,user.id).first();
 return row?json(row,201):json({error:'Refresh required'},409);
}
