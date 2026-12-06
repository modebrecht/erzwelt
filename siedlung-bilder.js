"use strict";
/* ============================================================
   DORF (siedlung.js): Bilder als eigene SVG
   Felder, Bäume, Büsche, Steine, Muster (DEFS), Symbole (IKON) und
   die Bilder der Zeitsprung-Karten (ZS_BILD).
   Aus siedlung.js ausgelagert (6.12.2026). Wird VOR siedlung.js geladen;
   siedlung.js holt die Teile aus window.__erzweltSiedlungBilder.
   ============================================================ */
window.__erzweltSiedlungBilder = (function(){
  const R = 24;   // Sechseck-Radius, gleich wie in siedlung.js
  const t = (k, w) => textVon("siedlung." + k, w);
  const HEX = [0,1,2,3,4,5].map(k => { const a = Math.PI / 180 * (60 * k - 90); return (R * Math.cos(a)).toFixed(2) + "," + (R * Math.sin(a)).toFixed(2); }).join(" ");
  const FARBE = {w:"#5c9a45", d:"#467f37", g:"#a3cb6f", l:"#c6c98a", b:"#5aa9d9", f:"#a3abb0", e:"#a3abb0", h:"#8fbf5f"};
  // Tiefe: Oberseite etwas kleiner, darunter eine dunklere Seitenkante (wie ein Spielbrett-Modell)
  const hexPunkte = (k, dy = 0) => [0,1,2,3,4,5].map(n => { const a = Math.PI / 180 * (60 * n - 90); return (R * k * Math.cos(a)).toFixed(2) + "," + (R * k * Math.sin(a) + dy).toFixed(2); }).join(" ");
  const HEX_OBEN = hexPunkte(.95), HEX_SEITE = hexPunkte(.95, 3.4);
  const dunkler = (hex, f) => "#" + [1, 3, 5].map(k => Math.round(parseInt(hex.slice(k, k + 2), 16) * f).toString(16).padStart(2, "0")).join("");
  // Varianten je Feldart, fest pro Feld gewählt (kein Stempel-Muster)
  const VARIANTE = {w:["w", "w2", "w3"], d:["d", "d2"], l:["l", "l2"], g:["g", "g2"]};
  const variante = (art, i) => { const v = VARIANTE[art]; return v ? v[((i * 2654435761) >>> 0) % v.length] : art; };
  const HEX_GROSS = [0,1,2,3,4,5].map(k => { const a = Math.PI / 180 * (60 * k - 90); return (R * 1.08 * Math.cos(a)).toFixed(2) + "," + (R * 1.08 * Math.sin(a)).toFixed(2); }).join(" ");
  // Nadelbaum: drei Stufen, Licht von links oben, Schatten am Boden; Laubbaum: runde Krone
  const baum = (x, y, k = 1, dunkel = false) => {
    const [a1, a2, a3] = dunkel ? ["#1f4d24", "#2a6230", "#367a3a"] : ["#2d6a2c", "#3d8a3a", "#56a84c"];
    return `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="1.5" cy="8.6" rx="6.5" ry="1.8" fill="#0000002e"/>
      <rect x="-1.3" y="4.5" width="2.6" height="4.4" rx=".8" fill="#5e3f24"/>
      <path d="M0 -3 L7.6 5.6 H-7.6Z" fill="${a1}"/><path d="M0 -8.5 L6.2 1.6 H-6.2Z" fill="${a2}"/><path d="M0 -14 L4.6 -3 H-4.6Z" fill="${a3}"/>
      <path d="M0 -14 L-4.6 -3 H-1.6Z M0 -8.5 L-6.2 1.6 H-2.4Z M0 -3 L-7.6 5.6 H-3Z" fill="#ffffff1f"/>
      <path d="M0 -3 L7.6 5.6 H3Z" fill="#00000024"/>
      <path class="sd-schnee" d="M0 -14 L3 -7.2 Q1.4 -8.4 0 -7.4 Q-1.4 -8.4 -3 -7.2Z M-4 -1.6 L-6.2 1.6 Q-3 .2 0 1.2 Q3 .2 6.2 1.6 L4 -1.6Z"/></g>`;
  };
  const laubbaum = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="1.5" cy="8.4" rx="6.8" ry="1.8" fill="#0000002e"/>
      <path d="M-.9 8.4 V1.5 M.9 8.4 V1.5" stroke="#5e3f24" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="-3.6" cy="-1" r="4.6" fill="#4a8f3a"/><circle cx="3.4" cy="-1.6" r="4.8" fill="#3f7f33"/><circle cx="0" cy="-5.6" r="5.2" fill="#5aa547"/>
      <circle cx="-2.2" cy="-6.8" r="2.2" fill="#ffffff26"/><circle cx="4" cy="0" r="2.6" fill="#00000018"/>
      <path class="sd-schnee" d="M-5 -7.4 Q0 -12.6 5 -7.4 Q2.6 -8.6 0 -8 Q-2.6 -8.6 -5 -7.4Z"/></g>`;
  const busch = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="1" cy="3" rx="5" ry="1.4" fill="#0000002a"/>
      <circle cx="-2.4" cy="0" r="3" fill="#4a8f3a"/><circle cx="2" cy="-.6" r="3.2" fill="#5aa547"/><circle cx="1" cy="-2" r="1.4" fill="#ffffff22"/></g>`;
  const stein = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="2.4" rx="5" ry="1.3" fill="#00000026"/>
      <path d="M-4.6 2 L-3.6 -2.4 L0 -4 L3.8 -2.2 L4.6 2Z" fill="#9aa3a8"/><path d="M-3.6 -2.4 L0 -4 L.6 0 L-4.6 2Z" fill="#b8c0c4"/></g>`;
  const DEFS = `<defs>
    <symbol id="sd-w" viewBox="-24 -24 48 48"><g fill="#6aa94f"><path d="M-14 12 q2 -3 4 0Z"/><path d="M10 -12 q2 -3 4 0Z"/></g>
      ${baum(-10, 1, .95)}${laubbaum(9, -6, .95)}${baum(1, -11, .8)}${baum(6, 9, .9)}${laubbaum(-4, 12, .7)}</symbol>
    <symbol id="sd-w2" viewBox="-24 -24 48 48"><g fill="#6aa94f"><path d="M12 12 q2 -3 4 0Z"/></g>
      ${laubbaum(-9, -3, 1)}${laubbaum(8, -9, .9)}${baum(10, 7, .85)}${laubbaum(-2, 10, .8)}${busch(-14, 12, .8)}</symbol>
    <symbol id="sd-w3" viewBox="-24 -24 48 48">${baum(-9, -6, .95)}${baum(9, 1, .95)}${stein(-7, 11, .9)}${baum(1, 12, .75)}
      <g fill="#c9473f"><circle cx="13" cy="12" r="1.3"/></g><path d="M13 12.6 v1.4" stroke="#efe6d2" stroke-width=".9"/></symbol>
    <symbol id="sd-d2" viewBox="-24 -24 48 48">${baum(-12, -6, .95, true)}${baum(1, -12, 1, true)}${baum(12, -3, .9, true)}
      <g transform="translate(-2 9) rotate(-14)"><rect x="-9" y="-1.8" width="18" height="3.6" rx="1.8" fill="#6b4a2b"/><ellipse cx="9" cy="0" rx="1.4" ry="1.8" fill="#c9a06b"/><path d="M-6 -1.8 v-1.6 M2 -1.8 v-2" stroke="#4f7d3a" stroke-width="1"/></g>
      ${baum(-12, 12, .75, true)}${baum(13, 12, .8, true)}</symbol>
    <symbol id="sd-d" viewBox="-24 -24 48 48">${baum(-12, -5, .9, true)}${baum(0, -11, 1, true)}${baum(12, -4, .95, true)}
      ${baum(-7, 7, 1, true)}${baum(6, 8, .95, true)}${baum(-14, 13, .7, true)}${baum(14, 12, .75, true)}${baum(0, 16, .7, true)}</symbol>
    <symbol id="sd-g" viewBox="-24 -24 48 48"><g stroke="#6f9a43" stroke-width="1.4" stroke-linecap="round" fill="none">
      <path d="M-10 6 l-2 -5 M-10 6 l0 -6 M-10 6 l2 -5"/><path d="M7 -6 l-2 -5 M7 -6 l0 -6 M7 -6 l2 -5"/><path d="M4 12 l-2 -4 M4 12 l2 -4"/></g>
      <circle cx="-3" cy="-8" r="1.8" fill="#fff6c9"/><circle cx="12" cy="6" r="1.6" fill="#f3a7c0"/><circle cx="-12" cy="-4" r="1.5" fill="#fff6c9"/></symbol>
    <symbol id="sd-l" viewBox="-24 -24 48 48"><g fill="#c9b07a"><ellipse cx="2" cy="1" rx="13" ry="6" opacity=".5"/></g>
      <g><ellipse cx="-9" cy="5" rx="4.2" ry="2.6" fill="#7a5332"/><ellipse cx="-9" cy="4.2" rx="3.3" ry="1.8" fill="#e0bb84"/><ellipse cx="-9" cy="4.2" rx="1.8" ry=".9" fill="none" stroke="#b98a55" stroke-width=".5"/></g>
      <g><ellipse cx="9" cy="-6" rx="3.6" ry="2.2" fill="#7a5332"/><ellipse cx="9" cy="-6.7" rx="2.8" ry="1.5" fill="#e0bb84"/><ellipse cx="9" cy="-6.7" rx="1.4" ry=".7" fill="none" stroke="#b98a55" stroke-width=".5"/></g>
      <g stroke="#7fa047" stroke-width="1.2" stroke-linecap="round"><path d="M3 11 l-1.6 -3.4 M3 11 l0 -3.8 M3 11 l1.6 -3.4"/><path d="M-12 -7 l-1.2 -2.8 M-12 -7 l1.2 -2.8"/><path d="M14 6 l-1.2 -2.8 M14 6 l1.2 -2.8"/></g>
      <g fill="#a99c86"><ellipse cx="-2" cy="-10" rx="1.6" ry="1.1"/><ellipse cx="11" cy="12" rx="1.3" ry=".9"/></g></symbol>
    <symbol id="sd-l2" viewBox="-24 -24 48 48"><g fill="#c9b07a"><ellipse cx="-1" cy="2" rx="12" ry="5.5" opacity=".5"/></g>
      <g transform="translate(-7 -6)"><rect x="-5" y="0" width="10" height="2.6" rx="1.3" fill="#9c6b3e"/><rect x="-4" y="-2.4" width="9" height="2.6" rx="1.3" fill="#a57240"/>
        <ellipse cx="-5" cy="1.3" rx="1" ry="1.3" fill="#e0bb84"/><ellipse cx="-4" cy="-1.1" rx="1" ry="1.3" fill="#e0bb84"/></g>
      <g><ellipse cx="8" cy="6" rx="3.8" ry="2.3" fill="#7a5332"/><ellipse cx="8" cy="5.3" rx="3" ry="1.6" fill="#e0bb84"/></g>
      <g fill="#f3e17a"><circle cx="-10" cy="9" r="1.1"/><circle cx="-6" cy="11" r="1"/></g><g fill="#f3a7c0"><circle cx="12" cy="-8" r="1.1"/></g>
      <g stroke="#7fa047" stroke-width="1.1" stroke-linecap="round"><path d="M2 -10 l-1 -2.6 M2 -10 l1 -2.6"/><path d="M-1 12 l-1 -2.6 M-1 12 l1 -2.6"/></g></symbol>
    <symbol id="sd-g2" viewBox="-24 -24 48 48"><g stroke="#6f9a43" stroke-width="1.4" stroke-linecap="round" fill="none"><path d="M-12 -4 l-2 -5 M-12 -4 l0 -6 M-12 -4 l2 -5"/><path d="M9 10 l-2 -5 M9 10 l0 -6 M9 10 l2 -5"/></g>
      ${stein(6, -6, .8)}<g fill="#fff6c9"><circle cx="-4" cy="6" r="1.7"/><circle cx="-8" cy="10" r="1.4"/></g><g fill="#b58cd6"><circle cx="2" cy="10" r="1.5"/><circle cx="12" cy="1" r="1.3"/></g>
      <g fill="#f3a7c0"><circle cx="-2" cy="-10" r="1.4"/></g></symbol>
    <symbol id="sd-platz" viewBox="-24 -24 48 48"><ellipse cx="0" cy="2" rx="17" ry="9" fill="#c7a76e" opacity=".55"/>
      <g stroke="#8fa552" stroke-width="1.1" stroke-linecap="round"><path d="M-16 8 l-1 -2.6 M-16 8 l1 -2.6"/><path d="M16 -6 l-1 -2.6 M16 -6 l1 -2.6"/></g></symbol>
    <symbol id="sd-b" viewBox="-24 -24 48 48"><ellipse cx="0" cy="0" rx="16" ry="12" fill="#4a98cc" opacity=".55"/>
      <g fill="none" stroke="#e8f6ff" stroke-linecap="round" opacity=".8"><path d="M-12 12 q2.5 -2.2 5 0" stroke-width="1.2"/></g>
      <g stroke="#4f7d3a" stroke-width="1.2" stroke-linecap="round"><path d="M15 9 v-6 M17 10 v-4.5 M13 10 v-3.6"/></g>
      <g fill="#7a5332"><ellipse cx="15" cy="2.6" rx=".9" ry="2"/></g></symbol>
    <symbol id="sd-f" viewBox="-24 -24 48 48"><path d="M-18 12 L-6 -10 L1 1 L7 -6 L18 12Z" fill="#7d878d"/>
      <path d="M-6 -10 L-2 -3 L-5 -4 L-8 -2 L-10 -3Z" fill="#fff"/><path d="M7 -6 L10 -1 L7 -2 L4 0Z" fill="#fff"/><path d="M-6 -10 L1 1 L-3 12 H-18Z" fill="#00000014"/></symbol>
    <symbol id="sd-feuer" viewBox="-24 -24 48 48"><g fill="#8d969b" stroke="#5e676c" stroke-width=".8">
      <circle cx="-8" cy="7" r="3"/><circle cx="-2" cy="10" r="3"/><circle cx="5" cy="10" r="3"/><circle cx="10" cy="5" r="2.8"/><circle cx="-10" cy="1" r="2.6"/></g>
      <path d="M-6 6 L6 2 M-5 2 L7 7" stroke="#6b4a2b" stroke-width="2.4" stroke-linecap="round"/>
      </symbol>
    <symbol id="sd-nachbar" viewBox="-24 -24 48 48"><use href="#sd-huette" x="-22" y="-20" width="30" height="30"/><use href="#sd-huette" x="-6" y="-12" width="30" height="30"/>
      <path d="M-14 12 h28" stroke="#8a6a44" stroke-width="1.6" stroke-linecap="round"/><path d="M-12 9 v5 M-4 9 v5 M4 9 v5 M12 9 v5" stroke="#8a6a44" stroke-width="1.4"/>
      <path d="M15 -16 v14" stroke="#5b4630" stroke-width="1.2"/><path d="M15 -16 l7 2.5 l-7 2.5z" fill="#d2483f"/></symbol>
    <symbol id="sd-huette" viewBox="-24 -24 48 48"><ellipse cx="0" cy="11.5" rx="15" ry="3" fill="#0000002e"/>
      <path d="M-11 -1 H11 V11 H-11Z" fill="#b98557"/>
      <g stroke="#946338" stroke-width=".9" fill="none"><path d="M-11 3 q2.75 -1.6 5.5 0 t5.5 0 t5.5 0 t5.5 0"/><path d="M-11 7 q2.75 -1.6 5.5 0 t5.5 0 t5.5 0 t5.5 0"/></g>
      <path d="M-11 -1 V11 M11 -1 V11 M-3.5 -1 V11 M3.5 -1 V11" stroke="#7a5332" stroke-width="1.3"/>
      <path d="M-15 1 L0 -16 L15 1Z" fill="#d9b25c"/><path d="M-15 1 L0 -16 L0 1Z" fill="#c79d48"/>
      <g stroke="#a98236" stroke-width=".8" stroke-linecap="round"><path d="M-11 -2 l3 -4 M-6 -2 l3 -6 M-1 -2 l1.5 -8 M4 -2 l-2 -7 M9 -2 l-3 -5"/></g>
      <path d="M-15 1 L0 -16 L15 1" fill="none" stroke="#9c7a2e" stroke-width="1.2" stroke-linejoin="round"/>
      <path class="sd-schnee" d="M-9 -6 L0 -16 L9 -6 Q6 -7.6 3 -6.6 Q0 -8 -3 -6.6 Q-6 -7.6 -9 -6Z"/>
      <path d="M-2.6 11 V5 Q0 2.6 2.6 5 V11Z" fill="#4a2f17"/></symbol>
    <symbol id="sd-brunnen" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="13" ry="3" fill="#0002"/>
      <!-- Jungsteinzeit: Schacht mit Holzkasten aus überkreuzten Stämmen, Seil an einer Querstange auf zwei Astgabeln -->
      <path d="M-12 0 L0 -6 L12 0 L0 6Z" fill="#3d86b8" stroke="#6b4a2a" stroke-width="2.2"/>
      <path d="M-12 0 V8 L0 14 V6Z" fill="#9a6a3c"/><path d="M12 0 V8 L0 14 V6Z" fill="#7d532d"/>
      <g stroke="#5c3b1e" stroke-width="1" fill="none"><path d="M-12 3 L0 9 L12 3"/><path d="M-12 6 L0 12 L12 6"/></g>
      <path d="M-13 -1 L-15 -2 M13 -1 L15 -2 M-1 7 L1 8" stroke="#6b4a2a" stroke-width="2" stroke-linecap="round"/>
      <path d="M-10 2 V-14 M10 2 V-14" stroke="#7a5532" stroke-width="2"/><path d="M-10 -14 l-2 -3 M-10 -14 l2 -3 M10 -14 l-2 -3 M10 -14 l2 -3" stroke="#7a5532" stroke-width="1.4"/>
      <path d="M-12 -15 H12" stroke="#8a6038" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M0 -15 V-6" stroke="#5a3a1c" stroke-width="1"/><path d="M-3 -7 h6 l-1 5 h-4Z" fill="#c8a06a" stroke="#7a5532" stroke-width=".8"/></symbol>
    <symbol id="sd-feld" viewBox="-24 -24 48 48"><ellipse cx="0" cy="11" rx="18" ry="3.4" fill="#0000001f"/>
      <path d="M-19 0 L-2 -12 L19 0 L2 12Z" fill="#9c6b3e"/>
      <g fill="#e3b94f">${[0, 1, 2, 3, 4].map(k => `<path d="M${-15 + k * 4.2} ${2.4 - k * 3} L${-12.6 + k * 4.2} ${0.7 - k * 3} L${3.8 + k * 4.2} ${10.9 - k * 3} L${1.4 + k * 4.2} ${12.6 - k * 3}Z"/>`).join("")}</g>
      <g fill="#f4d675">${[0, 1, 2, 3, 4].map(k => [0, 1, 2, 3].map(j => `<ellipse cx="${-12.4 + k * 4.2 + j * 4.2}" cy="${1.6 - k * 3 + j * 2.6}" rx=".9" ry="1.9" transform="rotate(-30 ${-12.4 + k * 4.2 + j * 4.2} ${1.6 - k * 3 + j * 2.6})"/>`).join("")).join("")}</g>
      <g transform="translate(13 7)"><path d="M-3 4 L0 -5 L3 4Z" fill="#d8a93e"/><path d="M-2.4 0 H2.4" stroke="#8a5a1c" stroke-width="1"/><path d="M0 -5 l-1.6 -2 M0 -5 l1.6 -2 M0 -5 v-2.4" stroke="#d8a93e" stroke-width=".9" stroke-linecap="round"/></g></symbol>
    <symbol id="sd-holzfaeller" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="14" ry="3" fill="#0002"/>
      <rect x="-12" y="-2" width="13" height="12" rx="1.5" fill="#9c6b3e"/><path d="M-14 -1 L-5.5 -11 L3 -1Z" fill="#7a5532"/>
      <g fill="#a57240" stroke="#6b4a2b" stroke-width=".8"><circle cx="7" cy="9" r="3"/><circle cx="12" cy="9" r="3"/><circle cx="9.5" cy="4.5" r="3"/></g>
      <g fill="#e3c08d"><circle cx="7" cy="9" r="1.2"/><circle cx="12" cy="9" r="1.2"/><circle cx="9.5" cy="4.5" r="1.2"/></g>
      <path d="M8 -12 L14 -2" stroke="#6b4a2b" stroke-width="1.8" stroke-linecap="round"/><path d="M6 -13 Q10 -16 12 -11 L9 -9Z" fill="#b9c2c7"/></symbol>
"    <symbol id="sd-e" viewBox="-24 -24 48 48"><path d="M-18 12 L-6 -10 L1 1 L7 -6 L18 12Z" fill="#7d878d"/>
      <path d="M-6 -10 L-2 -3 L-5 -4 L-8 -2 L-10 -3Z" fill="#fff"/><path d="M-6 -10 L1 1 L-3 12 H-18Z" fill="#00000014"/>
      <g fill="#2fae74" stroke="#145c3c" stroke-width=".7"><path d="M-6 4 l3 -2 l2 3 l-3 2Z"/><path d="M4 6 l3 -3 l3 2 l-2 3Z"/><path d="M-1 9 l2 -2 l2 2 l-2 1Z"/><path d="M8 -1 l2 -2 l2 2 l-2 2Z"/></g>
      <g fill="#7be0b0"><circle cx="-4" cy="3" r=".7"/><circle cx="6" cy="5" r=".7"/></g></symbol>
    <symbol id="sd-mine" viewBox="-24 -24 48 48"><path d="M-19 12 L-7 -11 L0 -1 L7 -9 L19 12Z" fill="#8a9398"/><path d="M-7 -11 L0 -1 L-4 12 H-19Z" fill="#ffffff14"/>
      <g fill="#2fae74" stroke="#145c3c" stroke-width=".5"><path d="M-13 4 l2 -1.6 l1.6 2 l-2 1.4Z"/><path d="M12 6 l2 -1.6 l1.8 1.6 l-2 1.6Z"/></g>
      <path d="M-9 12 V0 Q0 -7 9 0 V12Z" fill="#1f1b18"/>
      <path d="M-10 12 V-1 M10 12 V-1" stroke="#7a5532" stroke-width="2.6" stroke-linecap="round"/><path d="M-12 -2 H12" stroke="#8a6038" stroke-width="2.8" stroke-linecap="round"/>
      <g stroke="#9aa3a8" stroke-width="1"><path d="M-6 12 L-3 5 M6 12 L3 5"/><path d="M-5.2 10 H5.2 M-4.2 7.6 H4.2" stroke-width=".7"/></g>
      <g transform="translate(0 6)"><path d="M-4.6 -2.2 H4.6 L3.6 2 H-3.6Z" fill="#6b4a2b"/><g fill="#2fae74"><circle cx="-2" cy="-2.4" r="1.6"/><circle cx="1" cy="-3" r="1.7"/><circle cx="3" cy="-2.2" r="1.2"/></g>
        <circle cx="-2.4" cy="2.6" r="1.1" fill="#3d3a36"/><circle cx="2.4" cy="2.6" r="1.1" fill="#3d3a36"/></g>
      <g transform="translate(11.5 -4)"><path d="M0 0 v3" stroke="#5a3a1c" stroke-width=".8"/><rect x="-1.4" y="3" width="2.8" height="3.4" rx=".6" fill="#f5c04a" stroke="#6b4a2b" stroke-width=".5"/></g></symbol>
    <symbol id="sd-ofen" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="12" ry="3" fill="#0002"/>
      <path d="M-10 11 Q-11 -4 -4 -10 H4 Q11 -4 10 11Z" fill="#b5683a"/><path d="M-4 -10 H4 V-15 H-4Z" fill="#8c4f2b"/>
      <path d="M-4 11 V4 Q0 0 4 4 V11Z" fill="#3a1d10"/><path class="sd-glut" d="M-3 11 V6 Q0 3 3 6 V11Z" fill="#ff9f3a"/>
      <path d="M-8 2 Q0 -2 8 2" stroke="#8c4f2b" stroke-width="1" fill="none"/><path d="M-2 -16 q-2 -3 1 -6 M2 -16 q2 -3 -1 -6" stroke="#ffffff66" stroke-width="1.2" fill="none"/></symbol>
    <!-- Eisenzeit: Erzgrube (Gruben mit rotem Erz, Korb), Köhlerei (rauchender Meiler, Holzstapel), Rennofen (Lehmschacht
         mit Luppe), Schmiede (Dach, Amboss, Esse), keltisches Pfostenhaus, Bohnerz-Körner auf dem Feld -->
    <symbol id="sd-grube" viewBox="-24 -24 48 48"><ellipse cx="0" cy="11" rx="16" ry="3.4" fill="#0002"/>
      <ellipse cx="-6" cy="3" rx="9" ry="4.5" fill="#7a3b1e"/><ellipse cx="-6" cy="3" rx="6.5" ry="3" fill="#4a2312"/>
      <ellipse cx="8" cy="7" rx="7" ry="3.6" fill="#7a3b1e"/><ellipse cx="8" cy="7" rx="4.6" ry="2.3" fill="#4a2312"/>
      <g fill="#b0502a"><circle cx="-12" cy="-3" r="1.6"/><circle cx="-9" cy="-5" r="1.3"/><circle cx="-5" cy="-4" r="1.5"/><circle cx="13" cy="1" r="1.4"/></g>
      <path d="M7 -10 h8 l-1 7 h-6Z" fill="#c8a06a" stroke="#7a5532" stroke-width=".8"/><g fill="#b0502a"><circle cx="9.5" cy="-9.5" r="1.2"/><circle cx="12" cy="-10" r="1.2"/></g>
      <path d="M-16 -12 L-4 -2" stroke="#7a5532" stroke-width="1.8" stroke-linecap="round"/><path d="M-6 -4 l3 -2 l1 3Z" fill="#8a8f93"/></symbol>
    <symbol id="sd-koehler" viewBox="-24 -24 48 48"><ellipse cx="0" cy="11" rx="16" ry="3.4" fill="#0002"/>
      <path d="M-14 10 Q-14 -8 0 -9 Q14 -8 14 10Z" fill="#4e3b2a"/><path d="M-10 8 Q-10 -4 0 -5 Q10 -4 10 8" fill="none" stroke="#6b5440" stroke-width="1.2"/>
      <path d="M-3 -9 h6 v3 h-6Z" fill="#2a1d14"/><path class="sd-glut" d="M-2 -8 h4 v1.5 h-4Z" fill="#ff8a2e"/>
      <g fill="#eef2f4"><circle cx="1" cy="-13" r="2.6" opacity=".85"/><circle cx="3" cy="-17" r="3.2" opacity=".6"/><circle cx="0" cy="-21" r="3.4" opacity=".4"/></g>
      <g fill="#a57240"><rect x="12" y="4" width="10" height="2.6" rx="1.3"/><rect x="13" y="1" width="9" height="2.6" rx="1.3"/><rect x="14" y="-2" width="7" height="2.6" rx="1.3"/></g></symbol>
    <symbol id="sd-rennofen" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="12" ry="3" fill="#0002"/>
      <path d="M-8 11 L-6 -12 H6 L8 11Z" fill="#a8613a"/><path d="M-6 -12 H6" stroke="#7d4424" stroke-width="2.5"/>
      <path d="M-4 11 V4 Q0 1 4 4 V11Z" fill="#2a1408"/><path class="sd-glut" d="M-3 11 V6 Q0 4 3 6 V11Z" fill="#ff8a2e"/>
      <ellipse cx="-14" cy="9" rx="5" ry="3" fill="#5d6469"/><path d="M-17 8 q3 -2 6 0" stroke="#9aa3a8" stroke-width="1" fill="none"/>
      <path d="M8 4 L16 1 L18 6 L10 8Z" fill="#8a6038"/><path d="M-1 -14 q-2 -3 1 -6 M2 -14 q2 -3 -1 -6" stroke="#ffffff66" stroke-width="1.2" fill="none"/></symbol>
    <symbol id="sd-schmiede" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="16" ry="3" fill="#0002"/>
      <path d="M-14 -2 V11 M14 -2 V11" stroke="#6b4a2b" stroke-width="2"/><path d="M-18 -1 L0 -13 L18 -1 L15 1 L0 -9 L-15 1Z" fill="#c9a24a"/>
      <rect x="-12" y="3" width="9" height="8" rx="1" fill="#8a8f93"/><path class="sd-glut" d="M-10 5 h5 v3 h-5Z" fill="#ff8a2e"/>
      <path d="M2 4 h10 l-2 2 h-2 v4 h-4 v-4 h-2Z" fill="#3c4246"/><path d="M7 -1 l4 4" stroke="#7a5532" stroke-width="1.6"/><rect x="9" y="-3" width="4" height="2.5" fill="#5d6469" transform="rotate(45 11 -2)"/></symbol>
    <symbol id="sd-keltenhaus" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="17" ry="3.4" fill="#0002"/>
      <path d="M-13 11 V1 H13 V11Z" fill="#c9b08a"/><path d="M-13 1 V11 M-6 1 V11 M6 1 V11 M13 1 V11" stroke="#7a5532" stroke-width="1.6"/>
      <path d="M-18 3 L0 -18 L18 3 L13 3 L0 -12 L-13 3Z" fill="#c9a24a"/><path d="M-16 2 L0 -16 L16 2" stroke="#a8842e" stroke-width="1" fill="none"/>
      <rect x="-2.5" y="4" width="5" height="7" fill="#3d2614"/><path d="M-1 -19 V-15" stroke="#7a5532" stroke-width="1.4"/></symbol>
    <symbol id="sd-bohnerz" viewBox="-24 -24 48 48"><g fill="#b0502a" stroke="#6e2a12" stroke-width=".6">
      <circle cx="-9" cy="6" r="2.3"/><circle cx="-5" cy="9" r="1.8"/><circle cx="-12" cy="10" r="1.6"/><circle cx="7" cy="8" r="2.1"/><circle cx="11" cy="5" r="1.6"/><circle cx="3" cy="11" r="1.5"/></g></symbol>
    <!-- Industrialisierung (um 1850): Wasserrad, Spinnerei mit Kamin, Kontor, Bahnhof mit Lok, Dampfmaschine, Schule, Arbeiterhaus -->
    <symbol id="sd-wasserrad" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="14" ry="3" fill="#0002"/>
      <path d="M2 11 V-4 H16 V11Z" fill="#c9b08a"/><path d="M0 -3 L9 -11 L18 -3Z" fill="#8a5a3a"/>
      <circle cx="-6" cy="2" r="10" fill="none" stroke="#7a5532" stroke-width="2.6"/><circle cx="-6" cy="2" r="2.4" fill="#5a3a1c"/>
      <g stroke="#7a5532" stroke-width="1.6">${[0, 1, 2, 3, 4, 5].map(k => `<path d="M-6 2 L${(-6 + 10 * Math.cos(k * Math.PI / 3)).toFixed(1)} ${(2 + 10 * Math.sin(k * Math.PI / 3)).toFixed(1)}"/>`).join("")}</g>
      <path d="M-16 9 Q-6 13 4 9" stroke="#5aa9d9" stroke-width="2.4" fill="none"/></symbol>
    <symbol id="sd-spinnerei" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="18" ry="3.2" fill="#0002"/>
      <path d="M-17 11 V-3 H13 V11Z" fill="#d9cdb4"/><path d="M-19 -2 L-2 -10 L15 -2Z" fill="#8f4a36"/>
      <g fill="#46606b">${[-14, -8, -2, 4, 10].map(x => `<rect x="${x}" y="0" width="3.6" height="4"/><rect x="${x}" y="6" width="3.6" height="4"/>`).join("")}</g>
      <rect x="14" y="-16" width="4" height="27" fill="#9c5a42"/><g fill="#d0d6da"><circle cx="16" cy="-19" r="2.4" opacity=".8"/><circle cx="18" cy="-23" r="3" opacity=".55"/></g></symbol>
    <symbol id="sd-kontor" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="16" ry="3" fill="#0002"/>
      <path d="M-12 11 V-4 H12 V11Z" fill="#e3d8be"/><path d="M-14 -3 L0 -12 L14 -3Z" fill="#7d4a36"/>
      <rect x="-3" y="3" width="6" height="8" fill="#5a3a1c"/><rect x="-10" y="0" width="4" height="4" fill="#46606b"/><rect x="6" y="0" width="4" height="4" fill="#46606b"/>
      <g fill="#f4efe2" stroke="#c9b89a" stroke-width=".8"><rect x="-19" y="5" width="7" height="6" rx="1.5"/><rect x="-17" y="0" width="6" height="5" rx="1.5"/></g>
      <rect x="13" y="6" width="7" height="5" fill="#a57240"/></symbol>
    <symbol id="sd-bahnhof" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="18" ry="3" fill="#0002"/>
      <path d="M-20 10 H20 M-20 13 H20" stroke="#5d6469" stroke-width="1.4"/><g stroke="#7a5532" stroke-width="1.6">${[-17, -11, -5, 1, 7, 13, 19].map(x => `<path d="M${x} 9 V14"/>`).join("")}</g>
      <path d="M-16 6 V-6 H2 V6Z" fill="#e3d8be"/><path d="M-18 -5 L-7 -13 L4 -5Z" fill="#8f4a36"/><rect x="-10" y="-1" width="5" height="7" fill="#5a3a1c"/>
      <rect x="5" y="0" width="11" height="7" rx="1" fill="#3b3f46"/><rect x="13" y="-4" width="5" height="11" rx="1" fill="#5d6469"/><rect x="7" y="-4" width="2.5" height="4" fill="#3b3f46"/>
      <circle cx="8" cy="9" r="2" fill="#c9473f"/><circle cx="15" cy="9" r="2" fill="#c9473f"/><circle cx="8" cy="-7" r="2" fill="#dfe6ea"/></symbol>
    <symbol id="sd-dampf" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="15" ry="3" fill="#0002"/>
      <path d="M-13 11 V-1 H9 V11Z" fill="#b9a48a"/><path d="M-15 0 L-2 -7 L11 0Z" fill="#6b5a4a"/>
      <rect x="-9" y="3" width="10" height="7" rx="3.5" fill="#3b3f46"/><circle class="sd-glut" cx="-4" cy="7" r="1.6" fill="#ff8a2e"/>
      <rect x="4" y="-17" width="4" height="18" fill="#3b3f46"/><g fill="#d0d6da"><circle cx="6" cy="-20" r="2.6" opacity=".85"/><circle cx="8" cy="-24" r="3.2" opacity=".55"/></g>
      <g fill="#2b2b2b"><path d="M11 11 L13 6 L18 6 L20 11Z"/></g></symbol>
    <symbol id="sd-schule" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="16" ry="3" fill="#0002"/>
      <path d="M-14 11 V-2 H14 V11Z" fill="#efe6d0"/><path d="M-16 -1 L0 -10 L16 -1Z" fill="#8f4a36"/>
      <rect x="-3" y="-17" width="6" height="8" fill="#efe6d0"/><path d="M-4 -16 L0 -20 L4 -16Z" fill="#8f4a36"/><circle cx="0" cy="-13" r="1.6" fill="#c9a24a"/>
      <g fill="#46606b"><rect x="-11" y="1" width="4" height="4"/><rect x="7" y="1" width="4" height="4"/></g><rect x="-2.5" y="4" width="5" height="7" fill="#5a3a1c"/></symbol>
    <symbol id="sd-arbeiterhaus" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="16" ry="3.2" fill="#0002"/>
      <path d="M-13 11 V-6 H13 V11Z" fill="#e0d2b4"/><path d="M-15 -5 L0 -15 L15 -5Z" fill="#8f4a36"/>
      <g fill="#46606b">${[-10, -3, 4].map(x => `<rect x="${x}" y="-3" width="4" height="4"/><rect x="${x}" y="3" width="4" height="4"/>`).join("")}</g><rect x="9" y="3" width="3.6" height="8" fill="#5a3a1c"/>
      <rect x="7" y="-15" width="3" height="5" fill="#7d4a36"/></symbol>
    <symbol id="sd-hd-wolke" viewBox="-12 -8 24 16"><path d="M-8 6 h16 a5 5 0 0 0 0 -10 a6 6 0 0 0 -10 -2 a4.5 4.5 0 0 0 -6 6 a3 3 0 0 0 0 6z" fill="#ffffff" stroke="#5d7f95" stroke-width="1.4"/></symbol>
    <symbol id="sd-hd-fuss" viewBox="-24 -24 48 48"><ellipse cx="0" cy="18" rx="12" ry="3" fill="#0003"/>
      <rect x="-13" y="-10" width="12" height="16" rx="2" fill="#8a5a32" stroke="#3a2412" stroke-width="1.5"/><path d="M-13 -4 h12 M-13 1 h12" stroke="#5c3a1d" stroke-width="1.2"/>
      <path d="M-2 18 l2 -12 l2 12" stroke="#3a2412" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="-4" y="-8" width="10" height="15" rx="4" fill="#b5703c" stroke="#3a2412" stroke-width="1.5"/>
      <circle cx="1" cy="-13" r="5" fill="#e7b48a" stroke="#3a2412" stroke-width="1.5"/><path d="M10 -14 v32" stroke="#6b4a2a" stroke-width="2.2" stroke-linecap="round"/></symbol>
    <symbol id="sd-hd-ochsen" viewBox="-24 -24 48 48"><ellipse cx="0" cy="17" rx="20" ry="3" fill="#0003"/>
      <rect x="-21" y="-6" width="16" height="11" rx="2" fill="#a0703f" stroke="#3a2412" stroke-width="1.5"/><circle cx="-13" cy="9" r="6" fill="#7b5132" stroke="#3a2412" stroke-width="1.5"/><circle cx="-13" cy="9" r="1.6" fill="#3a2412"/>
      <path d="M-5 0 h6" stroke="#3a2412" stroke-width="2"/><ellipse cx="9" cy="2" rx="9" ry="6" fill="#d9cbb3" stroke="#3a2412" stroke-width="1.5"/>
      <path d="M3 7 v9 M7 7 v9 M12 7 v9 M16 7 v9" stroke="#3a2412" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="19" cy="-2" rx="4.5" ry="4" fill="#d9cbb3" stroke="#3a2412" stroke-width="1.5"/>
      <path d="M16 -6 q-3 -5 1 -6 M22 -6 q3 -5 -1 -6" stroke="#f5e6c8" stroke-width="1.8" fill="none"/></symbol>
    <symbol id="sd-hd-boot" viewBox="-24 -24 48 48"><path d="M-22 6 q22 14 44 0 z" fill="#6b4a2a" stroke="#2c1b0c" stroke-width="1.6"/>
      <path d="M-20 6 h40" stroke="#2c1b0c" stroke-width="1.4"/><rect x="-14" y="-4" width="10" height="10" rx="2" fill="#8394a7" stroke="#2c1b0c" stroke-width="1.3"/>
      <rect x="2" y="-9" width="8" height="14" rx="3" fill="#b5703c" stroke="#2c1b0c" stroke-width="1.4"/><circle cx="6" cy="-13" r="4.5" fill="#e7b48a" stroke="#2c1b0c" stroke-width="1.4"/>
      <path d="M12 -8 l8 18" stroke="#6b4a2a" stroke-width="2.4" stroke-linecap="round"/><path d="M-22 12 q6 -3 12 0 q6 3 12 0 q6 -3 12 0 q6 3 10 0" stroke="#8fd0f0" stroke-width="2" fill="none"/></symbol>
    <symbol id="sd-hd-pferd" viewBox="-24 -24 48 48"><ellipse cx="0" cy="17" rx="21" ry="3" fill="#0003"/>
      <rect x="-22" y="-7" width="15" height="10" rx="2" fill="#a0703f" stroke="#3a2412" stroke-width="1.5"/>
      <g stroke="#3a2412" stroke-width="1.3" fill="none"><circle cx="-14" cy="8" r="6.5" fill="#e3c9a0"/><path d="M-14 1.5 v13 M-20.5 8 h13 M-18.6 3.4 l9.2 9.2 M-18.6 12.6 l9.2 -9.2"/></g>
      <path d="M-7 -2 h7" stroke="#3a2412" stroke-width="2"/><ellipse cx="8" cy="0" rx="9" ry="5.5" fill="#8a5a32" stroke="#3a2412" stroke-width="1.5"/>
      <path d="M2 5 v11 M6 5 v11 M11 5 v11 M15 5 v11" stroke="#3a2412" stroke-width="2.2" stroke-linecap="round"/><path d="M14 -3 l6 -9 l3 1 l-2 9 z" fill="#8a5a32" stroke="#3a2412" stroke-width="1.5"/><path d="M15 -6 l4 -6" stroke="#2c1b0c" stroke-width="2"/></symbol>
    <symbol id="sd-hd-plan" viewBox="-24 -24 48 48"><ellipse cx="0" cy="17" rx="22" ry="3" fill="#0003"/>
      <path d="M-23 0 v-8 q8 -12 16 0 v8 z" fill="#f3ead8" stroke="#3a2412" stroke-width="1.5"/><rect x="-23" y="0" width="16" height="5" fill="#8a5a32" stroke="#3a2412" stroke-width="1.4"/>
      <g stroke="#3a2412" stroke-width="1.2" fill="none"><circle cx="-19" cy="10" r="5" fill="#e3c9a0"/><circle cx="-10" cy="10" r="5" fill="#e3c9a0"/><path d="M-19 5 v10 M-24 10 h10 M-10 5 v10 M-15 10 h10"/></g>
      <path d="M-7 1 h6" stroke="#3a2412" stroke-width="2"/><ellipse cx="7" cy="1" rx="8" ry="5" fill="#5c3a1d" stroke="#2c1b0c" stroke-width="1.4"/><ellipse cx="9" cy="-2" rx="7" ry="4" fill="#8a5a32" stroke="#2c1b0c" stroke-width="1.2"/>
      <path d="M1 5 v11 M5 5 v11 M10 5 v11 M14 5 v11" stroke="#2c1b0c" stroke-width="2" stroke-linecap="round"/><path d="M14 -4 l6 -8 l3 1 l-2 8 z" fill="#8a5a32" stroke="#2c1b0c" stroke-width="1.4"/></symbol>
    <symbol id="sd-hd-zug" viewBox="-24 -24 48 48"><path d="M-24 16 h48" stroke="#6b5a48" stroke-width="2.5"/>
      <rect x="-23" y="-6" width="15" height="14" rx="2" fill="#f3ead8" stroke="#2c2c2c" stroke-width="1.5"/><path d="M-23 -1 h15" stroke="#c9b99d" stroke-width="1.5"/>
      <path d="M-8 4 h3" stroke="#2c2c2c" stroke-width="2"/><rect x="-5" y="-2" width="18" height="10" rx="3" fill="#2f3b44" stroke="#111" stroke-width="1.5"/><rect x="10" y="-10" width="11" height="18" rx="2" fill="#7a2f2a" stroke="#111" stroke-width="1.5"/>
      <rect x="1" y="-12" width="5" height="10" fill="#2f3b44" stroke="#111" stroke-width="1.3"/><circle cx="3" cy="-17" r="3.5" fill="#d9d9d9" opacity=".8"/>
      <g fill="#b23a2e" stroke="#111" stroke-width="1.2"><circle cx="-19" cy="11" r="3.5"/><circle cx="-12" cy="11" r="3.5"/><circle cx="0" cy="11" r="4"/><circle cx="9" cy="11" r="4"/><circle cx="17" cy="11" r="3.5"/></g></symbol>
    <symbol id="sd-handel" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="16" ry="3" fill="#0000002e"/>
      <path d="M-12 -3 V11 M12 -3 V11" stroke="#6b4a2b" stroke-width="2"/>
      <path d="M-15 -3 L-11 -11 H11 L15 -3Z" fill="#e8e1cf"/><g fill="#c9473f"><path d="M-11 -11 H-6.6 L-8.6 -3 H-15Z"/><path d="M-2.2 -11 H2.2 L2.2 -3 H-2.2Z"/><path d="M6.6 -11 H11 L15 -3 H8.6Z"/></g>
      <path d="M-15 -3 q1.9 2 3.75 0 t3.75 0 t3.75 0 t3.75 0 t3.75 0 t3.75 0 t3.75 0 t3.75 0" fill="#c9473f"/>
      <rect x="-11" y="4" width="22" height="3.6" rx="1" fill="#a57240"/><rect x="-11" y="7.6" width="22" height="3.4" fill="#8a6038"/>
      <g transform="translate(-6 2.4)"><path d="M-3 1.6 L-2 -.6 H2 L3 1.6Z" fill="#cc7a45"/><path d="M-2 -.6 H2 L1.4 -1.8 H-1.4Z" fill="#e59a63"/></g>
      <g transform="translate(0 2.4)"><path d="M-3 1.6 L-2 -.6 H2 L3 1.6Z" fill="#9aa4ab"/><path d="M-2 -.6 H2 L1.4 -1.8 H-1.4Z" fill="#c6ced3"/></g>
      <g transform="translate(6.6 1.4)"><path d="M-2.6 2.6 Q-3 -1 0 -2.4 Q3 -1 2.6 2.6Z" fill="#d6b45a"/><path d="M-1 -2.2 q1 -1.4 2 0" stroke="#8a6038" stroke-width=".7" fill="none"/></g></symbol>
    <symbol id="sd-jaeger" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="15" ry="3" fill="#0000002e"/>
      <path d="M-14 11 L-4 -10 L6 11Z" fill="#8a6038"/><path d="M-4 -10 L6 11 H0Z" fill="#6b4a2b"/>
      <g stroke="#5a3a1c" stroke-width=".8"><path d="M-11 5 L-1 5 M-9 0 L-2 0"/></g><path d="M-7 11 L-4 3 L-1 11Z" fill="#3a2614"/>
      <path d="M-4 -10 L-7 -15 M-4 -10 L-1 -15" stroke="#6b4a2b" stroke-width="1.4" stroke-linecap="round"/>
      <g transform="translate(10 -1)"><path d="M-2 -9 V9" stroke="#7a5532" stroke-width="1.6"/><path d="M-2 -6 L6 -6 L6 6 L-2 6Z" fill="#c9a06b" stroke="#8a6038" stroke-width=".7"/>
        <path d="M0 -4 h4 M0 0 h4 M0 4 h3" stroke="#a5784a" stroke-width=".6"/></g>
      <g transform="translate(-14 -2) rotate(-12)"><path d="M0 -9 Q6 0 0 9" fill="none" stroke="#7a5532" stroke-width="1.6"/><path d="M0 -9 V9" stroke="#efe6d2" stroke-width=".6"/></g></symbol>
    <symbol id="sd-wild-reh" viewBox="-14 -14 28 28"><ellipse cx="0" cy="2" rx="7.5" ry="4" fill="#a86b3c"/><path d="M-5 5 v7 M-2 5 v7 M3 5 v7 M6 5 v7" stroke="#6b4a2b" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M5 0 Q8 -6 9 -8" stroke="#a86b3c" stroke-width="3" stroke-linecap="round"/><ellipse cx="9.5" cy="-8.5" rx="3" ry="2.2" fill="#a86b3c"/>
      <path d="M8 -10 l-1 -4 M10 -10 l1 -4 M7.5 -12.5 l-2 -1 M11.5 -12.5 l2 -1" stroke="#6b4a2b" stroke-width="1" stroke-linecap="round"/><circle cx="10.4" cy="-9" r=".6" fill="#222"/>
      <ellipse cx="-6" cy="1" rx="2" ry="1.5" fill="#f3e6cf"/></symbol>
    <symbol id="sd-wild-wildschwein" viewBox="-14 -14 28 28"><ellipse cx="-1" cy="2" rx="8.5" ry="5.5" fill="#4a3a30"/><path d="M-6 6 v5 M-2 7 v4 M2 7 v4 M5 6 v5" stroke="#2e241d" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M6 -1 L12 1 L12 4 L6 5Z" fill="#5a483c"/><ellipse cx="12" cy="2.5" rx="1.3" ry="1.6" fill="#c99"/><path d="M9.5 4 q2 1 2.5 -1" stroke="#fff" stroke-width="1" fill="none"/>
      <path d="M3 -4 l1 -3 l2 2.5Z" fill="#4a3a30"/><circle cx="8" cy="0" r=".7" fill="#111"/><path d="M-7 -2 q-4 -2 -3 2" stroke="#4a3a30" stroke-width="1" fill="none"/></symbol>
    <symbol id="sd-wild-steinbock" viewBox="-14 -14 28 28"><ellipse cx="0" cy="3" rx="7" ry="4" fill="#9a8a74"/><path d="M-4 6 v6 M-1 6 v6 M3 6 v6 M5.5 6 v6" stroke="#5e5446" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M5 1 Q7 -4 8 -6" stroke="#9a8a74" stroke-width="3" stroke-linecap="round"/><ellipse cx="8.5" cy="-6.5" rx="2.6" ry="2" fill="#9a8a74"/>
      <path d="M7.5 -8 Q2 -16 -4 -10" fill="none" stroke="#5e5446" stroke-width="1.8" stroke-linecap="round"/><path d="M9 -8 Q5 -15 0 -11" fill="none" stroke="#6f6454" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M10 -5 l1 3" stroke="#5e5446" stroke-width="1"/><circle cx="9.3" cy="-7" r=".6" fill="#222"/></symbol>
    <symbol id="sd-upg-marke" viewBox="-6 -6 12 12"><circle r="5.4" fill="#f5b73d" stroke="#8a5a0c" stroke-width="1"/><path d="M-2.6 1.4 L0 -1.4 L2.6 1.4" fill="none" stroke="#5a3a00" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="sd-stall" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="15" ry="3" fill="#0002"/>
      <rect x="-13" y="-4" width="13" height="11" rx="1" fill="#a57240"/><path d="M-16 -3 L-6.5 -12 L3 -3Z" fill="#7a5532"/><path d="M-11 -6 h9 M-9 -9 h5" stroke="#6b4a2b" stroke-width=".8"/>
      <path d="M-9 7 V1 Q-6.5 -1.5 -4 1 V7Z" fill="#4a2f17"/>
      <g stroke="#c9a06b" stroke-width="1.5" stroke-linecap="round"><path d="M0 4 H16 M0 9 H16"/><path d="M1 2 V11 M8 2 V11 M15 2 V11"/></g>
      <g transform="translate(9 3)"><ellipse cx="0" cy="0" rx="4.6" ry="3.3" fill="#f6f1e6" stroke="#cfc6b2" stroke-width=".6"/><circle cx="-1.6" cy="-1.2" r="1.6" fill="#fbf7ee"/><circle cx="1.6" cy="-1.3" r="1.6" fill="#fbf7ee"/>
        <ellipse cx="4.6" cy="-.6" rx="1.7" ry="1.4" fill="#3d332b"/><path d="M-2.5 3 v2.4 M2.5 3 v2.4" stroke="#3d332b" stroke-width="1"/></g>
      <g transform="translate(6 -6)"><ellipse cx="0" cy="0" rx="4" ry="2.6" fill="#9c7a55"/><path d="M3 -1 l2.4 -1.6 l.6 2.4Z" fill="#9c7a55"/>
        <path d="M4.6 -2.4 Q3.4 -6 1.6 -5.4" fill="none" stroke="#5e4a36" stroke-width=".9" stroke-linecap="round"/><path d="M-2 2.4 v2.4 M2 2.4 v2.4" stroke="#5e4a36" stroke-width="1"/>
        <path d="M5.4 0 l.4 1.8" stroke="#5e4a36" stroke-width=".7"/></g></symbol>
    <linearGradient id="sd-licht" x1="0" y1="0" x2=".55" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient>
    <filter id="sd-weich" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="3.2"/></filter>
    <symbol id="sd-h" viewBox="-24 -24 48 48"><g fill="#3f7d32"><circle cx="-8" cy="2" r="7"/><circle cx="2" cy="-4" r="8"/><circle cx="9" cy="4" r="7"/><circle cx="0" cy="7" r="7"/></g>
      <g fill="#5a9a43"><circle cx="-6" cy="0" r="4"/><circle cx="4" cy="-6" r="4.5"/><circle cx="9" cy="2" r="3.5"/></g>
      <g fill="#b98a4a" stroke="#7a5532" stroke-width=".7"><circle cx="-3" cy="5" r="2.2"/><circle cx="1" cy="6.5" r="2.2"/><circle cx="6" cy="-1" r="2"/><circle cx="-7" cy="-3" r="2"/></g></symbol>
    <symbol id="sd-bruecke" viewBox="-24 -24 48 48"><g stroke="#5a3a1c" stroke-width="1.2"><path d="M-16 -7 H16 M-16 7 H16"/></g>
      <g fill="#a57240" stroke="#6b4a2b" stroke-width=".8">${[-14, -9, -4, 1, 6, 11].map(x => `<rect x="${x}" y="-6" width="4.2" height="12" rx="1"/>`).join("")}</g>
      <g fill="#6b4a2b"><circle cx="-16" cy="-7" r="1.6"/><circle cx="16" cy="-7" r="1.6"/><circle cx="-16" cy="7" r="1.6"/><circle cx="16" cy="7" r="1.6"/></g></symbol>
    <symbol id="sd-kundschafter" viewBox="-12 -12 24 24"><circle r="10" fill="#fff6d6" stroke="#f5b73d" stroke-width="1.6"/>
      <circle cx="0" cy="-4" r="2.4" fill="#f2c18d"/><path d="M-3 -1.4 Q0 -2.6 3 -1.4 L3.4 4 H-3.4Z" fill="#7d5532"/><path d="M4 -6 V6" stroke="#6b4a2b" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M-1.6 4 v3 M1.6 4 v3" stroke="#5a3a1c" stroke-width="1.3" stroke-linecap="round"/></symbol>
    <symbol id="sd-blockhaus" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="15" ry="3" fill="#0002"/>
      <g fill="#9aa3a8" stroke="#6b7479" stroke-width=".7"><rect x="-13" y="8" width="5" height="3.4" rx="1"/><rect x="-7.5" y="8" width="6" height="3.4" rx="1"/><rect x="-1" y="8" width="6" height="3.4" rx="1"/><rect x="5.5" y="8" width="7.5" height="3.4" rx="1"/></g>
      <rect x="-11" y="-4.6" width="22" height="3.2" rx="1.6" fill="#9c6b3e" stroke="#6b4a2b" stroke-width=".6"/><rect x="-11" y="-1.4" width="22" height="3.2" rx="1.6" fill="#9c6b3e" stroke="#6b4a2b" stroke-width=".6"/><rect x="-11" y="1.8" width="22" height="3.2" rx="1.6" fill="#9c6b3e" stroke="#6b4a2b" stroke-width=".6"/><rect x="-11" y="5" width="22" height="3.2" rx="1.6" fill="#9c6b3e" stroke="#6b4a2b" stroke-width=".6"/>
      <g fill="#b98a55"><circle cx="-11" cy="-3" r="1.6"/><circle cx="-11" cy=".2" r="1.6"/><circle cx="-11" cy="3.4" r="1.6"/><circle cx="-11" cy="6.6" r="1.6"/>
        <circle cx="11" cy="-3" r="1.6"/><circle cx="11" cy=".2" r="1.6"/><circle cx="11" cy="3.4" r="1.6"/><circle cx="11" cy="6.6" r="1.6"/></g>
      <path d="M-15 -4 L0 -16 L15 -4Z" fill="#7a5532"/><path d="M-15 -4 L0 -16 L0 -4Z" fill="#6b4a2b"/>
      <path class="sd-schnee" d="M-11 -7 L0 -16 L11 -7 Q5.5 -9 0 -8 Q-5.5 -9 -11 -7Z"/>
      <g stroke="#5a3a1c" stroke-width=".7"><path d="M-10 -8 h20 M-5 -12 h10"/></g>
      <rect x="-2.6" y="1" width="5.2" height="7" rx="1" fill="#4a2f17"/></symbol>
    <symbol id="sd-haus" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="14" ry="3" fill="#0002"/>
      <rect x="-10" y="-4" width="20" height="15" rx="1" fill="#f4efe4" stroke="#cfc6b2" stroke-width=".7"/><path d="M-13 -3 L0 -15 L13 -3Z" fill="#c4473a"/><path d="M-13 -3 L0 -15 L0 -3Z" fill="#a9372c"/>
      <g fill="#7cb5d8" stroke="#5a6b75" stroke-width=".6"><rect x="-7.5" y="0" width="5" height="4.5"/><rect x="2.5" y="0" width="5" height="4.5"/></g>
      <rect x="-2" y="5" width="4" height="6" fill="#7a5532"/><rect x="5" y="-13" width="2.6" height="5" fill="#8a8f93"/></symbol>
    <symbol id="sd-kirche" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="15" ry="3" fill="#0002"/>
      <rect x="-12" y="-1" width="16" height="12" fill="#f4efe4" stroke="#cfc6b2" stroke-width=".7"/><path d="M-14 0 L-4 -8 L6 0Z" fill="#8a8f93"/>
      <rect x="4" y="-12" width="8" height="23" fill="#ece5d6" stroke="#cfc6b2" stroke-width=".7"/><path d="M3 -12 L8 -21 L13 -12Z" fill="#5f6a70"/>
      <circle cx="8" cy="-7" r="2" fill="#fff" stroke="#6b7479" stroke-width=".6"/><path d="M8 -7 v-1.4 M8 -7 h1" stroke="#333" stroke-width=".5"/>
      <path d="M8 -21 v-2.6 M6.8 -22.4 h2.4" stroke="#c9a03a" stroke-width=".8"/><path d="M-7 11 V6 Q-5 4 -3 6 V11Z" fill="#7a5532"/></symbol>
    <symbol id="sd-dorfbrunnen" viewBox="-24 -24 48 48"><ellipse cx="0" cy="11" rx="13" ry="3" fill="#0002"/>
      <path d="M-12 2 H12 L10 10 H-10Z" fill="#a9b1b6" stroke="#6b7479" stroke-width=".8"/><rect x="-11" y="2" width="22" height="2.4" fill="#5aa9d9"/>
      <rect x="-2" y="-12" width="4" height="14" rx="1" fill="#9aa3a8" stroke="#6b7479" stroke-width=".7"/><path d="M2 -7 h5 v2" fill="none" stroke="#6b7479" stroke-width="1.3"/>
      <path d="M7 -4 q1 3 0 6" stroke="#7cc3ea" stroke-width="1.2" fill="none"/><path d="M-3.4 -14 h6.8" stroke="#6b7479" stroke-width="1.4" stroke-linecap="round"/>
      <rect x="-1.2" y="-18" width="2.4" height="4" fill="#d52b1e"/><rect x="-.4" y="-17.4" width=".8" height="2.8" fill="#fff"/><rect x="-1" y="-16.4" width="2" height=".8" fill="#fff"/></symbol>
    <symbol id="sd-scheune" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="15" ry="3" fill="#0002"/>
      <rect x="-12" y="-2" width="24" height="13" fill="#b5523f"/><path d="M-14 -1 L0 -13 L14 -1Z" fill="#6f777c"/>
      <rect x="-4.5" y="2" width="9" height="9" fill="#8a3b2e"/><path d="M-4.5 2 L4.5 11 M4.5 2 L-4.5 11" stroke="#f4efe4" stroke-width="1"/>
      <path d="M-12 -2 h24" stroke="#f4efe4" stroke-width=".8"/></symbol>
    <symbol id="sd-museum" viewBox="-24 -24 48 48"><path d="M-18 12 L-6 -10 L1 1 L7 -6 L18 12Z" fill="#7d878d"/>
      <path d="M-10 12 V2 Q0 -6 10 2 V12Z" fill="#2a2622"/><path d="M-10 12 V2 Q0 -6 10 2 V12" fill="none" stroke="#8a6038" stroke-width="2.4"/>
      <rect x="-9" y="-16" width="18" height="8" rx="1.5" fill="#f4efe4" stroke="#8a6038" stroke-width=".8"/>
      <path d="M-5 -10 L1 -14 M-1 -14 q3 -1 4 1" stroke="#5a3a1c" stroke-width="1.2" fill="none" stroke-linecap="round"/><circle cx="5" cy="-12" r="1.6" fill="#2fae74"/></symbol>
    <symbol id="sd-unesco" viewBox="-24 -24 48 48"><path d="M-17 12 q4 -2.4 8 0 t8 0 t8 0 t8 0" stroke="#bfe6fb" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <g stroke="#6b4a2b" stroke-width="2" stroke-linecap="round"><path d="M-12 6 V13 M-6 7 V13 M10 6 V13"/></g>
      <path d="M-4 9 V-2 M4 9 V-2" stroke="#5f6a70" stroke-width="1.6"/><rect x="-9" y="-13" width="18" height="12" rx="1.5" fill="#1f5fa8" stroke="#123c6b" stroke-width=".8"/>
      <path d="M-5.5 -4 L0 -9.5 L5.5 -4Z" fill="none" stroke="#fff" stroke-width="1"/><path d="M-4 -4 V-6 M-1.4 -4 V-6.6 M1.4 -4 V-6.6 M4 -4 V-6" stroke="#fff" stroke-width=".8"/></symbol>
    <symbol id="sd-pfahlbau" viewBox="-24 -24 48 48"><path d="M-18 12 q4.5 -2.4 9 0 t9 0 t9 0 t9 0" stroke="#d8f0fc" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <g stroke="#5e3f24" stroke-width="2" stroke-linecap="round"><path d="M-10 2 V13 M-4 2 V12.5 M4 2 V13 M10 2 V12.5"/></g>
      <rect x="-14" y="0" width="28" height="3.4" rx="1" fill="#8a6038"/><path d="M-14 1.7 H14" stroke="#6b4a2b" stroke-width=".6"/>
      <path d="M-10 -9 H10 V0 H-10Z" fill="#b98557"/><g stroke="#946338" stroke-width=".8" fill="none"><path d="M-10 -5 q2.5 -1.4 5 0 t5 0 t5 0 t5 0"/></g>
      <path d="M-13.5 -7 L0 -20 L13.5 -7Z" fill="#d9b25c"/><path d="M-13.5 -7 L0 -20 L0 -7Z" fill="#c79d48"/>
      <g stroke="#a98236" stroke-width=".8" stroke-linecap="round"><path d="M-9 -8 l3 -4 M-4 -8 l2 -6 M2 -8 l-1 -6 M7 -8 l-3 -4"/></g>
      <path d="M-13.5 -7 L0 -20 L13.5 -7" fill="none" stroke="#9c7a2e" stroke-width="1.1" stroke-linejoin="round"/>
      <path class="sd-schnee" d="M-8 -12 L0 -20 L8 -12 Q4 -13.6 0 -12.8 Q-4 -13.6 -8 -12Z"/>
      <path d="M-2.4 0 V-4.6 Q0 -6.6 2.4 -4.6 V0Z" fill="#4a2f17"/></symbol>
    <symbol id="sd-speicher" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="12" ry="3" fill="#0002"/>
      <g stroke="#6b4a2b" stroke-width="2" stroke-linecap="round"><path d="M-7 4 V12 M7 4 V12 M0 4 V12"/></g>
      <rect x="-10" y="-6" width="20" height="11" rx="2" fill="#c99a5b" stroke="#8a6038" stroke-width=".8"/><path d="M-13 -5 L0 -16 L13 -5Z" fill="#d6b45a"/><path d="M-13 -5 L0 -16 L0 -5Z" fill="#c4a04a"/>
      <g fill="#f0cf62" stroke="#a7802f" stroke-width=".6"><ellipse cx="-4" cy="0" rx="1.4" ry="2.4" transform="rotate(-20 -4 0)"/><ellipse cx="0" cy="-.6" rx="1.4" ry="2.4"/><ellipse cx="4" cy="0" rx="1.4" ry="2.4" transform="rotate(20 4 0)"/></g></symbol>
    <symbol id="sd-steg" viewBox="-24 -24 48 48"><ellipse cx="0" cy="13" rx="17" ry="3" fill="#2f78a8" opacity=".5"/>
      <g stroke="#5a3a1c" stroke-width="2"><path d="M-12 -2 V11 M-4 -2 V12 M4 -2 V12 M12 -2 V11"/></g>
      <rect x="-15" y="-5" width="30" height="5" rx="1" fill="#a57240"/><g stroke="#6b4a2b" stroke-width=".7"><path d="M-9 -5 v5 M-3 -5 v5 M3 -5 v5 M9 -5 v5"/></g>
      <path d="M-18 7 Q-6 13 10 7 Q-4 9 -18 7Z" fill="#7a5530"/><path d="M-14 8 Q-6 10.5 5 8" stroke="#3d2614" stroke-width="1.4" fill="none"/>
      <path d="M8 -12 L14 8" stroke="#6b4a2b" stroke-width="1.6"/><ellipse cx="7.5" cy="-13" rx="2" ry="3" fill="#a57240"/></symbol>
    <symbol id="sd-raeucher" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="13" ry="3" fill="#0002"/>
      <rect x="-10" y="-3" width="20" height="14" rx="1.5" fill="#7d5a3a"/><path d="M-13 -2 L0 -13 L13 -2Z" fill="#5a3a1c"/>
      <g stroke="#3d2a18" stroke-width=".8"><path d="M-6 1 v3 M0 1 v3 M6 1 v3"/></g>
      <g fill="#b5523f"><ellipse cx="-6" cy="6" rx="2" ry="3"/><ellipse cx="0" cy="6.4" rx="2.2" ry="3.2"/><ellipse cx="6" cy="6" rx="2" ry="3"/></g>
      <g fill="#e8eef0" opacity=".85"><circle cx="2" cy="-15" r="2.4"/><circle cx="5" cy="-19" r="3"/><circle cx="1" cy="-22" r="2.2"/></g></symbol>
    <symbol id="sd-lager" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="15" ry="3" fill="#0002"/>
      <path d="M-14 -6 L0 -14 L14 -6Z" fill="#8a6038"/><path d="M-12 -6 V11 M12 -6 V11" stroke="#6b4a2b" stroke-width="2.2"/>
      <g fill="#a57240" stroke="#6b4a2b" stroke-width=".7"><circle cx="-7" cy="8" r="3.2"/><circle cx="0" cy="8" r="3.2"/><circle cx="7" cy="8" r="3.2"/>
        <circle cx="-3.5" cy="2.5" r="3.2"/><circle cx="3.5" cy="2.5" r="3.2"/><circle cx="0" cy="-3" r="3.2"/></g>
      <g fill="#e3c08d"><circle cx="-7" cy="8" r="1.3"/><circle cx="0" cy="8" r="1.3"/><circle cx="7" cy="8" r="1.3"/><circle cx="-3.5" cy="2.5" r="1.3"/><circle cx="3.5" cy="2.5" r="1.3"/><circle cx="0" cy="-3" r="1.3"/></g></symbol>
    <symbol id="sd-nebel" viewBox="-24 -24 48 48"><g fill="#d8e2e5" opacity=".13"><circle cx="-7" cy="2" r="7"/><circle cx="3" cy="-2" r="8"/><circle cx="9" cy="5" r="6"/></g></symbol>
    <symbol id="sd-axt" viewBox="-12 -12 24 24"><path d="M-6 8 L5 -5" stroke="#6b4a2b" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M2 -9 Q9 -10 9 -2 L4 -1 Q5 -5 1 -5Z" fill="#cfd6db" stroke="#57606a" stroke-width=".8"/></symbol>
  </defs>`;
  const IKON = {
    holz:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="7" rx="3.5" fill="#a57240"/><ellipse cx="19" cy="12.5" rx="2.6" ry="3.5" fill="#e3c08d" stroke="#8a6038"/><path d="M6 11h8" stroke="#7a5532" stroke-linecap="round"/></svg>',
    wasser:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 C16 9 18 12 18 15 a6 6 0 0 1-12 0 C6 12 8 9 12 3Z" fill="#4aa3d8"/><path d="M9 15 a3 3 0 0 0 3 3" stroke="#e8f6ff" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
    nahrung:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 V8" stroke="#a7802f" stroke-width="1.6"/><g fill="#f0cf62" stroke="#a7802f" stroke-width=".8"><ellipse cx="9.5" cy="9" rx="2" ry="3.2" transform="rotate(-25 9.5 9)"/><ellipse cx="14.5" cy="9" rx="2" ry="3.2" transform="rotate(25 14.5 9)"/><ellipse cx="9.5" cy="14" rx="2" ry="3.2" transform="rotate(-25 9.5 14)"/><ellipse cx="14.5" cy="14" rx="2" ry="3.2" transform="rotate(25 14.5 14)"/><ellipse cx="12" cy="5" rx="1.8" ry="3"/></g></svg>',
    erz:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17 L8 8 L15 6 L20 12 L17 19 L8 20Z" fill="#8d969b"/><g fill="#2fae74"><path d="M9 12l2-2 2 2-2 2Z"/><path d="M14 15l2-2 2 2-2 2Z"/></g></svg>',
    // Drei Metalle, drei Formen (nicht nur Farben): Kupfer als Ochsenhaut-Barren mit vier «Ohren» (so wurde Kupfer in der Bronzezeit gehandelt),
    // Zinn als zwei dünne Stangen, Bronze als runder Gusskuchen
    kupfer:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6 L8 8 Q12 9.5 16 8 L21 6 L19 12 L21 18 L16 16 Q12 14.5 8 16 L3 18 L5 12Z" fill="#cc7a45" stroke="#8a4a22" stroke-width="1" stroke-linejoin="round"/><path d="M8 10 Q12 11.3 16 10" stroke="#eba774" stroke-width="1.3" fill="none" stroke-linecap="round"/></svg>',
    zinn:'<svg viewBox="0 0 24 24" aria-hidden="true"><g stroke="#6e787e" stroke-width="1"><rect x="3" y="7" width="18" height="4" rx="2" fill="#b7c0c6"/><rect x="5" y="13" width="16" height="4" rx="2" fill="#9aa4ab"/></g><path d="M6 8.3 H17" stroke="#e8edf0" stroke-width="1" stroke-linecap="round"/></svg>',
    bronze:'<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="14" rx="9" ry="5" fill="#8c5f22"/><ellipse cx="12" cy="12.5" rx="9" ry="5" fill="#c08a3a" stroke="#8c5f22" stroke-width="1"/><ellipse cx="10" cy="11.3" rx="4" ry="1.6" fill="#e0b46a"/></svg>',
    barren:'<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke-linecap="round"><path d="M4 17 Q12 5 20 17" stroke="#8c5f22" stroke-width="4.2"/><path d="M4 17 Q12 5 20 17" stroke="#d9a650" stroke-width="2"/></g><path d="M3 18 h3 M18 18 h3" stroke="#8c5f22" stroke-width="2.4" stroke-linecap="round"/></svg>',
    bohnerz:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18 Q12 13 21 18 V20 H3Z" fill="#c9a77a"/><g fill="#b0502a" stroke="#6e2a12" stroke-width=".7"><circle cx="8" cy="13" r="2.6"/><circle cx="13" cy="10" r="2.2"/><circle cx="16" cy="15" r="2.4"/><circle cx="11" cy="16" r="1.8"/></g></svg>',
    baumwolle:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22 V13" stroke="#6b4a2b" stroke-width="1.6"/><g fill="#fdfbf5" stroke="#d8d2c2" stroke-width=".8"><circle cx="9" cy="9" r="4"/><circle cx="15" cy="9" r="4"/><circle cx="12" cy="5.5" r="4"/></g><path d="M8 13 L12 11 L16 13" stroke="#5e8f3a" stroke-width="1.4" fill="none"/></svg>',
    garn:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4 H16 L15 7 H9Z M9 17 H15 L16 20 H8Z" fill="#a57240"/><rect x="8.5" y="7" width="7" height="10" rx="1.5" fill="#e9dfc8"/><path d="M8.5 9 L15.5 10 M8.5 11.5 L15.5 12.5 M8.5 14 L15.5 15" stroke="#c9b89a" stroke-width="1"/></svg>',
    franken:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="#e3c25a" stroke="#a8842e" stroke-width="1.4"/><text x="12" y="15.5" text-anchor="middle" font-size="9" font-weight="900" fill="#6b5212" font-family="sans-serif">Fr</text></svg>',
    kohle:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17 L6 11 L11 10 L13 14 L10 18Z" fill="#2b2b2b"/><path d="M11 18 L13 12 L19 11 L21 16 L17 19Z" fill="#3b3b3b"/><path d="M7 7 L11 5 L14 8 L11 10Z" fill="#454545"/><path d="M6 12 L9 11" stroke="#7a7a7a" stroke-width="1"/></svg>',
    eisen:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15 C3 10 8 7 12 8 C17 7 21 10 20 15 C19 19 6 20 4 15Z" fill="#5d6469"/><path d="M7 12 C9 10 14 10 17 12" stroke="#9aa3a8" stroke-width="1.4" fill="none"/><circle cx="9" cy="15" r="1" fill="#3c4246"/><circle cx="15" cy="15" r="1.2" fill="#3c4246"/></svg>',
    winter:'<svg viewBox="0 0 24 24" aria-hidden="true"><g stroke="#9fd8ff" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6"/><path d="M9.3 4.4 12 6.6l2.7-2.2M9.3 19.6 12 17.4l2.7 2.2"/></g></svg>',
    sommer:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="#ffd34d"/><g stroke="#ffd34d" stroke-width="2" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></g></svg>',
    leute:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2" fill="#f5c27a"/><path d="M3.5 20 a5.5 5.5 0 0 1 11 0Z" fill="#b8762f"/><circle cx="16.5" cy="9.5" r="2.6" fill="#f5c27a"/><path d="M12.5 20 a4.5 4.5 0 0 1 8.5 -2 V20Z" fill="#8a6038"/></svg>'
  };
  IKON.eisenerz = IKON.bohnerz;   // Eisenzeit: Eisenerz aus der Grube (rote Bohnerz-Körner)
  /* ---------- Bilder der Zeitsprünge (eigene SVG) ---------- */
  const ZS_BILD = {
    // Steinzeit → Bronzezeit: Berg mit grünem Erz, Schmelzofen mit Glut, Kupfer + Zinn = Bronze
    bronzezeit:`<svg class="sd-zs-bild" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${t("zs-bild.bronzezeit")}">
      <defs><linearGradient id="zs1-himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fbfd3"/><stop offset=".75" stop-color="#f3d9a6"/></linearGradient>
        <radialGradient id="zs1-glut" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe27a"/><stop offset=".55" stop-color="#ff8a2e"/><stop offset="1" stop-color="#ff8a2e" stop-opacity="0"/></radialGradient>
        <linearGradient id="zs1-bronze" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0b46a"/><stop offset=".5" stop-color="#c9823e"/><stop offset="1" stop-color="#8f5524"/></linearGradient></defs>
      <rect width="320" height="160" fill="url(#zs1-himmel)"/>
      <circle cx="262" cy="46" r="17" fill="#ffe7a8"/><circle cx="262" cy="46" r="26" fill="#ffe7a8" opacity=".35"/>
      <path d="M0 92 L48 44 L82 74 L122 30 L168 82 L206 52 L250 92Z" fill="#8d969b"/>
      <path d="M48 44 L60 56 L52 58 L42 52Z M122 30 L136 46 L126 48 L112 42Z" fill="#f6f9fb"/>
      <path d="M150 92 L214 34 L286 92Z" fill="#7d868b"/><path d="M214 34 L228 48 L216 50 L202 46Z" fill="#f6f9fb"/>
      <g fill="#2fae74" stroke="#0d4a2c" stroke-width="1"><path d="M232 74 l6 -9 l6 9 l-6 6Z"/><path d="M246 80 l4 -7 l5 7 l-5 5Z"/><path d="M222 82 l4 -6 l4 6 l-4 4Z"/></g>
      <path d="M0 96 Q80 80 160 92 T320 90 V160 H0Z" fill="#86b552"/>
      <path d="M0 118 Q90 104 180 116 T320 112 V160 H0Z" fill="#c9ab6e"/>
      <g transform="translate(36 70)"><path d="M0 34 V16 L22 2 L44 16 V34Z" fill="#b98557"/><path d="M-6 18 L22 -2 L50 18 L44 20 L22 5 L0 20Z" fill="#d4a64a"/><rect x="17" y="21" width="10" height="13" fill="#3d2614"/></g>
      <g class="sd-zs-rauch" fill="#eef2f4"><circle cx="152" cy="40" r="6"/><circle cx="158" cy="30" r="8" opacity=".8"/><circle cx="150" cy="18" r="9" opacity=".55"/></g>
      <g transform="translate(130 56)">
        <circle class="sd-zs-flamme" cx="22" cy="2" r="16" fill="url(#zs1-glut)"/>
        <path d="M6 58 L10 6 H34 L38 58Z" fill="#b5683a"/><path d="M8 8 H36" stroke="#8a4a24" stroke-width="4"/>
        <path d="M14 56 a8 8 0 0 1 16 0Z" fill="#ffb347"/>
        <ellipse cx="-10" cy="52" rx="12" ry="6" fill="#a86b3c"/><path d="M0 51 H10" stroke="#8a4a24" stroke-width="3"/>
      </g>
      <g transform="translate(30 128)" font-family="inherit" font-weight="800" font-size="10" fill="#3d2a00">
        <rect x="0" y="0" width="40" height="16" rx="3" fill="#cc7a45"/><path d="M4 3 H36" stroke="#f0a676" stroke-width="2"/>
        <text x="20" y="28" text-anchor="middle">Kupfer</text>
        <text x="58" y="13" text-anchor="middle" font-size="16">+</text>
        <rect x="74" y="0" width="40" height="16" rx="3" fill="#aeb6bb"/><path d="M78 3 H110" stroke="#e3e9ec" stroke-width="2"/>
        <text x="94" y="28" text-anchor="middle">Zinn</text>
        <text x="132" y="13" text-anchor="middle" font-size="16">=</text>
      </g>
      <g transform="translate(184 104)" class="sd-zs-glanz">
        <path d="M6 30 L40 0 L48 8 L14 38Z" fill="#7a5530"/>
        <path d="M30 -8 C46 -10 58 0 56 16 C52 10 44 8 38 10 Z" fill="url(#zs1-bronze)" stroke="#6b3f18" stroke-width="1.2"/>
        <text x="30" y="52" text-anchor="middle" font-family="inherit" font-weight="800" font-size="10" fill="#3d2a00">Bronze</text>
      </g>
    </svg>`,
    // Industrialisierung → Gegenwart: Dorf, Zeitlinie über 170 Jahre, Stadt mit Fabrik und Smartphone
    // Bronzezeit → Eisenzeit: Keltendorf am Waldrand, rauchender Kohlenmeiler, Rennofen mit Glut, Amboss; Erz + Holzkohle = Eisen
    eisenzeit:`<svg class="sd-zs-bild" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${t("zs-bild.eisenzeit")}">
      <defs><linearGradient id="zs3-himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fc3d1"/><stop offset=".8" stop-color="#efe0bd"/></linearGradient>
        <radialGradient id="zs3-glut" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe27a"/><stop offset=".55" stop-color="#ff7a2e"/><stop offset="1" stop-color="#ff7a2e" stop-opacity="0"/></radialGradient></defs>
      <rect width="320" height="160" fill="url(#zs3-himmel)"/>
      <path d="M0 86 L40 52 L76 78 L120 44 L160 80 L210 50 L262 84 L320 60 V100 H0Z" fill="#8d969b"/>
      <path d="M40 52 L50 62 L42 64 L32 58Z M120 44 L132 56 L122 58 L110 52Z M210 50 L222 62 L212 64 L200 58Z" fill="#f6f9fb"/>
      <g fill="#3f7a3a"><path d="M0 96 L8 74 L16 96Z"/><path d="M12 98 L22 70 L32 98Z"/><path d="M28 98 L36 78 L44 98Z"/><path d="M284 98 L294 72 L304 98Z"/><path d="M300 98 L310 76 L320 98Z"/></g>
      <path d="M0 98 Q80 86 160 96 T320 94 V160 H0Z" fill="#86b552"/>
      <path d="M0 122 Q90 108 180 120 T320 116 V160 H0Z" fill="#c9ab6e"/>
      <!-- Pfostenhaus -->
      <g transform="translate(22 78)"><path d="M2 40 V18 H50 V40Z" fill="#d8c29a"/><path d="M2 18 V40 M14 18 V40 M38 18 V40 M50 18 V40" stroke="#7a5532" stroke-width="2"/>
        <path d="M-6 21 L26 -8 L58 21 L52 22 L26 -1 L0 22Z" fill="#d4a64a"/><rect x="21" y="26" width="10" height="14" fill="#3d2614"/></g>
      <!-- Kohlenmeiler -->
      <g transform="translate(118 96)"><path d="M0 18 Q0 -4 26 -6 Q52 -4 52 18Z" fill="#5a4330"/><path d="M8 10 l6 -4 l6 4Z M30 4 l6 -4 l6 4Z" fill="#5e8f3a"/>
        <g class="sd-zs-rauch" fill="#eef2f4"><circle cx="26" cy="-12" r="5"/><circle cx="30" cy="-22" r="7" opacity=".8"/><circle cx="25" cy="-34" r="8" opacity=".55"/></g></g>
      <!-- Rennofen mit Glut und Luppe -->
      <g transform="translate(196 62)"><circle class="sd-zs-flamme" cx="14" cy="0" r="12" fill="url(#zs3-glut)"/>
        <path d="M2 60 L6 4 H22 L26 60Z" fill="#b5683a"/><path d="M5 18 H23 M4 32 H24 M3 46 H25" stroke="#8a4a24" stroke-width="2"/>
        <path d="M9 60 V52 Q14 48 19 52 V60Z" fill="#ffb347"/><ellipse cx="40" cy="58" rx="9" ry="5" fill="#5d6469"/></g>
      <!-- Amboss mit Axt -->
      <g transform="translate(262 112)"><rect x="0" y="0" width="16" height="12" fill="#7a5532"/><path d="M-6 -6 H22 L18 0 H-2Z" fill="#3c4246"/><path d="M4 -12 L14 -8" stroke="#3c4246" stroke-width="4"/></g>
      <g transform="translate(24 128)" font-family="inherit" font-weight="800" font-size="10" fill="#3d2a00">
        <g fill="#b0502a"><circle cx="8" cy="8" r="5"/><circle cx="18" cy="6" r="4"/><circle cx="28" cy="9" r="5"/></g>
        <text x="18" y="27" text-anchor="middle">Bohnerz</text>
        <text x="50" y="13" text-anchor="middle" font-size="16">+</text>
        <g fill="#2b2b2b"><path d="M64 14 L68 4 L76 3 L79 10 L74 15Z"/><path d="M78 15 L80 6 L88 5 L90 12 L85 16Z"/></g>
        <text x="77" y="27" text-anchor="middle">Holzkohle</text>
        <text x="108" y="13" text-anchor="middle" font-size="16">=</text>
        <path d="M120 14 C118 6 128 2 134 4 C142 3 146 8 144 14 C142 19 122 19 120 14Z" fill="#5d6469"/>
        <text x="132" y="27" text-anchor="middle">Eisen</text>
      </g>
    </svg>`,
    // Eisenzeit → Industrialisierung: Spinnerei am Bach mit Wasserrad, Bahn mit Dampflok, Baumwolle von weit her
    industrie:`<svg class="sd-zs-bild" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${t("zs-bild.industrie")}">
      <defs><linearGradient id="zs4-himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9c4cf"/><stop offset=".8" stop-color="#ece3cf"/></linearGradient></defs>
      <rect width="320" height="160" fill="url(#zs4-himmel)"/>
      <path d="M0 82 L50 46 L90 70 L140 38 L190 72 L240 44 L320 78 V100 H0Z" fill="#8d969b"/>
      <path d="M50 46 L60 56 L52 58 L42 52Z M140 38 L152 50 L142 52 L130 46Z M240 44 L252 56 L242 58 L230 52Z" fill="#f6f9fb"/>
      <path d="M0 96 Q80 84 160 94 T320 92 V160 H0Z" fill="#86b552"/>
      <path d="M0 118 Q60 110 110 122 Q150 132 200 118 V160 H0Z" fill="#5aa9d9"/>
      <!-- Spinnerei mit Kamin und Wasserrad -->
      <g transform="translate(40 58)"><path d="M0 54 V14 H84 V54Z" fill="#d9cdb4"/><path d="M-4 15 L42 -4 L88 15Z" fill="#8f4a36"/>
        <g fill="#46606b">${[6, 20, 34, 48, 62].map(x => `<rect x="${x}" y="20" width="9" height="9"/><rect x="${x}" y="36" width="9" height="9"/>`).join("")}</g>
        <rect x="88" y="-22" width="9" height="76" fill="#9c5a42"/><g class="sd-zs-rauch" fill="#d0d6da"><circle cx="93" cy="-28" r="6"/><circle cx="98" cy="-38" r="8" opacity=".8"/><circle cx="94" cy="-50" r="9" opacity=".55"/></g>
        <circle cx="-8" cy="46" r="17" fill="none" stroke="#7a5532" stroke-width="4"/><circle cx="-8" cy="46" r="4" fill="#5a3a1c"/>
        ${[0, 1, 2, 3, 4, 5].map(k => `<path d="M-8 46 L${(-8 + 17 * Math.cos(k * Math.PI / 3)).toFixed(1)} ${(46 + 17 * Math.sin(k * Math.PI / 3)).toFixed(1)}" stroke="#7a5532" stroke-width="2.4"/>`).join("")}</g>
      <!-- Bahn -->
      <path d="M150 112 H320 M150 116 H320" stroke="#5d6469" stroke-width="2"/>
      <g transform="translate(206 84)"><rect x="0" y="10" width="34" height="18" rx="3" fill="#3b3f46"/><rect x="28" y="0" width="16" height="28" rx="2" fill="#5d6469"/><rect x="6" y="0" width="7" height="11" fill="#3b3f46"/>
        <circle cx="10" cy="30" r="5" fill="#c9473f"/><circle cx="30" cy="30" r="5" fill="#c9473f"/><g class="sd-zs-rauch" fill="#eef2f4"><circle cx="9" cy="-6" r="5"/><circle cx="2" cy="-12" r="6" opacity=".75"/></g>
        <rect x="46" y="14" width="30" height="14" rx="2" fill="#7a5532"/><g fill="#f4efe2"><circle cx="54" cy="12" r="5"/><circle cx="64" cy="11" r="5"/><circle cx="72" cy="13" r="4"/></g><circle cx="52" cy="30" r="4" fill="#3b3f46"/><circle cx="70" cy="30" r="4" fill="#3b3f46"/></g>
      <g transform="translate(176 134)" font-family="inherit" font-weight="800" font-size="10" fill="#3d2a00">
        <g fill="#fdfbf5" stroke="#c9b89a"><circle cx="8" cy="8" r="5"/><circle cx="16" cy="6" r="5"/><circle cx="12" cy="12" r="4"/></g>
        <text x="12" y="25" text-anchor="middle">Baumwolle</text>
        <text x="44" y="13" text-anchor="middle" font-size="16">→</text>
        <rect x="60" y="1" width="12" height="16" rx="2" fill="#e9dfc8" stroke="#a57240"/>
        <text x="66" y="25" text-anchor="middle">Garn</text>
        <text x="94" y="13" text-anchor="middle" font-size="16">→</text>
        <circle cx="116" cy="9" r="8" fill="#e3c25a" stroke="#a8842e"/>
        <text x="116" y="25" text-anchor="middle">Franken</text>
      </g>
    </svg>`,
    gegenwart:`<svg class="sd-zs-bild" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${t("zs-bild.gegenwart")}">
      <defs><linearGradient id="zs2-himmel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f3d9a6"/><stop offset=".55" stop-color="#b9d3dc"/><stop offset="1" stop-color="#7fb2cf"/></linearGradient>
        <linearGradient id="zs2-schirm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f6f9a"/><stop offset="1" stop-color="#0b3648"/></linearGradient></defs>
      <rect width="320" height="160" fill="url(#zs2-himmel)"/>
      <path d="M0 112 Q70 100 140 110 T320 104 V160 H0Z" fill="#86b552"/>
      <path d="M180 108 Q250 100 320 104 V160 H180Z" fill="#9aa3a8" opacity=".55"/>
      <g transform="translate(14 76)">
        <g><path d="M0 34 V18 L18 6 L36 18 V34Z" fill="#b98557"/><path d="M-5 20 L18 2 L41 20 L36 22 L18 9 L0 22Z" fill="#d4a64a"/><rect x="14" y="23" width="8" height="11" fill="#3d2614"/></g>
        <g transform="translate(40 10) scale(.8)"><path d="M0 34 V18 L18 6 L36 18 V34Z" fill="#9c6b3e"/><path d="M-5 20 L18 2 L41 20 L36 22 L18 9 L0 22Z" fill="#d4a64a"/></g>
        <path d="M70 34 a10 10 0 0 1 20 -2 L86 34Z" fill="#b5683a"/>
        <g class="sd-zs-rauch" fill="#eef2f4"><circle cx="80" cy="18" r="4"/><circle cx="84" cy="9" r="5" opacity=".7"/></g>
      </g>
      <path d="M58 132 C110 124 130 144 176 134 S236 124 262 130" fill="none" stroke="#fffaf0" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>
      <g fill="#3d2a00" font-family="inherit" font-weight="800" font-size="10" text-anchor="middle">
        <circle cx="58" cy="132" r="5" fill="#cc7a45"/><text x="58" y="150">um 1850</text>
        <circle cx="262" cy="130" r="5" fill="#1a8dc3"/><text x="262" y="150">heute</text>
      </g>
      <g transform="translate(150 34)" fill="#5f7480">
        <rect x="0" y="40" width="22" height="46"/><rect x="26" y="20" width="26" height="66" fill="#4d6470"/><rect x="56" y="34" width="20" height="52"/>
        <rect x="80" y="50" width="34" height="36" fill="#6f777c"/><rect x="88" y="26" width="7" height="26" fill="#6f777c"/><rect x="100" y="32" width="6" height="20" fill="#6f777c"/>
        <g fill="#ffe7a8"><rect x="4" y="46" width="4" height="4"/><rect x="12" y="56" width="4" height="4"/><rect x="31" y="26" width="4" height="4"/><rect x="41" y="38" width="4" height="4"/><rect x="31" y="52" width="4" height="4"/><rect x="60" y="42" width="4" height="4"/><rect x="66" y="60" width="4" height="4"/></g>
        <g class="sd-zs-rauch" fill="#dfe6ea"><circle cx="92" cy="18" r="5"/><circle cx="97" cy="8" r="7" opacity=".7"/></g>
      </g>
      <g transform="translate(272 54)" class="sd-zs-glanz">
        <rect x="0" y="0" width="38" height="70" rx="7" fill="#192f36"/><rect x="3" y="6" width="32" height="56" rx="3" fill="url(#zs2-schirm)"/>
        <circle cx="12" cy="18" r="4.5" fill="#cc7a45"/><circle cx="26" cy="18" r="4.5" fill="#aeb6bb"/><circle cx="12" cy="32" r="4.5" fill="#d9dfe3"/><circle cx="26" cy="32" r="4.5" fill="#f5b73d"/><circle cx="12" cy="46" r="4.5" fill="#2fae74"/><circle cx="26" cy="46" r="4.5" fill="#8a6fd1"/>
        <rect x="14" y="64" width="10" height="2" rx="1" fill="#5f7480"/>
      </g>
      <text x="160" y="154" text-anchor="middle" font-family="inherit" font-weight="800" font-size="11" fill="#fffaf0" stroke="#3d2a00" stroke-width="3" paint-order="stroke">170 Jahre</text>
    </svg>`
  };
  return {ZS_BILD, HEX, FARBE, hexPunkte, HEX_OBEN, HEX_SEITE, dunkler, VARIANTE, variante, HEX_GROSS, baum, laubbaum, busch, stein, DEFS, IKON};
})();
