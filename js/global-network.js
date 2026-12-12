const WKGlobal={
  "en":["Global Partner Network","E-Catalogue Library","Global expertise. Local commitment.","We are developing an international network of manufacturers and solution partners to support architectural projects in Canada.","Canada","Türkiye","Germany","China","Local project coordination","Potential manufacturing collaborations","Potential engineering and system collaborations","Potential manufacturing and product collaborations","Explore our catalogues","All collections","WERKAR Collection","Global Partner Collections","Technical Catalogues","Architectural Resources","All origins","Origin not specified","All product categories","Doors and windows","No catalogues match your selection.","Open catalogue","Catalogue content language: not verified","Product availability and Canadian compliance are confirmed individually for each project.","Contact us","Our company","Collection","Country of origin","Product category","ARCHILINE 2027","Existing published catalogue"],
  "fr":["Réseau mondial de partenaires","Bibliothèque de catalogues numériques","Expertise mondiale. Engagement local.","Nous développons un réseau international de fabricants et de partenaires pour accompagner les projets architecturaux au Canada.","Canada","Turquie","Allemagne","Chine","Coordination locale des projets","Collaborations industrielles envisagées","Collaborations techniques envisagées","Collaborations industrielles et produits envisagées","Découvrir nos catalogues","Toutes les collections","Collection WERKAR","Collections de partenaires internationaux","Catalogues techniques","Ressources architecturales","Toutes les origines","Origine non précisée","Toutes les catégories","Portes et fenêtres","Aucun catalogue ne correspond à votre sélection.","Ouvrir le catalogue","Langue du contenu : non vérifiée","La disponibilité et la conformité canadienne sont vérifiées pour chaque projet.","Nous contacter","Notre entreprise","Collection","Pays d’origine","Catégorie de produits","ARCHILINE 2027","Catalogue déjà publié"],
  "de":["Globales Partnernetzwerk","E-Katalogbibliothek","Globale Expertise. Lokales Engagement.","Wir entwickeln ein internationales Netzwerk von Herstellern und Lösungspartnern für Architekturprojekte in Kanada.","Kanada","Türkei","Deutschland","China","Lokale Projektkoordination","Geplante Fertigungskooperationen","Geplante Technik- und Systemkooperationen","Geplante Fertigungs- und Produktkooperationen","Kataloge entdecken","Alle Kollektionen","WERKAR Kollektion","Internationale Partnerkollektionen","Technische Kataloge","Architekturressourcen","Alle Herkunftsländer","Herkunft nicht angegeben","Alle Produktkategorien","Türen und Fenster","Keine passenden Kataloge gefunden.","Katalog öffnen","Katalogsprache: nicht verifiziert","Verfügbarkeit und kanadische Konformität werden projektbezogen geprüft.","Kontakt","Unser Unternehmen","Kollektion","Herkunftsland","Produktkategorie","ARCHILINE 2027","Bereits veröffentlichter Katalog"],
  "tr":["Küresel İş Ortaklığı Ağımız","E-Katalog Kütüphanesi","Küresel uzmanlık. Yerel bağlılık.","Kanada’daki mimari projeleri desteklemek için uluslararası üretici ve çözüm ortaklığı ağı geliştiriyoruz.","Kanada","Türkiye","Almanya","Çin","Yerel proje koordinasyonu","Planlanan üretim iş birlikleri","Planlanan mühendislik ve sistem iş birlikleri","Planlanan üretim ve ürün iş birlikleri","Kataloglarımızı keşfedin","Tüm koleksiyonlar","WERKAR Koleksiyonu","Küresel İş Ortağı Koleksiyonları","Teknik Kataloglar","Mimari Kaynaklar","Tüm menşeler","Menşe belirtilmemiş","Tüm ürün kategorileri","Kapı ve pencere","Seçiminize uygun katalog bulunamadı.","Kataloğu aç","Katalog içerik dili: doğrulanmadı","Ürün bulunabilirliği ve Kanada uygunluğu proje bazında doğrulanır.","İletişime geçin","Şirketimiz","Koleksiyon","Menşe ülkesi","Ürün kategorisi","ARCHILINE 2027","Mevcut yayımlanmış katalog"]
};

(()=>{
  const language=window.werkarRequestedLanguage||"en";
  const labels=WKGlobal[language]||WKGlobal.en;
  const link=(url,index)=>{
    const anchor=document.createElement("a");
    anchor.href=url+"?lang="+language;
    anchor.textContent=labels[index];
    return anchor;
  };

  function start(){
    const section=document.querySelector("#e-catalogues");
    if(section)section.append(link("catalogues.html",12));
    document.querySelectorAll("[data-wkg]").forEach(element=>element.textContent=labels[+element.dataset.wkg]);
  }
  document.addEventListener("DOMContentLoaded",start);
})();
