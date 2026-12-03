"use strict";
/* ============================================================
   STIL – ein Stil für das ganze Spiel

   Erzwelt behält seine Identität (Tiefsee-Karte, Papier-Blätter,
   Baloo 2 für Zahlen und Titel, Nunito für Text). Vereinheitlicht wird,
   was durch viele Patches auseinandergelaufen ist:

   Farbrollen
     Gold   #f5b73d  Tun: kaufen, bauen, einstellen, verkaufen, ausbauen.
                     Eine Hauptaktion pro Blatt.
     Grün   #2fbe7e  Wissen und Erfolg (Ansehen, Gewinn), nie für Käufe.
     Papier #ffffff + Linie #e3d7bf  Zweitaktionen: Ziel zeigen, Zum Team,
                     − / +, Neue Runde, Entlassen.
     Rot    #e0504a  Schliessen und Warnungen.
   Knöpfe
     Gross: Radius 18, 4 px Kante in dunklerem Ton. Klein: Radius 12, 3 px Kante.
   Beschriftungen
     Normale Gross-/Kleinschreibung, keine gesperrten Grossbuchstaben.
     Knopftexte als Verb: «22 Personen einstellen», «Selbst verkaufen».
   Symbole
     Nur gezeichnete Linien-Symbole im Stil der übrigen Ikonen; keine
     Emojis. Schwierigkeit als 1–3 Erzbrocken.
   Elementsymbole
     In Baloo 2 sehen I und l gleich aus: «Al» las sich wie «AI». Das kleine
     l in «Al» wird gezeichnet: senkrecht nach unten, unten ein runder Bogen
     nach rechts oben (wie in der Schulschrift).
     Das Symbol bleibt chemisch korrekt «Al».
   ============================================================ */
(function(){
  const VERSION = 1;
  const linie = inhalt => `<svg class="stil-ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inhalt}</svg>`;
  const IKON = {
    warnung: linie('<path d="M12 3.6 2.9 19.4h18.2z"/><path d="M12 9.6v4.4M12 16.9v.1"/>'),
    pause:   linie('<path d="M9 6.5v11M15 6.5v11" stroke-width="2.6"/>'),
    schloss: linie('<rect x="5" y="10.5" width="14" height="9.5" rx="2.2"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/>'),
    laster:  linie('<path d="M2.6 6.6h10.9v9H2.6z"/><path d="M13.5 9.4h4.1l3 3.3v2.9h-7.1"/><circle cx="6.8" cy="17.3" r="1.8"/><circle cx="17" cy="17.3" r="1.8"/>')
  };
  /* Schwierigkeit: 1–3 gefüllte Erzbrocken */
  // Unregelmässige Brocken mit einer Bruchkante, damit sie nach Erz aussehen und nicht nach Waben.
  const BROCKEN = [
    {d:"M2.8 18.2 4.9 14.3 8.6 13.4 11.6 15.1 11.9 18.6 9.4 20.9 5 20.6Z", kante:"M4.9 14.3 7.6 17.2 11.9 18.6M7.6 17.2 5 20.6"},
    {d:"M12.6 17.4 14.1 13.6 17.6 12.4 21 14.2 21.4 17.9 19 20.5 15.2 20.4Z", kante:"M17.6 12.4 17.9 16.6 21.4 17.9M17.9 16.6 15.2 20.4"},
    {d:"M7.2 9.4 8.9 5.6 12.8 4.3 16.3 6.1 16.9 9.6 14.6 12.4 10.3 12.5Z", kante:"M8.9 5.6 12.4 8.6 16.9 9.6M12.4 8.6 10.3 12.5"}
  ];
  const stufe = n => `<svg class="stil-stufe" viewBox="0 0 24 24" aria-hidden="true">${BROCKEN.map((b, i) => i < n
    ? `<path d="${b.d}" fill="#f5b73d" stroke="#9a680b" stroke-width="1.4" stroke-linejoin="round"/><path d="${b.kante}" fill="none" stroke="#c48d1c" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<path d="${b.d}" fill="none" stroke="#c9b994" stroke-width="1.4" stroke-linejoin="round" stroke-dasharray="2 1.6"/>`).join("")}</svg>`;
  const STUFE = {einfach: 1, mittel: 2, schwer: 3};
  for (const [id, n] of Object.entries(STUFE)) if (SCHWIERIGKEIT[id]) SCHWIERIGKEIT[id].icon = stufe(n);

  /* ---------- Emojis ersetzen ---------- */
  const EMOJI_STUFE = /^\s*(?:🌱|⚙️|⚙|🔥)\s*/;
  /* Meldungstext vor dem Anzeigen (Reihenfolge: module/meldungen.js) */
  (window.__erzweltMeldungenTeile ||= {}).ohneEmoji = text => typeof text === "string" ? text.replace(EMOJI_STUFE, "") : text;

  /* Stufen-Symbole in der Schwierigkeitswahl (Reihenfolge: module/einfuehrung.js) */
  (window.__erzweltEinfuehrungTeile ||= {}).stufenIkonen = function(){
    const ids = ["einfach", "mittel", "schwer"];
    document.querySelectorAll("#d-wahlen .wahl.schwierigkeit").forEach((b, i) => {
      const ic = b.querySelector(".schwierigkeitsicon");
      if (ic && ids[i]) ic.innerHTML = stufe(STUFE[ids[i]]);
      const sp = b.querySelector(".sperre");
      if (sp) sp.innerHTML = sp.innerHTML.replace("🔒", IKON.schloss);
    });
  };
  if (!$("#schleier").hidden && $("#d-titel").textContent === textVon("sekbklarheit.waehle-die-schwierigkeit")) schwierigkeitZeigen();

  /* Wissen-Reiter: Pause-Zeichen als Symbol (module/seiten.js) */
  (window.__erzweltSeitenTeile ||= {}).wissenPause = html => html.replace("⏸", IKON.pause);

  /* ---------- Knopftexte als Verb, normale Schreibweise ---------- */
  const knopfText = html => html
    .replace(/STELLE (\d+) PERSONEN EIN/g, textVon("stil.personen-einstellen"))
    .replace(/SELBST VERKAUFEN/g, textVon("stil.selbst-verkaufen"))
    .replace(/VERDOPPELN · /g, textVon("stil.verdoppeln"));
  /* Knopftexte im Team- und Markt-Reiter: module/seiten.js */
  (window.__erzweltSeitenTeile ||= {}).knopfText = knopfText;
  /* Knopftexte in Rohstoffquelle und Raffinerie: module/blatt.js */
  (window.__erzweltBlattTeile ||= {}).knopfText = knopfText;
  document.addEventListener("input", e => {
    if (!e.target.closest || !e.target.closest('[data-regler="anstell"]')) return;
    const k = document.querySelector('[data-tun="anstellen"]');
    if (k && /STELLE \d+ PERSONEN EIN/.test(k.innerHTML)) k.innerHTML = knopfText(k.innerHTML);
  });

  /* ---------- «Al» lesbar: kleines l mit Bogen ---------- */
  const AL = /\bAl\b/;
  // Das l als gezeichnetes Zeichen: steht auf der Grundlinie, unabhängig von der Schrift.
  const AL_HTML = 'A<span class="al-l"><span class="al-sr">l</span><svg viewBox="0 0 34 72" aria-hidden="true"><path d="M8 6V55Q8 66 18 65Q25 64 28.5 57" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  function alMarkieren(wurzel){
    if (!wurzel) return;
    const pruefen = t => {
      const el = t.parentElement;
      return el && !el.closest("svg,script,style,textarea,input,.al-text") && AL.test(t.nodeValue);
    };
    const knoten = [];
    if (wurzel.nodeType === 3){ if (pruefen(wurzel)) knoten.push(wurzel); }
    else if (wurzel.nodeType === 1){
      const w = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT);
      for (let t = w.nextNode(); t; t = w.nextNode()) if (pruefen(t)) knoten.push(t);
    }
    for (const t of knoten){
      // Ganzer Text in EIN Element, damit «Al 1» in Chips (flex) nicht zerfällt.
      const huelle = document.createElement("span");
      huelle.className = "al-text";
      t.nodeValue.split(/\bAl\b/).forEach((teil, i) => {
        if (i) huelle.insertAdjacentHTML("beforeend", AL_HTML);
        if (teil) huelle.append(teil);
      });
      t.replaceWith(huelle);
    }
  }
  if (typeof MutationObserver === "function"){
    new MutationObserver(liste => {
      for (const m of liste){
        if (m.type === "characterData") alMarkieren(m.target);
        else m.addedNodes.forEach(alMarkieren);
      }
    }).observe(document.body, {childList:true, subtree:true, characterData:true});
  }
  alMarkieren(document.body);

  /* ---------- Stil ---------- */
  const style = document.createElement("style");
  style.id = "erzwelt-stil-style";
  style.textContent = `
    .fab-ausbau{margin-top:10px;padding-top:8px;border-top:1px solid #0000000f}
    .fab-ausbau .cta{margin-top:8px}
    details.neue-linie{margin:18px 0 0}
    details.neue-linie > summary{cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px;
      padding:6px 12px;border-radius:14px;background:#fff;box-shadow:0 1px 3px #0001}
    details.neue-linie > summary::-webkit-details-marker{display:none}
    details.neue-linie > summary h3{margin:0}
    details.neue-linie[open] > summary{margin-bottom:8px}
    details.neue-linie .klapp-hinweis{flex:none;padding:6px 12px;border-radius:99px;background:#f1e6cc;font-weight:800;font-size:var(--f0);color:#5b4520}
    .weitere-produkte{margin:8px 0 2px}
    .weitere-produkte > summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:6px;font-weight:800;color:var(--tinte,#2b2116);list-style:none}
    .weitere-produkte > summary::-webkit-details-marker{display:none}
    .weitere-produkte > summary::before{content:"›";display:inline-block;font-size:1.3em;transition:transform .15s}
    .weitere-produkte[open] > summary::before{transform:rotate(90deg)}
    td.leer-zeile{color:var(--grau);font-weight:600;white-space:normal}
    /* Tabellen in Fenstern: bei grosser Schrift seitlich wischen statt abschneiden */
    .ueberlage .karte:has(> table),#seite .karte:has(> table){overflow-x:auto}
    :root{--kante-gold:#c48d1c;--kante-papier:#ddd0b4}
    /* Fremde Regeln wie «.stueck span» dürfen die Hülle nicht als Chip gestalten */
    span.al-text.al-text,span.al-l.al-l,span.al-sr.al-sr{all:unset}
    span.al-text.al-text{white-space:pre-wrap}
    span.al-l.al-l{display:inline-block;position:relative}
    span.al-l.al-l svg{display:inline-block;width:.34em;height:.72em;vertical-align:baseline;margin:0 .01em}
    span.al-sr.al-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
    /* Der Kern setzt svg auf display:block – Symbole im Text bleiben in der Zeile */
    svg.stil-ikon{display:inline-block;width:1.1em;height:1.1em;vertical-align:-.18em;flex:none}
    svg.stil-stufe{display:inline-block;width:28px;height:28px;flex:none}
    #quest .engpass-kasten b svg.stil-ikon{margin-right:3px}
    .zeile b svg.stil-stufe{width:24px;height:24px;vertical-align:-6px;margin-right:4px}
    .wahl.schwierigkeit .schwierigkeitsicon svg.stil-stufe{width:38px;height:38px}
    #lieferweg-knopf .lw-ikon{display:grid;place-items:center;font-size:20px}

    /* Grosse Knöpfe: Gold = tun, Papier = zweitrangig */
    .cta{border-radius:18px}
    .cta.gruen:not(:disabled){background:var(--gold);color:#4a3000;box-shadow:0 4px 0 var(--kante-gold)}
    .cta.gruen:not(:disabled):active{box-shadow:0 1px 0 var(--kante-gold)}
    .cta.still:not(:disabled),.cta[data-tun="zumteam"]{background:#fff;color:var(--tinte);
      box-shadow:inset 0 0 0 2px var(--linie),0 4px 0 var(--kante-papier)}
    .cta.still:not(:disabled):active,.cta[data-tun="zumteam"]:active{box-shadow:inset 0 0 0 2px var(--linie),0 1px 0 var(--kante-papier)}
    .cta[data-tun="reset"]{color:var(--alarm)}
    .cta:disabled{box-shadow:0 4px 0 #d6c9b0}
    .cta.riesig{border-radius:18px;padding:17px;box-shadow:0 4px 0 var(--kante-gold)}
    .cta.riesig:disabled{box-shadow:0 4px 0 #d6c9b0}

    /* Kleine Knöpfe: gleiche Form, Papier für Zweitaktionen */
    #quest .objective-guide-action,#blattinhalt .einfuehrung-hin,.besetzung-schritt{
      background:#fff;color:var(--tinte);border:0;border-radius:12px;
      box-shadow:inset 0 0 0 2px var(--linie),0 3px 0 var(--kante-papier)}
    #quest .objective-guide-action:active,#blattinhalt .einfuehrung-hin:active,.besetzung-schritt:active{
      box-shadow:inset 0 0 0 2px var(--linie),0 1px 0 var(--kante-papier)}
    .besetzung-schritt{border-radius:14px}
    #quest .wissen-quest-action{border-radius:12px}
    .xzu,.seitenknopf{border-width:2px}

    /* Beschriftungen: normale Schreibweise statt gesperrter Grossbuchstaben */
    .wert small,th,#quest .kopf,.besetzung-kosten .kachel small,.ziel-held > small,
    #ebenen .filter-titel,.dialog .art,.perkkarte .marke,.wert small.einheit{
      text-transform:none!important;letter-spacing:normal!important}
    .wert small,th,.besetzung-kosten .kachel small,.ziel-held > small{font-weight:700}
    .besetzung-kosten .kachel small,.ziel-held > small{font-size:var(--f0)}
    #quest .kopf{font-weight:800}
  `;
  document.head.appendChild(style);

  window.__erzweltStil = {version: VERSION, ikon: IKON, stufe};
  blattStand = ""; seitenStand = "";
  if (typeof zeichnen === "function") zeichnen();
})();
