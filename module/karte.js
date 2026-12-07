"use strict";
/* ============================================================
   KARTE UND PINS

   Einziger Ort, an dem zeichnen, pinsZeichnen, pinGroesse, zeigeAuf, dockZeichnen,
   ansichtAnwenden, hinweiseSetzen und pinFeiern festgelegt werden. Früher
   lagen bis zu fünfzehn Hüllen übereinander; hier stehen ihre Schritte in
   derselben Reihenfolge hintereinander.

   Dieses Modul lädt als erstes nach dem Kern. Die Dateien melden ihren
   Schritt in window.__erzweltKarteTeile an der Stelle an, an der sie früher
   umhüllt haben. Ein Schritt läuft, sobald er angemeldet ist – auch wenn
   beim Laden schon gezeichnet wird, verhält sich alles wie mit den Hüllen.

     didaktikVor            didactic-ui.js
     shouldVor              didactic-should.js
     transport              didactic-transport.js
     pinsStand, dockStand, hinweiseStand, ansicht   performance-pass.js
     prozessSzenen          transformation-animations.js
     prozessDetails         transformation-enhance.js
     bauStatus, pinFeiernBau   construction-visibility.js
     animationen            premium-animation-treatment.js
     animationen2           premium-animation-treatment-v2.js
     stillstandWelt, stillstandBlatt   stop-safety-visual.js
     hinweiseOrtZiel        map-focus-navigation.js
     materialliste, dockHinweis, ansichtFokus   karte-hilfen.js
     filterPunkt            handy-layout.js
     pinsMitRohstoff, lieferfluss   premium-spielgefuehl.js
     einfuehrungMigrieren, zielPin, tempoSperre   einfuehrung.js   (tempoSperre: 4×-Knopf vor dem ersten Produkt)
     dock, arbeiter         karte-mitte.js
     gebaeude               karten-gebaeude.js
     namenEntwirren         pins-im-land.js      Pin-Namen nicht übereinander
     ersterBlick (Liste)    pins-im-land.js, karten-landschaft.js   Arbeit nur für die sichtbare Weltkarte:
                            läuft erst, wenn die Karte 1 s am Stück sichtbar ist (Startzeit Epoche 1)
     nebel, nebelPins, nebelGroesse, zeigeAufVor   nebel.js   Nebel, Expedition
     engpassMarken          engpass-marken.js    rote Marken an Kasse und Ort

   Neue Schritte melden sich hier an. Eine eigene Hülle um zeichnen,
   pinsZeichnen oder pinGroesse bricht den Build ab (scripts/neuzuweisungen.mjs).
   ============================================================ */
(function(){
  const T = (window.__erzweltKarteTeile ||= {});
  const kern = {zeichnen, pins:pinsZeichnen, dock:dockZeichnen, ansicht:ansichtAnwenden,
    hinweise:hinweiseSetzen, pinFeiern, pinGroesse, zeigeAuf};

  /* ---------- Erster Blick auf die Weltkarte ----------
     Pins ins Land rücken und die Landschaft malen braucht nur, wer die Weltkarte sieht (Firma). Beim Start liegt
     sie unter dem Menü, in Epoche 1 unter dem Dorf. Darum erst dann, sonst würde es den Start bremsen. */
  // Sichtbar = an einem von drei Punkten liegt die Karte oben (kein Menü, kein Dorf, kein Intro darüber;
  // eine Aufgabenkarte deckt höchstens einen Teil)
  // Dorf offen → sicher verdeckt, ohne elementFromPoint (das erzwingt Layout; im Dorf sonst ≈ 2 % Rechenzeit)
  // Fenster offen (modalOffen) → ebenso ohne elementFromPoint: unter einem Fenster kostete die Prüfung alle 400 ms
  // am Schul-PC ≈ 130 ms (Treffertest über die ganze Karte), also rund ein Drittel der Rechenzeit.
  const karteSichtbar = () => !document.hidden && document.getElementById("siedlung")?.hidden !== false
    && !(typeof modalOffen !== "undefined" && modalOffen)
    && !document.getElementById("spiel")?.classList.contains("spielmenue-offen") && [[.5, .35], [.5, .55], [.3, .7]]
    .some(([x, y]) => document.elementFromPoint(innerWidth * x, innerHeight * y)?.closest("#sicht"));
  // Erst nach 1 s am Stück: beim Wechsel Menü → Intro ist die Karte nur einen Augenblick frei
  let frei = 0;
  const ersterBlickJetzt = () => { for (const f of (T.ersterBlick || []).splice(0)) f(); };
  function ersterBlick(){
    if (!T.ersterBlick?.length) return;
    if (!karteSichtbar()){ frei = 0; return; }
    if (!frei) frei = performance.now();
    if (performance.now() - frei >= 1000) ersterBlickJetzt();
  }
  T.ersterBlickJetzt = ersterBlickJetzt;   // Tests, Vergleich: sofort
  setInterval(ersterBlick, 400);

  /* ---------- Alles zeichnen ---------- */
  zeichnen = function(){
    T.einfuehrungMigrieren?.();
    T.shouldVor?.();
    T.didaktikVor?.();
    ersterBlick();   // Karte seit 1 s sichtbar: Pins ins Land und Landschaft
    kern.zeichnen();
    T.transport?.();
    T.prozessSzenen?.();
    T.prozessDetails?.();
    T.bauStatus?.();
    T.animationen?.();
    T.animationen2?.();
    T.stillstandWelt?.();
    T.stillstandBlatt?.();
    T.materialliste?.();
    T.dockHinweis?.();
    T.lieferfluss?.();
    T.arbeiter?.();
    T.nebel?.();
    T.engpassMarken?.();
    T.tempoSperre?.();
  };

  /* ---------- Pins: Kern nur, wenn sich Sichtbares geändert hat ---------- */
  let pinsStand = "";
  pinsZeichnen = function(){
    let out;
    const stand = T.pinsStand?.();
    if (stand === undefined || stand !== pinsStand){ pinsStand = stand; out = kern.pins(); }
    T.filterPunkt?.();
    T.pinsMitRohstoff?.();
    T.gebaeude?.();
    T.zielPin?.();
    T.arbeiter?.();
    T.namenEntwirren?.();
    T.nebelPins?.();
    T.engpassMarken?.();
    return out;
  };

  /* ---------- Kamera zu einem Ort ----------
     zeigeAufVor darf übernehmen (true), z. B. Ort unter Nebel → Europa zeigen. */
  zeigeAuf = function(id, z){
    if (T.zeigeAufVor?.(id, z)) return;
    return kern.zeigeAuf.apply(this, arguments);
  };

  /* ---------- Pin-Grösse beim Zoomen ---------- */
  /* Namen entwirren nur, wenn sich der Zoom ändert (Verschieben ändert die Abstände nicht), und erst wenn der
     Zoom kurz ruht: jedes Entwirren misst alle Pins neu (Schul-PC ≈ 15 ms pro Zoomschritt). */
  let entwirrtBei = null, entwirrUhr = 0;
  pinGroesse = function(){
    const out = kern.pinGroesse.apply(this, arguments);
    const z = typeof ansicht === "object" && ansicht ? ansicht.z : 1;
    if (z !== entwirrtBei){
      entwirrtBei = z; clearTimeout(entwirrUhr);
      entwirrUhr = setTimeout(() => T.namenEntwirren?.(), 120);
    }
    T.nebelGroesse?.();
    return out;
  };
  pinFeiern = function(id){
    const out = kern.pinFeiern(id);
    T.pinFeiernBau?.(id);
    return out;
  };

  /* ---------- Hinweise: Kern nur bei neuem Stand ---------- */
  let hinweiseStand = "";
  hinweiseSetzen = function(){
    let out;
    const stand = T.hinweiseStand?.();
    if (stand === undefined || stand !== hinweiseStand){ hinweiseStand = stand; out = kern.hinweise(); }
    T.hinweiseOrtZiel?.();
    return out;
  };

  /* ---------- Leiste unten ---------- */
  let dockStand = "";
  dockZeichnen = function(){
    if (T.dock) return T.dock();
    const stand = T.dockStand?.();
    if (stand !== undefined && stand === dockStand) return;
    dockStand = stand;
    return kern.dock();
  };

  /* ---------- Kamera: Ziel-Pin unter die Aufgabenkarte ---------- */
  let fokus = null;
  const basis = () => (T.ansicht || kern.ansicht)();
  ansichtAnwenden = function(){
    if (!T.ansichtFokus) return basis();
    fokus ||= T.ansichtFokus(basis);
    return fokus();
  };

  window.__erzweltKarte = {version:1};
})();
