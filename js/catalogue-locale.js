/* WERKAR catalogue locale bridge — original page images remain unchanged. */
(()=> {
 const valid=v=>['en','fr','de','tr'].includes(v);
 const read=()=>{let s;try{s=localStorage.getItem('werkarLang')}catch{}const q=new URLSearchParams(location.search).get('lang')?.toLowerCase();return valid(q)?q:valid(s)?s:'en'};
 const words={
 en:['Language','Page','Zoom out','Zoom in','WERKAR website','Original catalogue pages; translated editions are not verified.','Back to catalogue library'],
 fr:['Langue','Page','Réduire','Agrandir','Site WERKAR','Pages originales du catalogue ; éditions traduites non vérifiées.','Retour à la bibliothèque'],
 de:['Sprache','Seite','Verkleinern','Vergrößern','WERKAR Website','Originale Katalogseiten; übersetzte Ausgaben nicht verifiziert.','Zurück zur Katalogbibliothek'],
 tr:['Dil','Sayfa','Uzaklaştır','Yakınlaştır','WERKAR internet sitesi','Orijinal katalog sayfaları; çevrilmiş sürümler doğrulanmadı.','Katalog kütüphanesine dön']};
 const root=new URL('../',document.currentScript.src);
 function save(l){try{localStorage.setItem('werkarLang',l)}catch{}const u=new URL(location.href);u.searchParams.set('lang',l);history.replaceState(null,'',u);document.documentElement.lang=l}
 function start(){
 const select=document.getElementById('lang');if(!select)return;
 const header=document.querySelector('header');const back=document.createElement('a');header.append(back);
 const note=document.createElement('p');note.style.cssText='margin:0;padding:5px;text-align:center;font-size:12px;background:#111820;color:#fff';document.body.append(note);
 function apply(l){save(l);const t=words[l];select.setAttribute('aria-label',t[0]);for(const [id,i] of [['num',1],['minus',2],['plus',3]]){const e=document.getElementById(id);if(e){e.title=t[i];e.setAttribute('aria-label',t[i])}}back.textContent=t[6];back.href=new URL('catalogues.html?lang='+l,root).href;note.textContent=t[5];for(const a of document.querySelectorAll('.band a[href^="https://"]')){a.textContent=t[4];a.href=new URL('index.html?lang='+l,root).href}}
 const l=read();select.value=l.toUpperCase();select.dispatchEvent(new Event('change'));apply(l);
 select.addEventListener('change',()=>apply(select.value.toLowerCase()));
 const book=document.getElementById('book');if(book)new MutationObserver(()=>{const l=select.value.toLowerCase();for(const a of book.querySelectorAll('.band a[href^="https://"]')){if(a.textContent!==words[l][4])a.textContent=words[l][4];const href=new URL('index.html?lang='+l,root).href;if(a.href!==href)a.href=href}}).observe(book,{childList:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();