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
     modellRegeln          modell-regeln.js «Das Spielmodell» als Karten
     lupeEinfuehrung       einfuehrung.js   Verbesserungen erst nach der Einführung
     lupeUebersichtZu      monatsuebersicht.js  Fenster wieder als Wissensfeld
     lupeGeschichteZu      geschichte.js    Fenster wieder als Wissensfeld
     quiz                  wissen-quiz.js   lange Kartenlisten zuklappen, Frage einfügen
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
    tafelKopfSetzen("lupe");
  };

  /* Tipps nach dem Tutorial. Reihenfolge: Expedition → Engpass (ohne Wissens-Quest) → Wissens-Quest → allgemeiner Hinweis.
     Der gezeigte Tipp bleibt stehen, solange er gilt (gleicher Titel), auch wenn ein anderer wichtiger wird: Vorher
     sprang die Karte von Tipp zu Tipp (Matty, 6.12.2026: «der zweite überlagert den ersten … ein Mess»).
     Gelten mehrere, zeigt die Karte «Tipp 1/2 ›» zum Weiterblättern. */
  let gewaehlt = null;
  T.tippListe = [];
  naechsterSchritt = function(){
    const liste = [];
    // Allgemeiner Hinweis nur ohne Engpass und ohne Wissens-Quest: sonst zweimal dasselbe («Zinn fehlt …» und
    // «Produktion stockt: Zinn») oder ein Tipp neben dem Auftrag
    const ex = T.expeditionSchritt?.(), qu = T.questSchritt(), eng = T.engpassSchritt();
    for (const w of [ex, qu, eng, eng || qu ? null : T.hinweis()])
      if (w && !liste.some(x => x[0] === w[0])) liste.push(w);
    const vorher = (T.tippListe || []).map(x => x[0]);
    T.tippListe = liste;
    if (!liste.length){ gewaehlt = null; return null; }
    // Eine neue Expedition oder Wissens-Quest (vom Spieler ausgelöst) kommt sofort nach vorn
    const neu = [ex, qu].find(w => w && !vorher.includes(w[0]));
    if (neu) gewaehlt = neu[0];
    const w = liste.find(x => x[0] === gewaehlt) || liste[0];
    gewaehlt = w[0];
    return w;
  };
  T.tippWeiter = function(){
    const l = T.tippListe; if (l.length < 2) return;
    const i = l.findIndex(x => x[0] === gewaehlt);
    gewaehlt = l[(i + 1) % l.length][0];
    questZeichnen();
  };

  window.__erzweltWissen = {version:1};
})();
