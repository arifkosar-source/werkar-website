(()=>{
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
  if(!Object.hasOwn(names,product)||params.has('project'))return;
  const languages=['tr','en','de','fr'];
  const models={
    doors:['PEKSAN PKS 002','Kent Kapı URB DV 1001'],
    windows:['Highline Classic','Klasline Classic']
  };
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
  const range=Object.hasOwn(ranges,product)?ranges[product]:null;
  if(range)models[product]=range.map(row=>row[0]).filter(Boolean);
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
  async function showSpecs(lang,i){
    const panel=document.getElementById('specs');
    if(!panel||!models[product])return;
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
    const model=params.get('model');
    const name=names[product][i]+(models[product]?.includes(model)?' — '+model:'');
    const message=document.querySelector('#quoteForm #message');
    if(message){
      if(!message.value)message.value=['Teklif istediğim ürün','Product for quotation','Angebotsanfrage für','Demande de devis pour'][i]+': '+name+'\n';
      return;
    }
    const title=document.getElementById('productTitle');
    if(!title)return;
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
      guide.href='showroom.html?lang='+lang+(doors?'#kapilar':'#pencereler');
    }
  }
  window.addEventListener('load',update);
  document.addEventListener('DOMContentLoaded',()=>queueMicrotask(update));
  window.addEventListener('werkar:languagechange',()=>queueMicrotask(update));
})();
