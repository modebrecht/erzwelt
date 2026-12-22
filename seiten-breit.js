"use strict";
/* ============================================================
   FIRMA-SEITEN ZWEISPALTIG AM PC (8.12.2026)

   Bei 720p sah man von Markt, Team, Wissen und Ziel nur die obere Hälfte eines
   schmalen Blatts, links und rechts lag leere Karte. Ab 1180 px Breite wird das
   Blatt breiter:
   - Markt, Team, Ziel: die Karten (Blöcke) verteilen sich in Lesereihenfolge auf
     zwei Spalten – links die ersten, rechts der Rest; die Trennstelle ist die, bei
     der die längere Spalte am kürzesten ist. Sie springt nur, wenn es sich deutlich
     lohnt (sonst wechseln Karten beim täglichen Neuzeichnen die Spalte).
   - Wissen: die Wissensfelder und die Geschichts-Kapitel stehen im Raster.
   - Der Tipp steht rechts neben dem Titel statt über dem Blatt.
   Inhalt und Regeln bleiben gleich; nur die Anordnung ändert sich.
   Aufruf nach jedem Füllen der Seite: module/seiten.js (T.spalten).
   ============================================================ */
(function(){
  const BREIT = matchMedia("(min-width:1180px) and (min-height:560px)");
  const KOPF = ".seitenleiste, h1, .unter, .verkauf-kette-mini, .pe-reiterleiste";
  const trennung = {};

  function spalten(name){
    const seite = document.getElementById("seite");
    if (!seite) return;
    const breit = BREIT.matches && !seite.hidden;
    seite.classList.toggle("zweispaltig", breit);
    if (!breit || seite.querySelector(":scope > .seiten-spalten")) return;
    const bloecke = [...seite.children].filter(el => !el.matches(KOPF));
    if (bloecke.length < 2) return;   // Wissen: ein Bereich, Raster per CSS
    const huelle = document.createElement("div"), links = document.createElement("div"), rechts = document.createElement("div");
    huelle.className = "seiten-spalten";
    links.className = rechts.className = "spalte";
    huelle.append(links, rechts);
    bloecke[0].before(huelle);
    links.append(...bloecke);
    // Höhen in Spaltenbreite messen, dann die beste Trennstelle suchen
    const h = bloecke.map(b => { const st = getComputedStyle(b); return b.offsetHeight + parseFloat(st.marginTop) + parseFloat(st.marginBottom); });
    const summe = h.reduce((a, b) => a + b, 0);
    const laengere = k => { let l = 0; for (let i = 0; i < k; i++) l += h[i]; return Math.max(l, summe - l); };
    let beste = 1;
    for (let k = 2; k < h.length; k++) if (laengere(k) < laengere(beste)) beste = k;
    const alt = trennung[name];
    if (alt && alt < h.length && laengere(alt) - laengere(beste) < 80) beste = alt;
    trennung[name] = beste;
    rechts.append(...bloecke.slice(beste));
  }

  // Fenster breiter oder schmaler gezogen: Seite neu füllen
  BREIT.addEventListener?.("change", () => {
    const seite = document.getElementById("seite");
    if (!seite || seite.hidden || typeof aktiveSeite === "undefined") return;
    seitenStand = "";
    seiteFuellen(aktiveSeite);
  });

  const stil = document.createElement("style");
  stil.textContent = `
    @media (min-width:1180px) and (min-height:560px){
      #seite{width:min(1040px, calc(100vw - 230px));
        padding-top:calc(env(safe-area-inset-top) + 12px + max(0px, var(--questh) - 84px))}
      #spiel #quest.breit{left:auto;right:calc(50% - min(520px, 50vw - 115px) + 118px);width:430px;top:76px}
      #seite.zweispaltig > h1,#seite.zweispaltig > .unter,#seite.zweispaltig > .verkauf-kette-mini{margin-right:540px;padding-right:0}
      #seite .seiten-spalten{display:grid;grid-template-columns:1fr 1fr;gap:0 16px;align-items:start}
      #seite .spalte{min-width:0}
      #seite .spalte > :first-child{margin-top:0}
      #seite .spalte table{display:table}   /* sonst bleiben die Zeilen schmal (Block-Tabelle fürs Wischen am Handy) */
      #seite.zweispaltig .pe-reiterleiste.vier{grid-template-columns:repeat(4,1fr)}
      #seite.zweispaltig .pe-reiterleiste.drei{grid-template-columns:repeat(3,1fr)}
      #seite.zweispaltig .pe-reiterleiste.drei > :last-child{grid-column:auto}
      #seite.zweispaltig > div:has(> .segkarte){display:grid;grid-template-columns:1fr 1fr;gap:10px 14px}
      #seite.zweispaltig > div:has(> .segkarte) > :not(.segkarte){grid-column:1 / -1}
      #seite.zweispaltig > div:has(> .segkarte) > .segkarte{margin:0}
      #seite.zweispaltig .gs-liste{grid-template-columns:1fr 1fr;gap:8px 14px;padding-left:0}
      #seite.zweispaltig .gs-liste::before,#seite.zweispaltig .gs-liste > .gs-kapitel::after{display:none}
      #seite.zweispaltig .tieralbum{display:grid;grid-template-columns:1fr 1fr;column-gap:14px;align-items:start}
      #seite.zweispaltig .tieralbum > :not(.album-seite){grid-column:1 / -1}
    }
  `;
  document.head.append(stil);

  (window.__erzweltSeitenTeile ||= {}).spalten = spalten;
  window.__erzweltSeitenBreit = {version:1};
})();
