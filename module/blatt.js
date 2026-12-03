"use strict";
/* ============================================================
   BLÄTTER: Rohstoffquelle, Raffinerie, Fabrik (#blatt)

   Einziger Ort, an dem blattMine, blattRaff, blattFab, blattFuellen,
   blattZu, szeneRaff und szeneFabrik festgelegt werden. Früher lagen bis zu sieben Hüllen aus
   verschiedenen Dateien übereinander; hier stehen ihre Schritte in derselben
   Reihenfolge hintereinander. Die Teile bleiben in ihrer Datei und melden sich
   in window.__erzweltBlattTeile an:

     nachweis          logik-fixes.js        Herkunftsnachweis-Karte vor der Zufriedenheit
     kaufPause, kaufPauseEnde   blatt-kauf.js       Kauf hält die Zeit an
     reglerGezogen      belegschaft-regler.js   (Regler selbst: besetzung() im Kern)
     kaufSperre        einfuehrung.js        Einführung: Hinweis statt Kauf
     drossel           performance-pass.js   schnelle Spieltage zeichnen seltener
     stillstand        stop-safety-visual.js
     ordnen            blatt-ordnung.js      Reihenfolge der Karten, Änderungs-Chips
     szeneRaff, szeneFabrik   transformation-animations.js   Raffinerie und Fabrik als Prozess-Szene
     gebaeudeBild      karten-gebaeude.js    Bild des Orts neben dem Titel
     expedition        nebel.js              Produkt mit Rohstoff aus unerkundetem Gebiet: Hinweis + Knopf
   ============================================================ */
(function(){
  const T = window.__erzweltBlattTeile;
  const kern = {mine:blattMine, raff:blattRaff, fab:blattFab, fuellen:blattFuellen, zu:blattZu};

  /* ---------- Inhalt der drei Blätter ---------- */
  /* Die Teile liefern ihren Inhalt, der Kern setzt ihn an feste Stellen der Vorlage */
  blattMine = id => kern.mine(id, {geb:T.gebaeudeBild?.("mine", id), nachweis:T.nachweis?.(id),
    sperre:S.minen[id] ? null : T.kaufSperre?.("mine", id)});
  blattRaff = id => kern.raff(id, {geb:T.gebaeudeBild?.("raff", id),
    sperre:S.raff[id] ? null : T.kaufSperre?.("raff", id)});
  blattFab = land => kern.fab(land, {geb:T.gebaeudeBild?.("fab", land), expedition:p => T.expedition?.(p),
    sperre:S.fabriken.some(f => f.land === land) ? null : T.kaufSperre?.("fab", land)});

  /* Raffinerie-Szene: in der Einführung mit dem Start-Rohstoff (früher sek-b-klarheit.js, heute fest im Modul) */
  szeneFabrik = (f, def) => T.szeneFabrik(f, def);
  szeneRaff = function(def, r){
    if (tutorialLaeuft() && def) return T.szeneRaff({...def, spezial:[START_MATERIALIEN[0]]}, r);
    return T.szeneRaff(def, r);
  };

  /* ---------- Füllen und Schliessen ---------- */
  const gedrosselt = T.drossel(kern.fuellen, (art, id) => `${art}|${id}`, () => blatt.classList.contains("auf"));
  blattFuellen = function(art, id){
    let out;
    // Solange ein Regler im Blatt gezogen wird, nicht neu zeichnen – sonst springt
    // der Griff unter dem Finger weg. Ordnen und Änderungs-Chips laufen trotzdem.
    if (!T.reglerGezogen(art, id)){
      out = gedrosselt(art, id);
      T.stillstand();
      T.kaufPause(art, id);
    }
    T.ordnen(art, id);
    return out;
  };
  blattZu = function(){
    const out = kern.zu();
    T.kaufPauseEnde();
    return out;
  };

  window.__erzweltBlatt = {version:1};
})();
