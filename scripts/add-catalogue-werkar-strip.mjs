import { readFileSync, writeFileSync } from 'node:fs';
import { relative, resolve, dirname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const basic=['china/tali-doors','turkey/kent-kapi-urban','turkey/peksan'];
const branded=[
 'catalogs/turkey/enderpen/WERKAR_Enderpen_2027',
 ...['Icon_75_D','Kleidco_2026','Panorama'].map(id=>`catalogs/turkey/kleidco/WERKAR_${id}`)
];
export const readers=[
 ...basic.flatMap(folder=>['index.html','index-mobile.html'].map(file=>`catalogs/${folder}/${file}`)),
 ...branded.flatMap(file=>[file+'.html',file+'-mobile.html']),
 'ARCHILINE_Flipbook_V2_3.html','ARCHILINE_Flipbook_V3_0.html'
];
const source=branded[0]+'.html';
const marker='data-werkar-page-branding';
const stylePath='css/catalogue-werkar-strip.css';
function once(html,from,to){
 if(html.split(from).length!==2)throw Error('Expected a single match: '+String(from).slice(0,90));
 return html.replace(from,()=>to);
}
export function pageBand(logo){
 // No address / email / phone until a public contact row is approved.
 return `<div class="wk-catalogue-page-band">${logo}</div>`;
}
function renderPages(html,file,logo){
 const band=pageBand(logo);
 if(file.endsWith('-mobile.html')){
  if(!html.includes('<main id="strip">'))throw Error('Missing mobile reader');
  const match=html.match(/<main id="strip">([\s\S]*?)<\/main>/);
  if(!match||!match[1].includes('</article>'))throw Error('Missing mobile pages');
  const wrapped=match[0].replace(/(<article>)(<img\b[^>]*>)/g,(_,article,img)=>article+'<div class="wk-catalogue-mobile-sheet">'+img+band+'</div>');
  if(wrapped.split('wk-catalogue-mobile-sheet').length!==match[0].split('<article>').length)throw Error('Missing mobile page image');
  return once(html,match[0],wrapped)
   .replaceAll('.firstElementChild',".querySelector('img')")
   .replace('strip.clientHeight/image.naturalHeight','Math.max(1,strip.clientHeight-24)/image.naturalHeight');
 }
 if(branded.includes(file.slice(0,-5))){
  const old=html.match(/b\.className='band';b\.innerHTML=logo\+[^;]+;s\.append\(b\);/);
  if(!old)throw Error('Missing legacy page strip');
  return once(html,old[0],"b.className='wk-catalogue-page-band';b.innerHTML=logo;s.append(b);");
 }
 if(file==='ARCHILINE_Flipbook_V2_3.html'){
  return once(html,'wrap.append(im);','wrap.append(im);wrap.insertAdjacentHTML("beforeend",'+JSON.stringify(band)+');');
 }
 if(file==='ARCHILINE_Flipbook_V3_0.html'){
  // Extend the loaded display image before passing it to the existing curl
  // animation; archive bytes are untouched and the strip turns with the page.
  const uri='data:image/svg+xml;base64,'+Buffer.from(logo).toString('base64');
  const key='function load(i){';
  const old='im.onload=()=>resolve(im);';
  const prelude=`const wkPageLogo=new Promise(resolve=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=${JSON.stringify(uri)}});function wkBrandCanvas(im,logo){const sheet=document.createElement('canvas');const bar=Math.max(10,Math.round(im.width*.055));sheet.width=im.width;sheet.height=im.height+bar;const c=sheet.getContext('2d');c.drawImage(im,0,0);c.fillStyle='#111820';c.fillRect(0,im.height,im.width,bar);c.fillStyle='#ed1c2e';c.fillRect(0,im.height,im.width,Math.max(2,Math.round(bar*.09)));if(logo)c.drawImage(logo,Math.round(bar*.25),im.height+bar*.17,bar*.68*500/104,bar*.68);return sheet;}`;
  html=once(html,key,prelude+key);
  html=once(html,old,'im.onload=()=>wkPageLogo.then(logo=>resolve(wkBrandCanvas(im,logo)));');
  return once(once(html,'(stage.clientHeight-35)/1.414','(stage.clientHeight-35)/1.469'),'H=Math.round(W*1.414)','H=Math.round(W*1.469)');
 }
 if(basic.some(folder=>file===`catalogs/${folder}/index.html`)){
  html=once(html,'<main><img id="page"','<main><div class="wk-catalogue-page-sheet"><img id="page"');
  html=once(html,'</main>',band+'</div></main>');
  html=once(html,'const view=page.parentElement',"const view=page.closest('main')");
  return once(html,'view.clientHeight*page.naturalWidth','Math.max(1,view.clientHeight-24)*page.naturalWidth');
 }
 throw Error('Unknown reader: '+file);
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
  if(html.includes(marker))continue;
  const home=relative(dirname(path),site).split(sep).join('/')||'.';
  const style=`<link ${marker} rel="stylesheet" href="${home}/${stylePath}">`;
  const headEnd=html.includes('</head>')?'</head>':file.startsWith('ARCHILINE_Flipbook_')&&html.includes('</style>')?'</style>':null;
  if(!headEnd)throw Error('Missing head: '+file);
  // Replace only the first head end; some input files contain inert inlined markup.
  const withStyle=html.replace(headEnd,()=>headEnd==='</head>'?style+headEnd:headEnd+style);
  changes.push([path,renderPages(withStyle,file,logo)]);
 }
 for(const [file,content] of changes)writeFileSync(file,content);
 return changes.length;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 if(process.argv.length!==3)throw Error('Usage: node scripts/add-catalogue-werkar-strip.mjs <prepared-site-directory>');
 console.log(`WERKAR page strip: ${applyBrandStrip(resolve(process.argv[2]))} catalogue readers updated`);
}
