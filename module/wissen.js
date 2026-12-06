"use strict";
/* ============================================================
   WISSEN: Lupe und nächster Schritt

   Einziger Ort, an dem lupeFuellen und naechsterSchritt festgelegt werden.
   Früher lagen je vier Fassungen übereinander; hier stehen ihre Schritte in
   derselben Reihenfolge hintereinander. Die Teile bleiben in ihrer Datei und
   melden sich in window.__erzweltWissenTeile an:

     lupeVor, lupeVoraussetzung, hinweis   didactic-should.js
     questSchritt          knowledge-quest-flow.js  Aufgabe der Wissens-Quest
     engpassSchritt        engpass.js       Engpass als nächster Schritt
     modellRegeln          modell-regeln.js «Das Spielmodell» als Tabelle
     lupeEinfuehrung       einfuehrung.js   Verbesserungen erst nach der Einführung
     lupeUebersichtZu      monatsuebersicht.js  Fenster wieder als Wissensfeld
     lupeGeschichteZu      geschichte.js    Fenster wieder als Wissensfeld
     quiz                  wissen-quiz.js   lange Tabellen zuklappen, Frage einfügen
     perkJetzt             perk-jetzt.js    was die Verbesserung jetzt bringt
     expeditionSchritt     nebel.js         fehlender Rohstoff: Expedition
   ============================================================ */
(function(){
  const T = window.__erzweltWissenTeile;
  const kernLupe = lupeFuellen;

  lupeFuellen = function(segId){
    T.lupeGeschichteZu?.();
    T.lupeUebersichtZu?.();
    T.lupeVor(segId);
    kernLupe(segId);
    T.lupeVoraussetzung(segId);
    T.modellRegeln?.(segId);
    T.lupeEinfuehrung();
    T.quiz?.(segId);
    T.perkJetzt?.(segId);
  };

  /* Reihenfolge: Expedition → Engpass (ohne Wissens-Quest) → Wissens-Quest → allgemeiner Hinweis */
  naechsterSchritt = function(){
    return T.expeditionSchritt?.() || T.engpassSchritt() || T.questSchritt() || T.hinweis();
  };

  window.__erzweltWissen = {version:1};
})();
