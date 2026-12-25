// Native .xlsx template writer for the authenticated WERKAR panel.
// Narrow, fixed catalogue-only document; ZIP stored members, inline strings and blank typed input cells.
// No client-supplied data, formulas, hyperlinks, macros, external relationships, or storage.
import {PRICE_COLUMNS,templateRows} from "./supplier-price-list.js";
import {PRICE_LABELS,PRICE_INSTRUCTIONS} from "./supplier-price-template-copy.js";
import {MAX_XLSX_BYTES} from "./supplier-price-xlsx.js";
const NS="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG="http://schemas.openxmlformats.org/package/2006/relationships";
const CT="http://schemas.openxmlformats.org/package/2006/content-types";
const MAIN="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml";
export const XLSX_MIME="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const encoder=new TextEncoder();
const escape=value=>{
 const s=String(value??"");
 if(s.length>2000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/.test(s))throw Error("Unsafe catalogue text");
 return s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&apos;");
};
const xmlCell=(ref,value,style=0)=>value===null||value===undefined||value===""?'<c r="'+ref+'" s="'+style+'"/>':'<c r="'+ref+'" s="'+style+'" t="inlineStr"><is><t xml:space="preserve">'+escape(value)+'</t></is></c>';
const row=(n,cells,height=18)=>'<row r="'+n+'" ht="'+height+'" customHeight="1">'+cells.join("")+'</row>';
const col=i=>{let s="";for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
const rangeRow=(n,values,style,height=18,start=1)=>row(n,values.map((v,i)=>xmlCell(col(start+i)+n,v,typeof style==="function"?style(i,v):style)),height);
const widths=arr=>'<cols>'+[2.83203125,...arr].map((width,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+width+'" customWidth="1"/>').join("")+'</cols>';
function sheet({end,last,cols,rows,freeze,validations="",filter=""}){
 const [x,y]=freeze,pane=x?'bottomRight':'bottomLeft',top=col(x)+(y+1);
 return XML+'<worksheet xmlns="'+NS+'"><dimension ref="A1:'+end+last+'"/><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane '+(x?'xSplit="'+x+'" ':'')+'ySplit="'+y+'" topLeftCell="'+top+'" activePane="'+pane+'" state="frozen"/><selection pane="'+pane+'" activeCell="'+top+'" sqref="'+top+'"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>'+widths(cols)+'<sheetData>'+rows.join("")+'</sheetData>'+filter+validations+'<pageMargins left="0.25" right="0.25" top="0.25" bottom="0.25" header="0.1" footer="0.1"/></worksheet>';
}
function titleRows(title,name,end){
 const count=end.charCodeAt(0)-65;
 return [rangeRow(2,[title,...Array(count-1).fill(null)],1,23),rangeRow(3,[name],2,17)];
}
function listValidation(c,last,choices){
 return '<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="1" errorStyle="stop" sqref="'+c+'8:'+c+last+'"><formula1>'+escape('"'+choices.join(",")+'"')+'</formula1></dataValidation>';
}
function priceSheet(brand,rows){
 const last=7+rows.length,lines=titleRows("WERKAR | "+brand+" fiyat talebi / Price request","PriceList","V");
 lines.push(rangeRow(5,["Kimlik B–E sabit. F–V doldurun. / Keep B–E unchanged; complete F–V. See Guide."],3,18));
 lines.push(rangeRow(6,PRICE_LABELS.map(r=>r[1]+"\n"+r[2]),4,32));
 lines.push(rangeRow(7,PRICE_COLUMNS,5,27));
 for(const [i,r] of rows.entries()){
  const style=(index,value)=>index<4?6:index===8||index===9?8:index===10?9:index===11||index===12?10:index===20&&value?11:7;
  lines.push(rangeRow(i+8,PRICE_COLUMNS.map(k=>r[k]||null),style,r.remarks?32:18));
 }
 const vals=[listValidation("H",last,["pcs","m","m2","kg","set"]),listValidation("O",last,["EXW","FCA","FAS","FOB","CFR","CIF","CPT","CIP","DAP","DPU","DDP"]),...["Q","R","S","T"].map(c=>listValidation(c,last,["yes","no","not_applicable"]))];
 return sheet({end:"V",last,cols:[23,17,24,20,24,32,13,14,17,18,17,18,18,15,27,17,18,17,17,25,52],rows:lines,freeze:[5,7],filter:'<autoFilter ref="B7:V'+last+'"/>',validations:'<dataValidations count="'+vals.length+'">'+vals.join("")+'</dataValidations>'});
}
function guideSheet(){
 const lines=titleRows("Price list instructions | Fiyat listesi talimatları","Guide","F");
 lines.push(rangeRow(5,["Adım / Step","Türkçe","English","Deutsch","Français"],5,20));
 for(const [i,r] of PRICE_INSTRUCTIONS.entries())lines.push(rangeRow(6+i,r,12,58));
 const start=7+PRICE_INSTRUCTIONS.length;lines.push(rangeRow(start,["Sütun / Field","Türkçe","English","Deutsch","Français"],5,20));
 for(const [i,r] of PRICE_LABELS.entries())lines.push(rangeRow(start+1+i,r,12,22));
 return sheet({end:"F",last:start+PRICE_LABELS.length,cols:[28,45,45,45,45],rows:lines,freeze:[0,5]});
}
function catalogueSheet(products){
 const lines=titleRows("WERKAR catalogue references | Katalog kaynakları","Catalogue","E");
 lines.push(rangeRow(5,["WERKAR SKU","Manufacturer code","Series / finish","Source catalogue URL"],5,20));
 for(const [i,p] of products.entries())lines.push(rangeRow(6+i,[p.sku,p.code,p.series,p.source],j=>j===3?14:13,16));
 return sheet({end:"E",last:5+products.length,cols:[23,24,22,115],rows:lines,freeze:[0,5]});
}
const font=(size,color,extra="")=>'<font>'+extra+'<sz val="'+size+'"/><color rgb="FF'+color+'"/><name val="Helvetica Neue"/><family val="2"/></font>';
const fill=color=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+color+'"/><bgColor indexed="64"/></patternFill></fill>';
const border=color=>'<border><left/><right/><top/><bottom'+(color?' style="thin"><color rgb="FF'+color+'"/></bottom>':'/>')+'<diagonal/></border>';
function xf(fontId=1,fillId=0,borderId=0,numFmtId=0,{wrap=false,align="left"}={}){
 return '<xf numFmtId="'+numFmtId+'" fontId="'+fontId+'" fillId="'+fillId+'" borderId="'+borderId+'" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="'+align+'" vertical="center"'+(wrap?' wrapText="1"':'')+'/></xf>';
}
function styles(){
 const fonts=[font(11,"172B39"),font(10,"172B39"),font(14,"233B50","<b/>"),font(10,"FFFFFF","<b/>"),font(10,"233B50","<b/>"),font(10,"50687A","<i/>"),font(10,"9C3017","<b/>"),font(10,"245C86","<u/>")];
 const fills=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>',fill("233B50"),fill("E8F0F5"),fill("F2F2F2"),fill("FFF4CC")];
 const borders=[border(null),border("9CB6C7"),border("E1DCCB")];
 const xfs=[xf(0),xf(2,0,1),xf(5),xf(5),xf(4,3,0,0,{wrap:true,align:"center"}),xf(3,2,0,0,{wrap:true,align:"center"}),xf(1,4,2,49),xf(1,5,2,49),xf(1,5,2,164,{align:"right"}),xf(1,5,2,1,{align:"right"}),xf(1,5,2,165),xf(6,5,2,49,{wrap:true}),xf(1,0,0,0,{wrap:true}),xf(1,0,0,49),xf(7,0,0,49)];
 return XML+'<styleSheet xmlns="'+NS+'"><numFmts count="2"><numFmt numFmtId="164" formatCode="0.######"/><numFmt numFmtId="165" formatCode="yyyy-mm-dd"/></numFmts><fonts count="'+fonts.length+'">'+fonts.join("")+'</fonts><fills count="'+fills.length+'">'+fills.join("")+'</fills><borders count="'+borders.length+'">'+borders.join("")+'</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+xfs.length+'">'+xfs.join("")+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
}
const relationships=entries=>XML+'<Relationships xmlns="'+PKG+'">'+entries.map(([id,type,target])=>'<Relationship Id="'+id+'" Type="'+REL+'/'+type+'" Target="'+target+'"/>').join("")+'</Relationships>';
const workbook=()=>XML+'<workbook xmlns="'+NS+'" xmlns:r="'+REL+'"><workbookPr date1904="0"/><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="PriceList" sheetId="1" r:id="r1"/><sheet name="Guide" sheetId="2" r:id="r2"/><sheet name="Catalogue" sheetId="3" r:id="r3"/></sheets><calcPr calcId="191029" calcMode="autoNoTable" iterate="1" iterateCount="100" iterateDelta="0.001"/></workbook>';
function contentTypes(){
 const overrides=[["/xl/workbook.xml",MAIN],["/xl/styles.xml","application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"],...[1,2,3].map(i=>["/xl/worksheets/sheet"+i+".xml","application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"])];
 return XML+'<Types xmlns="'+CT+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+overrides.map(([p,t])=>'<Override PartName="'+p+'" ContentType="'+t+'"/>').join("")+'</Types>';
}
// ZIP STORE: deterministic timestamp, exact CRC and local/central metadata. Fixed parts only.
const crcTable=new Uint32Array(256);
for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):c>>>1;crcTable[i]=c>>>0}
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
const head=(n,fields)=>{const bytes=new Uint8Array(n),view=new DataView(bytes.buffer);for(const [at,size,value] of fields)if(size===2)view.setUint16(at,value,true);else view.setUint32(at,value,true);return bytes};
const concatenate=parts=>{const total=parts.reduce((n,a)=>n+a.byteLength,0),bytes=new Uint8Array(total);let at=0;for(const p of parts){bytes.set(p,at);at+=p.byteLength}return bytes};
function zipStore(parts){
 let offset=0;const local=[],central=[];
 for(const [path,value] of parts){
  const name=encoder.encode(path),data=encoder.encode(value),size=data.byteLength,n=name.byteLength;
  if(size>4*1024*1024)throw Error("Template part limit");const crc=crc32(data);
  const h=head(30,[[0,4,0x04034b50],[4,2,20],[12,2,33],[14,4,crc],[18,4,size],[22,4,size],[26,2,n]]);
  const ch=head(46,[[0,4,0x02014b50],[4,2,20],[6,2,20],[14,2,33],[16,4,crc],[20,4,size],[24,4,size],[28,2,n],[42,4,offset]]);
  local.push(h,name,data);central.push(ch,name);offset+=30+n+size;
 }
 const dir=concatenate(central),end=head(22,[[0,4,0x06054b50],[8,2,parts.length],[10,2,parts.length],[12,4,dir.byteLength],[16,4,offset]]);
 const result=concatenate([...local,dir,end]);if(result.byteLength>MAX_XLSX_BYTES)throw Error("Template size limit");return result;
}
export function priceTemplateFilename(brand){
 if(typeof brand!=="string"||!brand.length||brand.length>100)throw Error("Invalid manufacturer");
 const safe=brand.normalize("NFD").replace(/\p{Diacritic}/gu,"").replaceAll("ı","i").replace(/[^a-zA-Z0-9-]+/g,"-");
 if(!safe||safe.length>100)throw Error("Invalid manufacturer");
 return "WERKAR-"+safe+"-Fiyat-Talebi.xlsx";
}
export function buildNativePriceTemplate(catalogue,brand){
 if(!Array.isArray(catalogue)||typeof brand!=="string"||!brand||PRICE_LABELS.length!==PRICE_COLUMNS.length||PRICE_LABELS.some((r,i)=>r[0]!==PRICE_COLUMNS[i]))throw Error("Invalid template contract");
 const products=catalogue.filter(p=>p.brand===brand);if(!products.length||products.length>1000)throw Error("Invalid manufacturer scope");
 for(const p of products){if(typeof p.sku!=="string"||!p.sku||p.sku.trim()!==p.sku||typeof p.code!=="string"||!p.code||typeof p.series!=="string"||typeof p.source!=="string"||!/^https:\/\//.test(p.source))throw Error("Invalid catalogue record")}
 if(new Set(products.map(p=>p.sku.toUpperCase())).size!==products.length)throw Error("Duplicate catalogue SKU");
 const rows=templateRows(products,brand);
 return zipStore([["[Content_Types].xml",contentTypes()],["_rels/.rels",relationships([["root","officeDocument","xl/workbook.xml"]])],["xl/workbook.xml",workbook()],["xl/_rels/workbook.xml.rels",relationships([["r1","worksheet","worksheets/sheet1.xml"],["r2","worksheet","worksheets/sheet2.xml"],["r3","worksheet","worksheets/sheet3.xml"],["style","styles","styles.xml"]])],["xl/styles.xml",styles()],["xl/worksheets/sheet1.xml",priceSheet(brand,rows)],["xl/worksheets/sheet2.xml",guideSheet()],["xl/worksheets/sheet3.xml",catalogueSheet(products)]]);
}
