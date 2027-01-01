// Reuse reviewed catalogue cards. Model requests are not availability or configuration claims.
(()=>{
 const doors=[],windows=[];
 // ENDERPEN 2026 catalogue: HIGHLINE and KLASLINE manufacturer series colour chart. Digital chips are approximate, not manufacturer photos.
 const enderpenFinishes={"base":[{"id":"base-white","labels":["Beyaz","White","Weiß","Blanc"],"hex":"#f6f5ef"},{"id":"base-beige","labels":["Bej","Beige","Beige","Beige"],"hex":"#c9b79a"},{"id":"base-anthracite","labels":["Antrasit","Anthracite","Anthrazit","Anthracite"],"hex":"#464c50"},{"id":"base-dark-brown","labels":["Koyu kahve","Dark brown","Dunkelbraun","Brun foncé"],"hex":"#4a3730"}],"laminate":[{"id":"film-23","labels":["Pyrite","Pyrite","Pyrite","Pyrite"],"code":"23","hex":"#77756f"},{"id":"film-26","labels":["Crown Platinum MX","Crown Platinum MX","Crown Platinum MX","Crown Platinum MX"],"code":"26","hex":"#8e9494"},{"id":"film-25","labels":["Basalt Grey MX","Basalt Grey MX","Basalt Grey MX","Basalt Grey MX"],"code":"25","hex":"#666b6c"},{"id":"film-17","labels":["Walnut","Walnut","Walnut","Walnut"],"code":"17","hex":"#78563b"},{"id":"film-24","labels":["Quartz Platinum MX","Quartz Platinum MX","Quartz Platinum MX","Quartz Platinum MX"],"code":"24","hex":"#a7a5a1"},{"id":"film-22","labels":["Aluminium Brush","Aluminium Brush","Aluminium Brush","Aluminium Brush"],"code":"22","hex":"#b5b6b9"},{"id":"film-21","labels":["Silver Grey","Silver Grey","Silver Grey","Silver Grey"],"code":"21","hex":"#aaaeb1"},{"id":"film-14","labels":["Anteak Oak","Anteak Oak","Anteak Oak","Anteak Oak"],"code":"14","hex":"#b29a77"},{"id":"film-13","labels":["Anthracite Gray","Anthracite Gray","Anthracite Gray","Anthracite Gray"],"code":"13","hex":"#42494c"},{"id":"film-20","labels":["Black Brown U4","Black Brown U4","Black Brown U4","Black Brown U4"],"code":"20","hex":"#40342f"},{"id":"film-12","labels":["Coal Grey","Coal Grey","Coal Grey","Coal Grey"],"code":"12","hex":"#505459"},{"id":"film-16","labels":["Golden Oak","Golden Oak","Golden Oak","Golden Oak"],"code":"16","hex":"#b48448"},{"id":"film-15","labels":["Knotty Oak","Knotty Oak","Knotty Oak","Knotty Oak"],"code":"15","hex":"#ac895e"},{"id":"film-19","labels":["Mahogany","Mahogany","Mahogany","Mahogany"],"code":"19","hex":"#73402d"},{"id":"film-30","labels":["Crystal White","Crystal White","Crystal White","Crystal White"],"code":"30","hex":"#f3f3ee"},{"id":"film-27","labels":["Solid Black","Solid Black","Solid Black","Solid Black"],"code":"27","hex":"#232324"},{"id":"film-10","labels":["Carbon Black","Carbon Black","Carbon Black","Carbon Black"],"code":"10","hex":"#2e3031"},{"id":"film-11","labels":["Vison","Vison","Vison","Vison"],"code":"11","hex":"#a59080"},{"id":"film-18","labels":["Brown Oak","Brown Oak","Brown Oak","Brown Oak"],"code":"18","hex":"#6f543e"}]};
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
  if(id==='enderpen'&&/^(Highline|Klasline) /i.test(code))row.profileFinishes=enderpenFinishes;
  if(id==='kleidco'&&row.material==='aluminium')row.projectFinishRange=true;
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
    ...(m.series==='mono'?{colourVariants:m.variants.map(v=>({key:v.key,page:v.page,file:'images/catalogue-products/variodor-mono-colours/page-'+v.page+'.webp'})),photoColour:m.photoColour}:m.variants.some(v=>v.key!=='edition')?{referenceColours:m.variants.filter(v=>v.key!=='edition').map(v=>({key:v.key,page:v.page,...(v.file?{file:v.file}:{})}))}:{} )});
 }
 // Family requests, not individual orderable models or compatible finish combinations.
 doors.push({brand:'TALI DOORS',name:'TALI DOORS Aluminum–wood',kind:'family',series:'Aluminum–wood',source:'https://www.talidoors.com/alu-wood-doors/',thickness:'40 / 45 / 55 / 72 mm'},
 {brand:'TALI DOORS',name:'TALI DOORS WPC',kind:'family',series:'WPC',source:'https://www.talidoors.com/wpc-doors/',thicknessGroups:[["skin","35 / 38 / 40 / 45 mm"],["hollow","40 / 45 mm"],["assembly","42 / 44 mm"]]});
 window.werkarShowroomModels={doors,windows,doorModels:doors.filter(row=>!row.technicalDoor),doorProfiles:doors.filter(row=>row.technicalDoor)};
})();
