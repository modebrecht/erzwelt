"use strict";
/* ============================================================
   ZIEL POSITIV

   Der Ziel-Reiter beginnt mit dem, was das Geschäft jeden Monat bringt,
   statt mit einem tiefroten Etappengewinn direkt nach den Investitionen:
   - Hauptzahl: laufendes Geschäft im letzten Monat (Einnahmen minus Löhne
     und Betrieb), mit Trend und kleinem Verlauf der letzten Monate.
   - Prognose: Reicht dieses Tempo bis zum Etappenziel? Sonst ein konkreter
     Hinweis, was hilft.
   - Investitionen werden als Aufbau erklärt, nicht als Verlust.
   Nur Anzeige; der Monatsverlauf wird im Spielstand mitgeschrieben
   (S.monatsVerlauf, letzte 6 Monate).
   ============================================================ */
(function(){
  const VERSION = 1;

  const plusMinus = v => (v >= 0 ? "+" : "−") + chf(Math.abs(Math.round(v))).replace(/^CHF\s*/, textVon("zielpositiv.chf"));

  function balken(v){
    if (!v || v.length < 2) return "";
    const max = Math.max(1, ...v.map(x => Math.abs(x.wert)));
    return `<div class="ziel-verlauf" aria-label="${textVon("zielpositiv.verlauf-aria")}">${v.map((x, i) => {
      const h = Math.max(6, Math.round(Math.abs(x.wert) / max * 100));
      return `<span class="${x.wert >= 0 ? "plus" : "minus"} ${i === v.length - 1 ? "jetzt" : ""}" style="--h:${h}%" title="${plusMinus(x.wert)}"></span>`;
    }).join("")}</div>`;
  }

  function prognose(laufend){
    const ziel = zielGewinn(), gewinn = zielWert();
    const fehlt = ziel - gewinn;
    const restMonate = Math.max(0, Math.floor((etappenEnde() - S.tag + 1) / 30));
    // Gerüst hier, Sätze in texte.de.js (zielpositiv.prognose.*)
    const P = (k, w, art = "") => `<div class="ziel-prognose${art ? " " + art : ""}">${textVon("zielpositiv.prognose." + k, w)}</div>`;
    if (fehlt <= 0) return P("erreicht", {ruf:ZIEL_RUF}, "gut");
    if (laufend === null) return P("erster-monat", {betrag:chf(fehlt)});
    if (laufend <= 0) return P("verlust", {betrag:chf(fehlt)}, "warn");
    const monate = Math.ceil(fehlt / laufend);
    // Weiterspielen bis zum Ziel (S.nachspiel): kein festes Ende mehr, nur noch «in etwa N Monaten»
    if (S.nachspiel) return P("nachspiel", {n:monate, einheit:monate === 1 ? textVon("monatsuebersicht.spMonat") : textVon("zielpositiv.monaten")}, "gut");
    if (monate <= restMonate) return P("reicht", {n:monate, einheit:monate === 1 ? textVon("monatsuebersicht.spMonat") : textVon("zielpositiv.monaten"), rest:restMonate}, "gut");
    const ende = Math.round(fehlt - laufend * restMonate);
    return P("reicht-nicht", {betrag:chf(ende)});
  }

  function heldKarte(){
    const mb = S.monatsBilanz;
    const laufend = mb && mb.letzt !== null && mb.letzt !== undefined ? Math.round(mb.letzt) : null;
    const v = S.monatsVerlauf || [];
    const vor = v.length >= 2 ? v[v.length - 2].wert : null;
    const trend = laufend === null || vor === null ? "" : laufend > vor ? "▲" : laufend < vor ? "▼" : "►";
    const imMonat = (S.tag - 1) % 30;                 // Abrechnung an Tag 31, 61, …
    const naechster = S.tag + (imMonat === 0 ? 30 : 30 - imMonat);
    const zahl = laufend === null
      ? `<b class="ziel-held-zahl leer">${textVon("zielpositiv.noch-offen")}</b><span>${textVon("zielpositiv.noch-offen-erste-monatsabrechnung", {p1:(naechster)})}</span>`
      : `<b class="ziel-held-zahl ${laufend >= 0 ? "plus" : "minus"}">${plusMinus(laufend)}${trend ? ` <i class="ziel-trend">${trend}</i>` : ""}</b><span>${textVon("zielpositiv.einnahmen-minus-loehne-und")}</span>`;
    return `<div class="karte ziel-held">
      <small>${textVon("zielpositiv.karte.titel")}</small>
      ${zahl}
      ${balken(v)}
      ${prognose(laufend)}
    </div>`;
  }

  /* Karte direkt unter Titel und Untertitel (module/seiten.js) */
  (window.__erzweltSeitenTeile ||= {}).zielHeld = heldKarte;

  const style = document.createElement("style");
  style.id = "erzwelt-ziel-positiv-style";
  style.textContent = `
    .ziel-held{background:linear-gradient(160deg,#fffdf6,#eef7f1);border:2px solid #cfe6d8}
    .ziel-held > small{display:block;font-size:var(--f0);font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--grau)}
    .ziel-held-zahl{display:block;font-family:"Baloo 2",sans-serif;font-size:clamp(30px,9vw,40px);line-height:1.1;margin:2px 0 0;font-variant-numeric:tabular-nums}
    .ziel-held-zahl.plus{color:#1f7a4f}
    .ziel-held-zahl.minus{color:var(--alarm)}
    .ziel-held-zahl.leer{color:var(--grau);font-size:var(--f4)}
    .ziel-held-zahl .ziel-trend{font-style:normal;font-size:.55em;vertical-align:middle}
    .ziel-held > span{display:block;color:var(--grau);font-size:var(--f0);font-weight:700}
    .ziel-verlauf{display:flex;align-items:flex-end;gap:5px;height:42px;margin:10px 0 2px}
    .ziel-verlauf span{flex:1;height:var(--h);border-radius:5px 5px 2px 2px;background:#9fd3b6}
    .ziel-verlauf span.minus{background:#f0a9a4}
    .ziel-verlauf span.jetzt.plus{background:#2fa36b}
    .ziel-verlauf span.jetzt.minus{background:var(--alarm)}
    .ziel-prognose{margin-top:10px;padding:8px 10px;border-radius:10px;background:#fff;color:var(--tinte,#2b2116);font-size:var(--f0);font-weight:600;line-height:1.35}
    .ziel-prognose.gut{background:#e3f4ea;color:#1d5d40}
    .ziel-prognose.warn{background:#fff1e0;color:#6b4206}
    .ziel-klein{color:var(--grau);font-weight:700;font-size:11px}
  `;
  document.head.appendChild(style);

  seitenStand = "";
  window.__erzweltZielPositiv = {version: VERSION};
})();
