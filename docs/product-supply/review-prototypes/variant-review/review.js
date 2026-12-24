import {copy} from "./copy.js";
export function mountReview(adapter){
 const el=id=>document.getElementById(id),dlg=el("review"),langSelect=el("language"),roleSelect=el("role"),launch=el("launch");
 let L,epoch=0,current=null,selectedAction=null,plan=null,busy=false,body,controls,status,previewArea,reason,actionSel,previewButton,caseSelect,detail,selectedSupplier;
 const n=(tag,text,parent,cls)=>{const e=document.createElement(tag);if(text!==null)e.textContent=text;if(cls)e.className=cls;parent?.append(e);return e};
 const btn=(parent,text,fn,cls)=>{const b=n("button",text,parent,cls);b.type="button";b.addEventListener("click",fn);return b};
 const addOpt=(sel,value,label)=>sel.add(new Option(label,value));
 const label=(parent,text,tag,id)=>{const node=n("label",text,parent),field=n(tag,null,node);field.id=id;return field};
 const role=()=>roleSelect.value,allowed=()=>["administrator","procurement"].includes(role());
 function updateHome(){
  L=copy(langSelect.value);document.documentElement.lang=langSelect.value;
  el("warning").textContent=L.prototype;el("role-label").firstChild.nodeType===3?el("role-label").firstChild.textContent=L.role:el("role-label").prepend(document.createTextNode(L.role));
  roleSelect.options[0].text=L.admin;roleSelect.options[1].text=L.proc;roleSelect.options[2].text=L.finance;launch.textContent=L.open;launch.hidden=!allowed();el("denied").textContent=L.denied;el("denied").hidden=allowed();
  langSelect.setAttribute("aria-label","Türkçe / English / Deutsch / Français");
 }
 function invalidate(){epoch++;busy=false;plan=null;previewArea?.replaceChildren();if(status){status.hidden=true;status.textContent=""}if(previewButton)previewButton.disabled=!selectedAction||!reason?.value.trim()}
 function closed(){epoch++;busy=false;current=null;selectedAction=null;plan=null;status=previewArea=reason=actionSel=previewButton=detail=caseSelect=null;dlg.replaceChildren()}
 function setStatus(text,cls=""){status.className="status "+cls;status.textContent=text;status.hidden=false}
 function listRows(parent,rows){
  const dl=n("dl",null,parent,"details");
  const visible=rows.filter(r=>r[2]!=="full"),technical=rows.filter(r=>r[2]==="full");
  if(!visible.length)dl.hidden=true;
  for(const [key,value,cls] of visible){const d=n("div",null,dl,cls);n("dt",key,d);n("dd",String(value),d,cls==="full"?"fingerprint":"")}
  if(technical.length){const box=n("details",null,parent,"technical");n("summary",L.fingerprintDetails,box);const hashes=n("dl",null,box,"details");for(const [key,value] of technical){const d=n("div",null,hashes,"full");n("dt",key,d);n("dd",String(value),d,"fingerprint")}}
  return dl;
 }
 function showScope(parent,scope){
  const rows=[[L.category,L[scope.category]],[L.kind,L[scope.kind==="configured"?"configured":"fixed"]]];
  for(const [key,value] of Object.entries(scope)){if(["schema","kind","category","fixed_model_confirmed"].includes(key))continue;rows.push([L[key==="hardware"?"hardwareField":key]??key,value])}
  listRows(parent,rows);n("p",L.scopeNote,parent,"muted")
 }
 function showEvidence(parent,evidence,catalogue){listRows(parent,[[L.document,evidence.ref],[L.documentRev,evidence.revision],[L.fingerprint,evidence.sha256,"full"],[L.catalogueFingerprint,catalogue.catalogue_sha256,"full"]]);n("p",L.bytesNote,parent,"muted")}
 function actions(item){
  if(item.status==="draft")return ["proposed"];
  if(role()!=="administrator")return [];
  if(item.status==="proposed")return ["verified","rejected"];
  if(item.status==="verified")return ["revoked"];
  if(item.status==="closed"&&item.successor)return ["supersede"];
  return [];
 }
 const actionLabel=a=>L[{proposed:"propose",verified:"verify",rejected:"reject",revoked:"revoke",supersede:"supersede"}[a]];
 function renderCase(){
  invalidate();detail.replaceChildren();current=adapter.fixtures.find(x=>x.id===caseSelect.value&&x.supplier_id===selectedSupplier.value)??null;
  selectedAction=null;previewButton=null;reason=null;actionSel=null;status=previewArea=null;
  if(!current)return;
  const item=current,top=n("section",null,detail,"card");n("h3",L.identity,top);n("span",L.current+": "+L[item.status],top,"pill");
  listRows(top,[[L.sku,item.catalogue.sku],[L.maker,item.catalogue.brand],[L.manufacturerCode,item.catalogue.code],[L.series,item.catalogue.series],[L.ref,item.identity.supplier_reference],[L.variant,item.identity.variant_label],[L.rev,item.revision],[L.epoch,item.epoch]]);
  const spec=n("section",null,detail,"card");n("h3",L.scope,spec);showScope(spec,item.scope);
  const doc=n("section",null,detail,"card");n("h3",L.evidence,doc);showEvidence(doc,item.evidence,item.catalogue);
  const area=n("section",null,detail,"card");n("h3",L.action,area);
  const available=actions(item);if(!available.length){n("p",L.noAction,area,"notice");return}
  actionSel=label(area,L.action,"select","action-select");for(const a of available)addOpt(actionSel,a,actionLabel(a));selectedAction=actionSel.value;
  if(item.successor){const successor=n("div",null,area,"card");n("h3",L.supersede,successor);listRows(successor,[[L.sku,item.successor.catalogue.sku],[L.manufacturerCode,item.successor.catalogue.code],[L.document,item.successor.evidence.ref],[L.ref,item.successor.identity.supplier_reference],[L.variant,item.successor.identity.variant_label]]);showScope(successor,item.successor.scope);showEvidence(successor,item.successor.evidence,item.successor.catalogue)}
  const warning=n("p",L.danger,area,"danger-note");warning.hidden=!["rejected","revoked","supersede"].includes(selectedAction);
  reason=label(area,L.reason,"textarea","reason");reason.maxLength=500;reason.required=true;
  previewButton=btn(area,L.preview,runPreview);previewButton.id="preview-button";previewButton.disabled=true;
  status=n("p","",area,"status");status.id="review-status";status.setAttribute("role","status");status.hidden=true;
  previewArea=n("section",null,detail,"stage");previewArea.id="operation-preview";
  reason.addEventListener("input",invalidate);actionSel.addEventListener("change",()=>{selectedAction=actionSel.value;warning.hidden=!["rejected","revoked","supersede"].includes(selectedAction);invalidate()});
 }
 function populate(){
  caseSelect.replaceChildren();addOpt(caseSelect,"",L.choose);
  for(const item of adapter.fixtures.filter(v=>v.supplier_id===selectedSupplier.value))addOpt(caseSelect,item.id,L.demoProduct+" "+item.catalogue.sku+" · "+L[item.status]);
  caseSelect.disabled=!selectedSupplier.value;renderCase();
 }
 async function runPreview(){
  if(!current||!selectedAction||!reason.value.trim()||busy||!allowed())return;
  invalidate();const run=epoch,item=current,a=selectedAction,chosenRole=role(),requires=a==="proposed"||a==="supersede",target=a==="supersede"?item.successor:item;
  const command={action:a,binding_id:item.id,expected_revision:item.revision,reason:reason.value.trim(),identity:requires?target.identity:null,scope:requires?target.scope:null,evidence_ref:requires?target.evidence.ref:null,successor_id:a==="supersede"?target.id:null};
  busy=true;previewButton.disabled=true;setStatus(L.loading);
  try{
   const result=await adapter.preview(chosenRole,command);
   if(run!==epoch||!dlg.open||chosenRole!==role())return;
   plan=result;status.hidden=true;
   const area=n("section",null,previewArea,"card summary-card");n("h3",L.plan,area);
   const review=result.plan.operation.proposal??result.plan.operation.review,snapshot=review.snapshot,canonical=JSON.parse(snapshot.canonical_json);
   listRows(area,[[L.action,actionLabel(a)],[L.target,L[review.state==="revoked"||review.state==="rejected"?"closed":review.state]],[L.sku,canonical.catalogue.sku],[L.ref,review.identity.supplier_reference],[L.variant,review.identity.variant_label],[L.rev,review.revision],[L.epoch,canonical.relationship.revision],[L.fingerprintScope,snapshot.scope_sha256,"full"]]);
   showScope(area,JSON.parse(snapshot.scope_json));showEvidence(area,snapshot.evidence,canonical.catalogue);
   n("p",L.prototype,area,"notice");const check=n("label",null,area,"check");const cb=n("input",null,check);cb.type="checkbox";cb.id="explicit-confirm";n("span",L.confirmCheck,check);
   const row=n("div",null,area,"action-row");const confirm=btn(row,L.confirm,()=>finish(run,chosenRole));confirm.id="confirm-demo";confirm.disabled=true;cb.addEventListener("change",()=>confirm.disabled=!cb.checked||busy);
   btn(row,L.cancel,invalidate,"secondary");area.scrollIntoView({block:"nearest"});
  }catch{if(run===epoch&&dlg.open)setStatus(L.invalid,"error")}
  finally{if(run===epoch&&dlg.open){busy=false;previewButton.disabled=!selectedAction||!reason.value.trim()}}
 }
 async function finish(run,chosenRole){
  if(run!==epoch||!plan||busy||!el("explicit-confirm")?.checked||chosenRole!==role())return;
  busy=true;el("confirm-demo").disabled=true;previewButton.disabled=true;setStatus(L.loading);
  try{
   const out=await adapter.confirm(chosenRole,{challenge_id:plan.challenge_id,confirm:true});
   if(run!==epoch||!dlg.open||chosenRole!==role())return;
   if(out.writes_performed!==false||out.eligible!==false)throw Error("UNEXPECTED RESULT");
   invalidate();setStatus(L.success,"ok");status.scrollIntoView({block:"nearest"});
  }catch{if(run===epoch&&dlg.open){invalidate();setStatus(L.changed,"error")}}
 }
 function open(){
  if(!allowed())return;if(dlg.open)dlg.close();closed();updateHome();
  const header=n("header",null,dlg,"dlg-header"),title=n("div",null,header);n("h2",L.title,title).id="review-title";n("p",L.demoBadge,title,"muted");btn(header,L.close,()=>dlg.close(),"secondary");
  body=n("div",null,dlg,"dlg-body");n("p",L.prototype,body,"notice");const step=n("div",null,body,"steps");for(const [i,txt] of [L.stepChoose,L.stepReview,L.stepConfirm].entries())n("span",(i+1)+". "+txt,step);
  controls=n("section",null,body,"card grid");selectedSupplier=label(controls,L.supplier,"select","supplier-select");addOpt(selectedSupplier,"",L.choose);
  for(const id of [...new Set(adapter.fixtures.map(x=>x.supplier_id))])addOpt(selectedSupplier,id,L.demoSupplier+" "+id);
  caseSelect=label(controls,L.product,"select","case-select");addOpt(caseSelect,"",L.choose);caseSelect.disabled=true;detail=n("div",null,body,"stage");
  selectedSupplier.addEventListener("change",populate);caseSelect.addEventListener("change",renderCase);dlg.showModal();
 }
 langSelect.addEventListener("change",()=>{if(dlg.open)dlg.close();closed();updateHome()});roleSelect.addEventListener("change",()=>{if(dlg.open)dlg.close();closed();updateHome()});dlg.addEventListener("close",()=>{if(!dlg.open)closed()});launch.addEventListener("click",open);
 updateHome();
}
