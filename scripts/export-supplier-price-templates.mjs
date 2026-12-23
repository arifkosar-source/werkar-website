// Generates Excel-compatible proposal CSV files from the existing manufacturer catalogue.
// Example: node scripts/export-supplier-price-templates.mjs /tmp/werkar-price-templates
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {templateRows,templateCsv} from '../worker/supplier-price-list.js';
const input=readFileSync(new URL('../js/project-catalog-data.js',import.meta.url),'utf8');
const catalogue=JSON.parse(input.slice(input.indexOf('['),input.lastIndexOf(']')+1));
const out=resolve(process.argv[2]||'outputs/supplier-price-templates');mkdirSync(out,{recursive:true});
for(const brand of new Set(catalogue.map(p=>p.brand))){
 const rows=templateRows(catalogue,brand);
 const basename=brand.normalize('NFD').replace(/\p{Diacritic}/gu,'').replaceAll('ı','i').replace(/[^a-zA-Z0-9-]+/g,'-');
 writeFileSync(resolve(out,'WERKAR-'+basename+'-price-request.csv'),templateCsv(rows));
 console.log(brand,rows.length);
}
