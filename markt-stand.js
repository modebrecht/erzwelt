"use strict";
/* ============================================================
   MARKT ALS STAND (8.12.2026)

   Oben in der Karte «Verkauf» steht ein kleiner Marktstand: links das Lager als
   Kistenstapel, in der Mitte der Stand mit dem Verkaufsteam als Figuren, rechts
   die Kasse. Wird verkauft, während der Markt offen ist, fliegen Münzen vom
   Stand zur Kasse oben (geld-sichtbar.js ruft muenzen() auf).
   - 1 Kiste = 10 Stück, höchstens 12 Kisten; liegt mehr als drei Tage Verkauf
     im Lager, wird die Zahl rot (das Lager füllt sich).
   - höchstens 6 Figuren (Handy 4), dann «+n».
   Reine Anzeige: Zahlen stehen auch als Text in der Karte darunter.
   Aufruf: didactic-ui.js (Markt-Reiter).
   ============================================================ */
(function(){
  const VERSION = 1;
  const T = (k, w) => textVon("marktstand." + k, w);

  function figur(i){
    const farbe = ["#2f8a5f", "#3aa56f"][i % 2];
    return `<svg viewBox="-10 -27 20 30"><g>
      <ellipse cy="1" rx="8" ry="2" fill="#0002"/>
      <path d="M-7 0v-13a7 7 0 0 1 14 0V0z" fill="${farbe}"/>
      <path d="M-4.5 0v-11h9V0z" fill="#fffaf0"/>
      <circle cy="-20" r="5.4" fill="#eab88b"/>
      <path d="M-5.8-21.5a5.8 5.8 0 0 1 11.6 0z" fill="${farbe}"/>
      <rect x="-7.5" y="-22" width="15" height="2.2" rx="1.1" fill="${farbe}"/>
      <circle cx="-2" cy="-19" r=".8" fill="#5a3c22"/><circle cx="2" cy="-19" r=".8" fill="#5a3c22"/>
    </g></svg>`;
  }

  function szene(){
    const lager = warenLager(), kraft = verkaufsKraft(), v = S.verkaeufer || 0;
    const kisten = Math.min(12, Math.ceil(lager / 10));
    const voll = lager > 3 * Math.max(kraft, 1);
    // Am PC 6 Figuren, auf dem Handy 4 (sonst werden sie winzig); «+n» passend zur Breite
    const zeigen = Math.min(6, v), mehr = n => v > n ? `+${v - n}` : "";
    const leute = zeigen
      ? [...Array(zeigen)].map((_, i) => figur(i)).join("") + (mehr(6) ? `<em class="ms-mehr-breit">${mehr(6)}</em>` : "") + (mehr(4) ? `<em class="ms-mehr-schmal">${mehr(4)}</em>` : "")
      : `<span class="ms-zu">${T("geschlossen")}</span>`;
    return `<div class="markt-stand">
      <div class="ms-teil ms-lager"><div class="ms-kisten" aria-hidden="true">${"<i></i>".repeat(kisten)}</div>
        <b class="${voll ? "voll" : ""}">${T("stueck", {n:lager})}</b><small>${T("lager")}</small></div>
      <div class="ms-teil ms-mitte"><div class="ms-stand" aria-hidden="true"><div class="ms-dach"></div><div class="ms-leute">${leute}</div><div class="ms-theke"></div></div>
        <b>${T("personen", {n:v})}</b><small>${T("team")}</small></div>
      <div class="ms-teil ms-kasse"><div class="ms-muenzen" aria-hidden="true">${FRANKEN_IKON}${FRANKEN_IKON}${FRANKEN_IKON}</div>
        <b>${T("pro-tag", {n:kraft})}</b><small>${T("kasse")}</small></div>
    </div>`;
  }

  const bewegt = () => typeof OPT === "undefined" || OPT.anim !== 0;
  /* Münzen vom Stand zur Kasse oben (höchstens 3, nacheinander) */
  function muenzen(betrag){
    if (!bewegt() || !(betrag > 0)) return;
    const von = document.querySelector("#seite:not([hidden]) .ms-muenzen"), nach = document.querySelector("#hud .pille.kasse i");
    if (!von || !nach) return;
    const a = von.getBoundingClientRect(), b = nach.getBoundingClientRect();
    if (!a.width || a.bottom < 0 || a.top > innerHeight) return;
    const anzahl = Math.min(3, 1 + Math.floor(Math.log10(Math.max(1, betrag)) / 2));
    for (let i = 0; i < anzahl; i++){
      const m = document.createElement("div");
      m.className = "ms-flug";
      m.innerHTML = FRANKEN_IKON;
      m.style.left = (a.left + a.width / 2 - 12) + "px";
      m.style.top = (a.top + a.height / 2 - 12) + "px";
      document.body.append(m);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      const flug = m.animate([
        {transform:"translate(0,0) scale(1)", opacity:0},
        {transform:`translate(${dx * .35}px,${dy * .35 - 60}px) scale(1.15)`, opacity:1, offset:.35},
        {transform:`translate(${dx}px,${dy}px) scale(.7)`, opacity:.9}
      ], {duration:850, delay:i * 140, easing:"cubic-bezier(.45,0,.55,1)", fill:"backwards"});
      flug.onfinish = () => m.remove();
    }
  }

  (window.__erzweltSeitenTeile ||= {}).marktStand = szene;
  window.__erzweltMarktStand = {version:VERSION, muenzen};

  const stil = document.createElement("style");
  stil.textContent = `
    .markt-stand{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr) minmax(0,1fr);align-items:end;gap:8px;margin:10px 0 12px;
      padding:10px 8px 8px;border-radius:14px;background:linear-gradient(#e7f3f8,#fdf6e6 70%);box-shadow:inset 0 -6px 0 #e9dcbc}
    .ms-teil{display:flex;flex-direction:column;align-items:center;text-align:center;min-width:0}
    .ms-teil b{font-size:var(--f1);line-height:1.15;margin-top:5px;max-width:100%;overflow-wrap:anywhere}
    .ms-teil b.voll{color:var(--alarm)}
    .ms-teil small{max-width:100%;overflow-wrap:anywhere;font-size:var(--f0);color:var(--grau);font-weight:700;line-height:1.15}
    .ms-kisten{display:flex;flex-wrap:wrap-reverse;justify-content:center;gap:2px;width:66px;max-width:100%;min-height:20px}
    .ms-kisten i{width:20px;height:15px;border-radius:2px;background:
      linear-gradient(90deg,transparent 45%,#00000026 45% 55%,transparent 55%),
      linear-gradient(#c48a4a,#a9733a);box-shadow:inset 0 0 0 1.5px #7c5228}
    .ms-stand{position:relative;width:100%;max-width:170px;height:76px}
    .ms-dach{position:absolute;left:0;right:0;top:0;height:20px;border-radius:6px 6px 0 0;
      background:repeating-linear-gradient(90deg,#d9472f 0 14px,#fffaf0 14px 28px);box-shadow:0 2px 0 #0002}
    .ms-dach::after{content:"";position:absolute;left:0;right:0;top:100%;height:7px;
      background:radial-gradient(circle at 7px 0,#d9472f 6.5px,transparent 7px) 0 0/28px 7px repeat-x,
                 radial-gradient(circle at 7px 0,#fffaf0 6.5px,transparent 7px) 14px 0/28px 7px repeat-x}
    .ms-dach::before{content:"";position:absolute;left:6px;right:6px;top:20px;height:44px;
      background:linear-gradient(90deg,#8b5a2b 0 4px,transparent 4px calc(100% - 4px),#8b5a2b calc(100% - 4px))}
    .ms-leute{position:absolute;left:0;right:0;bottom:16px;display:flex;justify-content:center;align-items:flex-end;gap:2px}
    .ms-leute svg{width:23px;min-width:0;height:35px;flex:0 1 23px}
    .ms-mehr-schmal{display:none}
    @media (max-width:819.98px){
      .ms-leute svg:nth-of-type(n+5),.ms-mehr-breit{display:none}
      .ms-mehr-schmal{display:inline}
    }
    .ms-leute em{font-style:normal;font:900 12px/1 "Baloo 2",sans-serif;background:#2f8a5f;color:#fff;border-radius:99px;padding:3px 6px;margin-bottom:12px}
    .ms-zu{font-size:12px;font-weight:800;color:var(--grau);margin-bottom:6px}
    .ms-theke{position:absolute;left:0;right:0;bottom:0;height:18px;border-radius:3px;
      background:linear-gradient(#c48a4a,#a9733a);box-shadow:inset 0 3px 0 #d9a066,0 2px 0 #7c5228}
    .ms-muenzen{position:relative;width:44px;height:34px}
    .ms-muenzen svg{position:absolute;width:24px;height:24px;filter:drop-shadow(0 1px 0 #0003)}
    .ms-muenzen svg:nth-child(1){left:0;bottom:0}.ms-muenzen svg:nth-child(2){left:16px;bottom:0}.ms-muenzen svg:nth-child(3){left:8px;bottom:12px}
    .ms-flug{position:fixed;z-index:80;width:24px;height:24px;color:#e0a92a;pointer-events:none;filter:drop-shadow(0 2px 2px #0004)}
    .ms-flug svg{width:24px;height:24px}
  `;
  document.head.append(stil);
})();
