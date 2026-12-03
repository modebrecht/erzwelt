"use strict";
/* Kurze Seiten für Sek B: Markt-Tabelle ohne leere Rohstoffzeilen, Ziel ohne
   doppelte Meldungsliste. Die kürzeren Sätze stehen seit 3.12.2026 direkt in
   texte.de.js (früher hier zur Laufzeit ersetzt). Keine Spiellogik. */
(function(){
  const VERSION = 1;
  /* Markt: Rohstoffe ohne eigene Quelle in einer Zeile zusammenfassen */
  function rohstoffTabelle(root){
    const karte = [...(root?.querySelectorAll(".karte") || [])].find(k => [textVon("kurztexte.deine-rohstoffquellen"), textVon("kurztexte.lager-und-rohstoffquellen")].includes(k.querySelector("h3")?.textContent.trim()));
    const tabelle = karte?.querySelector("table");
    if (!tabelle || tabelle.dataset.kurz) return;
    let ohne = 0;
    for (const tr of [...tabelle.querySelectorAll("tr")].slice(1)){
      const td = tr.querySelectorAll("td");
      if (td.length < 4) continue;
      const leer = td[1].textContent.trim() === "–" && !+td[2].textContent.replace(/[^\d]/g, "") && !+td[3].textContent.replace(/[^\d]/g, "");
      if (leer){ tr.remove(); ohne++; }
    }
    if (ohne){
      const tr = document.createElement("tr");
      tr.innerHTML = textVon("kurztexte.weitere-rohstoffe-noch-keine", {p1:(ohne)});
      tabelle.appendChild(tr);
    }
    tabelle.dataset.kurz = "1";
  }

  /* Ziel: Meldungsliste weglassen – dafür gibt es oben «Verlauf» */
  function meldungenWeg(root){
    const karte = [...(root?.querySelectorAll(".karte") || [])].find(k => k.querySelector(":scope > h3")?.textContent.trim() === "Meldungen");
    karte?.remove();
  }

  /* Reiter nach jedem Füllen kürzen (module/seiten.js) */
  (window.__erzweltSeitenTeile ||= {}).kuerzen = function(){
    const seite = document.getElementById("seite");
    rohstoffTabelle(seite); meldungenWeg(seite);
  };
  window.__erzweltKurztexte = {version:VERSION + 1};
})();
