import {manualCommercialUI} from './manual-commercial.js';
import {copy} from './strings.js';
import {copy as prior} from '../pdf-quote-review/strings.js';
const $=x=>document.getElementById(x),langs=['tr','en','de','fr'];
let lang='tr',busy=false,notice=null,reviewNotice=null,active='table',viewerController=null,viewerUrl=null,viewerGeneration=0;
const loopback=location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname);
const configs={rfq:{kind:'rfq',supplierId:null,layout:'item-block'},table:{kind:'supplier-quote',supplierId:'S',layout:'inch-table'},drawing:{kind:'supplier-quote',supplierId:'T',layout:'drawing-system'}};
const docs=Object.fromEntries(Object.keys(configs).map(k=>[k,{receipt:null,status:'notUploaded'}])),reviews={};
const t=k=>(copy[k]??prior[k]??copy.unknown)[langs.indexOf(lang)];
const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=String(text);return x};
const badge=k=>el('span','badge',t(k));
const manual=manualCommercialUI({root:$('manualCommercial'),t,el,post,showPage,active:()=>active,locked:()=>busy,rerender:st=>{if(reviews[active]===st)render()}});
function translate(){closeViewer();document.documentElement.lang=lang;document.title='WERKAR | '+t('title');document.querySelectorAll('[data-t]').forEach(x=>x.textContent=t(x.dataset.t));for(const k of Object.keys(configs))receipt(k);$('notice').textContent=notice?t(notice):'';$('reviewNotice').textContent=reviewNotice?t(reviewNotice):'';render()}
function field(k,type,value){const l=el('label','field'),s=el('span','',t(type)),input=el('input');s.dataset.t=type;input.id=k+'-'+type;input.type=type==='file'?'file':'text';if(type==='file'){input.accept='application/pdf,.pdf';input.className='native-file';const face=el('span','file-face',t('selectFile'));face.id=k+'-file-face';l.append(s,input,face)}else{input.value=value;l.append(s,input)}return l}
function makeUploads(){for(const k of Object.keys(configs)){
 const box=el('article','card upload-card'),h=el('h3','',t(k));h.dataset.t=k;h.style.margin='0';
 box.append(h,field(k,'file'),field(k,'pages',k==='drawing'?'2':'1'));if(k==='drawing')box.append(field(k,'summaryPages','1'));box.append(field(k,'commercialPages',''));
 const btn=el('button','',t('register'));btn.id=k+'-register';btn.dataset.t='register';btn.addEventListener('click',()=>upload(k));
 const status=el('p','receipt');status.id=k+'-receipt';status.setAttribute('role','status');box.append(btn,status);$('uploads').append(box);
 $(k+'-file').addEventListener('change',()=>{docs[k]={receipt:null,status:'notUploaded'};invalidate(k);receipt(k);controls()});
 for(const type of ['pages','commercialPages',...(k==='drawing'?['summaryPages']:[])])$(k+'-'+type).addEventListener('input',()=>{invalidate(k);controls()});
 }}
function receipt(k){const d=docs[k],p=$(k+'-receipt');const file=$(k+'-file').files[0];$(k+'-file-face').textContent=file?file.name:t('selectFile');p.textContent=t(d.status)+(d.receipt?' · v'+d.receipt.revision:'');p.dataset.status=d.status==='registered'?'registered':['uploadError','invalidFile'].includes(d.status)?'error':'pending'}
function invalidate(k){closeViewer();if(k==='rfq'){delete reviews.table;delete reviews.drawing}else delete reviews[k];notice=null;reviewNotice=null;$('notice').textContent='';render()}
function pages(s){if(!/^\s*\d{1,2}(\s*,\s*\d{1,2})*\s*$/.test(s))throw Error('pages');const n=s.split(',').map(Number);if(n.some(i=>i<1||i>80)||n.length!==new Set(n).size)throw Error('pages');return n}
function selection(k){const p=pages($(k+'-pages').value),raw=$(k+'-commercialPages').value.trim(),commercial=raw?{commercialPages:pages(raw)}:{};if(k!=='drawing')return {pages:p,...commercial};const s=pages($(k+'-summaryPages').value);if(s.some(x=>p.includes(x)))throw Error('pages');return {drawingPages:p,summaryPages:s,...commercial}}
function selections(){const out={projectId:'P'};for(const [key,k] of [['rfq','rfq'],['offer',active]]){const x=docs[k].receipt,c=configs[k];if(!x)throw Error('unregistered');out[key]={documentId:x.documentId,revision:x.revision,sha256:x.sha256,layout:c.layout,selection:selection(k),...(k==='rfq'?{}:{supplierId:c.supplierId})}}return out}
async function post(path,data,metadata){
 if(!loopback)throw Error('test-only');
 const headers={'x-werkar-pdf-request':'1','x-werkar-project':'P','content-type':metadata?'application/pdf':'application/json'};
 if(metadata)headers['x-werkar-pdf-metadata']=JSON.stringify(metadata);
 const res=await fetch('/private-pdf/'+path,{method:'POST',headers,body:metadata?data:JSON.stringify(data),credentials:'same-origin',cache:'no-store',redirect:'error'});
 const v=await res.json();if(!res.ok)throw Error('not-verified');return v
}
async function upload(k){
 if(busy||!loopback)return;const file=$(k+'-file').files[0],d=docs[k];if(!file||file.size<5||file.size>12*1024*1024||!/\.pdf$/i.test(file.name)){d.status='invalidFile';receipt(k);return}
 busy=true;d.status='uploading';invalidate(k);receipt(k);controls();
 try{const bytes=await file.arrayBuffer(),hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
 const c=configs[k],m={projectId:'P',documentId:'demo-'+crypto.randomUUID(),kind:c.kind,supplierId:c.supplierId,quotationId:null,expectedRevision:0,expectedRegistryEpoch:0,sha256:hash,byteLength:file.size};
 const r=await post('upload',file,m);
 if(r.status!=='registered-review-only'||r.documentId!==m.documentId||r.revision!==1||r.sha256!==hash||r.byteLength!==file.size)throw Error('receipt');
 d.receipt=r;d.status='registered';
 }catch{d.receipt=null;d.status='uploadError'}finally{busy=false;receipt(k);controls()}
}
function controls(){for(const k of Object.keys(configs)){const d=docs[k];$(k+'-register').disabled=!loopback||busy||!!d.receipt||d.status==='uploadError'||!$(k+'-file').files.length;$(k+'-file').disabled=busy;$(k+'-pages').disabled=busy;$(k+'-commercialPages').disabled=busy;if(k==='drawing')$(k+'-summaryPages').disabled=busy}
 $('supplier').disabled=busy;$('preview').disabled=!loopback||busy||!docs.rfq.receipt||!docs[active].receipt;
 const st=reviews[active];$('link').disabled=busy||!st||!st.a.size||!st.b.size||!st.note.trim();$('clear').disabled=busy||!st?.links.length;
 $('note').disabled=busy;$('mode').disabled=busy
}
function resetViewer(){viewerGeneration++;viewerController?.abort();viewerController=null;if(viewerUrl){URL.revokeObjectURL(viewerUrl);viewerUrl=null}$('pageImage').replaceChildren();$('pageNotice').textContent=''}
function closeViewer(){resetViewer();if($('pageViewer').open)$('pageViewer').close()}
function pageButtons(refs,side){const box=el('div','source-buttons');for(const page of [...new Set(refs.map(x=>x.page))]){const b=el('button','secondary source-page',t('openPage')+' '+page);b.type='button';b.dataset.side=side;b.dataset.page=page;b.disabled=busy;b.onclick=()=>showPage(side,page);box.append(b)}return box}
async function showPage(side,page){
 const st=reviews[active];if(!loopback||busy||!st)return;
 resetViewer();const generation=viewerGeneration,controller=new AbortController();viewerController=controller;
 $('pageTitle').textContent=t('pageViewer')+' · '+t(side==='rfq'?'rfq':active)+' · '+t('openPage')+' '+page;$('pageNotice').textContent=t('pageLoading');if(!$('pageViewer').open)$('pageViewer').showModal();
 try{
  const binding=st.preview.bindingSha256,reply=await fetch('/private-pdf/page',{method:'POST',headers:{'x-werkar-pdf-request':'1','x-werkar-project':'P','content-type':'application/json'},body:JSON.stringify({request:st.request,pageRequest:{side,page,expectedBindingSha256:binding}}),credentials:'same-origin',cache:'no-store',redirect:'error',signal:controller.signal});
  if(!reply.ok||reply.headers.get('content-type')!=='image/png'||reply.headers.get('x-werkar-page')!==String(page)||reply.headers.get('x-werkar-side')!==side||reply.headers.get('x-werkar-binding')!==binding)throw Error('page');
  const size=Number(reply.headers.get('content-length'));if(!Number.isSafeInteger(size)||size<45||size>8*1024*1024)throw Error('size');
  const blob=await reply.blob();if(generation!==viewerGeneration||controller.signal.aborted||!$('pageViewer').open)return;if(blob.size!==size||blob.type!=='image/png')throw Error('size');
  viewerUrl=URL.createObjectURL(blob);const img=el('img','source-raster');img.alt=$('pageTitle').textContent;img.src=viewerUrl;
  img.onerror=()=>{if(generation===viewerGeneration){resetViewer();$('pageNotice').textContent=t('pageError')}};
  $('pageImage').replaceChildren(img);$('pageNotice').textContent='';
 }catch{if(generation===viewerGeneration&&!controller.signal.aborted){resetViewer();$('pageNotice').textContent=t('pageError')}}
}
function cash(value,o){return value==null?t('unknown'):String(value)+' '+(o.currency||' · '+t('unknown'))}
function dims(row){return row.width&&row.height?row.width+' × '+row.height+' '+row.unit:t('unknown')}
function card(k,quantity,extra){const d=el('article','card');d.append(el('div','kicker',t(k)),el('div','number',quantity??t('unknown')),el('div','small',extra));return d}
function table(k,r){const d=el('section','document');d.append(el('div','doc-title',t(k)));const side=k==='rfq'?'rfq':'offer',selected=Object.values(reviews[active].request[side].selection).flat().map(page=>({page}));const pageBar=el('div','selected-source-pages');pageBar.append(el('div','small',t('pageViewer')),pageButtons(selected,side));d.append(pageBar);const table=el('table','table'),head=el('thead'),tr=el('tr');for(const key of ['pos','size','qty','amount'])tr.append(el('th','',t(key)));head.append(tr);table.append(head);
 const body=el('tbody');for(const row of r.rows){const tr=el('tr'),amount=el('td','',k==='rfq'?'—':cash(row.lineTotal,r));const refs=el('details');refs.append(el('summary','',t('source')),el('p','ref',row.sources.map(s=>s.page+'/'+s.line).join(', ')),pageButtons(row.sources,k==='rfq'?'rfq':'offer'));amount.append(refs);tr.append(el('td','',row.position),el('td','',dims(row)),el('td','',row.qty),amount);body.append(tr)}table.append(body);d.append(table);
 for(const i of r.issues)d.append(badge(i.code));return d}
function choices(k,rows,st,side){const box=el('div','selection-box');box.append(el('h4','',t(k)));const selected=side==='a'?st.a:st.b,used=new Set(st.links.flatMap(l=>side==='a'?l.rfqPositions:l.offerPositions));
 for(const row of rows){const l=el('label','choice'),c=el('input');c.type='checkbox';c.dataset.side=side;c.value=row.position;c.checked=selected.has(row.position);c.disabled=busy||used.has(row.position);c.onchange=()=>{if(c.checked)selected.add(row.position);else selected.delete(row.position);controls()};l.append(c,el('span','',row.position+' · '+dims(row)+' · '+row.qty));box.append(l)}return box}
function renderCurrentCommercial(c){
 const table=el('table','table current-terms'),head=el('thead'),tr=el('tr');for(const title of ['term','rfq',active,'comparison'])tr.append(el('th','',t(title)));head.append(tr);table.append(head);const body=el('tbody');
 const value=(data)=>{if(data.status!=='stated')return t(data.status);const v=data.value;if(copy[v]||prior[v])return t(v);for(const unit of ['working days','calendar days','weeks'])if(v.endsWith(' '+unit))return v.slice(0,-unit.length)+t(unit);return v};
 const cell=(data,side)=>{const d=el('td','',value(data));if(data.sources.length)d.append(el('div','small',t('source')+': '+data.sources.map(x=>x.page+'/'+x.line).join(', ')),pageButtons(data.sources,side));return d};
 for(const [k,v] of Object.entries(c.comparison)){const row=el('tr');row.dataset.field=k;row.dataset.status=v.status;const state=el('td');state.append(badge(v.status));row.append(el('th','',t(k)),cell(v.request,'rfq'),cell(v.offer,'offer'),state);body.append(row)}table.append(body);$('currentCommercial').replaceChildren(table,badge('held'));
}
function render(){
 const st=reviews[active];$('result').hidden=!st;
 if(!st){manual.render(null);controls();return}
 const p=st.preview.preview,r=p.rfq,o=p.offer,diff=r.quantityCandidate==null||o.quantityCandidate==null?t('unknown'):o.quantityCandidate-r.quantityCandidate;
 $('summary').replaceChildren(card('rfq',r.quantityCandidate,t('qty')),card(active,o.quantityCandidate,t('qty')),card('missing',diff,t('held')));
 $('rows').replaceChildren(table('rfq',r),table(active,o));
 const scope=el('div','card'),total=el('div','card');scope.append(el('div','kicker',t('layoutOnly')),el('strong','',t('currency')+': '+(o.currency??t('unknown'))),el('p','',t('delivery')+': '+(o.incoterm??t('unknown'))));for(const k of ['glassSupply','factoryGlazing','siteInstallation','freight','tax','insurance','customs'])scope.append(el('div','small',t(k)+': '+t(o.scope[k]?.value??'unknown')));
 total.append(el('strong','',t('total')+': '+cash(o.amounts['GRAND TOTAL']?.value,o)));for(const s of o.systemTotals)total.append(el('p','',t('aggregate')+' · '+s.system+': '+cash(s.amount,o)));total.append(badge('held'));$('commercial').replaceChildren(scope,total);renderCurrentCommercial(p.currentCommercial);manual.render(st);
 $('selection').replaceChildren(choices('rfq',r.rows,st,'a'),choices(active,o.rows,st,'b'));$('mode').value=st.mode;$('note').value=st.note;
 const out=[];for(const l of st.review?.links??[]){const b=el('div','linked');b.append(el('strong','',t('reviewed')+' · '+l.rfqPositions.join(', ')+' → '+l.offerPositions.join(', ')),el('p','small',l.reviewNote),badge('unconfirmed'));for(const k of l.blockers)b.append(badge(k));out.push(b)}
 if(st.review)out.push(el('p','summary',t('unmapped')+': '+st.review.unmappedRequestedQty+' / '+st.review.unmappedOfferedQty));
 $('reviewed').replaceChildren(...out);$('reviewNotice').textContent=reviewNotice?t(reviewNotice):'';controls()
}
async function preview(){
 if(busy)return;closeViewer();let req;try{req=selections()}catch{notice='invalidPages';$('notice').textContent=t(notice);return}
 busy=true;delete reviews[active];notice='loading';reviewNotice=null;$('notice').textContent=t(notice);render();
 try{const p=await post('preview',{request:req});if(p.schema!=='werkar-private-pdf-review-v1'||p.priceComparable!==false||!p.bindingSha256)throw Error('preview');
 reviews[active]={request:req,preview:p,links:[],a:new Set(),b:new Set(),mode:'supply',note:'',review:null};notice=null
 }catch{notice='reviewError'}finally{busy=false;$('notice').textContent=notice?t(notice):'';render()}
}
async function review(clear=false){const st=reviews[active];if(!st||busy)return;
 const links=clear?[]:[...st.links,{rfqPositions:[...st.a],offerPositions:[...st.b],mode:st.mode,reviewNote:st.note.trim()}];
 busy=true;reviewNotice='loading';render();
 try{const response=await post('review',{request:st.request,decision:{expectedBindingSha256:st.preview.bindingSha256,previewSha256:st.preview.preview.previewSha256,links}});
 if(response.bindingSha256!==st.preview.bindingSha256||response.priceComparable!==false||!response.review)throw Error('review');
 st.links=links;st.review=response.review;st.a.clear();st.b.clear();st.note='';reviewNotice=null
 }catch{delete reviews[active];notice='reviewError';$('notice').textContent=t(notice);reviewNotice=null}finally{busy=false;render()}
}
$('closeViewer').onclick=closeViewer;$('pageViewer').addEventListener('close',()=>{if(!$('pageViewer').open)resetViewer()});window.addEventListener('pagehide',closeViewer);
makeUploads();$('language').onchange=()=>{lang=$('language').value;translate()};$('supplier').onchange=()=>{active=$('supplier').value;notice=null;reviewNotice=null;translate()};
$('preview').onclick=preview;$('link').onclick=()=>review();$('clear').onclick=()=>review(true);$('note').oninput=()=>{const st=reviews[active];if(st)st.note=$('note').value;controls()};$('mode').onchange=()=>{const st=reviews[active];if(st)st.mode=$('mode').value};
translate();document.body.dataset.ready='true';
