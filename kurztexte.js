"use strict";
/* Kurze Seiten für Sek B: Ziel ohne
   doppelte Meldungsliste. Die kürzeren Sätze stehen seit 3.12.2026 direkt in
   texte.de.js (früher hier zur Laufzeit ersetzt). Keine Spiellogik. */
(function(){
  const VERSION = 1;
  /* Ziel: Meldungsliste weglassen – dafür gibt es oben «Verlauf» */
  function meldungenWeg(root){
    const karte = root?.querySelector(".karte.meldungen-karte");
    karte?.remove();
  }

  /* Reiter nach jedem Füllen kürzen (module/seiten.js) */
  (window.__erzweltSeitenTeile ||= {}).kuerzen = function(){
    const seite = document.getElementById("seite");
    meldungenWeg(seite);
  };
  window.__erzweltKurztexte = {version:VERSION + 1};
})();
