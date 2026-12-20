(()=>{
 const scale=10n**12n;
 function decimal(value){
   if(!/^\d{1,34}(\.\d{1,12})?$/.test(value))throw Error('decimal');
   const [a,b='']=String(value).split('.');
   return BigInt(a)*scale+BigInt(b.padEnd(12,'0'));
 }
 function money(cents){return cents/100n+'.'+String(cents%100n).padStart(2,'0')}
 function estimate(amounts,rates,shipping,margin){
   let total=decimal(shipping)*scale;
   for(const [currency,amount] of Object.entries(amounts)){
     const fx=currency==='CAD'?scale:decimal(rates[currency]);
     if(!fx)throw Error('rate');
     total+=decimal(amount)*fx;
   }
   const m=decimal(margin);
   if(m>=100n*scale)throw Error('margin');
   const cost=(total*100n+scale*scale/2n)/(scale*scale);
   const divisor=100n*scale-m;
   // Round the required selling price up only after including all fractional costs.
   const sale=m===0n?cost:(total*10000n+scale*divisor-1n)/(scale*divisor);
   return [cost,sale,sale-cost].map(money);
 }
 function csv(rows){
   const cell=v=>'"'+String(v??'').replace(/^[\s\u0000-\u001f]*[=+@-]/,v=>"'"+v).replaceAll('"','""')+'"';
   return '\ufeff'+rows.map(row=>row.map(cell).join(';')).join('\r\n');
 }
 function supplierRows(q,supplier,lines,products,links,labels={}){
   const describe=([k,value])=>(labels[k]||k)+' '+value;
   const rows=[['WERKAR','DRAFT / TASLAK','NOT AN ORDER'],['Supplier',supplier.name],['Quote',q.reference,q.quote_date,q.status],['Incoterm',q.incoterm,q.named_place],['SKU','Product','Quantity','Unit','Unit price','Currency','Project specifications (mm)']];
   for(const line of lines){
     const p=products.find(p=>p.id===line.product_id);
     const link=links.find(r=>r.project_id===q.project_id&&r.product_id===p?.id);
     if(!p||!link||line.quotation_id!==q.id)throw Error('incomplete');
     let detail='';
     if(line.variant_id){
       const v=link.variants?.[link.variant_ids?.indexOf(line.variant_id)];
       if(!v||link.unit!==line.unit)throw Error('unverified variant');
       detail=Object.entries(v).filter(([k])=>k!=='qty').map(describe).join(', ');
     }else if(link.variants?.length){
       detail=lines.filter(l=>l.product_id===p.id).length===1&&decimal(line.quantity_decimal)===decimal(String(link.quantity))&&line.unit===link.unit
       ?link.variants.map(v=>Object.entries(v).map(describe).join(', ')).join(' / ')
       :'VERIFY VARIANT QUANTITIES';
     }
     rows.push([p.sku,p.name,line.quantity_decimal,line.unit,line.unit_price_decimal,q.currency,detail]);
   }
   return rows;
 }
 // Compare quoted units only. Freight, taxes and FX belong to the cost report.
 function matchedVariant(assignment,selected,line){
   if(!assignment)return false;
   if(!assignment.variants?.length)return !selected&&!line.variant_id;
   return !!selected&&assignment.variant_ids?.includes(selected)&&line.variant_id===selected;
 }
 function alternatives(records,quote,product,unit,quantity,today,variant){
   if(!quote?.project_id||!product||!unit||!quantity||!quote.incoterm||!quote.named_place)return [];
   const assignment=records.project_products?.find(x=>x.project_id===quote.project_id&&x.product_id===product&&x.unit===unit);
   if(!assignment)return [];
   let qty;
   try{qty=decimal(quantity)}catch{return []}
   if(!qty)return [];
   const linked=new Map((records.supplier_products||[]).filter(x=>x.product_id===product).map(x=>[x.supplier_id,x]));
   const suppliers=new Map((records.suppliers||[]).filter(s=>s.status==='approved'&&!s.archived_at&&linked.has(s.id)).map(s=>[s.id,s]));
   const quotes=new Map((records.quotations||[]).filter(q=>
     q.project_id===quote.project_id&&q.supplier_id!==quote.supplier_id&&suppliers.has(q.supplier_id)&&
     q.currency===quote.currency&&q.incoterm===quote.incoterm&&q.named_place===quote.named_place&&
     q.quote_date<=today&&q.valid_until>=today&&['received','reviewed','accepted'].includes(q.status)
   ).map(q=>[q.id,q]));
   const offers=[];
   for(const line of records.quotation_lines||[]){
     const q=quotes.get(line.quotation_id);
     if(!q||line.product_id!==product||line.unit!==unit||!matchedVariant(assignment,variant,line))continue;
     let price;
     try{
       if(decimal(line.quantity_decimal)!==qty)continue;
       price=decimal(line.unit_price_decimal);
     }catch{continue}
     if(!price)continue;
     offers.push({line,q,supplier:suppliers.get(q.supplier_id),link:linked.get(q.supplier_id),price});
   }
   return offers.sort((a,b)=>a.price===b.price?b.q.quote_date.localeCompare(a.q.quote_date):a.price<b.price?-1:1);
 }
 function canReuse(records,quote,source,line,quantity,today,variant){
   const assignment=records.project_products?.find(x=>x.project_id===quote?.project_id&&x.product_id===line.product_id);
   if(!assignment||assignment.unit!==line.unit||!Array.isArray(assignment.variants)||!matchedVariant(assignment,variant,line))return false;
   if(!quote||quote.project_id!==source.project_id||quote.supplier_id!==source.supplier_id||
      quote.currency!==source.currency||!quote.incoterm||quote.incoterm!==source.incoterm||
      !quote.named_place||quote.named_place!==source.named_place||source.id!==line.quotation_id||
      !['received','reviewed','accepted'].includes(source.status)||!source.valid_until||
      source.valid_until<today||source.quote_date>today)return false;
   try{return decimal(quantity)>0n&&decimal(quantity)===decimal(line.quantity_decimal)&&decimal(line.unit_price_decimal)>0n}
   catch{return false}
 }
 function history(records,quote,product,unit,today){
   if(!quote||!product||!unit)return [];
   const quotes=new Map((records.quotations||[]).filter(q=>
     q.id!==quote.id&&q.supplier_id===quote.supplier_id&&q.project_id===quote.project_id&&
     q.currency===quote.currency&&q.quote_date<=quote.quote_date&&
     ['received','reviewed','accepted'].includes(q.status)).map(q=>[q.id,q]));
   return (records.quotation_lines||[]).filter(l=>l.product_id===product&&l.unit===unit&&quotes.has(l.quotation_id))
     .map(l=>({line:l,q:quotes.get(l.quotation_id)})).map(item=>({...item,expired:!!item.q.valid_until&&item.q.valid_until<today}))
     .sort((a,b)=>b.q.quote_date.localeCompare(a.q.quote_date));
 }
 function printDraft(rows){
   const dialog=document.getElementById('brand-print'),paper=document.getElementById('brand-paper');
   const submit=document.getElementById('brand-print-submit');
   const put=(tag,text,parent=paper)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n};
   paper.replaceChildren();
   const box=put('div','');box.className='wk-paper';
   const logo=put('img','',box);logo.alt='WERKAR';
   logo.src=document.querySelector('[data-brand-logo="light"]')?.getAttribute('src')||'images/brand/werkar-logo-acik-yatay.svg';
   put('h2','Sipariş taslağı / Order draft',box);
   put('b','ONAYSIZ · NOT AN ORDER',box);
   for(const [k,...values] of rows.slice(1,4))put('p',k+' · '+values.filter(Boolean).join(' · '),box);
   let total=0n;
   for(const [sku,name,qty,unit,price,currency,specs] of rows.slice(5)){
     const line=put('div','',box);
     put('strong',sku+' · '+name,line);
     const amount=decimal(qty)*decimal(price);total+=amount;
     put('p',qty+' '+unit+' × '+price+' '+currency+' = '+money((amount*100n+scale*scale/2n)/(scale*scale))+' '+currency,line);
     if(specs)put('small',specs,line);
   }
   put('h3','Ürün ara toplamı / Goods subtotal · '+money((total*100n+scale*scale/2n)/(scale*scale))+' '+rows[5][5],box);
   put('small','Yalnızca inceleme içindir. Üretime başlamayın. / For review only. Do not start production.',box);
   document.getElementById('brand-print-status').textContent='';
   submit.disabled=false;
   dialog.showModal();dialog.scrollTop=0;
   dialog.addEventListener('close',()=>box.remove(),{once:true});
 }
 const draft=(...args)=>csv(supplierRows(...args));
 function mount(root,lang,q,supplier,lines,costs,products,links,totals,lookup){
   const t=(tr,en,fr,de)=>({tr,en,fr,de}[lang]||en);
   const add=(tag,text,parent=root)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n};
   const missing=t('Teklif verileri eksik. Paneli yenileyin.','Incomplete quote. Refresh panel.','Devis incomplet. Actualisez.','Daten fehlen. Neu laden.');
   root.replaceChildren();
   if(!supplier||!lines.length||lines.length!==totals.lineCount||costs.length!==totals.costCount){add('p',missing);return}
   const rows=supplierRows(q,supplier,lines,products,links),file=csv(rows);
   add('h3',supplier.name+' · '+q.reference+' · '+q.status);
   add('p',[q.quote_date,q.valid_until,q.incoterm,q.named_place].filter(Boolean).join(' · '));
   for(const line of lines)add('div',products.find(p=>p.id===line.product_id).name+' · '+line.quantity_decimal+' '+line.unit+' × '+line.unit_price_decimal+' '+q.currency);
   for(const c of costs)add('div',c.cost_type+' · '+c.amount_decimal+' '+c.currency+(c.included_in_price?' · '+t('Dahil','Included','Inclus','Inklusive'):' +'));
   const download=add('button',t('Firma taslağını indir · CSV','Supplier draft · CSV','Brouillon fournisseur · CSV','Lieferantenentwurf · CSV'));
   download.type='button';
   download.onclick=()=>{
     const a=document.createElement('a');
     a.href=URL.createObjectURL(new Blob([file],{type:'text/csv;charset=utf-8'}));
     a.download='WERKAR-DRAFT-'+(supplier.name+'-'+q.reference).replace(/[^\p{L}\p{N}_-]/gu,'_')+'.csv';
     a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
   };
   if(document.getElementById('brand-print')){
     const print=add('button',t('Logolu taslak · PDF','Branded draft · PDF','Brouillon · PDF','Entwurf · PDF'));
     print.type='button';print.onclick=()=>printDraft(rows);
   }
   add('h3',t('İç maliyet tahmini · CAD','Internal estimate · CAD','Estimation interne · CAD','Interne Kalkulation · CAD'));
   add('p',t('Yalnızca kayıtlı giderler ve aşağıdaki ek tutar hesaba katılır. Kur ve marj kaydedilmez.','Only recorded costs and the supplement below are counted. Rates and margin are temporary.','Frais enregistrés et supplément uniquement. Taux et marge temporaires.','Nur erfasste Kosten und Zuschlag. Kurs und Marge werden nicht gespeichert.'));
   const inputs=add('div','');inputs.className='wk-rates';
   function field(title,value=''){
     const el=add('input','',add('label',title,inputs));
     el.inputMode='decimal';el.value=value;el.maxLength=18;el.placeholder='—';return el;
   }
   const rates={};
   for(const [currency,amount] of Object.entries(totals.amounts)){
     add('b',amount+' '+currency,inputs);
     if(currency!=='CAD')rates[currency]=field('1 '+currency+' → CAD');
   }
   const shipping=field(t('Ek nakliye · CAD','Extra freight · CAD','Fret supplémentaire · CAD','Zusatzfracht · CAD'),'0');
   const margin=field(t('Gider sonrası hedef marj %','Target margin after costs %','Marge cible après frais %','Zielmarge nach Kosten %'),'10');
   const result=add('p','');result.setAttribute('aria-live','polite');
   const sales=add('div','');sales.className='wk-sales';
   const title=t('Müşteri teklifi','Customer quotation','Devis client','Kundenangebot');
   add('h3',title,sales);
   const draftLabel=t('Taslak · Onay gerektirir','Draft · Subject to approval','Projet · Sous réserve de validation','Entwurf · Freigabe erforderlich');
   const customerLabel=t('Müşteri','Customer','Client','Kunde');
   const refLabel=t('Teklif no','Quote number','N° de devis','Angebotsnummer');
   const untilLabel=t('Geçerlilik tarihi','Valid through','Valable jusqu’au','Gültig bis');
   const termsLabel=t('Vergi, teslimat ve ödeme koşulları','Tax, delivery and payment terms','Taxes, livraison et paiement','Steuern, Lieferung und Zahlung');
   function entry(label,type='text'){
     const input=add(type==='textarea'?'textarea':'input','',add('label',label,sales));
     if(type!=='textarea')input.type=type;
     input.maxLength=type==='textarea'?1200:120;
     return input;
   }
   const customer=entry(customerLabel),ref=entry(refLabel),until=entry(untilLabel,'date'),terms=entry(termsLabel,'textarea');
   const today=()=>{
     const now=new Date();
     return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
   };
   until.min=today();
   add('p',t('Yalnızca önizleme. Bilgiler kaydedilmez. Vergi otomatik eklenmez.','Preview only. Details are temporary. Tax is not added automatically.','Aperçu temporaire. Taxes non ajoutées automatiquement.','Temporäre Vorschau. Keine automatische Steuerberechnung.'),sales);
   const customerPDF=add('button',title+' · PDF',sales);
   customerPDF.type='button';customerPDF.id='wk-customer-pdf';
   const hint=add('p','',sales);hint.role='status';
   const labels={
     qty:t('Adet','Quantity','Quantité','Anzahl'),
     width:t('En','Width','Largeur','Breite')+' (mm)',
     height:t('Boy','Height','Hauteur','Höhe')+' (mm)',
     finish:t('Yüzey','Finish','Finition','Oberfläche'),
     direction:t('Açılış yönü','Opening direction','Ouverture','Öffnung'),
     location:t('Mahal','Location','Emplacement','Einbauort'),
     accessory:t('Aksesuar','Accessory','Accessoire','Zubehör')
   };
   const unverified=rows.slice(5).some(row=>row[6]==='VERIFY VARIANT QUANTITIES');
   let saleAmount;
   customerPDF.onclick=()=>{
     recalc();
     if(!saleAmount)return;
     for(const input of [customer,ref,until,terms]){
       if(!input.value.trim()||input===until&&input.value<today()){
         hint.textContent=t('Alanları doldurun ve geçerli bir tarih seçin.','Complete all fields and choose a valid date.','Complétez les champs et vérifiez la date.','Felder ausfüllen und Datum prüfen.');
         input.focus();return;
       }
     }
     hint.textContent='';
     const dialog=document.getElementById('brand-print'),paper=document.getElementById('brand-paper');
     paper.replaceChildren();
     const box=add('div','',paper);box.className='wk-paper wk-offer';
     const brand=window.werkarBrand||{};
     const logo=add('img','',box);logo.alt=brand.name||'WERKAR';
     logo.src=document.querySelector('[data-brand-logo="light"]')?.getAttribute('src')||'images/brand/werkar-logo-acik-yatay.svg';
     add('h2',title,box);add('b',draftLabel,box);
     add('p',refLabel+' · '+ref.value.trim()+'   /   '+today(),box);
     add('p',customerLabel+' · '+customer.value.trim(),box);
     add('p',untilLabel+' · '+until.value,box);
     // Only customer-facing descriptions and quantities belong in this document.
     const customerRows=supplierRows(q,supplier,lines,products,links,labels);
     for(const [,name,qty,unit,,,spec] of customerRows.slice(5)){
       const row=add('div','',box);
       add('strong',name+' · '+qty+' '+(unit==='pcs'?t('adet','pcs','pièces','Stk.'):unit),row);
       if(spec)add('p',spec,row);
     }
     add('h3',t('Teklif tutarı','Quoted amount','Montant proposé','Angebotsbetrag')+' · '+saleAmount+' CAD',box);
     add('strong',termsLabel,box);add('p',terms.value.trim(),box);
     add('div',[brand.name||'WERKAR',brand.website,brand.contact].filter(Boolean).join(' · '),box);
     document.getElementById('brand-print-status').textContent='';
     document.getElementById('brand-print-submit').disabled=false;
     dialog.showModal();dialog.scrollTop=0;
     dialog.addEventListener('close',()=>box.remove(),{once:true});
   };
   function recalc(){
     saleAmount=null;customerPDF.disabled=true;
     if(unverified)hint.textContent=t('Ölçü adetlerini doğrulayın.','Verify variant quantities.','Vérifiez les quantités.','Variantenmengen prüfen.');
     const value=el=>el.value.trim().replace(',','.');
     try{
       const [cost,sale,profit]=estimate(totals.amounts,Object.fromEntries(Object.entries(rates).map(([c,i])=>[c,value(i)])),value(shipping),value(margin));
       if(!unverified&&sale!=='0.00'&&document.getElementById('brand-print')){
         saleAmount=sale;customerPDF.disabled=false;
       }
       result.textContent=[t('Maliyet','Cost','Coût','Kosten')+' '+cost,t('Hedef satış','Target sale','Vente cible','Zielpreis')+' '+sale,t('Gider sonrası kâr','Profit after costs','Résultat après frais','Gewinn nach Kosten')+' '+profit].join(' CAD · ')+' CAD';
     }catch{result.textContent=t('Geçerli kur, nakliye ve %0 ile %100 arası marj girin. %100 kabul edilmez.','Enter valid rates, freight and margin (0–<100%).','Vérifiez taux, fret et marge (0–<100 %).','Kurs, Fracht und Marge prüfen (0–<100 %).')}
   }
   inputs.oninput=recalc;recalc();
   if(lookup&&q.quote_date)for(const [currency,input] of Object.entries(rates)){
     const note=add('small',q.quote_date+' · Bank of Canada …',input.parentNode);
     let edited=false;
     input.addEventListener('input',()=>{edited=true;note.textContent=t('Elle girilen kur','Manual rate','Taux manuel','Manueller Kurs')});
     lookup(currency,q.quote_date).then(row=>{
       if(edited||!root.contains(input))return;
       if(row.rate_date!==q.quote_date||row.source_currency!==currency||row.target_currency!=='CAD'||!decimal(row.rate_decimal))throw Error('rate');
       input.value=row.rate_decimal;note.textContent=row.source_name+' · '+row.rate_date;recalc();
     }).catch(()=>{if(!edited)note.textContent=q.quote_date+' · '+t('Kur alınamadı. Elle girin.','Enter rate manually.','Saisie manuelle.','Manuell eingeben.')});
   }
 }
 window.werkarCosting={mount,estimate,draft,history,alternatives,canReuse};
})();
