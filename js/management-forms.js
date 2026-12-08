(() => {
  const { countries, currencies } = window.werkarFormData;
  const locale = document.documentElement.lang || "en";
  const display = type => new Intl.DisplayNames(locale, { type });
  const regions = display("region");
  const currencyNames = display("currency");
  const tr = (en, turkish, french, german) => ({ tr: turkish, fr: french, de: german })[locale] || en;
  const fold = text => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replaceAll("ı", "i");
  const option = (value, label = value) => ({ value, label });
  const byId = id => document.getElementById(id);
  const field = (form, name) => byId(form).elements.namedItem(name);
  const controls = new Map();

  function combo(original, options, createLabel) {
    if (!original) return null;
    const shell = document.createElement("span");
    shell.className = "form-combobox";
    const input = document.createElement("input");
    input.type = "text";
    input.autocomplete = "off";
    input.required = original.required;
    input.placeholder = tr("Type to search", "Aramak için yazın", "Saisir pour rechercher", "Zum Suchen eingeben");
    const list = document.createElement("ul");
    list.id = "options-" + original.form.id + "-" + original.name;
    list.className = "form-options";
    list.hidden = true;
    list.setAttribute("role", "listbox");
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", list.id);
    input.setAttribute("aria-expanded", "false");
    if (original.labels?.[0]?.htmlFor) {
      input.id = original.id + "-search";
      original.labels[0].htmlFor = input.id;
    } else {
      input.setAttribute("aria-label", original.closest("label")?.textContent.trim() || original.name);
    }
    const maxLength = original.maxLength;
    const required = original.required;
    original.required = false;
    original.hidden = true;
    original.after(shell);
    shell.append(input, list);
    let selected, matches = [], active = -1, searching = false;

    function close() {
      list.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
    }
    function validate() {
      input.setCustomValidity((searching || !selected) && (required || input.value.trim())
        ? tr("Choose an option from the list.", "Listeden bir seçenek seçin.", "Choisissez une option de la liste.", "Wählen Sie einen Eintrag aus der Liste.")
        : "");
    }
    function sync() {
      searching = false;
      selected = options.find(item => item.value === original.value);
      input.value = selected?.label || "";
      validate();
      close();
    }
    function set(value, notify = false) {
      const changed = original.value !== value;
      original.value = value;
      sync();
      if (notify && changed) original.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function choose(item) {
      if (item.create && !options.some(entry => entry.value === item.value)) options.push(option(item.value));
      set(item.value, true);
    }
    function highlight(index) {
      active = index;
      Array.from(list.children).forEach((el, i) => el.setAttribute("aria-selected", String(i === active)));
      if (active >= 0) {
        input.setAttribute("aria-activedescendant", list.children[active].id);
        list.children[active].scrollIntoView?.({ block: "nearest" });
      }
    }
    function show(query = "") {
      const search = fold(query.trim());
      matches = options.filter(item => fold(item.label + " " + item.value).includes(search)).slice(0, 40);
      const value = query.trim();
      if (createLabel && value && value.length <= (maxLength > 0 ? maxLength : 180) &&
          !options.some(item => fold(item.label) === search)) {
        matches.push({ value, label: createLabel + ": " + value, create: true });
      }
      list.replaceChildren(...matches.map((item, i) => {
        const li = document.createElement("li");
        li.id = list.id + "-" + i;
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", "false");
        li.textContent = item.label;
        li.addEventListener("mousedown", event => event.preventDefault());
        li.addEventListener("click", () => choose(item));
        return li;
      }));
      if (!matches.length) {
        const empty = document.createElement("li");
        empty.setAttribute("role", "presentation");
        empty.textContent = tr("No matches", "Sonuç yok", "Aucun résultat", "Keine Treffer");
        list.append(empty);
      }
      active = -1;
      input.removeAttribute("aria-activedescendant");
      list.hidden = false;
      input.setAttribute("aria-expanded", "true");
    }
    input.addEventListener("focus", () => show(selected && !searching ? "" : input.value));
    input.addEventListener("click", () => { if (list.hidden) show(selected && !searching ? "" : input.value); });
    input.addEventListener("input", () => {
      searching = true;
      validate();
      show(input.value);
    });
    input.addEventListener("blur", () => {
      if (searching && selected) sync();
      else close();
    });
    input.addEventListener("keydown", event => {
      if (event.key === "Escape" && !list.hidden) {
        event.preventDefault();
        sync();
      } else if (["ArrowDown", "ArrowUp"].includes(event.key)) {
        event.preventDefault();
        if (list.hidden) show(selected && !searching ? "" : input.value);
        if (matches.length) highlight(active < 0
          ? (event.key === "ArrowDown" ? 0 : matches.length - 1)
          : (active + matches.length + (event.key === "ArrowDown" ? 1 : -1)) % matches.length);
      } else if (event.key === "Enter" && !list.hidden && matches.length && (active >= 0 || searching || !selected)) {
        event.preventDefault();
        choose(matches[active < 0 ? 0 : active]);
      }
    });
    original.form.addEventListener("reset", () => queueMicrotask(sync));
    const control = {
      set, sync, input,
      update(items, preserve = false) {
        const previous = original.value;
        options = items;
        set(preserve && options.some(item => item.value === previous) ? previous : "");
      }
    };
    controls.set(original, control);
    sync();
    return control;
  }

  const countryOptions = Object.keys(countries).map(code => option(code, code + " - " + regions.of(code)));
  const currencyOptions = currencies.map(code => {
    const symbol = new Intl.NumberFormat(locale, { style: "currency", currency: code, currencyDisplay: "narrowSymbol" })
      .formatToParts(0).find(part => part.type === "currency")?.value;
    return option(code, code + " - " + currencyNames.of(code) + (symbol && symbol !== code ? " (" + symbol + ")" : ""));
  });
  for (const id of ["project", "quotations-form", "quotation_costs-form", "fx_rates-form",
    "cost_entries-form", "cost_conversions-form", "fx-lookup-form", "cost-report-form", "finance-form"]) {
    for (const name of ["currency", "base_currency", "source_currency", "target_currency"]) {
      const original = field(id, name);
      if (!original) continue;
      if (original.matches("select")) {
        const replacement = document.createElement("input");
        replacement.name = original.name;
        replacement.defaultValue = original.value;
        replacement.required = true;
        original.replaceWith(replacement);
        combo(replacement, currencyOptions);
      } else {
        combo(original, currencyOptions);
      }
    }
  }

  const createCity = tr("Use this city", "Bu şehri kullan", "Utiliser cette ville", "Diese Stadt verwenden");
  function locationFields(id, defaultCode) {
    const country = field(id, "country_code");
    const city = field(id, "city");
    const cityPicker = combo(city, [], createCity);
    const countryPicker = combo(country, countryOptions);
    const phone = field(id, "phone");
    const currency = field(id, "base_currency");
    let lastCountry;
    function update() {
      const code = country.value;
      if (lastCountry === code) return;
      lastCountry = code;
      const [suggested = "", callingCode = "", cities = []] = countries[code] || [];
      cityPicker.update(cities.map(value => option(value)));
      cityPicker.input.disabled = !code;
      if (currency) controls.get(currency).set(suggested);
      if (phone) {
        phone.value = callingCode ? "+" + callingCode + " " : "";
        phone.placeholder = phone.value;
        phone.setCustomValidity("");
      }
    }
    country.defaultValue = defaultCode || "";
    countryPicker.set(country.defaultValue);
    update();
    country.addEventListener("change", update);
    country.form.addEventListener("reset", () => queueMicrotask(() => {
      lastCountry = undefined;
      update();
    }));
    if (!phone) return;
    phone.type = "tel";
    phone.autocomplete = "tel";
    phone.inputMode = "tel";
    const parse = () => {
      const code = country.value;
      const prefix = countries[code]?.[1];
      const value = phone.value.trim();
      if (!value || value === "+" + prefix) return null;
      return window.libphonenumber.parsePhoneNumberFromString(value, { defaultCountry: code || undefined, extract: false });
    };
    phone.addEventListener("input", () => {
      phone.setCustomValidity("");
      if (phone.selectionStart !== phone.value.length) return;
      const code = country.value;
      const value = phone.value;
      if (value.trim() === "+" + countries[code]?.[1]) return;
      phone.value = new window.libphonenumber.AsYouType(code || undefined).input(value);
    });
    phone.addEventListener("blur", () => {
      const number = parse();
      const code = country.value;
      const value = phone.value.trim();
      if (!value || value === "+" + countries[code]?.[1]) return;
      const valid = number?.isValid() && number.countryCallingCode === countries[code]?.[1] && (!number.country || number.country === code);
      phone.setCustomValidity(valid ? "" : tr("Enter a valid phone number for the selected country.", "Seçilen ülke için geçerli bir telefon numarası girin.", "Saisissez un numéro valide pour le pays sélectionné.", "Geben Sie eine gültige Telefonnummer für das ausgewählte Land ein."));
      if (valid) phone.value = number.formatInternational();
    });
    country.form.addEventListener("submit", event => {
      phone.dispatchEvent(new Event("blur"));
      if (!phone.reportValidity()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      const displayValue = phone.value;
      const normalized = parse()?.number || "";
      phone.value = normalized;
      queueMicrotask(() => { if (phone.value === normalized) phone.value = displayValue; });
    }, true);
  }
  locationFields("project", "CA");
  locationFields("suppliers-form", "");
  for (const name of ["origin_country", "destination_country"]) combo(field("shipments-form", name), countryOptions);

  const classifications = [
    ["residential_low_rise", "residential", "Residential - Low-Rise (Part 9)", "Konut - Az katlı (Bölüm 9)", "Résidentiel - Faible hauteur (partie 9)", "Wohnen - Niedrigbau (Teil 9)"],
    ["residential_multi_unit", "residential", "Residential - Multi-Unit / High-Rise (Part 3)", "Konut - Çok birimli / yüksek katlı (Bölüm 3)", "Résidentiel - Collectif / grande hauteur (partie 3)", "Wohnen - Mehrfamilien- / Hochhaus (Teil 3)"],
    ["commercial_retail", "commercial", "Commercial & Retail", "Ticari ve perakende", "Commerce et vente au détail", "Gewerbe und Einzelhandel"],
    ["institutional_assembly", "other", "Institutional & Assembly", "Kurumsal ve toplu kullanım", "Institutionnel et rassemblement", "Institutionen und Versammlungsstätten"],
    ["industrial_warehouse", "industrial", "Industrial & Warehouse", "Endüstriyel ve depolama", "Industrie et entrepôts", "Industrie und Lager"],
    ["infrastructure_civil", "other", "Infrastructure & Civil Works", "Altyapı ve kamu işleri", "Infrastructure et génie civil", "Infrastruktur und Tiefbau"],
    ["renovation_tenant_improvement", "other", "Renovation & Tenant Improvement", "Tadilat ve iç mekân iyileştirme", "Rénovation et aménagement locatif", "Sanierung und Mieterausbau"]
  ];
  const project = byId("project");
  const oldType = field("project", "project_type");
  const type = document.createElement("input");
  type.name = "project_classification";
  type.required = true;
  oldType.replaceWith(type);
  combo(type, classifications.map(([code, , ...names]) => option(code, tr(...names))));
  const family = document.createElement("input");
  family.type = "hidden";
  family.name = "project_type";
  project.append(family);
  type.addEventListener("change", () => {
    family.value = classifications.find(([code]) => code === type.value)?.[1] || "";
  });
  project.addEventListener("reset", () => { family.value = ""; });

  const divisions = [
    ["03", "Concrete", "Beton", "Béton", "Beton"],
    ["04", "Masonry", "Duvar işleri", "Maçonnerie", "Mauerwerk"],
    ["05", "Metals", "Metaller", "Métaux", "Metalle"],
    ["06", "Wood, Plastics & Composites", "Ahşap, plastik ve kompozit", "Bois, plastiques et composites", "Holz, Kunststoffe und Verbundstoffe"],
    ["07", "Thermal & Moisture Protection", "Isı ve nem yalıtımı", "Protection thermique et contre l’humidité", "Wärme- und Feuchteschutz"],
    ["08", "Openings - Doors & Windows", "Açıklıklar - Kapı ve pencere", "Ouvertures - Portes et fenêtres", "Öffnungen - Türen und Fenster"],
    ["09", "Finishes", "İnce yapı ve kaplama", "Finitions", "Ausbau und Oberflächen"],
    ["10", "Specialties", "Özel imalatlar", "Équipements spéciaux", "Spezialbauteile"],
    ["21", "Fire Suppression", "Yangın söndürme", "Protection incendie", "Brandbekämpfung"],
    ["22", "Plumbing", "Sıhhi tesisat", "Plomberie", "Sanitär"],
    ["23", "HVAC", "Isıtma, havalandırma ve iklimlendirme", "Chauffage, ventilation et climatisation", "Heizung, Lüftung und Klima"],
    ["26", "Electrical", "Elektrik", "Électricité", "Elektro"],
    ["31", "Earthwork", "Toprak işleri", "Terrassement", "Erdarbeiten"],
    ["32", "Exterior Improvements", "Çevre düzenlemesi", "Aménagement extérieur", "Außenanlagen"],
    ["33", "Utilities", "Altyapı hatları", "Réseaux", "Versorgungsnetze"]
  ];
  const category = field("products-form", "category");
  const categories = divisions.map(([code, english, ...names]) =>
    option(code + " - " + english, code + " - " + tr(english, ...names)));
  const categoryPicker = combo(category, categories,
    tr("Add new group", "Yeni grup ekle", "Ajouter un groupe", "Neue Gruppe hinzufügen"));
  document.addEventListener("werkar:products", event => {
    const saved = event.detail.map(product => product.category).filter(Boolean);
    const known = new Set(categories.map(entry => entry.value));
    categoryPicker.update([...categories, ...Array.from(new Set(saved)).filter(value => !known.has(value)).map(value => option(value))], true);
  });

  const market = field("product_compliance-form", "market_country");
  const requirement = field("product_compliance-form", "requirement");
  const worldStandards = ["ISO 9001", "ISO Standards"];
  const europe = ["CE Marking", "EN Standards", ...worldStandards];
  const standardOptions = {
    CA: ["CSA (Canadian Standards Association)", "ULC (Underwriters Laboratories of Canada)", "cULus",
      "CCMC (Canadian Construction Materials Centre)", "NBC Compliance", "ENERGY STAR Canada"],
    US: ["UL", "ASTM", "ANSI", "FCC", "EPA"],
    EU: europe,
    TR: ["TSE", ...europe]
  };
  const europeanUnion = new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE".split(" "));
  const requirementPicker = combo(requirement, [],
    tr("Use another standard", "Başka standart kullan", "Utiliser une autre norme", "Andere Norm verwenden"));
  combo(market, [...countryOptions, option("EU", "EU - " + regions.of("EU"))]);
  function updateStandards() {
    const choices = standardOptions[market.value] || (europeanUnion.has(market.value) ? europe : worldStandards);
    requirementPicker.update(choices.map(value => option(value)));
    requirementPicker.input.disabled = !market.value;
  }
  market.addEventListener("change", updateStandards);
  market.form.addEventListener("reset", () => queueMicrotask(updateStandards));
  updateStandards();

  for (const [form, name, hint] of [
    ["suppliers-form", "name", "organization"], ["suppliers-form", "website", "url"],
    ["suppliers-form", "contact_name", "name"], ["suppliers-form", "email", "email"]
  ]) field(form, name).autocomplete = hint;
  const responsible = field("project", "responsible");
  const people = document.createElement("datalist");
  people.id = "project-responsible-options";
  responsible.setAttribute("list", people.id);
  responsible.autocomplete = "name";
  responsible.after(people);
  document.addEventListener("werkar:projects", event => {
    people.replaceChildren(...Array.from(new Set(event.detail.map(row => row.responsible).filter(Boolean)))
      .map(name => new Option(name)));
  });

  const rateForm = byId("fx_rates-form");
  const source = field("fx_rates-form", "source_currency");
  const target = field("fx_rates-form", "target_currency");
  const date = field("fx_rates-form", "rate_date");
  const rate = field("fx_rates-form", "rate_decimal");
  const sourceName = field("fx_rates-form", "source_name");
  const sourceReference = field("fx_rates-form", "source_reference");
  const status = byId("latest-rate-status");
  const refresh = byId("fx-refresh");
  let revision = 0, controller, generated = false;
  function cancelRate() {
    revision++;
    controller?.abort();
    refresh.disabled = !source.value || !target.value || source.value === target.value;
  }
  function clearRate() {
    rate.value = "";
    sourceName.value = "";
    sourceReference.value = "";
    generated = false;
  }
  function manualRate() {
    cancelRate();
    if (generated || sourceName.value === "Frankfurter") {
      sourceName.value = "";
      sourceReference.value = "";
    }
    generated = false;
    status.textContent = tr("Manual rate. Enter its source and reference.", "Manuel kur. Kaynağı ve referansı girin.",
      "Taux manuel. Indiquez la source et la référence.", "Manueller Kurs. Quelle und Referenz eingeben.");
  }
  async function suggestRate(force = false) {
    cancelRate();
    const current = revision;
    const base = source.value, quote = target.value;
    const previousGenerated = generated;
    if (!force) {
      clearRate();
      if (previousGenerated) date.value = "";
    }
    status.textContent = "";
    const sameCurrency = base && quote && base === quote;
    if (quote) controls.get(target).input.setCustomValidity(sameCurrency ? tr("Choose a different currency.",
      "Farklı bir para birimi seçin.", "Choisissez une autre devise.", "Wählen Sie eine andere Währung.") : "");
    if (!base || !quote || sameCurrency) return;
    controller = new AbortController();
    refresh.disabled = true;
    status.textContent = tr("Looking up the latest reference rate…", "Güncel referans kur aranıyor…",
      "Recherche du dernier taux de référence…", "Aktueller Referenzkurs wird gesucht…");
    try {
      const params = new URLSearchParams({ mode: "latest", base, quote });
      if (force) params.set("refresh", "1");
      const response = await fetch("/api/admin/fx_lookup?" + params, { signal: controller.signal });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (current !== revision) return;
      for (const name of ["rate_date", "rate_decimal", "source_name", "source_reference"]) field("fx_rates-form", name).value = data[name];
      generated = true;
      const timestamp = new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short" });
      const label = data.stale ? tr("Cached reference", "Önbellekteki referans", "Référence en cache", "Gespeicherte Referenz")
        : tr("Reference rate", "Referans kur", "Taux de référence", "Referenzkurs");
      status.textContent = label + " · " + data.rate_date + " · " +
        tr("Retrieved", "Alınma zamanı", "Récupéré", "Abgerufen") + " " + timestamp.format(new Date(data.fetched_at));
    } catch {
      if (current === revision) status.textContent = tr("Reference unavailable. Enter a rate manually.", "Referans kur alınamadı. Kuru elle girin.",
        "Référence indisponible. Saisissez un taux.", "Referenz nicht verfügbar. Kurs manuell eingeben.");
    } finally {
      if (current === revision) refresh.disabled = false;
    }
  }
  source.addEventListener("change", () => suggestRate());
  target.addEventListener("change", () => suggestRate());
  refresh.addEventListener("click", () => suggestRate(true));
  rate.addEventListener("input", manualRate);
  date.addEventListener("change", () => {
    if (generated) clearRate();
    manualRate();
  });
  sourceName.addEventListener("input", cancelRate);
  sourceReference.addEventListener("input", cancelRate);
  rateForm.addEventListener("reset", () => { cancelRate(); refresh.disabled = true; generated = false; status.textContent = ""; });
  document.addEventListener("werkar:historic-rate", () => {
    cancelRate();
    generated = true;
    controls.get(source).sync();
    controls.get(target).sync();
    status.textContent = sourceName.value + " · " + date.value;
  });
})();
