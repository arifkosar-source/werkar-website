import { readFileSync, writeFileSync } from 'node:fs';
import { relative, resolve, dirname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export const readers=[
 ...[['china','tali-doors'],['turkey','kent-kapi-urban'],['turkey','peksan']].flatMap(([country,id])=>['index.html','index-mobile.html'].map(file=>`catalogs/${country}/${id}/${file}`)),
 'catalogs/turkey/enderpen/WERKAR_Enderpen_2027-mobile.html',
 ...['Icon_75_D','Kleidco_2026','Panorama'].map(id=>`catalogs/turkey/kleidco/WERKAR_${id}-mobile.html`),
 'ARCHILINE_Flipbook_V2_3.html','ARCHILINE_Flipbook_V3_0.html',
 'catalogs/turkey/variodor/index.html'
];

const source='catalogs/turkey/enderpen/WERKAR_Enderpen_2027.html';
const info={tr:'İletişim',en:'Contact',de:'Kontakt',fr:'Contact'};
const langCode=JSON.stringify(info);

// Keep the contact row unpublished until WERKAR approves its public details.
const showContact = false;

export function stripMarkup(logo,home,withContact=showContact){
 const details=withContact?`<div class="wk-catalogue-brand-details"><span>Vancouver, BC, Canada</span><a class="wk-catalogue-brand-contact" href="${home}/contact.html">Contact</a></div>`:'';
 return `<div class="wk-catalogue-brand-strip"><a class="wk-catalogue-brand-home" href="${home}/catalogues.html" aria-label="WERKAR">${logo}</a>${details}</div>
<script>(()=>{const bar=document.currentScript.previousElementSibling;const fromURL=new URLSearchParams(location.search).get('lang');const languages=${langCode};const lang=Object.hasOwn(languages,fromURL)?fromURL:(Object.hasOwn(languages,document.documentElement.lang)?document.documentElement.lang:'en');const contact=bar.querySelector('.wk-catalogue-brand-contact');if(contact)contact.textContent=languages[lang];for(const a of bar.querySelectorAll('a')){const dest=new URL(a.href);dest.searchParams.set('lang',lang);a.href=dest.href}})();</script>`;
}

export function applyBrandStrip(site){
 const sample=readFileSync(resolve(site,source),'utf8');
 const match=sample.match(/\blogo\s*=\s*("(?:[^"\\]|\\.)*")/);
 if(!match)throw Error('Original Enderpen WERKAR logo not found');
 const logo=JSON.parse(match[1]);
 if(!logo.startsWith('<svg ')||!logo.endsWith('</svg>')||!logo.includes('GLOBAL SOLUTIONS'))throw Error('Unexpected WERKAR logo');
 const changes=[];
 for(const file of readers){
  const path=resolve(site,file);
  const html=readFileSync(path,'utf8');
  if(html.includes('class="wk-catalogue-brand-strip"'))continue;
  const home=relative(dirname(path),site).split(sep).join('/')||'.';
  const style=`<link rel="stylesheet" href="${home}/css/catalogue-werkar-strip.css">`;
  const headEnd=html.includes('</head>')?'</head>':file.startsWith('ARCHILINE_Flipbook_')&&html.includes('</style>')?'</style>':null;
  if(!headEnd)throw Error('Missing head: '+file);
  const withStyle=html.replace(headEnd,headEnd==='</head>'?style+headEnd:headEnd+style);
  const strip=stripMarkup(logo,home);
  const footer=withStyle.indexOf('</footer>');
  if(footer>=0)changes.push([path,withStyle.slice(0,footer)+strip+withStyle.slice(footer)]);
  else if(file.endsWith('variodor/index.html')&&withStyle.includes('</main>'))changes.push([path,withStyle.replace('</main>','</main>'+strip)]);
  else throw Error('Missing expected footer: '+file);
 }
 for(const [file,content] of changes)writeFileSync(file,content);
 return changes.length;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 if(process.argv.length!==3)throw Error('Usage: node scripts/add-catalogue-werkar-strip.mjs <prepared-site-directory>');
 console.log(`WERKAR strip: ${applyBrandStrip(resolve(process.argv[2]))} catalogue readers updated`);
}
