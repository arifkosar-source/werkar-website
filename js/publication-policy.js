'use strict';
window.WerkarPublication=(()=>{
 const state=new Map();
 async function load(){const r=await fetch('/api/admin/supplier-publication',{cache:'no-store',credentials:'same-origin'});if(!r.ok)throw Error('Not authorized');const d=await r.json();if(!Array.isArray(d.suppliers))throw Error('Invalid data');state.clear();for(const item of d.suppliers){state.set(item.id,item)}return d;}
 function rule(id){return state.get(id)?.rule??{defaultVisible:false,exceptions:{}}}
 function visible(id,c){const r=rule(id);return !locked(id)&&(Object.hasOwn(r.exceptions,c)?r.exceptions[c]:r.defaultVisible)}
 function locked(id){return state.get(id)?.publicationLocked!==false}
 function contentLocked(id){const row=state.get(id);return !row||row.contentPublicationLocked!==false}
 async function apply(id,visible,scope,countries){if(locked(id))throw Error('Publication locked');const revision=state.get(id).revision;const r=await fetch('/api/admin/supplier-publication',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({id,visible,scope,countries,revision})});if(!r.ok){await load();throw Error('Not confirmed')}const d=await r.json();if(d.id!==id||d.revision!==revision+1)throw Error('Not confirmed');await load();if(state.get(id)?.revision!==d.revision)throw Error('Concurrent update');return state.get(id)}
 return {load,brands:()=>[...state.keys()],rule,visible,locked,contentLocked,apply,displayName:id=>state.get(id)?.label??id,searchKey:v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i')};
})();
