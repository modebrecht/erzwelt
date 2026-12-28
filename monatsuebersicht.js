"use strict";
/* ============================================================
   MONATSÜBERSICHT

   Tippen auf «Tag» (oder «Kasse») oben öffnet Karten mit Einnahmen und
   Ausgaben pro Monat:
     Einnahmen · Löhne und Betrieb · Investiert · Ergebnis
   Oben steht der laufende Monat (bisher), darunter die abgeschlossenen Monate,
   der neueste zuerst. Ergebnis = Einnahmen − Löhne und Betrieb − Investiert.

   Daten: Beim Monatsabschluss schreibt premium-spielgefuehl.js eine Zeile in
   S.monatsBuch (wird mit dem Spielstand gespeichert). Ältere Spielstände haben
   erst ab dem nächsten Monatsabschluss Zeilen; das steht dann als Hinweis da.
   Nur Anzeige: ändert nichts am Spiel. Fenster: #lupe (wie die Wissensfelder).
   ============================================================ */
(function(){
  const VERSION = 2;
  const t = (k, w) => textVon("monatsuebersicht." + k, w);
  const lupe = document.getElementById("lupe");
  const inhalt = document.getElementById("lupeinhalt");
  const tafel = lupe?.querySelector(".tafel");
  if (!lupe || !inhalt || !tafel) return;
  const wissenLabel = tafel.getAttribute("aria-label");
  let offen = false;

  const monatVon = tag => Math.max(1, Math.round((tag - 1) / 30));
  const quelle = (k, v, farbe="") => `<div class="mu-quelle"><span>${t(k)}</span><b class="${farbe}">${v === null ? t("nochOffen") : chf(v)}</b></div>`;
  const farbe = v => v < 0 ? "mu-minus" : v > 0 ? "mu-plus" : "";
  // Laufender Monat: seit dem letzten Monatsabschluss (wie premium-spielgefuehl.js)
  function laufend(){
    const mb = S.monatsBilanz || {ein:S.etappeStartEingenommen || 0, aus:S.etappeStartAusgegeben || 0};
    let ein0 = mb.ein, aus0 = mb.aus;
    if (S.eingenommen < ein0 || S.ausgegeben < aus0){ ein0 = 0; aus0 = 0; }
    return {ein:S.eingenommen - ein0, aus:S.ausgegeben - aus0};
  }

  function monatskarte(n, ein, betrieb, investiert, laufend = false){
    const ergebnis = ein - (betrieb ?? 0) - investiert;
    const titel = t("monatTitel",{monat:n});
    return `<article class="karte mu-gesamt mu-quellen mu-monat${laufend ? " mu-jetzt" : ""}" aria-label="${titel}">
      <div class="mu-monat-kopf"><b>${titel}</b>${laufend ? `<small class="mu-monat-status">${t("bisher")}</small>` : ""}</div>
      ${quelle("spEin",ein)}
      ${quelle("spBetrieb",betrieb === null ? null : -betrieb,farbe(-(betrieb ?? 0)))}
      ${quelle("spInvest",-investiert,farbe(-investiert))}
      <div class="mu-bilanz mu-ergebnis">${quelle("spErgebnis",ergebnis,farbe(ergebnis))}</div>
    </article>`;
  }

  function fuellen(){
    const buch = Array.isArray(S.monatsBuch) ? S.monatsBuch : [];
    const imMonat = (S.tag - 1) % 30 + 1;
    const jetzt = laufend();
    // Im laufenden Monat sind Löhne und Betrieb noch nicht bezahlt (Monatsabschluss)
    const karten = [monatskarte(monat(), jetzt.ein, null, jetzt.aus, true)];
    for (const z of [...buch].reverse()){
      karten.push(monatskarte(monatVon(z.tag), z.ein, z.betrieb, Math.max(0, z.aus - z.betrieb)));
    }
    const erster = buch.length ? monatVon(buch[0].tag) : monat();
    const hinweis = erster > 1 ? `<p class="mu-hinweis">${t("hinweisAb", {monat:erster})}</p>` : "";
    const gewinn = S.eingenommen - S.ausgegeben;
    const quellen = einnahmenAufteilung();
    const kassenDiff = S.kasse - ((S.startkapital ?? STARTKAPITAL) + gewinn);
    const aufteilung = `<div class="karte mu-gesamt mu-quellen">
      <b>${t("einnahmenTitel")}</b>
      ${quelle("verkauf",quellen.produkte)}
      ${quelle("verbesserungen",quellen.verbesserungen)}
      ${quelle("tiere",quellen.tiere)}
      ${Math.abs(quellen.frueher)>.005 ? quelle("frueher",quellen.frueher)+`<small>${t("frueherHinweis",{tag:quellen.abTag})}</small>` : ""}
      <div class="mu-quelle mu-summe"><span>${t("einGesamt")}</span><b>${chf(S.eingenommen)}</b></div>
      <small>${t("verbesserungenRate",{betrag:chf(perkSicherSumme())})}</small>
      <div class="mu-bilanz">${quelle("ausGesamt",-S.ausgegeben,farbe(-S.ausgegeben))}${quelle("gewinnGesamt",gewinn,farbe(gewinn))}</div>
      ${Math.abs(kassenDiff)>.005 ? `<div class="mu-kasse-extra">${quelle("kassenBonus",kassenDiff)}<small>${t("kassenBonusHinweis")}</small></div>` : ""}
      </div>`;
    inhalt.innerHTML = `<h2>${t("titel")}</h2>
      <div class="unter">${t("stand", {tag:S.tag, monat:monat(), imMonat})}</div>
      ${aufteilung}
      <div class="mu-monate">${karten.join("")}</div>
      ${hinweis}
      <p class="mu-erklaerung">${t("erklaerung")}</p>`;
    tafelKopfSetzen("lupe");
  }

  function oeffnen(){
    if (typeof spielAktiv !== "undefined" && !spielAktiv) return;
    fuellen();
    offen = true;
    tafel.setAttribute("aria-label", t("titel"));
    lupe.hidden = false;
    fensterKlasse();
    inhalt.scrollTop = 0;
    lupe.querySelector(".xzu")?.focus({preventScroll:true});
  }

  // Wissensfelder nutzen dasselbe Fenster: Beschriftung zurücksetzen
  (window.__erzweltWissenTeile ||= {}).lupeUebersichtZu = function(){
    offen = false;
    tafel.setAttribute("aria-label", wissenLabel);
  };
  // Läuft das Spiel bei offener Übersicht weiter, zählen die Zahlen mit
  (window.__erzweltTagTeile ||= {}).monatsuebersicht = () => {
    if (offen && !lupe.hidden){ fuellen(); }
    else offen = false;
  };

  /* ---------- Kasse und Tag oben antippbar ---------- */
  for (const pille of document.querySelectorAll("#hud .pille.tag, #hud .pille.kasse")){
    pille.setAttribute("role", "button");
    pille.tabIndex = 0;
    pille.setAttribute("aria-haspopup", "dialog");
    pille.title = t("oeffnen");
    pille.addEventListener("click", oeffnen);
    pille.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " "){ e.preventDefault(); oeffnen(); }
    });
  }

  const stil = document.createElement("style");
  stil.id = "erzwelt-monatsuebersicht-style";
  stil.textContent = `
    #hud .pille.tag,#hud .pille.kasse{cursor:pointer}
    #hud .pille.tag:focus-visible,#hud .pille.kasse:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
    @media (hover:hover){#hud .pille.tag:hover,#hud .pille.kasse:hover{border-color:#ffffff66}}
    #hud .pille.tag:active,#hud .pille.kasse:active{transform:translateY(1px)}
    .mu-plus{color:#1f7a4a}
    .mu-minus{color:#b23a2f}
    .ueberlage p.mu-hinweis,.ueberlage p.mu-erklaerung{font-size:var(--f0);color:var(--grau);margin-bottom:8px}
    .mu-gesamt{display:flex;flex-direction:column;gap:3px;font-size:var(--f1)}
    .mu-quellen{margin:4px 0 10px;padding:9px 10px;gap:4px}
    .mu-quelle{display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap;font-size:var(--f0)}
    .mu-quelle b{white-space:normal;overflow-wrap:anywhere;max-width:100%;font-variant-numeric:tabular-nums;margin-left:auto;text-align:right}
    .mu-monat-kopf{display:flex;align-items:baseline;justify-content:space-between;gap:6px}
    .mu-monat-kopf small.mu-monat-status{font-weight:800;color:#815317;background:#f5b73d26;padding:2px 7px;border-radius:999px;white-space:nowrap}
    .mu-monat{margin:0 0 8px}
    .mu-ergebnis{font-weight:800}
    .mu-summe,.mu-kasse-extra,.mu-bilanz{border-top:1px solid #00000018;padding-top:4px}
    .mu-summe{font-weight:800}
    .mu-quellen small{font-size:var(--f0);color:var(--grau);line-height:1.2}
  `;
  document.head.append(stil);

  window.__erzweltMonatsuebersicht = {version:VERSION, oeffnen};
})();
