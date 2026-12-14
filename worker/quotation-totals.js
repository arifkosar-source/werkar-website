// Exact fixed-point arithmetic. No implicit exchange rates or missing-cost assumptions.
const scale=1000000n;
function parse(s){if(typeof s!=="string"||!/^(0|[1-9]\d{0,11})(\.\d{1,6})?$/.test(s))throw Error("Invalid decimal");const [a,b=""]=s.split(".");return BigInt(a)*scale+BigInt(b.padEnd(6,"0"))}
function format(n){const base=scale*scale;return (n/base).toString()+"."+(n%base).toString().padStart(12,"0").replace(/0+$/,"").padEnd(2,"0")}
export function quotationTotals(quote,lines,costs){
 const totals=new Map(),included=new Map();
 const add=(map,c,n)=>{if(typeof c!=="string"||!/^[A-Z]{3}$/.test(c))throw Error("Invalid currency");map.set(c,(map.get(c)||0n)+n)};
 for(const l of lines){const q=parse(l.quantity_decimal);if(q<=0n)throw Error("Invalid quantity");add(totals,quote.currency,q*parse(l.unit_price_decimal))}
 for(const c of costs){if(![0,1].includes(c.included_in_price))throw Error("Invalid inclusion flag");add(c.included_in_price?included:totals,c.currency,parse(c.amount_decimal)*scale)}
 return {amounts:Object.fromEntries([...totals].map(([c,n])=>[c,format(n)])),includedCosts:Object.fromEntries([...included].map(([c,n])=>[c,format(n)])),lineCount:lines.length,costCount:costs.length,complete:false,requiresFx:totals.size>1};
}
