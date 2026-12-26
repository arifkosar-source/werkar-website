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
  // Material is verified by the existing Enderpen PVC and KLEIDCO aluminium series source.
  if(category==='windows'||id==='kleidco'&&category==='doors')row.material=id==='enderpen'?'pvc':'aluminium';
  // KLEIDCO door cross-sections and folding system illustrations are technical systems, not finished door photographs.
  if(id==='kleidco'&&category==='doors')row.technicalDoor=true;
  if(windowApplication)row.manufacturerSource='https://kleidco.com/en/systems/wds';
  (category==='doors'?doors:windows).push(row);
 }
 // Kent Urban has 14 visually distinct collection patterns and 55 printed references.
 // Keep one card per pattern; each code retains its own actual catalogue image.
 for(const group of window.werkarKentUrbanCollections||[]){
  const first=group.variants[0],full='Kent Kapı '+first.code;
  let row=doors.find(r=>r.name===full);
  if(!row){row={brand:'Kent Kapı',name:full,series:'Urban · '+group.collection,kind:'Kapı'};doors.push(row)}
  Object.assign(row,{file:first.file,source:first.source,codedVariants:group.variants,collection:group.collection});
 }
 // Same printed PEKSAN code appears in Lake and Wood Veneer chapters, not two unique models.
 doors.push({brand:'PEKSAN',name:'PEKSAN PKS 012',series:'Lake / Ahşap kaplama',kind:'İç kapı',file:'images/catalogue-products/peksan-pks012-lake.webp',source:'catalogs/turkey/peksan/index-mobile/7.jpg',surfaceVariants:[
 {type:'lacquer',page:7,file:'images/catalogue-products/peksan-pks012-lake.webp',source:'catalogs/turkey/peksan/index-mobile/7.jpg'},
 {type:'veneer',page:20,file:'images/catalogue-products/peksan-pks012-veneer.webp',source:'catalogs/turkey/peksan/index-mobile/20.jpg'}]});
 const series={mono:'Mono Lake 2026',premium:'Alize Premium',alize:'Alize',classic:'Classic'};
 for(const m of window.werkarVarioModels||[]){
  doors.push({brand:'VarioDor',name:'VarioDor '+m.name,series:series[m.series],kind:'İç kapı',
    file:m.photo?'images/catalogue-products/'+m.photo:null,
    reader:'catalogs/turkey/variodor/'+m.reader,page:m.photoPage||m.variants[0].page,
    glazed:!!m.glazed,optionCount:m.variants.length,
    ...(m.series==='mono'?{colourVariants:m.variants.map(v=>({key:v.key,page:v.page,file:'images/catalogue-products/variodor-mono-colours/page-'+v.page+'.webp'})),photoColour:m.photoColour}:{} )});
 }
 // Family requests, not individual orderable models or compatible finish combinations.
 doors.push({brand:'TALI DOORS',name:'TALI DOORS Aluminum–wood',kind:'family',series:'Aluminum–wood',source:'https://www.talidoors.com/alu-wood-doors/',thickness:'40 / 45 / 55 / 72 mm'},
 {brand:'TALI DOORS',name:'TALI DOORS WPC',kind:'family',series:'WPC',source:'https://www.talidoors.com/wpc-doors/',thicknessGroups:[["skin","35 / 38 / 40 / 45 mm"],["hollow","40 / 45 mm"],["assembly","42 / 44 mm"]]});
 window.werkarShowroomModels={doors,windows,doorModels:doors.filter(row=>!row.technicalDoor),doorProfiles:doors.filter(row=>row.technicalDoor)};
})();
