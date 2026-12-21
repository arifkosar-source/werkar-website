(()=>{
  const query=document.querySelector('#system-query');
  const cards=[...document.querySelectorAll('#urunler .category')];
  if(!query||!cards.length)return;
  const count=document.querySelector('#system-count');
  const empty=document.querySelector('.systems-empty');
  const normalize=value=>value.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i').replaceAll('ß','ss').trim();
  const modelNames={
    doors:['PEKSAN PKS 002','Kent Kapı URB DV 1001'],
    windows:['Enderpen Highline Classic','Enderpen Klasline Classic'],
    'sliding-folding':['Kleidco Panorama','Kleidco Smart Slide'],
    facades:['Kleidco USG 80','Kleidco FS 60']
  };
  const compact=value=>normalize(value).replace(/[\s-]/g,'');
  const details=cards.map(card=>{
    const caption=card.querySelector('p');
    const key=new URL(card.href).searchParams.get('product');
    const image=card.querySelector('img');
    return {image,key,initial:image.getAttribute('src'),caption,original:caption.textContent,models:modelNames[key]||[]};
  });
  const kleidco='catalogs/turkey/kleidco/WERKAR_Kleidco_2026-mobile/';
  const enderpen='catalogs/turkey/enderpen/WERKAR_Enderpen_2027-mobile/';
  const images={
    doors:['catalogs/turkey/peksan/index-mobile/3.jpg','catalogs/turkey/kent-kapi-urban/2.jpg'],
    windows:[enderpen+'6.jpg',enderpen+'12.jpg'],
    'sliding-folding':[kleidco+'28.webp',kleidco+'33.webp'],
    facades:[kleidco+'54.webp',kleidco+'56.webp']
  };
  const aliases={
    doors:'PEKSAN PKS 002 Kent Kapı URB DV 1001 Diva',
    windows:'Enderpen Highline Classic Klasline Classic PVC',
    'sliding-folding':'Kleidco Panorama Smart Slide',
    facades:'Kleidco USG 80 FS 60',
    'bioclimatic-pergolas':'biyoklimatik bioklimatik bioclimatic bioklimatisch bioclimatique',
    'winter-gardens':'kış bahçesi winter garden Wintergarten jardin hiver',
    'glass-aluminum':'aluminium alüminyum',
    'renovation-custom':'tadilat yenileme rénovation Renovierung'
  };
  const index=cards.map(card=>{
    const key=new URL(card.href).searchParams.get('product');
    const text=normalize([card.querySelector('h2').textContent,card.querySelector('p').textContent,key,aliases[key]].join(' '));
    return text+' '+text.replace(/[\s-]/g,'');
  });
  const filters=document.querySelector('.system-filters');
  const groups=cards.map(card=>{
    const product=new URL(card.href).searchParams.get('product');
    if(['doors','windows','sliding-folding'].includes(product))return 'openings';
    if(['glass-aluminum','shower-interior-glass','stairs-railings','office-partitions'].includes(product))return 'indoor';
    return ['renovation-custom','installation'].includes(product)?'custom':'outdoor';
  });
  let group='all';
  function selectGroup(value){
    group=value;
    filters?.querySelectorAll('button').forEach(button=>{
      button.setAttribute('aria-pressed',String(button.dataset.group===group));
    });
    filter();
  }
  if(filters){
    filters.hidden=false;
    filters.addEventListener('click',event=>{
      const button=event.target.closest('button[data-group]');
      if(button)selectGroup(button.dataset.group);
    });
  }
  function filter(){
    const code=compact(query.value);
    const words=normalize(query.value).split(/\s+/);
    let matches=0;
    cards.forEach((card,i)=>{
      card.hidden=(group!=="all" && groups[i]!==group)||!words.every(word=>index[i].includes(word));
      const {image,key,initial,caption,original,models}=details[i];
      const candidates=code.length>=3?models.filter(name=>compact(name).includes(code)):[];
      const hit=candidates.length===1 && candidates[0];
      const src=hit?images[key][models.indexOf(hit)]:initial;
      if(image.getAttribute('src')!==src){
        image.src=src;
        image.style.objectPosition=!hit?'':key==='doors'?(models.indexOf(hit)?'center 33%':'12% center'):key==='windows'?'center':'right center';
      }
      const label=hit||original;
      if(caption.textContent!==label)caption.textContent=label;
      const target=hit?'#specs':'';
      if(card.hash!==target)card.hash=target;
      if(!card.hidden)matches++;
    });
    count.textContent=matches+' / '+cards.length;
    empty.hidden=matches!==0;
  }
  query.closest('label').hidden=false;
  query.addEventListener('input',filter);
  empty.querySelector('button').onclick=()=>{query.value='';selectGroup('all');query.focus()};
  window.addEventListener('pageshow',filter);
  filter();
})();

(()=>{
  const switcher=document.querySelector('.feature-switch');
  if(!switcher)return;
  const hero=switcher.closest('.hero');
  const items=[...switcher.querySelectorAll('a[data-photo]')];
  let selected=0, pending=0;
  async function move(step){
    pending=(pending+step+items.length)%items.length;
    const target=pending;
    const photo=new Image();
    photo.src=items[target].dataset.photo;
    try{await photo.decode()}catch{
      if(pending===target)pending=selected;
      return;
    }
    if(pending!==target)return;
    hero.style.setProperty('--featured','url("'+photo.src+'")');
    const refocus=document.activeElement===items[selected];
    items[selected].hidden=true;
    items[target].hidden=false;
    if(refocus)items[target].focus({preventScroll:true});
    selected=target;
  }
  switcher.querySelectorAll('button').forEach((button,index)=>{
    button.hidden=false;
    button.addEventListener('click',()=>move(index?1:-1));
  });
  switcher.addEventListener('keydown',event=>{
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();
      move(event.key==='ArrowLeft'?-1:1);
    }
  });
})();
