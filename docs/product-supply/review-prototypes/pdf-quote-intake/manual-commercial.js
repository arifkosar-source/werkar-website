/* Fixture UI only; source text is loaded from the authorized server, never posted
 * as evidence. Typed interpretation is intentionally segregated from automatic values. */
export function manualCommercialUI({root,t,el,post,showPage,active,locked,rerender}){
 function state(st){
  if(!st.manual)st.manual={side:'offer',field:'',page:0,offset:0,evidence:null,selected:new Set(),interpretation:'',note:'',confirmed:false,busy:false,error:false,candidates:[]};
  return st.manual
 }
 const request=(st,m,extra)=>({request:st.request,manualRequest:{side:m.side,page:m.page,expectedBindingSha256:st.preview.bindingSha256,...extra}});
 function reset(m){m.evidence=null;m.selected.clear();m.offset=0;m.interpretation='';m.note='';m.confirmed=false;m.error=false}
 function select(label,id,options,value,disabled,change){const l=el('label','field'),s=el('select');l.append(el('span','',t(label)),s);s.id=id;
  for(const [v,name] of options){const o=el('option','',name);o.value=v;s.append(o)}s.value=String(value);s.disabled=disabled||!options.length;s.onchange=()=>change(s.value);return l}
 function render(st){
  root.replaceChildren();if(!st)return;
  const m=state(st),auto=(m.side==='rfq'?st.preview.preview.currentCommercial.request:st.preview.preview.currentCommercial.offer);
  const fields=Object.entries(auto.fields).filter(([,x])=>x.status==='unknown'||x.status==='conflict').map(([k])=>[k,t(k)]);
  const pages=auto.selectedPages.map(n=>[String(n),String(n)]);
  if(!fields.some(([k])=>k===m.field))m.field=fields[0]?.[0]??'';
  if(!pages.some(([n])=>Number(n)===m.page))m.page=Number(pages[0]?.[0]??0);
  const disabled=locked()||m.busy;
  const controls=el('div','manual-controls');
  controls.append(select('manualSide','manual-side',[['rfq',t('rfq')],['offer',t(active())]],m.side,disabled,v=>{m.side=v;m.field='';m.page=0;reset(m);render(st)}),
   select('manualField','manual-field',fields,m.field,disabled,v=>{m.field=v;reset(m);render(st)}),
   select('manualPage','manual-page',pages,m.page,disabled,v=>{m.page=Number(v);reset(m);render(st)}));root.append(controls);
  const bar=el('div','action-row'),load=el('button','secondary',t('manualLoad'));load.id='manual-load';load.type='button';load.disabled=disabled||!m.field||!m.page;load.onclick=()=>loadLines(st,0);bar.append(load);
  if(m.page){const view=el('button','secondary',t('openPage')+' '+m.page);view.type='button';view.disabled=disabled;view.onclick=()=>showPage(m.side,m.page);bar.append(view)}root.append(bar);
  if(!m.field||!m.page)root.append(el('p','muted',t('manualNoFields')));
  if(m.evidence){
   const lines=el('div','manual-lines');lines.append(el('strong','',t('manualSelectLines')));
   for(const line of m.evidence.lines){const l=el('label','choice'),c=el('input');c.type='checkbox';c.value=line.line;c.checked=m.selected.has(line.line);c.disabled=disabled||!line.selectable||(!c.checked&&m.selected.size>=4);
    c.onchange=()=>{if(c.checked)m.selected.add(line.line);else m.selected.delete(line.line);m.confirmed=false;render(st)};
    l.append(c,el('span','',line.line+' · '+(line.selectable?line.text:t('manualUnusable'))));lines.append(l)}root.append(lines);
   const nav=el('div','action-row');for(const [label,n] of [['manualPrevious',m.offset>0?Math.max(0,m.offset-80):null],['manualNext',m.evidence.nextOffset]]){const button=el('button','secondary',t(label));button.type='button';button.disabled=disabled||n===null;button.onclick=()=>loadLines(st,n);nav.append(button)}root.append(nav);
   const inputs=el('div','manual-inputs');for(const [label,key] of [['manualInterpretation','interpretation'],['manualNote','note']]){const l=el('label','field'),a=el('textarea');a.id='manual-'+key;a.maxLength=240;a.value=m[key];a.disabled=disabled;a.oninput=()=>{m[key]=a.value;m.confirmed=false;confirm.checked=false;update()};l.append(el('span','',t(label)),a);inputs.append(l)}root.append(inputs);
   const check=el('label','choice'),confirm=el('input');confirm.type='checkbox';confirm.id='manual-confirm';confirm.checked=m.confirmed;confirm.disabled=disabled;check.append(confirm,el('span','',t('manualConfirm')));root.append(check);
   const submit=el('button','',t('manualSubmit'));submit.id='manual-submit';submit.type='button';const update=()=>{submit.disabled=disabled||!m.selected.size||!m.interpretation.trim()||!m.note.trim()||!m.confirmed};confirm.onchange=()=>{m.confirmed=confirm.checked;update()};
   submit.onclick=()=>submitReview(st);update();root.append(submit)
  }
  if(m.busy)root.append(el('p','message',t('loading')));
  if(m.error){const p=el('p','message',t('manualError'));p.id='manual-error';p.setAttribute('role','status');root.append(p)}
  const candidates=el('div','manual-candidates');for(const c of m.candidates){const box=el('article','card manual-candidate');box.dataset.field=c.field;box.append(el('strong','',t('manualCandidate')+' · '+t(c.side==='rfq'?'rfq':active())+' · '+t(c.field)),el('p','',c.interpretation),el('p','small',c.note));
   for(const source of c.sources)box.append(el('div','manual-original',t('manualOriginal')+' · '+source.page+'/'+source.line+'\n'+source.text));
   const remove=el('button','secondary',t('manualRemove'));remove.type='button';remove.disabled=disabled;remove.onclick=()=>{m.candidates=m.candidates.filter(x=>x!==c);render(st)};box.append(remove);candidates.append(box)}root.append(candidates)
 }
 async function loadLines(st,offset){const m=state(st);if(m.busy||locked())return;m.busy=true;m.error=false;m.evidence=null;m.selected.clear();m.confirmed=false;render(st);
  try{const r=await post('manual-commercial',request(st,m,{offset}));const e=r.result;if(r.bindingSha256!==st.preview.bindingSha256||r.side!==m.side||r.priceComparable!==false||e?.schema!=='werkar-commercial-evidence-page-v1'||e.sha256!==st.request[m.side].sha256||e.page!==m.page||e.offset!==offset||!Array.isArray(e.lines))throw Error('evidence');m.evidence=e;m.offset=offset}
  catch{m.candidates=[];m.error=true}finally{m.busy=false;rerender(st)}}
 async function submitReview(st){const m=state(st);if(m.busy||locked())return;m.busy=true;m.error=false;render(st);
  try{const r=await post('manual-commercial',request(st,m,{field:m.field,lineIds:[...m.selected],interpretation:m.interpretation.trim(),note:m.note.trim(),confirmed:m.confirmed})),c=r.result;
   if(r.bindingSha256!==st.preview.bindingSha256||r.side!==m.side||r.priceComparable!==false||c?.schema!=='werkar-manual-commercial-candidate-v1'||c.field!==m.field||c.side!==m.side||c.priceComparable!==false||c.status!=='reviewer-interpretation-only')throw Error('candidate');
   m.candidates=m.candidates.filter(x=>x.side!==c.side||x.field!==c.field);m.candidates.push(c);m.selected.clear();m.interpretation='';m.note='';m.confirmed=false
  }catch{m.evidence=null;m.selected.clear();m.confirmed=false;m.candidates=[];m.error=true}finally{m.busy=false;rerender(st)}}
 return {render}
}
