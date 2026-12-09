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
      const mitMat = o => (o.mat = knapp, o);   // für die Engpass-Karte: welches Material fehlt
      const titel = textVon("sekbklarheit.fehlt-fuer", {p1:(mat.name), p2:(def.name)});
      const mineId = materialMine(knapp);
      if (!mineId){
        const frei = freieQuelleFuer(knapp);
        const d = frei && MINEN.find(x => x.id === frei);
        return mitMat({titel, text: d ? textVon("sekbklarheit.du-hast-noch-keine", {p1:(mat.name), p2:(d.ort)}) : textVon("sekbklarheit.du-hast-noch-keine-2", {p1:(mat.name)}),
                ziel: frei ? {art:"mine", id:frei} : null, fab:f.land});
      }
      const m = S.minen[mineId], d = MINEN.find(x => x.id === mineId);
      if (m.stillBis > S.tag)
        return mitMat({titel, text:textVon("sekbklarheit.steht-gerade-still-oeffne", {p1:(d.ort)}), ziel:{art:"mine", id:mineId}, fab:f.land});
      const raffIds = Object.keys(S.raff || {});
      // Raffinerie als Engpass auch dann, wenn sich ein anderer Rohstoff vor ihr staut: sie teilt ihre Kapazität nach
      // Menge auf (Durchspielen 2: 715 Kupfererz verstopften Pori, der Hinweis schickte immer mehr Leute nach Boké)
      const kapa = raffIds.reduce((a, id) => { const d = RAFF_ORTE.find(x => x.id === id), r = S.raff[id];
        return a + (d ? d.kapazitaet * ausbauFaktor(r.ausbau) * (r.arbeiter / d.plaetze) * globalWert("hafen") * perkMult("durchsatz") : 0); }, 0);
      const stau = Object.keys(S.erz || {}).filter(k => (S.mat[k] || 0) < MAT_LAGER_VOLL).reduce((a, k) => a + (+S.erz[k] || 0), 0);
      if (raffIds.length && ((S.erz[knapp]||0) > 150 || stau > Math.max(150, kapa * 2))){
        const rid = raffIds.find(id => S.raff[id].arbeiter < RAFF_ORTE.find(x => x.id === id).plaetze) || raffIds[0];
        const rd = RAFF_ORTE.find(x => x.id === rid);
        // Voll besetzt: «mehr Personal (13 von 13)» half nicht weiter (Durchspielen 2), dann Ausbau oder zweite Raffinerie
        const voll = S.raff[rid].arbeiter >= rd.plaetze;
        return mitMat({titel, text:voll ? textVon("engpass.raffinerie-voll", {ort:rd.ort}) : textVon("sekbklarheit.es-liegt-viel-rohstoff", {p1:(rd.ort), p2:(S.raff[rid].arbeiter), p3:(rd.plaetze)}), ziel:{art:"raff", id:rid}, fab:f.land});
      }
      if (m.arbeiter < d.plaetze){
        // Kasse im Minus: Neu einstellen geht nicht. Dann sagen, wo man Leute wegnehmen kann (Durchspielen 2)
        if (S.kasse <= 0 && freieArbeiter() <= 0){
          // Geber: zuerst eine Quelle, deren Material-Lager voll ist (dort arbeiten die Leute umsonst), sonst die grösste
          // (Kontrolllauf Mittel: Leute pendelten zwischen Katanga und Bangka, Mountain Pass mit vollem Lager blieb besetzt)
          const vollLager = id => (S.mat[MINEN.find(x => x.id === id)?.mat] || 0) >= MAT_LAGER_VOLL;
          const geber = Object.keys(S.minen).filter(id => id !== mineId && S.minen[id].arbeiter > 5)
            .sort((a, b) => vollLager(b) - vollLager(a) || S.minen[b].arbeiter - S.minen[a].arbeiter)[0];
          // Wie viele (8.12.2026: «Nimm Leute weg» sagte nicht, wie viele): bei vollem Lager alle bis auf 5, sonst ein Drittel,
          // höchstens so viele, wie hier Plätze frei sind
          const gN = S.minen[geber].arbeiter;
          const k = Math.max(1, Math.min(d.plaetze - m.arbeiter, vollLager(geber) ? gN - 5 : Math.floor(gN / 3)));
          if (geber && gN > 5) return mitMat({titel, text:textVon("engpass.umsetzen", {ort:d.ort, a:m.arbeiter, p:d.plaetze, von:MINEN.find(x => x.id === geber).ort, n:gN, k}), ziel:{art:"mine", id:geber}, fab:f.land, umsetzen:mineId, umsetzenAnzahl:k});
        }
        return mitMat({titel, text:textVon("sekbklarheit.setze-in-mehr-personal", {p1:(d.ort), p2:(m.arbeiter), p3:(d.plaetze)}), ziel:{art:"mine", id:mineId}, fab:f.land});
      }
      return mitMat({titel, text:textVon("sekbklarheit.ist-voll-besetzt-baue", {p1:(d.ort), p2:(mat.name)}), ziel:{art:"mine", id:mineId}, fab:f.land});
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
    // Pro Person zählt, was sie mit den Verbesserungen schafft (Markt 1/2: +30 %/+20 %), sonst sind es zu viele «weg»
    const zuViel = Math.floor((kraft - Math.max(produktion, lager > 0 ? produktion + 5 : 0)) / (STUECK_PRO_VERKAEUFER * perkMult("verkaufskraft")));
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

  /* «Sn 1 · fehlt» im Rezept der Fabrik: pulsiert, Antippen führt dorthin, wo es hängt (Matty, 6.12.2026):
     keine eigene Quelle → günstigste freie Quelle; Quelle steht still oder hat zu wenig Personal → diese Quelle;
     Rohstoff staut sich vor der Raffinerie → Raffinerie. Immer genau ein Ziel: die Stelle, die bremst. */
  function zielFuerMaterial(k){
    const mineId = materialMine(k);
    if (!mineId){ const frei = freieQuelleFuer(k); return frei ? {art:"mine", id:frei} : null; }
    const raffIds = Object.keys(S.raff || {});
    if (S.minen[mineId].stillBis > S.tag || !raffIds.length) return {art:"mine", id:mineId};
    if ((S.erz[k] || 0) > 150){
      const rid = raffIds.find(id => S.raff[id].arbeiter < RAFF_ORTE.find(x => x.id === id).plaetze) || raffIds[0];
      return {art:"raff", id:rid};
    }
    return {art:"mine", id:mineId};
  }
  const ROT = ".stueck span." + "fehlt";   // Rezept-Chip mit fehlendem Material (Kern: Fabrik-Karte)
  const materialVon = chip => Object.keys(MATERIAL).find(k => chip.textContent.trim().startsWith(MATERIAL[k].sym + " "));
  document.addEventListener("click", ev => {
    const chip = ev.target.closest?.(ROT);
    const k = chip && materialVon(chip);
    if (!k) return;
    const ziel = zielFuerMaterial(k);
    if (!ziel) return;
    ev.stopPropagation();
    const kamera = window.__erzweltMapFocusNavigation?.kameraZu;
    if (kamera) kamera(ziel.art, ziel.id); else engpassOeffnen({ziel});
  });
  const chipStil = document.createElement("style");
  chipStil.textContent = `#blatt .stueck span.fehlt{cursor:pointer;animation:rotPuls 1.3s ease-in-out infinite}
    @keyframes rotPuls{0%,100%{box-shadow:inset 0 0 0 1.5px #e39a93,0 0 0 0 #e0504a66}50%{box-shadow:inset 0 0 0 1.5px #e39a93,0 0 0 6px #e0504a00}}
    body[data-anim="0"] #blatt .stueck span.fehlt{animation:none}`;
  document.head.appendChild(chipStil);

  /* Engpass als Marke am Ort, Antippen öffnet eine Blase (engpass-marken.js) */
  window.__erzweltEngpass = {engpass, oeffnen:engpassOeffnen, zielFuerMaterial};
  window.__erzweltSekBKlarheit = {version:1, engpass};   // ältere Tests und Werkzeuge
})();
