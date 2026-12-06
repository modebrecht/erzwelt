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
  const style = document.createElement("style");
  style.id = "erzwelt-aufgabe-kompakt-style";
  style.textContent = `
    #quest:not(.breit) #q-titel{font-size:var(--f0)}
    /* Aufgeklappt nie höher als der Platz bis zur Leiste unten: sonst scrollen */
    #quest:not(.kompakt){max-height:calc(100dvh - var(--hudh) - var(--dockh) - 24px);overflow-y:auto;overscroll-behavior:contain}

    @media (max-width:819px){
      /* In den Menüs: nur Kopfzeile («Aufgabe 3/12», «Wissens-Quest 2/6») – Antippen klappt auf */
      #quest.mini{padding:6px 10px!important;min-height:0}
      #quest.mini > :not(.kopf):not(.klapp-knopf){display:none!important}
      #quest.mini .klapp-knopf{top:50%;transform:translateY(-50%)}
      #quest.mini .kopf{white-space:normal}
      #quest.mini .kopf #q-art{line-height:1.2}
      #quest.mini.wissen-bereit::after{content:none}
      #quest{padding:8px 11px 10px}
      #quest .kopf{white-space:normal;min-width:0;letter-spacing:.03em}
      #quest .kopf #q-art{min-width:0;line-height:1.2}
      #quest.kompakt .kopf{white-space:normal;letter-spacing:0}
      #quest.kompakt .kopf #q-art{overflow:visible;text-overflow:clip;line-height:1.2}
      #quest b#q-titel{margin:3px 0 1px}
      /* Tipp nach dem Tutorial: Kopf, Titel und Pfeil-Knopf in einer Zeile, Text darunter (Matty, 6.12.2026: platzsparend) */
      #spiel #quest.tipp:not(.mini):not(.kompakt){display:grid!important;grid-template-columns:auto minmax(0,1fr) auto;column-gap:8px;align-items:center}
      #spiel #quest.tipp:not(.mini):not(.kompakt) > *{grid-column:1 / -1}
      #spiel #quest.tipp:not(.mini):not(.kompakt) > .kopf{grid-column:1!important;grid-row:1;float:none;margin:0}
      #spiel #quest.tipp:not(.mini):not(.kompakt) > #q-titel{grid-column:2!important;grid-row:1;margin:0;white-space:normal}
      #spiel #quest.tipp:not(.mini):not(.kompakt) > .objective-guide-action{grid-column:3!important;grid-row:1!important;justify-self:end;margin:0;
        font-size:0;gap:0;width:44px;height:40px;min-height:0;padding:0;display:grid;place-items:center}
      #spiel #quest.tipp:not(.mini):not(.kompakt) > .objective-guide-action svg{width:18px;height:18px}
      #spiel #quest.tipp:not(.mini):not(.kompakt) > #q-text{margin-top:3px}
      /* Wissens-Quest: Kopf «Wissens-Quest 2/6» ist lang, der Titel steht darum darunter über die ganze Breite */
      #spiel #quest.tipp.wissen-quest:not(.mini):not(.kompakt) > #q-titel{grid-column:1 / -1!important;grid-row:2;margin-top:2px}
      #quest.tipp > .fortschritt{display:none}
      /* Mit Klapp-Knopf: der zeigt nur den Pfeil, «Ziel zeigen» steht links davon (sonst lag er darüber) */
      #quest.tipp.hat-klapp:not(.mini):not(.kompakt) .klapp-knopf{font-size:0;gap:0;padding:0;width:34px;justify-content:center;top:10px}
      #spiel #quest.tipp.hat-klapp:not(.mini):not(.kompakt) > .objective-guide-action{margin-right:38px}
      #spiel #quest.tipp.hat-klapp:not(.mini):not(.kompakt) > .kopf{padding-right:0}
      #quest .tipp-weiter{margin:-6px 0 -6px 6px;width:38px;height:32px;border-radius:9px;border:1.5px solid #d9c9a3;background:#fff;
        font:900 18px/1 var(--fs,inherit);color:#5a4a33;display:inline-grid;place-items:center;padding:0 0 2px;cursor:pointer}
      /* «Aufgabe 3/13» und Titel in einer Zeile: spart eine Zeile Höhe (Matty, 6.12.2026) */
      #quest .kopf{float:left;margin:0 8px 0 0}
      #quest b#q-titel{min-height:18px;line-height:18px}
      #quest #q-text{clear:left}
      #quest.kompakt #q-titel{font-size:var(--f0);white-space:normal}

      /* Tutorial auf der Karte */
      #quest:not(.breit) .tutorial-zusammenhang{display:none!important}
      #quest:not(.breit) .phase-zeile{margin-top:7px}
      #quest:not(.breit) .phase-zeile .tutorial-phase-name{display:none}
      #quest .objective-guide-action{min-height:36px;margin-top:8px;padding-top:4px;padding-bottom:4px;font-size:var(--f0)}

      /* Wissen freigeschaltet */
      #quest .wissen-quest-action{min-height:36px;margin-top:7px;padding-top:5px;padding-bottom:5px}

      /* Auf anderen Reitern bleibt die ganze Breite für den Titel frei. */
      #quest.kompakt.wissen-bereit{padding-right:11px!important}
      #quest.kompakt.wissen-bereit > button.wissen-quest-action:not(#_){display:block!important;
        min-height:32px;padding:3px 12px;font-size:var(--f0)}
      #quest.kompakt.wissen-bereit .quest-map-cue{display:none!important}
      #quest.kompakt.wissen-bereit::after{content:none}

    }
  `;
  document.head.appendChild(style);

  /* Kopfzeile «Neues Wissen» statt «Wissen freigeschaltet»: module/quest.js */
  window.__erzweltAufgabeKompakt = {version: VERSION};
})();
