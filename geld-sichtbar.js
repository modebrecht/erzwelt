"use strict";
/* ============================================================
   GELD SICHTBAR: grünes Geld-Abzeichen über der Fabrik

   Idle-Spiel-Gefühl (Gamification, 29.11.2026): Wird Ware verkauft, steigt über
   der Fabrik, die dieses Produkt herstellt, ein grünes Abzeichen (Münze «Fr» +Betrag) auf, und die Kasse oben
   leuchtet kurz. So sieht man, woher das Geld kommt.
   - Verkäufe werden pro Produkt gesammelt und höchstens alle 2,5 s gezeigt
     (bei 4× ein Tag ≈ 0,75 s – sonst flimmert es).
   - Mehrere Fabriken mit demselben Produkt teilen sich den Betrag.
   - Auf der Karte; im Markt fliegen stattdessen Münzen vom Marktstand zur Kasse (markt-stand.js);
     Animationen «aus» oder reduzierte Bewegung: nur die Kasse leuchtet ruhig.
   - Reine Anzeige: ändert nichts an Kasse, Verkauf oder Spielstand.
   ============================================================ */
(function(){
  const VERSION = 1;
  const TAKT_MS = 2500;
  let topf = {};                     // produkt → Erlös seit der letzten Anzeige

  /* Vor jeder Buchung (module/regeln.js): Erlös sammeln */
  ((window.__erzweltRegelnTeile ||= {}).buchenVor ||= []).push((produkt, hergestellt, verkauft, erloes) => {
    if (erloes > 0) topf[produkt] = (topf[produkt] || 0) + erloes;
  });

  const bewegt = () => typeof OPT === "undefined" || (OPT.anim !== 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches);
  function kasseLeuchten(){
    const p = document.querySelector("#hud .pille.kasse");
    if (!p) return;
    p.classList.remove("geld-rein"); void p.offsetWidth; p.classList.add("geld-rein");
  }
  function aufsteigen(pin, betrag){
    const welt = document.getElementById("welt");
    if (!welt || !pin) return;
    const el = document.createElement("div");
    el.className = "geld-plus";
    el.innerHTML = geldMarke(betrag, "gewinn");   // gleiches Abzeichen wie überall
    el.style.left = pin.offsetLeft + "px";
    el.style.top = pin.offsetTop + "px";
    welt.append(el);
    setTimeout(() => el.remove(), 1700);
  }
  setInterval(() => {
    const summe = Object.values(topf).reduce((a, b) => a + b, 0);
    if (!summe) return;
    const jetzt = topf; topf = {};
    if (typeof spielAktiv === "undefined" || !spielAktiv || document.body.classList.contains("siedlung-auf")) return;
    kasseLeuchten();
    if (!bewegt()) return;
    // Markt offen: Münzen fliegen vom Marktstand zur Kasse (markt-stand.js)
    if (typeof aktiveSeite !== "undefined" && aktiveSeite === "markt"){ window.__erzweltMarktStand?.muenzen(summe); return; }
    if (typeof aktiveSeite !== "undefined" && aktiveSeite !== "karte") return;
    for (const [produkt, betrag] of Object.entries(jetzt)){
      const orte = (S.fabriken || []).filter(f => f.produkt === produkt && !f.restbau).map(f => f.land);
      if (!orte.length) continue;
      for (const land of orte){
        const pin = document.querySelector(`#welt .pin[data-pin="fab"][data-id="${land}"]:not(.im-nebel)`);
        aufsteigen(pin, Math.round(betrag / orte.length));
      }
    }
  }, TAKT_MS);

  const stil = document.createElement("style");
  stil.id = "erzwelt-geld-sichtbar-style";
  stil.textContent = `
    .geld-plus{position:absolute;z-index:30;pointer-events:none;white-space:nowrap;
      transform:translate(-50%,calc(-100% - 46px)) scale(var(--nb-s,1));transform-origin:50% 100%;
      font-size:15px;animation:geldPlus 1.6s ease-out forwards}
    .geld-plus .abzeichen{font-size:15px;padding:3px 10px 3px 4px;border:2px solid #b6f0cf;box-shadow:0 3px 8px #0005}
    @keyframes geldPlus{0%{opacity:0;margin-top:6px}15%{opacity:1}70%{opacity:1}100%{opacity:0;margin-top:-34px}}
    #hud .pille.kasse.geld-rein{animation:kasseRein .7s ease-out}
    @keyframes kasseRein{0%{box-shadow:0 0 0 0 #2fbe7eaa}40%{box-shadow:0 0 0 6px #2fbe7e55;transform:scale(1.04)}100%{box-shadow:0 0 0 10px #2fbe7e00}}
  `;
  document.head.append(stil);

  window.__erzweltGeldSichtbar = {version:VERSION, topf:() => ({...topf})};
})();
