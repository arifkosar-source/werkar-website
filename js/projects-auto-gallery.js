(async function(){await window.WKPublication.ready;
  'use strict';
  const projects=(Array.isArray(window.WERKAR_PROJECTS)?window.WERKAR_PROJECTS:[]).filter(r=>window.WKPublication.visiblePath('images/projects/'+r.category+'/'+r.file)&&window.WKPublication.isModelVisible(r.titleEn));
  const filters=document.getElementById('projectFilters');
  const gallery=document.getElementById('projectGallery');
  const labels={
    en:['Project','Request a quote','Project reference'],
    tr:['Proje','Teklif iste','Proje referansı'],
    de:['Projekt','Angebot anfordern','Projektreferenz'],
    fr:['Projet','Demander un devis','Référence du projet']
  };
  const french={
    windows:'Fenêtres et vitrages',
    'sliding-folding':'Systèmes coulissants et pliants',
    'stairs-railings':'Garde-corps en verre',
    'winter-gardens':'Jardins d’hiver',
    'office-partitions':'Cloisons de bureau',
    'aluminium-fences-garden':'Clôtures et jardins en aluminium'
  };
  // Keep references stable when the gallery is reordered.
  function reference(item){
    let hash=2166136261;
    for(const char of item.category+'/'+item.file){
      hash=Math.imul(hash^char.codePointAt(0),16777619);
    }
    return 'WK-'+(hash>>>0).toString(16).toUpperCase().padStart(8,'0');
  }
  function encodedPath(item){
    return ('images/projects/'+item.category+'/'+item.file).split('/').map(encodeURIComponent).join('/');
  }
  if(!filters||!gallery){
    const ref=new URLSearchParams(location.search).get('project');
    const item=ref&&projects.find(project=>reference(project)===ref);
    const message=document.getElementById('message');
    if(item&&message&&!message.value){
      const lang=window.werkarRequestedLanguage||document.documentElement.lang;
      const image=new URL(encodedPath(item),location.href);
      message.value=(labels[lang]||labels.en)[2]+': '+ref+' — '+item.categoryEn+'\n'+image.href+'\n';
    }
    return;
  }
  const text={
    fr:{all:'Tous les projets',empty:'Les photos seront affichées ici dès leur ajout.'},
    en:{all:'All Projects',empty:'Project photos will appear here as they are added.'},
    tr:{all:'Tüm Projeler',empty:'Proje fotoğrafları eklendikçe burada görünecek.'},
    de:{all:'Alle Projekte',empty:'Projektfotos erscheinen hier, sobald sie hinzugefügt wurden.'}
  };
  const language=()=>window.werkarRequestedLanguage==='fr'?'fr':document.documentElement.lang.toLowerCase().startsWith('tr')?'tr':document.documentElement.lang.toLowerCase().startsWith('de')?'de':'en';
  const escape=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const categories=[...new Map(projects.map(item=>[item.category,{id:item.category,en:item.categoryEn,tr:item.categoryTr,de:item.categoryDe,fr:french[item.product]}])).values()];
  const requested=new URLSearchParams(location.search).get('category');
  let active=categories.some(c=>c.id===requested)?requested:'all';
  function renderFilters(){
    const lang=language();
    const items=[{id:'all',label:text[lang].all,count:projects.length},...categories.map(category=>({id:category.id,label:category[lang]||category.en,count:projects.filter(project=>project.category===category.id).length}))].filter(item=>item.count>0||item.id==='all');
    filters.innerHTML=items.map(item=>'<button class="filter'+(active===item.id?' active':'')+'" type="button" data-filter="'+escape(item.id)+'" aria-pressed="'+(active===item.id)+'">'+escape(item.label)+'<span class="filter-count">'+item.count+'</span></button>').join('');
    filters.setAttribute('aria-label',lang==='fr'?'Catégories de projets':lang==='tr'?'Proje kategorileri':lang==='de'?'Projektkategorien':'Project categories');
  }
  function renderCards(){
    const lang=language();
    const items=active==='all'?projects:projects.filter(item=>item.category===active);
    gallery.innerHTML=items.length?items.map(item=>{
      const src=encodedPath(item);
      const languageKey=lang==='tr'?'Tr':lang==='de'?'De':'En';
      const ref=reference(item);
      const name=item['title'+languageKey];
      const title=lang!=='fr'&&name&&name.length<65?name:labels[lang][0];
      const category=(lang==='fr'?french[item.product]:item['category'+languageKey])||item.categoryEn;
      const quote='contact.html?project='+ref+'&lang='+lang+'#message';
      const alt='WERKAR — '+category+' — '+title;
      const href=item.product?'product-detail.html?product='+encodeURIComponent(item.product)+'&lang='+lang:src;
      return '<article class="project-tile" data-category="'+escape(item.category)+'"><a href="'+escape(href)+'"'+(item.product?'':' target="_blank" rel="noopener noreferrer"')+' aria-label="'+escape(title+' — '+category)+'"><img src="'+escape(src)+'" alt="'+escape(alt)+'" loading="lazy" decoding="async"><div class="project-tile-info"><strong>'+escape(title)+'</strong><small>'+escape(category)+' · '+ref+'</small></div></a><a class="project-quote" href="'+escape(quote)+'" aria-label="'+labels[lang][1]+' — '+ref+'">'+labels[lang][1]+' →</a></article>';
    }).join(''):'<p class="project-gallery-empty">'+escape(text[lang].empty)+'</p>';
  }
  function select(id){
    active=id;
    const url=new URL(location.href);
    if(id==='all')url.searchParams.delete('category');
    else url.searchParams.set('category',id);
    history.replaceState(null,'',url);
    renderFilters();
    filters.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    gallery.classList.add('is-changing');window.setTimeout(()=>{renderCards();gallery.classList.remove('is-changing')},100)}
  filters.addEventListener('click',event=>{const button=event.target.closest('[data-filter]');if(button)select(button.dataset.filter)});
  ['en','tr','de','enBtn','trBtn','deBtn'].forEach(id=>{const button=document.getElementById(id);if(button)button.addEventListener('click',()=>window.setTimeout(()=>{renderFilters();renderCards()},0))});
  window.addEventListener('werkar:languagechange',()=>{renderFilters();renderCards()});
  renderFilters();
  renderCards();
})();