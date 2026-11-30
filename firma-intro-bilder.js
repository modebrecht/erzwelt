"use strict";
/* Intro der Gegenwart (Rohstoff-Firma): drei eigene SVG-Bilder im Stil der Zeitsprung-Bilder (keine KI-Bilder).
   Erscheint beim Direktstart in der Gegenwart (Code) und über «Intro erneut ansehen», nicht nach dem Zeitsprung –
   dort erklärt die Zeitsprung-Karte schon dasselbe. Texte unter den Bildern: texte.de.js «firma.textN» / «firma.altN». */
(function(){
  const kopf = (id, aria) => `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 320 180" role="img" aria-label="${aria}" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif">`;
  const pin = (x, y, farbe, sym, dunkel = "#1d2b33") => `<g transform="translate(${x} ${y})"><path d="M0 0 C-7 -7 -9 -11 -9 -15 a9 9 0 0 1 18 0 C9 -11 7 -7 0 0Z" fill="${farbe}" stroke="${dunkel}" stroke-width="1"/><text x="0" y="-12" text-anchor="middle" font-size="7.5" font-weight="800" fill="${dunkel}">${sym}</text></g>`;
  const handy = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-13" y="-24" width="26" height="48" rx="5" fill="#22323a"/><rect x="-11" y="-20" width="22" height="38" rx="2" fill="url(#schirm)"/>
    <g fill="#fff" opacity=".9"><rect x="-8" y="-16" width="6" height="6" rx="1.5"/><rect x="2" y="-16" width="6" height="6" rx="1.5" fill="#ffd23f"/><rect x="-8" y="-6" width="6" height="6" rx="1.5" fill="#82e2b4"/><rect x="2" y="-6" width="6" height="6" rx="1.5" fill="#f08a6a"/></g><circle cy="21" r="1.6" fill="#55656d"/></g>`;
  const schirm = `<linearGradient id="schirm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a8bc0"/><stop offset="1" stop-color="#0b3648"/></linearGradient>`;

  // 1 · Rohstoffe aus aller Welt: Weltkarte mit Rohstoff-Pins, gestrichelte Wege zum Smartphone
  const welt = `${kopf(1, "Weltkarte mit Rohstoffen aus vielen Ländern, die zu einem Smartphone führen")}
    <defs><linearGradient id="meer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8cc3dc"/><stop offset="1" stop-color="#3f86b3"/></linearGradient>${schirm}
      <radialGradient id="glanz" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6c8"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient></defs>
    <rect width="320" height="180" fill="url(#meer)"/>
    <g fill="#ffffff" opacity=".18"><path d="M0 60 Q40 54 80 60 T160 60 T240 60 T320 60" fill="none" stroke="#fff" stroke-width="1"/><path d="M0 130 Q40 124 80 130 T160 130 T240 130 T320 130" fill="none" stroke="#fff" stroke-width="1"/></g>
    <g fill="#86b552" stroke="#5f8a3a" stroke-width="1.2" stroke-linejoin="round">
      <path d="M18 40 Q30 28 52 28 L70 24 Q88 22 100 30 Q104 38 96 44 Q90 50 92 58 Q86 64 78 66 Q70 72 66 80 Q60 82 58 76 Q50 70 44 62 Q36 56 30 50 Q20 48 18 40Z"/>
      <path d="M104 18 Q116 14 122 20 Q120 30 110 32 Q102 28 104 18Z" fill="#e9f0ec" stroke="#b9c9c2"/>
      <path d="M66 80 Q72 86 78 90" fill="none" stroke-width="3"/>
      <path d="M76 90 Q88 86 98 96 Q104 104 100 114 Q94 128 88 144 Q84 152 80 148 Q78 134 76 120 Q70 106 76 90Z" fill="#9cbf5a"/>
      <path d="M140 46 Q140 36 150 32 Q158 26 168 30 Q174 34 170 40 Q166 44 160 46 Q156 50 150 50 Q146 54 140 46Z M152 30 Q156 20 164 20 Q162 28 158 32Z" fill="#7fae55"/>
      <path d="M140 60 Q152 54 166 58 Q178 62 184 72 Q188 80 182 84 Q178 96 172 106 Q166 120 158 124 Q152 116 150 104 Q146 92 140 86 Q134 76 140 60Z" fill="#c9ab6e" stroke="#a88a52"/>
      <path d="M170 30 Q190 22 214 22 Q240 20 262 26 Q280 30 286 40 Q282 48 272 50 Q268 58 258 60 Q252 70 242 72 Q236 80 228 76 Q222 70 216 74 Q212 84 206 82 Q200 72 194 68 Q186 62 180 56 Q172 50 170 40Z"/>
      <path d="M238 88 q8 -4 14 1 q-6 5 -14 -1Z M254 94 q7 -3 11 2 q-6 4 -11 -2Z M262 84 q4 -3 7 1 q-3 3 -7 -1Z" fill="#7fae55"/>
      <path d="M244 120 Q256 110 272 112 Q284 118 284 130 Q280 140 266 142 Q252 142 246 134 Q240 128 244 120Z" fill="#c9ab6e" stroke="#a88a52"/>
    </g>
    <g fill="none" stroke="#fff" stroke-width="1.4" stroke-dasharray="3 3" stroke-linecap="round" opacity=".9">
      <path d="M84 112 Q170 60 284 54"/><path d="M166 84 Q220 66 284 58"/><path d="M146 66 Q210 44 282 50"/><path d="M246 78 Q270 66 286 62"/><path d="M262 114 Q290 90 292 64"/>
    </g>
    ${pin(84, 126, "#cc7a45", "Cu")}${pin(146, 80, "#d6dade", "Al")}${pin(166, 98, "#4f7fc9", "Co", "#0f2340")}${pin(246, 92, "#aeb6bb", "Sn")}${pin(262, 128, "#c6c9f0", "Li", "#26285a")}
    <circle cx="290" cy="48" r="30" fill="url(#glanz)"/>
    ${handy(290, 48, 1.05)}
  </svg>`;

  // 2 · Von der Mine zum Produkt: Mine → Raffinerie → Fabrik → Smartphone
  const pfeil = x => `<path d="M${x} 112 h14 l-4 -5 M${x + 14} 112 l-4 5" fill="none" stroke="#3d2a00" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const schild = (x, text) => `<g transform="translate(${x} 160)"><rect x="-30" y="-9" width="60" height="16" rx="8" fill="#fffaf0" stroke="#d8c49c"/><text y="3" text-anchor="middle" font-size="8.5" font-weight="800" fill="#3d2a00">${text}</text></g>`;
  const kette = `${kopf(2, "Kette von der Mine über die Raffinerie und die Fabrik zum Smartphone")}
    <defs><linearGradient id="himmel2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9cbd8"/><stop offset="1" stop-color="#e8f1d8"/></linearGradient>${schirm}
      <radialGradient id="glut2" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe27a"/><stop offset=".6" stop-color="#ff8a2e"/><stop offset="1" stop-color="#ff8a2e" stop-opacity="0"/></radialGradient></defs>
    <rect width="320" height="180" fill="url(#himmel2)"/>
    <circle cx="40" cy="30" r="12" fill="#fff1c4"/><g fill="#ffffff" opacity=".85"><ellipse cx="150" cy="28" rx="22" ry="7"/><ellipse cx="166" cy="24" rx="14" ry="7"/><ellipse cx="262" cy="38" rx="20" ry="6"/></g>
    <path d="M0 78 Q40 60 80 72 T170 66 T260 74 T320 66 V180 H0Z" fill="#b8cf8a"/>
    <path d="M0 128 Q80 120 160 128 T320 124 V180 H0Z" fill="#9fbf6a"/>
    <!-- Mine: Tagebau mit Stufen, Bagger, Erz -->
    <g transform="translate(40 112)">
      <path d="M-34 6 L-26 -14 H26 L34 6Z" fill="#b98a5a"/><path d="M-26 -14 L-20 -26 H20 L26 -14Z" fill="#c99d6a"/><path d="M-20 -26 L-15 -34 H15 L20 -26Z" fill="#d8b07c"/>
      <path d="M-34 6 H34" stroke="#8a6038" stroke-width="2"/>
      <g transform="translate(-6 -18)"><rect x="-8" y="-6" width="14" height="7" rx="1" fill="#f2b632"/><rect x="2" y="-11" width="6" height="6" fill="#f2b632"/><circle cx="-5" cy="2" r="2.6" fill="#33383b"/><circle cx="4" cy="2" r="2.6" fill="#33383b"/>
        <path d="M8 -9 L18 -16 L22 -10" fill="none" stroke="#e0a024" stroke-width="2.2" stroke-linejoin="round"/></g>
      <g fill="#cc7a45" stroke="#7d4520" stroke-width=".8"><path d="M12 -2 l5 -6 l5 6 l-5 4Z"/><path d="M20 2 l4 -5 l4 5 l-4 3Z"/></g>
    </g>
    ${pfeil(78)}
    <!-- Raffinerie: Halle mit Turm, Glut, Barren -->
    <g transform="translate(122 112)">
      <rect x="-26" y="-22" width="40" height="28" fill="#d6dade" stroke="#8d969b"/><rect x="14" y="-44" width="10" height="50" fill="#aeb6bb" stroke="#7d868b"/>
      <g fill="#eef2f4" opacity=".9"><circle cx="19" cy="-50" r="5"/><circle cx="24" cy="-58" r="6.5" opacity=".75"/><circle cx="18" cy="-67" r="7" opacity=".5"/></g>
      <circle cx="-8" cy="-6" r="12" fill="url(#glut2)"/><rect x="-14" y="-12" width="12" height="12" rx="2" fill="#5b6266"/><rect x="-12" y="-9" width="8" height="6" fill="#ffb347"/>
      <g stroke="#7d4520" stroke-width=".8"><rect x="-24" y="0" width="12" height="5" rx="1" fill="#cc7a45"/><rect x="-10" y="0" width="12" height="5" rx="1" fill="#cc7a45"/><rect x="-17" y="-5" width="12" height="5" rx="1" fill="#e3935c"/></g>
    </g>
    ${pfeil(150)}
    <!-- Fabrik: Sägezahndach, Förderband mit Platinen -->
    <g transform="translate(200 112)">
      <path d="M-28 6 V-18 L-16 -28 V-18 L-4 -28 V-18 L8 -28 V-18 L20 -28 V6Z" fill="#e8e1cf" stroke="#9c8f74"/>
      <g fill="#7fb2cf"><path d="M-27 -18 L-16 -27 V-19Z"/><path d="M-15 -18 L-4 -27 V-19Z"/><path d="M-3 -18 L8 -27 V-19Z"/></g>
      <rect x="-24" y="-8" width="40" height="5" rx="2.5" fill="#55656d"/><g fill="#3fae6a"><rect x="-20" y="-12" width="8" height="4" rx="1"/><rect x="-6" y="-12" width="8" height="4" rx="1"/><rect x="8" y="-12" width="6" height="4" rx="1"/></g>
      <rect x="-6" y="-2" width="10" height="8" fill="#9c8f74"/>
    </g>
    ${pfeil(228)}
    <!-- Produkt: Smartphone mit Ladekabel -->
    <g transform="translate(280 106)"><path d="M10 20 C24 26 24 40 8 40 C-6 40 -10 50 0 56" fill="none" stroke="#fffaf0" stroke-width="3" stroke-linecap="round"/>${handy(0, 0, .95)}</g>
    ${schild(40, "Mine")}${schild(122, "Raffinerie")}${schild(200, "Fabrik")}${schild(280, "Produkt")}
  </svg>`;

  // 3 · Deine Firma: Hafen Hamburg mit Kran, Schiff legt ab, ferne Küsten im Nebel, Kasse
  const firma = `${kopf(3, "Ein Schiff verlässt den Hafen Hamburg, ferne Küsten liegen noch im Nebel")}
    <defs><linearGradient id="himmel3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9a0"/><stop offset=".6" stop-color="#bcd6e0"/><stop offset="1" stop-color="#8fbfd3"/></linearGradient>
      <linearGradient id="meer3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a9cc4"/><stop offset="1" stop-color="#2f6f9a"/></linearGradient>
      <linearGradient id="muenze" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#d99a1e"/></linearGradient></defs>
    <rect width="320" height="180" fill="url(#himmel3)"/>
    <circle cx="250" cy="44" r="16" fill="#fff1c4"/><circle cx="250" cy="44" r="26" fill="#fff1c4" opacity=".35"/>
    <g fill="#ffffff" opacity=".8"><ellipse cx="120" cy="30" rx="22" ry="6"/><ellipse cx="136" cy="26" rx="13" ry="6"/></g>
    <g fill="none" stroke="#3a4a52" stroke-width="1.2" stroke-linecap="round"><path d="M170 40 q3 -3 6 0 q3 -3 6 0"/><path d="M186 32 q2.5 -2.5 5 0 q2.5 -2.5 5 0"/></g>
    <rect y="96" width="320" height="84" fill="url(#meer3)"/>
    <!-- ferne Küsten im Nebel -->
    <path d="M200 98 Q230 84 262 92 Q290 82 320 90 V98Z" fill="#9db7a0"/>
    <g fill="#f4f7f9" opacity=".92"><ellipse cx="236" cy="90" rx="30" ry="9"/><ellipse cx="282" cy="86" rx="34" ry="10"/><ellipse cx="310" cy="94" rx="20" ry="7"/><ellipse cx="258" cy="96" rx="26" ry="6" opacity=".8"/></g>
    <!-- Hafen: Kai, Kräne, Container, Lagerhäuser -->
    <path d="M0 96 H118 V112 H0Z" fill="#8d969b"/><path d="M0 112 H118" stroke="#5e676c" stroke-width="2"/>
    <g fill="#b85a3a"><rect x="6" y="70" width="34" height="26"/><path d="M4 70 L23 58 L42 70Z" fill="#8f3f28"/></g>
    <g><rect x="46" y="80" width="18" height="8" fill="#2f86c9"/><rect x="64" y="80" width="18" height="8" fill="#e0b33a"/><rect x="52" y="72" width="18" height="8" fill="#d0533f"/><rect x="46" y="88" width="36" height="8" fill="#3fae6a"/></g>
    <g stroke="#e0a024" stroke-width="2.4" fill="none" stroke-linejoin="round"><path d="M92 96 V52 H124 M98 52 L92 60 M112 52 V66"/></g><rect x="108" y="66" width="8" height="5" fill="#d0533f"/>
    <text x="40" y="108" text-anchor="middle" font-size="8" font-weight="800" fill="#ffffff">Hamburg</text>
    <!-- Schiff mit Kielwasser und gestrichelter Route -->
    <path d="M196 132 Q240 118 300 102" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="4 4" opacity=".85"/>
    <g transform="translate(156 132)">
      <path d="M-62 4 Q-40 8 -20 4" fill="none" stroke="#e8f3f8" stroke-width="2" opacity=".7"/><path d="M-50 10 Q-34 13 -18 9" fill="none" stroke="#e8f3f8" stroke-width="1.5" opacity=".5"/>
      <path d="M-22 -4 H34 L26 10 H-16Z" fill="#c9473f"/><path d="M-22 -4 H34 L33 0 H-21Z" fill="#22323a"/>
      <rect x="-14" y="-14" width="10" height="10" fill="#2f86c9"/><rect x="-4" y="-14" width="10" height="10" fill="#e0b33a"/><rect x="6" y="-14" width="10" height="10" fill="#3fae6a"/>
      <rect x="18" y="-20" width="10" height="16" fill="#f4efe4"/><rect x="20" y="-17" width="6" height="3" fill="#7fb2cf"/><rect x="22" y="-26" width="3" height="6" fill="#22323a"/>
    </g>
    <!-- Kasse: Münzstapel -->
    <g transform="translate(286 150)">
      <g stroke="#a86f10" stroke-width=".8"><ellipse cx="0" cy="8" rx="13" ry="4.5" fill="url(#muenze)"/><ellipse cx="0" cy="3" rx="13" ry="4.5" fill="url(#muenze)"/><ellipse cx="0" cy="-2" rx="13" ry="4.5" fill="url(#muenze)"/><ellipse cx="-14" cy="9" rx="11" ry="4" fill="url(#muenze)"/></g>
      <text x="0" y="0" text-anchor="middle" font-size="5.5" font-weight="900" fill="#7a4d08">CHF</text>
    </g>
  </svg>`;

  window.FIRMA_BILDER = [welt, kette, firma].map(svg => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace(/\s*\n\s*/g, " ")));
  /* ---------- Hochformat (Handy): gleiche Bausteine, neu angeordnet ---------- */
  const hoch = (aria) => `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1300" viewBox="0 0 200 260" role="img" aria-label="${aria}" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif">`;
  const KONT = `    <g fill="#86b552" stroke="#5f8a3a" stroke-width="1.2" stroke-linejoin="round">
      <path d="M18 40 Q30 28 52 28 L70 24 Q88 22 100 30 Q104 38 96 44 Q90 50 92 58 Q86 64 78 66 Q70 72 66 80 Q60 82 58 76 Q50 70 44 62 Q36 56 30 50 Q20 48 18 40Z"/>
      <path d="M104 18 Q116 14 122 20 Q120 30 110 32 Q102 28 104 18Z" fill="#e9f0ec" stroke="#b9c9c2"/>
      <path d="M66 80 Q72 86 78 90" fill="none" stroke-width="3"/>
      <path d="M76 90 Q88 86 98 96 Q104 104 100 114 Q94 128 88 144 Q84 152 80 148 Q78 134 76 120 Q70 106 76 90Z" fill="#9cbf5a"/>
      <path d="M140 46 Q140 36 150 32 Q158 26 168 30 Q174 34 170 40 Q166 44 160 46 Q156 50 150 50 Q146 54 140 46Z M152 30 Q156 20 164 20 Q162 28 158 32Z" fill="#7fae55"/>
      <path d="M140 60 Q152 54 166 58 Q178 62 184 72 Q188 80 182 84 Q178 96 172 106 Q166 120 158 124 Q152 116 150 104 Q146 92 140 86 Q134 76 140 60Z" fill="#c9ab6e" stroke="#a88a52"/>
      <path d="M170 30 Q190 22 214 22 Q240 20 262 26 Q280 30 286 40 Q282 48 272 50 Q268 58 258 60 Q252 70 242 72 Q236 80 228 76 Q222 70 216 74 Q212 84 206 82 Q200 72 194 68 Q186 62 180 56 Q172 50 170 40Z"/>
      <path d="M238 88 q8 -4 14 1 q-6 5 -14 -1Z M254 94 q7 -3 11 2 q-6 4 -11 -2Z M262 84 q4 -3 7 1 q-3 3 -7 -1Z" fill="#7fae55"/>
      <path d="M244 120 Q256 110 272 112 Q284 118 284 130 Q280 140 266 142 Q252 142 246 134 Q240 128 244 120Z" fill="#c9ab6e" stroke="#a88a52"/>
    </g>
`;
  // Pins auf der verkleinerten Karte: Lage auf der Seite = 112 + y·0.625
  const kp = (x, y) => [x * .625, 120 + y * .625];
  const pinsH = [[84, 126, "#cc7a45", "Cu"], [146, 80, "#d6dade", "Al"], [166, 98, "#4f7fc9", "Co", "#0f2340"], [246, 92, "#aeb6bb", "Sn"], [262, 128, "#c6c9f0", "Li", "#26285a"]];
  const weltH = `${hoch("Weltkarte mit Rohstoffen aus vielen Ländern, die zu einem Smartphone führen")}
    <defs><linearGradient id="meer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8cc3dc"/><stop offset="1" stop-color="#3f86b3"/></linearGradient>${schirm}
      <radialGradient id="glanz" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6c8"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient></defs>
    <rect width="200" height="260" fill="url(#meer)"/>
    <g transform="translate(0 120) scale(.625)">${KONT}</g>
    <g fill="none" stroke="#fff" stroke-width="1.3" stroke-dasharray="3 3" stroke-linecap="round" opacity=".9">
      ${pinsH.map(([x, y]) => { const [px, py] = kp(x, y - 12); return `<path d="M${px} ${py} Q${(px + 100) / 2} ${py - 40} 100 ${78}"/>`; }).join("")}</g>
    ${pinsH.map(([x, y, f, sym, d]) => { const [px, py] = kp(x, y); return `<g transform="translate(${px} ${py}) scale(.8)">${pin(0, 0, f, sym, d)}</g>`; }).join("")}
    <circle cx="100" cy="48" r="38" fill="url(#glanz)"/>
    ${handy(100, 48, 1.25)}
  </svg>`;
  // Kette senkrecht: Mine oben, Produkt unten, Schild rechts
  const stufeH = (y, inhalt, text) => `<g transform="translate(62 ${y})">${inhalt}</g><g transform="translate(152 ${y - 8})"><rect x="-38" y="-9" width="76" height="17" rx="8.5" fill="#fffaf0" stroke="#d8c49c"/><text y="3.5" text-anchor="middle" font-size="9" font-weight="800" fill="#3d2a00">${text}</text></g>`;
  const pfeilH = y => `<path d="M62 ${y} v12 l-5 -4 M62 ${y + 12} l5 -4" fill="none" stroke="#3d2a00" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ketteH = `${hoch("Kette von der Mine über die Raffinerie und die Fabrik zum Smartphone")}
    <defs><linearGradient id="himmel2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9cbd8"/><stop offset=".3" stop-color="#e8f1d8"/><stop offset="1" stop-color="#b8cf8a"/></linearGradient>${schirm}
      <radialGradient id="glut2" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe27a"/><stop offset=".6" stop-color="#ff8a2e"/><stop offset="1" stop-color="#ff8a2e" stop-opacity="0"/></radialGradient></defs>
    <rect width="200" height="260" fill="url(#himmel2)"/>
    ${stufeH(50, `
      <path d="M-34 6 L-26 -14 H26 L34 6Z" fill="#b98a5a"/><path d="M-26 -14 L-20 -26 H20 L26 -14Z" fill="#c99d6a"/><path d="M-20 -26 L-15 -34 H15 L20 -26Z" fill="#d8b07c"/>
      <path d="M-34 6 H34" stroke="#8a6038" stroke-width="2"/>
      <g transform="translate(-6 -18)"><rect x="-8" y="-6" width="14" height="7" rx="1" fill="#f2b632"/><rect x="2" y="-11" width="6" height="6" fill="#f2b632"/><circle cx="-5" cy="2" r="2.6" fill="#33383b"/><circle cx="4" cy="2" r="2.6" fill="#33383b"/>
        <path d="M8 -9 L18 -16 L22 -10" fill="none" stroke="#e0a024" stroke-width="2.2" stroke-linejoin="round"/></g>
      <g fill="#cc7a45" stroke="#7d4520" stroke-width=".8"><path d="M12 -2 l5 -6 l5 6 l-5 4Z"/><path d="M20 2 l4 -5 l4 5 l-4 3Z"/></g>
    `, "Mine")}
    ${pfeilH(60)}
    ${stufeH(116, `
      <rect x="-26" y="-22" width="40" height="28" fill="#d6dade" stroke="#8d969b"/><rect x="14" y="-44" width="10" height="50" fill="#aeb6bb" stroke="#7d868b"/>

      <circle cx="-8" cy="-6" r="12" fill="url(#glut2)"/><rect x="-14" y="-12" width="12" height="12" rx="2" fill="#5b6266"/><rect x="-12" y="-9" width="8" height="6" fill="#ffb347"/>
      <g stroke="#7d4520" stroke-width=".8"><rect x="-24" y="0" width="12" height="5" rx="1" fill="#cc7a45"/><rect x="-10" y="0" width="12" height="5" rx="1" fill="#cc7a45"/><rect x="-17" y="-5" width="12" height="5" rx="1" fill="#e3935c"/></g>
    `, "Raffinerie")}
    ${pfeilH(126)}
    ${stufeH(176, `
      <path d="M-28 6 V-18 L-16 -28 V-18 L-4 -28 V-18 L8 -28 V-18 L20 -28 V6Z" fill="#e8e1cf" stroke="#9c8f74"/>
      <g fill="#7fb2cf"><path d="M-27 -18 L-16 -27 V-19Z"/><path d="M-15 -18 L-4 -27 V-19Z"/><path d="M-3 -18 L8 -27 V-19Z"/></g>
      <rect x="-24" y="-8" width="40" height="5" rx="2.5" fill="#55656d"/><g fill="#3fae6a"><rect x="-20" y="-12" width="8" height="4" rx="1"/><rect x="-6" y="-12" width="8" height="4" rx="1"/><rect x="8" y="-12" width="6" height="4" rx="1"/></g>
      <rect x="-6" y="-2" width="10" height="8" fill="#9c8f74"/>
    `, "Fabrik")}
    ${pfeilH(186)}
    <g transform="translate(62 228)">${handy(0, 0, .8)}</g><g transform="translate(152 222)"><rect x="-38" y="-9" width="76" height="17" rx="8.5" fill="#fffaf0" stroke="#d8c49c"/><text y="3.5" text-anchor="middle" font-size="9" font-weight="800" fill="#3d2a00">Produkt</text></g>
  </svg>`;
  const firmaH = `${hoch("Ein Schiff verlässt den Hafen Hamburg, ferne Küsten liegen noch im Nebel")}
    <defs><linearGradient id="himmel3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9a0"/><stop offset=".6" stop-color="#bcd6e0"/><stop offset="1" stop-color="#8fbfd3"/></linearGradient>
      <linearGradient id="meer3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a9cc4"/><stop offset="1" stop-color="#2f6f9a"/></linearGradient>
      <linearGradient id="muenze" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#d99a1e"/></linearGradient></defs>
    <rect width="200" height="260" fill="url(#himmel3)"/>
    <circle cx="150" cy="40" r="16" fill="#fff1c4"/><circle cx="150" cy="40" r="26" fill="#fff1c4" opacity=".35"/>
    <g fill="none" stroke="#3a4a52" stroke-width="1.2" stroke-linecap="round"><path d="M50 40 q3 -3 6 0 q3 -3 6 0"/><path d="M66 32 q2.5 -2.5 5 0 q2.5 -2.5 5 0"/></g>
    <rect y="104" width="200" height="156" fill="url(#meer3)"/>
    <path d="M90 106 Q120 92 150 100 Q178 90 200 98 V106Z" fill="#9db7a0"/>
    <g fill="#f4f7f9" opacity=".92"><ellipse cx="122" cy="98" rx="28" ry="9"/><ellipse cx="168" cy="94" rx="32" ry="10"/><ellipse cx="196" cy="102" rx="18" ry="7"/></g>
    <g transform="translate(0 150) scale(.8)">
    <path d="M0 96 H118 V112 H0Z" fill="#8d969b"/><path d="M0 112 H118" stroke="#5e676c" stroke-width="2"/>
    <g fill="#b85a3a"><rect x="6" y="70" width="34" height="26"/><path d="M4 70 L23 58 L42 70Z" fill="#8f3f28"/></g>
    <g><rect x="46" y="80" width="18" height="8" fill="#2f86c9"/><rect x="64" y="80" width="18" height="8" fill="#e0b33a"/><rect x="52" y="72" width="18" height="8" fill="#d0533f"/><rect x="46" y="88" width="36" height="8" fill="#3fae6a"/></g>
    <g stroke="#e0a024" stroke-width="2.4" fill="none" stroke-linejoin="round"><path d="M92 96 V52 H124 M98 52 L92 60 M112 52 V66"/></g><rect x="108" y="66" width="8" height="5" fill="#d0533f"/>
    <text x="40" y="108" text-anchor="middle" font-size="8" font-weight="800" fill="#ffffff">Hamburg</text>
</g>
    <path d="M178 202 Q192 160 172 112" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="4 4" opacity=".85"/>
    <g transform="translate(144 210)">
      <path d="M-62 4 Q-40 8 -20 4" fill="none" stroke="#e8f3f8" stroke-width="2" opacity=".7"/><path d="M-50 10 Q-34 13 -18 9" fill="none" stroke="#e8f3f8" stroke-width="1.5" opacity=".5"/>
      <path d="M-22 -4 H34 L26 10 H-16Z" fill="#c9473f"/><path d="M-22 -4 H34 L33 0 H-21Z" fill="#22323a"/>
      <rect x="-14" y="-14" width="10" height="10" fill="#2f86c9"/><rect x="-4" y="-14" width="10" height="10" fill="#e0b33a"/><rect x="6" y="-14" width="10" height="10" fill="#3fae6a"/>
      <rect x="18" y="-20" width="10" height="16" fill="#f4efe4"/><rect x="20" y="-17" width="6" height="3" fill="#7fb2cf"/><rect x="22" y="-26" width="3" height="6" fill="#22323a"/>
    </g>
    <g transform="translate(166 238)">
      <g stroke="#a86f10" stroke-width=".8"><ellipse cx="0" cy="8" rx="13" ry="4.5" fill="url(#muenze)"/><ellipse cx="0" cy="3" rx="13" ry="4.5" fill="url(#muenze)"/><ellipse cx="0" cy="-2" rx="13" ry="4.5" fill="url(#muenze)"/><ellipse cx="-14" cy="9" rx="11" ry="4" fill="url(#muenze)"/></g>
      <text x="0" y="0" text-anchor="middle" font-size="5.5" font-weight="900" fill="#7a4d08">CHF</text>
    </g>
  </svg>`;
  window.FIRMA_BILDER_HOCH = [weltH, ketteH, firmaH].map(svg => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace(/\s*\n\s*/g, " ")));
})();
