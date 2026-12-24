/* Loopback-only isolated browser fixture. Never deploy or use real PDFs. */
import {fixture,clean,dir} from './quote-pdf-http-fixture.mjs';
import {readFileSync} from 'node:fs';
const base='docs/product-supply/review-prototypes/';
const paths=new Map([
 ['/intake/index.html',[base+'pdf-quote-intake/index.html','text/html']],
 ['/intake/intake.css',[base+'pdf-quote-intake/intake.css','text/css']],
 ['/intake/manual-commercial.js',[base+'pdf-quote-intake/manual-commercial.js','text/javascript']],
 ['/intake/intake.js',[base+'pdf-quote-intake/intake.js','text/javascript']],
 ['/intake/strings.js',[base+'pdf-quote-intake/strings.js','text/javascript']],
 ['/pdf-quote-review/review.css',[base+'pdf-quote-review/review.css','text/css']],
 ['/pdf-quote-review/strings.js',[base+'pdf-quote-review/strings.js','text/javascript']]
]);
const f=await fixture({serve:async(q,s)=>{const p=paths.get(q.url);if(!p)return false;s.writeHead(200,{'content-type':p[1]+'; charset=utf-8','cache-control':'no-store','content-security-policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"});s.end(readFileSync(p[0]));return true}});
console.log(JSON.stringify({origin:f.origin,dir}));
let ending=false;async function stop(){if(ending)return;ending=true;await f.close();clean();process.exit(0)}
process.on('SIGTERM',stop);process.on('SIGINT',stop);
