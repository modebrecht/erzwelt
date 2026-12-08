"use strict";
/* ============================================================
   TEAM ALS STELLENBRETT (8.12.2026)

   «Wer arbeitet wo» war eine Tabelle. Jetzt ist es ein Brett wie in der Firma:
   jede Station eine Zeile mit ihren Plätzen. Besetzte Plätze zeigen eine Figur,
   freie sind leer – «10 von 50» sieht man, statt es zu lesen.
   - Reihenfolge: Rohstoffquellen, Raffinerien, Fabriken, Verkauf; alle eigenen
     Stationen, auch leere. Zuletzt die Leute ohne Aufgabe (orange, ohne Platz).
   - − / + versetzen eine Person (gleiche Spiellogik wie im Blatt der Station:
     data-tun crew/rcrew/fcrew/vcrew, + nur aus dem freien Team). In der
     Einführung nur ansehen (die Einführung führt zur Station).
   - Lohn pro Monat steht klein unter dem Ort; die Summen bleiben darunter.
   Aufruf: module/seiten.js (teile.einsaetze in seiteTeam).
   ============================================================ */
(function(){
  const VERSION = 1;
  const T = (k, w) => textVon("teambrett." + k, w);
  const FARBE = {crew:"#3f86b4", rcrew:"#4f8a72", fcrew:"#b5703c", vcrew:"#d9962a"};
  const MAX_FIGUREN_FREI = 30;

  const plaetze = (n, voll) => `<span class="brett-plaetze" aria-hidden="true">${"<i class=\"voll\"></i>".repeat(Math.min(voll, n))}${"<i></i>".repeat(Math.max(0, n - voll))}</span>`;

  function zeile({tun, ref, flaggeHtml, ort, art, leute, max, lohn, bauen}){
    const frei = Math.max(0, freieArbeiter());
    const knoepfe = tutorialLaeuft() || bauen ? "" : `<span class="brett-knoepfe">
        <button class="brett-schritt" data-tun="${tun}" ${ref} data-n="-1" ${leute <= 0 ? "disabled" : ""} aria-label="${T("weniger", {ort})}">−</button>
        <button class="brett-schritt" data-tun="${tun}" ${ref} data-n="1" ${leute >= max || frei <= 0 ? "disabled" : ""} aria-label="${T("mehr", {ort})}">+</button></span>`;
    return `<div class="brett-zeile" style="--c:${FARBE[tun]}">
      <span class="brett-ort">${flaggeHtml}<span><b>${ort}</b><small>${art} · ${bauen ? T("im-bau") : T("lohn", {betrag:chf(leute * lohn)})}</small></span></span>
      <span class="brett-zahl"><b>${leute}</b>/${max}</span>${knoepfe}
      ${plaetze(max, leute)}
    </div>`;
  }

  function brett(){
    const lf = perkMult("lohn"), zeilen = [];
    for (const id in S.minen){ const d = MINEN.find(x => x.id === id), m = S.minen[id]; if (!d) continue;
      zeilen.push(zeile({tun:"crew", ref:`data-id="${id}"`, flaggeHtml:flagge(d.land), ort:d.ort, art:T("quelle"), leute:m.arbeiter, max:d.plaetze, lohn:LAND[d.land].lohn * LOHNSTUFE[m.stufe].faktor * lf})); }
    for (const id in S.raff){ const d = RAFF_ORTE.find(x => x.id === id), r = S.raff[id]; if (!d) continue;
      zeilen.push(zeile({tun:"rcrew", ref:`data-id="${id}"`, flaggeHtml:flagge(d.land), ort:d.ort, art:T("raffinerie"), leute:r.arbeiter, max:d.plaetze, lohn:LAND[d.land].lohn * lf})); }
    S.fabriken.forEach((f, i) => zeilen.push(zeile({tun:"fcrew", ref:`data-i="${i}"`, flaggeHtml:flagge(f.land), ort:PRODUKT[f.produkt].name, art:T("fabrik"),
      leute:f.arbeiter, max:fabPlaetze(f), lohn:LAND[f.land].lohn * lf, bauen:f.restbau > 0})));
    zeilen.push(zeile({tun:"vcrew", ref:"", flaggeHtml:`<span class="brett-ikon">${IK.muenze}</span>`, ort:T("verkauf"), art:T("markt"), leute:S.verkaeufer || 0, max:VERKAUF_PLAETZE, lohn:VERKAUF_LOHN * lf}));
    const frei = Math.max(0, freieArbeiter());
    const ohne = frei > 0 ? `<div class="brett-zeile ohne">
      <span class="brett-ort"><span class="brett-ikon">${IK.person}</span><span><b>${T("ohne-aufgabe")}</b><small>${T("ohne-lohn", {betrag:chf(frei * LOHN_OHNE_EINSATZ * lf)})}</small></span></span>
      <span class="brett-zahl"><b>${frei}</b></span>
      <span class="brett-plaetze wartend" aria-hidden="true">${"<i class=\"voll\"></i>".repeat(Math.min(frei, MAX_FIGUREN_FREI))}${frei > MAX_FIGUREN_FREI ? `<em>+${frei - MAX_FIGUREN_FREI}</em>` : ""}</span>
    </div>` : "";
    return `<div class="brett">${zeilen.join("")}${ohne}</div><div class="brett-legende"><i class="voll"></i>${T("legende-besetzt")} <i></i>${T("legende-frei")}</div>`;
  }

  (window.__erzweltSeitenTeile ||= {}).teamBrett = brett;
  window.__erzweltTeamBrett = {version:VERSION};

  const stil = document.createElement("style");
  stil.textContent = `
    .brett{display:grid;gap:8px;margin:8px 0 10px}
    .brett-zeile{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:4px 10px;padding:9px 10px 10px;
      border-radius:12px;background:#fffdf6;box-shadow:inset 0 0 0 1.5px #ece0c4,inset 4px 0 0 var(--c)}
    .brett-ort{display:flex;align-items:center;gap:8px;min-width:0}
    .brett-ort .flagge,.brett-ort svg.flagge,.brett-ort img{flex:none}
    .brett-ort > span:last-child{display:flex;flex-direction:column;min-width:0}
    .brett-ort b{font-size:var(--f1);line-height:1.15;overflow-wrap:anywhere}
    .brett-ort small{font-size:12px;color:var(--grau);font-weight:700;line-height:1.2}
    .brett-ikon{display:inline-grid;place-items:center;width:1.7em;flex:none;color:var(--c)}
    .brett-ikon svg{width:20px;height:20px}
    .brett-zahl{font-size:var(--f0);color:var(--grau);font-weight:800;white-space:nowrap}
    .brett-zahl b{font:900 var(--f3)/1 "Baloo 2",sans-serif;color:var(--tinte)}
    .brett-knoepfe{display:flex;gap:4px}
    .brett-schritt{width:34px;height:34px;border-radius:10px;border:0;background:#f0e6cf;color:var(--tinte);font:900 20px/1 "Baloo 2",sans-serif;
      box-shadow:0 2px 0 #d6c59c;cursor:pointer}
    .brett-schritt:disabled{opacity:.35;cursor:default}
    .brett-plaetze{grid-column:1 / -1;display:flex;flex-wrap:wrap;gap:3px}
    .brett-plaetze i,.brett-legende i{width:9px;height:13px;border-radius:3px 3px 2px 2px;background:#00000012;box-shadow:inset 0 -2px 0 #0000000d}
    .brett-plaetze i.voll,.brett-legende i.voll{background:radial-gradient(circle at 50% 3.2px,var(--c,#3f86b4) 2.7px,transparent 3.1px),
      linear-gradient(to bottom,transparent 6.5px,var(--c,#3f86b4) 6.5px);box-shadow:none;border-radius:3px 3px 2px 2px}
    .brett-zeile.ohne{--c:#e07a2e;background:#fff6ea;box-shadow:inset 0 0 0 1.5px #f3d3ae,inset 4px 0 0 var(--c)}
    .brett-plaetze.wartend em{font:900 12px/13px "Baloo 2",sans-serif;color:#e07a2e;font-style:normal;margin-left:2px}
    .brett-legende{display:flex;align-items:center;gap:5px;font-size:12px;color:var(--grau);font-weight:700;margin:-2px 0 8px}
    .brett-legende i{display:inline-block}
    .brett-legende i:nth-of-type(2){margin-left:8px}
  `;
  document.head.append(stil);
})();
