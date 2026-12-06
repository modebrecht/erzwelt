"use strict";
/* ============================================================
   AUFGABE KOMPAKT

   Auf dem Handy bekommt die Karte mehr Platz. Nur Darstellung:
   - Tutorial-Aufgabe: ohne «Zusammenhang» (kommt als Rückmeldung nach
     dem Schritt) und ohne Phasen-Text; «Ziel zeigen» niedriger.
   - «Wissen freigeschaltet» heisst im Kopf «Neues Wissen»; Text ganz (die Karte
     ist minimiert und geht nur auf Wunsch auf), Engpass als einzeiliger Hinweis (Antippen führt hin).
   - Auf Markt, Team und Ziel ist «Wissen freigeschaltet» eine schmale
     Zeile mit «Ansehen» (aufgabe-klappen.js: questGehoertZuSeite).
   - Meldungen werden einzeln am Kartenrand gezeigt.
   - Handy: «Aufgabe 3/13» und Titel stehen in einer Zeile.
   ============================================================ */
(function(){
  const VERSION = 1;
  /* Stil der Aufgabenkarte: aufgabe-stil.js */

  /* Kopfzeile «Neues Wissen» statt «Wissen freigeschaltet»: module/quest.js */
  window.__erzweltAufgabeKompakt = {version: VERSION};
})();
