/* WERKAR local project survey draft. No remote records, prices, or fabrication instructions. */
(function(root){
  const types=['fixed','casement-left','casement-right','tilt-turn-left','tilt-turn-right','awning','sliding-left','sliding-right'];
  const materials=['pvc','aluminium','undecided'];
  const bases=['opening','proposed-frame'];
  const scopes=['supply','installed','both'];
  const quoteFlags=['request','include','exclude'];
  const units=['mm','cm','in'];
  const categories=['window','door','sliding'];
  const factor=unit=>({mm:1,cm:10,in:25.4})[unit];
  function measurement(value,unit,name){
    const raw=String(value??'').trim();
    if(!raw||typeof value==='boolean')throw Error(name);
    let n=Number(raw.replace(',','.'));
    if(unit==='in'&&/^(?:\d+\s+)?\d+\/\d+$/.test(raw)){const match=raw.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);n=Number(match[1]||0)+Number(match[2])/Number(match[3]);}
    if(!Number.isFinite(n)||n*factor(unit)<50||n*factor(unit)>15000)throw Error(name);return {raw,value:n,mm:Number((n*factor(unit)).toFixed(9))};
  }
  function convert(value,from,to){if(!units.includes(from)||!units.includes(to))throw Error('unit');return measurement(value,from,'measurement').mm/factor(to);}
  const string=(value,max=160)=>String(value??'').trim().slice(0,max);
  const num=(value,name,min,max,integer=false)=>{
    if(typeof value==='boolean'||value===null||String(value).trim()==='')throw Error(name);
    const n=Number(value);if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw Error(name);return n;
  };
  const enumValue=(value,values,name)=>{if(!values.includes(value))throw Error(name);return value};
  function normalize(row){
    const pos=string(row.pos,30);if(!pos)throw Error('pos');
    const unit=enumValue(row.unit,units,'unit');
    const width=measurement(row.width,unit,'width'),height=measurement(row.height,unit,'height');
    return {pos,zone:string(row.zone),unit,width:width.raw,height:height.raw,category:enumValue(row.category||'window',categories,'category'),qty:num(row.qty,'qty',1,999,true),
      basis:enumValue(row.basis,bases,'basis'),type:enumValue(row.type,types,'type'),
      material:enumValue(row.material,materials,'material'),series:string(row.series),glass:string(row.glass),finish:string(row.finish),hardware:string(row.hardware),
      scope:enumValue(row.scope,scopes,'scope'),glassSupply:enumValue(row.glassSupply||'request',quoteFlags,'glassSupply'),factoryGlazing:enumValue(row.factoryGlazing||'request',quoteFlags,'factoryGlazing'),siteInstallation:enumValue(row.siteInstallation||'request',quoteFlags,'siteInstallation'),freight:enumValue(row.freight||'request',quoteFlags,'freight'),notes:string(row.notes,500),widthMm:width.mm,heightMm:height.mm};
  }
  function normalizeRows(rows){
    if(!Array.isArray(rows)||rows.length>100)throw Error('rows');
    const result=rows.map(normalize),seen=new Set();for(const row of result){
      const key=row.pos.toUpperCase();if(seen.has(key))throw Error('duplicate');seen.add(key);
    }return result;
  }
  function totals(rows){
    const clean=normalizeRows(rows);
    return {positions:clean.length,qty:clean.reduce((s,r)=>s+r.qty,0),area:clean.reduce((s,r)=>s+r.widthMm*r.heightMm*r.qty/1e6,0)};
  }
  function exportDraft(projectId,rows){return {schema:'werkar-field-survey-v1',projectId:string(projectId),rows:normalizeRows(rows).map(({widthMm,heightMm,...r})=>r)}}
  function importDraft(data,projectId){
    if(!data||data.schema!=='werkar-field-survey-v1'||data.projectId!==projectId)throw Error('project');
    return normalizeRows(data.rows);
  }
  function diagram(row,outputUnit=null,format=String){
    const r=normalize(row),scale=Math.min(180/r.widthMm,115/r.heightMm),w=r.widthMm*scale,h=r.heightMm*scale,x=(250-w)/2,y=(145-h)/2;
    const lines=[['rect',x,y,w,h]];
    const l=(x1,y1,x2,y2)=>lines.push(['line',x1,y1,x2,y2]);
    if(r.type.startsWith('sliding')){
      l(x+w/2,y,x+w/2,y+h);const flip=r.type.endsWith('right')?-1:1,start=x+w*(flip===1?.12:.88),end=start+flip*w*.24,cy=y+h/2;
      l(start,cy,end,cy);l(end,cy,end-flip*6,cy-4);l(end,cy,end-flip*6,cy+4);
    }else if(r.type!=='fixed'){
      const mid=y+h/2;
      if(r.type==='awning'){l(x,y,x+w/2,y+h);l(x+w,y,x+w/2,y+h)}
      else{const left=r.type.endsWith('left');const hinge=left?x:x+w,tip=left?x+w:x;l(hinge,y,tip,mid);l(hinge,y+h,tip,mid);if(r.type.startsWith('tilt-turn')){l(x,y+h,x+w/2,y);l(x+w,y+h,x+w/2,y)}}
    }
    return {lines,x,y,w,h,width:outputUnit&&outputUnit!==r.unit?format(r.widthMm/factor(outputUnit))+' '+outputUnit:r.width+' '+r.unit,height:outputUnit&&outputUnit!==r.unit?format(r.heightMm/factor(outputUnit))+' '+outputUnit:r.height+' '+r.unit};
  }
  root.werkarFieldSurvey={normalize,normalizeRows,totals,exportDraft,importDraft,diagram,types,materials,bases,scopes,units,categories,quoteFlags,convert};
})(typeof window!=='undefined'?window:globalThis);
