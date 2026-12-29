import fs from 'node:fs';
import path from 'node:path';
const root=process.argv[2]; if(!root)throw Error('Site directory required');
const guard='<style>html:not(.wk-reader-allowed) body{visibility:hidden}</style><script src="../../../js/publication-client.js?v=20261230p1"></script><script>window.WKPublication.ready.then(()=>document.documentElement.classList.add("wk-reader-allowed"))</script>';
const readers=[
 ['catalogs/china/tali-doors/index.html','<head>'],
 ['catalogs/turkey/enderpen/WERKAR_Enderpen_2027.html','<head>'],
 ['catalogs/turkey/kent-kapi-urban/index.html','<head>'],
 ['catalogs/turkey/kleidco/WERKAR_Icon_75_D.html','<head>'],
 ['catalogs/turkey/kleidco/WERKAR_Kleidco_2026.html','<head>'],
 ['catalogs/turkey/kleidco/WERKAR_Panorama.html','<head>'],
 ['catalogs/turkey/peksan/index.html','<head>'],
 ['catalogs/turkey/variodor/mono-lake-2026.html','<html lang="tr">','\n']
];
for(const [file,anchor,suffix=''] of readers){
 const p=path.join(root,file);let s=fs.readFileSync(p,'utf8');
 if(s.includes(guard))continue;
 if(!s.includes(anchor))throw Error('Reader missing expected anchor: '+file);
 s=s.replace(anchor,anchor+guard+suffix);fs.writeFileSync(p,s,'utf8');
}
