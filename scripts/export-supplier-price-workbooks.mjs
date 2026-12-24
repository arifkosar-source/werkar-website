// Offline native Excel workbook generation. Copy this script to a temporary directory
// with the managed artifact-tool runtime available (see SUPPLIER-PRICE-LIST-ROADMAP.md).
// node export-supplier-price-workbooks.mjs <repo root> <output directory>
import fs from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Workbook,SpreadsheetFile} from '@oai/artifact-tool';
const repo=resolve(process.argv[2]||'.'),outputDir=resolve(process.argv[3]||'outputs/supplier-price-workbooks');
const {PRICE_COLUMNS,templateRows}=await import(pathToFileURL(resolve(repo,'worker/supplier-price-list.js')).href);
const input=await fs.readFile(resolve(repo,'js/project-catalog-data.js'),'utf8');
const catalogue=JSON.parse(input.slice(input.indexOf('['),input.lastIndexOf(']')+1));
await fs.mkdir(outputDir,{recursive:true});
const dark='#233B50',light='#E8F0F5',inputFill='#FFF4CC',font='Helvetica Neue';
const {PRICE_LABELS:labels,PRICE_INSTRUCTIONS:instructions}=await import(pathToFileURL(resolve(repo,'worker/supplier-price-template-copy.js')).href);
if(labels.some((r,i)=>r[0]!==PRICE_COLUMNS[i]))throw Error('Column contract mismatch');
const col=i=>{let s='';for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
function base(sh,title,name,end,last){
 sh.showGridLines=false;sh.getRange('A1:'+end+last).format.font={name:font,size:10,color:'#172B39'};
 sh.getRange('A1:'+end+last).format.verticalAlignment='center';sh.getRange('A:A').format.columnWidth=2.83203125;
 sh.getRange('B2').values=[[title]];sh.getRange('B2').format.font={name:font,size:14,bold:true,color:dark};
 sh.getRange('B2:'+end+'2').format.borders={bottom:{style:'thin',color:'#9CB6C7'}};
 sh.getRange('B3').values=[[name]];sh.getRange('B3').format.font={name:font,size:10,color:'#50687A'};
}
function header(sh,range){const r=sh.getRange(range);r.format.fill=dark;r.format.font={name:font,size:10,color:'#FFFFFF',bold:true};r.format.horizontalAlignment='center';r.format.wrapText=true;}
function widths(sh,arr){for(const [i,w] of arr.entries())sh.getRange(col(i+1)+':'+col(i+1)).format.columnWidth=w;}
for(const brand of new Set(catalogue.map(p=>p.brand))){
 const rows=templateRows(catalogue,brand),last=7+rows.length;
 const book=Workbook.create({defaultFont:font});
 const sheet=book.worksheets.add('PriceList'),guide=book.worksheets.add('Guide'),source=book.worksheets.add('Catalogue');
 base(sheet,'WERKAR | '+brand+' fiyat talebi / Price request','PriceList','V',last);
 sheet.getRange('B5').values=[['Kimlik B–E sabit. F–V doldurun. / Keep B–E unchanged; complete F–V. See Guide.']];
 sheet.getRange('B5').format.font={name:font,size:10,italic:true,color:'#445E6B'};
 sheet.getRange('B6:V6').values=[labels.map(r=>r[1]+'\n'+r[2])];
 sheet.getRange('B6:V6').format.fill=light;sheet.getRange('B6:V6').format.font={name:font,size:10,bold:true,color:dark};sheet.getRange('B6:V6').format.wrapText=true;sheet.getRange('B6:V6').format.horizontalAlignment='center';sheet.getRange('B6:V6').format.rowHeight=32;
 sheet.getRange('B7:V7').values=[PRICE_COLUMNS];header(sheet,'B7:V7');sheet.getRange('B7:V7').format.rowHeight=27;
 sheet.getRange('B8:V'+last).values=rows.map(r=>PRICE_COLUMNS.map(k=>r[k]||null));
 sheet.getRange('B8:E'+last).format.fill='#F2F2F2';sheet.getRange('F8:V'+last).format.fill=inputFill;
 sheet.getRange('B8:V'+last).format.rowHeight=18;
 sheet.getRange('B8:V'+last).format.borders={insideHorizontal:{style:'thin',color:'#E1DCCB'}};
 for(const c of ['B','C','D','E','F','G','H','I','O','P','Q','R','S','T','U','V'])sheet.getRange(c+'8:'+c+last).setNumberFormat('@');
 sheet.getRange('J8:J'+last).setNumberFormat('0.######');sheet.getRange('K8:K'+last).setNumberFormat('0.######');
 sheet.getRange('L8:L'+last).setNumberFormat('0');sheet.getRange('M8:N'+last).setNumberFormat('yyyy-mm-dd');
 for(const c of ['J','K','L'])sheet.getRange(c+'8:'+c+last).format.horizontalAlignment='right';
 for(const [c,values] of [['H',['pcs','m','m2','kg','set']],['O',['EXW','FCA','FAS','FOB','CFR','CIF','CPT','CIP','DAP','DPU','DDP']],...['Q','R','S','T'].map(c=>[c,['yes','no','not_applicable']])])sheet.getRange(c+'8:'+c+last).dataValidation={rule:{type:'list',values}};
 widths(sheet,[23,17,24,20,24,32,13,14,17,18,17,18,18,15,27,17,18,17,17,25,52]);
 sheet.freezePanes.freezeRows(7);sheet.freezePanes.freezeColumns(5);
 for(const [idx,row] of rows.entries())if(row.remarks){const r=sheet.getRange('V'+(8+idx));r.format.font={name:font,size:10,color:'#9C3017',bold:true};r.format.wrapText=true;sheet.getRange('B'+(8+idx)+':V'+(8+idx)).format.rowHeight=32}
 base(guide,'Price list instructions | Fiyat listesi talimatları','Guide','F',6+instructions.length+labels.length+3);
 guide.getRange('B5:F5').values=[['Adım / Step','Türkçe','English','Deutsch','Français']];header(guide,'B5:F5');guide.getRange('B5:F5').format.rowHeight=20;
 guide.getRange('B6:F'+(5+instructions.length)).values=instructions;
 const labelHeader=7+instructions.length;guide.getRange('B'+labelHeader+':F'+labelHeader).values=[['Sütun / Field','Türkçe','English','Deutsch','Français']];header(guide,'B'+labelHeader+':F'+labelHeader);
 guide.getRange('B'+(labelHeader+1)+':F'+(labelHeader+labels.length)).values=labels;
 guide.getRange('B6:F'+(labelHeader+labels.length)).format.wrapText=true;
 guide.getRange('B6:F'+(5+instructions.length)).format.rowHeight=58;guide.getRange('B'+(labelHeader+1)+':F'+(labelHeader+labels.length)).format.rowHeight=22;
 widths(guide,[28,45,45,45,45]);guide.freezePanes.freezeRows(5);
 const products=catalogue.filter(p=>p.brand===brand);
 base(source,'WERKAR catalogue references | Katalog kaynakları','Catalogue','E',5+products.length);
 source.getRange('B5:E5').values=[['WERKAR SKU','Manufacturer code','Series / finish','Source catalogue URL']];header(source,'B5:E5');
 source.getRange('B6:E'+(5+products.length)).values=products.map(p=>[p.sku,p.code,p.series,p.source]);
 widths(source,[23,24,22,115]);source.getRange('E6:E'+(5+products.length)).format.font={name:font,size:10,color:'#245C86',underline:'single'};source.getRange('B6:E'+(5+products.length)).format.rowHeight=16;source.freezePanes.freezeRows(5);
 book.recalculate();
 const check=await book.inspect({kind:'table',range:'PriceList!B7:J10',include:'values,formulas',tableMaxRows:4,tableMaxCols:9});console.log(brand,rows.length,check.ndjson);
 const errors=await book.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',options:{useRegex:true,maxResults:100},summary:'formula error scan'});console.log(errors.ndjson);
 const safe=brand.normalize('NFD').replace(/\p{Diacritic}/gu,'').replaceAll('ı','i').replace(/[^a-zA-Z0-9-]+/g,'-');
 if(process.env.RENDER_PREVIEWS==='1'){
  for(const [sheetName,range,suffix] of [['PriceList','A1:J13','identity'],['PriceList','K5:V13','terms'],['Guide','A1:F14','guide'],['Guide','A15:F36','fields'],['Catalogue','A1:E9','source']]){
   const blob=await book.render({sheetName,range,scale:1,format:'png'});await fs.writeFile(resolve(outputDir,'preview-'+safe+'-'+suffix+'.png'),new Uint8Array(await blob.arrayBuffer()));
  }
 }
 const file=await SpreadsheetFile.exportXlsx(book);await file.save(resolve(outputDir,'WERKAR-'+safe+'-Fiyat-Talebi.xlsx'));
}
