"use strict";
/* ============================================================
   KARTE: kleine Hilfen nach jedem Zeichnen

   - Fabrik-Materialliste: «Kupfer 303/2» → «Kupfer: 303 da · 2 pro Stück»
   - Tutorial zeigt auf die Leiste unten: Blatt endet darüber
   - «Ziel zeigen»: Ziel-Pin landet unter der Aufgabenkarte, nicht dahinter
   Meldet sich in module/karte.js an (materialliste, dockHinweis, ansichtFokus).
   (bis 3.12.2026 Teil von sek-b-klarheit.js)
   ============================================================ */
(function(){
  /* Fabrik-Materialliste: «Kupfer 303/2» → «Kupfer: 303 da · 2 pro Stück». */
  function materiallisteKlaeren(){
    document.querySelectorAll(".prozess-materialliste span:not([data-klar])").forEach(sp => {
      const m = sp.textContent.match(/^(.+?) (\d+)\/(\d+)$/);
      if (!m) return;
      sp.dataset.klar = "1";
      sp.innerHTML = textVon("sekbklarheit.da-pro-stueck", {p1:(m[1]), p2:(m[2]), p3:(m[3])});
    });
  }

  /* Zeigt das Tutorial auf einen Knopf der Leiste unten (z. B. Team),
     endet das Blatt über der Leiste, damit der Knopf antippbar bleibt. */
  const dockHinweis = () => document.body.classList.toggle("dock-hinweis",
    tutorialLaeuft() && !!document.querySelector("#dock button.wink"));
  const dockEl = document.getElementById("dock");
  if (dockEl) new MutationObserver(dockHinweis).observe(dockEl, {subtree:true, attributes:true, attributeFilter:["class"]});
  /* Nach jedem Zeichnen (module/karte.js) */
  Object.assign((window.__erzweltKarteTeile ||= {}), {materialliste:materiallisteKlaeren, dockHinweis});

  /* ---------- 3. «Ziel zeigen» nicht hinter der Aufgabenkarte ----------
     map-focus-navigation rechnet mit der Ecke des Pins statt mit seinem
     sichtbaren Kopf. Hier wird der Ziel-Pin berechnet und so platziert,
     dass er mittig und unterhalb der Aufgabenkarte erscheint. */
  /* Kamera zum Ziel-Pin: umfasst die Ansicht aus performance-pass.js (module/karte.js) */
  (window.__erzweltKarteTeile ||= {}).ansichtFokus = function(vorherAnsicht){
    let zuletzt = 0;
    return function(){
      const fokus = welt.classList.contains("map-focus-moving");
      if (!fokus || Date.now() - zuletzt < 700 || aktiveSeite !== "karte") return vorherAnsicht();
      zuletzt = Date.now();
      const W = sicht.clientWidth;
      const hud = document.getElementById("hud")?.offsetHeight || 56;
      const dock = document.getElementById("dock")?.offsetHeight || 86;
      const oben = hud + 8, unten = Math.max(oben + 80, sicht.clientHeight - dock - 8);
      const alt = oben + (unten - oben) * .48;
      // Ziel-Pin aus der Kamera-Formel zurückrechnen.
      const px = (W * .5 - ansicht.x) / ansicht.z, py = (alt - ansicht.y) / ansicht.z;
      const pin = [...document.querySelectorAll("#welt .pin")].find(p =>
        Math.abs(p.offsetLeft + p.offsetWidth / 2 - px) < 3 && Math.abs(p.offsetTop + Math.min(28, p.offsetHeight / 2) - py) < 3);
      const kopf = pin && (pin.querySelector(".knopf") || pin);
      if (!kopf) return vorherAnsicht();

      let zielY = alt;
      const q = document.getElementById("quest");
      const s = sicht.getBoundingClientRect();
      if (q && !q.hidden && !q.classList.contains("breit")){
        const r = q.getBoundingClientRect();
        const kartenUnten = r.bottom - s.top;
        const deckt = r.left - s.left < W / 2 + 40 && r.right - s.left > W / 2 - 40 && kartenUnten > alt - 50;
        if (deckt && kartenUnten + 70 < unten) zielY = kartenUnten + (unten - kartenUnten) * .42;
      }
      // Sichtbaren Pin-Kopf berechnen: Der Pin hängt an seinem unteren
      // Mittelpunkt (offsetLeft/offsetTop) und wird mit s = k/z skaliert.
      const zmin = Math.max(W / KARTE_B, 0.95);
      const z = Math.min(4.5, Math.max(zmin, ansicht.z));
      const sk = Math.max(0.62, Math.min(1, 0.45 + z * 0.55)) / z;
      const kopfX = (kopf === pin ? 0 : kopf.offsetLeft + kopf.offsetWidth / 2 - pin.offsetWidth / 2) * sk;
      const kopfY = (pin.offsetHeight - (kopf === pin ? pin.offsetHeight / 2 : kopf.offsetTop + kopf.offsetHeight / 2)) * sk;
      const weltX = pin.offsetLeft + kopfX, weltY = pin.offsetTop - kopfY;
      ansicht.z = z;
      ansicht.x = W / 2 - weltX * z;
      ansicht.y = zielY - weltY * z;
      document.body.classList.add("ziel-fokus");
      clearTimeout(window.__zielFokusTimer);
      window.__zielFokusTimer = setTimeout(() => document.body.classList.remove("ziel-fokus"), 2600);
      return vorherAnsicht();
    };
  };

  const stil = document.createElement("style");
  stil.id = "erzwelt-karte-hilfen-style";
  stil.textContent = `
    body.ziel-fokus #toasts{opacity:.12;transition:opacity .2s}
    .prozess-materialliste span b{font-weight:900}
  `;
  document.head.appendChild(stil);
})();
