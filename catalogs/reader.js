(()=>{
  const labels={
    en:['Previous page','Page','Next page','Zoom out','Zoom in','Full screen','Download PDF','Catalogues'],
    tr:['Önceki sayfa','Sayfa','Sonraki sayfa','Uzaklaştır','Yakınlaştır','Tam ekran','PDF indir','Kataloglar'],
    fr:['Page précédente','Page','Page suivante','Réduire','Agrandir','Plein écran','Télécharger le PDF','Catalogues'],
    de:['Vorherige Seite','Seite','Nächste Seite','Verkleinern','Vergrößern','Vollbild','PDF herunterladen','Kataloge']
  };
  const requested=new URLSearchParams(location.search).get('lang');
  const lang=Object.hasOwn(labels,requested)?requested:'en';
  document.documentElement.lang=lang;
  const el=id=>document.getElementById(id);
  ['prev','num','next','minus','plus','full','pdf','back'].forEach((id,i)=>{
    el(id).title=labels[lang][i];
    el(id).setAttribute('aria-label',labels[lang][i]);
  });
  el('back').href+='?lang='+lang;
  const page=el('page'),view=page.parentElement,number=el('num');
  const count=Number(number.max);
  let current=1, zoom=1;
  function resize(value=zoom){
    zoom=Math.max(1,Math.min(6,value));
    el('minus').disabled=zoom===1;
    el('plus').disabled=zoom===6;
    if(!page.naturalWidth)return;
    const fit=Math.min(view.clientWidth,view.clientHeight*page.naturalWidth/page.naturalHeight);
    page.style.width=fit*zoom+'px';
    page.style.cursor=zoom===1?'zoom-in':'zoom-out';
  }
  function show(n){
    current=Math.min(count,Math.max(1,Math.round(n)||1));
    number.value=current;
    el('prev').disabled=current===1;
    el('next').disabled=current===count;
    page.alt=document.title+' · '+labels[lang][1]+' '+current;
    page.src=current+'.'+document.body.dataset.format;
    view.scrollTo(0,0);
  }
  page.onload=()=>resize();
  page.onclick=()=>resize(zoom===1?2:1);
  new ResizeObserver(()=>resize()).observe(view);
  el('next').onclick=()=>show(current+1);
  el('prev').onclick=()=>show(current-1);
  el('plus').onclick=()=>resize(zoom*1.5);
  el('minus').onclick=()=>resize(zoom/1.5);
  number.onchange=()=>show(number.valueAsNumber);
  if(!document.fullscreenEnabled)el('full').hidden=true;
  el('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
  document.addEventListener('keydown',e=>{
    if(e.target===number){if(e.key==='Enter')number.blur();return;}
    if(e.key==='ArrowRight')show(current+1);
    if(e.key==='ArrowLeft')show(current-1);
  });
  let start;
  view.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;});
  view.addEventListener('touchend',e=>{
    if(!start||zoom!==1)return;
    const dx=e.changedTouches[0].clientX-start.clientX;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-start.clientY))show(current-Math.sign(dx));
    start=null;
  });
  show(1);
})();
