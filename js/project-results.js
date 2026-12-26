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
     const s=input.value.trim().replace(',','.');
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

// Reports are detailed, on-demand analyses; cockpit remains the project overview.
// Register before management.js collects the operational sections.
if(typeof document!=="undefined")document.getElementById("compare-form")?.closest("section").setAttribute("data-operational-page","reports");
if(typeof document!=="undefined")document.addEventListener("DOMContentLoaded",()=>{
 const langs=["tr","en","de","fr"],i=Math.max(0,langs.indexOf(document.documentElement.lang));
 const t=(...v)=>v[i],$=id=>document.getElementById(id);
 function note(section,text){const heading=section?.querySelector("h2");if(!heading)return;const p=document.createElement("p");p.className="report-explanation";p.textContent=text;heading.after(p)}
 const cost=$("cost-report-form"),finance=$("finance-form"),compare=$("compare-form");
 const rename=(section,title)=>{const h=section.querySelector("h2"),text=[...h.childNodes].find(n=>n.nodeType===3);if(text)text.textContent=title;};
 const executive=$("executive-dashboard"),performance=$("performance-report");
 rename(executive,t("Kayıt sayıları ve durum raporu","Record counts and status report","Bestands- und Statusbericht","Rapport des volumes et statuts"));
 note(executive,t("Tüm yetkili kayıtların durum bazında dökümü; yenileme anındaki sayılar. Proje ilerleme yüzdesi veya finans toplamı değildir.","Status counts across authorized records at refresh time; not project progress or financial totals.","Statuszahlen der berechtigten Datensätze zum Aktualisierungszeitpunkt; keine Projektfortschritts- oder Finanzsumme.","Comptages des statuts des données autorisées à l’actualisation ; ni avancement ni total financier."));
 note(performance,t("Tüm proje ve tedarikçi kayıtları. Gecikmeler Vancouver tarihine göre; zamanında çıkış yalnızca planlanan ve gerçekleşen tarihleri kayıtlı sevkiyatlardan hesaplanır.","All project and supplier records. Overdue counts use Vancouver’s date; on-time dispatch is calculated only for shipments with planned and actual dispatch dates.","Alle Projekt- und Lieferantendaten. Überfälligkeit nach Vancouver-Datum; Pünktlichkeit nur mit geplantem und tatsächlichem Versanddatum.","Toutes les données projet et fournisseur. Retards selon la date de Vancouver ; ponctualité calculée uniquement avec dates de départ prévue et réelle."));
 note(cost.closest("section"),t("Seçilen projenin kayıtlı tahmini ve gerçekleşen giderleri. Tarih aralığı işlem tarihini filtreler; boş bırakılan sınır açık kalır. Eksik kurlar ayrıca gösterilir.","Recorded estimated and actual costs for the chosen project. The date range filters transaction dates; blank bounds are open. Missing exchange rates are shown separately.","Erfasste Plan- und Istkosten des gewählten Projekts. Zeitraum nach Buchungsdatum; leere Grenzen bleiben offen. Fehlende Wechselkurse separat.","Coûts prévus et réels enregistrés du projet choisi. Filtre sur la date de transaction ; borne vide ouverte. Taux manquants affichés séparément."));
 note(finance.closest("section"),t("Tüm projelerin kayıtlı maliyetleri. İşlem tarihine göre filtreleyin, sonuçları CSV olarak dışa aktarın. Eksiksizlik doğrulanmış değildir.","Recorded costs across all projects. Filter by transaction date and export the results as CSV. Completeness has not been verified.","Erfasste Kosten aller Projekte. Nach Buchungsdatum filtern und als CSV exportieren. Vollständigkeit nicht bestätigt.","Coûts enregistrés de tous les projets. Filtre sur la date de transaction et export CSV. Exhaustivité non vérifiée."));
 // Existing comparison is safe to expose in Reports as well; it only accepts equal-project quotes.
 note(compare.closest("section"),t("Aynı projeye ait iki kayıtlı teklifi seçin. Kayıtlı ara toplamlar gösterilir; teslim, kapsam ve kur farklılıkları kontrol edilmeden fiyat sıralaması yapılmaz.","Choose two recorded quotations for the same project. Recorded subtotals are shown; no ranking without checking scope, delivery and currency.","Zwei erfasste Angebote desselben Projekts wählen. Erfasste Zwischensummen; keine Rangfolge ohne Umfangs-, Liefer- und Währungsprüfung.","Choisissez deux offres enregistrées du même projet. Sous-totaux enregistrés ; aucun classement sans contrôle du périmètre, de la livraison et de la devise."));
 for(const form of [cost,finance]){
   const dates=[];
   for(const [name,label] of [["from",t("İşlem tarihi başlangıç","Transaction date from","Buchungsdatum ab","Date de transaction du")],["to",t("İşlem tarihi bitiş","Transaction date to","Buchungsdatum bis","Date de transaction au")]]){
    const l=document.createElement("label"),input=document.createElement("input");l.textContent=label;input.name=name;input.type="date";l.append(input);form.querySelector("button:not([type=button])").before(l);dates.push(input);
   }
   const bounds=()=>{dates[0].max=dates[1].value||"";dates[1].min=dates[0].value||"";};dates.forEach(d=>d.addEventListener("input",bounds));form.addEventListener("reset",()=>setTimeout(bounds));
 }
 for(const id of ["performance-projects","performance-suppliers"]){
  const body=$(id),table=body.closest("table"),wrapper=table.closest(".scroll"),label=document.createElement("label"),input=document.createElement("input"),count=document.createElement("small");
  const project=id==="performance-projects";label.textContent=project?t("Yüklenen proje satırlarında ara","Search loaded project rows","Geladene Projektzeilen suchen","Rechercher les lignes projet chargées"):t("Yüklenen tedarikçi satırlarında ara","Search loaded supplier rows","Geladene Lieferantenzeilen suchen","Rechercher les lignes fournisseur chargées");
  input.type="search";input.id=id+"-filter";input.autocomplete="off";label.append(input,count);wrapper.before(label);
  function filter(){const q=input.value.trim().toLocaleLowerCase(document.documentElement.lang);let shown=0;for(const row of body.rows){row.hidden=!!q&&!row.textContent.toLocaleLowerCase(document.documentElement.lang).includes(q);if(!row.hidden)shown++}count.textContent=shown+" / "+body.rows.length;}
  new MutationObserver(filter).observe(body,{childList:true});input.addEventListener("input",filter);$("logout").addEventListener("click",()=>{input.value="";filter()});filter();
 }
});
