// Deliberately narrow OOXML reader for WERKAR PriceList v1 templates.
// Uses only Worker web APIs. No workbook engine, execution, network, file storage, or third-party dependencies.
import {PRICE_COLUMNS} from "./supplier-price-list.js";
const NS="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG="http://schemas.openxmlformats.org/package/2006/relationships";
const CT="http://schemas.openxmlformats.org/package/2006/content-types";
const XML="http://www.w3.org/XML/1998/namespace";
export const MAX_XLSX_BYTES=5*1024*1024;
const MAX_XML=4*1024*1024, MAX_TOTAL=12*1024*1024, MAX_ENTRIES=100, MAX_ROWS=2000;
const NUMERIC=new Set(["net_unit_price","minimum_quantity","lead_time_days"]);
const DATES=new Set(["valid_from","valid_until"]);
const decoder=new TextDecoder("utf-8",{fatal:true});
export class WorkbookRejected extends Error {
 constructor(code){super(code);this.name="WorkbookRejected";this.code=code}
}
const fail=code=>{throw new WorkbookRejected(code)};
function decode(bytes){try{return decoder.decode(bytes)}catch{fail("INVALID_UTF8")}}
const validPart=name=>name.length<=200&&/^[A-Za-z0-9_\[\]./-]+$/.test(name)&&!name.startsWith("/")&&!name.split("/").some(x=>!x||x==="."||x==="..");
const unsafePart=/macro|vba|activex|externalLinks|embeddings|connections|queryTables|customXml|oleObject|calcChain/i;
const crcTable=new Uint32Array(256);
for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=(c&1)?(0xedb88320^(c>>>1)):c>>>1;crcTable[i]=c>>>0}
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function zipDirectory(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength<22||bytes.byteLength>MAX_XLSX_BYTES)fail("INVALID_FILE_OR_SIZE");
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const u16=i=>dv.getUint16(i,true),u32=i=>dv.getUint32(i,true);
 const endStart=bytes.length-22;
 let end=-1;
 for(let i=endStart;i>=Math.max(0,endStart-65535);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===bytes.length){end=i;break}
 if(end<0||u32(0)!==0x04034b50)fail("INVALID_ZIP");
 const count=u16(end+10),cdSize=u32(end+12),cdOffset=u32(end+16);
 if(u16(end+4)||u16(end+6)||count!==u16(end+8)||!count||count>MAX_ENTRIES||cdOffset+cdSize!==end||cdOffset<30)fail("ZIP_LIMIT");
 let cursor=cdOffset,total=0;
 const map=new Map(),spans=[];
 for(let i=0;i<count;i++){
  if(cursor+46>end||u32(cursor)!==0x02014b50)fail("INVALID_ZIP_DIRECTORY");
  const flag=u16(cursor+8),method=u16(cursor+10),crc=u32(cursor+16),compressed=u32(cursor+20),size=u32(cursor+24);
  const n=u16(cursor+28),extra=u16(cursor+30),comment=u16(cursor+32),offset=u32(cursor+42),attrs=u32(cursor+38);
  if(cursor+46+n+extra+comment>end||!n||u16(cursor+34)||flag&~0x080e||(method!==0&&method!==8)||(method===0&&compressed!==size)||size>MAX_XML||(size>1024*1024&&size/Math.max(compressed,1)>200)||(attrs>>>16&0xf000)===0xa000)fail("UNSAFE_ZIP_ENTRY");
  const name=decode(bytes.subarray(cursor+46,cursor+46+n));cursor+=46+n+extra+comment;
  if(!validPart(name)||map.has(name)||unsafePart.test(name)||!(name==="[Content_Types].xml"||name==="_rels/.rels"||name.startsWith("xl/")||name.startsWith("docProps/")))fail("ACTIVE_OR_UNEXPECTED_PART");
  total+=size;if(total>MAX_TOTAL)fail("ZIP_LIMIT");
  if(offset+30>cdOffset||u32(offset)!==0x04034b50||u16(offset+6)!==flag||u16(offset+8)!==method)fail("INVALID_LOCAL_HEADER");
  const ln=u16(offset+26),le=u16(offset+28),start=offset+30+ln+le,stop=start+compressed;
  if(ln!==n||stop>cdOffset||decode(bytes.subarray(offset+30,offset+30+ln))!==name)fail("INVALID_LOCAL_HEADER");
  let terminal=stop;
  if(flag&8){
   if(stop+12>cdOffset)fail("INVALID_DESCRIPTOR");
   const signed=u32(stop)===0x08074b50&&stop+16<=cdOffset&&u32(stop+4)===crc&&u32(stop+8)===compressed&&u32(stop+12)===size;
   let d=stop+(signed?4:0);
   if(u32(d)!==crc||u32(d+4)!==compressed||u32(d+8)!==size)fail("INVALID_DESCRIPTOR");
   terminal=d+12;
   if((u32(offset+14)!==0&&u32(offset+14)!==crc)||(u32(offset+18)!==0&&u32(offset+18)!==compressed)||(u32(offset+22)!==0&&u32(offset+22)!==size))fail("INVALID_LOCAL_HEADER");
  }else if(u32(offset+14)!==crc||u32(offset+18)!==compressed||u32(offset+22)!==size)fail("INVALID_LOCAL_HEADER");
  spans.push([offset,terminal]);map.set(name,{method,crc,size,start,stop});
 }
 if(cursor!==end)fail("INVALID_ZIP_DIRECTORY");
 // Reject overlapping or hidden unaccounted ZIP data.
 spans.sort((a,b)=>a[0]-b[0]);let stop=0;for(const [a,b] of spans){if(a!==stop)fail("ZIP_LAYOUT");stop=b}if(stop!==cdOffset)fail("ZIP_LAYOUT");
 return map;
}
async function unpack(bytes,entry){
 if(!entry)fail("MISSING_XLSX_PART");
 const compressed=bytes.subarray(entry.start,entry.stop);
 let out;
 if(entry.method===0)out=compressed;
 else{
  // Bound decompressed size as chunks arrive; never let ZIP metadata authorize more bytes.
  const target=new Uint8Array(entry.size);let length=0,reader;
  try{
   reader=new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
   while(true){const {done,value}=await reader.read();if(done)break;
    if(length+value.byteLength>target.byteLength){await reader.cancel();fail("DECOMPRESSION_LIMIT")}
    target.set(value,length);length+=value.byteLength;
   }
  }catch(e){if(e instanceof WorkbookRejected)throw e;fail("INVALID_DEFLATE")}finally{reader?.releaseLock()}
  if(length!==entry.size)fail("DECOMPRESSION_SIZE");out=target;
 }
 if(out.byteLength!==entry.size||crc32(out)!==entry.crc)fail("ZIP_CRC");
 return out;
}
const nameAt=/[A-Za-z_][A-Za-z0-9_.-]*(?::[A-Za-z_][A-Za-z0-9_.-]*)?/y;
const isSpace=c=>c===" "||c==="\t"||c==="\r"||c==="\n";
function validCodePoint(n){return n===9||n===10||n===13||(n>=32&&n<=0xd7ff)||(n>=0xe000&&n<=0xfffd)||(n>=0x10000&&n<=0x10ffff)}
function entities(text){
 let out="",i=0;
 while(i<text.length){
  const amp=text.indexOf("&",i);if(amp<0){out+=text.slice(i);break}
  out+=text.slice(i,amp);const end=text.indexOf(";",amp+1);
  if(end<0||end-amp>14)fail("UNSAFE_XML_ENTITY");
  const key=text.slice(amp+1,end);const named={amp:"&",lt:"<",gt:">",quot:'"',apos:"'"};
  if(Object.hasOwn(named,key))out+=named[key];
  else if(/^#x[0-9A-Fa-f]{1,6}$/.test(key)||/^#[0-9]{1,7}$/.test(key)){const n=key.startsWith("#x")?parseInt(key.slice(2),16):parseInt(key.slice(1),10);if(!validCodePoint(n))fail("UNSAFE_XML_ENTITY");out+=String.fromCodePoint(n)}
  else fail("UNSAFE_XML_ENTITY");
  i=end+1;
 }
 return out;
}
function expand(name,bindings,isAttribute=false){
 const at=name.indexOf(":");if(at<0)return [isAttribute?"":bindings[""]||"",name];
 const prefix=name.slice(0,at),uri=bindings[prefix];if(!uri)fail("XML_NAMESPACE");
 return [uri,name.slice(at+1)];
}
const expanded=(ns,name)=>ns+"\u0001"+name;
const attr=(node,name,ns="")=>node?.attrs.get(expanded(ns,name));
const children=(node,name,ns=NS)=>node?.children.filter(x=>x.local===name&&x.ns===ns)||[];
const child=(node,name,ns=NS)=>children(node,name,ns)[0];
function* walk(node){yield node;for(const c of node.children)yield* walk(c)}
// Minimal non-validating XML reader for the small OOXML subset, with strict structure and namespaces.
// Reject DTD/CDATA/custom entities, external resolution, malformed/duplicate attrs, excessive nodes/depth.
function xml(bytes){
 let text=decode(bytes);if(text.charCodeAt(0)===0xfeff)text=text.slice(1);
 if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/.test(text))fail("UNSAFE_XML");
 const stack=[];let root=null,i=0,nodes=0;
 function skip(){while(isSpace(text[i]))i++}
 function name(){nameAt.lastIndex=i;const v=nameAt.exec(text);if(!v)fail("INVALID_XML");i=nameAt.lastIndex;return v[0]}
 function addText(s){if(!s)return;if(s.includes("]]>"))fail("INVALID_XML");if(stack.length)stack.at(-1).text+=entities(s);else if(s.trim())fail("INVALID_XML")}
 while(i<text.length){
  if(text[i]!=="<"){let end=text.indexOf("<",i);if(end<0)end=text.length;addText(text.slice(i,end));i=end;continue}
  if(text.startsWith("<!--",i)){const e=text.indexOf("-->",i+4);if(e<0||text.slice(i+4,e).includes("--"))fail("INVALID_XML");i=e+3;continue}
  if(text.startsWith("<?xml",i)&&i===0&&isSpace(text[i+5])){let e=text.indexOf("?>",i);if(e<0)fail("INVALID_XML");i=e+2;continue}
  if(text.startsWith("<!",i)||text.startsWith("<?",i))fail("UNSAFE_XML");
  if(text.startsWith("</",i)){
   i+=2;const n=name();skip();if(text[i++]!==">"||!stack.length||stack.pop().q!==n)fail("INVALID_XML");continue;
  }
  i++;const n=name(),raw=new Map();
  let self=false,ended=false;
  while(i<text.length){
   let before=i;skip();
   if(text.startsWith("/>",i)){i+=2;self=true;ended=true;break}
   if(text[i]===">"){i++;ended=true;break}
   if(i===before||raw.size>=48)fail("INVALID_XML");
   const a=name();if(raw.has(a))fail("DUPLICATE_XML_ATTRIBUTE");skip();if(text[i++]!=="=")fail("INVALID_XML");skip();
   const quote=text[i++];if(quote!=='"'&&quote!=="'")fail("INVALID_XML");const e=text.indexOf(quote,i);if(e<0||e-i>8192)fail("INVALID_XML");
   const v=text.slice(i,e);if(v.includes("<"))fail("INVALID_XML");i=e+1;raw.set(a,entities(v));
  }
  if(!ended||++nodes>150000||stack.length>48)fail("XML_LIMIT");
  const bindings=Object.create(stack.at(-1)?.bindings||null);if(!stack.length)bindings.xml=XML;
  for(const [a,v] of raw)if(a==="xmlns"||a.startsWith("xmlns:")){
   const prefix=a==="xmlns"?"":a.slice(6);
   if(prefix==="xmlns"||(prefix==="xml"&&v!==XML)||(prefix&& !v)||v==="http://www.w3.org/2000/xmlns/")fail("XML_NAMESPACE");
   bindings[prefix]=v;
  }
  const [ns,local]=expand(n,bindings),attrs=new Map();
  for(const [a,v] of raw){if(a==="xmlns"||a.startsWith("xmlns:"))continue;const [an,al]=expand(a,bindings,true),key=expanded(an,al);if(attrs.has(key))fail("DUPLICATE_XML_ATTRIBUTE");attrs.set(key,v)}
  const node={q:n,ns,local,bindings,attrs,text:"",children:[]};
  if(stack.length)stack.at(-1).children.push(node);else{if(root)fail("INVALID_XML");root=node}
  if(!self)stack.push(node);
 }
 if(!root||stack.length)fail("INVALID_XML");
 return root;
}
function exactRoot(root,local,ns){if(root.local!==local||root.ns!==ns)fail("INVALID_XML_PART");return root}
function relationshipTarget(target){
 if(!target||target.includes("\\")||/[%?#:]/.test(target)||target.split("/").some(x=>x===".."))fail("UNSAFE_RELATIONSHIP");
 const path=target.startsWith("/")?target.slice(1):"xl/"+target;if(!validPart(path))fail("UNSAFE_RELATIONSHIP");return path;
}
function numericText(raw){
 if(raw.length>60||!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[Ee][-+]?\d{1,3})?$/.test(raw))fail("INVALID_NUMERIC_STORAGE");
 const [mantissa,exponent="0"]=raw.toLowerCase().split("e"),neg=mantissa.startsWith("-"),abs=mantissa.replace(/^[-+]/,""),[whole,fraction=""]=abs.split(".");
 let digits=whole+fraction,pos=whole.length+Number(exponent);
 // Trim leading zeros and adjust position without ever converting money to Number.
 const leading=digits.match(/^0*/)[0].length;digits=digits.slice(leading);pos-=leading;if(!digits)return "0";
 if(pos>17||pos<-11||digits.length>60)fail("NUMERIC_STORAGE_OUT_OF_RANGE");
 let out=pos<=0?"0."+"0".repeat(-pos)+digits:pos>=digits.length?digits+"0".repeat(pos-digits.length):digits.slice(0,pos)+"."+digits.slice(pos);
 if(out.includes("."))out=out.replace(/0+$/,"").replace(/\.$/,"");
 return (neg?"-":"")+out;
}
function isoDate(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||Number.isNaN(Date.parse(s))||new Date(s).toISOString().slice(0,10)!==s)fail("INVALID_DATE_STORAGE");return s}
function storedDate(raw,epoch1904){
 const s=numericText(raw);if(!/^\d{1,7}$/.test(s)||Number(s)>2958465||(!epoch1904&&s==="0"))fail("INVALID_DATE_STORAGE");
 const n=Number(s);if(!epoch1904&&n===60)fail("EXCEL_PHANTOM_DAY");
 const origin=Date.parse(epoch1904?"1904-01-01":"1899-12-31"),value=new Date(origin+(epoch1904||n<60?n:n-1)*86400000);
 return isoDate(value.toISOString().slice(0,10));
}
function textRuns(node){const simple=children(node,"t"),rich=children(node,"r");if(simple.length>1||simple.length&&rich.length)fail("INVALID_TEXT_STORAGE");return simple.length?simple[0].text:rich.map(r=>{const t=children(r,"t");if(t.length!==1)fail("INVALID_TEXT_STORAGE");return t[0].text}).join("")}
function cellValue(c,strings){
 if([...walk(c)].some(x=>x.local==="f"))fail("FORMULA_NOT_ALLOWED");
 const type=attr(c,"t")||"n",vs=children(c,"v"),is=children(c,"is");if(vs.length>1||is.length>1||vs.length&&is.length)fail("INVALID_CELL_STORAGE");
 const raw=vs[0]?.text||"";
 if(type==="inlineStr"){if(vs.length)fail("INVALID_CELL_STORAGE");return ["text",is[0]?textRuns(is[0]):""]}if(is.length)fail("INVALID_CELL_STORAGE");
 if(!raw)return ["blank",""];
 if(type==="s"){if(!/^\d{1,8}$/.test(raw)||+raw>=strings.length)fail("INVALID_SHARED_STRING");return ["text",strings[+raw]]}
 if(type==="str")return ["text",raw];if(type==="d")return ["date",raw];if(type==="n")return ["numeric",raw];return ["unsupported",raw];
}
const columns=PRICE_COLUMNS.map((_,i)=>String.fromCharCode(66+i));
function priceRows(root,strings,epoch1904){
 const grid=new Map(),data=children(root,"sheetData");if(data.length!==1)fail("INVALID_SHEET_DATA");
 const seenRows=new Set(),seenCells=new Set();
 for(const row of children(data[0],"row")){
  const nr=attr(row,"r");if(!/^[1-9]\d{0,6}$/.test(nr||"")||seenRows.has(nr))fail("INVALID_ROW_REFERENCE");seenRows.add(nr);
  for(const c of children(row,"c")){
   const ref=attr(c,"r"),m=/^([A-Z]{1,3})([1-9]\d{0,6})$/.exec(ref||"");
   if(!m||m[2]!==nr||seenCells.has(ref))fail("INVALID_CELL_REFERENCE");seenCells.add(ref);
   const [kind,value]=cellValue(c,strings);if(!value)continue;
   if(value.length>1500)fail("CELL_TOO_LONG");
   const n=Number(nr);if(n>7+MAX_ROWS)fail("ROW_LIMIT");if(n>=7&&!columns.includes(m[1]))fail("UNEXPECTED_PRICE_COLUMN");grid.set(ref,[kind,value]);
  }
 }
 for(const [i,k] of PRICE_COLUMNS.entries()){const v=grid.get(columns[i]+"7");if(v?.[0]!=="text"||v[1]!==k)fail("COLUMN_CONTRACT_MISMATCH")}
 const rows=[];
 for(let n=8;n<=7+MAX_ROWS;n++){
  const cells=columns.map(c=>grid.get(c+n)||["blank",""]);if(!cells.some(x=>x[1]))continue;
  const data={},issues=[];
  for(const [i,k] of PRICE_COLUMNS.entries()){
   const [kind,v]=cells[i],value=v.trim();data[k]=value;
   try{
    if(kind==="blank")continue;
    if(kind==="numeric"){
     if(NUMERIC.has(k))data[k]=numericText(value);
     else if(DATES.has(k))data[k]=storedDate(value,epoch1904);
     else issues.push({field:k,reason:"TEXT_IDENTITY_REQUIRED"});
    }else if(kind==="date"&&DATES.has(k)){
     if(!/^\d{4}-\d{2}-\d{2}(?:T00:00:00(?:\.0+)?Z?)?$/.test(value))fail("INVALID_DATE_STORAGE");data[k]=isoDate(value.slice(0,10));
    }else if(kind==="text"){
     if(NUMERIC.has(k)&&value&&!/^\d+(?:\.\d+)?$/.test(value))issues.push({field:k,reason:"AMBIGUOUS_NUMERIC_TEXT"});
     if(DATES.has(k)&&value)isoDate(value);
    }else fail("UNSUPPORTED_CELL_TYPE");
   }catch(e){issues.push({field:k,reason:e instanceof WorkbookRejected?e.code:"INVALID_DATE_STORAGE"})}
  }
  rows.push({sheet_row:n,data,issues});
 }
 return rows;
}
export async function readPriceXlsx(bytes){
 const parts=zipDirectory(bytes);
 const parse=async path=>xml(await unpack(bytes,parts.get(path)));
 const types=exactRoot(await parse("[Content_Types].xml"),"Types",CT);
 let workbookType=null,defaultXmlType=null;
 for(const e of types.children){
  const type=attr(e,"ContentType")||"";
  if(/macro|vba|activeX|oleObject/i.test(type))fail("ACTIVE_CONTENT_NOT_ALLOWED");
  if(e.local==="Override"&&attr(e,"PartName")==="/xl/workbook.xml"){if(workbookType!==null)fail("DUPLICATE_CONTENT_TYPE");workbookType=type}
  if(e.local==="Default"&&attr(e,"Extension")?.toLowerCase()==="xml"){if(defaultXmlType!==null)fail("DUPLICATE_CONTENT_TYPE");defaultXmlType=type}
 }
 if((workbookType??defaultXmlType)!=="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml")fail("XLSX_WORKBOOK_REQUIRED");
 // Verify CRC of each member and reject relationships that would link external or embedded objects.
 let workbookRelationships;
 for(const [path,entry] of parts){
  if(path.endsWith(".rels")){
   const root=exactRoot(await parse(path),"Relationships",PKG),ids=new Set();
   for(const r of children(root,"Relationship",PKG)){
    const id=attr(r,"Id"),type=attr(r,"Type")||"",target=attr(r,"Target")||"";
    if(!id||ids.has(id)||!target||target.includes("\\")||/^[a-z]+:/i.test(target)||/^\/\//.test(target))fail("UNSAFE_RELATIONSHIP");ids.add(id);
    if((attr(r,"TargetMode")||"").toLowerCase()==="external"||/^(?:externalLink|oleObject|vbaProject|package|connections|queryTable)$/i.test(type.split("/").at(-1)))fail("EXTERNAL_RELATIONSHIP_NOT_ALLOWED");
   }
   if(path==="xl/_rels/workbook.xml.rels")workbookRelationships=root;
  }else if(!path.endsWith(".xml")&&!/^xl\/printerSettings\/printerSettings\d+\.bin$/.test(path))fail("UNEXPECTED_BINARY_PART");
  else{
   const value=await unpack(bytes,entry); // CRC and decompression limits even for non-value parts.
   if(path.endsWith(".xml")&&/<!\s*(?:DOCTYPE|ENTITY)/i.test(decode(value)))fail("UNSAFE_XML");
  }
 }
 const book=exactRoot(await parse("xl/workbook.xml"),"workbook",NS);
 if(!workbookRelationships)fail("MISSING_XLSX_PART");
 const relmap=new Map(children(workbookRelationships,"Relationship",PKG).map(r=>[attr(r,"Id"),r]));
 for(const n of walk(book))if(n.local==="definedName"&&!["_xlnm.Print_Area","_xlnm.Print_Titles","_xlnm._FilterDatabase"].includes(attr(n,"name")))fail("UNEXPECTED_DEFINED_NAME");
 const epoch1904=["1","true"].includes(attr(child(book,"workbookPr"),"date1904"));
 const sheets=children(child(book,"sheets"),"sheet");
 if(sheets.map(s=>attr(s,"name")).sort().join("|")!=="Catalogue|Guide|PriceList"||sheets.some(s=>(attr(s,"state")||"visible")!=="visible"))fail("UNEXPECTED_SHEETS");
 if([...parts.keys()].filter(p=>/^xl\/worksheets\/[^/]+\.xml$/.test(p)).length!==3)fail("UNEXPECTED_WORKSHEET_PART");
 let price=null;const paths=new Set();
 for(const sheet of sheets){
  const rel=relmap.get(attr(sheet,"id",REL));if(!rel||!attr(rel,"Type")?.endsWith("/worksheet"))fail("INVALID_SHEET_LINK");
  const path=relationshipTarget(attr(rel,"Target"));if(!/^xl\/worksheets\/[^/]+\.xml$/.test(path)||paths.has(path))fail("INVALID_SHEET_PATH");paths.add(path);
  const root=exactRoot(await parse(path),"worksheet",NS);
  for(const n of walk(root))if(n.local==="f")fail("FORMULA_NOT_ALLOWED");else if(["oleObjects","controls","externalLinks","legacyDrawing"].includes(n.local))fail("ACTIVE_CONTENT_NOT_ALLOWED");
  if(attr(sheet,"name")==="PriceList")price=root;
 }
 if(!price)fail("PRICE_LIST_NOT_FOUND");
 let strings=[];
 if(parts.has("xl/sharedStrings.xml")){
  const root=exactRoot(await parse("xl/sharedStrings.xml"),"sst",NS);strings=children(root,"si").map(textRuns);
  if(strings.length>100000)fail("SHARED_STRING_LIMIT");
 }
 const rows=priceRows(price,strings,epoch1904);
 const sha256=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
 return {schema:"werkar-price-workbook-v1",sha256,rows};
}
