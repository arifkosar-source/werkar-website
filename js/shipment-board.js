(()=>{
 const steps=['planned','production','quality_review','packed','dispatched','customs','delivered','closed','cancelled'];
 const next={planned:['production','cancelled'],production:['quality_review','cancelled'],quality_review:['production','packed'],packed:['dispatched'],dispatched:['customs']};
 const words={
 tr:['Planlandı','Üretimde','Kalite kontrolü','Paketlendi','Yola çıktı','Gümrükte','Teslim edildi','Kapandı','İptal','Çıkış','Varış','Gecikmiş','Bugün','7 gün içinde','Planlı','Tarih eksik','Tamamlanan / iptal','Tümü','Bu görünümde sevkiyat yok.','Aşama kaydet','gün','Üretim ve sevkiyat','İşlem geçmişi','Teslimat doğrulaması bekleniyor','Duruma göre filtrele'],
 en:['Planned','Production','Quality review','Packed','Dispatched','Customs','Delivered','Closed','Cancelled','Departure','Arrival','Overdue','Today','Within 7 days','Scheduled','Date missing','Completed / cancelled','All','No shipments in this view.','Record stage','days','Production and shipments','History','Delivery verification pending','Filter by status'],
 de:['Geplant','Produktion','Prüfung','Verpackt','Versandt','Zoll','Zugestellt','Abgeschlossen','Storniert','Abfahrt','Ankunft','Überfällig','Heute','Binnen 7 Tagen','Terminiert','Datum fehlt','Erledigt / storniert','Alle','Keine Sendungen.','Status erfassen','Tage','Produktion und Versand','Verlauf','Lieferbestätigung ausstehend','Statusfilter'],
 fr:['Prévu','Production','Contrôle qualité','Emballé','Expédié','Douane','Livré','Clôturé','Annulé','Départ','Arrivée','En retard','Aujourd’hui','Sous 7 jours','Planifié','Date manquante','Terminé / annulé','Tous','Aucune expédition.','Saisir une étape','jours','Production et expéditions','Historique','Vérification en attente','Filtrer par statut']
 };
 function day(now=new Date()){
   return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Vancouver'}).format(now);
 }
 function deadline(row,today){
   if(['delivered','closed','cancelled'].includes(row.status))return {group:16};
   const transit=['dispatched','customs'].includes(row.status);
   const departure=!transit&&row.planned_departure;
   const date=departure||row.planned_arrival;
   const planned=Date.parse(date),current=Date.parse(today);
   if(!Number.isFinite(planned)||!Number.isFinite(current)||new Date(planned).toISOString().slice(0,10)!==date)return {group:15};
   const days=(planned-current)/86400000;
   return {group:days<0?11:days===0?12:days<=7?13:14,days,date,label:departure?9:10};
 }
 function mount(lang){
   const w=words[lang]||words.en;
   const root=document.getElementById('shipment-board'),form=document.getElementById('shipment_events-form');
   const node=(tag,text,parent)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el};
   const heading=root.closest('section').querySelector('h2');
   heading.textContent=w[21];
   document.querySelector('[data-operational-link="tracking"]').textContent=w[21];
   const summary=node('p','',root),filter=node('select','',root),list=node('div','',root);
   filter.setAttribute('aria-label',w[24]);
   let rows=[],events=[],project,canWrite=false;
   const title=status=>w[steps.indexOf(status)]||status;
   function options(){
     const shipment=rows.find(s=>s.id===form.elements.shipment_id.value);
     const select=form.elements.event_type,old=select.value;
     const valid=next[shipment?.status]||[];
     select.replaceChildren(new Option('—',''));
     for(const key of valid)select.add(new Option(title(key),key));
     if(valid.includes(old))select.value=old;
     select.disabled=false;
     form.querySelector('button[data-master]').disabled=!valid.length;
   }
   form.elements.shipment_id.addEventListener('change',()=>{
     form.elements.event_type.value='';form.elements.notes.value='';form.elements.event_date.value='';
     options();
   });
   form.addEventListener('reset',()=>queueMicrotask(options));
   function render(){
     const today=day(),chosen=Number(filter.value||17);
     const all=rows.map(row=>({row,...deadline(row,today)})).sort((a,b)=>a.group-b.group||(a.days||0)-(b.days||0));
     summary.textContent=[project?.name,today,'Vancouver'].filter(Boolean).join(' · ');
     filter.replaceChildren();
     for(const key of [17,11,12,13,14,15,16]){
       const count=key===17?all.length:all.filter(item=>item.group===key).length;
       filter.add(new Option(w[key]+' ('+count+')',String(key)));
     }
     filter.value=String(chosen);list.replaceChildren();
     for(const {row,group,label,days} of all){
       if(chosen!==17&&group!==chosen)continue;
       const card=node('article','',list);card.dataset.group=group;
       node('strong',row.reference+' · '+title(row.status),card);
       node('b',[label?w[label]:null,w[group],days<0?(-days)+' '+w[20]:null].filter(Boolean).join(' · '),card);
       node('p',[row.origin_country+' → '+row.destination_place,row.carrier,row.tracking_reference].filter(Boolean).join(' · '),card);
       node('p',w[9]+' '+(row.planned_departure||'—')+' / '+w[10]+' '+(row.planned_arrival||'—'),card);
       if(row.status==='customs')node('small',w[23],card);
       const log=events.filter(e=>e.shipment_id===row.id).sort((a,b)=>b.event_date.localeCompare(a.event_date));
       if(log.length){
         const history=node('details','',card);node('summary',w[22]+' ('+log.length+')',history);
         for(const e of log)node('p',[e.event_date,title(e.event_type),e.notes].join(' · '),history);
       }
       if(canWrite&&next[row.status]){
         const btn=node('button',w[19],card);btn.type='button';
         btn.onclick=()=>{
           const select=form.elements.shipment_id;
           if(select.value!==row.id){select.value=row.id;select.dispatchEvent(new Event('change',{bubbles:true}))}
           form.elements.event_date.value ||= day();
           form.scrollIntoView({block:'center'});form.elements.event_type.focus();
         };
       }
     }
     if(!list.children.length)node('p',w[18],list);
   }
   filter.onchange=render;
   let previousDay=day();
   setInterval(()=>{if(project&&previousDay!==day()){previousDay=day();render()}},60000);
   document.addEventListener('visibilitychange',()=>{if(!document.hidden&&project)render()});
   return (active,items,history,write)=>{
     if(active?.id!==project?.id){filter.value='17';form.reset()}
     project=active;rows=project?items:[];events=history;canWrite=write;
     root.hidden=!active;options();render();
   };
 }
 window.werkarTracking={mount,deadline,day};
})();
