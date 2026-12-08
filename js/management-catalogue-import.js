export const productFields = {
  sku:"Ürün Kodu", name:"Ürün Adı", category:"Ürün Grubu", origin_country:"Menşei Ülke",
  unit_price:"Birim Fiyat", currency:"Para Birimi", unit:"Birim", catalogue_url:"Katalog Linki",
  image_url:"Görsel Linki", model:"Model", technical_specs:"Teknik Özellikler"
};
export const expenseFields = {kind:"Gider Türü",mode:"Sabit veya Yüzde",amount:"Tutar"};
const normalize = value => String(value??"").normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().replaceAll("ı","i").replace(/[^a-z0-9]/g,"");
const aliases = {
  sku:["code","productcode"],name:["productname","description"],category:["productgroup"],
  origin_country:["origin","country","countryoforigin"],unit_price:["price","unitprice"],currency:["currencycode"],
  catalogue_url:["catalogue","catalogurl"],kind:["type","expensetype"],mode:["method"],amount:["value"]
};
export function column(headers,key,label) {
  const names=[key,label,...(aliases[key]||[])].map(normalize);
  return headers.findIndex(header=>names.includes(normalize(header)));
}
export function importDecimal(value) {
  const compact=value.replace(/[\s\u00a0]/g,"");
  if (/^\d{1,3}(?:\.\d{3})+,\d+$/.test(compact)) return compact.replaceAll(".","").replace(",",".");
  if (/^\d{1,3}(?:,\d{3})+\.\d+$/.test(compact)) return compact.replaceAll(",","");
  return compact.replace(",",".");
}
export function csv(text) {
  text=text.replace(/^\uFEFF/,"");
  const head=text.match(/^(?:"(?:[^"]|"")*"|[^\r\n])*/)?.[0]||"";
  const counts=Object.fromEntries([",",";","\t"].map(mark=>[mark,0]));
  let quoted=false;
  for(const character of head){if(character==='"')quoted=!quoted;else if(!quoted&&Object.hasOwn(counts,character))counts[character]++;}
  const delimiter=Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0], rows=[];
  let row=[],value="",closed=false;
  quoted=false;
  for(let i=0;i<=text.length;i++){
    const ch=text[i];
    if(quoted){
      if(ch===undefined)throw new Error("Unclosed CSV quote");
      if(ch==='"'&&text[i+1]==='"'){value+='"';i++;}
      else if(ch==='"'){quoted=false;closed=true;}
      else value+=ch;
      continue;
    }
    if(ch===undefined||ch===delimiter||ch==="\n"||ch==="\r"){
      row.push(value);value="";closed=false;
      if(ch===delimiter)continue;
      if(row.some(Boolean))rows.push(row);
      row=[];
      if(ch==="\r"&&text[i+1]==="\n")i++;
    }else if(ch==='"'&&!value&&!closed)quoted=true;
    else if(closed||ch==='"')throw new Error("Invalid CSV quote");
    else value+=ch;
  }
  return rows;
}
function objects(rows) {
  if(!Array.isArray(rows)||rows.some(row=>!row||Array.isArray(row)||typeof row!=="object"))throw new Error("Expected a list of records");
  const keys=[...new Set(rows.flatMap(row=>Object.keys(row)))];
  return [keys,...rows.map(row=>keys.map(key=>Object.hasOwn(row,key)?row[key]:""))];
}
export async function excel(data) {
  const worker=new Worker("/js/management-excel-worker.js");
  try{
    return await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(new Error("Excel parsing timed out")),8000);
      worker.onmessage=({data})=>{clearTimeout(timeout);data.error?reject(new Error(data.error)):resolve(data);};
      worker.onerror=()=>{clearTimeout(timeout);reject(new Error("Excel parser unavailable"));};
      worker.postMessage(data,data.buffer?[data.buffer]:[]);
    });
  }finally{worker.terminate();}
}
export async function parseImport(file) {
  if(file.size>2_000_000)throw new Error("File exceeds 2 MB");
  const extension=file.name.split(".").pop().toLowerCase();
  let rows;
  if(["xls","xlsx"].includes(extension))rows=(await excel({buffer:await file.arrayBuffer()})).rows;
  else {
    const text=await file.text();
    if(extension==="csv")rows=csv(text);
    else if(extension==="json"){
      const value=JSON.parse(text);
      rows=objects(Array.isArray(value)?value:value?.rows);
    }else if(extension==="xml"){
      if(/<!DOCTYPE|<!ENTITY/i.test(text))throw new Error("XML declarations for entities are unsupported");
      const document=new DOMParser().parseFromString(text,"application/xml");
      if(document.querySelector("parsererror"))throw new Error("Invalid XML");
      const entries=[...document.documentElement.children].map(row=>Object.fromEntries([...row.children].map(field=>[field.localName,field.textContent])));
      rows=objects(entries);
    }else throw new Error("Unsupported file");
  }
  if(rows.length<2||rows.length>101||rows.some(row=>row.length>64))throw new Error("Use 1–100 data rows and at most 64 columns");
  return rows.map(row=>row.map(value=>typeof value==="object"?"":String(value??"").trim()));
}
