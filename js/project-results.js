(()=>{
 const labels={
 tr:['Proje kârlılığı','Satış tutarı','Tahmini gider','Gerçekleşen gider','Fark','Marj','Kur eksik. Hesaplama durduruldu.','Satış tutarı kaydedilmez. Sonuçlar yalnızca kayıtlı giderlere dayanır.','Geçerli bir satış tutarı girin.','Zamanında çıkış','Geciken çıkış','Planlanan ve gerçekleşen çıkış tarihleri bulunan sevkiyatlar karşılaştırılır. Oran, zamanında çıkanların ölçülenlere payıdır.','Gider kaydı yok.','Raporlar'],
 en:['Project profitability','Sales amount','Estimated costs','Actual costs','Difference','Margin','Missing exchange rates. Calculation paused.','Sales input is temporary. Results use recorded costs only.','Enter a valid sales amount.','On-time dispatch','Overdue dispatch','On-time share compares dispatches with both planned and actual dates.','No recorded costs.','Reports'],
 de:['Projektrentabilität','Umsatz','Plankosten','Istkosten','Differenz','Marge','Wechselkurs fehlt.','Umsatz wird nicht gespeichert. Nur erfasste Kosten.','Gültigen Umsatz eingeben.','Pünktlicher Versand','Versand überfällig','Quote für Sendungen mit geplantem und tatsächlichem Versanddatum.','Keine Kosten erfasst.','Berichte'],
 fr:['Rentabilité du projet','Ventes','Coûts estimés','Coûts réels','Écart','Marge','Taux manquant.','Ventes non enregistrées. Seuls les coûts saisis sont inclus.','Saisissez un montant valide.','Départs à temps','Départs en retard','Part des envois avec dates de départ prévue et réelle.','Aucun coût enregistré.','Rapports']
 };
 const scale=10n**18n;
 function amount(s){
   if(!/^-?\d{1,32}(\.\d{1,18})?$/.test(s))throw Error('amount');
   const [i,d='']=s.replace('-','').split('.');
   return (s.startsWith('-')?-1n:1n)*(BigInt(i)*scale+BigInt(d.padEnd(18,'0')));
 }
 function rounded(n,d){
   const abs=n<0n?-n:n,v=(abs*100n+d/2n)/d;
   return (n<0n&&v?'-':'')+v/100n+'.'+String(v%100n).padStart(2,'0');
 }
 function results(report,sales){
   if(report.missing.length||report.rows.some(r=>r.missing))return null;
   const revenue=sales===''?null:amount(sales);
   if(revenue<0n)throw Error('sales');
   return ['estimated','actual'].map(key=>{
     const rows=report.rows.filter(row=>row[key+'Count']>0);
     if(!rows.length)return null;
     const cost=rows.reduce((sum,row)=>sum+amount(row[key]),0n);
     // A 10% sales margin leaves 90% of the selling price for costs.
     const targetCents=cost>0n?(cost*1000n+9n*scale-1n)/(9n*scale):null;
     return {cost:rounded(cost,scale),target:targetCents===null?null:rounded(targetCents,100n),difference:revenue===null?'—':rounded(revenue-cost,scale),
       margin:revenue?rounded((revenue-cost)*100n,revenue)+'%':'—'};
   });
 }
 function mount(root,report,lang){
   const w=labels[lang]||labels.en;
   const put=(parent,tag,text)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el};
   root.replaceChildren();
   put(root,'h3',w[0]+' · '+report.currency);
   if(!results(report,'')){put(root,'p',w[6]);return}
   if(!report.rows.length){put(root,'p',w[12]);return}
   const input=put(put(root,'label',w[1]+' · '+report.currency),'input','');
   input.placeholder='0.00';input.inputMode='decimal';input.maxLength=18;input.autocomplete='off';
   put(root,'p',w[7]);
   const cards=put(root,'div','');cards.setAttribute('aria-live','polite');
   function draw(){
     cards.replaceChildren();
     const s=input.value.trim().replace(',','.').replace(/^\.(?=\d)/,'0.');
     if(s&&!/^\d+(\.\d{1,2})?$/.test(s)){put(cards,'p',w[8]);return}
     results(report,s).forEach((r,i)=>{
       const card=put(cards,'article','');put(card,'strong',w[i+2]);
       if(!r){put(card,'p',w[12]);return}
       put(card,'h3',r.cost+' '+report.currency);
       if(r.target)put(card,'p',({tr:'%10 marj için satış',en:'Sale at 10% margin',de:'Preis bei 10 % Marge',fr:'Vente à 10 % de marge'}[lang]||'Sale at 10% margin')+' · '+r.target+' '+report.currency);
       put(card,'div',w[4]+' · '+r.difference+' '+report.currency);
       const m=put(card,'b',w[5]+' · '+r.margin);
       if(r.difference.startsWith('-'))m.style.color='#aa1730';
     });
   }
   input.oninput=draw;draw();
 }
 function score(s){
   return s.measured>0?s.on_time+'/'+s.measured+' ('+(100*s.on_time/s.measured).toFixed(1)+'%)':'—';
 }
 window.werkarResults={results,mount,score,labels};
})();
