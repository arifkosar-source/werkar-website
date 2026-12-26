import {openLocalPdf,pdfjsVersion} from './pdf-engine.mjs';
import {candidateRows,compareCandidates,localCommercial,manualCommercialChoices,manualCommercialCandidate} from './local-evidence.mjs';
import {copy} from './strings.mjs';
const $=s=>document.getElementById(s),langs=['tr','en','de','fr'];const el=(tag,text,cls)=>{const a=document.createElement(tag);if(text!==undefined)a.textContent=String(text);if(cls)a.className=cls;return a};
let lang=new URL(location.href).searchParams.get('lang')||'tr';if(!langs.includes(lang))lang='tr';
let busy=false,active='table',results=null,status='',epoch=0,viewEpoch=0,manualSelection=null;
const layout={rfq:'item-block',table:'inch-table',drawing:'drawing-system'},docs=Object.fromEntries(Object.keys(layout).map(k=>[k,{doc:null,status:'empty'}]));
const t=k=>(copy[k]??copy.unknown)[langs.indexOf(lang)],maybe=v=>v==null?t('unknown'):copy[v]?t(v):String(v);
const pageList=(s,optional=false)=>{s=s.trim();if(optional&&!s)return [];if(!/^\d{1,2}(\s*,\s*\d{1,2})*$/.test(s))throw Error('pages');const p=s.split(',').map(Number);if(p.some(v=>v<1||v>80)||new Set(p).size!==p.length)throw Error('pages');return p};
function trans(){document.documentElement.lang=lang;document.title='WERKAR | '+t('title');document.querySelectorAll('[data-t]').forEach(x=>x.textContent=t(x.dataset.t));$('language').value=lang;$('back').href='/management?lang='+lang;$('status').textContent=status?t(status):'';for(const k of Object.keys(docs))receipt(k);render()}
function create(){for(const k of Object.keys(docs)){const card=el('article',undefined,'card'),h=el('h3');h.dataset.t=k;card.append(h);
 const file=el('input');file.id=k+'-file';file.type='file';file.accept='application/pdf,.pdf';const label=el('label',undefined,'file-field'),labelText=el('span');labelText.dataset.t='file';const face=el('span',undefined,'file-face');face.id=k+'-face';label.append(labelText,file,face);card.append(label);file.onchange=()=>choose(k);
 for(const [suffix,key,value] of [['pages','pages',k==='drawing'?'2':'1'],['commercial','commercialPages','']]){const l=el('label'),s=el('span'),a=el('input');s.dataset.t=key;a.id=k+'-'+suffix;a.value=value;a.oninput=()=>{status='';invalidate();trans()};l.append(s,a);card.append(l)}
 const l=el('label'),pageLabel=el('span'),n=el('input');pageLabel.dataset.t='source';n.id=k+'-source-page';n.type='number';n.min='1';n.max='80';n.value='1';n.step='1';n.oninput=()=>{if(status==='invalidPage'){status='';trans()}};l.append(pageLabel,n);card.append(l);const open=el('button',undefined,'secondary');open.type='button';open.dataset.t='openPage';open.id=k+'-open';open.onclick=()=>{const v=Number(n.value);if(!Number.isInteger(v)||v<1||v>docs[k].doc?.pageCount){status='invalidPage';trans();return}status='';trans();void view(k,v)};card.append(open);const p=el('p',undefined,'status');p.id=k+'-status';p.setAttribute('role','status');card.append(p);$('docs').append(card)
}}
function receipt(k){const d=docs[k],f=$(k+'-file').files[0];$(k+'-face').textContent=f?f.name:t('choose');$(k+'-status').textContent=t(d.status)+(d.doc?' · '+d.doc.pageCount+' '+t('page'):'')}
function invalidate(){epoch++;results=null;manualSelection=null;closeView();render()}
async function choose(k){const d=docs[k],file=$(k+'-file').files[0];invalidate();const selectedEpoch=epoch;const old=d.doc;d.doc=null;d.status=file?'loading':'empty';busy=true;receipt(k);controls();await old?.close();
 try{if(file){const doc=await openLocalPdf(file);if(selectedEpoch!==epoch){await doc.close();return}d.doc=doc;d.status='ready'}}
 catch{d.status='error'}finally{busy=false;receipt(k);controls()}
}
function controls(){for(const k of Object.keys(docs)){for(const s of ['file','pages','commercial','source-page'])$(k+'-'+s).disabled=busy;$(k+'-open').disabled=busy||!docs[k].doc}$('compare').disabled=busy||!docs.rfq.doc||!docs[active].doc;$('supplier').disabled=busy;$('reset').disabled=false}
async function compare(){if(busy)return;invalidate();const current=epoch;busy=true;status='loading';trans();
 try{const output={};for(const k of ['rfq',active]){const d=docs[k],pages=pageList($(k+'-pages').value),commercial=pageList($(k+'-commercial').value,true);if([...pages,...commercial].some(n=>n>d.doc.pageCount))throw Error('invalidPage');const selected=[...new Set([...pages,...commercial])];let e;try{e=await d.doc.evidence(selected)}catch{output[k]={rows:{rows:[],issues:['read-review'],quantity:null},commercial:localCommercial({schema:'werkar-device-pdf-candidate-v1'},[]),pages:selected,commercialPages:commercial,manual:{}};continue}output[k]={rows:candidateRows(e,layout[k],pages),commercial:localCommercial(e,commercial),pages:selected,commercialPages:commercial,manual:{}}}
 if(current!==epoch)return;results={request:output.rfq,offer:output[active],comparison:compareCandidates(output.rfq.rows,output[active].rows),active};status='';
 }catch(e){status=e.message==='invalidPage'||e.message==='pages'?'invalidPage':'read-review';results=null}finally{busy=false;trans()}
}
function button(k,page){const b=el('button',t('page')+' '+page,'secondary source');b.type='button';b.onclick=()=>view(k,page);return b}
function rowTable(k,data){const box=el('article',undefined,'card');box.append(el('h3',t(k)));const bar=el('div',undefined,'actions');for(const n of data.pages)bar.append(button(k,n));box.append(bar);const table=el('table',undefined,'rows'),head=el('tr');for(const s of ['pos','size','qty','source'])head.append(el('th',t(s)));table.append(head);
 for(const r of data.rows.rows){const tr=el('tr');tr.append(el('td',r.position),el('td',r.width&&r.height?r.width+' × '+r.height+' '+r.unit:t('unknown')),el('td',r.qty));const c=el('td');c.append(button(k,r.page));tr.append(c);table.append(tr)}
 box.append(table);if(data.rows.quantity===null&&data.rows.rows.length)box.append(el('p',t('provisionalRows')+': '+data.rows.rows.length,'badge'));for(const x of data.rows.issues)box.append(el('span',t(x),'badge'));return box}
function manualEditor(){
 const host=$('manual-editor');host.replaceChildren();const snapshot=results;
 const card=el('div',undefined,'card');card.append(el('h3',t('manualHeading')),el('p',t('manualNote'),'warning'));
 const options=[['rfq',snapshot.request],[snapshot.active,snapshot.offer]].filter(([,d])=>d.commercialPages.length);
 if(!options.length){card.append(el('p',t('manualNoPages')));host.append(card);return}
 const fieldset=el('div',undefined,'manual-fields'),field=el('select'),side=el('select'),page=el('select'),valueArea=el('div');
 function label(key,control){const l=el('label');l.append(el('span',t(key)),control);return l}
 const addOption=(select,v,label)=>{const o=el('option',label);o.value=String(v);select.append(o)};
 for(const [k] of options)addOption(side,k,t(k));
 for(const f of Object.keys(snapshot.request.commercial))addOption(field,f,t(f));
 side.id='manual-side';field.id='manual-field';page.id='manual-page';if(options.some(([k])=>k===manualSelection?.side))side.value=manualSelection.side;if(Object.hasOwn(snapshot.request.commercial,manualSelection?.field))field.value=manualSelection.field;
 const msg=el('p','', 'status');msg.setAttribute('role','status');
 const data=()=>options.find(([k])=>k===side.value)?.[1];
 let input;
 function refresh(){
  const d=data();page.replaceChildren();for(const p of d.commercialPages)addOption(page,p,t('page')+' '+p);
  const choices=manualCommercialChoices(field.value);
  input=el(choices?'select':'input');input.id='manual-value';if(choices){addOption(input,'',t('unknown'));for(const c of choices)addOption(input,c,maybe(c))}else{input.type='text';input.maxLength=240;input.autocomplete='off'}
  const existing=d.manual[field.value];if(existing){page.value=String(existing.page);input.value=existing.value}
  valueArea.replaceChildren(label('manualValue',input));msg.textContent='';
 }
 side.onchange=field.onchange=()=>{manualSelection={side:side.value,field:field.value};refresh()};refresh();
 fieldset.append(label('manualDocument',side),label('term',field),label('source',page),valueArea);card.append(fieldset);
 const actions=el('div',undefined,'actions'),open=el('button',t('openPage'),'secondary'),save=el('button',t('manualSave')),remove=el('button',t('manualRemove'),'secondary');
 open.type=save.type=remove.type='button';open.id='manual-open';save.id='manual-save';remove.id='manual-remove';
 open.onclick=()=>{if(results===snapshot&&data().commercialPages.includes(Number(page.value)))void view(side.value,Number(page.value))};
 save.onclick=()=>{if(results!==snapshot)return;try{const d=data();const a=manualCommercialCandidate({field:field.value,value:input.value,page:Number(page.value),selectedPages:d.commercialPages,pageCount:docs[side.value].doc.pageCount});d.manual[field.value]=a;manualSelection={side:side.value,field:field.value};render()}catch{msg.textContent=t('manualInvalid')}};
 remove.onclick=()=>{if(results!==snapshot)return;delete data().manual[field.value];manualSelection={side:side.value,field:field.value};render()};
 actions.append(open,save,remove);card.append(actions,msg);host.append(card)
}
function render(){ $('result').hidden=!results;if(!results){$('manual-editor').replaceChildren();controls();return}const c=results.comparison,card=(k,v)=>{const a=el('article',undefined,'card');a.append(el('h3',t(k)),el('span',maybe(v),'value'));return a};
 $('overview').replaceChildren(card('rfq',c.requested),card(results.active,c.offered),card('diff',c.difference));$('rows').replaceChildren(rowTable('rfq',results.request),rowTable(results.active,results.offer));
 const table=el('table',undefined,'rows'),h=el('tr');for(const k of ['term','rfq',results.active])h.append(el('th',t(k)));table.append(h);for(const [k,a] of Object.entries(results.request.commercial)){const b=results.offer.commercial[k],tr=el('tr');tr.append(el('th',t(k)));for(const [side,v] of [['rfq',a],[results.active,b]]){const td=el('td',v.conflict?t('conflict'):maybe(v.value));if(v.page)td.append(button(side,v.page));const a=(side==='rfq'?results.request:results.offer).manual[k];if(a){const annotation=el('div',undefined,'manual-candidate');annotation.append(el('strong',t('manualLabel')),el('span',manualCommercialChoices(k)?maybe(a.value):a.value),button(side,a.page));td.append(annotation)}tr.append(td)}table.append(tr)}$('commercial').replaceChildren(table);manualEditor();
 $('groups').replaceChildren(...(c.geometryCandidates.length?c.geometryCandidates.map(g=>el('p',g.rfqPositions.join(', ')+' → '+g.offerPositions.join(', ')+' · '+g.requested+' / '+g.offered+' '+t('qty'))):[el('p',t('noGroups'))]));controls()}
function closeView(){viewEpoch++;$('canvas').width=0;$('canvas').height=0;$('viewerStatus').textContent='';if($('viewer').open)$('viewer').close()}
async function view(k,page){const doc=docs[k].doc;if(!doc)return;closeView();const v=viewEpoch,canvas=$('canvas');$('viewerTitle').textContent=t(k)+' · '+t('page')+' '+page;$('viewerStatus').textContent=t('loading');$('viewer').showModal();
 try{const tmp=document.createElement('canvas');await doc.render(page,tmp);if(v!==viewEpoch||!$('viewer').open){tmp.width=0;tmp.height=0;return}canvas.width=tmp.width;canvas.height=tmp.height;canvas.getContext('2d').drawImage(tmp,0,0);tmp.width=0;tmp.height=0;$('viewerStatus').textContent=''}
 catch{if(v===viewEpoch){canvas.width=0;canvas.height=0;$('viewerStatus').textContent=t('error')}}}
async function reset(){invalidate();const old=Object.values(docs).map(d=>d.doc);for(const k of Object.keys(docs)){docs[k].doc=null;docs[k].status='empty';$(k+'-file').value='';receipt(k)}status='';controls();await Promise.allSettled(old.map(d=>d?.close()));trans()}
create();$('language').onchange=()=>{closeView();lang=$('language').value;trans()};$('supplier').onchange=()=>{active=$('supplier').value;invalidate();trans()};$('compare').onclick=compare;$('reset').onclick=reset;$('close').onclick=closeView;$('viewer').addEventListener('close',()=>{if(!$('viewer').open){viewEpoch++;$('canvas').width=0;$('canvas').height=0}});window.addEventListener('pagehide',()=>{void reset()});
trans();document.body.dataset.ready='true';document.body.dataset.pdfjs=pdfjsVersion;
