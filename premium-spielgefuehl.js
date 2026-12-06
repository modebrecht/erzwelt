"use strict";
/* Premium-Spielgefühl (nur Darstellung, keine Änderung an Wirtschaft):
   1. Rohstoff auf einen Blick: Auch noch nicht eröffnete Rohstoffquellen
      zeigen Kürzel und Farbe ihres Rohstoffs (Cu, Al, Sn …). Im Aufgabentext
      steht das Kürzel hinter dem Rohstoffnamen: «Kupfer (Cu)».
   2. Lieferkette lebt: Von jeder fördernden Quelle fährt Ware zur nächsten
      Raffinerie, von dort Material zu jeder laufenden Fabrik. Steht die Zeit
      still, steht auch die Ware still.
   3. Verkauf: Der Erlös erscheint direkt bei der Kasse.
   4. Monatsabschluss als kleine Bilanz: laufendes Geschäft (Einnahmen minus
      Löhne und Betrieb) mit Trendpfeil, dazu was investiert wurde.
   5. Der Verkaufsbetrag erscheint kurz im Kassen-Feld statt darunter
      (dort liegt jetzt «Verlauf»).
   6. Beispiel-Lieferweg als kleiner Knopf unter «Verlauf» statt als
      Textkasten unten auf der Karte; Antippen zeigt die Erklärung. */
(function(){
  const VERSION = 1;
  const reduziert = () => (typeof OPT !== "undefined" && OPT.anim === 0)
    || !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const style = document.createElement("style");
  style.id = "erzwelt-premium-spielgefuehl-style";
  style.textContent = `
    /* 1. Rohstoff-Pins */
    .pin.mat-pin.zu .knopf{color:#6d5e46;color:color-mix(in srgb,var(--mat) 60%,#1d1408)}
    .pin.mat-pin.zu:not(.wink):not(.alarm) .knopf{border-color:var(--mat);border-width:3px}
    .pin.mat-pin.zu:not(.wink) .knopf::after{border-top-color:var(--mat)}
    .pin.mat-pin .knopf .sym{font-size:15px;letter-spacing:-.01em}

    /* 3. Verkaufsbetrag */
    .pille.kasse > div{position:relative}
    .pille.kasse .kasse-plus{position:absolute;left:0;top:0;white-space:nowrap;color:#7fe0a8;font-size:var(--f0);
      font-weight:800;line-height:1;letter-spacing:.02em;background:#0b3648;border-radius:4px;padding-right:3px;
      animation:kassePlus 1.5s ease both}
    @keyframes kassePlus{0%{opacity:0;transform:translateY(4px)}12%,78%{opacity:1;transform:none}100%{opacity:0}}

    /* 6. Beispiel-Lieferweg */
    #didaktik-route-note{display:none!important}
    #lieferweg-knopf{position:absolute;left:10px;top:calc(var(--hudh) - 1px);z-index:26;max-width:calc(100% - 20px);
      display:flex;align-items:center;gap:7px;padding:6px 11px 6px 8px;border-radius:13px;
      background:#0b3648ee;color:#fff;border:2px solid #ffffff2e;box-shadow:0 3px 0 #00000030;
      font-family:"Baloo 2",sans-serif;font-size:var(--f0);font-weight:800;line-height:1.15;text-align:left}
    #lieferweg-knopf[hidden]{display:none}
    #lieferweg-knopf .lw-ikon svg{width:20px;height:20px}
    #lieferweg-knopf small{display:block;font-weight:700;opacity:.75}
    #lieferweg-knopf .lw-mehr{display:none;font-family:system-ui,sans-serif;font-weight:600;font-size:var(--f0);
      opacity:.85;margin-top:4px;max-width:270px}
    #lieferweg-knopf.offen{z-index:47;box-shadow:0 10px 26px #0006}
    #lieferweg-knopf.offen .lw-mehr{display:block}
    body.fensterauf #lieferweg-knopf{display:none}

    /* 4. Monatsbilanz */
    .toast .mb-kopf{display:block}
    .toast .mb-plus{color:#7fe0a8}
    .toast .mb-minus{color:#ff9a95}
    .toast .mb-trend{font-size:.95em;margin-left:2px}
    .toast .mb-zeile{display:block;font-weight:700;margin-top:2px}
    .toast .mb-klein{display:block;font-weight:600;opacity:.75;font-size:.92em;margin-top:1px}
    .toast .mb-grund{opacity:1;font-weight:800;color:#ffd7a8}
    .toast .mb-zahl{white-space:nowrap}
  `;
  document.head.appendChild(style);

  /* ---------- 1. Rohstoff auf einen Blick ---------- */
  function pinsMitRohstoff(){
    for (const pin of document.querySelectorAll('#welt .pin[data-pin="mine"]')){
      const def = MINEN.find(d => d.id === pin.dataset.id);
      if (!def) continue;
      const mat = MATERIAL[def.mat];
      pin.classList.add("mat-pin");
      pin.style.setProperty("--mat", mat.farbe);
      if (pin.classList.contains("zu")){
        const knopf = pin.querySelector(".knopf");
        const icon = knopf?.querySelector(":scope > svg");
        if (icon && !knopf.querySelector(".sym")){
          const s = document.createElement("span");
          s.className = "sym"; s.textContent = mat.sym;
          icon.replaceWith(s);
        }
      }
      const label = pin.getAttribute("aria-label") || "";
      if (!label.includes(mat.name)) pin.setAttribute("aria-label", `${label}, ${mat.name}`);
    }
  }
  /* Nach jedem pinsZeichnen (module/karte.js) */
  const karteTeile = (window.__erzweltKarteTeile ||= {});
  karteTeile.pinsMitRohstoff = pinsMitRohstoff;

  // «Kupfer» → «Kupfer (Cu)» im Aufgabentext (je Rohstoff einmal)
  const buchstabe = "A-Za-zÄÖÜäöüß";
  function kuerzelImText(el){
    if (!el || el.dataset.kuerzel === el.textContent) return;
    let t = el.textContent;
    for (const m of Object.values(MATERIAL)){
      const re = new RegExp(`(^|[^${buchstabe}])${m.name}(?![${buchstabe}]| \\()`);
      t = t.replace(re, `$1${m.name} (${m.sym})`);
    }
    if (t !== el.textContent) el.textContent = t;
    el.dataset.kuerzel = el.textContent;
  }
  /* Rohstoff-Kürzel im Aufgabentext nach jedem Zeichnen (module/quest.js) */
  (window.__erzweltQuestTeile ||= {}).kuerzel = kuerzelImText;

  /* ---------- 2. Lieferkette lebt ---------- */
  const abstand = (a, b) => { const p = px(a), q = px(b); return Math.hypot(p[0]-q[0], p[1]-q[1]); };
  function beispielSichtbar(){
    if (typeof beispielKette !== "function") return null;
    if (aktiveSeite !== "karte" || offenesBlatt || tutorialLaeuft()) return null;
    try { return beispielKette(); } catch (e){ return null; }
  }
  function flussVerbindungen(){
    const links = [];
    if (typeof ebenen === "undefined") return links;
    const beispiel = beispielSichtbar();
    const raffAlle = Object.keys(S.raff || {});
    const raffAktiv = raffAlle.filter(id => S.raff[id].arbeiter > 0);
    if (ebenen.mine && ebenen.raff && raffAlle.length){
      const kandidaten = raffAktiv.length ? raffAktiv : raffAlle;
      for (const def of MINEN){
        const m = S.minen[def.id];
        if (!m || !(m.arbeiter > 0) || m.stillBis > S.tag) continue;
        let best = null, bestWert = Infinity;
        for (const rid of kandidaten){
          const wert = abstand(def.id, rid) * (((typeof RAFF_SPEZIAL !== "undefined" && RAFF_SPEZIAL[rid]) || []).includes(def.mat) ? .85 : 1);
          if (wert < bestWert){ bestWert = wert; best = rid; }
        }
        if (!best || (beispiel && beispiel.mineId === def.id && beispiel.raffId === best)) continue;
        links.push({von:def.id, nach:best, farbe:MATERIAL[def.mat].farbe, k:.12});
      }
    }
    if (ebenen.raff && ebenen.fab){
      const laender = [...new Set((S.fabriken || []).filter(f => !f.restbau && f.arbeiter > 0).map(f => f.land))];
      for (const rid of raffAktiv) for (const land of laender){
        if (beispiel && beispiel.raffId === rid && beispiel.fabId === "f_" + land) continue;
        links.push({von:rid, nach:"f_" + land, farbe:"#5b8f7a", k:-.1});
      }
    }
    return links;
  }
  let flussSchluessel = "";
  function lieferflussZeichnen(){
    const svg = typeof lieferEbene === "function" ? lieferEbene() : document.querySelector("svg.weltkarte");
    if (!svg) return;
    const links = flussVerbindungen();
    const still = reduziert();
    const schnell = typeof tempo !== "undefined" && tempo >= 4 ? 1.8 : 1;
    const schluessel = JSON.stringify([links.map(l => l.von + ">" + l.nach), still, schnell, OPT.lieferanzeige]);
    const steht = typeof tempo !== "undefined" && tempo === 0;
    if (svg.pauseAnimations){ steht ? svg.pauseAnimations() : svg.unpauseAnimations(); }
    if (typeof lieferMarkenPausieren === "function") lieferMarkenPausieren(steht);
    if (schluessel === flussSchluessel && svg.querySelector("#lieferfluss")) return;
    flussSchluessel = schluessel;
    svg.querySelector("#lieferfluss")?.remove();
    if (typeof lieferMarkenAufraeumen === "function") lieferMarkenAufraeumen();
    if (!links.length) return;
    const g = svgEl("g", {id:"lieferfluss", "pointer-events":"none"});
    for (const l of links){
      const {pfad, laenge} = lieferkurve(px(l.von), px(l.nach), l.k);
      g.appendChild(svgEl("path", {d:pfad, fill:"none", stroke:"#0b3648", "stroke-width":4.2, "stroke-linecap":"round", opacity:.18}));
      g.appendChild(svgEl("path", {class:"lieferlinie", d:pfad, fill:"none", stroke:l.farbe, "stroke-width":2.2, "stroke-linecap":"round", "stroke-dasharray":"1.5 6", opacity:.85}));
      if (!still) liefersymbolZeichnen(g, pfad, Math.min(9, Math.max(2.4, laenge / 55)) / schnell, l.farbe);
    }
    const transport = svg.querySelector("#didaktik-transport");
    if (transport) svg.insertBefore(g, transport); else svg.appendChild(g);
  }
  /* Nach jedem Zeichnen (module/karte.js) */
  karteTeile.lieferfluss = lieferflussZeichnen;
  /* Nach jedem tempoSetzen: lieferfluss (module/meldungen.js) */

  /* ---------- 4. Monatsabschluss als kleine Bilanz ---------- */
  const zahlAus = t => +String(t || "0").replace(/[^\d]/g, "") || 0;
  function monatsBilanz(text){
    const roh = text.match(textMuster("didacticshould.monatsabschluss-loehne-betrieb"));
    const lohn = zahlAus(roh?.[1]), betrieb = zahlAus(roh?.[2]);
    const mb = S.monatsBilanz || {ein:S.etappeStartEingenommen || 0, aus:S.etappeStartAusgegeben || 0, letzt:null};
    if (S.eingenommen < mb.ein || S.ausgegeben < mb.aus){ mb.ein = 0; mb.aus = 0; mb.letzt = null; }
    const ein = S.eingenommen - mb.ein, aus = S.ausgegeben - mb.aus;
    const laufend = ein - lohn - betrieb, investiert = Math.max(0, aus - lohn - betrieb);
    const trend = mb.letzt === null ? "" : laufend > mb.letzt ? "▲" : laufend < mb.letzt ? "▼" : "►";
    const trendTitel = trend === "▲" ? textVon("premiumspielge.besser-als-im-vormonat") : trend === "▼" ? textVon("premiumspielge.schlechter-als-im-vormonat") : textVon("premiumspielge.gleich-wie-im-vormonat");
    const besser = mb.letzt === null || laufend >= mb.letzt;
    S.monatsBilanz = {ein:S.eingenommen, aus:S.ausgegeben, letzt:laufend};
    const verlauf = Array.isArray(S.monatsVerlauf) ? S.monatsVerlauf : (S.monatsVerlauf = []);
    const eintrag = {tag:S.tag, wert:Math.round(laufend)};
    if (verlauf.at(-1)?.tag === S.tag) verlauf[verlauf.length - 1] = eintrag;
    else verlauf.push(eintrag);
    while (verlauf.length > 6) verlauf.shift();
    // Ganzes Monatsbuch für die Monatsübersicht (Tippen auf «Tag», monatsuebersicht.js)
    const buch = Array.isArray(S.monatsBuch) ? S.monatsBuch : (S.monatsBuch = []);
    const zeile = {tag:S.tag, ein:Math.round(ein), betrieb:Math.round(lohn + betrieb), aus:Math.round(aus), kasse:Math.round(S.kasse)};
    if (buch.at(-1)?.tag === S.tag) buch[buch.length - 1] = zeile;
    else buch.push(zeile);
    while (buch.length > 240) buch.shift();
    const monat = Math.max(1, Math.round((S.tag - 1) / 30));
    const betrag = v => `<span class="mb-zahl">${(v >= 0 ? "+" : "−") + chf(Math.abs(Math.round(v)))}</span>`;
    return textVon("premiumspielge.monat-laufendes-geschaeft", {p1:(monat), p2:(laufend >= 0 ? "mb-plus" : "mb-minus"), p3:(betrag(laufend))})
      + (trend ? ` <span class="mb-trend ${besser ? "mb-plus" : "mb-minus"}" title="${trendTitel}">${trend}</span>` : "") + `</span>`
      + textVon("premiumspielge.einnahmen-loehne-und-betrieb", {p1:(betrag(ein)), p2:(betrag(-(lohn + betrieb)))})
      + (investiert >= 1 ? textVon("premiumspielge.dazu-investiert", {p1:(chf(Math.round(investiert)))}) : "")
      + monatsGrund(laufend);
  }
  /* Monat im Minus: Grund dazuschreiben und die Engpass-Blase öffnen (Durchspielen 4.12.2026: Kasse sank
     monatelang, ohne dass ein Grund dastand) */
  function monatsGrund(laufend){
    if (laufend >= 0) return "";
    const eng = window.__erzweltEngpass?.engpass?.();
    if (!eng) return "";
    setTimeout(() => window.__erzweltEngpassMarken?.zeigen?.("eng", true), 0);
    return textVon("premiumspielge.monat-grund", {titel:eng.titel});
  }
  /* Meldungstext vor dem Anzeigen (Reihenfolge: module/meldungen.js) */
  const meldungenTeile = (window.__erzweltMeldungenTeile ||= {});
  meldungenTeile.monatsBilanz = function(text){
    if (typeof text === "string" && text.startsWith("Monatsabschluss:")){
      try { text = monatsBilanz(text); } catch (e){ /* Originaltext behalten */ }
    }
    return text;
  };

  /* ---------- 5. Verkaufsbetrag im Kassen-Feld ---------- */
  const kassenBox = document.querySelector(".pille.kasse > div");
  let kassenTimer = 0;
  function kasseZeigt(erloes){
    if (!kassenBox) return;
    clearTimeout(kassenTimer);
    kassenBox.querySelector(".kasse-plus")?.remove();
    const el = document.createElement("span");
    el.className = "kasse-plus";
    el.textContent = "+" + Math.round(erloes).toLocaleString("de-CH");
    kassenBox.appendChild(el);
    kassenTimer = setTimeout(() => el.remove(), 1550);
  }
  /* Nach jedem Verkauf (module/regeln.js) */
  (window.__erzweltRegelnTeile ||= {}).verkauft = verkauf => { if (verkauf?.erloes > 0) kasseZeigt(verkauf.erloes); };

  /* ---------- 6. Beispiel-Lieferweg als kleiner Knopf ---------- */
  // Entfernt (Matty, 6.12.2026: «Lieferweg bringt genau nüt»): Er verdeckte die Karte unter der Aufgabe und sagte nur,
  // was das Spiel nicht rechnet. Die Lieferlinien auf der Karte bleiben.
  const LIEFERWEG_KNOPF = false;
  let lwKnopf = null;
  function lieferwegKnopf(){
    if (!LIEFERWEG_KNOPF){ document.getElementById("lieferweg-knopf")?.remove(); return; }
    const r = typeof beispielKette === "function" ? (() => { try { return beispielKette(); } catch (e){ return null; } })() : null;
    const sichtbar = !!r && aktiveSeite === "karte" && !offenesBlatt;
    if (!lwKnopf){
      lwKnopf = document.createElement("button");
      lwKnopf.type = "button";
      lwKnopf.id = "lieferweg-knopf";
      lwKnopf.setAttribute("aria-expanded", "false");
      lwKnopf.addEventListener("click", ev => {
        ev.stopPropagation();
        const offen = lwKnopf.classList.toggle("offen");
        lwKnopf.setAttribute("aria-expanded", String(offen));
      });
      document.addEventListener("click", ev => {
        if (lwKnopf.classList.contains("offen") && !ev.target.closest("#lieferweg-knopf")){
          lwKnopf.classList.remove("offen"); lwKnopf.setAttribute("aria-expanded", "false");
        }
      });
      (document.getElementById("sicht") || document.body).appendChild(lwKnopf);
    }
    lwKnopf.hidden = !sichtbar;
    if (!sichtbar){ lwKnopf.classList.remove("offen"); return; }
    const mine = MINEN.find(x => x.id === r.mineId), raff = RAFF_ORTE.find(x => x.id === r.raffId);
    const km = Math.round(((r.d1 || 0) + (r.d2 || 0)) / 100) * 100;
    const inhalt = textVon("premiumspielge.lieferweg-km", {p1:(IK.karte), p2:(km.toLocaleString("de-CH"))})
      + `<span class="lw-mehr">${mine?.ort || ""} → ${raff?.ort || ""} → ${LAND[r.fabrik.land]?.name || ""}. `
      + textVon("premiumspielge.nur-zur-orientierung-transportkosten");
    if (lwKnopf.dataset.inhalt !== inhalt){ lwKnopf.innerHTML = inhalt; lwKnopf.dataset.inhalt = inhalt; }
  }
  /* Nach jedem Zeichnen (module/karte.js) */
  karteTeile.lieferwegKnopf = lieferwegKnopf;

  if (typeof pinsZeichnen === "function"){ try { pinsMitRohstoff(); } catch (e){} }
  lieferflussZeichnen();
  window.__erzweltPremiumSpielgefuehl = {version:VERSION};
})();
