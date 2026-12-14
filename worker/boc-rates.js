// Read-only reference rate lookup; never silently substitute a different date.
export async function lookupCadRate(currency,date,fetcher=fetch){
 if(typeof currency!=="string"||!/^[A-Z]{3}$/.test(currency)||currency==="CAD")throw Error("Invalid source currency");
 if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error("Invalid date");
 const series="FX"+currency+"CAD";
 const url="https://www.bankofcanada.ca/valet/observations/"+series+"/json?start_date="+date+"&end_date="+date;
 const response=await fetcher(url,{headers:{accept:"application/json"},redirect:"error",signal:AbortSignal.timeout(5000)});
 if(!response.ok)throw Error("Reference rate unavailable");
 const data=await response.json();
 const row=data.observations?.find(o=>o.d===date),rate=row?.[series]?.v;
 if(typeof rate!=="string"||!/^(0|[1-9]\d*)(\.\d{1,12})?$/.test(rate)||Number(rate)<=0)return null;
 return {rate_date:date,source_currency:currency,target_currency:"CAD",rate_decimal:rate,source_name:"Bank of Canada",source_reference:url};
}
