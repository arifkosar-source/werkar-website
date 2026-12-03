function parse(v,max){if(typeof v!=="string"||!new RegExp("^(0|[1-9][0-9]{0,11})(\\.[0-9]{1,"+max+"})?$").test(v))throw Error("Invalid decimal");const [a,b=""]=v.split(".");return [BigInt(a+b),10n**BigInt(b.length)]}
export function convertCost(cost,rate,target){
 if(!/^[A-Z]{3}$/.test(target)||!/^[A-Z]{3}$/.test(cost.currency))throw Error("Invalid currency");
 const [a,d]=parse(cost.amount_decimal,6);
 if(cost.currency===target)return {numerator:a.toString(),denominator:d.toString(),currency:target,rateId:null};
 if(!rate||rate.rate_date!==cost.transaction_date||rate.source_currency!==cost.currency||rate.target_currency!==target)throw Error("Matching historical rate required");
 const [r,s]=parse(rate.rate_decimal,12);if(r<=0n)throw Error("Invalid rate");
 return {numerator:(a*r).toString(),denominator:(d*s).toString(),currency:target,rateId:rate.id};
}
