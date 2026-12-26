// Reuse reviewed catalogue cards. Model requests are not availability or configuration claims.
(()=>{
 const doors=[],windows=[];
 // Official KLEIDCO window/door system listing:
 // https://kleidco.com/en/systems/wds
 const windowOnly=new Set(['PRIME 90','ICON 70 BV']);
 const windowAndDoor=new Set(['PRIME 90 +','ICON 84 HI','ICON 70','BASIC 60','BASIC 56']);
 for(const [id,brand,code,series,kind,file,source] of window.werkarPublicCards||[]){
  if(!['peksan','kent-kapi-urban','enderpen','kleidco'].includes(id))continue;
  const windowApplication=id==='kleidco'&&(windowOnly.has(code)||windowAndDoor.has(code));
  const category=id==='enderpen'&&kind==='PVC profil'||windowApplication?'windows':
    ['peksan','kent-kapi-urban'].includes(id)||id==='kleidco'&&['Kapı','Katlanır kapı'].includes(kind)?'doors':null;
  if(!category)continue;
  const name=id==='enderpen'?code:brand+' '+code;
  const row={brand,name,series:id==='kent-kapi-urban'?series+' · '+kind:series,kind:id==='kent-kapi-urban'?'Kapı':windowApplication?(windowOnly.has(code)?'window-system':'shared-window-application'):kind,file:'images/catalogue-products/'+file,source};
  if(windowApplication)row.manufacturerSource='https://kleidco.com/en/systems/wds';
  (category==='doors'?doors:windows).push(row);
 }
 const series={mono:'Mono Lake 2026',premium:'Alize Premium',alize:'Alize',classic:'Classic'};
 for(const m of window.werkarVarioModels||[]){
  doors.push({brand:'VarioDor',name:'VarioDor '+m.name,series:series[m.series],kind:'İç kapı',
    file:m.photo?'images/catalogue-products/'+m.photo:null,
    reader:'catalogs/turkey/variodor/'+m.reader,page:m.photoPage||m.variants[0].page,
    glazed:!!m.glazed,optionCount:m.variants.length});
 }
 // Family requests, not individual orderable models or compatible finish combinations.
 doors.push({brand:'TALI DOORS',name:'TALI DOORS Aluminum–wood',kind:'family',series:'Aluminum–wood',source:'https://www.talidoors.com/alu-wood-doors/',thickness:'40 / 45 / 55 / 72 mm'},
 {brand:'TALI DOORS',name:'TALI DOORS WPC',kind:'family',series:'WPC',source:'https://www.talidoors.com/wpc-doors/',thicknessGroups:[["skin","35 / 38 / 40 / 45 mm"],["hollow","40 / 45 mm"],["assembly","42 / 44 mm"]]});
 window.werkarShowroomModels={doors,windows};
})();
