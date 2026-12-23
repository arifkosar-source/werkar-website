import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const sandbox={};vm.runInNewContext(readFileSync(new URL('../js/field-survey.js',import.meta.url),'utf8'),sandbox);
const core=sandbox.werkarFieldSurvey;
const row={pos:'001',zone:'Sample',unit:'mm',width:1500,height:1200,qty:2,basis:'opening',type:'fixed',material:'aluminium',series:'Example',glass:'Request supplier proposal',scope:'both'};
test('metric and imperial site area calculated without cut deductions',()=>{
 assert.equal(core.totals([row]).area,3.6);
 const imperial={...row,pos:'002',unit:'in',width:60,height:48,qty:1};
 const n=core.normalize(imperial);
 assert.equal(n.widthMm,1524);assert.equal(n.heightMm,1219.2);
 assert.equal(core.totals([row,imperial]).qty,3);
});
test('codes unique, invalid dimensions and quantities rejected',()=>{
 for(const bad of [{...row,width:0},{...row,height:NaN},{...row,qty:1.5},{...row,type:'unsupported'},{...row,width:''}])assert.throws(()=>core.normalize(bad));
 assert.throws(()=>core.normalizeRows([row,{...row,pos:'001'}]));
});
test('draft exports only requested fields and rejects cross-project imports',()=>{
 const exported=core.exportDraft('A',[{...row,cost:42,customerEmail:'x',widthMm:9999}]);
 assert.equal(exported.rows[0].cost,undefined);assert.equal(exported.rows[0].customerEmail,undefined);assert.equal(exported.rows[0].widthMm,undefined);
 assert.equal(core.importDraft(exported,'A')[0].widthMm,1500);
 assert.throws(()=>core.importDraft(exported,'B'));
 assert.throws(()=>core.importDraft({...exported,rows:[{...row,width:-1}]},'A'));
});
test('drawing scales based on dimensions, opening lines differ from fixed',()=>{
 assert.ok(core.diagram({...row,width:3000}).w>core.diagram(row).w);
 assert.ok(core.diagram({...row,type:'sliding-left'}).lines.length>core.diagram(row).lines.length);
});
test('centimetre and mixed inch entry preserve original values and convert precisely',()=>{
 const fractional=core.normalize({...row,unit:'in',width:'60 1/8',height:'48 1/2',category:'door'});
 assert.equal(fractional.width,'60 1/8');assert.equal(fractional.widthMm,1527.175);assert.equal(core.convert('60 1/8','in','cm'),152.7175);
 assert.equal(core.normalize({...row,unit:'cm',width:'150,2',height:'120'}).widthMm,1502);
 assert.throws(()=>core.normalize({...row,unit:'in',width:'60 1/0'}));
 assert.equal(core.normalize({...row,glassSupply:'include',factoryGlazing:'exclude'}).factoryGlazing,'exclude');
});
