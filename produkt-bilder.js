"use strict";
/* ============================================================
   PRODUKTBILDER

   Ein eigenes SVG pro Produkt (flach, klare Formen, gut lesbar auf dem
   Handy). Packs zeigen die Stückzahl als Marke (×10, ×5, ×3, ×2).
   Verwendet von: Fabrik-Ablauf (transformation-animations.js, statt Karton),
   Katalog «Neue Produktlinie» (Kern, blattFab) und Markt-Tabelle (didactic-ui.js).
   produktBild(id, klasse) → <svg>…</svg>; klasse z. B. "pb-klein".
   ============================================================ */
(function(){
  const VERSION = 1;
  const marke = n => `<g transform="translate(100 74)"><rect x="-17" y="-11" width="34" height="22" rx="11" fill="#f5b73d" stroke="#fff" stroke-width="2"/>
    <text y="5" text-anchor="middle" font-size="13" font-weight="900" fill="#4d3b1c">×${n}</text></g>`;

  const BILD = {
    kabel:`<g fill="none" stroke-linecap="round">
        <ellipse cx="48" cy="48" rx="31" ry="21" stroke="#2f3b40" stroke-width="6"/>
        <ellipse cx="48" cy="48" rx="21" ry="13" stroke="#3d4a52" stroke-width="6"/>
        <path d="M79 47 C92 46 92 30 98 22" stroke="#2f3b40" stroke-width="6"/>
        <path d="M27 42 C22 52 30 62 46 63" stroke="#5b6b75" stroke-width="2" opacity=".6"/></g>
      <g transform="rotate(32 101 16)"><rect x="93" y="8" width="16" height="22" rx="5" fill="#f4f1ea" stroke="#8c99a1" stroke-width="2"/>
        <rect x="97" y="0" width="8" height="10" rx="3" fill="#9aa7b0" stroke="#6f7c88" stroke-width="1.5"/></g>
      ${marke(10)}`,

    motor:`<circle cx="54" cy="44" r="36" fill="#6f7c88"/><circle cx="54" cy="44" r="29" fill="#2f3b40"/>
      ${[...Array(12)].map((_, i) => `<rect x="51" y="18" width="6" height="11" rx="2" fill="#d07a3a" transform="rotate(${i * 30} 54 44)"/>`).join("")}
      <circle cx="54" cy="44" r="14" fill="#c9d3d9"/>
      ${[...Array(6)].map((_, i) => `<rect x="52" y="31" width="4" height="7" rx="1" fill="#e0504a" transform="rotate(${i * 60} 54 44)"/>`).join("")}
      <circle cx="54" cy="44" r="5" fill="#2f3b40"/>
      <path d="M84 62 C96 70 104 66 112 58" fill="none" stroke="#2f3b40" stroke-width="5" stroke-linecap="round"/>`,

    phone:`<rect x="38" y="4" width="44" height="82" rx="9" fill="#2f3b40"/>
      <rect x="42" y="12" width="36" height="64" rx="4" fill="#5ea8e0"/>
      <path d="M42 50 L78 26 V44 L42 70Z" fill="#8cc6ef" opacity=".7"/>
      ${[[46,18],[57,18],[68,18],[46,29],[57,29]].map(([x, y]) => `<rect x="${x}" y="${y}" width="7" height="7" rx="2" fill="#fff" opacity=".85"/>`).join("")}
      <rect x="54" y="7" width="12" height="3" rx="1.5" fill="#1d262b"/>
      <rect x="53" y="79" width="14" height="3" rx="1.5" fill="#6f7c88"/>`,

    board:`<rect x="10" y="10" width="94" height="62" rx="5" fill="#2f8a5f"/>
      <g fill="none" stroke="#d9b45a" stroke-width="2.2" stroke-linecap="round">
        <path d="M20 22 H40 V34"/><path d="M20 60 H34 L42 52"/><path d="M92 20 H76 V30"/><path d="M92 62 H74 L68 56"/><path d="M58 18 V28"/></g>
      ${[[20,22],[20,60],[92,20],[92,62],[58,18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#f5cd55"/>`).join("")}
      <rect x="40" y="30" width="34" height="26" rx="3" fill="#1d262b"/>
      ${[0,1,2,3,4].map(i => `<rect x="${43 + i * 6.5}" y="26" width="3" height="4" fill="#c9d3d9"/><rect x="${43 + i * 6.5}" y="56" width="3" height="4" fill="#c9d3d9"/>`).join("")}
      <rect x="15" y="40" width="14" height="8" rx="1.5" fill="#3d4a52"/><rect x="84" y="38" width="10" height="16" rx="1.5" fill="#e8e1d2"/>
      ${marke(5)}`,

    konsole:`<rect x="12" y="20" width="70" height="30" rx="6" fill="#e8ecef" stroke="#9aa7b0" stroke-width="2"/>
      <rect x="12" y="38" width="70" height="12" rx="0" fill="#2f3b40"/><rect x="12" y="44" width="70" height="6" rx="3" fill="#2f3b40"/>
      <circle cx="72" cy="30" r="3" fill="#2fbe7e"/><rect x="20" y="27" width="22" height="3" rx="1.5" fill="#9aa7b0"/>
      <g transform="translate(46 66)"><path d="M-26 -8 C-34 -8 -38 6 -32 12 C-28 16 -22 12 -18 6 H18 C22 12 28 16 32 12 C38 6 34 -8 26 -8Z" fill="#3d4a52"/>
        <path d="M-22 -2 V6 M-26 2 H-18" stroke="#c9d3d9" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="20" cy="-1" r="2.6" fill="#e0504a"/><circle cx="25" cy="3" r="2.6" fill="#5ea8e0"/></g>
      ${marke(3)}`,

    tv:`<rect x="8" y="6" width="100" height="58" rx="4" fill="#2f3b40"/>
      <rect x="12" y="10" width="92" height="50" rx="2" fill="#3e6f95"/>
      <path d="M12 46 C36 34 58 52 104 26 V60 H12Z" fill="#5ea8e0" opacity=".8"/>
      <circle cx="84" cy="22" r="6" fill="#ffd27a"/>
      <path d="M46 64 L40 76 H76 L70 64Z" fill="#6f7c88"/>
      ${marke(2)}`,

    akku:`<rect x="10" y="22" width="88" height="34" rx="12" fill="#2f3b40"/>
      <rect x="98" y="32" width="8" height="14" rx="3" fill="#6f7c88"/>
      ${[0,1,2,3].map(i => `<rect x="${18 + i * 17}" y="30" width="13" height="18" rx="3" fill="${i < 3 ? "#2fbe7e" : "#3d4a52"}"/>`).join("")}
      <path d="M58 26 L50 41 H58 L54 53 L66 36 H58 L62 26Z" fill="#ffd27a" stroke="#2f3b40" stroke-width="1.5" transform="translate(17.5 0)"/>
      <rect x="20" y="56" width="10" height="8" rx="2" fill="#6f7c88"/><rect x="78" y="56" width="10" height="8" rx="2" fill="#6f7c88"/>
      ${marke(2)}`
  };

  window.produktBild = function(id, klasse = ""){
    if (!BILD[id]) return "";
    return `<svg class="pb ${klasse}" viewBox="0 0 120 90" aria-hidden="true" focusable="false" font-family="Nunito,sans-serif">${BILD[id]}</svg>`;
  };

  const stil = document.createElement("style");
  stil.textContent = `
    svg.pb{display:block;width:96px;height:72px;flex:none}
    svg.pb.pb-klein{display:inline-block;width:30px;height:23px;vertical-align:middle;margin:-3px 6px -3px 0}
    svg.pb.pb-mittel{width:72px;height:54px}
    .pw-kopf{display:flex;align-items:center;gap:12px}
    .pw-kopf h3{margin:0}
    .produktkarton.mit-bild{width:64px;height:48px;background:none;border:0;box-shadow:none;display:grid;place-items:center}
    .produktkarton.mit-bild::before{content:none}
    .produktkarton.mit-bild svg.pb{width:64px;height:48px}
  `;
  document.head.appendChild(stil);
  window.__erzweltProduktBilder = {version:VERSION, ids:Object.keys(BILD)};
})();
