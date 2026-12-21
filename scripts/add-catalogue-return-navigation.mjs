import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readers } from './add-catalogue-werkar-strip.mjs';

export const navReaders=[...readers,'catalogs/turkey/variodor/index.html','catalogs/turkey/variodor/mono-lake-2026.html','catalogs/turkey/variodor/concept-2024.html'];
const labels={tr:['Ana sayfaya dön','Kataloglara dön','Katalog gezinme bağlantıları','1-index.html'],en:['Back to homepage','Back to catalogues','Catalogue navigation','index.html'],de:['Zur Startseite','Zurück zu den Katalogen','Katalognavigation','de-index.html'],fr:['Retour à l’accueil','Retour aux catalogues','Navigation des catalogues','fr-index.html']};
const marker='data-wk-catalogue-return';

function controls(root){
 return `<nav class="wk-catalogue-return" ${marker} aria-label="Catalogue navigation"><a href="${root}/index.html?lang=en">← Back to homepage</a><a href="${root}/catalogues.html?lang=en">Back to catalogues</a></nav><script>(()=>{const nav=document.currentScript.previousElementSibling;const langs=${JSON.stringify(labels)};const requested=new URLSearchParams(location.search).get('lang');const doc=document.documentElement.lang.toLowerCase();const lang=Object.hasOwn(langs,requested)?requested:Object.hasOwn(langs,doc)?doc:'en';const [home,cat,description,file]=langs[lang];let [a,b]=nav.querySelectorAll('a');nav.setAttribute('aria-label',description);a.textContent='← '+home;b.textContent=cat;a.href=${JSON.stringify(root)}+'/'+file+'?lang='+lang;b.href=${JSON.stringify(root)}+'/catalogues.html?lang='+lang;})();</script>`;
}

export function applyReturnNavigation(site){
 const pending=[];
 for(const path of navReaders){
  const file=resolve(site,path);
  let html=readFileSync(file,'utf8');
  if(html.includes(marker))continue;
  const root=relative(dirname(file),site).split(sep).join('/')||'.';
  const css=`<link rel="stylesheet" href="${root}/css/catalogue-return-navigation.css">`;
  const closingHead=html.includes('</head>')?'</head>':html.includes('</style>')?'</style>':null;
  if(!closingHead)throw Error('Missing catalogue head: '+path);
  html=html.replace(closingHead,()=>closingHead==='</head>'?css+closingHead:closingHead+css);
  const nav=controls(root);
  if(path.endsWith('/variodor/index.html')){
   // A publisher cannot accept our buttons inside its own reader.
   // Keep WERKAR open underneath in the user's original tab instead.
   let count=0;
   html=html.replace(/<a class="button" href="https:\/\/www\.yildizentegre\.com\/[^"]+" /g,match=>{count++;return match+'target="_blank" rel="noopener noreferrer" ';});
   if(count!==1)throw Error('Unexpected external VarioDor editions');
   html=html.replace('</main>','</main><footer>'+nav+'</footer>');
  }else if(/\/variodor\/(mono-lake-2026|concept-2024)\.html$/.test(path)){
   html=html.replace('</nav>','</nav><footer>'+nav+'</footer>');
   if(/\/(mono-lake-2026|concept-2024)\.html$/.test(path)){
    if(!html.includes('show(1);'))throw Error('VarioDor page entry point missing');
    html=html.replace('show(1);',"show(new URLSearchParams(location.search).get('page')||1);");
   }
  }else{
   if(!html.includes('</footer>'))throw Error('Missing catalogue footer: '+path);
   html=html.replace('</footer>',nav+'</footer>');
  }
  if(!html.includes(marker))throw Error('Return links not added: '+path);
  pending.push([file,html]);
 }
 for(const [file,html] of pending)writeFileSync(file,html);
 return pending.length;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 if(process.argv.length!==3)throw Error('Usage: node scripts/add-catalogue-return-navigation.mjs <prepared-site-directory>');
 console.log(`Catalogue return navigation: ${applyReturnNavigation(resolve(process.argv[2]))} views updated`);
}
