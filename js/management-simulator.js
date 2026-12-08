export const expenseKinds = {
  packing: "Ambalaj / ISPM-15", origin: "Çıkış taşıması ve elleçleme",
  export_customs: "İhracat gümrüğü", freight: "Ana navlun", insurance: "Sigorta",
  import_customs: "İthalat gümrüğü ve vergiler", destination: "Varış ve iç teslim", certification: "Sertifikasyon"
};
const sellerCosts = {
  EXW: ["packing","certification"],
  FOB: ["packing","certification","origin","export_customs"],
  CIF: ["packing","certification","origin","export_customs","freight","insurance"],
  DDP: Object.keys(expenseKinds)
};
const scale = 1000000000000n;
const cent = scale / 100n;
export function decimal(value, places = 6) {
  if (typeof value !== "string" || !new RegExp(`^(?:0|[1-9]\\d{0,8})(?:\\.\\d{1,${places}})?$`).test(value)) return null;
  const [whole,fraction=""] = value.split(".");
  return BigInt(whole)*scale + BigInt(fraction.padEnd(12,"0"));
}
const round = (numerator,denominator) => (numerator + denominator/2n)/denominator;
const money = cents => (cents/100n)+"."+String(cents%100n).padStart(2,"0");

export function simulate({lines,expenses,term,markup,allocation}) {
  const ratio = decimal(markup);
  if (!Object.hasOwn(sellerCosts,term) || ratio === null || !["value","quantity"].includes(allocation) ||
      !lines.length || (allocation==="quantity" && new Set(lines.map(line=>line.unit)).size>1)) return null;
  const inputs = lines.map(line=>{
    const quantity=decimal(line.quantity), unitPrice=decimal(line.unit_price), rate=decimal(line.rate,12);
    if (!quantity || unitPrice===null || !rate) return null;
    const cents=round(quantity*unitPrice*rate,scale*scale*cent);
    return {quantity,cents};
  });
  if (inputs.some(line=>line===null)) return null;
  const base=inputs.reduce((sum,line)=>sum+line.cents,0n);
  let extras=0n;
  const excluded=[];
  for (const expense of expenses) {
    if (!expense || typeof expense !== "object") return null;
    const amount=decimal(expense.amount);
    if (!Object.hasOwn(expenseKinds,expense.kind) || amount===null || !["fixed","percent"].includes(expense.mode)) return null;
    if (!sellerCosts[term].includes(expense.kind)) {excluded.push(expense.kind);continue;}
    extras+=expense.mode==="fixed"?round(amount,cent):round(base*amount,100n*scale);
  }
  const weights=inputs.map(line=>allocation==="quantity"||base===0n?line.quantity:line.cents);
  const weight=weights.reduce((sum,value)=>sum+value,0n);
  let assigned=0n, cumulative=0n, sales=0n;
  const rows=inputs.map((line,index)=>{
    cumulative+=weights[index];
    const running=round(extras*cumulative,weight);
    const share=running-assigned;
    assigned=running;
    const landed=line.cents+share;
    const sale=round(landed*(100n*scale+ratio),100n*scale);
    sales+=sale;
    return {base:money(line.cents),extra:money(share),landed:money(landed),sale:money(sale),
      unitBase:money(round(line.cents*scale,line.quantity)),unitExtra:money(round(share*scale,line.quantity)),
      unitLanded:money(round(landed*scale,line.quantity))};
  });
  const total=base+extras;
  return {rows,base:money(base),extra:money(extras),landed:money(total),sale:money(sales),
    margin:sales?money(round((sales-total)*10000n,sales)):null,excluded};
}
