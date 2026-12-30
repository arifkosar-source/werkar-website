(async()=>{await window.WKPublication.ready;
  const names={
    doors:['Kapı ve giriş sistemleri','Doors and entry systems','Türen und Eingänge','Portes et entrées'],
    windows:['Pencere sistemleri','Windows','Fenster','Fenêtres'],
    'sliding-folding':['Sürme ve katlanır sistemler','Sliding and folding systems','Schiebe- und Faltsysteme','Systèmes coulissants et pliants'],
    facades:['Cephe sistemleri','Façades','Fassaden','Façades'],
    'glass-aluminum':['Cam ve alüminyum','Glass and aluminium','Glas und Aluminium','Verre et aluminium'],
    'bioclimatic-pergolas':['Biyoklimatik pergola','Bioclimatic pergolas','Bioklimatische Pergolen','Pergolas bioclimatiques'],
    'retractable-pergolas':['Açılır pergola','Retractable pergolas','Einfahrbare Pergolen','Pergolas rétractables'],
    awnings:['Tente sistemleri','Awnings','Markisen','Stores extérieurs'],
    'winter-gardens':['Kış bahçeleri','Winter gardens','Wintergärten','Jardins d’hiver'],
    'shower-interior-glass':['Duş ve iç mekân camları','Shower and interior glass','Dusch- und Innenverglasung','Verre de douche et d’intérieur'],
    'stairs-railings':['Merdiven ve korkuluk','Stairs and railings','Treppen und Geländer','Escaliers et garde-corps'],
    'renovation-custom':['Tadilat ve özel projeler','Renovations and custom projects','Renovierung und Sonderprojekte','Rénovation et projets sur mesure'],
    'office-partitions':['Ofis bölmeleri','Office partitions','Bürotrennwände','Cloisons de bureau'],
    installation:['Montaj','Installation','Montage','Installation'],
    'aluminium-fences-garden':['Alüminyum çit ve bahçe sistemleri','Aluminium fences and gardens','Aluminiumzäune und Gärten','Clôtures et jardins en aluminium']
  };
  const params=new URLSearchParams(location.search);
  const product=params.get('product')||(document.getElementById('productTitle')?'doors':'');
  if(params.has('project'))return;
  const languages=['tr','en','de','fr'];
  const models={
    doors:['PEKSAN PKS 002','Kent Kapı URB DV 1001'].filter(window.WKPublication.isModelVisible),
    windows:['Highline Classic','Klasline Classic'].filter(window.WKPublication.isModelVisible)
  };
  const showroom=Object.fromEntries(Object.entries(window.werkarShowroomModels||{}).map(([key,value])=>[key,Array.isArray(value)?window.WKPublication.allowedRows(value):value]));
  const profileView=product==='doors'&&(params.get('view')==='profiles'||params.get('brand')==='KLEIDCO');
  const visibleRows=product==='doors'?(profileView?showroom.doorProfiles:showroom.doorModels):showroom[product];
  const modelKeys=rows=>(rows||[]).flatMap(row=>row.codedVariants?row.codedVariants.map(v=>row.brand+' '+v.code):[row.name]);
  for(const key of ['doors','windows'])if(Array.isArray(showroom[key]))models[key]=showroom[key].flatMap(row=>row.codedVariants?row.codedVariants.map(v=>row.brand+' '+v.code):[row.name]);
  // Kleidco 2026 mobile spread numbers. Each overview precedes its specification sheet.
  const ranges={
    'sliding-folding':[['Kleidco PANORAMA',28,28,77],['Kleidco SMART SLIDE',33,80,155]],
    facades:[['Kleidco USG 80',54,83,160],['Kleidco FS 60',56,60,'60–200']],
    'bioclimatic-pergolas':[[null,'images/site/remote-38.jpg']],
    'winter-gardens':[[null,'images/site/remote-19.jpg']]
  };
  // Existing application imagery, not manufacturer model references.
  const examples={
    'glass-aluminum':['12.jpg','Cam açıklığı, profil rengi ve sabitleme yüzeyini belirtin.','Specify the glazed opening, profile colour and fixing surface.','Glasöffnung, Profilfarbe und Befestigungsgrund angeben.','Précisez les dimensions de la baie, la couleur du profilé et le support.'],
    'retractable-pergolas':['../products/retractable-guide.svg','A genişlik, B açılım, C yükseklik. Ölçüleri ve motor tercihinizi belirtin.','A width, B projection, C height. Include measurements and motor preference.','A Breite, B Ausladung, C Höhe. Maße und Motorwunsch angeben.','A largeur, B avancée, C hauteur. Indiquez les mesures et la motorisation souhaitée.'],
    awnings:['36.jpg','Cephe genişliği, tente açılımı ve duvar tipini belirtin.','Include façade width, awning projection and wall type.','Fassadenbreite, Ausladung und Wandtyp angeben.','Précisez la largeur de façade, l’avancée et le type de mur.'],
    'shower-interior-glass':['37.jpg','Duş açıklığını, cam yüksekliğini ve kapının açılacağı yönü belirtin.','Include shower opening width, glass height and door swing.','Öffnungsbreite, Glashöhe und Öffnungsrichtung angeben.','Indiquez la largeur de passage, la hauteur du vitrage et le sens d’ouverture.'],
    'stairs-railings':['27.jpg','Korkuluk uzunluğu, kot farkı ve montaj yüzeyini belirtin.','Specify railing length, change in elevation and fixing surface.','Geländerlänge, Höhenunterschied und Montageuntergrund angeben.','Précisez la longueur du garde-corps, le dénivelé et le support de fixation.'],
    'renovation-custom':['01.jpg','Mevcut alanı, yenilenecek bölümleri ve hedef tarihi belirtin.','Describe the existing space, scope of work and target date.','Bestand, Arbeitsumfang und Zieltermin beschreiben.','Décrivez l’espace existant, les travaux et la date souhaitée.'],
    'office-partitions':['35.jpg','Bölme uzunluğu, tavan yüksekliği ve kapı sayısını belirtin.','Include partition length, ceiling height and door count.','Trennwandlänge, Raumhöhe und Türanzahl angeben.','Indiquez la longueur des cloisons, la hauteur sous plafond et le nombre de portes.'],
    installation:['14.jpg','Şantiye konumu, montaj yapılacak ürünler ve erişim koşullarını belirtin.','Include the site location, products to install and access conditions.','Baustellenort, Produkte und Zugangsbedingungen angeben.','Précisez le lieu du chantier, les produits à poser et les conditions d’accès.'],
    'aluminium-fences-garden':['../projects/11-aluminyum-cit-ve-bahce-sistemleri/saray-aluminyum-mimari-sistemler-1024x683.jpg','Çit uzunluğu, istenen yükseklik ve bahçe kapısı açıklığını belirtin.','Include fence length, required height and gate opening.','Zaunlänge, gewünschte Höhe und Toröffnung angeben.','Indiquez la longueur de clôture, la hauteur souhaitée et la largeur du portail.']
  };
  for(const [key,[file]] of Object.entries(examples))ranges[key]=[[null,file.startsWith('..')?'images/'+file.slice(3):'images/site/remote-'+file]];
  for(const key of ['sliding-folding','facades'])if(!window.WKPublication.visible('kleidco'))ranges[key]=[];
  for(const key of Object.keys(ranges))ranges[key]=ranges[key].filter(row=>!row[0]||window.WKPublication.isModelVisible(row[0])).filter(row=>typeof row[1]!=='string'||window.WKPublication.visiblePath(row[1]));
  const range=Object.hasOwn(ranges,product)?ranges[product]:null;
  for(const [key,rows] of Object.entries(ranges))models[key]=rows.map(row=>row[0]).filter(Boolean);
  // Only catalogue identifiers are retained. Never persist customer form fields.
  const storageKey='werkar-quote-v1';
  const choices=new Map();
  for(const key of Object.keys(names)){
    choices.set(key,{key});
    for(const model of models[key]||[])choices.set(key+':'+model,{key,model});
  }
  const parse=value=>new Set((value||'').split('|').filter(id=>choices.has(id)));
  const label=(id,i)=>{
    const {key,model}=choices.get(id);
    return names[key][i]+(model?' — '+model:'');
  };
  const listLabels=[
    ['Teklif listem','Ekle','Kaldır','Ürünlere dön','Liste için teklif iste','Listede'],
    ['My quote list','Add','Remove','Browse products','Request a quote for this list','Added'],
    ['Meine Angebotsliste','Hinzufügen','Entfernen','Zu den Produkten','Angebot für die Liste anfragen','Hinzugefügt'],
    ['Ma sélection','Ajouter','Retirer','Voir les produits','Demander un devis groupé','Ajouté']
  ];
  const basket=parse(params.get('basket'));
  function initList(lang,i){
    const box=document.getElementById('quote-list');
    if(!box||box.dataset.lang===lang)return;
    box.dataset.lang=lang;
    const [title,add,remove,browse,request,added]=listLabels[i];
    const visibleKeys=new Set(modelKeys(visibleRows));
    const local=Array.from(choices.keys()).filter(id=>choices.get(id).key===product&&(product!=='doors'||!choices.get(id).model||visibleKeys.has(choices.get(id).model)));
    let selected=new Set();
    function restore(){
      try{selected=parse(sessionStorage.getItem(storageKey))}catch{}
    }
    restore();
    box.innerHTML='<h2></h2><div class="list-picker"><select></select><button type="button"></button></div><ul></ul><div class="list-links"><a></a><a></a></div>';
    const select=box.querySelector('select'),button=box.querySelector('button');
    select.setAttribute('aria-label',title);
    for(const id of local)select.add(new Option(label(id,i),id));
    const [back,send]=box.querySelectorAll('a');
    back.href=homeUrl(lang);
    back.textContent=homeLabel(i)+' →';
    send.textContent=request+' →';
    const heading=box.querySelector('h2');
    heading.setAttribute('aria-live','polite');
    function draw(){
      heading.textContent=title+' ('+selected.size+')';
      button.disabled=selected.has(select.value);
      button.textContent=button.disabled?added:add;
      const ul=box.querySelector('ul');
      ul.replaceChildren();
      for(const id of selected){
        const li=document.createElement('li'),del=document.createElement('button');
        li.textContent=label(id,i);
        del.type='button';
        del.textContent=remove;
        del.setAttribute('aria-label',remove+' '+label(id,i));
        del.onclick=()=>{selected.delete(id);save();select.focus()};
        li.append(del);
        ul.append(li);
      }
      send.hidden=!selected.size;
      send.href='contact.html?'+new URLSearchParams({lang,basket:[...selected].join('|')})+'#quoteForm';
    }
    function save(){
      try{sessionStorage.setItem(storageKey,[...selected].join('|'))}catch{}
      draw();
    }
    button.onclick=()=>{selected.add(select.value);save()};
    box.onwerkaradd=id=>{if(!local.includes(id))return;selected.add(id);select.value=id;save();};

    select.onchange=draw;
    window.addEventListener('pageshow',()=>{restore();draw()});
    draw();
    box.hidden=false;
  }

  function rangeCards(panel,lang,i){
    const l=(...labels)=>labels[i];
    const root='catalogs/turkey/kleidco/WERKAR_Kleidco_2026';
    const quote=l('Teklif iste','Request a quote','Angebot anfragen','Demander un devis');
    const heading=l('Teknik bilgiler','Technical details','Technische Daten','Données techniques');
    const example=product==='retractable-pergolas'?l('Ölçü şeması','Measurement diagram','Maßskizze','Schéma de mesure'):l('Uygulama örneği','Application example','Anwendungsbeispiel','Exemple de réalisation');
    const photo=(src,alt)=>`<a class="model-photo" href="${src}"><img loading="lazy" src="${src}" alt="${alt}"><span>＋ ${l('Büyüt','Enlarge','Vergrößern','Agrandir')}</span></a>`;
    const guide=examples[product]?.[i+1] ?? (product==='winter-gardens'?
      l('En, derinlik ve yüksekliği belirtin. Cam tipi, açılır bölümler ve çatı eğimini birlikte değerlendirelim.',
        'Include width, depth and height. We will review glazing, opening panels and roof pitch with you.',
        'Bitte Breite, Tiefe und Höhe angeben. Verglasung, Öffnungselemente und Dachneigung klären wir gemeinsam.',
        'Indiquez la largeur, la profondeur et la hauteur. Nous étudierons ensemble le vitrage, les ouvrants et la pente du toit.'):
      l('En, çıkma ve montaj yüksekliğini belirtin. Lamel yönü, taşıyıcı bağlantıları ve su tahliyesini birlikte değerlendirelim.',
        'Include width, projection and mounting height. We will review louvre direction, supports and drainage with you.',
        'Bitte Breite, Ausladung und Montagehöhe angeben. Lamellenrichtung, Befestigung und Entwässerung klären wir gemeinsam.',
        'Indiquez la largeur, l’avancée et la hauteur de pose. Nous étudierons ensemble les lames, les fixations et le drainage.'));
    const cards=range.map(([model,page,width,depth])=>{
      const href='contact.html?'+new URLSearchParams({lang,product,...(model?{model}:{})})+'#quoteForm';
      const depthLabel=product==='facades'?l('Düşey profil derinliği','Mullion depth','Pfostentiefe','Profondeur du montant'):l('Kasa derinliği','Frame depth','Rahmentiefe','Profondeur du dormant');
      const info=model?`${photo(root+'-mobile/'+page+'.webp',model)}
        <h3>${model}</h3><dl><dt>${l('Görünür kasa genişliği','Visible frame width','Rahmenansichtsbreite','Largeur visible du cadre')}</dt><dd>${width} mm</dd>
        <dt>${depthLabel}</dt><dd>${depth} mm</dd></dl>
        <a target="_blank" rel="noopener" href="${root}-mobile/${page+1}.webp">${heading} ↗</a> ·
        <a target="_blank" rel="noopener" href="${root}.html?lang=${lang}">Kleidco 2026 ↗</a>`:
        `${photo(page,names[product][i])}<h3>${example}</h3><p>${guide}</p>
        <a href="catalogues.html?lang=${lang}">${l('Katalog arşivi','Catalogue library','Katalogarchiv','Bibliothèque de catalogues')} →</a>`;
      return `<article>${info}<div class="spec-actions"><a href="${href}">${quote} →</a></div></article>`;
    });
    panel.innerHTML=`<h2>${names[product][i]}</h2><div class="spec-cards range-cards">${cards.join('')}</div>`;
    if(product==='winter-gardens'){
      document.body.dataset.wkFocusedCategory=product;panel.prepend(homeReturn(lang,i));
      const note=document.createElement('p');note.textContent=l('Katalog modeli henüz doğrulanmadı. Bu bölümde mevcut uygulama örneği ve sistem bilgisi gösterilir.','No catalogue model is verified yet. Existing application example and system overview only.','Noch kein Katalogmodell bestätigt. Nur vorhandenes Anwendungsbeispiel und Systemübersicht.','Aucun modèle de catalogue vérifié. Exemple d’application existant et présentation du système uniquement.');panel.querySelector('h2').after(note);
    }
    panel.dataset.lang=lang;
    reveal(panel);
  }
  let source;
  let pendingAnchor=location.hash==='#specs';
  function reveal(panel){
    panel.hidden=false;
    if(pendingAnchor && location.hash==='#specs'){
      pendingAnchor=false;
      requestAnimationFrame(()=>panel.scrollIntoView({block:'start',behavior:'instant'}));
    }
  }
  function homeUrl(lang){return ({tr:'1-index.html',en:'index.html',de:'de-index.html',fr:'fr-index.html'}[lang]||'index.html')+'?'+new URLSearchParams({lang,v:'20261226r6'})+'#urunler'}
  function homeLabel(i){return ['Ana sayfaya dön','Back to home','Zurück zur Startseite','Retour à l’accueil'][i]}
  function homeReturn(lang,i){const a=document.createElement('a');a.className='wk-catalog-home-return';a.href=homeUrl(lang);a.textContent='‹ '+homeLabel(i);return a}
  function categoryCards(panel,lang,i){
    const l=(...v)=>v[i],rows=visibleRows||showroom[product];
    const node=(tag,text,parent)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e};
    panel.replaceChildren();
    document.body.dataset.wkFocusedCategory=product;
    panel.append(homeReturn(lang,i));
    node('h2',profileView?l('Kapı profilleri ve teknik sistemler','Door profiles and technical systems','Türprofile und technische Systeme','Profilés de portes et systèmes techniques'):product==='doors'?l('Kapı modelleri','Door models','Türmodelle','Modèles de portes'):l('Pencere profilleri ve sistemleri','Window profiles and systems','Fensterprofile und -systeme','Profilés et systèmes de fenêtre'),panel);
    if(profileView)node('p',l('Teknik alüminyum kapı profilleri ve katlanır kapı sistemleri.','Technical aluminium door profiles and folding door systems.','Technische Aluminium-Türprofile und Falttürsysteme.','Profilés techniques de portes aluminium et systèmes de portes pliantes.'),panel);
    const controls=node('div','',panel); controls.className='showroom-filters';
    const doorType=r=>r.series==='Lake'||r.series==='Mono Lake 2026'?'lacquer':
      ({'Ahşap kaplama':'veneer','PVC membran':'membrane','Melamin':'melamine','Panel':'panel','Laminant':'laminate','Aluminum–wood':'aluminium-wood','WPC':'wpc'})[r.series]||
      (r.brand==='Kent Kapı'?'steel-compact':r.brand==='KLEIDCO'?'aluminium-system':'other-series');
    const types={
      lacquer:l('Lake','Lacquer','Lack','Laque'),veneer:l('Ahşap kaplama','Wood veneer','Holzfurnier','Placage bois'),
      membrane:l('PVC membran','PVC membrane','PVC-Membran','Membrane PVC'),melamine:l('Melamin','Melamine','Melamin','Mélaminé'),
      panel:l('Panel','Panel','Paneel','Panneau'),laminate:l('Laminant','Laminate','Laminat','Stratifié'),
      'aluminium-wood':l('Alüminyum–ahşap','Aluminium–wood','Aluminium–Holz','Aluminium–bois'),
      'steel-compact':l('Çelik kapı · kompakt yüzey','Steel door · compact finish','Stahltür · Kompaktoberfläche','Porte acier · surface compacte'),
      wpc:'WPC','aluminium-system':l('Alüminyum kapı sistemleri','Aluminium door systems','Aluminium-Türsysteme','Systèmes de portes aluminium'),
      'other-series':l('Diğer katalog serileri (yüzey türü teyitli değil)','Other catalogue series (finish unconfirmed)','Weitere Katalogserien (Oberfläche unbestätigt)','Autres séries catalogue (finition non confirmée)')};
    const hasDoorType=(r,k)=>r.surfaceVariants?r.surfaceVariants.some(v=>v.type===k):doorType(r)===k;
    const typeLabel=l('Kapı türü / yüzey','Door type / finish','Türart / Oberfläche','Type de porte / finition');
    const typeExplanations={
      lacquer:l('Lake, kapı yüzeyine uygulanan boyalı/lake bitişi ifade eder.','Lacquer describes a painted/lacquered door-surface finish.','Lack bezeichnet eine lackierte Türblattoberfläche.','La laque désigne une finition peinte/laquée de la surface de porte.'),
      veneer:l('Ahşap kaplama, yüzeye uygulanan ince doğal ahşap tabakasıdır.','Wood veneer is a thin layer of natural wood applied to a surface.','Furnier ist eine dünne natürliche Holzschicht auf der Oberfläche.','Le placage bois est une fine couche de bois naturel appliquée en surface.'),
      membrane:l('PVC membran, yüzeyi kaplayan PVC film anlamına gelir.','PVC membrane describes a surface covered with PVC film.','PVC-Membran bezeichnet eine Oberfläche mit PVC-Folienbeschichtung.','La membrane PVC désigne une surface revêtue d’un film PVC.'),
      melamine:l('Melamin, dekoratif reçine esaslı yüzey kaplamasını ifade eder.','Melamine describes a decorative resin-based surface finish.','Melamin bezeichnet eine dekorative harzbasierte Oberflächenbeschichtung.','La mélamine désigne un revêtement décoratif à base de résine.'),
      panel:l('Panel, katalogdaki panel serisi adıdır; yapısı modele göre doğrulanır.','Panel is the catalogue series name; construction must be verified per model.','Paneel ist die Katalogserienbezeichnung; der Aufbau ist je Modell zu prüfen.','Panneau est le nom de série du catalogue ; la construction est à vérifier par modèle.'),
      laminate:l('Laminant, yüzeye uygulanan tabakalı dekoratif kaplamayı ifade eder.','Laminate describes a layered decorative surface finish.','Laminat bezeichnet einen schichtartigen dekorativen Oberflächenbelag.','Le stratifié désigne un revêtement décoratif en couches.'),
      'aluminium-wood':l('Alüminyum–ahşap, üreticinin iki malzemeyi bir araya getirdiği kapı ailesi adıdır.','Aluminium–wood is the manufacturer’s family designation combining the two materials.','Aluminium–Holz ist die Herstellerbezeichnung einer Familie, die beide Materialien verbindet.','Aluminium–bois est la famille du fabricant associant les deux matériaux.'),
      wpc:l('WPC, ahşap-plastik kompozit malzemeyi ifade eder. Katalogda farklı gövde tipleri bulunur.','WPC means wood–plastic composite. The catalogue lists different body types.','WPC bedeutet Holz-Kunststoff-Verbundwerkstoff. Der Katalog enthält unterschiedliche Konstruktionstypen.','WPC signifie composite bois-plastique. Le catalogue présente différents types de structure.'),
      'steel-compact':l('Kent Urban kataloğu çelik kapı ailesini kompakt yüzey olarak tanımlar. Kompakt yüzey, reçine emdirilmiş katmanların preslenmesiyle oluşur.','The Kent Urban catalogue identifies these steel doors with a compact finish, made of pressed resin-impregnated layers.','Der Kent-Urban-Katalog beschreibt diese Stahltüren mit einer Kompaktoberfläche aus verpressten harzgetränkten Schichten.','Le catalogue Kent Urban identifie ces portes acier à surface compacte, formée de couches imprégnées de résine puis pressées.'),
      'aluminium-system':l('Alüminyum kapı sistemi, profil esaslı kapı ailesini ifade eder; profil ve açılım modele göre seçilir.','Aluminium door systems are profile-based door families; profile and opening depend on the model.','Aluminium-Türsysteme sind profilbasierte Türfamilien; Profil und Öffnung sind modellabhängig.','Les systèmes de portes aluminium sont des familles à profilés ; profil et ouverture dépendent du modèle.'),
      'other-series':l('Üreticinin katalog seri adları belgeli; yüzey malzemesi ve kullanım modele göre teyit edilir.','Catalogue series names are documented; finish and use require model-level confirmation.','Katalogserien sind belegt; Oberfläche und Nutzung müssen je Modell bestätigt werden.','Les noms de série sont documentés ; finition et usage sont à confirmer par modèle.')};
    let type=null,typeHelp=null;
    let material='',materialStatus=null,materialButtons=null;
    const materialLabels={all:l('Tümü','All','Alle','Tous'),aluminium:l('Alüminyum','Aluminium','Aluminium','Aluminium'),pvc:'PVC',wood:l('Ahşap','Wood','Holz','Bois'),melamine:l('Melamin kaplama','Melamine finish','Melaminbeschichtung','Finition mélaminée')};
    const materialLabel=l('Malzeme / yüzey','Material / finish','Material / Oberfläche','Matériau / finition');
    const materialGeneral=l('Malzeme, doğrulanmış pencere profilinin türünü gösterir. Melamin kaplama ayrı bir yüzey seçeneğidir; kasa malzemesi değildir.','Material identifies the verified window profile type. Melamine is a separate surface finish, not a frame material.','Das Material bezeichnet die bestätigte Fensterprofilart. Melamin ist eine separate Oberflächenoption, kein Rahmenmaterial.','Le matériau désigne le type de profilé de fenêtre vérifié. La mélamine est une finition de surface distincte, pas un matériau de cadre.');
    if(product==='windows'){
      const box=node('section','',panel);box.className='wk-window-materials';panel.insertBefore(box,controls);
      node('h3',materialLabel,box);
      materialButtons=node('div','',box);materialButtons.className='wk-material-buttons';materialButtons.setAttribute('role','group');materialButtons.setAttribute('aria-label',materialLabel);
      for(const key of ['all','aluminium','pvc','wood','melamine']){
        const b=node('button',materialLabels[key],materialButtons);b.type='button';b.dataset.material=key;
        b.setAttribute('aria-pressed',String(key==='all'));b.onclick=()=>{material=key==='all'?'':key;render()};
      }
      materialStatus=node('p',materialGeneral,box);materialStatus.className='wk-material-status';materialStatus.setAttribute('role','status');
    }
    if(product==='doors'&&!profileView){
      const typeBox=node('div','',panel);typeBox.className='showroom-filters';panel.insertBefore(typeBox,controls);
      const label=node('label',typeLabel+' ',typeBox);
      type=node('select','',label);type.setAttribute('aria-label',typeLabel);
      type.add(new Option(l('Tüm türler','All types','Alle Arten','Tous les types')+' · '+rows.length,''));
      for(const [k,label] of Object.entries(types)){const n=rows.filter(r=>hasDoorType(r,k)).length;if(n)type.add(new Option(label+' · '+n,k));}
      typeHelp=node('p','',panel);typeHelp.className='wk-type-note';typeHelp.setAttribute('role','status');panel.insertBefore(typeHelp,controls);
    }
    const brand=node('select','',controls);brand.setAttribute('aria-label',l('Üretici','Manufacturer','Hersteller','Fabricant'));
    brand.add(new Option(l('Tüm üreticiler','All manufacturers','Alle Hersteller','Tous les fabricants'),''));
    const allBrands=(product==='doors'?['PEKSAN','VarioDor','Kent Kapı','TALI DOORS','KLEIDCO']:['Enderpen','KLEIDCO']).filter(b=>rows.some(r=>r.brand===b));
    const brandRows=allBrands.map(b=>[b,rows.filter(r=>r.brand===b)]);
    for(const [b] of brandRows)brand.add(new Option(b,b));
    const initial=params.get('brand');if(allBrands.includes(initial))brand.value=initial;
    const search=node('input','',controls);search.type='search';search.placeholder=l('Model veya seri ara','Search model or series','Modell oder Serie suchen','Rechercher un modèle ou une série');search.setAttribute('aria-label',search.placeholder);
    const suggestions=node('datalist','',controls);suggestions.id='wk-model-series-options';search.setAttribute('list',suggestions.id);
    const refreshSuggestions=()=>{const values=new Set();for(const r of rows){if(brand.value&&r.brand!==brand.value||type?.value&&!hasDoorType(r,type.value)||material&&r.material!==material)continue;values.add(r.name);if(r.series)values.add(r.series);for(const v of r.codedVariants||[])values.add(r.brand+' '+v.code)}suggestions.replaceChildren(...[...values].map(value=>new Option(value,value)))};
    const count=node('p','',panel);count.setAttribute('role','status');
    const list=node('div','',panel);list.className='spec-cards showroom-model-grid';
    const kindLabels={'İç kapı':l('İç kapı','Interior door','Innentür','Porte intérieure'),'PVC profil':l('PVC profil','PVC profile','PVC-Profil','Profilé PVC'),'window-system':l('Alüminyum pencere sistemi','Aluminium window system','Aluminium-Fenstersystem','Système de fenêtre aluminium'),'shared-window-application':l('Pencere uygulaması · ortak kapı/pencere sistemi','Window application · shared door/window system','Fensteranwendung · gemeinsames Tür-/Fenstersystem','Application fenêtre · système commun porte/fenêtre'),'Kapı':l('Kapı sistemi','Door system','Türsystem','Système de porte'),'Katlanır kapı':l('Katlanır kapı','Folding door','Falttür','Porte pliante'),family:l('Kapı ailesi','Door family','Türfamilie','Famille de portes')};
    const seriesLabels={'Lake':l('Lake','Lacquer','Lack','Laque'),'Ahşap kaplama':l('Ahşap kaplama','Wood veneer','Holzfurnier','Placage bois'),'PVC membran':l('PVC membran','PVC membrane','PVC-Membran','Membrane PVC'),'Melamin':'Melamin','Laminant':l('Laminant','Laminate','Laminat','Stratifié'),'Panel':'Panel','Doğrama':l('Doğrama','Joinery','Rahmensystem','Menuiserie')};
    const fold=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i');
    function render(){
      list.replaceChildren();refreshSuggestions();
      if(materialButtons){
        panel.dataset.wkWindowComparison=(!material||material==='pvc')&&(!brand.value||brand.value==='Enderpen')&&!search.value.trim()?'visible':'hidden';
        for(const b of materialButtons.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.material===(material||'all')));
        materialStatus.textContent=material==='wood'||material==='melamine'?l('Bu malzeme/yüzey için henüz doğrulanmış pencere katalog ürünü yok. Tedarikçi bilgisi doğrulandığında eklenecek.','No verified window catalogue item for this material/finish yet. It will be added when supplier evidence is verified.','Noch kein bestätigter Fenster-Katalogeintrag für dieses Material/diese Oberfläche. Nach Bestätigung durch den Lieferanten wird er ergänzt.','Aucun produit fenêtre vérifié pour ce matériau/cette finition. Il sera ajouté après vérification auprès du fournisseur.')+' '+materialGeneral:materialGeneral;
      }
      if(typeHelp){typeHelp.hidden=!type?.value;typeHelp.textContent=type?.value?typeExplanations[type.value]||'':'';}
      const ordered=[];for(let n=0;n<Math.max(...brandRows.map(([,rs])=>rs.length));n++)for(const [,rs] of brandRows)if(rs[n])ordered.push(rs[n]);
      const matching=ordered.filter(r=>(!brand.value||r.brand===brand.value)&&(!type?.value||hasDoorType(r,type.value))&&(!material||r.material===material)&&fold(r.name+' '+r.series+' '+(r.codedVariants||[]).map(v=>v.code).join(' ')).includes(fold(search.value)));
      count.textContent=matching.length+' / '+rows.length;
      if(!matching.length){
        const empty=node('p',l('Bu seçimle eşleşen doğrulanmış katalog ürünü yok.','No verified catalogue item matches this selection.','Kein bestätigter Katalogeintrag entspricht dieser Auswahl.','Aucun article catalogue vérifié ne correspond à cette sélection.'),list);empty.className='wk-empty-models';
        const clear=node('button',l('Filtreleri temizle','Clear filters','Filter zurücksetzen','Effacer les filtres'),list);clear.type='button';clear.className='wk-clear-filters';clear.onclick=()=>{material='';if(type)type.value='';brand.value='';search.value='';render();};
      }
      for(const r of matching){
        const art=node('article','',list);art.dataset.model=r.name;let selectedCode=r.name;
        if(r.file){const a=node('a','',art);a.className='model-photo';a.href=r.file;
          const image=node('img','',a);image.src=r.file;image.alt=r.name;image.loading='lazy';node('span','＋ '+l('Büyüt','Enlarge','Vergrößern','Agrandir'),a);}
        node('small',r.brand,art);const modelHeading=node('h3',r.collection||r.name,art);const modelCode=r.collection?node('small','',art):null;if(modelCode)modelCode.className='wk-door-model-code';
        if((product==='windows'||profileView)&&r.material){const mat=node('p',materialLabels[r.material],art);mat.className='wk-model-material';mat.dataset.material=r.material;mat.setAttribute('aria-label',materialLabel+': '+materialLabels[r.material]);}
        const info=(profileView&&r.kind==='Kapı'?l('Alüminyum kapı profili','Aluminium door profile','Aluminium-Türprofil','Profilé de porte aluminium'):kindLabels[r.kind]||l('Katalog ürünü','Catalogue item','Katalogartikel','Article du catalogue'))+' · '+(r.surfaceVariants?l('Lake / Ahşap kaplama','Lacquer / wood veneer','Lack / Holzfurnier','Laque / placage bois'):(seriesLabels[r.series]||r.series));node('p',info,art);
        if(product==='doors'&&!profileView){
          const k=doorType(r);
          if(r.surfaceVariants)node('p',l('Aynı katalog kodu iki yüzey serisinde yer alır.','The same catalogue code appears in two finish series.','Derselbe Katalogcode erscheint in zwei Oberflächenserien.','Le même code catalogue figure dans deux séries de finition.'),art);
          else if(k!=='other-series')node('p',l('Katalog türü / yüzey: ','Catalogue type / finish: ','Katalogart / Oberfläche: ','Type catalogue / finition : ')+types[k]+'.',art);
          else node('p',l('Katalogda seri adı belgeli; yüzey ve kullanım ayrıca teyit edilir.','Catalogue series recorded; finish and use require confirmation.','Katalogserie belegt; Oberfläche und Nutzung separat bestätigen.','Série catalogue documentée ; finition et usage à confirmer.'),art);
        }
        const imageLabel=r.file?(r.kind==='PVC profil'||r.brand==='KLEIDCO'?l('Katalog seri / sistem görseli','Catalogue series / system image','Katalog-Serien-/Systembild','Illustration de série / système du catalogue'):l('Katalog model görseli','Catalogue model image','Katalog-Modellbild','Illustration de modèle du catalogue')):l('Doğrulanmış model görseli yok','No verified model image','Kein bestätigtes Modellbild','Aucune illustration de modèle vérifiée');
        node('small',imageLabel,art);
        if(r.brand==='VarioDor'){
          const mono=r.series==='Mono Lake 2026',reader='catalogs/turkey/variodor/'+(mono?'mono-lake-2026.html':'concept-2024.html');
          node('p',l('Katalog ailesi kanat eni: 700 / 800 / 900 mm · Boy: 1980 / 2050 mm','Catalogue family leaf width: 700 / 800 / 900 mm · Height: 1980 / 2050 mm','Katalogfamilie Türblattbreite: 700 / 800 / 900 mm · Höhe: 1980 / 2050 mm','Largeur de vantail de la famille : 700 / 800 / 900 mm · Hauteur : 1980 / 2050 mm'),art);
          const technical=node('details','',art);technical.className='wk-family-technical';
          node('summary',l('Aileye ait ölçü / kasa / kilit bilgileri','Family dimensions / frame / lock details','Maße / Zarge / Schloss der Familie','Dimensions / huisserie / serrure de la famille'),technical);
          node('p',l('900 mm kanat, 895 mm kasa içi, 966 mm kasa dışı; bitmiş duvar açıklığı 986–1076 mm. 90 cm kanat, 90 cm net geçiş anlamına gelmez.','900 mm leaf, 895 mm inner frame, 966 mm outer frame; finished wall opening 986–1076 mm. A 90 cm leaf does not mean a 90 cm clear passage.','900 mm Türblatt, 895 mm Zargeninnenmaß, 966 mm Außenmaß; fertige Wandöffnung 986–1076 mm. Ein 90-cm-Türblatt bedeutet nicht 90 cm lichte Durchgangsbreite.','Vantail 900 mm, intérieur du dormant 895 mm, extérieur 966 mm ; baie finie 986–1076 mm. Un vantail de 90 cm ne signifie pas un passage libre de 90 cm.'),technical);
          node('p',mono?l('2200 mm boy proje bazında. Standart kasa boyutları: 100 / 120 / 160 / 220 mm. Pervaz çalışma payı 0–60 mm.','2200 mm height project-based. Standard frame sizes: 100 / 120 / 160 / 220 mm. Jamb adjustment 0–60 mm.','2200 mm Höhe projektbezogen. Standard-Zargenmaße: 100 / 120 / 160 / 220 mm. Verstellbereich 0–60 mm.','Hauteur 2200 mm sur projet. Dormants standard : 100 / 120 / 160 / 220 mm. Ajustement 0–60 mm.'):l('2200 / 2400 mm boy proje bazında. M-01, M-05 ve M-06 pervaz modelleri katalogda gösterilir.','2200 / 2400 mm heights project-based. M-01, M-05 and M-06 trim models shown in catalogue.','2200 / 2400 mm Höhen projektbezogen. Zierleistenmodelle M-01, M-05 und M-06 im Katalog.','Hauteurs 2200 / 2400 mm sur projet. Modèles de couvre-joints M-01, M-05 et M-06 présentés.'),technical);
          if(mono)node('p',l('Oda ve WC kilidi: sessiz veya manyetik seçenek katalogda yer alır. Kapı kolu ve cam kapı takımına dahil değildir.','Room and WC locks: silent or magnetic options are listed. Handles and glass are excluded from the door set.','Zimmer- und WC-Schlösser: leise oder magnetische Optionen aufgeführt. Griffe und Glas nicht im Türset enthalten.','Serrures chambre et WC : options silencieuses ou magnétiques. Poignées et vitrage exclus du bloc-porte.'),technical);
          node('p',l('Bu teknik tablo aile kapsamındadır; her model, renk, cam ve ölçü kombinasyonu teyit edilmelidir.','This table applies to the family; confirm each model, colour, glazing and size combination.','Diese Tabelle gilt für die Familie; jede Modell-, Farb-, Glas- und Maßkombination ist zu bestätigen.','Ce tableau concerne la famille ; chaque combinaison modèle, couleur, vitrage et dimension reste à confirmer.'),technical);
          for(const page of mono?[51,52,53,54]:[177]){
            const a=node('a',l('Katalog teknik sayfası','Catalogue technical page','Technische Katalogseite','Page technique du catalogue')+' '+page+' ↗',technical);a.href=reader+'?'+new URLSearchParams({lang,page});a.target='_blank';a.rel='noopener noreferrer';technical.append(' ');
          }
        }
        if(r.brand==='Kent Kapı'){
          const a=node('a',l('Çelik kapı / kompakt yüzey açıklaması','Steel door / compact finish description','Stahltür / Kompaktoberfläche','Porte acier / surface compacte')+' ↗',art);a.href='catalogs/turkey/kent-kapi-urban/30.jpg';a.target='_blank';a.rel='noopener noreferrer';
        }
        if(r.thickness)node('p',l('Belgelenen kanat kalınlıkları (aileye göre)','Documented leaf thicknesses (by family)','Dokumentierte Türblattdicken (je Familie)','Épaisseurs documentées (selon la famille)')+': '+r.thickness,art);
        if(r.thicknessGroups){const groupLabels={skin:l('WPC yüzeyli','WPC skin','WPC-Deckschicht','Parement WPC'),hollow:l('Boşluklu WPC','Hollow WPC','WPC-Hohlprofil','WPC creux'),assembly:l('Montajlı WPC','Assembly WPC','WPC-Montagetür','WPC assemblé')};for(const [key,mm] of r.thicknessGroups)node('p',groupLabels[key]+': '+mm,art);}
        if(r.glazed)node('p',l('Camlı / camsız katalog seçenekleri','Glazed / solid catalogue options','Katalogoptionen mit / ohne Glas','Options catalogue vitrées / pleines'),art);
        const src=node('a',l('Kaynak ve teknik bilgi','Source and technical details','Quelle und technische Angaben','Source et données techniques')+' ↗',art);
        src.href=r.reader?r.reader+'?'+new URLSearchParams({lang,page:r.page}):r.source;src.target='_blank';src.rel='noopener noreferrer';
        const photo=art.querySelector('.model-photo');if(photo){
          photo.dataset.modelInfo=info+(r.material?' · '+materialLabels[r.material]:'')+' · '+imageLabel;
          photo.dataset.modelSource=src.href;photo.dataset.modelSourceLabel=src.textContent;
        }
        if(photo&&r.colourVariants?.length){
          const names={
            pearl:l('İnci Beyaz','Pearly White','Perlweiß','Blanc nacré'),
            beige:l('Doğal Bej','Natural Beige','Naturbeige','Beige naturel'),
            silk:l('İpek Gri','Silk Gray','Seidengrau','Gris soie'),
            natural:l('Naturel Gri','Natural Gray','Naturgrau','Gris naturel')};
          const palette=node('div','',art);palette.className='wk-colour-palette';
          art.insertBefore(palette,art.querySelector('.wk-family-technical')||src);
          node('strong',l('Katalog renkleri','Catalogue colours','Katalogfarben','Couleurs du catalogue'),palette);
          const buttons=node('div','',palette);buttons.className='wk-colour-buttons';buttons.setAttribute('role','group');buttons.setAttribute('aria-label',l('Katalog görseli rengini seç','Choose catalogue image colour','Farbe des Katalogbildes wählen','Choisir la couleur de l’illustration catalogue'));
          const selected=node('p','',palette);selected.className='wk-colour-selected';selected.setAttribute('role','status');
          node('small',l('Görsel seçimi yalnız gösterim içindir. Teklif listesine model eklenir; renk ve cam ayrıca teyit edilir.','Image selection is for viewing only. The quote list stores the model; colour and glazing are confirmed separately.','Die Bildauswahl dient nur der Ansicht. Die Angebotsliste speichert das Modell; Farbe und Verglasung separat bestätigen.','Le choix de l’illustration sert à la visualisation. La sélection enregistre le modèle ; couleur et vitrage à confirmer séparément.'),palette);
          const options=[];
          function selectColour(variant){
            const label=names[variant.key];
            const image=photo.querySelector('img');
            image.src=variant.file;image.alt=r.name+' · '+label;photo.href=variant.file;
            src.href=r.reader+'?'+new URLSearchParams({lang,page:variant.page});
            photo.dataset.modelSource=src.href;photo.dataset.modelInfo=info+' · '+imageLabel+' · '+label+' · '+l('Katalog sayfası','Catalogue page','Katalogseite','Page catalogue')+' '+variant.page;
            selected.textContent=label+' · '+l('katalog sayfası','catalogue page','Katalogseite','page catalogue')+' '+variant.page;
            for(const [button,v] of options)button.setAttribute('aria-pressed',String(v.key===variant.key));
          }
          for(const variant of r.colourVariants){
            if(!Object.hasOwn(names,variant.key))continue;
            const button=node('button','',buttons);button.type='button';button.dataset.colour=variant.key;button.setAttribute('aria-pressed','false');button.setAttribute('aria-label',names[variant.key]);
            const swatch=node('img','',button);swatch.src='images/catalogue-products/variodor-mono-colours/swatch-'+variant.key+'.webp';swatch.alt='';swatch.loading='lazy';
            node('span',names[variant.key],button);options.push([button,variant]);button.onclick=()=>selectColour(variant);
          }
          const defaultVariant=r.colourVariants.find(v=>v.key===r.photoColour)||r.colourVariants[0];selectColour(defaultVariant);
        }
        if(photo&&r.codedVariants?.length){
          // Same documented door collection: one full product photo; small real-image surface swatches.
          // No secondary gallery of code-labelled door thumbnails.
          const block=node('div','',art);block.className='wk-door-finish-palette';art.insertBefore(block,src);
          node('strong',l('Yüzey seçenekleri','Finish options','Oberflächenoptionen','Options de finition'),block);
          const buttons=node('div','',block);buttons.className='wk-finish-swatches';buttons.setAttribute('role','group');buttons.setAttribute('aria-label',l('Kapı yüzeyini seç','Choose door finish','Türoberfläche auswählen','Choisir la finition de porte'));
          const options=[];let addButton=null;
          function selectCode(variant){
            selectedCode=r.brand+' '+variant.code;art.dataset.model=selectedCode;
            modelHeading.textContent=r.collection;
            if(modelCode)modelCode.textContent=l('Model','Model','Modell','Modèle')+': '+variant.code;
            const img=photo.querySelector('img');img.src=variant.file;img.alt=r.collection+' · '+variant.code;photo.href=variant.file;src.href=variant.source;
            photo.dataset.modelSource=src.href;photo.dataset.modelInfo=info+' · '+imageLabel+' · '+variant.code+' · '+l('Katalog sayfası','Catalogue page','Katalogseite','Page catalogue')+' '+variant.page;
            if(addButton)addButton.textContent=l('Teklif listesine ekle','Add to quote list','Zur Angebotsliste hinzufügen','Ajouter à la sélection');
            for(const [button,v] of options)button.setAttribute('aria-pressed',String(v.code===variant.code));
          }
          for(const [index,variant] of r.codedVariants.entries()){
            const button=node('button','',buttons);button.type='button';button.dataset.code=variant.code;button.setAttribute('aria-pressed','false');
            const label=l('Yüzey','Finish','Oberfläche','Finition')+' '+(index+1);button.setAttribute('aria-label',label);button.title=label;
            const thumb=node('span','',button);thumb.className='wk-finish-swatch';thumb.style.backgroundImage='url("'+variant.file+'")';thumb.setAttribute('aria-hidden','true');
            options.push([button,variant]);button.onclick=()=>selectCode(variant);
          }
          const q=fold(search.value),matches=q?r.codedVariants.filter(v=>fold(r.brand+' '+v.code).includes(q)):[];
          selectCode(matches.length===1?matches[0]:r.codedVariants[0]);art.onwerkarSetAddButton=b=>{addButton=b};
        }
        if(photo&&r.surfaceVariants?.length){
          const block=node('div','',art);block.className='wk-colour-palette wk-surface-variants';art.insertBefore(block,src);
          node('strong',l('Yüzey seçenekleri','Finish options','Oberflächenoptionen','Options de finition'),block);
          const buttons=node('div','',block);buttons.className='wk-colour-buttons';buttons.setAttribute('role','group');buttons.setAttribute('aria-label',l('Yüzey görselini seç','Choose finish image','Oberflächenbild auswählen','Choisir la finition'));
          const selected=node('p','',block);selected.className='wk-colour-selected';selected.setAttribute('role','status');
          node('small',l('İki katalog kaydı aynı PKS 012 kodunu taşır. Yüzey seçimi görseldir; teklif listesi model kodunu kaydeder. Üreticiden ayrı referans ve yüzey teyidi alınır.','Both catalogue entries use PKS 012. Finish selection is visual; the quote list records the model code. Confirm distinct references and finish with manufacturer.','Beide Katalogeinträge tragen PKS 012. Die Oberflächenauswahl ist visuell; die Angebotsliste speichert den Modellcode. Separate Referenz und Oberfläche beim Hersteller bestätigen.','Les deux entrées catalogue portent PKS 012. Le choix de finition est visuel ; la sélection enregistre le code modèle. Référence et finition à confirmer auprès du fabricant.'),block);
          const options=[];
          function selectSurface(variant){
            const image=photo.querySelector('img');image.src=variant.file;image.alt=r.name+' · '+types[variant.type];photo.href=variant.file;src.href=variant.source;
            photo.dataset.modelSource=src.href;photo.dataset.modelInfo=info+' · '+imageLabel+' · '+types[variant.type];
            selected.textContent=types[variant.type]+' · '+l('katalog sayfası','catalogue page','Katalogseite','page catalogue')+' '+variant.page;
            for(const [button,v] of options)button.setAttribute('aria-pressed',String(v.type===variant.type));
          }
          for(const variant of r.surfaceVariants){
            const button=node('button','',buttons);button.type='button';button.dataset.surface=variant.type;button.setAttribute('aria-pressed','false');button.setAttribute('aria-label',types[variant.type]);
            const thumb=node('span','',button);thumb.className='wk-finish-swatch';thumb.style.backgroundImage='url("'+variant.file+'")';thumb.setAttribute('aria-hidden','true');node('span',types[variant.type],button);options.push([button,variant]);button.onclick=()=>selectSurface(variant);
          }
          selectSurface(r.surfaceVariants.find(v=>v.type===type?.value)||r.surfaceVariants[0]);
        }
        // All documented colour options are rendered automatically; no unverified product image substitution.
        if(r.profileFinishes){
          const block=node('div','',art);block.className='wk-colour-palette';art.insertBefore(block,src);
          node('strong',l('Profil renkleri','Profile colours','Profilfarben','Couleurs des profilés'),block);
          const status=node('p',l('Renk seçin','Choose a colour','Farbe wählen','Choisissez une couleur'),block);status.className='wk-colour-selected';status.setAttribute('role','status');const options=[];
          function group(parent,values){const buttons=node('div','',parent);buttons.className='wk-colour-buttons';buttons.setAttribute('role','group');for(const v of values){const b=node('button','',buttons);b.type='button';b.dataset.finish=v.id;b.setAttribute('aria-pressed','false');const chip=node('span','',b);chip.className='wk-approx-swatch';chip.style.backgroundColor=v.hex;chip.setAttribute('aria-hidden','true');const label=v.labels[i]+(v.code?' · '+v.code:'');node('span',label,b);options.push(b);b.onclick=()=>{for(const o of options)o.setAttribute('aria-pressed',String(o===b));status.textContent=label}}}
          node('small',l('Gövde renkleri','Base colours','Grundfarben','Couleurs de base'),block);group(block,r.profileFinishes.base);
          const more=node('details','',block);node('summary',l('19 laminasyon rengini gör','View 19 laminate colours','19 Dekorfarben ansehen','Voir les 19 décors'),more);group(more,r.profileFinishes.laminate);
          node('small',l('Temsili renkler; ana görsel değişmez. Seri uyumu ve gerçek numune teyit edilmelidir. Seçim görsel inceleme içindir.','Illustrative colours; the main image stays unchanged. Confirm series compatibility and physical sample. Selection is for viewing.','Ungefähre Farben; Hauptbild unverändert. Modelleignung und Originalmuster bestätigen. Auswahl dient der Ansicht.','Couleurs indicatives ; image inchangée. Compatibilité et échantillon à confirmer. Choix pour visualisation.'),block);
        }else if(r.projectFinishRange){
          const block=node('div','',art);block.className='wk-colour-palette';art.insertBefore(block,src);node('strong',l('Renk / yüzey seçenekleri','Colour / finish options','Farb- / Oberflächenoptionen','Options couleur / finition'),block);
          node('p',l('RAL renkleri, elektrostatik boya ve eloksal · üretici proje bazında teyit eder.','RAL colours, powder coating and anodising · confirm for the project.','RAL-Farben, Pulverbeschichtung und Eloxal · projektbezogen bestätigen.','Couleurs RAL, thermolaquage et anodisation · confirmation par projet.'),block);
          node('small',l('Seriye özel renk numuneleri henüz doğrulanmadı.','Series-specific swatches not yet verified.','Serienspezifische Muster noch nicht bestätigt.','Échantillons de la série non vérifiés.'),block);
        }else if(r.material){const block=node('div','',art);block.className='wk-colour-palette';art.insertBefore(block,src);node('strong',l('Renk / yüzey','Colour / finish','Farbe / Oberfläche','Couleur / finition'),block);node('small',l('Bu serinin renk kartelası henüz doğrulanmadı.','The colour chart for this series is not yet verified.','Farbkarte dieser Serie noch nicht bestätigt.','Nuancier de cette série non vérifié.'),block);}
        if(r.manufacturerSource){const manufacturer=node('a',l('Üretici doğrulaması','Manufacturer verification','Herstellerangabe','Source fabricant')+' ↗',art);manufacturer.href=r.manufacturerSource;manufacturer.target='_blank';manufacturer.rel='noopener noreferrer';}
        const add=node('button',l('Teklif listesine ekle','Add to quote list','Zur Angebotsliste hinzufügen','Ajouter à la sélection'),art);
        add.type='button';add.className='showroom-add';art.onwerkarSetAddButton?.(add);add.onclick=()=>{document.getElementById('quote-list')?.onwerkaradd?.(product+':'+selectedCode);add.textContent=l('Listeye eklendi','Added to list','Zur Liste hinzugefügt','Ajouté à la sélection')};
      }
    }
    brand.onchange=search.oninput=render;if(type)type.onchange=render;render();
    panel.dataset.lang=lang;reveal(panel);
  }
  async function showSpecs(lang,i){
    const panel=document.getElementById('specs');
    if(!panel||!models[product])return;
    if(Array.isArray(showroom[product])){
      if(panel.dataset.lang!==lang){
        categoryCards(panel,lang,i);
        if(product==='windows'&&window.WKPublication.visible('enderpen')){
          source??=fetch('showroom.html?v=8').then(async response=>{if(!response.ok)throw Error(response.status);return new DOMParser().parseFromString(await response.text(),'text/html')});
          const doc=await source;
          if(document.documentElement.lang!==lang||panel.dataset.lang!==lang)return;
          const root=lang==='tr'?doc:doc.getElementById('lang-'+lang).content;
          const table=root.querySelector('#pencereler table')?.cloneNode(true);
          if(table){table.classList.add('wk-window-comparison');panel.append(table);}
        }
      }return;
    }
    if(range){
      if(panel.dataset.lang!==lang)rangeCards(panel,lang,i);
      return;
    }
    source??=fetch('showroom.html?v=8').then(async response=>{
      if(!response.ok)throw Error(response.status);
      return new DOMParser().parseFromString(await response.text(),'text/html');
    });
    const doc=await source;
    if(document.documentElement.lang!==lang||panel.dataset.lang===lang)return;
    const root=lang==='tr'?doc:doc.getElementById('lang-'+lang).content;
    const doors=product==='doors';
    const content=root.querySelector(doors?'#urun':'#pencereler').cloneNode(true);
    content.querySelectorAll('article p').forEach(el=>el.remove());
    content.querySelector('.grid')?.classList.replace('grid','spec-cards');
    content.querySelector('h2').textContent=doors?
      ['Kapı modelleri','Door models','Türmodelle','Modèles de portes'][i]:
      content.querySelector('caption').textContent;
    content.querySelector('caption')?.remove();
    const actions=document.createElement('div');
    actions.className='spec-actions';
    const heading=document.createElement('h3');
    heading.textContent=['Model için teklif iste','Request a model quote','Angebot für ein Modell anfragen','Demander un devis par modèle'][i];
    actions.append(heading);
    for(const model of models[product]){
      const a=document.createElement('a');
      a.href='contact.html?'+new URLSearchParams({product,lang,model})+'#quoteForm';
      a.textContent=model+' →';
      actions.append(a);
    }
    panel.replaceChildren(content,actions);
    panel.dataset.lang=lang;
    reveal(panel);
  }
  function update(){
    const lang=document.documentElement.lang;
    const i=languages.indexOf(lang);
    if(i<0)return;
    const field=document.querySelector('#quoteForm #message');
    if(field && basket.size){
      if(!field.value)field.value=listLabels[i][0]+'\n'+[...basket].map(id=>'• '+label(id,i)).join('\n')+'\n';
      const online=document.getElementById('onlineForm');
      if(online?.getAttribute('href')){
        const url=new URL(online.href);
        url.searchParams.set('basket',[...basket].join('|'));
        online.href=url.href;
        // The separately deployed online-form site may have an older catalogue.
        // Do not claim that every chosen code was carried over to that site.
        if(!document.getElementById('quote-basket-transfer')){
          const selectedText=listLabels[i][0]+'\n'+[...basket].map(id=>'• '+label(id,i)).join('\n')+'\n';
          const box=document.createElement('div');box.id='quote-basket-transfer';box.style.margin='12px 0';
          const note=document.createElement('p');note.className='small';note.textContent=[
            'Çevrimiçi formda ürün kodlarının tamamının göründüğünü kontrol edin. Eksikse listeyi kopyalayıp mesaj alanına yapıştırın.',
            'Check that all product codes appear in the online form. If any are missing, copy the list and paste it into the message field.',
            'Prüfen Sie, ob alle Produktcodes im Online-Formular erscheinen. Falls etwas fehlt, kopieren Sie die Liste in das Nachrichtenfeld.',
            'Vérifiez que tous les codes produits figurent dans le formulaire en ligne. Si nécessaire, copiez la liste dans le champ message.'
          ][i];
          const copy=document.createElement('button');copy.type='button';copy.className='btn';copy.textContent=['Ürün listesini kopyala','Copy product list','Produktliste kopieren','Copier la liste de produits'][i];
          const status=document.createElement('p');status.className='small';status.setAttribute('role','status');
          copy.onclick=async()=>{try{await navigator.clipboard.writeText(selectedText);status.textContent=['Liste kopyalandı','List copied','Liste kopiert','Liste copiée'][i];}
            catch{field.focus();field.select();status.textContent=['Listeyi mesaj alanından elle kopyalayın.','Copy the list manually from the message field.','Kopieren Sie die Liste manuell aus dem Nachrichtenfeld.','Copiez manuellement la liste depuis le champ message.'][i];}};
          box.append(note,copy,status);online.after(box);
        }
      }
      return;
    }
    if(!Object.hasOwn(names,product))return;
    const model=params.get('model');
    const name=names[product][i]+(models[product]?.includes(model)?' — '+model:'');
    const message=document.querySelector('#quoteForm #message');
    if(message){
      if(!message.value)message.value=['Teklif istediğim ürün','Product for quotation','Angebotsanfrage für','Demande de devis pour'][i]+': '+name+'\n';
      return;
    }
    const title=document.getElementById('productTitle');
    if(!title)return;
    initList(lang,i);
    showSpecs(lang,i).catch(error=>console.warn('Showroom unavailable',error));
    document.title=name+' | WERKAR';
    document.querySelector('meta[name="description"]').content=name+' — '+document.getElementById('productDesc').textContent;
    document.querySelectorAll('#quoteBtn,#quoteBtn2,.wk-mobile-quote,header a.btn[href^="contact.html"]').forEach(a=>{
      a.href='contact.html?product='+product+'&lang='+lang+'#quoteForm';
    });
    const guide=document.getElementById('productGuide');
    const doors=product==='doors';
    if(guide&&(doors||product==='windows')){
      guide.hidden=false;
      guide.style.display="inline-block";
      guide.style.maxWidth="100%";
      guide.style.lineHeight="1.5";
      guide.textContent=(doors?['Kapı modellerini incele','Explore door models','Türmodelle ansehen','Voir les portes']:
        ['PVC profilleri karşılaştır','Compare PVC profiles','PVC-Profile vergleichen','Comparer les profilés PVC'])[i]+' →';
      guide.href='product-detail.html?lang='+lang+'&product='+product+'#specs';
    }
  }
  window.addEventListener('load',update);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>queueMicrotask(update),{once:true});else queueMicrotask(update);
  window.addEventListener('werkar:languagechange',()=>queueMicrotask(update));
})();
