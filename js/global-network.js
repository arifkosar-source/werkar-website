const WKGlobal={
  "en":["Global Partner Network","E-Catalogue Library","Global expertise. Local commitment.","We are developing an international network of manufacturers and solution partners to support architectural projects in Canada.","Canada","Türkiye","Germany","China","Local project coordination","Potential manufacturing collaborations","Potential engineering and system collaborations","Potential manufacturing and product collaborations","Explore our catalogues","All collections","WERKAR Collection","Global Partner Collections","Technical Catalogues","Architectural Resources","All origins","Origin not specified","All product categories","Doors and windows","No catalogues match your selection.","Open catalogue","Catalogue content language: not verified","Product availability and Canadian compliance are confirmed individually for each project.","Contact us","Our company","Collection","Country of origin","Product category","ARCHILINE 2027","Existing published catalogue"],
  "fr":["Réseau mondial de partenaires","Bibliothèque de catalogues numériques","Expertise mondiale. Engagement local.","Nous développons un réseau international de fabricants et de partenaires pour accompagner les projets architecturaux au Canada.","Canada","Turquie","Allemagne","Chine","Coordination locale des projets","Collaborations industrielles envisagées","Collaborations techniques envisagées","Collaborations industrielles et produits envisagées","Découvrir nos catalogues","Toutes les collections","Collection WERKAR","Collections de partenaires internationaux","Catalogues techniques","Ressources architecturales","Toutes les origines","Origine non précisée","Toutes les catégories","Portes et fenêtres","Aucun catalogue ne correspond à votre sélection.","Ouvrir le catalogue","Langue du contenu : non vérifiée","La disponibilité et la conformité canadienne sont vérifiées pour chaque projet.","Nous contacter","Notre entreprise","Collection","Pays d’origine","Catégorie de produits","ARCHILINE 2027","Catalogue déjà publié"],
  "de":["Globales Partnernetzwerk","E-Katalogbibliothek","Globale Expertise. Lokales Engagement.","Wir entwickeln ein internationales Netzwerk von Herstellern und Lösungspartnern für Architekturprojekte in Kanada.","Kanada","Türkei","Deutschland","China","Lokale Projektkoordination","Geplante Fertigungskooperationen","Geplante Technik- und Systemkooperationen","Geplante Fertigungs- und Produktkooperationen","Kataloge entdecken","Alle Kollektionen","WERKAR Kollektion","Internationale Partnerkollektionen","Technische Kataloge","Architekturressourcen","Alle Herkunftsländer","Herkunft nicht angegeben","Alle Produktkategorien","Türen und Fenster","Keine passenden Kataloge gefunden.","Katalog öffnen","Katalogsprache: nicht verifiziert","Verfügbarkeit und kanadische Konformität werden projektbezogen geprüft.","Kontakt","Unser Unternehmen","Kollektion","Herkunftsland","Produktkategorie","ARCHILINE 2027","Bereits veröffentlichter Katalog"],
  "tr":["Küresel İş Ortaklığı Ağımız","E-Katalog Kütüphanesi","Küresel uzmanlık. Yerel bağlılık.","Kanada’daki mimari projeleri desteklemek için uluslararası üretici ve çözüm ortaklığı ağı geliştiriyoruz.","Kanada","Türkiye","Almanya","Çin","Yerel proje koordinasyonu","Planlanan üretim iş birlikleri","Planlanan mühendislik ve sistem iş birlikleri","Planlanan üretim ve ürün iş birlikleri","Kataloglarımızı keşfedin","Tüm koleksiyonlar","WERKAR Koleksiyonu","Küresel İş Ortağı Koleksiyonları","Teknik Kataloglar","Mimari Kaynaklar","Tüm menşeler","Menşe belirtilmemiş","Tüm ürün kategorileri","Kapı ve pencere","Seçiminize uygun katalog bulunamadı.","Kataloğu aç","Katalog içerik dili: doğrulanmadı","Ürün bulunabilirliği ve Kanada uygunluğu proje bazında doğrulanır.","İletişime geçin","Şirketimiz","Koleksiyon","Menşe ülkesi","Ürün kategorisi","ARCHILINE 2027","Mevcut yayımlanmış katalog"]
};

const catalogueExpansionText={
  en:{country:{tr:"Türkiye",cn:"China"},pending:"Catalogue file and publication permission are pending review.",unavailable:"Local reader unavailable until an approved source file is added.",maker:"Manufacturer"},
  tr:{country:{tr:"Türkiye",cn:"Çin"},pending:"Katalog dosyası ve yayın izni incelemesi bekleniyor.",unavailable:"Onaylı kaynak dosyası eklenene kadar yerel okuyucu kullanılamaz.",maker:"Üretici"},
  de:{country:{tr:"Türkei",cn:"China"},pending:"Katalogdatei und Veröffentlichungsfreigabe werden noch geprüft.",unavailable:"Der lokale Reader ist erst nach Freigabe und Bereitstellung der Datei verfügbar.",maker:"Hersteller"},
  fr:{country:{tr:"Turquie",cn:"Chine"},pending:"Le fichier du catalogue et l’autorisation de publication restent à vérifier.",unavailable:"Le lecteur local sera disponible après l’ajout d’un fichier autorisé.",maker:"Fabricant"}
};

const pendingCatalogues=[
  {id:"peksan",name:"PEKSAN 2026",maker:"PEKSAN",origin:"tr"},
  {id:"tali-doors",name:"TALI DOORS",maker:"TALI DOORS",origin:"cn"},
  {id:"kent-kapi-urban",name:"KENT KAPI Urban Seri",maker:"KENT KAPI",origin:"tr"}
];

(()=>{
  const language=window.werkarRequestedLanguage||"en";
  const labels=WKGlobal[language]||WKGlobal.en;
  const expansion=catalogueExpansionText[language]||catalogueExpansionText.en;
  const link=(url,index)=>{
    const anchor=document.createElement("a");
    anchor.href=url+"?lang="+language;
    anchor.textContent=labels[index];
    return anchor;
  };

  function addPendingCatalogues(){
    const grid=document.querySelector(".wk-global-grid");
    if(!grid||grid.dataset.expansionLoaded==="true")return;
    grid.dataset.expansionLoaded="true";

    const makerFilter=document.getElementById("maker");
    pendingCatalogues.forEach(catalogue=>{
      if(makerFilter&&!makerFilter.querySelector('option[value="'+catalogue.id+'"]')){
        makerFilter.add(new Option(catalogue.maker,catalogue.id));
      }
      const card=document.createElement("article");
      card.className="wk-global-card wk-catalogue-pending";
      card.dataset.category="doors";
      card.dataset.collection="partner";
      card.dataset.maker=catalogue.id;
      card.dataset.origin=catalogue.origin;

      const cover=document.createElement("div");
      cover.className="wk-catalogue-placeholder";
      cover.setAttribute("aria-hidden","true");
      cover.textContent=catalogue.name;
      const title=document.createElement("h2");
      title.textContent=catalogue.name;
      const maker=document.createElement("p");
      maker.textContent=catalogue.maker+" · "+expansion.country[catalogue.origin];
      const status=document.createElement("p");
      status.className="wk-catalogue-status";
      status.textContent=expansion.pending;
      const reader=document.createElement("button");
      reader.className="wk-global-cta";
      reader.type="button";
      reader.disabled=true;
      reader.setAttribute("aria-disabled","true");
      reader.textContent=expansion.unavailable;

      card.append(cover,title,maker,status,reader);
      grid.append(card);
    });

    const style=document.createElement("style");
    style.textContent=".wk-catalogue-placeholder{height:260px;display:grid;place-items:center;padding:20px;text-align:center;background:linear-gradient(135deg,#202830,#39434c);color:#fff;font-size:20px;font-weight:700}.wk-catalogue-status{color:#7b4f12!important;font-size:13px!important}.wk-catalogue-pending button.wk-global-cta{display:inline-block;max-width:100%;border:0;font:inherit;text-align:left;line-height:1.45;cursor:not-allowed;opacity:.7}";
    document.head.append(style);
  }

  function start(){
    const section=document.querySelector("#e-catalogues");
    if(section)section.append(link("catalogues.html",12));
    document.querySelectorAll("[data-wkg]").forEach(element=>element.textContent=labels[+element.dataset.wkg]);
    addPendingCatalogues();
  }
  document.addEventListener("DOMContentLoaded",start);
})();
