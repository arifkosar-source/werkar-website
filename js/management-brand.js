(() => {
  const locale = document.documentElement.lang;
  const tr = locale === "tr";
  const t = (en, turkish) => tr ? turkish : en;
  const words = {
    settings: t("Brand & corporate settings", "Marka ve Kurumsal Ayarlar"),
    name: t("Company name", "Firma adı"), color: t("Primary color", "Kurumsal ana renk"),
    website: t("Website", "Web sitesi"), contact: t("Contact footer", "İletişim alt bilgisi"),
    main: t("Main logo", "Ana logo"), light: t("Light background logo", "Açık zemin logosu"),
    dark: t("Dark background logo", "Koyu zemin logosu"), favicon: t("Favicon", "Tarayıcı ikonu"),
    print: t("Print / PDF", "Yazdır / PDF"), close: t("Close", "Kapat")
  };
  for (const element of document.querySelectorAll("[data-brand-label]")) {
    element.textContent = words[element.dataset.brandLabel];
  }
  document.querySelector('[data-panel-page="brand-center"]').textContent = words.settings;
  const form = document.getElementById("brand-form");
  const status = document.getElementById("brand-status");
  const dialog = document.getElementById("brand-print");
  const paper = document.getElementById("brand-paper");
  const printStatus = document.getElementById("brand-print-status");
  const printButton = document.getElementById("brand-print-submit");
  const slots = ["main", "light", "dark", "favicon"];
  let revision, pendingRefresh, loadSequence = 0;
  async function request(path, options) {
    const response = await fetch(path, {cache:"no-store", ...options});
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || response.statusText);
    return body;
  }
  function apply(brand) {
    if (window.werkarBrand?.revision === brand.revision) return;
    window.werkarBrand = {name:brand.brand_name, website:brand.website, contact:brand.contact, revision:brand.revision};
    for (const label of document.querySelectorAll("[data-brand-name]")) label.textContent = brand.brand_name;
    for (const logo of document.querySelectorAll("[data-brand-logo]")) {
      logo.src = brand.images[logo.dataset.brandLogo];
      if (logo.hasAttribute("data-brand-logo-label")) logo.alt = brand.brand_name;
      logo.hidden = false;
    }
    document.title = brand.brand_name + " | " + document.querySelector('[data-t="title"]').textContent;
    document.getElementById("brand-favicon").href = brand.images.favicon;
    const channels = brand.primary_color.slice(1).match(/../g).map(value => {
      const channel = parseInt(value, 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    const luminance = channels[0]*0.2126 + channels[1]*0.7152 + channels[2]*0.0722;
    document.documentElement.style.setProperty("--brand-primary", brand.primary_color);
    document.documentElement.style.setProperty("--brand-on-primary", luminance > 0.179 ? "#000" : "#fff");
  }
  function refresh() {
    pendingRefresh ||= request("/api/branding").then(apply).catch(() => {}).finally(() => {pendingRefresh = null;});
    return pendingRefresh;
  }
  function showSettings(brand) {
    revision = brand.revision;
    for (const key of ["brand_name", "primary_color", "website", "contact"]) form.elements[key].value = brand[key];
    for (const field of form.elements) field.disabled = brand.editable === false;
    for (const slot of slots) {
      const preview = form.querySelector('[data-brand-preview="' + slot + '"]');
      preview.src = brand.images[slot];
      preview.hidden = false;
    }
    status.textContent = brand.editable === false ?
      t("Brand storage is unavailable in this environment.", "Bu ortamda marka ayarları henüz kaydedilemiyor.") : "";
  }
  document.addEventListener("werkar:brand-open", async () => {
    const sequence = ++loadSequence;
    form.reset();
    for (const field of form.elements) field.disabled = true;
    try {
      const brand = await request("/api/admin/branding");
      if (sequence === loadSequence) showSettings(brand);
    } catch (error) {if (sequence === loadSequence) status.textContent = error.message;}
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(form);
    const assets = {};
    event.submitter.disabled = true;
    try {
      for (const slot of slots) {
        const file = data.get(slot);
        if (!file?.size) continue;
        if (file.size > 131250) throw new Error(t("Each logo must fit within 128 KiB.", "Her logo en fazla 128 KiB olabilir."));
        const bytes = new Uint8Array(await file.arrayBuffer());
        let binary = "";
        for (let i=0; i<bytes.length; i+=8192) binary += String.fromCharCode(...bytes.subarray(i,i+8192));
        const type = file.type || (/\.svg$/i.test(file.name) ? "image/svg+xml" : "image/png");
        assets[slot] = {type, base64:btoa(binary)};
      }
      await pendingRefresh;
      const brand = await request("/api/admin/branding", {
        method:"POST", headers:{"content-type":"application/json"},
        body:JSON.stringify({name:data.get("brand_name"), color:data.get("primary_color"),
          website:data.get("website"), contact:data.get("contact"), assets, revision})
      });
      form.reset();
      showSettings(brand);
      apply(brand);
      status.textContent = t("Brand settings saved.", "Marka ayarları kaydedildi.");
    } catch (error) {status.textContent = error.message;}
    finally {event.submitter.disabled = false;}
  });
  function add(parent, tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  }
  let printSequence = 0;
  document.addEventListener("werkar:print-document", async event => {
    const sequence = ++printSequence;
    paper.replaceChildren();
    printStatus.textContent = t("Loading document…", "Belge yükleniyor…");
    printButton.disabled = true;
    if (!dialog.open) dialog.showModal();
    try {
      const {type,record,branding} = await request("/api/admin/branded_document?" + new URLSearchParams(event.detail));
      if (sequence !== printSequence || !dialog.open || paper.childElementCount) return;
      const letterhead = add(paper,"div","");
      letterhead.className = "brand-letterhead";
      const logo = add(letterhead,"img","");
      logo.alt = "";
      logo.src = branding.images.main;
      add(letterhead,"strong",branding.brand_name);
      if (branding.website) add(letterhead,"p",branding.website);
      if (branding.contact) add(letterhead,"p",branding.contact);
      add(paper,"h2", {quotation:t("Quotation","Teklif"),order:t("Purchase order","Satın alma siparişi"),
        certificate:t("Compliance record","Uygunluk kaydı")}[type]);
      const fields = add(paper,"dl","");
      for (const [key,value] of Object.entries(record)) {
        if (value === null || value === "") continue;
        add(fields,"dt",key.replaceAll("_"," "));
        add(fields,"dd",value);
      }
      printStatus.textContent = "";
      printButton.disabled = false;
    } catch (error) {if (sequence === printSequence && !paper.childElementCount) printStatus.textContent = error.message;}
  });
  printButton.addEventListener("click", () => window.print());
  document.addEventListener("visibilitychange", () => {if (!document.hidden) refresh();});
  setInterval(() => {if (!document.hidden) refresh();}, 15000);
  refresh();
})();
