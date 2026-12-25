import catalogue from './catalogue.mjs';
import {PRICE_LABELS} from './supplier-price-template-copy.js';
import {strings} from './strings.mjs';
const langs=['tr','en','de','fr'];let lang=new URL(location.href).searchParams.get('lang');if(!langs.includes(lang))lang='tr';
const $=id=>document.getElementById(id),t=k=>strings[k][langs.indexOf(lang)],el=(tag,text)=>{const x=document.createElement(tag);x.textContent=text;return x};
let worker,timer,generation=0,draft=null,status='',limit=30,url=null;
for(const brand of [...new Set(catalogue.map(x=>x.brand))])$('brand').append(new Option(brand,brand));
function translate(){document.documentElement.lang=lang;$('language').value=lang;$('back').href='/management?lang='+lang;for(const x of document.querySelectorAll('[data-t]'))x.textContent=t(x.dataset.t);$('status').textContent=status?t(status):'';render()}
function supported(){try{return typeof Worker==='function'&&typeof Intl.supportedValuesOf==='function'&&!!crypto.subtle&&typeof File.prototype.arrayBuffer==='function'&&!!new DecompressionStream('deflate-raw')}catch{return false}}
function cancel(){generation++;worker?.terminate();worker=null;clearTimeout(timer);if(url){URL.revokeObjectURL(url);url=null}}
function reset(){cancel();draft=null;status='';limit=30;$('file').value='';$('search').value='';translate()}
function render(){ $('result').hidden=!draft;$('rows').replaceChildren();$('summary').textContent='';$('hash').textContent='';if(!draft)return;
 $('summary').textContent=['candidate','held','blank'].map(k=>t(k)+': '+draft.rows.filter(r=>r.status===k).length).join(' · ');$('hash').textContent='SHA-256: '+draft.sha256;
 const query=$('search').value.toLowerCase(),rows=draft.rows.filter(r=>['werkar_sku','manufacturer_code','supplier_reference'].some(k=>r.data[k].toLowerCase().includes(query)));$('next').hidden=rows.length<=limit;
 for(const r of rows.slice(0,limit)){const a=el('article','');a.dataset.status=r.status;a.append(el('h3','PriceList · '+t('row')+' '+r.sheet_row+' · '+r.data.werkar_sku),el('p',t(r.status)),el('p',[r.data.net_unit_price,r.data.currency,r.data.unit].filter(Boolean).join(' / ')));
 if(r.duplicate||r.ambiguous)a.append(el('p',t('duplicate')));if(!r.exact)a.append(el('p',t('identity')));if(r.reasons.length||r.issues.length){const ul=el('ul','');for(const reason of r.reasons)ul.append(el('li',strings[reason]?t(reason):t('unknown')));for(const issue of r.issues){const field=PRICE_LABELS.find(x=>x[0]===issue.field);ul.append(el('li',(field?field[langs.indexOf(lang)+1]:issue.field)+' — '+(strings[issue.reason]?t(issue.reason):t('unknown'))))}a.append(ul)}
 const d=el('details',''),dl=el('dl','');d.append(el('summary',t('details')));for(const [k,...labels] of PRICE_LABELS){dl.append(el('dt',labels[langs.indexOf(lang)]),el('dd',r.data[k]||'—'));}d.append(dl);a.append(d);$('rows').append(a);}
}
$('language').onchange=()=>{lang=$('language').value;translate()};$('reset').onclick=reset;$('search').oninput=()=>{limit=30;render()};$('next').onclick=()=>{limit+=30;render()};
$('download').onclick=async()=>{if(!supported()){status='unsupported';translate();return}try{const {buildNativePriceTemplate,priceTemplateFilename,XLSX_MIME}=await import('./supplier-price-template-xlsx.js');const bytes=buildNativePriceTemplate(catalogue,$('brand').value);if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(new Blob([bytes],{type:XLSX_MIME}));const a=el('a','');a.href=url;a.download=priceTemplateFilename($('brand').value);a.click();const u=url;setTimeout(()=>{URL.revokeObjectURL(u);if(url===u)url=null},1000)}catch{status='error';translate()}};
$('file').onchange=async()=>{cancel();draft=null;limit=30;const f=$('file').files[0];status='';translate();if(!f)return;if(!supported()){status='unsupported';translate();return}const g=generation;
 try{if(f.size<1||f.size>5*1024*1024||!f.name.toLowerCase().endsWith('.xlsx'))throw Error();status='busy';translate();const bytes=await f.arrayBuffer();if(g!==generation)return;
 worker=new Worker('./parse-worker.mjs',{type:'module'});const finish=data=>{if(g!==generation)return;cancel();draft=data?.ok?data.draft:null;status=draft?'':data?.reason||'invalid';translate()};
 worker.onmessage=e=>finish(e.data);worker.onerror=()=>finish({reason:'unsupported'});timer=setTimeout(()=>finish({reason:'timeout'}),15000);worker.postMessage(bytes,[bytes]);}catch{if(g===generation){cancel();status='invalid';translate()}}};
addEventListener('pagehide',reset);translate();
