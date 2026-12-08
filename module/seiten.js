"use strict";
/* ============================================================
   REITER: Markt, Team, Ziel, Wissen (#seite)

   Einziger Ort, an dem seiteMarkt, seiteTeam, seiteZiel, seiteWissen und
   seiteFuellen festgelegt werden. Früher lagen bis zu fünf Hüllen aus
   verschiedenen Dateien übereinander; hier stehen ihre Schritte in derselben
   Reihenfolge hintereinander. Die Teile bleiben in ihrer Datei und melden sich
   in window.__erzweltSeitenTeile an:

     markt                   didactic-ui.js        Markt-Reiter (ersetzt den Kern)
     marktStand              markt-stand.js        Marktstand oben in «Verkauf»
     teamBrett               team-brett.js         Stellenbrett statt Tabelle «Wer arbeitet wo»
     wissenWeg               wissen-weg.js         Weg mit Schlössern über den Wissensfeldern
     teamKosten              belegschaft-regler.js   Monatslohn unter «Anstellen»
     teamVor, teamEinfuehrung   einfuehrung.js     Team in der Einführung
     pauseIkon               stil.js               Pause-Symbol im Kopf
     segMarke                wissen-quiz.js        Marke am Wissensfeld (Frage offen / ✓)
     geschichte              geschichte.js         Bereich Geschichte
     tierAlbum               karten-tiere.js       Tieralbum
     wissenReiter            produktentwicklung.js Reiter: Wissen, Geschichte, Tiere, Forschung
     zielZertifikat, formularOffen   abschluss-zertifikat.js   Karte vor «Neue Runde»
     zielNachweis            logik-fixes.js        Nachweis-Zähler und Hilfe
     zielHeld                ziel-positiv.js       laufendes Geschäft unter dem Titel
     drossel                 performance-pass.js
     kuerzen                 kurztexte.js
     spalten                 seiten-breit.js       zwei Spalten am PC (nach dem Kürzen)
   ============================================================ */
(function(){
  const T = window.__erzweltSeitenTeile;
  const kern = {team:seiteTeam, ziel:seiteZiel, wissenKopf, wissenFelder, fuellen:seiteFuellen};

  seiteMarkt = () => T.markt();
  seiteTeam = function(){
    T.teamVor();
    // Einführung: eigener Titel und Block statt Regler und Knopf
    return kern.team({nachAnstellen:T.teamKosten?.() || "", einsaetze:T.teamBrett?.(), ...(T.teamEinfuehrung?.() || {})});
  };
  /* Ziel: die Teile liefern ihren Inhalt, der Kern setzt ihn an feste Stellen der Vorlage */
  seiteZiel = function(){
    return kern.ziel({held:T.zielHeld?.() || "", nachweis:T.zielNachweis?.(), zertifikat:T.zielZertifikat?.() || ""});
  };
  /* Wissen: Kopf, dann die Bereiche; produktentwicklung.js macht daraus Reiter */
  seiteWissen = function(){
    const teile = {pause:T.pauseIkon?.(), segMarke:T.segMarke, weg:T.wissenWeg?.()};
    const bereiche = {wissen:kern.wissenFelder(teile), geschichte:T.geschichte?.() || "", tiere:T.tierAlbum?.() || ""};
    return kern.wissenKopf(teile) + (T.wissenReiter ? T.wissenReiter(bereiche) : bereiche.wissen + bereiche.geschichte + bereiche.tiere);
  };

  const gedrosselt = T.drossel(kern.fuellen, name => String(name));
  seiteFuellen = function(name){
    let out;
    // Ein laufender Spieltag darf das offene Zertifikat-Formular nicht ersetzen
    if (!T.formularOffen(name)) out = gedrosselt(name);
    T.kuerzen();
    T.spalten?.(name);
    return out;
  };

  window.__erzweltSeiten = {version:1};
})();
