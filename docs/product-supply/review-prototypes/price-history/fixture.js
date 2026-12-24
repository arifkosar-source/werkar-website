// Synthetic fixture only. No workbook/user files, server data, network, storage or approval writes.
import {PRICE_COLUMNS} from "../../../../worker/supplier-price-list.js";
import {variantScopeDigest} from "../../../../worker/supplier-variant-review-core.js";
import {previewParsedPriceVersions,preparePriceVersionApproval,effectivePriceVersion} from "../../../../worker/supplier-price-version-history.js";
const supplierId="demo-supplier";
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(value)))),b=>b.toString(16).padStart(2,"0")).join("");
async function binding(binding_id,width){
 const identity={supplier_id:supplierId,product_id:"demo-door",supplier_reference:"0007",variant_label:width+"x2100"};
 const scope={schema:"werkar-supplier-variant-v1",kind:"configured",category:"door",width_mm:width,height_mm:"2100",opening:"O1",finish:"F1",glazing:"G1",hardware:"H1"};
 const context={link:{supplier_id:supplierId,product_id:"demo-door",available:true,revision:1,lifecycle_count:0,reference:"DEMO-MODEL",supplier_status:"approved"},catalogue:{product_id:"demo-door",sku:"WK-DEMO-001",brand:"DEMO",code:"DEMO-MODEL",series:"DEMO-SERIES",category:"door",revision:1,source_sha256:"c".repeat(64)}};
 const d=await variantScopeDigest(identity,scope,context), evidence={ref:"DEMO-EVIDENCE",revision:1,sha256:"e".repeat(64)},snapshot={...d,evidence};
 return {binding_id,supplier_id:supplierId,product_id:identity.product_id,catalogue_sku:context.catalogue.sku,supplier_reference:identity.supplier_reference,variant_label:identity.variant_label,revision:1,relationship_epoch:1,scope_sha256:d.scope_sha256,evidence_sha256:evidence.sha256,snapshot_sha256:await hash(snapshot),snapshot,state:"verified",current:true};
}
const row={...Object.fromEntries(PRICE_COLUMNS.map(k=>[k,""])),werkar_sku:"WK-DEMO-001",manufacturer:"DEMO",manufacturer_code:"DEMO-MODEL",series_finish:"DEMO-SERIES",supplier_reference:"0007",unit:"pcs",currency:"CAD",minimum_quantity:"2",lead_time_days:"12",incoterm:"EXW",named_place:"DEMO-PLACE",glass_included:"yes",installation_included:"no",freight_included:"no",tax_included:"no",remarks:"DEMO"};
async function version(b,history,recorded,from,to,price,source,incoterm="EXW"){
 const a={...row,variant_size:b.variant_label,net_unit_price:price,valid_from:from,valid_until:to,price_list_reference:source,incoterm,freight_included:incoterm==="DAP"?"yes":"no"};
 const last=history.at(-1);
 const preview=await previewParsedPriceVersions({supplierId,verifiedBindings:[b],heads:last?[last]:[],parsed:{schema:"werkar-price-workbook-v1",sha256:await hash(a),rows:[{sheet_row:8,data:a,issues:[]}]},asOf:recorded});
 if(preview.rows[0].status!=="candidate")throw Error("Unexpected synthetic fixture hold");
 const plan=await preparePriceVersionApproval({freshPreview:preview,previousPreviewSha256:preview.preview_sha256,selectedRows:[8],actor:{id:"demo-reviewer",active:true,epoch:1,roles:["administrator"]},confirmed:true,reason:"Synthetic explicit approval plan fixture only"});
 // Only fixture construction marks plans approved; no browser control mutates history.
 return Object.freeze({...plan.versions[0],approved:true});
}
export async function buildFixture(){
 const cases=[];
 for(const [id,width] of [["normal","900"],["expired","1000"],["stale","1100"],["revoked","1200"],["none","1300"]]){
  const original=await binding(id,width),versions=[];
  if(id!=="none"){
   versions.push(await version(original,versions,"2026-12-01","2026-12-01","2027-12-31","111.500001","DEMO-01"));
   versions.push(await version(original,versions,"2026-12-18","2027-01-01",id==="expired"?"2027-01-10":"2027-05-01","127.50","DEMO-02","DAP"));
   if(id==="normal")versions.push(await version(original,versions,"2027-01-02","2027-02-01","2027-06-01","132.75","DEMO-03","DAP"));
  }
  cases.push(Object.freeze({id,binding:Object.freeze(id==="stale"?{...original,revision:2}:original),versions:Object.freeze(versions),revokedSource:id==="revoked"?versions[1].source.sha256:null}));
 }
 return Object.freeze(cases);
}
export async function lookup(item,asOf){
 const result=await effectivePriceVersion({supplierId,binding:item.binding,versions:item.versions,asOf});
 // P3B source-revocation guard represented by a fixed synthetic metadata flag.
 // No source metadata is loaded by this prototype; real adapter must enforce it.
 if(result.status==="effective"&&result.version.source.sha256===item.revokedSource)return {status:"revoked",version:null,blocked_version_id:result.version.version_id};
 return result;
}
