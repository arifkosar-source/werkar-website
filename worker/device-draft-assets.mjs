import {createHash} from 'node:crypto';
import {readFileSync,copyFileSync,mkdirSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
export const PDFJS_VERSION='6.5.438';
export const PDFJS_INTEGRITY='sha512-vg8Pw1x+AFKy4AMDvhuWl5cOYV8d698UoEANoFFhc79hqXDnZQqnOXoxw3HG907WHOg1JYOvLhP756boddFxpA==';
const files=['index.html','draft.css','draft.mjs','strings.mjs','pdf-engine.mjs','local-evidence.mjs','NOTICE.txt'];
const vendor=[['package/legacy/build/pdf.min.mjs','pdf.min.mjs'],['package/legacy/build/pdf.worker.min.mjs','pdf.worker.min.mjs'],['package/LICENSE','LICENSE.txt']];
export function packageDeviceDraft(root,assets,tarball){
 const bytes=readFileSync(tarball);
 if('sha512-'+createHash('sha512').update(bytes).digest('base64')!==PDFJS_INTEGRITY)throw Error('PDF.js archive integrity mismatch');
 const dir=join(assets,'management-pdf-draft');mkdirSync(join(dir,'vendor'),{recursive:true});
 for(const f of files)copyFileSync(join(root,'management-pdf-draft',f),join(dir,f));
 for(const [path,name] of vendor){const r=spawnSync('tar',['-xOzf',tarball,path],{maxBuffer:4*1024*1024});if(r.status!==0||!r.stdout?.length)throw Error('PDF.js vendor file missing');writeFileSync(join(dir,'vendor',name),r.stdout)}
}
export function prepareDeviceDraft(root,assets){
 const tmp=mkdtempSync(join(tmpdir(),'werkar-pdfjs-'));
 try{
  const p=spawnSync('npm',['--cache',join(tmp,'cache'),'pack','pdfjs-dist@'+PDFJS_VERSION,'--ignore-scripts','--pack-destination',tmp,'--json'],{encoding:'utf8',maxBuffer:8*1024*1024});
  if(p.status!==0)throw Error('Failed to prepare pinned PDF.js archive');
  packageDeviceDraft(root,assets,join(tmp,'pdfjs-dist-'+PDFJS_VERSION+'.tgz'))
 }finally{rmSync(tmp,{recursive:true,force:true})}
}
