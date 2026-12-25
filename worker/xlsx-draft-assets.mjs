import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const files=['index.html','draft.css','draft.mjs','strings.mjs','parse-worker.mjs','local-review.mjs','supplier-price-xlsx.js','supplier-price-list.js','supplier-price-template-copy.js','supplier-price-template-xlsx.js'];
export function packageXlsxDraft(root,assets){
 const dir=join(assets,'management-xlsx-draft');mkdirSync(dir,{recursive:true});
 for(const f of files)copyFileSync(join(root,'management-xlsx-draft',f),join(dir,f));
 const catalogue=JSON.parse(readFileSync(join(root,'js/project-catalog-data.js'),'utf8').trim().replace(/^window\.werkarCatalog=/,'').replace(/;$/,''));
 const records=catalogue.map(({sku,brand,code,series,source})=>({sku,brand,code,series,source}));
 if(records.length!==93||new Set(records.map(x=>x.sku.toUpperCase())).size!==records.length)throw Error('Unexpected catalogue snapshot');
 writeFileSync(join(dir,'catalogue.mjs'),'export default '+JSON.stringify(records)+';\n');
}
