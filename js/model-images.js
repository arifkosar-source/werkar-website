(()=>{
  const dialog=document.createElement('dialog');
  dialog.id='model-view';
  dialog.setAttribute('aria-labelledby','model-name');
  dialog.innerHTML='<div><strong id="model-name"></strong><button type="button" autofocus>×</button></div><img alt=""><a target="_blank" rel="noopener"></a>';
  document.body.append(dialog);
  const close=dialog.querySelector('button');
  close.onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  document.addEventListener('click',event=>{
    const link=event.target.closest('a.model-photo');
    if(!link||!dialog.showModal||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    const [label,open]=({
      tr:['Kapat','Tam boy aç'],en:['Close','Open full size'],
      de:['Schließen','In voller Größe öffnen'],fr:['Fermer','Ouvrir en grand']
    })[document.documentElement.lang]||['Close','Open full size'];
    close.setAttribute('aria-label',label);
    dialog.querySelector('strong').textContent=link.querySelector('img').alt;
    dialog.querySelector('img').src=link.href;
    const full=dialog.querySelector('a');
    full.href=link.href;
    full.textContent=open+' ↗';
    dialog.showModal();
  });
})();
