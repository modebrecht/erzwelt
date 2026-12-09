"use strict";
/* ============================================================
   VERBESSERUNG: WAS BRINGT SIE JETZT?

   Unter jeder Verbesserung im Wissensfeld eine Zeile: etwa wie viel CHF sie
   im Moment pro Monat bringt und nach wie vielen Monaten das Geld zurück ist.
   Oder warum sie gerade nichts bringt (die Leute kaufen schon alles, es fehlt
   kein Material, der Verkauf schafft schon alles).

   Anlass: Testlauf Einfach 6.12.2026. Verbesserungen für mehr Produktion
   machten 43 statt 39 Stück, das Lager quoll über, der Preis fiel um 35 %.
   Matty: «Yyy» (Wirkung am Knopf zeigen).

   Rechnung (gleichmässiger Monat, ohne Lager): je Produkt verkauft
   min(hergestellt, gekauft, Rest der Verkaufskraft) × Preis × 30, minus Lohn
   und Betriebskosten. Die Verbesserung wird probehalber angewendet:
   fabrik, Material (foerderung, ausbeute, durchsatz: nur wenn Material
   bremst), verkaufskraft, nachfrage (auch Ruf sofort), warenpreis, betrieb, lohn.
   Texte: texte.de.js (perkjetzt.*). Einhängen: module/wissen.js (perkJetzt).
   ============================================================ */
(function(){
  const t = (k, w) => textVon("perkjetzt." + k, w);
  const MATERIAL_ARTEN = ["foerderung", "ausbeute", "durchsatz"];

  // Laufende Fabriken je Produkt: Kapazität, gestern hergestellt, bremst Material?
  function produkte(){
    const r = {};
    for (const f of S.fabriken || []){
      if (f.restbau > 0 || f.arbeiter <= 0) continue;
      const def = PRODUKT[f.produkt], kap = Math.floor(f.arbeiter * def.proArbeiter * perkMult("fabrik"));
      const e = r[f.produkt] ||= {kap:0, ist:0, knapp:false};
      e.kap += kap; e.ist += Math.min(kap, f.heute ?? kap); e.knapp ||= !!f.knapp || (f.heute ?? kap) < kap;
    }
    return r;
  }

  // Monatsergebnis mit Faktoren m (1 = wie jetzt)
  function monat(m){
    const prod = produkte(), rufF = r => 0.65 + (klemm(r, 0, 100) / 100) * 0.7;
    const rufFaktor = rufF(S.ruf + (m.ruf || 0)) / rufF(S.ruf);
    let kraft = verkaufsKraft() * (m.verkaufskraft || 1), erloes = 0, zuViel = false;
    for (const p of Object.keys(PRODUKT)){
      const e = prod[p]; if (!e) continue;
      const kap = Math.floor(e.kap * (m.fabrik || 1));
      const hergestellt = e.knapp ? Math.min(kap, e.ist * (m.material || 1)) : kap;
      const gekauft = nachfrage(p) * (m.nachfrage || 1) * rufFaktor;
      if (hergestellt > gekauft * 1.03) zuViel = true;
      const stueck = Math.max(0, Math.min(hergestellt, gekauft, kraft));
      kraft -= stueck;
      const preis = PRODUKT[p].preis * dollarFaktor() * perkMult("warenpreis") * verkaufsMultiplikator() * (m.warenpreis || 1);
      erloes += stueck * preis * 30;
    }
    const kosten = lohnsumme() * (m.lohn || 1) + betriebskostenMonat() * (m.betrieb || 1);
    return {geld:erloes - kosten, zuViel};
  }

  function faktoren(perk){
    const m = {}, mult = perk.mult || {};
    for (const k of ["fabrik", "verkaufskraft", "nachfrage", "warenpreis", "betrieb", "lohn"]) if (mult[k]) m[k] = mult[k];
    const mat = MATERIAL_ARTEN.map(k => mult[k] || 1).reduce((a, b) => a * b, 1);
    if (mat !== 1) m.material = mat;
    if (perk.sofort?.ruf) m.ruf = perk.sofort.ruf;
    // Sichere Wirkung auf Einfach/Mittel (perkSicherPreis im Kern, 9.12.2026): Verkaufspreis +, mehr Stück = mehr Kundschaft
    const sicher = typeof perkSicherPreis === "function" ? perkSicherPreis(perk) : 0;
    if (sicher){ const bisher = perkMult("warenpreis") / perkMultOhneSicher();   // zählen zusammen (perkMult)
      m.warenpreis = (m.warenpreis || 1) * (bisher + sicher) / bisher;
      const kund = perkKundschaft(perk);
      if (kund > 1){ m.nachfrage = (m.nachfrage || 1) * kund; m.verkaufskraft = (m.verkaufskraft || 1) * kund; } }
    return m;
  }

  // Anteil der festen Preis-Wirkungen (ohne die sichere Wirkung, die zusammenzählt)
  function perkMultOhneSicher(){
    let f = 1;
    for (const id in S.perks){ const w = PERK_INDEX[id]?.perk.mult?.warenpreis; if (w) f *= w; }
    return f;
  }

  // {text, gut} für eine Verbesserung
  function wirkungJetzt(perk){
    const m = faktoren(perk);
    if (!Object.keys(m).length) return {text:perk.plus?.zufrieden ? t("zufrieden") : t("kein-geld"), gut:false};
    if (!Object.keys(produkte()).length) return {text:t("erst-fabrik"), gut:false};
    const vorher = monat({}), nachher = monat(m), plus = Math.round((nachher.geld - vorher.geld) / 100) * 100;
    const warnung = nachher.zuViel && (m.fabrik || m.material) ? " " + t("zu-viel") : "";
    if (plus >= 500){
      const monate = Math.max(1, Math.ceil(perkKosten(perk) / plus));
      return {text:t("bringt", {chf:chf(plus), n:monate}) + warnung, gut:!warnung};
    }
    // Warum nichts? Grund passend zur Art der Verbesserung
    const prod = produkte(), alleKaufen = Object.keys(prod).every(p => prod[p].ist >= nachfrage(p) * 0.97);
    const grund = m.material && !Object.values(prod).some(e => e.knapp) ? "kein-material"
      : m.verkaufskraft && !m.warenpreis ? "verkauf-reicht"
      : (m.fabrik || m.material) && alleKaufen ? "alle-kaufen" : "wenig";
    return {text:t(grund) + warnung, gut:false};
  }

  (window.__erzweltWissenTeile ||= {}).perkJetzt = function(segId){
    const seg = WISSEN.find(s => s.id === segId), perk = seg && naechsterPerk(seg);
    const knopf = document.querySelector("#lupeinhalt .perkkarte [data-tun='perk']");
    if (!perk || !knopf || tutorialLaeuft()) return;
    const w = wirkungJetzt(perk);
    knopf.insertAdjacentHTML("beforebegin", `<p class="perk-jetzt${w.gut ? " gut" : ""}">${w.text}</p>`);
  };
  window.__erzweltPerkJetzt = {wirkungJetzt, monat};

  const css = document.createElement("style");
  css.textContent = `.perkkarte p.perk-jetzt{margin:8px 0 10px;padding:7px 10px;border-radius:10px;background:#f3eee4;color:#5a4a33;font-size:var(--f1);font-weight:700;line-height:1.35}
    .perkkarte p.perk-jetzt.gut{background:#e3f5ec;color:#1d6e48}`;
  document.head.appendChild(css);
})();
