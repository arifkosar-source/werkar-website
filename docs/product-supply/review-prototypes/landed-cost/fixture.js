import {compareLandedCost,landedCategories} from '../../../../worker/field-rfq-landed-cost.js';
const hash='a'.repeat(64),qhash='b'.repeat(64),src='c'.repeat(64),fxsha='d'.repeat(64);
const frozen={sha256:hash,snapshot:{schema:'werkar-rfq-v1',projectId:'DEMO',id:'RFQ',rows:[{pos:'D1',qty:2,scope:'supply',glassSupply:'include',factoryGlazing:'exclude',siteInstallation:'exclude',freight:'exclude'}]}};
const basis=[{pos:'D1',mode:'supply',glassSupply:'include',factoryGlazing:'exclude',siteInstallation:'exclude',freight:'exclude',tax:'exclude'}], day='2027-01-01';
const ev=ref=>({confirmed:true,ref,sha256:src,quoteHash:qhash,snapshotSha256:hash});
const required=Object.fromEntries(landedCategories.map(k=>[k,!['factoryGlazing','siteInstallation','specialEquipment'].includes(k)]));
const insurance={glassBreakageCovered:true,exclusions:'Synthetic identical exclusions',deductible:'10',currency:'CAD'};
const options={basis,baseCurrency:'CAD',comparisonDate:day,target:{namedPlace:'Synthetic destination',leadStart:'deposit',leadEnd:'named-destination-delivery',leadUnit:'calendar-days',required,insurance},rates:[{id:'r1',approved:true,source:'Synthetic approved rate',sourceSha256:fxsha,rate_date:day,source_currency:'USD',target_currency:'CAD',rate_decimal:'1.375'}]};
function quote(){return {quotationId:'q1',supplierId:'s1',projectId:'DEMO',rfqId:'RFQ',snapshotSha256:hash,quoteHash:qhash,currency:'USD',quoteDate:'2026-12-20',validUntil:'2027-01-15',unmappedCount:0,commercialConfirmed:true,commercialEvidence:ev('quote'),originalSubtotal:{amount:'200.246912',currency:'USD',reconciled:true,evidence:ev('subtotal')},incoterm:'EXW',namedPlace:'Synthetic origin',delivery:{from:'Synthetic origin',destination:'Synthetic destination',evidence:ev('route')},lead:{start:'deposit',end:'named-destination-delivery',unit:'calendar-days',min:30,max:40,evidence:ev('lead')},insurance:{...insurance,evidence:ev('policy')},grossShipmentWeight:{kg:'70',evidence:ev('weight')},lines:[{...basis[0],qty:2,unitPrice:'100.123456',technicalMatch:'confirmed-by-supplier',evidence:ev('line-D1')}],categories:landedCategories.map(category=>({category,state:category==='glassSupply'?'included':'excluded',evidence:ev('scope-'+category),...(category!=='glassSupply'&&required[category]?{cost:{id:'cost-'+category,amount:category==='tax'?'10':'1.002345',currency:'CAD',evidence:ev('cost-'+category)}}:{})}))}}
export function review(date){
 const a=quote(),b=quote(),c=quote();
 b.quotationId='q2';b.supplierId='s2';b.incoterm='DAP';b.namedPlace=options.target.namedPlace;b.delivery.from=b.namedPlace;b.lines[0].freight='include';
 for(const k of ['domesticFreight','internationalFreight']){let r=b.categories.find(x=>x.category===k);r.state='included';delete r.cost}
 b.lines[0].unitPrice='110';b.originalSubtotal.amount='220';
 c.quotationId='q3';c.supplierId='s3';c.categories.find(x=>x.category==='packaging').state='unknown';
 const quotes=[a,b,c],opts={...options,comparisonDate:date};
 return {quotes,result:compareLandedCost(frozen,quotes,opts),options:opts};
}
