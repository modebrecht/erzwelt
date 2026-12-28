"use strict";
/* ============================================================
   GESCHICHTE DER ROHSTOFFE

   Im Reiter Wissen ein Bereich mit zwölf Kapiteln: Ötzi, Bronze, Eisen, Gold
   und Silber, Goldküste, Potosí, Kongo, Seltene Erden, Chile 1971, Konfliktmineralien,
   Lithium-Dreieck, Schweiz. Jedes Kapitel: kurzer Text, darunter
   eine Frage mit vier Antworten (Darstellung wie das Wissens-Quiz).
   - Richtig beim ersten Versuch: BELOHNUNG für die Firma (Kasse, nicht
     Verkaufserlös – zählt darum nicht fürs Etappenziel).
   - Falsch: alle vier wackeln rot, nochmals versuchen, ohne Belohnung.
   Reihenfolge (Matty, 29.11.2026): Ein Kapitel öffnet sich erst, wenn das vorherige richtig
   beantwortet ist. In der Siedlung kostet es Barren (Bronze 1, Eisen 2; Ötzi gratis). In der Gegenwart
   ist es gratis (Matty, 6.12.2026: «Warum kostet Quiz-Zeug? Dann sagt man: Nein, mach ich nicht»;
   vorher CHF je Stufe). Bereits angefangene Kapitel bleiben offen (alte Spielstände).
   Stand in S.geschichte[kapitel]: 0 = falsch versucht, 1 = sofort richtig,
   2 = richtig nach Fehlversuch. Texte: texte.de.js (geschichte.*), die Fakten
   wurden im November 2026 geprüft.
   ============================================================ */
(function(){
  const VERSION = 1;
  const BELOHNUNG = 15000;
  const BARREN = {bronze:1, eisen:2};
  const KAPITEL = ["oetzi", "bronze", "eisen", "gold", "goldkueste", "potosi", "kongo", "selten", "chile", "konflikt", "lithium", "schweiz"];
  const RICHTIG = {oetzi:2, bronze:3, eisen:1, gold:4, goldkueste:2, potosi:2, kongo:3, selten:1, chile:3, konflikt:4, lithium:2, schweiz:1};
  const t = (k, w) => textVon("geschichte." + k, w);
  const stand = id => (S.geschichte || {})[id];
  const setzen = (id, wert) => { (S.geschichte ||= {})[id] = wert; };
  const betrag = () => chf(BELOHNUNG);
  const gewinnMarke = () => geldMarke(BELOHNUNG, "gewinn");
  const vorgaenger = id => KAPITEL[KAPITEL.indexOf(id) - 1];
  // Kapitel der Gegenwart öffnen sich erst, wenn die Firma die Region erkundet hat (nebel.js)
  const REGION = {goldkueste:"afrika", kongo:"afrika", konflikt:"afrika", potosi:"suedamerika", chile:"suedamerika", lithium:"suedamerika", selten:"asien"};
  const regionOffen = id => !REGION[id] || !S.nebel || (S.nebel.offen || []).includes(REGION[id]);
  const regionName = id => textVon("nebel.region." + REGION[id]);
  const erreichbar = id => stand(id) !== undefined || ((!vorgaenger(id) || stand(vorgaenger(id)) >= 1 || bronzeStart(id)) && regionOffen(id));
  // Modus «Bronzezeit»: Ötzi wurde nicht gespielt, darum ist Bronze ohne Ötzi offen
  const bronzeStart = id => (id === "bronze" && S.siedlung && S.siedlung.start >= 2) || (id === "eisen" && S.siedlung && S.siedlung.start >= 3);   // Code-Start: frühere Kapitel nicht nötig
  const vorgaengerFertig = id => !vorgaenger(id) || stand(vorgaenger(id)) >= 1 || bronzeStart(id);
  const SD = () => window.__erzweltSiedlung;
  // Preis: null = gratis; {barren:n} während der Siedlung; sonst {chf}
  function preis(id){
    if (id === "oetzi") return null;
    // Eisenzeit: der Schmied erzählt die Geschichte des Eisens gratis (Barren braucht man dort nicht mehr)
    if (id === "eisen" && S.siedlung && S.siedlung.epoche >= 3 && SD()?.laeuft?.()) return null;
    // Hat man zu wenig Barren, erzählt der Händler gratis (Matty, 9.12.2026: auf Schwer hing ein Kind 14 Minuten
    // an «Geschichte der Bronze für 1 Barren», weil es seine Barren gegen Essen getauscht hatte)
    if (SD()?.laeuft?.() && BARREN[id]) return (SD()?.barren?.() || 0) < BARREN[id] ? null : {barren:BARREN[id]};
    return null;   // Gegenwart: gratis
  }
  const bezahlt = id => stand(id) !== undefined || !!(S.geschichteFrei || {})[id] || !preis(id);
  const preisText = p => p.barren ? t("preis-barren", {n:p.barren}) : geldMarke(p.chf);
  const leisten = p => p.barren ? (SD()?.barren?.() || 0) >= p.barren : S.kasse >= p.chf;

  /* ---------- Bilder (eigene SVG, 320×140) ---------- */
  const B = {
    himmel:'<rect width="320" height="140" fill="#dbeef5"/>',
    boden:(f='#cdb68a')=>`<rect y="112" width="320" height="28" fill="${f}"/>`,
  };
  const BILD = {
    // Kupferbeil wie das echte (4.12.2026): Eibenholz-Schaft mit Knie, darin die Kupferklinge, mit Riemen festgebunden
    oetzi:`<rect width="320" height="140" fill="#dbeef5"/>
      <path d="M0 112 L56 44 L96 84 L150 26 L214 96 L262 58 L320 92 V112Z" fill="#8fa3ad"/>
      <path d="M130 50 L150 26 L170 50 L160 54 L150 44 L140 54Z" fill="#fff"/><path d="M40 64 L56 44 L72 64 L62 66 L56 58 L50 66Z" fill="#fff"/>
      <rect y="110" width="320" height="30" fill="#e8eef1"/>
      <g transform="translate(206 56)">
        <path d="M-21 -18 Q-31 23 -21 64" fill="none" stroke="#a77b4a" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M-21 -18 L-21 64" stroke="#efe3c6" stroke-width="1"/>
        <path d="M-11 10 L11 10 L15 42 L-15 42Z" fill="#8a5a2b"/><rect x="-14" y="25" width="28" height="4" fill="#5a3a1c"/>
        <path d="M-9 42 L-4 42 L-8 60 L-13 60Z" fill="#6b4a2b"/><path d="M3 42 L8 42 L13 60 L8 60Z" fill="#6b4a2b"/>
        <ellipse cx="-11" cy="61" rx="6" ry="3" fill="#4a3220"/><ellipse cx="11" cy="61" rx="6" ry="3" fill="#4a3220"/>
        <path d="M-9 14 Q-15 19 -24 24" fill="none" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/>
        <circle cx="-25.5" cy="24.5" r="3.6" fill="#e8b98f"/>
        <circle cx="0" cy="0" r="9" fill="#e8b98f"/>
        <path d="M-9.6 0 Q-10 -12 0 -12.5 Q10 -12 9.6 0 Q5 -4.5 0 -4.5 Q-5 -4.5 -9.6 0Z" fill="#6b4a2b"/>
        <path d="M-7.5 3.5 Q-7 12.5 0 13 Q7 12.5 7.5 3.5 Q5 7 3 7 L-3 7 Q-5 7 -7.5 3.5Z" fill="#5a4030"/>
        <circle cx="-3.3" cy="0.6" r="1.25" fill="#2b1d12"/><circle cx="3.3" cy="0.6" r="1.25" fill="#2b1d12"/>
        <path d="M-2.6 5.4 Q0 6.8 2.6 5.4" fill="none" stroke="#7a3b2a" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M9 14 L24 24" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/>
        <g transform="translate(25 25) rotate(14)">
          <path d="M0 5 L0 -36" stroke="#8a5a2b" stroke-width="3.8" stroke-linecap="round"/>
          <path d="M-2.2 -33 Q-1.5 -42.5 6 -42 L6.5 -31 Q1.5 -31.5 -2.2 -33Z" fill="#7a4f24"/>
          <path d="M5.5 -40.5 L17 -44.5 Q21.5 -37 17 -28.5 L5.5 -32.5Z" fill="#d97f3c" stroke="#9c4f22" stroke-width="1.4" stroke-linejoin="round"/>
          <path d="M16.6 -42 Q19.6 -36.5 16.6 -31" fill="none" stroke="#f7c08f" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M2.5 -41 L7.5 -39.2 M2.5 -37.4 L7.5 -35.6 M2.5 -33.8 L7.5 -32" stroke="#3f2a16" stroke-width="1.3" stroke-linecap="round"/>
        </g>
        <circle cx="25" cy="25" r="3.6" fill="#e8b98f"/>
      </g>
      <text x="16" y="132" font-size="12" font-weight="800" fill="#53656c">${t("bild.oetzi")}</text>`,
    bronze:`${B.himmel}${B.boden()}<text x="160" y="16" text-anchor="middle" font-size="12" font-weight="800" fill="#53656c">${t("bild.bronzeWeg")}</text>
      <path d="M60 50 C110 22 210 22 260 50" fill="none" stroke="#7a8a92" stroke-width="2.5" stroke-dasharray="6 6"/>
      ${[[22,"#d07a3a","#f3b07a","#9c4f22","bild.bronzeKupfer","#7a3f1a"],[248,"#9aa7b0","#e5ecf0","#6f7c88","bild.bronzeZinn","#4c5a62"]].map(([x,f,hell,rand,txt,tf])=>`<g transform="translate(${x} 56)">
        <path d="M0 22 H50 V30 H0Z" fill="${rand}"/><path d="M8 14 H42 L50 22 H0Z" fill="${f}" stroke="${rand}" stroke-width="1.5"/>
        <path d="M0 10 H50 V18 H0Z" fill="${rand}" transform="translate(0 -4)" opacity="0"/>
        <path d="M8 4 H42 L50 12 H0Z" fill="${f}" stroke="${rand}" stroke-width="1.5"/><path d="M0 12 H50 V20 H0Z" fill="${rand}"/>
        <path d="M14 7 H32" stroke="${hell}" stroke-width="2.4" stroke-linecap="round"/>
        <text x="25" y="46" text-anchor="middle" font-size="12" font-weight="800" fill="${tf}">${t(txt)}</text></g>`).join("")}
      <path d="M80 68 H124" stroke="#53656c" stroke-width="2.5" stroke-dasharray="4 4"/><path d="M120 63 L128 68 L120 73" fill="none" stroke="#53656c" stroke-width="2.5"/>
      <path d="M240 68 H196" stroke="#53656c" stroke-width="2.5" stroke-dasharray="4 4"/><path d="M200 63 L192 68 L200 73" fill="none" stroke="#53656c" stroke-width="2.5"/>
      <path d="M140 92 L146 80 L150 90 L156 74 L162 90 L168 78 L172 92Z" fill="#ff7a2e"/><path d="M148 92 L154 84 L158 92 L164 84 L168 92Z" fill="#ffd27a"/>
      <path d="M134 56 H186 L178 82 Q160 90 142 82Z" fill="#59656b"/><rect x="130" y="52" width="60" height="7" rx="3" fill="#6f7c88"/>
      <ellipse cx="160" cy="58" rx="24" ry="4.5" fill="#e0a83a"/><ellipse cx="156" cy="57" rx="8" ry="1.6" fill="#ffe3a0"/>
      <text x="160" y="130" text-anchor="middle" font-size="12" font-weight="800" fill="#6b4a0a">${t("bild.bronze")}</text>`,
    eisen:`<rect width="320" height="140" fill="#2d3438"/><rect y="112" width="320" height="28" fill="#4a3c30"/>
      <path d="M20 112 L28 50 Q44 36 60 50 L68 112Z" fill="#9a6a44" stroke="#6b4a2b" stroke-width="2.5"/>
      <path d="M36 112 v-18 a8 8 0 0 1 16 0 v18" fill="#ff7a2e"/><path d="M40 112 v-12 a4 4 0 0 1 8 0 v12" fill="#ffd27a"/>
      <path d="M38 44 q6 -10 2 -18 M50 44 q-4 -10 2 -20" fill="none" stroke="#7d8790" stroke-width="3" stroke-linecap="round" opacity=".7"/>
      <path d="M70 96 L90 90 L92 104 L72 106Z" fill="#8a6a4a"/><path d="M90 90 L104 86 M92 104 L104 108" stroke="#6b4a2b" stroke-width="3"/>
      <path d="M120 92 H200 L188 102 H174 V112 H198 V118 H122 V112 H146 V102 H132Z" fill="#59656b"/>
      <rect x="146" y="82" width="40" height="9" rx="3" fill="#ff7a2e"/><rect x="146" y="82" width="40" height="9" rx="3" fill="#ffd27a" opacity=".5"/>
      <g transform="translate(206 56) rotate(38)"><rect x="-3" y="0" width="7" height="44" rx="3" fill="#8a5a2b"/><rect x="-13" y="-8" width="27" height="14" rx="3" fill="#9aa7b0"/></g>
      <g fill="#ffd27a"><circle cx="180" cy="72" r="2.6"/><circle cx="192" cy="66" r="2"/><circle cx="170" cy="70" r="1.8"/></g>
      <g transform="translate(236 70)" fill="#c9d3d9" stroke="#8c99a1" stroke-width="1.5">
        <path d="M0 22 L14 22 L16 8 L6 6Z"/><path d="M14 18 H30" stroke="#8a5a2b" stroke-width="4"/>
        <path d="M40 2 Q56 0 62 14 Q50 8 42 10Z"/><path d="M42 10 V30" stroke="#8a5a2b" stroke-width="4"/>
        <path d="M70 6 L74 30 L70 32 L66 30Z"/></g>
      <text x="16" y="24" font-size="12" font-weight="800" fill="#ffd9b0">${t("bild.eisen")}</text>
      <text x="306" y="128" text-anchor="end" font-size="11" font-weight="800" fill="#e8d3b8">${t("bild.eisenWerkzeug")}</text>`,
    gold:`<rect width="320" height="140" fill="#fdf3dd"/>
      <g transform="translate(70 76)"><circle r="40" fill="#e0b13a" stroke="#a37a24" stroke-width="3"/><circle r="33" fill="none" stroke="#c79a3c" stroke-width="2"/>
        <path d="M19.0 0.0 L13.5 3.6 L16.5 9.5 L9.9 9.9 L9.5 16.5 L3.6 13.5 L0.0 19.0 L-3.6 13.5 L-9.5 16.5 L-9.9 9.9 L-16.5 9.5 L-13.5 3.6 L-19.0 0.0 L-13.5 -3.6 L-16.5 -9.5 L-9.9 -9.9 L-9.5 -16.5 L-3.6 -13.5 L-0.0 -19.0 L3.6 -13.5 L9.5 -16.5 L9.9 -9.9 L16.5 -9.5 L13.5 -3.6Z" fill="#b98a2c"/><circle cx="-9" cy="-10" r="4" fill="#c79a3c"/><circle cx="9" cy="-10" r="4" fill="#c79a3c"/>
        <circle r="11" fill="#d9a83a"/><circle cx="-4" cy="-3" r="1.8" fill="#5a400c"/><circle cx="4" cy="-3" r="1.8" fill="#5a400c"/>
        <path d="M-3 2 H3 L0 5Z" fill="#5a400c"/><path d="M0 5 V7 M0 7 Q-3 9 -5 7 M0 7 Q3 9 5 7" fill="none" stroke="#5a400c" stroke-width="1.4" stroke-linecap="round"/></g>
      <text x="14" y="132" font-size="11" font-weight="800" fill="#6b4a0a">${t("bild.goldLydien")}</text>
      <path d="M232 40 V108 M206 108 H258" stroke="#7a6a58" stroke-width="4" stroke-linecap="round"/>
      <path d="M190 50 L274 42" stroke="#7a6a58" stroke-width="4" stroke-linecap="round"/><circle cx="232" cy="45" r="5" fill="#7a6a58"/>
      <path d="M190 50 L180 74 H204Z M274 42 L262 66 H286Z" fill="none" stroke="#9a8a74" stroke-width="1.6"/>
      <path d="M176 74 H208 Q206 84 192 84 Q178 84 176 74Z" fill="#a39b8e"/><path d="M258 66 H290 Q288 76 274 76 Q260 76 258 66Z" fill="#a39b8e"/>
      ${[0,1,2].map(i=>`<ellipse cx="192" cy="${72-i*5}" rx="12" ry="3.5" fill="#f5cd55" stroke="#a37a24" stroke-width="1.2"/>`).join("")}
      <path d="M262 64 Q262 50 274 48 Q286 50 286 64Z" fill="#e8d3a0" stroke="#b9a37a" stroke-width="1.5"/><path d="M270 52 l4 -6 4 6" fill="none" stroke="#b9a37a" stroke-width="1.5"/>
      <text x="306" y="22" text-anchor="end" font-size="12" font-weight="800" fill="#6b4a0a">${t("bild.gold")}</text>`,
    potosi:`${B.himmel}<path d="M24 112 L130 18 L236 112Z" fill="#b5603c"/><path d="M130 18 L236 112 H196 L140 40Z" fill="#00000014"/>
      <path d="M104 41 L130 18 L156 41 L144 46 L130 36 L116 46Z" fill="#c98b5a"/>
      <clipPath id="gs-potosi-berg"><path d="M24 112 L130 18 L236 112Z"/></clipPath>
      <g clip-path="url(#gs-potosi-berg)">
        <path d="M40 96 C80 84 120 92 160 80 S210 82 236 88 V100 C200 94 170 96 140 92 S70 104 40 106Z" fill="#e5ecf0" opacity=".35"/>
        <path d="M86 62 C110 56 130 60 150 54 S176 58 186 62 V68 C170 64 150 66 132 64 S100 70 86 70Z" fill="#e5ecf0" opacity=".3"/>
        ${[[56,100],[72,98],[90,94],[106,95],[122,92],[140,88],[156,85],[172,86],[190,88],[206,90],[96,64],[112,61],[128,62],[146,58],[162,59],[176,63]].map(([x,y],k)=>`<circle cx="${x}" cy="${y}" r="${k%3===0?2.4:1.6}" fill="#f4f7f9"/>`).join("")}
      </g>
      ${[[84,74],[124,52],[160,72],[110,94],[176,98]].map(([x,y])=>`<path d="M${x-8} ${y+9} V${y} a8 8 0 0 1 16 0 V${y+9}" fill="#2a1810" stroke="#8a5a2b" stroke-width="2.5"/>`).join("")}
      ${B.boden()}
      <g transform="translate(250 90)">${[[0,12],[18,12],[9,2]].map(([x,y])=>`<g transform="translate(${x} ${y})"><path d="M0 8 H20 V13 H0Z" fill="#8c99a1"/><path d="M4 4 H16 L20 8 H0Z" fill="#e5ecf0" stroke="#8c99a1" stroke-width="1.2"/></g>`).join("")}</g>
      <text x="16" y="132" font-size="12" font-weight="800" fill="#53656c">${t("bild.potosi")}</text>`,
    kongo:`<rect width="320" height="140" fill="#e4f1e1"/><rect y="106" width="320" height="34" fill="#a9845a"/>
      <path d="M20 96 H300" stroke="#53656c" stroke-width="2.5"/>
      ${[[56,"bild.kongoK"],[160,"bild.kongoC"],[264,"bild.kongoB"]].map(([x,k])=>`<circle cx="${x}" cy="96" r="5" fill="#53656c"/><text x="${x}" y="126" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${t(k)}</text>`).join("")}
      <path d="M96 60 H120 M200 60 H224" stroke="#53656c" stroke-width="2.5"/><path d="M116 55 L122 60 L116 65 M220 55 L226 60 L220 65" fill="none" stroke="#53656c" stroke-width="2.5"/>
      <g transform="translate(56 0)"><rect x="-5" y="40" width="10" height="50" fill="#6b4a2b"/><circle cx="0" cy="30" r="22" fill="#3f8a4a"/><circle cx="-14" cy="40" r="12" fill="#357a40"/><circle cx="14" cy="38" r="12" fill="#357a40"/>
        <path d="M-5 58 L5 64 M-5 64 L5 70" stroke="#f4efe4" stroke-width="2"/><path d="M6 72 H18 V82 Q18 86 12 86 Q6 86 6 82Z" fill="#c9b48f" stroke="#8a6a4a" stroke-width="1.5"/><rect x="8" y="76" width="8" height="5" fill="#f4efe4"/></g>
      <g transform="translate(160 0)"><path d="M-34 90 H34 L24 76 H16 L8 64 H-8 L-16 76 H-24Z" fill="#8a6a4a"/>
        <g transform="translate(-20 30)"><path d="M0 22 H40 V30 H0Z" fill="#9c4f22"/><path d="M6 14 H34 L40 22 H0Z" fill="#cc7a45" stroke="#9c4f22" stroke-width="1.5"/><path d="M10 17 H24" stroke="#f3b07a" stroke-width="2" stroke-linecap="round"/></g></g>
      <g transform="translate(264 0)"><rect x="-14" y="34" width="28" height="50" rx="5" fill="#2f3b40"/><rect x="-6" y="28" width="12" height="7" rx="2" fill="#2f3b40"/>
        ${[0,1,2].map(i=>`<rect x="-9" y="${70-i*12}" width="18" height="9" rx="2" fill="#2fbe7e"/>`).join("")}
        <path d="M-26 70 l6 -5 6 5 -6 5Z" fill="#2a63b8" stroke="#1d3f7a" stroke-width="1.2"/><path d="M18 76 l6 -5 6 5 -6 5Z" fill="#2a63b8" stroke="#1d3f7a" stroke-width="1.2"/></g>
      <text x="16" y="20" font-size="12" font-weight="800" fill="#2f5a36">${t("bild.kongo")}</text>`,
    selten:`<rect width="320" height="140" fill="#dbeef5"/>
      <rect y="96" width="320" height="44" fill="#4f8fb0"/><path d="M0 100 Q40 94 80 100 T160 100 T240 100 T320 100" fill="none" stroke="#cfe6f0" stroke-width="2"/>
      <path d="M0 72 H96 L110 96 H0Z" fill="#d9a774"/><path d="M224 96 L238 72 H320 V96Z" fill="#c9b48f"/>
      <path d="M14 72 H82 L74 82 H22Z" fill="#a5663c"/><path d="M22 82 H74 L66 90 H30Z" fill="#8f5430"/>
      ${[[36,86],[50,88],[62,85]].map(([x,y])=>`<path d="M${x-4} ${y} L${x} ${y-4} L${x+4} ${y} L${x} ${y+4}Z" fill="#d94a80" stroke="#5a2236" stroke-width="1.2"/>`).join("")}
      <text x="48" y="64" text-anchor="middle" font-size="12" font-weight="800" fill="#53656c">${t("bild.seltenUsa")}</text>
      <g transform="translate(160 94)"><path d="M-30 0 H30 L22 12 H-22Z" fill="#53656c"/><rect x="-20" y="-12" width="12" height="12" fill="#d94a80"/><rect x="-6" y="-12" width="12" height="12" fill="#e07a9e"/><rect x="8" y="-12" width="12" height="12" fill="#d94a80"/></g>
      <path d="M100 66 C120 48 140 50 150 74" fill="none" stroke="#7a8a92" stroke-width="2.5" stroke-dasharray="5 5"/>
      <path d="M172 74 C182 50 210 46 232 62" fill="none" stroke="#7a8a92" stroke-width="2.5" stroke-dasharray="5 5"/><path d="M226 56 L234 63 L224 66" fill="none" stroke="#7a8a92" stroke-width="2.5"/>
      <g transform="translate(252 46)"><path d="M0 26 V10 L10 4 V10 L20 4 V10 L30 4 V26Z" fill="#5b8f7a" stroke="#3f6b5a" stroke-width="2"/><rect x="22" y="-6" width="6" height="12" fill="#4f6f62"/></g>
      <text x="268" y="34" text-anchor="middle" font-size="12" font-weight="800" fill="#53656c">${t("bild.seltenChina")}</text>
      <g transform="translate(300 84)"><path d="M-10 0 V-8 a10 10 0 0 1 20 0 V0 H5 V-8 a5 5 0 0 0 -10 0 V0Z" fill="#e0504a"/><rect x="-10" y="-3" width="5" height="4" fill="#d7dee3"/><rect x="5" y="-3" width="5" height="4" fill="#d7dee3"/></g>
      <text x="160" y="130" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">${t("bild.selten")}</text>`,
    konflikt:`<rect width="320" height="140" fill="#f4efe4"/><rect y="104" width="320" height="36" fill="#b0855a"/>
      <path d="M0 104 L40 60 L76 80 L112 50 L150 104Z" fill="#7a5a3a"/><path d="M58 104 v-16 a10 10 0 0 1 20 0 v16" fill="#2a1810" stroke="#5a3a20" stroke-width="2.5"/>
      <g transform="translate(96 72)"><circle cx="0" cy="0" r="5" fill="#8a5a3a"/><path d="M-5 6 H5 L6 22 H-6Z" fill="#c98b5a"/><path d="M-4 22 L-6 31 M4 22 L6 31" stroke="#5a3a20" stroke-width="3" stroke-linecap="round"/>
        <path d="M5 10 L14 18" stroke="#c98b5a" stroke-width="3" stroke-linecap="round"/><ellipse cx="17" cy="22" rx="7" ry="6" fill="#d9c9a8" stroke="#a5916a" stroke-width="1.5"/></g>
      <text x="74" y="128" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${t("bild.konfliktMine")}</text>
      <path d="M130 70 H196" stroke="#53656c" stroke-width="2.5" stroke-dasharray="5 5"/><path d="M190 64 L198 70 L190 76" fill="none" stroke="#53656c" stroke-width="2.5"/>
      <g transform="translate(162 52)"><circle r="12" fill="#fff" stroke="#e0504a" stroke-width="3"/><text y="6" text-anchor="middle" font-size="17" font-weight="900" fill="#e0504a">?</text></g>
      <rect x="214" y="12" width="52" height="88" rx="9" fill="#2f3b40"/><rect x="219" y="20" width="42" height="72" rx="4" fill="#5b7480"/>
      ${[["Sn","#8394a7",231,40],["Ta","#7a5ad8",249,40],["W","#5b5e66",231,64],["Au","#d9a516",249,64]].map(([sy,f,x,y])=>`<circle cx="${x}" cy="${y}" r="9" fill="${f}" stroke="#fff" stroke-width="1.5"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="10" font-weight="900" fill="#fff">${sy}</text>`).join("")}
      <text x="240" y="128" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${t("bild.konfliktHandy")}</text>`,
    goldkueste:`<rect width="320" height="140" fill="#dbeef5"/><rect y="96" width="320" height="44" fill="#4f8fb0"/>
      <path d="M0 100 Q40 94 80 100 T160 100 T240 100 T320 100" fill="none" stroke="#cfe6f0" stroke-width="2"/>
      <rect x="100" y="94" width="140" height="10" fill="#e6d3a8"/>
      <g fill="#f3ead6" stroke="#b9a37a" stroke-width="2"><rect x="112" y="44" width="116" height="52"/><rect x="104" y="30" width="26" height="66"/><rect x="210" y="30" width="26" height="66"/></g>
      <g fill="#b9a37a">${[104,112,120,210,218,226].map(x=>`<rect x="${x}" y="24" width="6" height="8"/>`).join("")}${[124,140,156,172,188,204].map(x=>`<rect x="${x}" y="38" width="8" height="8"/>`).join("")}</g>
      <path d="M160 96 V76 a10 10 0 0 1 20 0 V96Z" fill="#5a4630"/>
      <g transform="translate(36 70)"><ellipse cx="0" cy="10" rx="18" ry="6" fill="#e0b13a" stroke="#a37a24" stroke-width="2"/><ellipse cx="0" cy="4" rx="18" ry="6" fill="#f5cd55" stroke="#a37a24" stroke-width="2"/></g>
      <g transform="translate(272 80)"><path d="M-18 8 H18 L12 16 H-12Z" fill="#8a5a2b"/><path d="M0 8 V-22" stroke="#5a4630" stroke-width="2"/><path d="M0 -20 L14 -4 H0Z" fill="#fff"/></g>
      <text x="16" y="20" font-size="12" font-weight="800" fill="#53656c">${t("bild.goldkueste")}</text>`,
    chile:`<rect width="320" height="140" fill="#dbeef5"/><rect y="44" width="320" height="96" fill="#d9a774"/>
      <path d="M22 46 H298 L286 58 H34Z" fill="#c98b5a"/><path d="M34 58 H286 L272 72 H48Z" fill="#b8784a"/>
      <path d="M48 72 H272 L256 88 H64Z" fill="#a5663c"/><path d="M64 88 H256 L238 106 H82Z" fill="#8f5430"/>
      <path d="M82 106 H238 L224 120 H96Z" fill="#7a4426"/>
      <g stroke="#f1d9b8" stroke-width="2" stroke-dasharray="5 4" fill="none"><path d="M286 58 H230"/><path d="M272 72 H90"/><path d="M256 88 H200"/></g>
      ${[[120,113],[150,116],[182,112],[206,114],[100,96],[220,98]].map(([x,y])=>`<path d="M${x-5} ${y} L${x} ${y-5} L${x+5} ${y} L${x} ${y+5}Z" fill="#e8884a" stroke="#6b3518" stroke-width="1.4"/><circle cx="${x-1.5}" cy="${y-2}" r="1.4" fill="#fff"/>`).join("")}
      <g transform="translate(206 44)"><path d="M0 0 H26 L22 10 H2Z" fill="#c98b5a"/><path d="M-2 -2 H28 L24 12 H2Z" fill="#f5b73d" stroke="#c48d1c" stroke-width="1.5"/>
        <rect x="26" y="2" width="12" height="10" rx="2" fill="#f5b73d" stroke="#c48d1c" stroke-width="1.5"/><rect x="29" y="4" width="6" height="4" fill="#bfe0ef"/>
        <circle cx="6" cy="14" r="4.5" fill="#2f3b40"/><circle cx="32" cy="14" r="4.5" fill="#2f3b40"/>
        <path d="M4 -2 L10 -7 L18 -6 L24 -2Z" fill="#d07a3a"/></g>
      <text x="160" y="22" text-anchor="middle" font-size="12" font-weight="800" fill="#7a3f1a">${t("bild.chile")}</text>`,
    lithium:`<rect width="320" height="140" fill="#dbeef5"/>
      <path d="M0 70 L50 30 L92 58 L150 20 L210 56 L262 34 L320 52 V80 H0Z" fill="#b9a7c9"/>
      <path d="M38 40 L50 30 L62 40 L54 42 L50 38 L46 42Z M138 30 L150 20 L162 30 L154 32 L150 28 L146 32Z M252 42 L262 34 L272 42 L265 44 L262 40 L259 44Z" fill="#fff"/>
      <rect y="78" width="320" height="62" fill="#f4f1ea"/>
      ${[[18,"#5fc6d8"],[86,"#86d6c4"],[154,"#bde6cf"],[222,"#e8f3e4"]].map(([x,f],i)=>`<rect x="${x}" y="90" width="58" height="26" rx="4" fill="${f}" stroke="#d7d0bf" stroke-width="2"/>${i===3?`<g fill="#fff" stroke="#d7d0bf">${[0,1,2,3].map(k=>`<path d="M${x+8+k*12} 110 l5 -8 5 8Z"/>`).join("")}</g>`:""}`).join("")}
      <path d="M8 104 H18 M76 103 H86 M144 103 H154 M212 103 H222" stroke="#8c99a1" stroke-width="3"/>
      <g transform="translate(296 84)"><rect x="-10" y="0" width="16" height="20" rx="2" fill="#8c99a1"/><path d="M-2 0 V-12 H10" fill="none" stroke="#6f7c88" stroke-width="3"/></g>
      <g transform="translate(118 62)" fill="#f08aa0"><ellipse cx="0" cy="0" rx="7" ry="5"/><path d="M5 -2 Q12 -14 6 -18" fill="none" stroke="#f08aa0" stroke-width="2.4"/><circle cx="6" cy="-18" r="2.4"/><path d="M-1 4 V20 M2 4 V20" stroke="#d96a82" stroke-width="1.4"/></g>
      <circle cx="292" cy="20" r="11" fill="#ffd27a"/>
      <text x="160" y="134" text-anchor="middle" font-size="12" font-weight="800" fill="#53656c">${t("bild.lithium")}</text>`,
    schweiz:`<rect width="320" height="140" fill="#eef4f7"/>
      <rect x="18" y="14" width="40" height="40" rx="5" fill="#d52b1e"/><rect x="34" y="22" width="8" height="24" fill="#fff"/><rect x="26" y="30" width="24" height="8" fill="#fff"/>
      <text x="70" y="30" font-size="12" font-weight="800" fill="#53656c">${t("bild.schweizTitel")}</text>
      <text x="70" y="47" font-size="11" font-weight="700" fill="#7a8a92">${t("bild.schweizDatum")}</text>
      ${[[66,t("bild.schweizVolk"),50.7,"50,7 %"],[94,t("bild.schweizKantone"),8.5/23*100,"8,5/23"]].map(([y,lab,ja,wert])=>`
        <text x="18" y="${y+12}" font-size="12" font-weight="800" fill="#2f3b40">${lab}</text>
        <rect x="84" y="${y}" width="170" height="16" rx="4" fill="#e0504a"/><rect x="84" y="${y}" width="${(170*ja/100).toFixed(1)}" height="16" rx="4" fill="#2fbe7e"/>
        <rect x="168" y="${y-3}" width="2" height="22" fill="#2f3b40"/>
        <text x="260" y="${y+12}" font-size="11" font-weight="800" fill="#2f3b40">${wert}</text>`).join("")}
      <text x="160" y="132" text-anchor="middle" font-size="11.5" font-weight="800" fill="#53656c">${t("bild.schweiz")}</text>`
  };
  const bild = (id, klein) => `<svg class="${klein ? "gs-mini" : "gs-bild"}" viewBox="0 0 320 140" role="img" aria-hidden="true" font-family="Nunito,sans-serif">${BILD[id] || ""}</svg>`;

  /* ---------- Bereich im Reiter Wissen ---------- */
  function bereich(){
    const gelesen = KAPITEL.filter(id => stand(id) >= 1).length;
    const zeilen = KAPITEL.map((id, i) => {
      const s = stand(id), fertig = s >= 1, zu = !erreichbar(id);
      const marke = fertig ? `<span class="gs-marke ok">✓ ${t("gelesen")}</span>`
        : zu ? `<span class="gs-marke zu">${vorgaengerFertig(id) ? t("gesperrt-region", {region:regionName(id)}) : t("gesperrt", {nr:i})}</span>`
        : !bezahlt(id) ? `<span class="gs-marke">${t("oeffnen-fuer", {preis:preisText(preis(id))})}</span>`
        : s === 0 ? "" : `<span class="gs-marke">${t("offen", {betrag:gewinnMarke()})}</span>`;
      return `<button type="button" class="gs-kapitel${fertig ? " fertig" : ""}${zu ? " zu" : ""}" data-geschichte="${id}">
        ${bild(id, true)}<span class="gs-zeit">${t("kapitelNr", {nr:i + 1})} · ${t(id + ".zeit")}</span><b>${t(id + ".titel")}</b>${marke}</button>`;
    }).join("");
    return `<section class="karte gs-bereich" aria-labelledby="gs-titel">
      <h3 id="gs-titel">${t("titel")}</h3>
      <div class="unter">${t("unter", {betrag:betrag()})}</div>
      <div class="gs-liste">${window.__erzweltSeitenTeile?.geschichteVorne?.() || ""}${zeilen}</div>
      <small class="gs-stand">${t("stand", {n:gelesen, gesamt:KAPITEL.length})}</small>
    </section>`;
  }
  (window.__erzweltSeitenTeile ||= {}).geschichte = bereich;   // module/seiten.js

  /* ---------- Kapitel im Fenster (#lupe) ---------- */
  const lupe = document.getElementById("lupe");
  const inhalt = document.getElementById("lupeinhalt");
  const tafel = lupe?.querySelector(".tafel");
  let offen = null;

  // «Denk weiter»: zweite Frage zum Verstehen (Ursache, Folge, Bedeutung für die Firma). Erst nach der ersten Frage,
  // blockiert nichts. Stand in S.geschichte2[id]: 0 = falsch versucht, 1 = sofort richtig, 2 = später richtig.
  const DENK_BONUS = 5000;
  const stand2 = id => (S.geschichte2 || {})[id];
  const denkReihe = id => { const r = ["a", "b", "c"], k = KAPITEL.indexOf(id) % 3; return [...r.slice(k), ...r.slice(0, k)]; };
  function denkkarte(id, rueck){
    if (stand(id) < 1 || stand(id) === undefined) return "";
    const s2 = stand2(id), geloest = s2 >= 1;
    const knoepfe = denkReihe(id).map(w => `<button type="button" class="quiz-antwort${geloest && w === "a" ? " richtig" : ""}" data-gs-denk="${id}" data-wahl="${w}"
      ${geloest ? "disabled" : ""}>${t(id + ".denk-" + w)}</button>`).join("");
    const text = rueck || (geloest ? `<b>${t("denk-richtig")}</b> ${t(id + ".denk-e")}` : t("denk-einleitung", {betrag:chf(DENK_BONUS)}));
    return `<section class="karte quiz-karte gs-denk${geloest ? " geloest" : ""}">
      <h3>${t("denk-titel")}</h3><p class="quiz-frage">${t(id + ".denk-f")}</p>
      <div class="quiz-antworten">${knoepfe}</div><p class="quiz-rueckmeldung${geloest ? " gut" : ""}" role="status">${text}</p></section>`;
  }
  function denken(b){
    const id = b.dataset.gsDenk, w = b.dataset.wahl;
    if (stand2(id) >= 1 || !(stand(id) >= 1)) return;
    const karte = b.closest(".gs-denk");
    if (w !== "a"){
      if (stand2(id) === undefined){ (S.geschichte2 ||= {})[id] = 0; speichern(); }
      b.disabled = true; b.classList.add("falsch");
      karte.querySelector(".quiz-rueckmeldung").innerHTML = `<b>${t("denk-falsch")}</b> ${t(id + ".denk-h")}`;
      karte.querySelector(".quiz-rueckmeldung").className = "quiz-rueckmeldung falsch";
      return;
    }
    const sofort = stand2(id) === undefined;
    (S.geschichte2 ||= {})[id] = sofort ? 1 : 2;
    if (sofort){ S.kasse += DENK_BONUS; notiz(t("denk-belohnung", {kapitel:t(id + ".titel"), betrag:chf(DENK_BONUS)}), "gut"); }
    speichern();
    karte.outerHTML = denkkarte(id);
    window.__erzweltErfolgFeier?.kaufTon?.();
    seitenStand = ""; zeichnen();
  }
  function fragekarte(id){
    const s = stand(id), geloest = s >= 1;
    const antworten = [1, 2, 3, 4].map(nr => {
      const richtig = geloest && nr === RICHTIG[id];
      return `<button type="button" class="quiz-antwort${richtig ? " richtig" : ""}" data-gs-antwort="${id}" data-nr="${nr}"
        ${geloest ? "disabled" : ""}>${t(id + ".a" + nr)}</button>`;
    }).join("");
    const rm = s === 1 ? t("sofort", {betrag:gewinnMarke()}) : s === 2 ? t("spaeter") : s === 0 ? t("falsch") : t("einleitung", {betrag:gewinnMarke()});
    return `<section class="karte quiz-karte${geloest ? " geloest" : ""}">
      <h3>${t("frageTitel")}</h3>
      <p class="quiz-frage">${t(id + ".frage")}</p>
      <div class="quiz-antworten">${antworten}</div>
      <p class="quiz-rueckmeldung ${s === 0 ? "falsch" : geloest ? "gut" : ""}" role="status">${rm}</p>
    </section>`;
  }
  // «Im Spiel»: Ort auf der Karte, der zum Kapitel passt (nur Orte aus dem Spiel, keine neuen Fakten);
  // Ötzi, Bronze, Eisen führen nach dem Zeitsprung ins eigene Dorf
  const ORTE = {gold:"muruntau", goldkueste:"obuasi", potosi:"potosi", kongo:"kolwezi", selten:"bayanobo", chile:"escondida", konflikt:"rubaya", lithium:"atacama"};
  function spielKarte(id){
    const N = window.__erzweltNebel;
    if (["oetzi", "bronze", "eisen"].includes(id)){
      if (!S.siedlung?.fertig) return "";
      const dorf = window.__erzweltSiedlung?.name?.() || "";
      return `<section class="karte gs-spiel"><b>${t("im-spiel-titel")}</b><p>${t("im-spiel-dorf", {dorf})}</p>
        <button type="button" class="cta" data-sd-besuch>${t("dorf-besuchen", {dorf})}</button></section>`;
    }
    const o = ORTE[id], m = o && typeof MINEN !== "undefined" && MINEN.find(x => x.id === o);
    if (!m) return "";
    const region = N?.regionVonOrt?.(o), offen = !N?.offenRegion || N.offenRegion(region);
    return `<section class="karte gs-spiel"><b>${t("im-spiel-titel")}</b><p>${t("im-spiel", {ort:m.ort, material:MATERIAL[m.mat]?.name || ""})}</p>
      ${offen ? `<button type="button" class="cta" data-gs-zeige="${o}">${t("auf-karte", {ort:m.ort})}</button>`
        : `<button type="button" class="cta" data-gs-region="${region}">${t("zur-expedition", {region:textVon("nebel.region." + region)})}</button>`}</section>`;
  }
  // Gesperrt: erst das vorherige Kapitel, dann bezahlen (Barren oder CHF)
  function sperrkarte(id){
    if (!erreichbar(id) && vorgaengerFertig(id)){
      return `<section class="karte gs-sperre"><p>${t("zuerst-region", {region:regionName(id)})}</p>
        <button type="button" class="cta" data-gs-region="${REGION[id]}">${t("zur-expedition", {region:regionName(id)})}</button></section>`;
    }
    if (!erreichbar(id)){
      const v = vorgaenger(id);
      return `<section class="karte gs-sperre"><p>${t("zuerst", {nr:KAPITEL.indexOf(v) + 1, titel:t(v + ".titel")})}</p>
        <button type="button" class="cta" data-geschichte="${v}">${t("zum-kapitel", {nr:KAPITEL.indexOf(v) + 1})}</button></section>`;
    }
    const p = preis(id), kann = leisten(p);
    const text = p.barren ? t("kaufen-barren", {n:p.barren, hast:SD()?.barren?.() || 0}) : t("kaufen-chf", {betrag:gewinnMarke()});
    return `<section class="karte gs-sperre"><p>${text}</p>
      <button type="button" class="cta" data-gs-kaufen="${id}" ${kann ? "" : "disabled"}>${t("kaufen-knopf", {preis:preisText(p)})}</button>
      ${kann ? "" : `<p class="gs-fehlt">${t(p.barren ? "fehlt-barren" : "fehlt-chf")}</p>`}</section>`;
  }
  function kaufen(id){
    if (!erreichbar(id) || bezahlt(id)) return;
    const p = preis(id);
    if (!leisten(p)) return;
    if (p.barren){ if (!SD()?.barrenZahlen?.(p.barren)) return; }
    else S.kasse -= p.chf;
    (S.geschichteFrei ||= {})[id] = true;
    window.__erzweltErfolgFeier?.kaufTon?.();
    speichern();
    kapitelZeigen(id);
    seitenStand = ""; zeichnen();
  }
  function kapitelZeigen(id){
    if (!lupe || !inhalt) return;
    const neu = offen !== id || lupe.hidden;
    offen = id;
    inhalt.innerHTML = `<div class="titelzeile">
        <span class="sicon gs-icon">${IK.wissen || ""}</span>
        <div><h2>${t(id + ".titel")}</h2><div class="ort">${t("kapitelNr", {nr:KAPITEL.indexOf(id) + 1})} · ${t(id + ".zeit")}</div></div></div>
      ${bild(id)}
      ${erreichbar(id) && bezahlt(id) ? `<div class="karte gs-text">${[1, 2, 3].map(n => `<p>${t(id + ".t" + n)}</p>`).join("")}</div>
      ${fragekarte(id)}${denkkarte(id)}${spielKarte(id)}` : sperrkarte(id)}`;
    tafelKopfSetzen("lupe");
    if(neu)inhalt.scrollTop=0;
    tafel?.setAttribute("aria-label", t(id + ".titel"));
    lupe.hidden = false;
    fensterKlasse();
  }

  document.addEventListener("click", e => {
    const k = e.target.closest && e.target.closest("[data-geschichte]");
    if (k){ kapitelZeigen(k.dataset.geschichte); return; }
    const denk = e.target.closest && e.target.closest("[data-gs-denk]");
    if (denk){ if (!denk.disabled) denken(denk); return; }
    const zeige = e.target.closest && e.target.closest("[data-gs-zeige]");
    if (zeige){
      lupe.querySelector(".xzu")?.click();
      if (typeof blattZu === "function") blattZu();
      setTimeout(() => { if (typeof zeigeAuf === "function") zeigeAuf(zeige.dataset.gsZeige, 2.2); }, 120);
      return;
    }
    if (e.target.closest && e.target.closest("#lupe [data-sd-besuch]")){ lupe.querySelector(".xzu")?.click(); if (typeof blattZu === "function") blattZu(); }
    const reg = e.target.closest && e.target.closest("[data-gs-region]");
    if (reg){
      lupe.querySelector(".xzu")?.click();
      if (typeof blattZu === "function") blattZu();
      setTimeout(() => window.__erzweltNebel?.regionZeigen?.(reg.dataset.gsRegion), 120);
      return;
    }
    const kauf = e.target.closest && e.target.closest("[data-gs-kaufen]");
    if (kauf){ if (!kauf.disabled) kaufen(kauf.dataset.gsKaufen); return; }
    const b = e.target.closest && e.target.closest("[data-gs-antwort]");
    if (!b || b.disabled) return;
    const id = b.dataset.gsAntwort, nr = +b.dataset.nr;
    if (stand(id) >= 1 || !erreichbar(id) || !bezahlt(id)) return;
    if (nr === RICHTIG[id]){
      const sofort = stand(id) !== 0;
      setzen(id, sofort ? 1 : 2);
      if (sofort){
        S.kasse += BELOHNUNG;
        notiz(t("belohnung", {kapitel:t(id + ".titel"), betrag:betrag()}), "gut");
      }
      speichern();
      kapitelZeigen(id);
      const neu = inhalt.querySelector(`[data-gs-antwort="${id}"][data-nr="${nr}"]`);
      if (neu && typeof funkenAn === "function") funkenAn(neu, ["#2fbe7e", "#82e2b4", "#f5b73d", "#fff"], sofort ? 30 : 16);
      window.__erzweltErfolgFeier?.kaufTon?.();
      seitenStand = ""; zeichnen();
      return;
    }
    if (stand(id) === undefined){ setzen(id, 0); speichern(); }
    const karte = b.closest(".quiz-karte");
    const alle = karte.querySelectorAll(".quiz-antwort");
    alle.forEach(x => { x.classList.remove("wackeln"); void x.offsetWidth; x.classList.add("wackeln"); });
    const rm = karte.querySelector(".quiz-rueckmeldung");
    rm.textContent = t("falsch"); rm.className = "quiz-rueckmeldung falsch";
    if (navigator.vibrate && OPT.vib !== 0) try { navigator.vibrate([40, 40, 40]); } catch (err) {}
    setTimeout(() => alle.forEach(x => x.classList.remove("wackeln")), 650);
  });

  // Wissensfelder und Monatsübersicht nutzen dasselbe Fenster
  (window.__erzweltWissenTeile ||= {}).lupeGeschichteZu = () => { offen = null; };

  const stil = document.createElement("style");
  stil.id = "erzwelt-geschichte-style";
  stil.textContent = `
    .gs-bereich .unter{margin-bottom:10px}
    .gs-liste{display:grid;gap:8px}
    /* Zeitstrahl (22.12.2026, Premium-Liste Punkt 5): Linie links, Punkt pro Kapitel – grün gelesen, gold offen, grau zu.
       Nur einspaltig (Handy); am PC zweispaltig ohne Linie (seiten-breit.js) */
    .gs-liste{position:relative;padding-left:22px}
    .gs-liste::before{content:"";position:absolute;left:8px;top:18px;bottom:18px;width:4px;border-radius:2px;background:#dccba6}
    .gs-liste > .gs-kapitel{position:relative}
    .gs-liste > .gs-kapitel::after{content:"";position:absolute;left:-21px;top:50%;width:10px;height:10px;margin-top:-8px;border-radius:50%;
      background:#f5b73d;border:3px solid #fff8e6;box-shadow:0 0 0 2px #dccba6}
    .gs-liste > .gs-kapitel.fertig::after{background:#2fbe7e}
    .gs-liste > .gs-kapitel.zu::after{background:#cfc6b4}
    .gs-liste > .gs-kapitel.sd-besuch-knopf::after{display:none}
    .gs-kapitel{display:grid;grid-template-columns:min(76px,24%) minmax(0,1fr);width:100%;min-width:0;box-sizing:border-box;align-items:center;gap:2px 10px;text-align:left;
      padding:10px 12px;min-height:56px;border-radius:14px;border:2px solid #e3d7bf;background:#fff;color:#192f36;
      box-shadow:0 3px 0 #e3d7bf;cursor:pointer;font:inherit}
    .gs-kapitel:active{transform:translateY(2px);box-shadow:0 1px 0 #e3d7bf}
    .gs-kapitel .gs-zeit{grid-column:2;min-width:0;overflow-wrap:anywhere;font-size:var(--f0);font-weight:800;color:var(--grau)}
    .gs-kapitel b{grid-column:2;min-width:0;overflow-wrap:anywhere;font-family:"Baloo 2",sans-serif;font-size:var(--f2);line-height:1.2}
    .gs-kapitel .gs-marke{grid-column:2;justify-self:start;margin-top:3px;font-size:var(--f0);font-weight:800;padding:3px 9px;border-radius:99px;
      background:#fff2c9;color:#6b4a0a;white-space:normal;max-width:100%;overflow-wrap:anywhere}
    .gs-kapitel .gs-marke.ok{background:#e3f6ec;color:#155c3b}
    .gs-kapitel.fertig{border-color:#cfe6d8;box-shadow:0 3px 0 #cfe6d8}
    .gs-kapitel.zu{opacity:.62}
    .gs-kapitel .gs-marke.zu{background:#eceae4;color:#5f5547}
    .gs-sperre{display:grid;gap:10px;text-align:center}
    .gs-sperre p{margin:0;font-weight:700;line-height:1.45}
    .gs-sperre .cta{justify-self:stretch}
    .gs-denk .quiz-antwort.falsch{text-decoration:line-through;opacity:.7}
    .gs-spiel{display:grid;gap:8px;border:2px solid #f0d79a;background:#fff8e6}
    .gs-spiel b{font-family:"Baloo 2",sans-serif;font-size:var(--f2)}
    .gs-spiel p{margin:0;font-weight:700;line-height:1.45}
    .gs-sperre .cta:disabled{opacity:.5}
    .gs-sperre .gs-fehlt{color:#a3322a;font-size:var(--f0)}
    .gs-mini{grid-column:1;grid-row:1 / span 3;align-self:center;width:76px;max-width:100%;height:auto;aspect-ratio:320/140;border-radius:6px;display:block}
    .gs-bild{display:block;width:100%;height:auto;border-radius:16px;margin:0 0 12px;box-shadow:0 2px 8px #0001}
    /* Niedrige Bildschirme (Schul-PC 1280×720): Bild kleiner, damit Frage und erste Antworten ohne Scrollen sichtbar sind */
    @media (max-height:820px){ .gs-bild{width:auto;height:min(110px,16vh);max-width:100%;margin-inline:auto} }
    @media (min-width:900px) and (max-height:820px){ #lupe .tafel:has(.gs-bild){max-width:820px}
      #lupe .tafel:has(.gs-bild) .quiz-antworten{display:grid;grid-template-columns:1fr 1fr;gap:8px} }
    .gs-stand{display:block;margin-top:8px;color:var(--grau);font-weight:700;font-size:var(--f0)}
    .gs-icon{background:#f5b73d22;color:#a56d0c;width:48px;height:48px;border-radius:14px;display:grid;place-items:center;flex:none}
    .gs-icon svg{width:26px;height:26px}
    .ueberlage .gs-text p{font-size:var(--f1);line-height:1.55}
  `;
  document.head.append(stil);

  window.__erzweltGeschichte = {version:VERSION, kapitel:KAPITEL, richtig:RICHTIG, stand, kapitelZeigen, preis, erreichbar, bezahlt, kaufen, regionOffen,
    fortschritt:() => ({n:KAPITEL.filter(id => stand(id) >= 1).length, gesamt:KAPITEL.length,
      denk:KAPITEL.filter(id => stand2(id) >= 1).length, denkSofort:KAPITEL.filter(id => stand2(id) === 1).length}), stand2};
})();
