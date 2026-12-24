// Review-only endpoint: authorized, same-origin, raw workbook bytes -> read-only preview.
// The server, never the client or workbook, provides the catalogue and supplier-product links.
import "../js/project-catalog-data.js";
import {permits} from "./access-policy.js";
import {readPriceXlsx,MAX_XLSX_BYTES,WorkbookRejected} from "./supplier-price-xlsx.js";
import {previewParsedPriceWorkbook} from "./supplier-price-list.js";
import {buildNativePriceTemplate,priceTemplateFilename,XLSX_MIME} from "./supplier-price-template-xlsx.js";
const catalogue=Object.freeze(globalThis.werkarCatalog.map(({sku,brand,code,series,source})=>Object.freeze({sku,brand,code,series,source})));
const MIME=XLSX_MIME;
const brandCounts=Object.freeze(Object.fromEntries([...new Set(catalogue.map(p=>p.brand))].map(brand=>[brand,catalogue.filter(p=>p.brand===brand).length])));
const reply=(payload,status=200)=>new Response(JSON.stringify(payload),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"private, no-store","x-content-type-options":"nosniff"}});
const err=(code,status)=>reply({error:code},status);
const validId=s=>typeof s==="string"&&s.length>0&&s.length<=80&&s.trim()===s&&!/[\u0000-\u001f\u007f]/.test(s);
const supplierSql="SELECT s.id,s.name,s.status FROM suppliers s LEFT JOIN supplier_archives a ON a.supplier_id=s.id WHERE a.supplier_id IS NULL AND s.status IN ('approved','pending')";
async function readBounded(request){
 const len=request.headers.get("content-length");
 if(len!==null&&(!/^\d+$/.test(len)||Number(len)>MAX_XLSX_BYTES))throw new WorkbookRejected("INVALID_FILE_OR_SIZE");
 if(!request.body)throw new WorkbookRejected("INVALID_FILE_OR_SIZE");
 const reader=request.body.getReader(),chunks=[];let total=0;
 try{
  while(true){const {done,value}=await reader.read();if(done)break;
   total+=value.byteLength;
   if(total>MAX_XLSX_BYTES){await reader.cancel();throw new WorkbookRejected("INVALID_FILE_OR_SIZE")}
   chunks.push(value);
  }
  if(total===0)throw new WorkbookRejected("INVALID_FILE_OR_SIZE");
  const bytes=new Uint8Array(total);let i=0;for(const c of chunks){bytes.set(c,i);i+=c.byteLength}return bytes;
 }finally{reader.releaseLock()}
}
export async function supplierPricePreviewApi(request,env,user){
 if(!user)return err("UNAUTHORIZED",401);
 const url=new URL(request.url);
 if(url.pathname!=="/api/admin/supplier_price_preview")return err("NOT_FOUND",404);
 if(request.method!=="GET"&&request.method!=="POST")return err("METHOD_NOT_ALLOWED",405);
 if(!permits(user,"supplier_price_preview",request.method))return err("FORBIDDEN",403);
 if(!env.DB)return err("DATABASE_UNAVAILABLE",503);
 if(request.method==="GET"){
  // Download the blank manufacturer catalogue template only. A brand is not a supplier ID.
  if(url.search){
   if(Array.from(url.searchParams.keys()).join(",")!=="brand")return err("INVALID_QUERY",400);
   const brand=url.searchParams.get("brand");
   if(!Object.hasOwn(brandCounts,brand))return err("UNKNOWN_MANUFACTURER",404);
   try{
    const file=buildNativePriceTemplate(catalogue,brand);
    return new Response(file,{headers:{"content-type":MIME,"content-disposition":'attachment; filename="'+priceTemplateFilename(brand)+'"',"cache-control":"private, no-store","x-content-type-options":"nosniff"}});
   }catch{return err("TEMPLATE_UNAVAILABLE",503)}
  }
  const results=(await env.DB.prepare(supplierSql+" ORDER BY s.name COLLATE NOCASE,s.id LIMIT 501").all()).results||[];
  if(results.length>500)return err("SUPPLIER_LIST_LIMIT",409);
  return reply({suppliers:results.map(({id,name,status})=>({id,name,status})),brands:Object.keys(brandCounts),brand_counts:brandCounts});
 }
 if(request.headers.get("origin")!==url.origin)return err("INVALID_ORIGIN",403);
 if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!==MIME)return err("XLSX_REQUIRED",415);
 if(Array.from(url.searchParams.keys()).join(",")!=="supplier_id")return err("INVALID_QUERY",400);
 const supplierId=url.searchParams.get("supplier_id");if(!validId(supplierId))return err("INVALID_SUPPLIER",400);
 const supplier=await env.DB.prepare(supplierSql+" AND s.id=?").bind(supplierId).first();
 if(!supplier)return err("SUPPLIER_UNAVAILABLE",404);
 // The current DB has no independently reviewed variant binding. Leave it empty;
 // all priced rows requiring variant scope must be reviewed, even if code/link match.
 const links=(await env.DB.prepare("SELECT sp.supplier_id,sp.product_id,sp.supplier_reference,p.sku FROM supplier_products sp JOIN products p ON p.id=sp.product_id WHERE sp.supplier_id=? ORDER BY p.sku LIMIT 2001").bind(supplierId).all()).results||[];
 if(links.length>2000)return err("SUPPLIER_LINK_LIMIT",409);
 let parsed;
 try{parsed=await readPriceXlsx(await readBounded(request))}
 catch(e){return err(e instanceof WorkbookRejected?e.code:"INVALID_WORKBOOK",422)}
 // Date is the current UTC calendar date, not a client-supplied override.
 const asOf=new Date().toISOString().slice(0,10);
 const result=previewParsedPriceWorkbook({supplierId,catalogue,authorizedLinks:links.map(l=>({supplier_id:l.supplier_id,product_id:l.product_id,supplier_reference:l.supplier_reference,sku:l.sku,confirmed_variant_size:null})),parsed,asOf});
 const rows=result.rows.map((row,i)=>({...row,submitted:parsed.rows[i].data}));
 const summary={total:rows.length,review:rows.filter(r=>r.status==="review").length,no_price:rows.filter(r=>r.status==="no_price").length,matched_preview:rows.filter(r=>r.status==="matched_preview").length};
 return reply({source_sha256:result.source_sha256,supplier_id:supplierId,as_of:asOf,time_zone:"UTC",persisted:false,summary,rows});
}
