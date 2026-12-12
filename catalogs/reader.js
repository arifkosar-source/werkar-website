(()=>{
  const labels={
    en:['Previous page','Page','Next page','Zoom out','Zoom in','Full screen','Download PDF','Catalogues'],
    tr:['Önceki sayfa','Sayfa','Sonraki sayfa','Uzaklaştır','Yakınlaştır','Tam ekran','PDF indir','Kataloglar'],
    fr:['Page précédente','Page','Page suivante','Réduire','Agrandir','Plein écran','Télécharger le PDF','Catalogues'],
    de:['Vorherige Seite','Seite','Nächste Seite','Verkleinern','Vergrößern','Vollbild','PDF herunterladen','Kataloge']
  };
  const requested=new URLSearchParams(location.search).get('lang');
  const lang=Object.prototype.hasOwnProperty.call(labels,requested)?requested:'en';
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
    view.classList.toggle('zoomed',zoom>1);
    if(!page.naturalWidth)return;
    const fit=Math.min(view.clientWidth,view.clientHeight*page.naturalWidth/page.naturalHeight);
    page.style.width=fit*zoom+'px';
    if(zoom===1)view.scrollTo(0,0);
  }
  function show(n){
    const previous=current;
    current=Math.min(count,Math.max(1,Math.round(n)||1));
    number.value=current;
    el('prev').disabled=current===1;
    el('next').disabled=current===count;
    page.alt=document.title+' · '+labels[lang][1]+' '+current;
    if(previous!==current){
      hint.textContent=guide[lang];
      page.src=sources[current-1]||external(current);
      animate('perspective(1200px) rotateY('+(current>previous?-58:58)+'deg)');
    }
    resize(1);
    view.scrollTo(0,0);
  }
  page.onload=()=>{hint.textContent=guide[lang];resize();};

  if(window.ResizeObserver)new ResizeObserver(()=>resize()).observe(view);
  else window.addEventListener('resize',()=>resize());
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
  const hint=el('hint');
  const guide={
    tr:'Sayfayı çevirmek için sağa veya sola sürükleyin. Büyütmek için ortaya dokunun.',
    en:'Swipe or drag to turn pages. Tap the centre to zoom.',
    fr:'Faites glisser pour tourner la page. Touchez le centre pour agrandir.',
    de:'Zum Blättern wischen oder ziehen. Zum Vergrößern in die Mitte tippen.'
  };
  hint.textContent=guide[lang];
  // Controls are ready before the rest of the embedded pages arrive.
  const sources=[page.getAttribute('src')];
  const external=n=>n+'.'+document.body.dataset.format;
  document.addEventListener('DOMContentLoaded',()=>{
    const sheets=el('sheets');
    if(!sheets)return;
    try{
      sources.push(...JSON.parse(sheets.textContent));
      sheets.remove();
      if(page.complete&&!page.naturalWidth&&sources[current-1])page.src=sources[current-1];
    }catch{
      // An interrupted stream can still use the individual page files.
    }
  },{once:true});
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  page.draggable=false;
  let motion;
  function animate(from){
    if(reduced.matches||!page.animate)return;
    motion?.cancel();
    motion=page.animate([{transform:from},{transform:'none'}],{duration:320,easing:'ease-out'});
  }
  let start=null;
  function release(){
    start=null;
    view.classList.remove('dragging');
    page.style.transform='';
  }
  view.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0){release();return;}
    motion?.cancel();
    start={x:e.clientX,y:e.clientY,id:e.pointerId,left:view.scrollLeft,top:view.scrollTop};
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove',e=>{
    if(!start||start.id!==e.pointerId)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(Math.hypot(dx,dy)<6)return;
    start.moved=true;
    if(zoom>1){
      if(e.pointerType==='mouse')view.scrollTo(start.left-dx,start.top-dy);
      return;
    }
    if(Math.abs(dx)<Math.abs(dy))return;
    view.classList.add('dragging');
    const offset=Math.max(-1,Math.min(1,dx/view.clientWidth));
    page.style.transform='perspective(1200px) translateX('+offset*30+'%) rotateY('+offset*45+'deg)';
  });
  view.addEventListener('pointercancel',release);
  view.addEventListener('lostpointercapture',release);
  view.addEventListener('pointerup',e=>{
    if(!start||start.id!==e.pointerId)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    const tap=!start.moved&&Math.hypot(dx,dy)<6;
    const from=page.style.transform;
    release();
    if(zoom>1){if(tap)resize(1);return;}
    const x=(e.clientX-view.getBoundingClientRect().left)/view.clientWidth;
    let step=0;
    if(Math.abs(dx)>Math.min(55,view.clientWidth*.1)&&Math.abs(dx)>Math.abs(dy))step=-Math.sign(dx);
    else if(tap){
      if(x<.24)step=-1;
      else if(x>.76)step=1;
      else {resize(2.5);return;}
    }
    if(step&&current+step>=1&&current+step<=count)show(current+step);
    else if(from)animate(from);
  });
  page.onerror=()=>{
    const fallback=el('pdf').cloneNode(true);
    fallback.removeAttribute('id');
    fallback.textContent=labels[lang][6];
    hint.replaceChildren(fallback);
    if(page.getAttribute('src').startsWith('data:')){
      sources[current-1]=null;
      page.src=external(current);
    }else if(sources[current-1]){
      page.src=sources[current-1];
    }
  };
  show(1);
})();
