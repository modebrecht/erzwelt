"use strict";
/* ============================================================
   AUFGABENKARTE (#quest): alle Stilregeln an einem Ort

   Vorher in 8 Dateien verteilt (tutorial-enhance, map-focus-navigation,
   knowledge-quest-flow, objective-guide, aufgabe-klappen, handy-layout,
   aufgabe-kompakt, stil). Jede Datei überstimmte die vorherige mit mehr
   Spezifität oder Vorrang-Markierung; daher kamen verdeckte Knöpfe und umbrechende
   Titel (Matty, 6.12.2026). Reihenfolge hier = alte Ladereihenfolge.
   Neue Regeln für die Aufgabenkarte gehören in diese Datei, ohne Vorrang-Markierung.
   (Die Ausnahme «inset» der Erledigt-Zeile ist seit 6.12.2026 weg: feinschliff.js setzt
   den schwebenden Kasten jetzt ohne Vorrang.)
   Grundform der Karte: erzwelt-core.html. Prüfen: node tests/ui-vergleich.mjs.
   ============================================================ */
(function(){
  const stil = document.createElement("style");
  stil.id = "erzwelt-aufgabe-stil";
  stil.textContent = `
    /* ---------- aus tutorial-enhance.js ---------- */
    #quest.tutorial-aktiv:not(.breit){width:min(64%,300px)}
    #quest .tutorial-kette{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin:8px 0 6px}
    #quest .tutorial-phase{min-width:0;padding:4px 3px;border-radius:8px;background:#e8deca;color:#78684e;
      text-align:center;font-size:9px;font-weight:800;line-height:1.1;border:1px solid transparent}
    #quest .tutorial-phase b{display:block;font-family:"Baloo 2",sans-serif;font-size:11px;line-height:1}
    #quest .tutorial-phase.erledigt{background:#e0f2e8;color:#276b4d}
    #quest .tutorial-phase.aktiv{background:#fff0c9;color:#71500e;border-color:#edc766;box-shadow:0 0 0 2px #f5b73d20}
    #quest .tutorial-phase-name{font-size:10px;color:var(--grau);font-weight:800;text-align:center;margin:-1px 0 5px}
    #quest .tutorial-zusammenhang{margin-top:6px;padding:6px 8px;border-radius:9px;background:#eef6f3;color:#31594a;
      font-size:10.5px;line-height:1.25;font-weight:700}
    #quest .tutorial-zusammenhang b{display:inline;font-family:inherit;font-size:inherit;color:#1f6b4e;margin:0}
    #quest:not(.breit) .tutorial-phase span{display:none}
    #quest:not(.breit) .tutorial-phase{padding:4px 2px}
    #spiel #quest #tutorial-lernfeedback.in-aufgabe{position:relative;inset:auto;z-index:auto;width:auto;transform:none;float:none;
      margin:0 0 7px;padding:5px 9px 7px;border-width:1.5px;border-radius:10px;box-shadow:none;text-align:left;font-size:var(--f0);line-height:1.35;
      animation:aufgabeFeedbackEin .22s ease-out both}
    #spiel #quest:is(.mini,.kompakt) > #tutorial-lernfeedback.in-aufgabe{display:block;margin:0 0 5px}
    #spiel #quest:is(.mini,.kompakt):has(> #tutorial-lernfeedback) > .klapp-knopf{top:auto;bottom:4px;transform:none}
    #quest #tutorial-lernfeedback.in-aufgabe b{display:inline;font-size:inherit;margin:0;line-height:inherit}
    #quest #tutorial-lernfeedback.in-aufgabe.feedback-aus{animation:aufgabeFeedbackAus 240ms ease-in both}

    /* ---------- aus map-focus-navigation.js ---------- */
    #quest.map-link{cursor:pointer;padding-right:43px;transition:transform .18s ease,box-shadow .18s ease}
    #quest.map-link:active{transform:scale(.992)}
    #quest.map-link:hover .quest-map-cue{background:#f5b73d24;color:#835b0b;border-color:#f5b73d55}

    /* ---------- aus knowledge-quest-flow.js ---------- */
    #quest.wissen-quest{border-top-color:#4aa978}
    #quest.wissen-quest #q-punkte{margin-top:7px}
    #quest.wissen-bereit{border-top-color:var(--gruen)}
    #quest.wissen-bereit:not(.breit){animation:wissenQuestPulse .8s ease 3}
    #quest .wissen-quest-action{width:100%;margin-top:8px;padding:8px 10px;border-radius:10px;
      background:var(--gruen);color:#fff;font-family:"Baloo 2",sans-serif;font-weight:800;
      box-shadow:0 3px 0 #18734a;font-size:var(--f1)}
    #quest .wissen-quest-action:active{transform:translateY(2px);box-shadow:0 1px 0 #18734a}

    /* ---------- aus objective-guide.js ---------- */
    #quest .objective-guide-action{
      width:100%;min-height:42px;margin-top:8px;padding:8px 12px;border-radius:10px;
      display:flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;
      background:#fff7df;color:#704d0b;border:1.5px solid #e5ba55;
      font-family:"Baloo 2",sans-serif;font-weight:800;font-size:var(--f1);
      box-shadow:0 2px 0 #d6a438;
    }
    #quest .objective-guide-action:active{transform:translateY(1px);box-shadow:0 1px 0 #d6a438}
    #quest .objective-guide-action svg{width:15px;height:15px;flex:none}
    #quest.wissen-quest .objective-guide-action{background:#edf8f1;color:#276548;border-color:#83c69f;box-shadow:0 2px 0 #5aa77d}
    #quest.wissen-quest .objective-guide-action:active{box-shadow:0 1px 0 #5aa77d}
    @media(max-width:560px){
      #quest.wissen-quest:not(.breit){width:min(64%,300px)}
    }

    /* ---------- aus aufgabe-klappen.js ---------- */
    #quest.tutorial-aktiv #q-punkte{display:none}
    #quest.breit.kompakt{padding:7px 46px 8px 12px;cursor:pointer}
    #quest.kompakt > :not(.kopf):not(#q-titel):not(.quest-map-cue, .klapp-knopf){display:none}
    #quest.kompakt .kopf{font-size:11px}
    #quest.kompakt #q-titel{font-size:var(--f1);margin:1px 0 0;white-space:normal;line-height:1.2}
    #quest.kompakt .quest-map-cue{top:50%;transform:translateY(-50%)}
    #quest.kompakt:not(.map-link)::after{content:"";position:absolute;right:16px;top:50%;width:9px;height:9px;
      border:solid var(--grau);border-width:0 2.5px 2.5px 0;transform:translateY(-70%) rotate(45deg)}
    #quest .tutorial-phase span{display:none}
    #quest .klapp-knopf{position:absolute;top:6px;right:8px;display:inline-flex;align-items:center;gap:3px;min-height:30px;
      padding:3px 8px 3px 10px;border:0;border-radius:99px;background:#efe4cb;color:#4d3b1c;font:800 var(--f0)/1 Nunito,sans-serif;cursor:pointer;z-index:2}
    #quest .klapp-knopf[hidden]{display:none}
    #quest .klapp-knopf::before{content:"";position:absolute;inset:-7px -4px}
    /* «Ziel zeigen» 28 px hoch: Trefferfläche 44 px, sichtbar gleich (19.12.2026, E6) */
    #quest .objective-guide-action{position:relative}
    #quest .objective-guide-action::before{content:"";position:absolute;inset:min(0px, calc((100% - 44px) / 2))}
    /* Tippfläche 44 px, Aussehen bleibt */
    #quest .klapp-knopf svg{width:14px;height:14px;transition:transform .15s}
    #quest .klapp-knopf[aria-expanded="true"] svg{transform:rotate(180deg)}
    #quest.hat-klapp .kopf{padding-right:84px}
    #quest.hat-klapp.kompakt::after{content:none}
    #quest.hat-klapp .quest-map-cue{display:none}

    /* ---------- aus handy-layout.js ---------- */
    /* Abstand zwischen Bedienleiste und Aufgabe: 7px. */
    #quest:not(.breit){top:calc(var(--hudh) - 1px)}
    #spiel #quest:not(.breit){right:var(--aufgabe-rechts);width:var(--aufgabe-breite)}
    #quest #q-titel,#quest #q-text{overflow-wrap:anywhere}
    /* Handy: Karte über die ganze Breite */
    @media (max-width:819px){#spiel #quest:not(#_),#spiel #quest.breit:not(#_){left:10px;right:10px;width:auto}}
    /* PC (auch Schul-PC 1280×720): mindestens 380 px breit, rechts bündig mit den Einstellungen.
       Vorher nur so breit wie Pause bis Einstellungen (≈ 180 px) und dadurch sehr hoch (Matty, 6.12.2026). */
    @media (min-width:820px){#spiel #quest:not(.breit){width:max(var(--aufgabe-breite), min(380px, 45vw))}}
    /* PC mit Platz: Aufgabe in der Kopfzeile zwischen Kasse/Tag und Tempo (handy-layout.js setzt .aufgabe-oben) */
    #spiel.aufgabe-oben #quest:not(.breit){top:calc(env(safe-area-inset-top) + 8px);left:var(--aufgabe-links);right:var(--aufgabe-bis);
      width:auto;max-width:640px}
    /* Gleiches Raster auf Handy und PC: Kopf, Titel und Knopf in einer Zeile */
    /* «Ziel zeigen» oben rechts in der Zeile von «Aufgabe 9/13» und Titel, keine eigene Zeile (Matty, 6.12.2026: Knöpfe rechts) */
      /* Immer als Raster, auch ohne Knopf (z. B. bei offenem Fenster): sonst stand der Titel unter «Aufgabe 9/13» (Matty, 6.12.2026) */
      #spiel #quest:not(.mini):not(.kompakt){display:grid;grid-template-columns:auto minmax(0,1fr) auto;column-gap:8px;align-items:center}
    #spiel #quest:not(.mini):not(.kompakt) > *{grid-column:1 / -1}
    #spiel #quest:not(.mini):not(.kompakt) > .kopf{grid-column:1;grid-row:1;float:none;margin:0}
    #spiel #quest:not(.mini):not(.kompakt) > .kopf + #q-titel{grid-column:2 / -1;grid-row:1;margin:0}
    #spiel #quest:not(.mini):not(.kompakt) > .kopf + #q-titel{grid-column:2}
    /* Karten-Symbol (bei offenem Fenster) ebenfalls rechts in der ersten Zeile statt über dem Text */
      #spiel #quest:not(.mini):not(.kompakt):not(#_) > .quest-map-cue{position:static;grid-column:3;grid-row:1;justify-self:end;align-self:center;margin:0;transform:none}
    #spiel #quest.map-link:not(.mini):not(.kompakt):not(#_){padding-right:12px}
    #spiel #quest:not(.mini):not(.kompakt) > .phase-zeile{margin-top:7px}
    #spiel #quest:not(.mini):not(.kompakt) > .objective-guide-action{grid-column:3;grid-row:1;justify-self:end;width:auto;margin:0;min-height:28px;height:28px;padding:0 10px;font-size:13px;border-radius:9px}
    /* Mit Klapp-Knopf oben rechts: der zeigt nur den Pfeil, die Knöpfe stehen links davon */
      #spiel #quest.hat-klapp:not(.mini):not(.kompakt):is(:has(> .objective-guide-action),:has(> .wissen-quest-action)) > .klapp-knopf{font-size:0;gap:0;padding:0;width:34px;justify-content:center;top:10px}
    #spiel #quest.hat-klapp:not(.mini):not(.kompakt):not(#_) > :is(.objective-guide-action,.wissen-quest-action){margin-right:38px}
    /* Eingeklappt (Menü oder Karte) mit «Wissen ansehen»: Kopf links, Knopf rechts in einer Zeile.
       Der Klapp-Knopf entfällt dann, der grüne Knopf ist die Handlung (vorher lagen beide übereinander). */
    #spiel #quest:is(.mini,.kompakt).wissen-bereit:has(> .wissen-quest-action){display:grid;grid-template-columns:auto minmax(0,1fr) auto;
      column-gap:8px;align-items:center;padding-right:10px}
    #spiel #quest:is(.mini,.kompakt).wissen-bereit:has(> .wissen-quest-action) > *{grid-column:1 / -1}
    #spiel #quest:is(.mini,.kompakt).wissen-bereit:has(> .wissen-quest-action) > .kopf{grid-column:1;grid-row:1;float:none;margin:0;padding-right:0}
    #spiel #quest:is(.mini,.kompakt).wissen-bereit:has(> .wissen-quest-action) > #q-titel{grid-column:2;grid-row:1;margin:0;font-size:var(--f0);text-align:left}
    #spiel #quest:is(.mini,.kompakt).wissen-bereit:has(> .wissen-quest-action) > .klapp-knopf{display:none}
    #spiel #quest:is(.mini,.kompakt).wissen-bereit:has(> .wissen-quest-action) > button.wissen-quest-action:not(#_){display:block;grid-column:3;grid-row:1;
      justify-self:end;width:auto;margin:0;min-height:28px;height:28px;padding:0 11px;font-size:13px;border-radius:9px}
    /* Schmale Handys: nur der Pfeil, damit der Titel Platz hat */
      @media (max-width:379px){
      #spiel #quest:not(.mini):not(.kompakt) > .objective-guide-action{padding:0;width:40px;gap:0}
      #spiel #quest:not(.mini):not(.kompakt) > .objective-guide-action > span{display:none}
      }
    /* «Wissen ansehen» ebenso oben rechts; der Titel der Wissens-Quest steht dann darunter über die ganze Breite */
      #spiel #quest:not(.mini):not(.kompakt):has(> .wissen-quest-action){display:grid;grid-template-columns:auto minmax(0,1fr) auto;column-gap:8px;align-items:center}
    #spiel #quest:not(.mini):not(.kompakt):not(#_) > .wissen-quest-action{grid-column:3;grid-row:1;justify-self:end;width:auto;margin:0;min-height:28px;height:28px;padding:0 11px;font-size:13px;border-radius:9px}
    #spiel #quest:not(.mini):not(.kompakt):has(> .wissen-quest-action) > .kopf + #q-titel{grid-column:1 / -1;grid-row:2;margin-top:3px}
    /* 4. Aufgabenkasten kürzer */
    #quest .phase-zeile{display:flex;align-items:center;gap:8px;margin:8px 0 0}
    #quest .phase-zeile[hidden]{display:none}
    #quest .phase-zeile .tutorial-phase-name{margin:0;text-align:left;white-space:nowrap;font-size:10.5px}
    #quest .phase-zeile .tutorial-kette{flex:1;min-width:0;margin:0;gap:3px}
    #quest .phase-zeile .tutorial-phase{height:7px;padding:0;border:0;border-radius:99px;box-shadow:none}
    #quest .phase-zeile .tutorial-phase b,#quest .phase-zeile .tutorial-phase span{display:none}
    #quest .phase-zeile .tutorial-phase.erledigt{background:var(--gruen)}
    #quest .phase-zeile .tutorial-phase.aktiv{background:var(--gold)}
    #quest .tutorial-zusammenhang{background:none;padding:0;margin-top:5px;border-radius:0}
    #quest .objective-guide-action{margin-top:9px;padding-top:6px;padding-bottom:6px}
    #quest:not(.kompakt):is(:has(.objective-guide-action),:has(.wissen-quest-action)) .quest-map-cue{display:none}
    #quest.map-link:not(.kompakt):is(:has(.objective-guide-action),:has(.wissen-quest-action)){padding-right:12px}

    /* ---------- aus aufgabe-kompakt.js ---------- */
    #quest:not(.breit) #q-titel{font-size:var(--f0)}
    /* Aufgeklappt nie höher als der Platz bis zur Leiste unten: sonst scrollen */
    #quest:not(.kompakt){max-height:calc(100dvh - var(--hudh) - var(--dockh) - 24px);overflow-y:auto;overscroll-behavior:contain}
    @media (max-width:819px){
      /* In den Menüs: nur Kopfzeile («Aufgabe 3/12», «Wissens-Quest 2/6») – Antippen klappt auf */
      #quest.mini{padding:6px 10px;min-height:0}
      #quest.mini > :not(.kopf):not(.klapp-knopf){display:none}
      /* Titel bleibt sichtbar («Tipp · Verbesserung möglich» statt nur «Tipp», 19.12.2026 E3): eine Zeile neben dem Kopf,
         bricht bei langen Titeln um statt abzuschneiden; rechts Platz für «Mehr» */
      #quest.mini{display:flex;align-items:center;gap:7px}
      #quest.mini.hat-klapp{padding-right:80px}
      #spiel #quest.mini > .kopf{flex:none;padding-right:0}
      #quest.mini > #q-titel{display:block;flex:1;min-width:0;margin:0;font-size:var(--f0);line-height:1.2;white-space:normal;text-align:left;overflow-wrap:normal}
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
      #spiel #quest.tipp:not(.mini):not(.kompakt){display:grid;grid-template-columns:auto minmax(0,1fr) auto;column-gap:8px;align-items:center}
      #spiel #quest.tipp:not(.mini):not(.kompakt) > *{grid-column:1 / -1}
      #spiel #quest.tipp:not(.mini):not(.kompakt) > .kopf{grid-column:1;grid-row:1;float:none;margin:0}
      #spiel #quest.tipp:not(.mini):not(.kompakt) > #q-titel{grid-column:2;grid-row:1;margin:0;white-space:normal}
      #spiel #quest.tipp:not(.mini):not(.kompakt) > .objective-guide-action{grid-column:3;grid-row:1;justify-self:end;margin:0;
      width:auto;min-height:28px;height:28px;padding:0 10px;font-size:13px;border-radius:9px}
      #spiel #quest.tipp:not(.mini):not(.kompakt) > #q-text{margin-top:3px}
      /* Wissens-Quest: Kopf «Wissens-Quest 2/6» ist lang, der Titel steht darum darunter über die ganze Breite */
      #spiel #quest.tipp.wissen-quest:not(.mini):not(.kompakt) > #q-titel{grid-column:1 / -1;grid-row:2;margin-top:2px}
      #quest.tipp > .fortschritt{display:none}
      /* Mit Klapp-Knopf: der zeigt nur den Pfeil, «Ziel zeigen» steht links davon (sonst lag er darüber) */
      #quest.tipp.hat-klapp:not(.mini):not(.kompakt) .klapp-knopf{font-size:0;gap:0;padding:0;width:34px;justify-content:center;top:10px}
      #spiel #quest.tipp.hat-klapp:not(.mini):not(.kompakt) > .objective-guide-action{margin-right:38px}
      #spiel #quest.tipp.hat-klapp:not(.mini):not(.kompakt) > .kopf{padding-right:0}
      #quest .tipp-weiter{margin:-6px 0 -6px 6px;width:38px;height:32px;border-radius:9px;border:1.5px solid #d9c9a3;background:#fff;
      font:900 18px/1 var(--fs,inherit);color:#5a4a33;display:inline-grid;place-items:center;padding:0 0 2px;cursor:pointer}
      #quest .tipp-weiter{position:relative}
      #quest .tipp-weiter::before{content:"";position:absolute;inset:-6px -3px}   /* Treffer 44 × 44, sichtbar 38 × 32 (22.12.2026) */
      /* «Aufgabe 3/13» und Titel in einer Zeile: spart eine Zeile Höhe (Matty, 6.12.2026) */
      #quest .kopf{float:left;margin:0 8px 0 0}
      #quest b#q-titel{min-height:18px;line-height:18px}
      #quest #q-text{clear:left}
      #quest.kompakt #q-titel{font-size:var(--f0);white-space:normal}

      /* Tutorial auf der Karte */
      #quest:not(.breit) .tutorial-zusammenhang{display:none}
      #quest:not(.breit) .phase-zeile{margin-top:7px}
      #quest:not(.breit) .phase-zeile .tutorial-phase-name{display:none}
      #quest .objective-guide-action{min-height:36px;margin-top:8px;padding-top:4px;padding-bottom:4px;font-size:var(--f0)}

      /* Wissen freigeschaltet */
      #quest .wissen-quest-action{min-height:36px;margin-top:7px;padding-top:5px;padding-bottom:5px}

      /* Auf anderen Reitern bleibt die ganze Breite für den Titel frei. */
      #quest.kompakt.wissen-bereit{padding-right:11px}
      #quest.kompakt.wissen-bereit > button.wissen-quest-action:not(#_){display:block;
      min-height:32px;padding:3px 12px;font-size:var(--f0)}
      #quest.kompakt.wissen-bereit .quest-map-cue{display:none}
      #quest.kompakt.wissen-bereit::after{content:none}
    }

    /* ---------- aus stil.js ---------- */
    #quest .objective-guide-action{
      background:#fff;color:var(--tinte);border:0;border-radius:12px;
      box-shadow:inset 0 0 0 2px var(--linie),0 3px 0 var(--kante-papier)}
    #quest .objective-guide-action:active{
      box-shadow:inset 0 0 0 2px var(--linie),0 1px 0 var(--kante-papier)}
    #quest .wissen-quest-action{border-radius:12px}
    #quest .kopf{
      text-transform:none;letter-spacing:normal}
    #quest .kopf{font-weight:800}
  `;
  document.head.appendChild(stil);
})();

/* Früher aufgabe-kompakt.js (zuletzt nur noch Kopf und Versionsmarke, 8.12.2026 hierher):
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
*/
window.__erzweltAufgabeKompakt = {version:1};
