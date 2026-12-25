import {readPriceXlsx} from './supplier-price-xlsx.js';
import {localReview} from './local-review.mjs';
import catalogue from './catalogue.mjs';
self.onmessage=async({data})=>{try{const parsed=await readPriceXlsx(new Uint8Array(data));self.postMessage({ok:true,draft:localReview(parsed,catalogue,new Date().toISOString().slice(0,10))});}catch{self.postMessage({ok:false})}};
