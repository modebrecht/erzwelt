"use strict";
/* ============================================================
   ENGPASS ERKENNEN

   Welcher Fabrik fehlt welches Material, und was hilft (Quelle eröffnen,
   Personal, Raffinerie)? Oder wird das Lager voll? Liefert den nächsten
   Schritt in module/wissen.js (engpassSchritt) und die Daten für die
   Marken in engpass-marken.js.
   (bis 3.12.2026 Teil von sek-b-klarheit.js)
   ============================================================ */
(function(){
  /* ---------- 7. Engpass erkennen ---------- */
  function freieQuelleFuer(k){
    const d = MINEN.find(x => x.mat === k && !S.minen[x.id]);
    return d ? d.id : null;
  }
  function engpass(){
    if (typeof tutorialLaeuft === "function" && tutorialLaeuft()) return null;
    let produktion = 0;
    for (const f of S.fabriken || []){
      if (f.restbau > 0 || f.arbeiter <= 0) continue;
      const def = PRODUKT[f.produkt];
      const cap = Math.max(1, Math.floor(f.arbeiter * def.proArbeiter * perkMult("fabrik")));
      produktion += cap;
      // Hat ein Material die Fabrik heute gebremst (f.knapp, Tagesrechnung im Kern)? Das zählt auch, wenn jeden
      // Tag etwas nachkommt (Durchspielen 4.12.2026: Zinn bremste monatelang, das Lager war nie ganz leer).
      let knapp = f.knapp || null;
      if (!knapp){
        let quote = Infinity;
        for (const k in def.rezept){
          const q = (S.mat[k]||0) / (def.rezept[k] * cap);
          if (q < quote){ quote = q; knapp = k; }
        }
        if (!knapp || quote >= 1) continue;
        // Reicht der Rest nach der heutigen Produktion noch für ein weiteres Stück,
        // hat das Material nicht gebremst – knappes Lager bei abgestimmter Kette ist kein Engpass.
        if ((S.mat[knapp]||0) >= def.rezept[knapp]) continue;
      }
      const mat = MATERIAL[knapp];
      const titel = textVon("sekbklarheit.fehlt-fuer", {p1:(mat.name), p2:(def.name)});
      const mineId = materialMine(knapp);
      if (!mineId){
        const frei = freieQuelleFuer(knapp);
        const d = frei && MINEN.find(x => x.id === frei);
        return {titel, text: d ? textVon("sekbklarheit.du-hast-noch-keine", {p1:(mat.name), p2:(d.ort)}) : textVon("sekbklarheit.du-hast-noch-keine-2", {p1:(mat.name)}),
                ziel: frei ? {art:"mine", id:frei} : null, fab:f.land};
      }
      const m = S.minen[mineId], d = MINEN.find(x => x.id === mineId);
      if (m.stillBis > S.tag)
        return {titel, text:textVon("sekbklarheit.steht-gerade-still-oeffne", {p1:(d.ort)}), ziel:{art:"mine", id:mineId}, fab:f.land};
      const raffIds = Object.keys(S.raff || {});
      if ((S.erz[knapp]||0) > 150 && raffIds.length){
        const rid = raffIds.find(id => S.raff[id].arbeiter < RAFF_ORTE.find(x => x.id === id).plaetze) || raffIds[0];
        const rd = RAFF_ORTE.find(x => x.id === rid);
        return {titel, text:textVon("sekbklarheit.es-liegt-viel-rohstoff", {p1:(rd.ort), p2:(S.raff[rid].arbeiter), p3:(rd.plaetze)}), ziel:{art:"raff", id:rid}, fab:f.land};
      }
      if (m.arbeiter < d.plaetze)
        return {titel, text:textVon("sekbklarheit.setze-in-mehr-personal", {p1:(d.ort), p2:(m.arbeiter), p3:(d.plaetze)}), ziel:{art:"mine", id:mineId}, fab:f.land};
      return {titel, text:textVon("sekbklarheit.ist-voll-besetzt-baue", {p1:(d.ort), p2:(mat.name)}), ziel:{art:"mine", id:mineId}, fab:f.land};
    }
    const kraft = verkaufsKraft(), lager = warenLager();
    if (produktion > 0 && lager > Math.max(40, kraft * 6) && kraft < produktion * 0.9){
      return {titel:textVon("sekbklarheit.dein-lager-wird-voll"),
              text:textVon("sekbklarheit.deine-fabriken-schaffen-etwa", {p1:(produktion), p2:(kraft)}),
              ziel:{art:"seite", id:"markt"}};
    }
    // Fabrik schafft deutlich weniger, als gekauft wird, und hat noch freie Plätze (nach dem Tutorial: 5 von 12)
    for (const f of S.fabriken || []){
      if (f.restbau > 0 || f.arbeiter <= 0 || f.knapp) continue;
      const def = PRODUKT[f.produkt], cap = Math.floor(f.arbeiter * def.proArbeiter * perkMult("fabrik"));
      const gekauft = Math.round(nachfrage(f.produkt)), plaetze = fabPlaetze(f);
      if (f.arbeiter >= plaetze || cap >= gekauft * 0.85) continue;
      const ort = LAND[f.land].fabrik || LAND[f.land].name;
      return {titel:textVon("engpass.fabrik-zu-klein", {produkt:def.name}),
              text:textVon("engpass.fabrik-zu-klein-text", {ort, n:cap, gekauft, a:f.arbeiter, p:plaetze}),
              ziel:{art:"fab", id:f.land}, fab:f.land};
    }
    // Verkaufsteam viel grösser als die Produktion: Lohn ohne Ware (Durchspielen: 40 statt 8 Leute im Verkauf)
    const zuViel = Math.floor((kraft - Math.max(produktion, lager > 0 ? produktion + 5 : 0)) / STUECK_PRO_VERKAEUFER);
    if (produktion > 0 && zuViel >= 3){
      return {titel:textVon("engpass.verkauf-zu-gross"),
              text:textVon("engpass.verkauf-zu-gross-text", {kraft, n:produktion, weg:zuViel, lohn:chf(zuViel * VERKAUF_LOHN)}),
              ziel:{art:"seite", id:"markt"}};
    }
    return null;
  }

  function engpassOeffnen(e){
    if (!e || !e.ziel) return;
    if (e.ziel.art === "seite"){ seiteWechseln(e.ziel.id); return; }
    if (aktiveSeite !== "karte") seiteWechseln("karte");
    blattFuellen(e.ziel.art, e.ziel.id);
  }

  /* Engpass als nächster Schritt, solange keine Wissens-Quest läuft; sonst null (module/wissen.js) */
  const wissenTeile = (window.__erzweltWissenTeile ||= {});
  wissenTeile.engpassSchritt = function(){
    const api = window.__erzweltKnowledgeQuestFlow;
    const quest = api && typeof api.active === "function" ? api.active() : null;
    if (!quest){
      const e = engpass();
      if (e) return [e.titel, e.text];
    }
    return null;
  };

  /* Engpass als Marke am Ort, Antippen öffnet eine Blase (engpass-marken.js) */
  window.__erzweltEngpass = {engpass, oeffnen:engpassOeffnen};
  window.__erzweltSekBKlarheit = {version:1, engpass};   // ältere Tests und Werkzeuge
})();
