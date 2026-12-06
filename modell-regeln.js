"use strict";
/* ============================================================
   WISSEN «DAS SPIELMODELL»

   Zusammenhänge in Worten statt Formeln: Regeln als Tabelle vor «Zum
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
    /* Lupe «Modell»: Regeln als Tabelle (Reihenfolge: module/wissen.js) */
    (window.__erzweltWissenTeile ||= {}).modellRegeln = function(segId){
      if (segId === "modell"){
        const merken = document.querySelector("#lupeinhalt .karte.zum-merken > h3");
        const karte = document.createElement("div");
        karte.className = "karte modell-regeln";
        karte.innerHTML = `<h3>${textVon("sekbklarheit.so-haengt-es-zusammen")}</h3><table>${REGELN.map(([a, t]) => `<tr><td><b>${a}</b></td><td>${t}</td></tr>`).join("")}</table>`;
        if (merken) merken.closest(".karte").before(karte);
        else document.getElementById("lupeinhalt")?.appendChild(karte);
      }
    };
  }

  const stil = document.createElement("style");
  stil.id = "erzwelt-modell-regeln-style";
  stil.textContent = `
    .modell-regeln td{vertical-align:top;padding:6px 6px 6px 0}
    .modell-regeln td:first-child{white-space:nowrap}
  `;
  document.head.appendChild(stil);
})();
