import {buildFixture,lookup} from "./fixture.js";
import {copy} from "./copy.js";
const $=id=>document.getElementById(id);
const languages=["tr","en","de","fr"],langParam=new URLSearchParams(location.search).get("lang");
let lang=languages.includes(langParam)?langParam:"tr";
const t=k=>copy[k]?.[languages.indexOf(lang)]??k;
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const pill=status=>el("span",t(status),"pill "+status);
let items=[],selected="normal",selectedVersion=null,generation=0;
const groupOpen={identity:false,scope:matchMedia("(min-width:701px)").matches,source:false};
const labels={normal:"normal",expired:"expired",stale:"stale",revoked:"revoked",none:"none"};
const text=(id,key)=>{$(id).textContent=t(key)};
const price=v=>v.commercial.net_unit_price+" "+v.commercial.currency+" / "+t(v.source.original.unit);
function updateCopy(){
 document.documentElement.lang=lang;document.title="WERKAR | "+t("title");
 for(const k of ["language","variant","date"])text(k+"-label",k);
 for(const k of ["kicker","title","intro","notice","reset","foot"])text(k,k);
 for(const k of ["current","history","detail"])text(k+"-title",k);
 $("language").value=lang;
 const options=items.map(item=>{const opt=el("option",item.binding.catalogue_sku+" · "+item.binding.variant_label+" · "+t(labels[item.id]));opt.value=item.id;return opt});
 $("variant").replaceChildren(...options);$("variant").value=selected;
}
function fields(parent,entries){
 const d=el("dl");for(const [key,value] of entries){d.append(el("dt",t(key)),el("dd",value,key==="sha"?"hash":undefined))}parent.append(d);
}
// Native disclosure controls are keyboard/touch accessible and retain their
// in-memory state across language, date and version changes.
function group(parent,key,overview){
 const d=el("details",undefined,"detail-group");d.dataset.group=key;d.open=groupOpen[key];
 const summary=el("summary");summary.append(el("strong",t(key)),el("span",overview,"group-overview"));
 d.append(summary);parent.append(d);
 d.addEventListener("toggle",()=>{if(d.isConnected)groupOpen[key]=d.open});
 return d;
}
function rememberGroups(){for(const d of $("detail").querySelectorAll("details[data-group]"))groupOpen[d.dataset.group]=d.open}
function statusFor(v,item,result,asOf){
 if(v.recorded_as_of>asOf)return "not_recorded";
 if(v.effective_from>asOf)return "future";
 if(result.version?.version_id===v.version_id)return "effective";
 const latest=item.versions.filter(x=>x.recorded_as_of<=asOf&&x.effective_from<=asOf).at(-1);
 if(latest?.version_id===v.version_id&&result.status!=="effective")return result.status==="no_effective_price"?"previous":result.status;
 return "previous";
}
function showDetail(item,result,asOf){
 rememberGroups();const d=$("detail");d.replaceChildren();
 const v=item.versions.find(x=>x.version_id===selectedVersion);
 if(!v){d.append(el("p",t("choose"),"hint"));return}
 const status=statusFor(v,item,result,asOf);
 d.append(pill(status),el("p",t("approval"),"hint"),el("p",price(v),"big"));
 if(status!=="effective")d.append(el("p",t("historical"),"notice"));
 const original=v.source.original,c=v.commercial;
 const identity=group(d,"identity",original.werkar_sku+" · "+original.variant_size+" mm");
 fields(identity,[["supplier","DEMO SUPPLIER"],["sku",original.werkar_sku],...["manufacturer","manufacturer_code","series_finish","supplier_reference","variant_size"].map(k=>[k,original[k]]),["unit",t(original.unit)],["version",String(v.revision)]]);
 const scope=group(d,"scope",c.incoterm+" · "+t("minimum_quantity")+": "+c.minimum_quantity+" · "+t("lead_time_days")+": "+c.lead_time_days);
 fields(scope,[["recorded_as_of",v.recorded_as_of],["effective_from",v.effective_from],...["currency","net_unit_price","minimum_quantity","lead_time_days","valid_from","valid_until","incoterm","named_place","glass_included","installation_included","freight_included","tax_included","remarks"].map(k=>[k,["yes","no","not_applicable"].includes(c[k])?t(c[k]):c[k]])]);
 const source=group(d,"source",original.price_list_reference+" · "+v.source.sheet+" / "+v.source.row);
 fields(source,[["price_list_reference",original.price_list_reference],["row",v.source.sheet+" / "+v.source.row],["sha",v.source.sha256]]);
}
async function render(){
 const token=++generation;
 updateCopy();
 const current=$("current"),versions=$("versions");current.replaceChildren();delete current.dataset.status;versions.replaceChildren();rememberGroups();$("detail").replaceChildren();
 const item=items.find(x=>x.id===selected),asOf=$("as-of").value;
 if(!item||!asOf){current.append(el("p",t("error"),"no-price"));return}
 let result;try{result=await lookup(item,asOf)}catch{if(token===generation)current.append(el("p",t("error"),"no-price"));return}
 if(token!==generation)return;
 current.dataset.status=result.status;
 current.append(pill(result.status),el("p","DEMO SUPPLIER · "+item.binding.catalogue_sku+" · "+item.binding.variant_label+" mm · "+asOf,"hint"));
 if(result.version){current.append(el("p",price(result.version),"big"),el("p",t("version")+" "+result.version.revision+" · "+t("valid_until")+": "+result.version.commercial.valid_until,"hint"))}
 else current.append(el("p",t("no_effective_price"),"no-price"),el("p",t("noFallback"),"hint"));
 if(!item.versions.length){versions.append(el("p",t("noHistory"),"hint"));selectedVersion=null}
 else{
  if(!item.versions.some(v=>v.version_id===selectedVersion))selectedVersion=result.version?.version_id??item.versions.at(-1).version_id;
  for(const v of [...item.versions].reverse()){
   const status=statusFor(v,item,result,asOf),b=el("button",undefined,"version");
   b.type="button";b.dataset.revision=v.revision;b.dataset.status=status;b.setAttribute("aria-pressed",String(v.version_id===selectedVersion));
   b.append(el("strong",t("version")+" "+v.revision+" · "+price(v)),pill(status),el("span",t("effective_from")+": "+v.effective_from,"hint"));
   b.onclick=()=>{selectedVersion=v.version_id;for(const other of versions.querySelectorAll("button"))other.setAttribute("aria-pressed",String(other===b));showDetail(item,result,asOf)};
   versions.append(b);
  }
 }
 showDetail(item,result,asOf);
}
$("language").onchange=()=>{lang=$("language").value;render()};
$("variant").onchange=()=>{selected=$("variant").value;selectedVersion=null;render()};
$("as-of").onchange=()=>render();
$("reset").onclick=()=>{selected="normal";selectedVersion=null;for(const d of $("detail").querySelectorAll("details[data-group]"))d.open=d.dataset.group==="scope"&&matchMedia("(min-width:701px)").matches;groupOpen.identity=false;groupOpen.source=false;groupOpen.scope=matchMedia("(min-width:701px)").matches;$("as-of").value="2027-01-15";render()};
try{items=await buildFixture();await render()}catch{updateCopy();$("current").append(el("p",t("error"),"no-price"))}
