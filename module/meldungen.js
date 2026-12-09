"use strict";
/* ============================================================
   MELDUNGEN, DIALOGE, TEMPO UND TÖNE

   Einziger Ort, an dem notiz, toastsErneuern, dialogZeigen, tempoSetzen
   und einstFuellen festgelegt werden. Früher lagen je drei bis vier
   Fassungen übereinander; hier stehen ihre Schritte in derselben Reihenfolge
   hintereinander. Die Teile bleiben in ihrer Datei und melden sich in
   window.__erzweltMeldungenTeile an:

     ohneEmoji             stil.js
     monatsBilanz          premium-spielgefuehl.js  Monatsabschluss als kleine Bilanz
     monatsLeise           premium-spielgefuehl.js  Monat ohne Neuigkeit: nur Verlauf («leise»)
     tutorialText          tutorial-enhance.js
     verlaufBereit, verlaufNeu, verlaufZu   notification-history.js
     dialogZertifikat      abschluss-zertifikat.js
     feier                 premium-animation.js     Konfetti um die Medaille, wenn das Etappenziel erreicht ist
     dialogSpielstand, einstSpielstand   spielstaende.js
     tempoVor              blatt-kauf.js            Kaufpause endet
     tempoGrenze           einfuehrung.js           4× erst nach dem ersten Produkt
     audio                 audio.js                 Bereich «Audio»: Musik, Soundeffekte, Vibration
     landschaft            karten-landschaft.js     Regler «Landschaft», «Meereswellen»
     fenster               siedlung.js              Regler «Fensteranordnung (Dorf)»: Normal / Kompakt
   Meldungen selbst reagieren nicht auf Tippen; dafür gibt es den Verlauf.
   Dazu das Ort-Ziel der Aufgabenkarte (__erzweltQuestTeile.ortZiel) und der
   Lieferfluss der Karte (__erzweltKarteTeile.lieferfluss).
   ============================================================ */
(function(){
  const T = window.__erzweltMeldungenTeile;
  const Q = window.__erzweltQuestTeile;
  const K = window.__erzweltKarteTeile;
  const kern = {notiz, toasts:toastsErneuern, dialog:dialogZeigen, tempo:tempoSetzen, einst:einstFuellen};

  /* ---------- Meldungen ---------- */
  notiz = function(text, art){
    text = T.ohneEmoji(text);
    text = T.monatsBilanz(text);
    // «leise»: nur in den Verlauf, kein Toast (Hinweis-Kanal: Menge der Meldungen begrenzen)
    if (T.monatsLeise?.()) art = art ? art + " leise" : "leise";
    text = T.tutorialText(text);
    if (text == null) return;   // steht schon in der Aufgabenkarte
    return kern.notiz.call(this, text, art);
  };
  toastsErneuern = function(){
    T.verlaufBereit();
    kern.toasts();
    T.verlaufNeu();
    Q.ortZiel();
  };

  /* ---------- Dialoge ---------- */
  dialogZeigen = function(e){
    const spielstand = S;
    T.verlaufZu();   // Pflicht-Ereignisse nie hinter dem Meldungsverlauf
    kern.dialog(e);
    T.dialogZertifikat();
    T.feier?.();
    T.dialogSpielstand(e, spielstand);
  };

  /* ---------- Tempo ---------- */
  tempoSetzen = function(v){
    // Grenze (4× erst nach dem ersten Produkt): Läuft das Spiel schon im erlaubten Tempo, nichts tun – sonst
    // startet jeder Tipp auf 4× die Uhr des Spieltags neu, und der Tag kommt nie
    if (T.tempoGrenze){ const g = T.tempoGrenze(v); if (g !== v && g === tempo) return; v = g; }
    T.tempoVor();
    const out = kern.tempo(v);
    K.lieferfluss();
    return out;
  };

  /* ---------- Einstellungen: Audio, Spielstand ---------- */
  einstFuellen = function(){
    kern.einst.apply(this, arguments);
    T.audio();
    T.landschaft?.();
    T.fenster?.();
    T.einstSpielstand();
  };

  window.__erzweltMeldungen = {version:1};
})();
