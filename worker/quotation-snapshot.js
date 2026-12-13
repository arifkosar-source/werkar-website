function canonical(value){
 if(Array.isArray(value))return value.map(canonical);
 if(value!==null&&typeof value==="object")return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));
 return value;
}
export async function quotationSnapshot(q,lines,costs){
 const ordered=rows=>[...rows].sort((a,b)=>String(a.id)<String(b.id)?-1:String(a.id)>String(b.id)?1:0);
 // The additive column must not invalidate existing approved snapshots.
 lines=lines.map(({variant_id,...line})=>variant_id==null?line:{...line,variant_id});
 const payload=JSON.stringify(canonical({quotation:q,lines:ordered(lines),costs:ordered(costs)}));
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(payload));
 return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
}
