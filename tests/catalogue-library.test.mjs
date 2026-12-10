import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const script = readFileSync(new URL("../js/global-network.js", import.meta.url), "utf8");
const expected = [
  { id: "peksan", name: "PEKSAN 2026", origin: "tr" },
  { id: "tali-doors", name: "TALI DOORS", origin: "cn" },
  { id: "kent-kapi-urban", name: "KENT KAPI Urban Seri", origin: "tr" }
];
const translatedPending = {
  en: "Catalogue file and publication permission are pending review.",
  tr: "Katalog dosyası ve yayın izni incelemesi bekleniyor.",
  de: "Katalogdatei und Veröffentlichungsfreigabe werden noch geprüft.",
  fr: "Le fichier du catalogue et l’autorisation de publication restent à vérifier."
};

function render(language) {
  class Element {
    constructor(tagName) {
      this.tagName = tagName.toUpperCase();
      this.dataset = {};
      this.children = [];
      this.attributes = {};
      this.textContent = "";
      this.disabled = false;
    }
    append(...items) { this.children.push(...items); }
    setAttribute(name, value) { this.attributes[name] = value; }
    querySelector() { return null; }
    add(option) { this.children.push(option); }
  }

  const grid = new Element("div");
  const maker = new Element("select");
  let onReady;
  const document = {
    head: new Element("head"),
    querySelector(selector) { return selector === ".wk-global-grid" ? grid : null; },
    querySelectorAll() { return []; },
    getElementById(id) { return id === "maker" ? maker : null; },
    createElement(tagName) { return new Element(tagName); },
    addEventListener(event, callback) { if (event === "DOMContentLoaded") onReady = callback; }
  };
  class Option {
    constructor(text, value) {
      this.text = text;
      this.value = value;
    }
  }
  vm.runInNewContext(script, {
    document,
    window: { werkarRequestedLanguage: language },
    Option
  });
  onReady();
  return { grid, maker };
}

for (const language of ["en", "tr", "de", "fr"]) {
  test(`adds localized pending catalogue cards in ${language}`, () => {
    const { grid, maker } = render(language);
    assert.equal(grid.children.length, 3);
    assert.deepEqual(
      grid.children.map(card => ({
        maker: card.dataset.maker,
        origin: card.dataset.origin,
        name: card.children[1].textContent
      })),
      expected.map(item => ({ maker: item.id, origin: item.origin, name: item.name }))
    );
    for (const card of grid.children) {
      assert.equal(card.children[3].textContent, translatedPending[language]);
      assert.equal(card.children[4].disabled, true);
      assert.equal(card.children[4].attributes["aria-disabled"], "true");
      assert.equal(card.children[4].tagName, "BUTTON");
    }
    assert.deepEqual(
      maker.children.map(option => option.value),
      expected.map(item => item.id)
    );
  });
}
