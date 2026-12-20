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
  let source;
  async function showSpecs(lang,i){
    const panel=document.getElementById('specs');
    if(!panel||!models[product])return;
    source??=fetch('showroom.html').then(async response=>{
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
      ['İç kapı modelleri','Interior door models','Innentürmodelle','Portes intérieures'][i]:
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
    panel.hidden=false;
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
