import {createPdfMappingPreview,reviewPdfMappings} from '../../../../worker/quote-pdf-mapping.js';
import {copy} from './strings.js';
import {actor,inputFor,rfqSource,offers} from './fixtures.js';
const $=id=>document.getElementById(id);
let lang='tr',active='table';
const langs=['tr','en','de','fr'];
const t=k=>copy[k]?.[langs.indexOf(lang)]??copy.unknown[langs.indexOf(lang)];
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=String(txt);return a};
const set=(id,key)=>$(id).textContent=t(key);
const badge=(key,neutral=false)=>el('span','badge'+(neutral?' neutral':''),t(key));
const total=rows=>rows.reduce((n,r)=>n+r.qty,0);
const previews={},states={};
for(const key of ['table','drawing']){
 const preview=await createPdfMappingPreview(inputFor(key));
 previews[key]=preview;
 states[key]={links:[],selectionA:new Set(),selectionB:new Set(),mode:'supply',note:'',review:await reviewPdfMappings({...inputFor(key),actor,decision:{previewSha256:preview.previewSha256,links:[]}}),status:null,busy:false};
}
const state=()=>states[active],preview=()=>previews[active];
function cash(v,offer){if(v==null)return t('unknown');return offer.currency?String(v)+' '+offer.currency:'$'+String(v)+' · '+t('currencyUnknown')}
const dim=r=>r.width&&r.height?`${r.width} × ${r.height} ${r.unit}`:t('visual');
function sourceDetail(row,source){
 const detail=el('details');detail.append(el('summary','',t('source')+' · '+t('page')+' '+[...new Set(row.sources.map(s=>s.page))].join(', ')));
 detail.append(el('div','small',t('originalText')));
 for(const s of row.sources){const text=source.evidence.pages[s.page-1].lines.find(l=>l.line===s.line)?.text??'';
 detail.append(el('div','ref',t('page')+' '+s.page+', '+t('line')+' '+s.line+': '+text.trim()))}
 return detail
}
function renderHeader(){
 document.documentElement.lang=lang;document.title='WERKAR | '+t('title');
 const keys={'header-copy':'header','language-label':'language','demo':'demo','title':'title','subtitle':'subtitle','safety':'safety','comparison-title':'compare','comparison-help':'compareHelp','supplier-label':'supplier','suggestions-title':'suggestions','suggestions-help':'suggestionsHelp','manual-title':'manualTitle','manual-help':'manualHelp','mode-label':'mode','note-label':'note','add-link':'add','clear-selection':'clear','review-title':'reviewed','review-help':'reviewHelp','reset':'reset','footer':'footer'};
 for(const [id,key] of Object.entries(keys))set(id,key);
 $('language').value=lang;$('supplier').querySelector('[value=table]').textContent=t('table');$('supplier').querySelector('[value=drawing]').textContent=t('drawing');$('supplier').value=active;
 $('mode').querySelector('[value=supply]').textContent=t('supply');$('mode').querySelector('[value=installed]').textContent=t('installed');$('mode').value=state().mode;$('note').placeholder=t('placeholder');$('note').value=state().note;
}
function renderOverview(){
 const r=previews.table.rfq;
 const card=(key,review,isRequest)=>{const c=el('article','card');c.append(el('div','kicker',t(key)),el('div','number',String(review.quantityCandidate??t('unknown'))+' '+t('units')),el('div','small',review.rows.length+' '+t('positions')));
 if(isRequest){c.append(el('div','small',t('service')+': '+review.services.length));}
 else{const diff=review.quantityCandidate===null?null:review.quantityCandidate-r.quantityCandidate;c.append(el('div','small',t('quantityDifference')+': '+(diff===null?t('unknown'):(diff>0?'+':'')+diff)),el('div','small',t('sourceTotal')+': '+cash(review.amounts['GRAND TOTAL']?.value,review)),badge('priceHeld'))}
 return c};
 $('overview').replaceChildren(card('request',r,true),card('table',previews.table.offer,false),card('drawing',previews.drawing.offer,false))
}
function renderDocument(key,review,source){
 const d=el('section','document');d.append(el('div','doc-title',t(key)));
 const table=el('table','table'),head=el('thead'),tr=el('tr');for(const k of ['pos','size','qty','lineAmount'])tr.append(el('th','',t(k)));head.append(tr);table.append(head);
 const body=el('tbody');
 for(const r of review.rows){const row=el('tr');row.append(el('td','',r.position),el('td','',dim(r)),el('td','',r.qty));const a=el('td','',key==='request'?'—':r.lineTotal===null?t('notAllocated'):cash(r.lineTotal,review));a.append(sourceDetail(r,source));row.append(a);body.append(row)}
 table.append(body);d.append(table);
 if(review.services.length){const line=el('div','card',t('service')+': '+review.services.map(r=>r.position+' ('+r.qty+' '+t('units')+')').join(', '));d.append(line)}
 return d
}
function kv(parent,pairs){const dl=el('dl','keyval');for(const [k,v] of pairs){dl.append(el('dt','',t(k)),el('dd','',v))}parent.append(dl)}
function renderCommercial(){
 const o=preview().offer,scope=el('div','card'),amounts=el('div','card');scope.append(el('strong','',t('commercial')));
 kv(scope,[['currency',o.currency??t('currencyUnknown')],['delivery',o.incoterm??t('unknown')],...['glassSupply','factoryGlazing','siteInstallation','freight','tax','insurance','customs'].map(k=>[k,t(o.scope[k]?.value??'unknown')])]);
 amounts.append(el('strong','',t('totals')));
 const pairs=[];for(const [key,k] of [['PRODUCT SUBTOTAL','subtotal'],['PACKAGING COST','packaging'],['GRAND TOTAL','grand']])if(o.amounts[key])pairs.push([k,cash(o.amounts[key].value,o)]);
 if(o.lineSubtotal)pairs.push(['computed',cash(o.lineSubtotal,o)]);for(const s of o.systemTotals)pairs.push(['aggregate',s.system+': '+cash(s.amount,o)]);
 kv(amounts,pairs);for(const i of o.issues)amounts.append(badge(i.code));
 amounts.append(badge('noRank'));$('commercial').replaceChildren(scope,amounts)
}
function used(s,side){return new Set(s.links.flatMap(l=>side==='A'?l.rfqPositions:l.offerPositions))}
function renderSuggestions(){
 const p=preview(),s=state(),a=used(s,'A'),b=used(s,'B'),out=[];
 for(const g of [...p.geometryGroups,...p.referenceHints]){
  if(!g.rfqPositions.length||!g.offerPositions.length||g.rfqPositions.some(x=>a.has(x))||g.offerPositions.some(x=>b.has(x)))continue;
  const box=el('div','suggestion'),info=el('div');info.append(el('strong','',t(g.type==='exact-dimension-candidate'?'exact':'reference')),el('div','small',g.rfqPositions.join(', ')+' → '+g.offerPositions.join(', ')+' · '+g.requestedQty+' / '+g.offeredQty+' '+t('units')));
  const button=el('button','secondary',t('select'));button.type='button';button.disabled=s.busy;button.addEventListener('click',()=>{s.selectionA=new Set(g.rfqPositions);s.selectionB=new Set(g.offerPositions);renderSelection();$('selection').scrollIntoView({block:'nearest'});$('note').focus()});box.append(info,button);out.push(box)
 }
 $('suggestions').replaceChildren(...(out.length?out:[el('p','muted',t('noSuggestions'))]))
}
function renderSelection(){
 const p=preview(),s=state();
 const box=(key,rows,side)=>{const d=el('div','selection-box'),taken=used(s,side),selection=side==='A'?s.selectionA:s.selectionB;d.append(el('h4','',t(key)));
 for(const r of rows){const l=el('label','choice'),input=el('input');input.type='checkbox';input.dataset.side=side;input.value=r.position;input.checked=selection.has(r.position);input.disabled=taken.has(r.position)||s.busy;
 input.addEventListener('change',()=>{if(input.checked)selection.add(r.position);else selection.delete(r.position);updateButton()});
 l.append(input,el('span','',r.position+' · '+dim(r)+' · '+r.qty+' '+t('units')));d.append(l)}return d};
 $('selection').replaceChildren(box('request',p.rfq.rows,'A'),box(active,p.offer.rows,'B'));updateButton()
}
function updateButton(){const s=state();$('add-link').disabled=s.busy||!s.selectionA.size||!s.selectionB.size||!s.note.trim();$('clear-selection').disabled=s.busy;$('reset').disabled=s.busy||!s.links.length;$('mode').disabled=s.busy;$('note').disabled=s.busy}
function renderReview(){
 const s=state(),r=s.review,items=[];
 for(let i=0;i<r.links.length;i++){const l=r.links[i],box=el('div','linked'),head=el('div','linked-head');head.append(el('strong','',l.rfqPositions.join(', ')+' → '+l.offerPositions.join(', ')+' · '+l.requestedQty+' / '+l.offeredQty+' '+t('units')));
 const remove=el('button','secondary',t('remove'));remove.type='button';remove.disabled=s.busy;remove.addEventListener('click',()=>apply(s.links.filter((_,n)=>n!==i),false));head.append(remove);box.append(head,el('p','small',l.reviewNote));for(const block of l.blockers)box.append(badge(block));items.push(box)}
 $('reviewed-row-list').replaceChildren(...(items.length?items:[el('p','muted',t('noLinks'))]));
 const summary=el('div','summary');kv(summary,[['mappedQty',total(r.links.map(l=>({qty:l.requestedQty})))+' / '+total(r.links.map(l=>({qty:l.offeredQty})))],['unlinkedRequest',r.unmappedRequestedQty],['unlinkedOffer',r.unmappedOfferedQty]]);
 summary.append(badge('held'));$('review-summary').replaceChildren(summary);
 $('message').textContent=s.status?t(s.status):'';updateButton()
}
function render(){renderHeader();renderOverview();$('sources').replaceChildren(renderDocument('request',preview().rfq,rfqSource),renderDocument(active,preview().offer,offers[active]));renderCommercial();renderSuggestions();renderSelection();renderReview()}
async function apply(links,clear){
 const key=active,s=states[key];if(s.busy)return;s.busy=true;renderSuggestions();renderSelection();renderReview();
 try{
  const result=await reviewPdfMappings({...inputFor(key),actor,decision:{previewSha256:previews[key].previewSha256,links}});
  if(!s.busy)return; // Only session state belonging to this supplier.
  s.links=structuredClone(links);s.review=result;s.status=links.length?'linked':null;
  if(clear){s.selectionA.clear();s.selectionB.clear();s.note=''}
 }catch{s.status='error'}finally{s.busy=false;if(active===key)render()}
}
$('language').addEventListener('change',e=>{lang=e.target.value;render()});
$('supplier').addEventListener('change',e=>{active=e.target.value;render()});
$('mode').addEventListener('change',e=>state().mode=e.target.value);
$('note').addEventListener('input',e=>{state().note=e.target.value;updateButton()});
$('clear-selection').addEventListener('click',()=>{state().selectionA.clear();state().selectionB.clear();renderSelection()});
$('add-link').addEventListener('click',()=>{const s=state();if(s.busy||!s.selectionA.size||!s.selectionB.size||!s.note.trim())return;apply([...s.links,{rfqPositions:[...s.selectionA],offerPositions:[...s.selectionB],mode:s.mode,reviewNote:s.note}],true)});
$('reset').addEventListener('click',()=>apply([],true));
render();document.body.dataset.ready='true';
