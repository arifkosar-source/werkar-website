(()=>{
 const form=document.getElementById("project_products-form");
 const lang=new URLSearchParams(location.search).get("lang")||document.documentElement.lang;
 const t=(tr,en,fr,de)=>({tr,en,fr,de}[lang]||en);
 const labels={
   qty:t("Adet","Quantity","Quantité","Anzahl"),
   width:t("En","Width","Largeur","Breite")+" (mm)",
   height:t("Boy","Height","Hauteur","Höhe")+" (mm)",
   finish:t("Renk / yüzey","Finish","Finition","Oberfläche"),
   direction:t("Açılış yönü","Opening direction","Ouverture","Öffnung"),
   location:t("Mahal","Location","Emplacement","Einbauort"),
   accessory:t("Aksesuar","Accessory","Accessoire","Zubehör")
 };
 const rows=document.createElement("div"),add=document.createElement("button"),total=form.elements.quantity;
 add.type="button";add.textContent=t("+ Ölçü ve özellik ekle","+ Add specifications","+ Ajouter des détails","+ Details hinzufügen");
 rows.className="wk-specs";form.querySelector("button[data-master]").before(rows,add);
 let nextVariant=1;
 function sum(){
   add.disabled=rows.childElementCount>=50;
   total.readOnly=!!rows.childElementCount;
   total.value=total.readOnly?[...rows.querySelectorAll('[data-key="qty"]')].reduce((n,input)=>n+Number(input.value),0):"";
 }
 function clear(){nextVariant=1;rows.replaceChildren();add.disabled=false;total.readOnly=false}
 form.addEventListener("reset",clear);
 form.elements.product_id.addEventListener("change",()=>{if(total.readOnly){clear();total.value=""}});
 add.onclick=()=>{
   const row=document.createElement("fieldset");
   const legend=document.createElement("legend");
   legend.textContent=t("Varyant","Variant","Variante","Variante")+" "+nextVariant++;
   row.append(legend);
   for(const [key,title] of Object.entries(labels)){
     const label=document.createElement("label"),input=document.createElement("input");
     input.dataset.key=key;label.textContent=title;
     if(["qty","width","height"].includes(key)){
       input.type="number";input.min="1";input.max="99999";input.step="1";
     }else input.maxLength=100;
     if(key==="qty"){
       input.required=true;input.value=rows.childElementCount?"1":total.value||"1";
       input.oninput=sum;
     }
     label.append(input);row.append(label);
   }
   const remove=document.createElement("button");remove.type="button";
   remove.textContent=t("Kaldır","Remove","Retirer","Entfernen");
   remove.onclick=()=>{row.remove();sum()};
   row.append(remove);rows.append(row);sum();
 };
 window.werkarVariants={
   read(){
     return [...rows.children].map(row=>{
       const spec={};
       for(const input of row.querySelectorAll("input")){
         if(input.value.trim())spec[input.dataset.key]=input.type==="number"?input.valueAsNumber:input.value.trim();
       }
       return spec;
     });
   },
   display(container,variants){
     for(const spec of variants){
       const line=document.createElement("div");
       line.textContent=Object.keys(labels).filter(k=>spec[k]).map(k=>labels[k]+" "+spec[k]).join(" · ");
       container.append(line);
     }
   }
 };
})();
