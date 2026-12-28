"use strict";
/* Blatt einer eigenen Rohstoffquelle: Lohn direkt unter der Belegschaft.
   - Reihenfolge: Werte → Belegschaft → Lohnstufe → Zufriedenheit → Ausbau →
     Sicherheit → Herkunftsnachweis. So sieht man Personal, Lohn und ihre
     Wirkung zusammen, statt drei Bildschirme auseinander.
   - Jede Lohnstufe zeigt, was sie bewirkt: Lohnkosten pro Monat für die
     aktuelle Belegschaft und die Förderung pro Tag, sobald sich die
     Zufriedenheit eingependelt hat.
   - Ändert sich Lohn, Belegschaft oder Ausbau, steigen kurz rote/grüne
     Zeichen mit echten Zahlen auf (z. B. «Förderung +12 pro Tag», «Lohn +CHF 1'900
     pro Monat») und verschwinden nach 6 Sekunden. Auch bei Raffinerie
     («Verarbeitung») und Fabrik («Herstellung»). Früher Prozent: damit konnten
     Schüler nichts anfangen (Matty, 6.12.2026).
   - Die doppelten Überschriften «Lohn → Zufriedenheit → Streik» und
     «Sicherheit → Unfallrisiko» entfallen (stehen in den Karten selbst).
   Nur Darstellung, keine Spiellogik. */
(function(){
  const VERSION = 1;
  const style = document.createElement("style");
  style.id = "erzwelt-blatt-ordnung-style";
  style.textContent = `
    #blattinhalt .lohn-karte{container-type:inline-size;font-size:var(--f0)}
    #blattinhalt .lohn-karte .segment{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
    #blattinhalt .lohn-karte .segment button{min-width:0;overflow-wrap:anywhere}
    #blattinhalt .segment button .lohn-vorschau{display:block;margin-top:3px;font-size:var(--f0);font-weight:700;line-height:1.25;
      color:var(--grau);font-family:system-ui,sans-serif;min-width:0;max-width:100%;overflow-wrap:anywhere}
    #blattinhalt .segment button .lohn-vorschau span{display:block}
    @container (max-width:27em){
      #blattinhalt .lohn-karte .segment{grid-template-columns:minmax(0,1fr)}
      #blattinhalt .lohn-karte .segment button{display:grid;grid-template-columns:30px minmax(0,1fr) minmax(0,1.6fr);
        gap:6px;text-align:left;padding:6px 8px;min-height:44px}
      #blattinhalt .segment button .lohn-vorschau{margin:0;text-align:right}
    }
    @container (max-width:14em){
      #blattinhalt .lohn-karte .segment button{grid-template-columns:30px minmax(0,1fr)}
      #blattinhalt .segment button .lohn-vorschau{grid-column:1/-1;text-align:left}
    }
    #blattinhalt .segment button[aria-pressed="true"] .lohn-vorschau{color:inherit;opacity:.85}
    #delta-ebene{position:fixed;inset:0;z-index:60;pointer-events:none}
    .delta-chip{position:absolute;transform:translateX(-100%);white-space:nowrap;padding:4px 9px;border-radius:99px;
      font:800 13px/1.2 "Baloo 2",sans-serif;box-shadow:0 4px 12px #0003;animation:deltaSteigt 6s ease-out forwards}
    .delta-chip.gut{background:#2fbe7e;color:#fff}
    .delta-chip.schlecht{background:#e0504a;color:#fff}
    @keyframes deltaSteigt{0%{opacity:0;transform:translate(-100%,8px)}8%{opacity:1;transform:translate(-100%,0)}
      75%{opacity:1;transform:translate(-100%,-22px)}100%{opacity:0;transform:translate(-100%,-30px)}}
    body[data-anim="0"] .delta-chip{animation:deltaRuhig 6s step-end forwards}
    @keyframes deltaRuhig{0%{opacity:1}100%{opacity:0}}
    #blattinhalt .lohn-hinweis{margin:6px 0 2px;font-size:var(--f0);color:var(--grau);font-weight:600}
  `;
  document.head.appendChild(style);

  const karte = (inhalt, titel) => [...inhalt.children].find(k => k.querySelector(":scope > h3")?.textContent.trim().startsWith(titel));

  function foerderung(id, stufe){
    const m = S.minen[id], def = MINEN.find(x => x.id === id);
    const zuf = Math.max(0, Math.min(100, LOHNSTUFE[stufe].ziel - (LAND[def.land].risiko - 1) * 8 + perkPlus("zufrieden")));
    return m.arbeiter * def.ergiebigkeit * perkMult("foerderung") * ausbauFaktor(m.ausbau) * (0.55 + zuf / 100 * 0.6);
  }

  function ordnen(id){
    const inhalt = document.getElementById("blattinhalt");
    if (!inhalt) return;
    const beleg = karte(inhalt, textVon("blattordnung.belegschaft")), lohn = karte(inhalt, textVon("blattordnung.lohnstufe")),
          zuf = karte(inhalt, textVon("blattordnung.zufriedenheit"));
    if (beleg && lohn && beleg.nextElementSibling !== lohn) beleg.after(lohn);
    if (lohn && zuf && lohn.nextElementSibling !== zuf) lohn.after(zuf);
    inhalt.querySelector(":scope > .mine-ursachen")?.remove();

    if (!lohn) return;
    const m = S.minen[id], def = MINEN.find(x => x.id === id);
    for (const b of lohn.querySelectorAll('.segment button[data-tun="lohn"]')){
      const st = +b.dataset.stufe;
      const kosten = Math.round(m.arbeiter * LAND[def.land].lohn * LOHNSTUFE[st].faktor);
      const html = `<span>${textVon("blattordnung.lohn-vorschau", {kosten:chf(kosten)})}</span><span>${textVon("blattordnung.lohn-vorschau-menge", {menge:Math.round(foerderung(id, st))})}</span>`;
      let v = b.querySelector(".lohn-vorschau");
      if (!v){ v = document.createElement("small"); v.className = "lohn-vorschau"; b.appendChild(v); }
      if (v.innerHTML !== html) v.innerHTML = html;
    }
    if (!lohn.querySelector(".lohn-hinweis")){
      const h = document.createElement("div");
      h.className = "lohn-hinweis";
      h.textContent = textVon("blattordnung.kosten-fuer-deine-belegschaft");
      lohn.querySelector(".segment")?.after(h);
    }
  }

  /* ---------- Delta-Anzeige ---------- */
  let letzter = null;
  const kostenVon = id => { const m = S.minen[id], def = MINEN.find(x => x.id === id); return m.arbeiter * LAND[def.land].lohn * LOHNSTUFE[m.stufe].faktor; };
  // Änderung als Zahl mit Vorzeichen: Menge pro Tag (eine Stelle unter 10) oder CHF pro Monat
  function plusMinus(d, geld){
    const a = Math.abs(d), v = d > 0 ? "+" : "−";
    if (geld) return v + chf(Math.round(a / 10) * 10);
    return v + (a < 10 ? (Math.round(a * 10) / 10).toLocaleString("de-CH") : Math.round(a).toLocaleString("de-CH"));
  }
  function chip(text, gut, x, y){
    let ebene = document.getElementById("delta-ebene");
    if (!ebene){ ebene = document.createElement("div"); ebene.id = "delta-ebene"; document.body.appendChild(ebene); }
    const c = document.createElement("span");
    c.className = "delta-chip " + (gut ? "gut" : "schlecht");
    c.textContent = text;
    c.style.left = x + "px"; c.style.top = y + "px";
    ebene.appendChild(c);
    setTimeout(() => c.remove(), 6100);
  }
  // Stand eines Blatts: was es pro Tag liefert und was das Personal pro Monat kostet
  function stand(art, id){
    if (art === "mine"){ const m = S.minen[id];
      return {schluessel:[m.stufe, m.arbeiter, m.ausbau || 0].join(), menge:foerderung(id, m.stufe), lohn:kostenVon(id), wort:"foerderung"}; }
    if (art === "raff"){ const r = S.raff[id], d = RAFF_ORTE.find(x => x.id === id);
      return {schluessel:[r.arbeiter, r.ausbau || 0].join(), wort:"verarbeitung",
        menge:d.kapazitaet * ausbauFaktor(r.ausbau) * (r.arbeiter / d.plaetze) * globalWert("hafen") * perkMult("durchsatz"),
        lohn:r.arbeiter * LAND[d.land].lohn}; }
    const fab = S.fabriken.filter(f => f.land === id);
    return {schluessel:fab.map(f => [f.produkt, f.arbeiter, f.ausbau || 0, f.restbau > 0].join(":")).join(), wort:"herstellung",
      menge:fab.reduce((a, f) => a + (f.restbau > 0 ? 0 : Math.floor(f.arbeiter * PRODUKT[f.produkt].proArbeiter * perkMult("fabrik"))), 0),
      lohn:fab.reduce((a, f) => a + f.arbeiter * LAND[f.land].lohn, 0)};
  }
  function deltaPruefen(art, id){
    const jetzt = {art, id, ...stand(art, id)};
    const vor = letzter;
    letzter = jetzt;
    if (!vor || vor.art !== art || vor.id !== id || vor.schluessel === jetzt.schluessel) return;
    const inhalt = document.getElementById("blattinhalt");
    // Sichtbarer Regler (Fabrik: mehrere Linien, der erste im DOM kann weit unten liegen)
    const regler = [...inhalt.querySelectorAll('input[type="range"]')].map(e => e.closest(".karte") || e)
      .find(k => { const b = k.getBoundingClientRect(); return b.bottom > 60 && b.top < innerHeight - 60; });
    const ziel = art !== "mine" ? regler : vor.schluessel.split(",")[0] !== jetzt.schluessel.split(",")[0] ? karte(inhalt, textVon("blattordnung.lohnstufe"))
      : regler || karte(inhalt, textVon("blattordnung.belegschaft"));
    const blatt = document.getElementById("blatt").getBoundingClientRect();
    const r = (ziel || inhalt).getBoundingClientRect();
    const x = Math.min(r.right, blatt.right) - 12;
    let y = Math.min(Math.max(r.top, blatt.top + 40), innerHeight - 110) + 10;
    const dm = jetzt.menge - vor.menge, dl = jetzt.lohn - vor.lohn;
    if (Math.abs(dm) >= 0.05){ chip(textVon("blattordnung." + jetzt.wort, {p1:plusMinus(dm)}), dm > 0, x, y); y += 30; }
    if (Math.abs(dl) >= 5) chip(textVon("blattordnung.lohnkosten", {p1:plusMinus(dl, true)}), dl < 0, x, y);
  }

  /* Nach jedem Füllen (module/blatt.js) */
  (window.__erzweltBlattTeile ||= {}).ordnen = function(art, id){
    if (art === "mine" && S.minen[id]){ ordnen(id); deltaPruefen(art, id); }
    else if ((art === "raff" && S.raff[id]) || (art === "fab" && S.fabriken.some(f => f.land === id))) deltaPruefen(art, id);
    else letzter = null;
  };
  window.__erzweltBlattOrdnung = {version:VERSION};
})();
