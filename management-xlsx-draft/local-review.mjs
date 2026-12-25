import {previewParsedPriceWorkbook} from './supplier-price-list.js';
const norm=s=>s.normalize('NFKC').trim().toUpperCase();
export function localReview(parsed,catalogue,asOf){
 const result=previewParsedPriceWorkbook({supplierId:'device-unverified',catalogue,authorizedLinks:[],parsed,asOf});
 const counts=new Map();for(const r of parsed.rows){for(const key of ['werkar_sku','supplier_reference']){const s=norm(r.data[key]);if(s){const k=key+':'+s;counts.set(k,(counts.get(k)||0)+1)}}}
 return {schema:'werkar-device-unverified-price-draft-v1',sha256:parsed.sha256,rows:parsed.rows.map((r,i)=>{
 const p=catalogue.filter(x=>x.sku===r.data.werkar_sku&&x.brand===r.data.manufacturer&&x.code===r.data.manufacturer_code&&x.series===r.data.series_finish);
 const duplicate=['werkar_sku','supplier_reference'].some(k=>(counts.get(k+':'+norm(r.data[k]))||0)>1);
 const ambiguous=p.length===1&&catalogue.filter(x=>norm(x.brand)===norm(p[0].brand)&&norm(x.code)===norm(p[0].code)).length>1;
 const reasons=result.rows[i].reasons.filter(x=>!['UNLINKED_SUPPLIER_PRODUCT','SUPPLIER_REFERENCE_UNCONFIRMED','VARIANT_SCOPE_UNCONFIRMED'].includes(x));
 if(!r.data.supplier_reference.trim())reasons.push('MISSING_SUPPLIER_REFERENCE');if(!r.data.variant_size.trim())reasons.push('MISSING_VARIANT_SIZE');
 if(p.length!==1)reasons.push('CATALOGUE_IDENTITY_MISMATCH');if(duplicate||ambiguous)reasons.push('DUPLICATE_PRICE_ROW');
 const status=r.data.net_unit_price.trim()===''&&!r.issues.length?'blank':reasons.length?'held':'candidate';
 return {...r,status,exact:p.length===1&&!ambiguous,duplicate,ambiguous,reasons:[...new Set(reasons)]};
 })};
}
