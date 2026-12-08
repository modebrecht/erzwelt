"use strict";
/* ============================================================
   WISSEN ALS WEG MIT SCHLÖSSERN (8.12.2026)

   Oben im Reiter Wissen stand «0 von 16 Verbesserungen finanziert» mit einem
   Balken. Jetzt ist es ein Weg durch die acht Wissensfelder:
   - Schloss am Feld: Frage noch offen (wissen-quiz.js, perkFrei).
   - Zwei Punkte unter dem Feld = die zwei Verbesserungen: leer = noch nicht
     gekauft, gold = finanziert. Beide gold: Feld mit Goldrand.
   - Tippen öffnet das Feld (gleich wie die Feldkarte darunter).
   Reine Anzeige, Regeln unverändert. Aufruf: module/seiten.js (teile.weg).
   ============================================================ */
(function(){
  const VERSION = 1;
  const T = (k, w) => textVon("wissenweg." + k, w);
  const SCHLOSS = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 7.2V5.4a3 3 0 0 1 6 0v1.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="2.6" y="7" width="10.8" height="8" rx="2.2" fill="currentColor"/><circle cx="8" cy="10.6" r="1.3" fill="#fff7e0"/></svg>`;

  function weg(){
    const gesamt = WISSEN.reduce((a, s) => a + s.perks.length, 0), hat = Object.keys(S.perks).filter(id => PERK_INDEX[id]).length;
    const stopps = WISSEN.map(seg => {
      const frei = typeof perkFrei === "function" ? perkFrei(seg.id) : true;
      const n = seg.perks.filter(p => S.perks[p.id]).length, fertig = n === seg.perks.length;
      const kurz = T("kurz." + seg.id);
      return `<button class="ww-stopp ${frei ? "" : "zu"} ${fertig ? "fertig" : ""}" data-tun="segment" data-s="${seg.id}" style="--c:${seg.farbe}"
          aria-label="${frei ? T("feld-offen", {feld:seg.titel, n}) : T("feld-zu", {feld:seg.titel})}">
        <span class="ww-feld">${IK[seg.ikon] || IK.wissen}${frei ? "" : `<span class="ww-schloss">${SCHLOSS}</span>`}</span>
        <span class="ww-perks">${seg.perks.map(p => `<i class="${S.perks[p.id] ? "ok" : ""}"></i>`).join("")}</span>
        <small>${kurz}</small>
      </button>`;
    }).join("");
    return `<div class="karte wissen-weg">
      <div class="ww-kopf"><span class="ww-birne">${IK.gluehbirne}</span><b>${textVon("kern.wissen.finanziert", {hat, gesamt})}</b></div>
      <div class="ww-bahn">${stopps}</div>
      <small class="ww-erklaerung">${T("erklaerung")}</small>
    </div>`;
  }

  (window.__erzweltSeitenTeile ||= {}).wissenWeg = weg;
  window.__erzweltWissenWeg = {version:VERSION};

  const stil = document.createElement("style");
  stil.textContent = `
    .wissen-weg .ww-kopf{display:flex;align-items:center;gap:10px}
    .wissen-weg .ww-birne{width:30px;flex:none;color:var(--gold)}
    .wissen-weg .ww-kopf b{font:800 var(--f3)/1.2 "Baloo 2",sans-serif}
    .ww-bahn{display:grid;grid-template-columns:repeat(4,1fr);gap:10px 0;margin:12px 0 8px}
    #seite.zweispaltig .ww-bahn{grid-template-columns:repeat(8,1fr)}
    .ww-stopp{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:0;border:0;background:none;cursor:pointer;
      font:inherit;color:inherit;min-width:0}
    /* Wegstück zum nächsten Feld (am Ende jeder Reihe keins) */
    .ww-stopp::before{content:"";position:absolute;left:50%;width:100%;top:19px;height:8px;border-radius:99px;z-index:0;
      background:repeating-linear-gradient(90deg,transparent 0 6px,#fffaf0 6px 11px) center/100% 2px no-repeat,#e6d6ae;box-shadow:0 2px 0 #cdb98c}
    .ww-stopp:nth-child(4n)::before{display:none}
    #seite.zweispaltig .ww-stopp:nth-child(4n)::before{display:block}
    #seite.zweispaltig .ww-stopp:last-child::before{display:none}
    .ww-feld{position:relative;z-index:1;display:grid;place-items:center;width:46px;height:46px;border-radius:50%;
      background:color-mix(in srgb,var(--c) 18%,#fffdf6);color:var(--c);box-shadow:0 0 0 3px #fffdf6,0 3px 0 3px #00000014}
    .ww-feld svg{width:27px;height:27px}
    .ww-stopp.zu .ww-feld{background:#ece6da;color:#a99d88}
    .ww-stopp.fertig .ww-feld{box-shadow:0 0 0 3px #f2c24a,0 3px 0 3px #c98f1a55}
    .ww-schloss{position:absolute;right:-6px;bottom:-4px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;
      background:#6b5f50;color:#fff7e0;box-shadow:0 0 0 2px #fffdf6}
    .ww-schloss svg{width:13px;height:13px}
    .ww-perks{display:flex;gap:4px;z-index:1}
    .ww-perks i{width:10px;height:10px;border-radius:50%;background:#fffdf6;box-shadow:inset 0 0 0 2px #d9ccb0}
    .ww-perks i.ok{background:linear-gradient(#f6cf52,#e0a92a);box-shadow:inset 0 -1.5px 0 #c98f1a}
    .ww-stopp.zu .ww-perks i{opacity:.55}
    .ww-stopp small{font-size:12px;font-weight:800;line-height:1.15;text-align:center;color:var(--tinte);max-width:100%;overflow-wrap:anywhere}
    .ww-stopp.zu small{color:var(--grau)}
    .ww-stopp:focus-visible .ww-feld{outline:3px solid var(--c);outline-offset:3px}
    .ww-erklaerung{display:block;color:var(--grau);font-size:var(--f0)}
  `;
  document.head.append(stil);
})();
