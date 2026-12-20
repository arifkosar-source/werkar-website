(()=>{
  const query=document.querySelector('#system-query');
  const cards=[...document.querySelectorAll('#urunler .category')];
  if(!query||!cards.length)return;
  const count=document.querySelector('#system-count');
  const empty=document.querySelector('.systems-empty');
  const normalize=value=>value.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i').replaceAll('ß','ss').trim();
  const index=cards.map(card=>normalize(card.textContent+' '+new URL(card.href).searchParams.get('product')));
  const filters=document.querySelector('.system-filters');
  const groups=cards.map(card=>{
    const product=new URL(card.href).searchParams.get('product');
    if(['doors','windows','sliding-folding'].includes(product))return 'openings';
    return product==='renovation-custom'?'custom':'outdoor';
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
    const words=normalize(query.value).split(/\s+/);
    let matches=0;
    cards.forEach((card,i)=>{
      card.hidden=(group!=="all" && groups[i]!==group)||!words.every(word=>index[i].includes(word));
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
