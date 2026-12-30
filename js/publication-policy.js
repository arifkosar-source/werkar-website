'use strict';
window.WerkarPublication=(()=>{
 const state=new Map();
 async function load(){const r=await fetch('/api/admin/supplier-publication',{cache:'no-store',credentials:'same-origin'});if(!r.ok)throw Error('Not authorized');const d=await r.json();if(!Array.isArray(d.suppliers))throw Error('Invalid data');state.clear();for(const item of d.suppliers){state.set(item.id,item)}return d;}
 function rule(id){return state.get(id)?.rule??{defaultVisible:false,exceptions:{}}}
 function visible(id,c){const r=rule(id);return !locked(id)&&(Object.hasOwn(r.exceptions,c)?r.exceptions[c]:r.defaultVisible)}
 function locked(id){return state.get(id)?.publicationLocked!==false}
 function contentLocked(id){const row=state.get(id);return !row||row.contentPublicationLocked!==false}
 function sourceEnabled(id){return state.get(id)?.sourceEnabled===true}
 function priceAcknowledged(id,alert){return state.get(id)?.priceAcknowledgements?.includes(alert)===true}
 async function acknowledgePrice(id,alert){if(locked(id)||typeof alert!=='string')throw Error('Unavailable');const revision=state.get(id).revision;const r=await fetch('/api/admin/supplier-publication',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({id,priceAck:alert,revision})});if(!r.ok){await load();throw Error('Not confirmed')}const d=await r.json();if(d.id!==id||d.revision!==revision+1||!d.priceAcknowledgements?.includes(alert))throw Error('Not confirmed');await load();if(state.get(id)?.revision!==d.revision||!priceAcknowledged(id,alert))throw Error('Concurrent update');return state.get(id)}
 async function applySource(id,value){if(locked(id)||typeof value!=='boolean')throw Error('Source control unavailable');const revision=state.get(id).revision;const r=await fetch('/api/admin/supplier-publication',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({id,sourceEnabled:value,revision})});if(!r.ok){await load();throw Error('Not confirmed')}const d=await r.json();if(d.id!==id||d.revision!==revision+1||d.sourceEnabled!==value)throw Error('Not confirmed');await load();if(state.get(id)?.revision!==d.revision||sourceEnabled(id)!==value)throw Error('Concurrent update');return state.get(id)}

 async function apply(id,visible,scope,countries){if(locked(id))throw Error('Publication locked');const revision=state.get(id).revision;const r=await fetch('/api/admin/supplier-publication',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({id,visible,scope,countries,revision})});if(!r.ok){await load();throw Error('Not confirmed')}const d=await r.json();if(d.id!==id||d.revision!==revision+1)throw Error('Not confirmed');await load();if(state.get(id)?.revision!==d.revision)throw Error('Concurrent update');return state.get(id)}
 return {load,brands:()=>[...state.keys()],rule,visible,locked,contentLocked,sourceEnabled,applySource,priceAcknowledged,acknowledgePrice,apply,displayName:id=>state.get(id)?.label??id,searchKey:v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i')};
})();
