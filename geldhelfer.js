"use strict";
/* ============================================================
   GELDHELFER

   Wird die Kasse knapp (nur «Einfach») oder ist sie im Minus (jede Stufe),
   zeigt die Kasse oben eine Marke. Antippen öffnet eine Blase
   (engpass-marken.js) mit dem wichtigsten Grund aus dem Spielstand:
   Personen ohne Aufgabe, Ware ohne Verkauf, Fabrik ohne Personal oder ohne
   Material, noch keine Fabrik … Dazu Kosten und Einnahmen pro Monat und wie
   lange das Geld noch reicht.

   Knapp heisst: Kasse unter null, oder weniger als zwei Monate Löhne und
   Betrieb, oder bei Verlust weniger als drei Monate Verlust.
   Nur Anzeige: ändert nichts am Spiel.
   ============================================================ */
(function(){
  const VERSION = 1;
  const t = (k, w) => textVon("geldhelfer." + k, w);

  /* Einnahmen der letzten Tage (nur für die Anzeige, nicht gespeichert) */
  const verlauf = [];
  (window.__erzweltTagTeile ||= {}).geldhelfer = () => {
    verlauf.push({tag:S.tag, ein:S.eingenommen});
    while (verlauf.length > 31) verlauf.shift();
  };
  function einnahmenProMonat(){
    if (verlauf.length < 8) return null;
    const a = verlauf[0], b = verlauf[verlauf.length - 1];
    return Math.max(0, (b.ein - a.ein) / Math.max(1, b.tag - a.tag) * 30);
  }

  function lage(){
    if (tutorialLaeuft() || S.ende) return null;
    const kosten = lohnsumme() + betriebskostenMonat();
    const ein = einnahmenProMonat();
    const netto = ein === null ? null : ein - kosten;
    // Im Minus: auf jeder Stufe. Knapp (gelb): nur auf «Einfach».
    const knapp = S.kasse < 0 || (S.schwierigkeit === "einfach" &&
      ((kosten > 0 && S.kasse < 2 * kosten) || (netto !== null && netto < 0 && S.kasse < -3 * netto)));
    return knapp ? {kosten, ein, netto} : null;
  }

  function gruende(){
    const out = [];
    const frei = freieArbeiter();
    if (frei > 0) out.push({ziel:"team", text:t("frei", {n:frei, kosten:geldMarke(frei * LOHN_OHNE_EINSATZ, "kosten", textVon("geld.pro-monat"))})});
    const lager = Math.round(warenLager()), kraft = verkaufsKraft();
    if (lager > 0 && kraft === 0) out.push({ziel:"markt", text:t("keineVerkaeufer", {n:lager})});
    else if (kraft > 0 && lager > kraft * 10) out.push({ziel:"markt", text:t("lagerVoll", {n:lager, kraft})});
    const fertig = S.fabriken.filter(f => f.restbau === 0);
    if (!S.fabriken.length) out.push({ziel:null, text:t("keineFabrik")});
    else if (!fertig.length) out.push({ziel:null, text:t("fabrikImBau", {tage:Math.min(...S.fabriken.map(f => f.restbau))})});
    const leer = fertig.find(f => f.arbeiter === 0);
    if (leer) out.push({ziel:null, text:t("fabrikLeer", {name:PRODUKT[leer.produkt].name})});
    const wartet = fertig.find(f => f.arbeiter > 0 && Object.keys(PRODUKT[f.produkt].rezept)
      .some(k => (S.mat[k] || 0) < PRODUKT[f.produkt].rezept[k]));
    if (wartet){
      const fehlt = Object.keys(PRODUKT[wartet.produkt].rezept).filter(k => (S.mat[k] || 0) < PRODUKT[wartet.produkt].rezept[k]);
      out.push({ziel:null, text:t("fabrikWartet", {name:PRODUKT[wartet.produkt].name, fehlt:fehlt.map(k => MATERIAL[k].name).join(", ")})});
    }
    if (out.length < 2){
      const h = window.__erzweltWissenTeile?.hinweis?.();
      if (h && h[0]) out.push({ziel:null, text:`<b>${h[0]}</b> ${h[1] || ""}`});
    }
    if (!out.length) out.push({ziel:null, text:t("zuVieleKosten")});
    return out.slice(0, 3);
  }

  /* Inhalt für die Blase an der Kasse (engpass-marken.js) */
  function inhalt(){
    const l = lage();
    if (!l) return null;
    const g = gruende()[0];
    const zeilen = [];
    if (l.netto !== null && l.netto < 0 && S.kasse > 0)
      zeilen.push(t("reichtNoch", {monate:Math.max(0.1, S.kasse / -l.netto).toLocaleString("de-CH", {maximumFractionDigits:1})}));
    zeilen.push(g.text);
    const geld = [t("kostenMonat", {betrag:geldMarke(l.kosten, "kosten", textVon("geld.pro-monat"))})];
    if (l.ein !== null) geld.push(t("einnahmenMonat", {betrag:geldMarke(l.ein, "gewinn", textVon("geld.pro-monat"))}));
    zeilen.push(geld.join(" "));
    return {stufe:S.kasse < 0 ? "rot" : "gelb", titel:t(S.kasse < 0 ? "titelMinus" : "titel"), zeilen, ziel:g.ziel, knopf:g.ziel ? t("zu." + g.ziel) : ""};
  }

  window.__erzweltGeldhelfer = {version:VERSION, lage, gruende, inhalt};
})();
