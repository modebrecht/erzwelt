"use strict";
/* ============================================================
   SCHWIERIGKEIT

   Dialog «Wähle die Schwierigkeit» ohne Fachwörter, Einfach empfohlen,
   Schwer erst nach Mittel. Meldet sich als schwierigkeitWahl in
   module/einfuehrung.js an.
   (bis 3.12.2026 Teil von sek-b-klarheit.js)
   ============================================================ */
(function(){
  /* ---------- 1. Schwierigkeit ---------- */
  SCHWIERIGKEIT.einfach.effekt = textVon("sekbklarheit.verkauf-bringt-mehr");
  SCHWIERIGKEIT.mittel.effekt  = textVon("sekbklarheit.normale-verkaufspreise");
  SCHWIERIGKEIT.schwer.effekt  = textVon("sekbklarheit.verkauf-bringt-weniger");

  /* Schwierigkeitswahl: ersetzt die Fassung des Kerns (Reihenfolge: module/einfuehrung.js) */
  (window.__erzweltEinfuehrungTeile ||= {}).schwierigkeitWahl = function(){
    modalOffen = true; tempoSetzen(0);
    $("#d-art").textContent = textVon("sekbklarheit.neue-runde");
    $("#d-titel").textContent = textVon("sekbklarheit.waehle-die-schwierigkeit");
    $("#d-text").innerHTML = textVon("sekbklarheit.die-schwierigkeit-bestimmt-wie");
    const optionen = [
      ["einfach","🌱",textVon("sekbklarheit.einfach"),textVon("sekbklarheit.dorf-einfach"),false,textVon("sekbklarheit.empfohlen")],
      ["mittel","⚙️",textVon("sekbklarheit.mittel"),textVon("sekbklarheit.dorf-mittel"),false,""],
      ["schwer","🔥",textVon("sekbklarheit.schwer"),textVon("sekbklarheit.dorf-schwer"),!META.mittelGeschafft,textVon("sekbklarheit.erst-mittel-schaffen")]
    ];
    $("#d-wahlen").innerHTML = "";
    optionen.forEach(([id,icon,name,klein,gesperrt,status])=>{
      const b = document.createElement("button");
      b.className = "wahl schwierigkeit"; b.disabled = gesperrt;
      const badge = id === "einfach" ? ` <span class="empfohlen">${status}</span>` : "";
      const sperre = gesperrt ? `<br><span class="sperre">${status}</span>` : "";
      b.innerHTML = `<span class="schwierigkeitsicon">${icon}</span><span><b>${name}${badge}</b><small>${klein}${sperre}</small></span>`;
      if (!gesperrt) b.onclick = () => {
        S.schwierigkeit = id; S.etappe = 1; S.etappeStartEingenommen = S.eingenommen; S.etappeStartAusgegeben = S.ausgegeben; S.ende = null;
        modalOffen = false; $("#schleier").hidden = true; document.body.classList.remove("vor-start");
        notiz(textVon("sekbklarheit.schwierigkeit-gewaehlt", {p1:(icon), p2:(name), p3:(SCHWIERIGKEIT[id].effekt)}), "gut");
        speichern(); tempoSetzen(1); zeichnen();
      };
      $("#d-wahlen").appendChild(b);
      if (id === "einfach") setTimeout(()=>b.focus(), 60);
    });
    $("#schleier").hidden = false; zeichnen();
  };

  const stil = document.createElement("style");
  stil.id = "erzwelt-schwierigkeit-style";
  stil.textContent = `
    .wahl.schwierigkeit .empfohlen{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:99px;background:#e0f2e8;color:#1f6b4e;font-size:var(--f0);vertical-align:middle}
    .wahl.schwierigkeit .sperre{font-weight:800}
  `;
  document.head.appendChild(stil);

  /* Der Startdialog wurde schon vom Kern gezeigt: mit der neuen Fassung ersetzen. */
  if (!$("#schleier").hidden && $("#d-titel").textContent === textVon("sekbklarheit.waehle-die-schwierigkeit")) schwierigkeitZeigen();

})();
