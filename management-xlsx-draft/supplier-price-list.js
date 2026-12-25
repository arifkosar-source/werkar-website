// Review-only foundation: no database writes, order creation, or external communication.
// Stable English machine column keys; translated descriptions can be provided separately.
export const PRICE_COLUMNS=Object.freeze([
 "werkar_sku","manufacturer","manufacturer_code","series_finish","supplier_reference","variant_size","unit",
 "currency","net_unit_price","minimum_quantity","lead_time_days","valid_from","valid_until",
 "incoterm","named_place","glass_included","installation_included","freight_included","tax_included","price_list_reference","remarks"
]);
const text=v=>typeof v==="string"?v.trim():"";
const key=v=>text(v).toUpperCase();
const positiveDecimal=v=>/^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/.test(v)&&/[1-9]/.test(v);
const nonnegativeInt=v=>/^(?:0|[1-9]\d{0,5})$/.test(v);
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const currencies=new Set(Intl.supportedValuesOf("currency"));
const terms=new Set(["EXW","FCA","FAS","FOB","CFR","CIF","CPT","CIP","DAP","DPU","DDP"]);
const units=new Set(["pcs","m","m2","kg","set"]);
const inclusion=new Set(["yes","no","not_applicable"]);
const emptyPrice=row=>row.net_unit_price==null||(typeof row.net_unit_price==="string"&&!text(row.net_unit_price));
// Template is only a request for prices, not an assertion that the manufacturer supplies each configuration.
export function templateRows(catalogue,brand){
 const products=catalogue.filter(p=>p.brand===brand),codes=new Map();
 for(const p of products){const id=key(p.code);if(id)codes.set(id,(codes.get(id)||0)+1)}
 return products.map(p=>Object.fromEntries(PRICE_COLUMNS.map(k=>[k,({
  werkar_sku:p.sku,manufacturer:p.brand,manufacturer_code:p.code,series_finish:p.series,
  remarks:codes.get(key(p.code))>1?"Duplicate manufacturer code — confirm series and unique supplier reference before pricing.":""
 })[k]||""])));
}
// CSV opened by Excel; suppress formula interpretation for any spreadsheet-controlled text.
export function templateCsv(rows){
 const escape=value=>{let v=String(value??"");if(/^[\s]*[=+\-@]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'};
 return "\uFEFF"+[PRICE_COLUMNS.join(","),...rows.map(r=>PRICE_COLUMNS.map(k=>escape(r[k])).join(","))].join("\r\n")+"\r\n";
}
// authorizedLinks is server-derived only, joined for a single selected supplier, not accepted from a workbook.
// catalogue is the trusted catalogue snapshot. The preview is intentionally non-persistent.
export function previewSupplierPrices({supplierId,catalogue,authorizedLinks,rows,asOf}){
 if(!text(supplierId)||!date(asOf)||!Array.isArray(catalogue)||!Array.isArray(authorizedLinks)||!Array.isArray(rows)||rows.length>2000)throw Error("Invalid preview input");
 const catalogBySku=new Map(catalogue.map(p=>[key(p.sku),p]));
 const permitted=authorizedLinks.filter(l=>l.supplier_id===supplierId);
 const skuCounts=new Map(),refCounts=new Map();
 for(const r of rows){if(!r||typeof r!=="object"||emptyPrice(r))continue;const sku=key(r.werkar_sku),ref=key(r.supplier_reference);if(sku)skuCounts.set(sku,(skuCounts.get(sku)||0)+1);if(ref)refCounts.set(ref,(refCounts.get(ref)||0)+1)}
 return rows.map((row,index)=>{
  if(!row||typeof row!=="object"||Array.isArray(row))return {index,status:"review",reasons:["INVALID_ROW"]};
  const reasons=[],s=key(row.werkar_sku),ref=key(row.supplier_reference),p=catalogBySku.get(s);
  const r=Object.fromEntries(PRICE_COLUMNS.map(k=>[k,text(row[k])]));
  if(emptyPrice(row))return {index,sku:s,status:"no_price",reasons:["PRICE_NOT_PROVIDED"]};
  if(PRICE_COLUMNS.some(k=>row[k]!=null&&typeof row[k]!=="string"))reasons.push("TEXT_CELL_FORMAT_REQUIRED");
  if(!p)reasons.push("UNKNOWN_SKU");
  if(p&&(r.manufacturer!==p.brand||r.manufacturer_code!==p.code||r.series_finish!==p.series))reasons.push("CATALOGUE_IDENTITY_MISMATCH");
  const links=permitted.filter(l=>key(l.sku)===s);
  const link=links.length===1?links[0]:null;
  if(!link)reasons.push(links.length?"AMBIGUOUS_SUPPLIER_LINK":"UNLINKED_SUPPLIER_PRODUCT");
  if(!ref||!link||!text(link.supplier_reference)||text(link.supplier_reference)!==r.supplier_reference)reasons.push("SUPPLIER_REFERENCE_UNCONFIRMED");
  if(skuCounts.get(s)>1||refCounts.get(ref)>1)reasons.push("DUPLICATE_PRICE_ROW");
  if(ref&&permitted.filter(l=>key(l.supplier_reference)===ref).length>1)reasons.push("AMBIGUOUS_SUPPLIER_REFERENCE");
  // Do not declare an option or size equivalent from a catalogue model alone.
  if(!r.variant_size||!link||!text(link.confirmed_variant_size)||r.variant_size!==text(link.confirmed_variant_size))reasons.push("VARIANT_SCOPE_UNCONFIRMED");
  if(!units.has(r.unit))reasons.push("INVALID_UNIT");
  if(!currencies.has(r.currency))reasons.push("INVALID_CURRENCY");
  if(!positiveDecimal(r.net_unit_price))reasons.push("INVALID_PRICE");
  if(!positiveDecimal(r.minimum_quantity)||!nonnegativeInt(r.lead_time_days))reasons.push("INVALID_MINIMUM_OR_LEAD_TIME");
  if(!date(r.valid_from)||!date(r.valid_until)||r.valid_from>r.valid_until||asOf<r.valid_from||asOf>r.valid_until)reasons.push("INVALID_OR_INACTIVE_VALIDITY");
  if(!terms.has(r.incoterm)||!r.named_place)reasons.push("DELIVERY_BASIS_REQUIRED");
  if(["glass_included","installation_included","freight_included","tax_included"].some(k=>!inclusion.has(r[k])))reasons.push("INCLUSION_SCOPE_REQUIRED");
  if(!r.price_list_reference)reasons.push("SOURCE_REFERENCE_REQUIRED");
  if(Object.values(r).some(v=>v.length>1000))reasons.push("CELL_TOO_LONG");
  return {index,sku:s,status:reasons.length?"review":"matched_preview",reasons,productId:!reasons.length?link.product_id:null,price:!reasons.length?r.net_unit_price:null,currency:!reasons.length?r.currency:null};
 });
}

// The parsed envelope must come from a trusted, value-only XLSX parser, never
// from the browser or the uploaded workbook's own metadata. No database writes.
export function previewParsedPriceWorkbook({supplierId,catalogue,authorizedLinks,parsed,asOf}){
 if(!parsed||parsed.schema!=="werkar-price-workbook-v1"||typeof parsed.sha256!=="string"||!(/^[a-f0-9]{64}$/).test(parsed.sha256)||!Array.isArray(parsed.rows)||parsed.rows.length>2000)throw Error("Invalid workbook envelope");
 let previous=7;
 for(const row of parsed.rows){
  if(!row||!Number.isSafeInteger(row.sheet_row)||row.sheet_row<=previous||row.sheet_row>2007||!row.data||Object.keys(row.data).length!==PRICE_COLUMNS.length||!PRICE_COLUMNS.every(k=>typeof row.data[k]==="string")||!Array.isArray(row.issues)||row.issues.some(i=>!i||!PRICE_COLUMNS.includes(i.field)||typeof i.reason!=="string"||i.reason.length>80))throw Error("Invalid workbook row");
  previous=row.sheet_row;
 }
 const results=previewSupplierPrices({supplierId,catalogue,authorizedLinks,asOf,rows:parsed.rows.map(r=>r.data)});
 return {source_sha256:parsed.sha256,supplier_id:supplierId,as_of:asOf,rows:results.map((r,i)=>{
  const parsedRow=parsed.rows[i],typed=parsedRow.issues.map(x=>({field:x.field,reason:x.reason}));
  return {...r,sheet_row:parsedRow.sheet_row,cell_issues:typed,...(typed.length?{status:"review",reasons:[...r.reasons,"WORKBOOK_CELL_REVIEW"],price:null,currency:null,productId:null}:{})};
 })};
}
