'use strict';
(()=>{
 const btn=document.getElementById('publication-menu'), panel=document.getElementById('panel');if(!btn||!panel)return;
 const labels={tr:'Firma yayın yönetimi',en:'Supplier publication',de:'Lieferantenveröffentlichung',fr:'Publication des fournisseurs'};
 let generation=0;
 async function check(){const id=++generation;btn.hidden=true;if(panel.hidden)return;const l=document.documentElement.lang;btn.textContent=labels[l]||labels.en;try{const r=await fetch('/api/admin/supplier-publication',{credentials:'same-origin',cache:'no-store'});if(r.ok&&id===generation&&!panel.hidden)btn.hidden=false;}catch{}}
 new MutationObserver(check).observe(panel,{attributes:true,attributeFilter:['hidden']});new MutationObserver(check).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 btn.onclick=()=>location.assign('/supplier-publication.html?lang='+encodeURIComponent(document.documentElement.lang));check();
})();
