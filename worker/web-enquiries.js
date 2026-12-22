const respond=(body,status)=>Response.json(body,{status,headers:{
  'cache-control':'private, no-store','x-content-type-options':'nosniff'
}});
const fields=['id','name','email','phone','category','project_type','location','details','created_at','status'];
export async function webEnquiriesApi(request,env,user){
  if(!user)return respond({error:'Unauthorized'},401);
  if(user.status!=='active'||!Array.isArray(user.roles)||!user.roles.includes('administrator'))
    return respond({error:'Forbidden'},403);
  if(request.method!=='GET')return respond({error:'Method not allowed'},405);
  try{
    const result=await env.WEB_ENQUIRIES.list();
    if(!Array.isArray(result?.items)||result.items.length>50)throw Error();
    const items=result.items.map(item=>{
      if(!item||typeof item.id!=='string'||!item.id)throw Error();
      return Object.fromEntries(fields.map(key=>{
        const value=item[key]??'';
        if(typeof value!=='string')throw Error();
        return [key,value];
      }));
    });
    return respond({items},200);
  }catch{
    return respond({error:'Enquiries unavailable'},503);
  }
}
