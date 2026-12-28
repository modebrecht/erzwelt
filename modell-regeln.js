"use strict";
/* ============================================================
   WISSEN «DAS SPIELMODELL»

   Zusammenhänge in Worten statt Formeln: Regeln als Karten vor «Zum
   Merken». Meldet sich als modellRegeln in module/wissen.js an.
   (bis 3.12.2026 Teil von sek-b-klarheit.js)
   ============================================================ */
(function(){
  /* «Das Modell im Code» → «Das Spielmodell», Zusammenhänge in Worten statt Formeln. */
  const modellSeg = WISSEN.find(seg => seg.id === "modell");
  if (modellSeg){
    modellSeg.titel = textVon("sekbklarheit.das-spielmodell");
    modellSeg.formeln = null;
    modellSeg.fakten = [textVon("didacticcomple.ortsinfos-sind-fuer-den"), textVon("sekbklarheit.die-hintergrundinfos-wurden-geprueft")];
    const REGELN = [
      [textVon("sekbklarheit.foerderung"), textVon("sekbklarheit.mehr-personal-und-zufriedenere")],
      [textVon("tutorialenhanc.raffination"), textVon("sekbklarheit.aus-rohstoff-wird-material")],
      [textVon("sekbklarheit.fabrik"), textVon("sekbklarheit.das-knappste-material-bestimmt")],
      [textVon("didacticmodel.nachfrage"), textVon("sekbklarheit.saison-ereignisse-und-dein")],
      [textVon("sekbklarheit.preis"), textVon("sekbklarheit.ein-volles-lager-senkt")]
    ];
    /* Lupe «Modell»: Regeln als Karten (Reihenfolge: module/wissen.js) */
    (window.__erzweltWissenTeile ||= {}).modellRegeln = function(segId){
      if (segId === "modell"){
        const merken = document.querySelector("#lupeinhalt .karte.zum-merken > h3");
        const karte = document.createElement("div");
        karte.className = "karte modell-regeln";
        karte.innerHTML = `<h3>${textVon("sekbklarheit.so-haengt-es-zusammen")}</h3><div class="daten-liste">${REGELN.map(([a, t]) => `<article class="daten-karte"><b class="daten-kopf">${a}</b><div class="daten-text">${t}</div></article>`).join("")}</div>`;
        if (merken) merken.closest(".karte").before(karte);
        else document.getElementById("lupeinhalt")?.appendChild(karte);
      }
    };
  }

})();
