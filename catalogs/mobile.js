(()=>{
  const $=id=>document.getElementById(id);
  const strings={
    tr:['Kataloglar','Önceki','Sonraki','Sayfa','Büyüt','Küçült','Tam ekran','Sola ve sağa kaydırın · Büyütmek için ortaya dokunun','Klasik görünüm','Sayfayı aç','Dilinizi seçin'],
    en:['Catalogues','Previous','Next','Page','Zoom in','Zoom out','Full screen','Swipe left or right · Tap the centre to zoom','Classic view','Open page','Language'],
    de:['Kataloge','Zurück','Weiter','Seite','Vergrößern','Verkleinern','Vollbild','Zum Blättern wischen · Zum Zoomen mittig tippen','Klassische Ansicht','Seite öffnen','Sprache'],
    fr:['Catalogues','Précédente','Suivante','Page','Agrandir','Réduire','Plein écran','Balayez pour tourner · Touchez le centre pour agrandir','Vue classique','Ouvrir la page','Langue']
  };
  const query=new URLSearchParams(location.search);
  const lang=Object.keys(strings).includes(query.get('lang'))?query.get('lang'):'en';
  const t=strings[lang],strip=$('strip'),slides=[...strip.children],num=$('num');
  document.documentElement.lang=lang;
  $('lang').value=lang;
  $('lang').setAttribute('aria-label',t[10]);
  $('lang').onchange=()=>{query.set('lang',$('lang').value);location.search=query;};
  $('back').href+='?lang='+lang;
  $('classic').href+='&lang='+lang;
  $('classic').textContent=t[8];
  $('hint').textContent=t[7];
  ['back','prev','next','num','plus','minus','full'].forEach((id,i)=>$(id).setAttribute('aria-label',t[i]));
  let index=0,zoom=1;
  slides.forEach((slide,i)=>{
    const image=slide.firstElementChild;
    image.alt=t[3]+' '+(i+1);
    function failed(){
      if(slide.querySelector('a'))return;
      const link=document.createElement('a');
      link.href=image.src;
      link.textContent=t[9]+' '+(i+1);
      slide.append(link);
    }
    image.onerror=failed;
    if(image.complete&&!image.naturalWidth)failed();
  });
  function sync(){
    if(!strip.clientWidth)return;
    index=Math.max(0,Math.min(slides.length-1,Math.round(strip.scrollLeft/strip.clientWidth)));
    if($("page")!==slides[index].firstElementChild){$("page")?.removeAttribute("id");slides[index].firstElementChild.id="page";}
    num.value=index+1;
    $('prev').disabled=index===0;
    $('next').disabled=index===slides.length-1;
    slides[index+1]?.firstElementChild.setAttribute('loading','eager');
  }
  function magnify(value){
    const slide=slides[index],image=slide.firstElementChild;
    zoom=Math.max(1,Math.min(5,value));
    strip.classList.toggle('zoomed',zoom>1);
    $('minus').disabled=zoom===1;
    $('plus').disabled=zoom===5;
    image.removeAttribute('style');
    if(zoom>1&&image.naturalWidth){
      const fit=Math.min(strip.clientWidth/image.naturalWidth,strip.clientHeight/image.naturalHeight);
      image.style.width=fit*image.naturalWidth*zoom+'px';
      image.style.height=fit*image.naturalHeight*zoom+'px';
      image.style.display='block';
      image.style.margin='auto';
      image.style.marginTop=Math.max(0,(strip.clientHeight-fit*image.naturalHeight*zoom)/2)+'px';
      slide.scrollLeft=(slide.scrollWidth-slide.clientWidth)/2;
      slide.scrollTop=(slide.scrollHeight-slide.clientHeight)/2;
    }
  }
  let gesture=null,settle;
  // Slow drags shorter than half the viewport can snap back to the same sheet.
  // Let native scrolling finish first and never advance an already turned page.
  strip.addEventListener('touchstart',event=>{
    clearTimeout(settle);
    gesture=event.touches.length===1&&zoom===1
      ? {point:event.touches[0],origin:index} : null;
  },{passive:true});
  strip.addEventListener('touchcancel',()=>{gesture=null;},{passive:true});
  strip.addEventListener('touchend',event=>{
    if(!gesture||event.touches.length)return;
    const {point,origin}=gesture;
    gesture=null;
    const dx=point.clientX-event.changedTouches[0].clientX;
    const dy=point.clientY-event.changedTouches[0].clientY;
    if(Math.abs(dx)<36||Math.abs(dx)<1.3*Math.abs(dy))return;
    settle=setTimeout(()=>{
      if(zoom===1 && index===origin)go(origin+Math.sign(dx));
    },420);
  },{passive:true});
  function go(n){
    clearTimeout(settle);
    if(zoom>1)magnify(1);
    const pos=Math.max(0,Math.min(slides.length-1,Math.round(n)||0));
    strip.scrollLeft=pos*strip.clientWidth;
    sync();
  }
  strip.addEventListener('scroll',sync,{passive:true});
  strip.addEventListener('click',e=>{
    if(!e.target.closest('article')||e.target.closest('a'))return;
    if(zoom>1){magnify(1);return;}
    const x=e.clientX/strip.clientWidth;
    if(x<.22)go(index-1);
    else if(x>.78)go(index+1);
    else magnify(2.5);
  });
  $('prev').onclick=()=>go(index-1);
  $('next').onclick=()=>go(index+1);
  $('plus').onclick=()=>magnify(zoom*1.5);
  $('minus').onclick=()=>magnify(zoom/1.5);
  $('full').hidden=!document.fullscreenEnabled;
  $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
  num.onchange=()=>go(num.valueAsNumber-1);
  num.onkeydown=e=>{if(e.key==='Enter')num.blur();};
  window.addEventListener('resize',()=>go(index));
  sync();
})();
