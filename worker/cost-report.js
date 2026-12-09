import {convertCost} from "./fx-calculator.js";
export function costReport(entries,rates,target){
 if(!/^[A-Z]{3}$/.test(target))throw Error("Invalid currency");
 const scale=10n**18n, groups=new Map(),missing=[];
 const fmt=n=>{const sign=n<0n?"-":"";if(n<0n)n=-n;return sign+(n/scale)+"."+(n%scale).toString().padStart(18,"0").replace(/0+$/,"").padEnd(2,"0")};
 for(const e of entries){
 if(!["estimated","actual"].includes(e.cost_basis))throw Error("Invalid basis");
 if(!groups.has(e.cost_type))groups.set(e.cost_type,{estimated:0n,actual:0n,estimatedCount:0,actualCount:0,missing:0});
 const g=groups.get(e.cost_type);
 try{const v=convertCost(e,rates.get(e.id),target);g[e.cost_basis]+=BigInt(v.numerator)*scale/BigInt(v.denominator);g[e.cost_basis+"Count"]++}catch{missing.push(e.id);g.missing++}
 }
 return {currency:target,missing,rows:[...groups].map(([type,g])=>({type,estimated:fmt(g.estimated),actual:fmt(g.actual),estimatedCount:g.estimatedCount,actualCount:g.actualCount,variance:g.missing||!g.estimatedCount||!g.actualCount?null:fmt(g.actual-g.estimated),missing:g.missing})),complete:false};
}
