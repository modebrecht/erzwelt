"use strict";
/* ============================================================
   EPOCHE 3 · NEBEL ÜBER DER WELTKARTE (Gegenwart nach der Siedlung)

   Wer über die Steinzeit-Siedlung in die Gegenwart kommt (S.nebel gesetzt in
   siedlung.js), startet in Europa. Die übrigen Kontinente liegen unter Nebel
   aus Sechsecken. Eine Expedition (Geld + einige Tage) deckt einen Kontinent
   auf; erst dann sind dort Rohstoffquellen, Raffinerien und Fabriken sichtbar.
   - Didaktik: Europa hat kaum eigene Rohstoffe (im Spiel nur Bauxit in
     Griechenland). Das Ladekabel geht mit Europa + Afrika: Kupfer Katanga,
     Bauxit Boké, Zinn Bisie, Raffinerie und Fabrik in Europa.
   - Vor dem Tutorial: Expeditions-Karte statt Aufgabe 1, bis Afrika erkundet ist.
   - Die Einführung schlägt nur sichtbare Orte vor (einfuehrung.js fragt offen()).
   - Wer «Gegenwart» direkt wählt, spielt wie bisher ohne Nebel (kein S.nebel).
   Texte: texte.de.js (nebel.*). Zustand: S.nebel = {offen:[...], unterwegs:{region, rest, dauer}|null}.
   ============================================================ */
(function(){
  const VERSION = 1;
  const t = (k, w) => textVon("nebel." + k, w);
  // Reihenfolge = Vorrang bei Überschneidung (lon0, lat0, lon1, lat1). «mitte» = Ort des Expeditions-Knopfs;
  // eher südlich, weil sich die Karte oben nicht unter die Aufgabenkarte ziehen lässt
  const REGIONEN = {
    europa:     {box:[-25, 34, 45, 72],   mitte:[12, 50],    kosten:0,      tage:0},
    // Preis und Dauer nach dem Seeweg ab Hamburg (ROUTEN): New York ≈ 6800 km, Lobito ≈ 10 400 km,
    // Santos ≈ 10 500 km, Singapur über Suez ≈ 16 000 km, Fremantle ≈ 19 200 km (≈ 4.8 CHF und 1/2100 Tag pro km)
    afrika:     {box:[-20, -36, 52, 34],  mitte:[20, 4],     kosten:50000,  tage:5},
    suedamerika:{box:[-92, -56, -30, 12], mitte:[-60, -14],  kosten:50000,  tage:5},
    nordamerika:{box:[-170, 12, -50, 78], mitte:[-98, 32],  kosten:35000,  tage:3},
    australien: {box:[110, -48, 180, -11],mitte:[134, -26],  kosten:90000,  tage:9},
    asien:      {box:[45, -11, 180, 78],  mitte:[102, 28],    kosten:80000,  tage:8}
  };
  const NAMEN = Object.keys(REGIONEN);
  const aktiv = () => typeof S !== "undefined" && S && S.nebel && Array.isArray(S.nebel.offen);
  const lonLat = (x, y) => [x / KARTE_B * 360 - 180, 78 - y / KARTE_H * 138];
  const punkt = (lon, lat) => [(lon + 180) / 360 * KARTE_B, (78 - lat) / 138 * KARTE_H];
  function region(lon, lat){
    // Madagaskar und das Meer östlich davon gehören zu Afrika: Sonst lagen Asien-Wolken über der Insel, bis Asien erkundet
    // war (Matty, 6.12.2026: «Schüler könnten falsche Schlüsse ziehen»)
    if (lat < -11 && lat > -36 && lon > 40 && lon < 66) return "afrika";
    for (const n of NAMEN){ const [a, b, c, d] = REGIONEN[n].box; if (lon >= a && lon <= c && lat >= b && lat <= d) return n; }
    // Meer und Ränder: nächstgelegene Region
    let best = "europa", min = Infinity;
    for (const n of NAMEN){
      const [a, b, c, d] = REGIONEN[n].box;
      const dx = Math.max(a - lon, 0, lon - c), dy = Math.max(b - lat, 0, lat - d), dd = dx * dx + dy * dy;
      if (dd < min){ min = dd; best = n; }
    }
    return best;
  }
  const regionVonOrt = id => ORT[id] ? region(ORT[id][0], ORT[id][1]) : "europa";
  const offenRegion = n => !aktiv() || S.nebel.offen.includes(n);
  function offen(art, id){
    if (!aktiv()) return true;
    const key = art === "fab" ? "f_" + id : id;
    return offenRegion(regionVonOrt(key));
  }
  const imNebel = (x, y) => aktiv() && !offenRegion(region(...lonLat(x, y)));

  /* ---------- Sechseck-Nebel (eigene SVG-Ebene über der Karte) ---------- */
  const HR = 22, HW = Math.sqrt(3) * HR, SPALTEN = Math.ceil(KARTE_B / HW) + 1, ZEILEN = Math.ceil(KARTE_H / (1.5 * HR)) + 1;
  const HEX = [0,1,2,3,4,5].map(k => { const a = Math.PI / 180 * (60 * k - 90); return (HR * Math.cos(a)).toFixed(1) + "," + (HR * Math.sin(a)).toFixed(1); }).join(" ");
  const ruhig = () => (typeof OPT !== "undefined" && OPT.anim === 0) || matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Fester Zufall pro Feld: die Wolken sehen bei jedem Neuzeichnen gleich aus
  const zufallVon = n => { let a = (n * 2654435761) >>> 0 || 1; return () => (a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296; };
  function ball(x, cx, cy, rad, innen, mitte, aussen){
    const g = x.createRadialGradient(cx - rad * .25, cy - rad * .35, rad * .1, cx, cy, rad);
    g.addColorStop(0, innen); g.addColorStop(.65, mitte); g.addColorStop(1, aussen);
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.fill();
  }
  /* Leistung: jeder Ballen als fertiges Stempelbild (einmal gemalt, dann nur kopiert). Hunderte Verläufe einzeln
     zu rechnen kostete beim ersten Blick auf die Firma-Karte am Schul-PC über 2 s. */
  const STEMPEL_R = 72, stempel = {};
  function stempelVon(art){
    if (stempel[art]) return stempel[art];
    const c = document.createElement("canvas"); c.width = c.height = STEMPEL_R * 2;
    const x = c.getContext("2d"), m = STEMPEL_R;
    if (art === "decke"){ const g = x.createRadialGradient(m, m, 0, m, m, m);
      g.addColorStop(0, "rgba(205,219,227,1)"); g.addColorStop(.6, "rgba(205,219,227,.96)"); g.addColorStop(1, "rgba(205,219,227,0)");
      x.fillStyle = g; x.fillRect(0, 0, m * 2, m * 2); }
    else if (art === "schatten") ball(x, m, m, m, "rgba(96,124,140,.32)", "rgba(96,124,140,.18)", "rgba(96,124,140,0)");
    else ball(x, m, m, m, "rgba(255,255,255,1)", "rgba(240,245,248,.96)", "rgba(222,232,238,0)");
    return stempel[art] = c;
  }
  const stempeln = (x, art, cx, cy, r) => x.drawImage(stempelVon(art), cx - r, cy - r, r * 2, r * 2);
  /* Rand (9.12.2026, Matty: «Nebel optimieren»): Die Wolken hörten am Kartenrand mit einer geraden Kante auf, am PC
     sah die Karte darum wie ein Kasten aus. Jetzt ist das Wolkenbild RAND Einheiten grösser als die Karte; draussen
     werden die Ballen nach aussen kleiner, durchsichtiger und lückiger, der Nebel läuft weich ins Meer aus. */
  const RAND = 70;
  function wolkenMalen(zellen, randZellen = []){
    const F = 1, c = document.createElement("canvas");   // weiche Ballen: 1 Pixel pro Karteneinheit reicht (¼ der Malarbeit)
    c.width = (KARTE_B + 2 * RAND) * F; c.height = (KARTE_H + 2 * RAND) * F; c.className = "nebelwolken"; c.setAttribute("aria-hidden", "true");
    const x = c.getContext("2d", {willReadFrequently:true}); x.scale(F, F); x.translate(RAND, RAND);
    // 1. dichte Decke darunter, damit zwischen den Ballen nichts von der Karte durchscheint; Rand läuft weich aus
    for (const z of zellen) stempeln(x, "decke", z.x, z.y, HR * 1.55);
    const ballen = [];
    for (const z of zellen){ const r = zufallVon(z.i + 7);
      for (let k = 0; k < 3; k++) ballen.push({x:z.x + (r() - .5) * HW, y:z.y + (r() - .5) * HR * 1.2, r:HR * (.62 + r() * .5), a:1}); }
    // Ausserhalb der Karte: je weiter draussen (f von 1 bis 0), desto kleiner, blasser und seltener
    for (const z of randZellen){ const r = zufallVon(z.i + 7), f = 1 - z.aussen / RAND;
      if (f <= 0) continue;
      x.globalAlpha = f * f; stempeln(x, "decke", z.x, z.y, HR * (.7 + .8 * f)); x.globalAlpha = 1;
      for (let k = 0; k < 3; k++){ const bx = z.x + (r() - .5) * HW, by = z.y + (r() - .5) * HR * 1.2, br = HR * (.62 + r() * .5) * (.45 + .55 * f);
        if (r() < f + .15) ballen.push({x:bx, y:by, r:br, a:Math.min(1, f * 1.3)}); } }
    // 2. Schatten unter den Ballen (nach unten rechts), 3. die Ballen: oben weiss, zum Rand bläulich
    for (const b of ballen){ x.globalAlpha = b.a; stempeln(x, "schatten", b.x + 3, b.y + 5, b.r); }
    for (const b of ballen){ x.globalAlpha = b.a; stempeln(x, "ballen", b.x, b.y, b.r); }
    x.globalAlpha = 1;
    return c;
  }
  const ZELLEN = [];
  for (let r = 0; r < ZEILEN; r++) for (let c = 0; c < SPALTEN; c++){
    const x = HW * (c + .5 * (r & 1)), y = 1.5 * HR * r;
    ZELLEN.push({x, y, region:region(...lonLat(x, y))});
  }
  /* Zellen im Rand ausserhalb der Karte: nur fürs Malen (eigene Liste, damit die Nummern in S.nebel.gesehen gleich
     bleiben). Region = die des nächsten Punkts am Kartenrand; aussen = Abstand von der Karte */
  const RAND_ZELLEN = [];
  { const r0 = -Math.ceil(70 / (1.5 * HR)), c0 = -Math.ceil(70 / HW) - 1;
    for (let r = r0; r < ZEILEN - r0; r++) for (let c = c0; c < SPALTEN - c0; c++){
      const x = HW * (c + .5 * (r & 1)), y = 1.5 * HR * r;
      const kx = Math.min(KARTE_B, Math.max(0, x)), ky = Math.min(KARTE_H, Math.max(0, y)), aussen = Math.hypot(x - kx, y - ky);
      if (aussen <= 0 || aussen > 70) continue;
      RAND_ZELLEN.push({x, y, aussen, i:100000 + (r - r0) * 1000 + (c - c0), region:region(...lonLat(kx, ky))});
    } }
  let ebene = null, gezeichnet = "", nebelGesehen = null;
  function ebeneHolen(){
    const welt = document.getElementById("welt"), karte = welt?.querySelector(":scope > svg.weltkarte");
    if (!karte) return null;
    if (ebene && ebene.isConnected) return ebene;
    ebene = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    ebene.setAttribute("class", "nebelebene");
    ebene.setAttribute("viewBox", `0 0 ${KARTE_B} ${KARTE_H}`);
    ebene.setAttribute("aria-hidden", "true");
    (welt.querySelector(":scope > svg.lieferebene") || karte).after(ebene);
    gezeichnet = "";
    return ebene;
  }
  function nebelZeichnen(){
    const el = aktiv() ? ebeneHolen() : null;
    if (!aktiv()){ document.querySelectorAll("#welt > svg.nebelebene, #welt > canvas.nebelwolken, #welt > .expedition-chip").forEach(e => e.remove()); ebene = null; return; }
    if (!el) return;
    const gesehen = new Set(S.nebel.gesehen || []);
    const stand = S.nebel.offen.join(",") + "|" + gesehen.size;
    if (stand === gezeichnet) return;
    const vorher = gezeichnet ? new Set(gezeichnet.split("|")[0].split(",")) : null;
    const vorherGesehen = nebelGesehen; nebelGesehen = gesehen;
    gezeichnet = stand;
    // Wolkendecke wie über dem 3D-Dorf: weisse, weiche Wolkenballen mit leichtem Schatten, als ein Bild gemalt.
    // Gesehene Küstenfelder (Schiffsroute) bleiben frei.
    const zellen = ZELLEN.map((z, i) => ({...z, i})).filter(z => !offenRegion(z.region) && !gesehen.has(z.i));
    el.innerHTML = "";
    const neu = wolkenMalen(zellen, RAND_ZELLEN.filter(z => !offenRegion(z.region))), alt = el.parentNode.querySelector(":scope > canvas.nebelwolken");
    el.before(neu);
    // Neues Gebiet: die alte Wolkendecke liegt noch darüber und löst sich langsam auf
    if (alt){ if (vorher && !ruhig()){ alt.parentNode.insertBefore(alt, el); alt.classList.add("weg"); setTimeout(() => alt.remove(), 1800); } else alt.remove(); }
    chipsZeichnen(); schiffZeichnen();
  }

  /* ---------- In den Nebel tippen: Reise zu diesem Kontinent anbieten ----------
     Wie die Pins: nur ein Tippen, kein Ziehen der Karte (Weg unter 8 px) */
  let tippStart = null;
  document.addEventListener("pointerdown", e => { tippStart = e.target.closest?.("#welt") ? [e.clientX, e.clientY] : null; }, true);
  document.addEventListener("click", e => {
    const welt = document.getElementById("welt");
    if (!aktiv() || !welt || !tippStart || Math.hypot(e.clientX - tippStart[0], e.clientY - tippStart[1]) > 8) return;
    if (!e.target.closest?.("#welt") || e.target.closest("button, .pin, a, input")) return;
    const r = welt.getBoundingClientRect(), x = (e.clientX - r.left) / (r.width / KARTE_B), y = (e.clientY - r.top) / (r.height / KARTE_H);
    if (!imNebel(x, y)) return;
    const n = region(...lonLat(x, y));
    if (offenRegion(n)) return;
    e.stopPropagation(); fragen(n);
  });

  /* ---------- Expeditions-Knöpfe auf der Karte ---------- */
  function chipsZeichnen(){
    const welt = document.getElementById("welt");
    if (!welt) return;
    welt.querySelectorAll(":scope > .expedition-chip").forEach(e => e.remove());
    if (!aktiv()) return;
    for (const n of NAMEN){
      if (offenRegion(n)) continue;
      const [x, y] = punkt(...REGIONEN[n].mitte), u = S.nebel.unterwegs;
      const b = document.createElement("button");
      const aufgabe = typeof hinweisZiel === "function" && hinweisZiel() === "expedition:" + n;   // Einführung zeigt hierhin
      b.type = "button"; b.className = "expedition-chip" + (u && u.region === n ? " unterwegs" : n === empfohlen() || aufgabe ? " empfohlen" : "");
      b.style.left = x.toFixed(1) + "px"; b.style.top = y.toFixed(1) + "px";
      b.dataset.region = n;
      b.innerHTML = u && u.region === n
        ? `<b>${t("region." + n)}</b><small>${t("unterwegs-kurz", {tage:u.rest})}</small>`
        : `<b>${t("region." + n)}</b><small>${t("erkunden-kurz")}</small>`;
      b.addEventListener("click", e => { e.stopPropagation(); fragen(n); });
      b.addEventListener("pointerdown", e => e.stopPropagation());
      welt.append(b);
    }
  }

  /* ---------- Schiff: fährt sichtbar zum gewählten Kontinent und deckt unterwegs Küsten auf ----------
     Start im Hafen Hamburg. Wegpunkte (Länge, Breite) über das Meer; Zielhäfen: Lobito (Angola, Bahn nach
     Katanga), Santos (Brasilien), New York, Singapur (über Suez), Fremantle (Australien). */
  const UEBER_KANAL = [[9.9, 53.6], [7.5, 54.2], [2.5, 51.3], [-5.5, 49.5]];
  const NACH_SUEZ = [[-11, 43], [-9.5, 37], [-5.6, 35.9], [5, 37.6], [15, 36.4], [25, 34], [32.3, 31.4], [33, 28], [38, 20], [43.3, 12.6], [52, 12.5], [65, 12], [78, 7]];
  const ROUTEN = {
    afrika:[...UEBER_KANAL, [-11, 43], [-14, 34], [-19, 22], [-20, 12], [-12, 3], [2, -1], [9, -6], [13.4, -12.3]],
    suedamerika:[...UEBER_KANAL, [-15, 40], [-25, 22], [-32, 3], [-36, -8], [-40, -20], [-46.3, -24]],
    nordamerika:[...UEBER_KANAL, [-20, 48], [-40, 44], [-60, 41], [-74, 40.5]],
    asien:[...UEBER_KANAL, ...NACH_SUEZ, [88, 6], [96, 6], [101.5, 2.5], [103.8, 1.3]],
    australien:[...UEBER_KANAL, ...NACH_SUEZ, [95, -2], [105, -12], [112, -22], [115.7, -32]]
  };
  const SICHT_R = 56;   // so weit sieht das Schiff an die Küste (Karten-Einheiten)
  const routeXY = n => ROUTEN[n].map(p => punkt(...p));
  function aufRoute(n, f){
    const p = routeXY(n), l = [0];
    for (let k = 1; k < p.length; k++) l.push(l[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
    const ziel = Math.max(0, Math.min(1, f)) * l[l.length - 1];
    for (let k = 1; k < p.length; k++) if (ziel <= l[k] || k === p.length - 1){
      const a = (ziel - l[k - 1]) / (l[k] - l[k - 1] || 1);
      return {x:p[k - 1][0] + (p[k][0] - p[k - 1][0]) * a, y:p[k - 1][1] + (p[k][1] - p[k - 1][1]) * a, links:p[k][0] < p[k - 1][0], laenge:l[l.length - 1], ziel};
    }
    return {x:p[0][0], y:p[0][1], links:false, laenge:0, ziel:0};
  }
  // Zellen in Sichtweite der bisher gefahrenen Strecke als «gesehen» merken (Küsten, nicht der ganze Kontinent)
  function kuesteSehen(n, f){
    const g = new Set(S.nebel.gesehen || []), weg = aufRoute(n, f);
    for (let s = 0; s <= weg.ziel; s += 8){
      const q = aufRoute(n, s / (weg.laenge || 1));
      ZELLEN.forEach((z, i) => { if (!g.has(i) && !offenRegion(z.region) && Math.hypot(z.x - q.x, z.y - q.y) <= SICHT_R) g.add(i); });
    }
    S.nebel.gesehen = [...g].sort((a, b) => a - b);
  }
  const tagMs = () => typeof SPIELTAG_MS !== "undefined" && typeof tempo !== "undefined" && tempo > 0 ? Math.max(120, SPIELTAG_MS / tempo * (100 / ((typeof OPT !== "undefined" && OPT.tempo) || 100))) : 600;
  /* Containerschiff schräg von oben (zeigt nach rechts, wird in Fahrtrichtung gedreht): Schatten, Kielwasser,
     Bugwelle, Rumpf mit roter Wasserlinie, Container mit dunkler Seitenfläche, Brücke mit Kamin */
  const SCHIFF_BILD = (() => {
    const farben = ["#cc7a45", "#2fae74", "#f5b73d", "#1a8dc9", "#c9473f", "#8e6bbf", "#2fae74", "#f5b73d"];
    let kisten = "";
    [-11, -4.5, 2, 8.5].forEach((x, k) => [-5.4, .2].forEach((y, r) => { const f = farben[(k * 2 + r) % farben.length];
      kisten += `<rect x="${x}" y="${y + 1.3}" width="6" height="4.6" rx=".6" fill="#000" opacity=".28"/><rect x="${x}" y="${y}" width="6" height="4.6" rx=".6" fill="${f}"/><path d="M${x + .8} ${y + 1.2} h4.4 M${x + .8} ${y + 2.4} h4.4 M${x + .8} ${y + 3.6} h4.4" stroke="#fff" stroke-opacity=".28" stroke-width=".5"/>`; }));
    return `<div class="nb-rumpf"><svg viewBox="-44 -22 84 44"><g transform="scale(1 1.35)">
      <g class="nb-kielwasser" fill="none" stroke-linecap="round"><path d="M-27 0 H-43" stroke="#fff" stroke-opacity=".35" stroke-width="7"/><path d="M-25 -5 L-42 -15 M-25 5 L-42 15" stroke="#fff" stroke-opacity=".7" stroke-width="1.8"/></g>
      <path d="M-26 -6 H16 Q27 -5 30 1 Q27 8 16 9 H-26 Q-29 2 -26 -6Z" fill="#06202e" opacity=".35" transform="translate(2 3)"/>
      <path class="nb-bug" d="M23 -9 Q33 0 23 9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
      <path d="M-27 -8 H16 Q28 -6 31 0 Q28 6 16 8 H-27 Q-30 0 -27 -8Z" fill="#173743"/>
      <path d="M-27 7 H16 Q27 6 30.5 2" fill="none" stroke="#c9473f" stroke-width="1.8"/>
      <path d="M-25 -6.2 H15 Q24 -4.5 27 0 Q24 4.5 15 6.2 H-25Z" fill="#2c6474"/>
      ${kisten}
      <rect x="-24" y="-5.2" width="9" height="11.4" rx="1" fill="#000" opacity=".28" transform="translate(1.2 1.4)"/><rect x="-24" y="-5.2" width="9" height="11.4" rx="1" fill="#fffaf0"/>
      <rect x="-17.6" y="-4" width="1.6" height="9" fill="#173743"/><circle cx="-21.5" cy="0.4" r="2.1" fill="#c9473f"/><circle cx="-21.5" cy="0.4" r="1" fill="#3a1410"/>
    </g></svg></div>`;
  })();
  function schiffZeichnen(){
    const welt = document.getElementById("welt"), u = aktiv() && S.nebel.unterwegs;
    let schiff = welt?.querySelector(":scope > .nb-schiff");
    const route = ebene?.querySelector(".nb-route");
    if (!u || !welt){ schiff?.remove(); route?.remove(); return; }
    const f = 1 - u.rest / (u.dauer || 1), q = aufRoute(u.region, f);
    if (!schiff){
      schiff = document.createElement("div"); schiff.className = "nb-schiff"; schiff.setAttribute("aria-hidden", "true");
      schiff.innerHTML = SCHIFF_BILD;
      schiff.style.left = q.x.toFixed(1) + "px"; schiff.style.top = q.y.toFixed(1) + "px";
      welt.append(schiff);
    }
    schiff.style.transitionDuration = Math.round(tagMs() * .95) + "ms";
    schiff.style.left = q.x.toFixed(1) + "px"; schiff.style.top = q.y.toFixed(1) + "px";
    // Bug zeigt in Fahrtrichtung (ein Stück weiter auf der Route nachsehen)
    const vor = aufRoute(u.region, Math.min(1, f + .02)), w = Math.atan2(vor.y - q.y, vor.x - q.x) * 180 / Math.PI;
    if (Math.hypot(vor.x - q.x, vor.y - q.y) > .5){
      const alt = +(schiff.dataset.w || w); let neu = w; while (neu - alt > 180) neu -= 360; while (neu - alt < -180) neu += 360;   // kürzester Weg
      schiff.dataset.w = neu.toFixed(1); schiff.style.setProperty("--w", neu.toFixed(1) + "deg"); }
    if (ebene){
      let g = route;
      if (!g){ g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("class", "nb-route"); ebene.append(g); }
      const d = "M" + routeXY(u.region).map(p => p.map(v => v.toFixed(1)).join(" ")).join(" L");
      g.innerHTML = `<path d="${d}" class="nb-route-plan"/><path d="${d}" class="nb-route-weg" pathLength="1" style="stroke-dasharray:${f.toFixed(3)} 1"/>`;
    }
  }

  /* ---------- Expedition starten ---------- */
  let fenster = null;
  /* Reisekosten nur nach Entfernung (REGIONEN.kosten, .tage). Den Hochseefrachter als Zusatzkauf gibt es
     nicht mehr (3.12.2026): er verwirrte («220'000») und brachte fürs Lernziel nichts. S.nebel.hochsee aus
     alten Spielständen wird noch angenommen, aber nicht mehr gebraucht. */
  const reiseKosten = n => REGIONEN[n].kosten;
  function fragen(n){
    if (!aktiv() || offenRegion(n)) return;
    const u = S.nebel.unterwegs, r = REGIONEN[n];
    if (!fenster){
      fenster = document.createElement("div");
      fenster.className = "ueberlage expedition-fenster"; fenster.hidden = true;
      document.body.append(fenster);
      fenster.addEventListener("click", e => {
        const b = e.target.closest("[data-nb]");
        if (e.target === fenster || (b && b.dataset.nb === "zu")){ fenster.hidden = true; fensterKlasse?.(); return; }
        if (b && b.dataset.nb === "los"){ starten(b.dataset.region); fenster.hidden = true; fensterKlasse?.(); }
      });
    }
    const kosten = reiseKosten(n), zuWenig = S.kasse < kosten;
    fenster.innerHTML = `<div class="tafel"><header class="tafel-kopf"><div class="tafel-titel"><h2>${t("titel", {region:t("region." + n)})}</h2></div>
      <button type="button" class="xzu" data-nb="zu" aria-label="${textVon("html.aria.schliessen")}">${typeof IK !== "undefined" ? IK.x : "×"}</button></header>
      <div class="nb-inhalt"><p>${t("text." + n)}</p><p class="nb-sicht">${t("sicht." + n)}</p>
      ${u ? `<p class="nb-hinweis">${t("schon-unterwegs", {region:t("region." + u.region), tage:u.rest})}</p>`
        : `${kaufBudget(kosten)}<button type="button" class="nb-los" data-nb="los" data-region="${n}" ${zuWenig ? "disabled" : ""}>${t("starten", {kosten:geldMarke(kosten), tage:r.tage})}</button>`}</div></div>`;
    fenster.hidden = false; fensterKlasse?.();
  }
  function starten(n){
    if (!aktiv() || offenRegion(n) || S.nebel.unterwegs) return;
    const r = REGIONEN[n], kosten = reiseKosten(n);
    if (S.kasse < kosten) return;
    S.kasse -= kosten; S.ausgegeben += kosten;
    S.nebel.unterwegs = {region:n, rest:r.tage, dauer:r.tage};
    kuesteSehen(n, 0);
    notiz(t("gestartet", {region:t("region." + n), tage:r.tage}), "geld");
    window.__erzweltErfolgFeier?.kaufTon?.();
    if (typeof tempo !== "undefined" && tempo === 0) tempoSetzen(1);
    speichern(); chipsZeichnen(); karteAuf(); zeichnen();
  }
  function ankommen(){
    const u = S.nebel.unterwegs;
    S.nebel.unterwegs = null;
    if (!S.nebel.offen.includes(u.region)) S.nebel.offen.push(u.region);
    // kurz: die Orte stehen ohnehin als Pins auf der Karte, die Bewilligung erklärt schon das Expeditionsfenster
    const n = MINEN.filter(m => regionVonOrt(m.id) === u.region).length;
    notiz(t(n === 1 ? "erkundet-1" : "erkundet", {region:t("region." + u.region), n}), "gut");
    window.__erzweltErfolgFeier?.kaufTon?.();
    nebelZeichnen(); pinsPruefen(); speichern();
    // Kamera zur günstigsten Mine dort, die fürs Ladekabel noch fehlt (Afrika: Katanga, Südamerika: San Rafael …)
    const brauch = new Set((PRODUKT[typeof START_PRODUKT !== "undefined" ? START_PRODUKT : "kabel"]?.rezept && Object.keys(PRODUKT[START_PRODUKT].rezept)) || []);
    const ziel = MINEN.filter(m => regionVonOrt(m.id) === u.region && brauch.has(m.mat)).sort((a, b) => a.erschliessung - b.erschliessung)[0];
    if (typeof zeigeAuf === "function" && ziel) zeigeAuf(ziel.id, 1.15);
    zeichnen();
  }
  (window.__erzweltTagTeile ||= {}).nebel = () => {
    if (!aktiv() || !S.nebel.unterwegs) return;
    const u = S.nebel.unterwegs;
    u.rest--;
    kuesteSehen(u.region, 1 - u.rest / (u.dauer || 1));
    if (u.rest <= 0) ankommen(); else { chipsZeichnen(); nebelZeichnen(); schiffZeichnen(); missionStand = ""; missionZeichnen(); }
  };

  /* ---------- Pins unter Nebel ausblenden ---------- */
  function pinsPruefen(){
    for (const pin of document.querySelectorAll("#welt .pin[data-pin][data-id]")){
      // !!: aktiv() kann undefined sein (Spiel ohne Nebel); sonst wurde die Klasse bei jedem Zeichnen an allen Pins
      // umgeschaltet (Neuberechnung aller Pins bei jedem Spieltag)
      const zu = !!(aktiv() && !offen(pin.dataset.pin, pin.dataset.id));
      if (pin.classList.contains("im-nebel") !== zu) pin.classList.toggle("im-nebel", zu);
    }
  }
  /* Nach jedem Zeichnen und nach den Pins (module/karte.js) */
  Object.assign((window.__erzweltKarteTeile ||= {}), {
    nebel(){ nebelZeichnen(); pinsPruefen(); missionZeichnen(); },
    nebelPins:pinsPruefen
  });
  // Ziel unter Nebel (z. B. Tutorial-Ziel Katanga vor der Expedition): Kamera zeigt Europa und Afrika
  function europaZeigen(){
    if (typeof ansicht === "undefined" || typeof sicht === "undefined") return;
    // Europa und der Afrika-Knopf im freien Streifen zwischen Kopfleiste und Expeditions-Karte (unten)
    const [mx, my] = punkt(16, 33), z = sicht.clientWidth < 600 ? 1 : 1.3;
    const s = sicht.getBoundingClientRect(), hud = document.getElementById("hud")?.getBoundingClientRect();
    const k = document.querySelector(".expedition-karte:not([hidden])")?.getBoundingClientRect();
    const oben = hud ? hud.bottom - s.top : 0, unten = k ? k.top - s.top : (typeof kartenSichthoehe === "function" ? kartenSichthoehe() : s.height);
    ansicht.z = z; ansicht.x = sicht.clientWidth / 2 - mx * z;
    ansicht.y = (oben + unten) / 2 - my * z;
    if (typeof ansichtAnwenden === "function") ansichtAnwenden();
  }
  /* Ort unter Nebel: Europa zeigen statt dorthin fahren (module/karte.js) */
  window.__erzweltKarteTeile.zeigeAufVor = id => {
    if (!(aktiv() && ORT[id] && !offenRegion(regionVonOrt(id)))) return false;
    europaZeigen();
    return true;
  };
  // Knöpfe behalten ihre Bildschirmgrösse wie die Pins (module/karte.js)
  window.__erzweltKarteTeile.nebelGroesse = function(){
    const k = Math.max(0.62, Math.min(1, 0.45 + ansicht.z * 0.55));
    const welt = document.getElementById("welt"), wert = (k / ansicht.z).toFixed(3);
    if (welt && welt.style.getPropertyValue("--nb-s") !== wert) welt.style.setProperty("--nb-s", wert);   // beim Verschieben gleich
  };

  const karteAuf = () => { if (typeof aktiveSeite !== "undefined" && aktiveSeite !== "karte" && typeof seiteWechseln === "function") seiteWechseln("karte"); };

  /* ---------- Expeditions-Aufgabe vor dem Tutorial ---------- */
  let karte = null, missionStand = "", pauseVorher = null;
  const startFehlt = () => fehlend(typeof START_PRODUKT !== "undefined" ? START_PRODUKT : "kabel");
  // Empfohlenes erstes Ziel: der Kontinent mit den meisten fehlenden Rohstoffen, bei Gleichstand der günstigere
  // (beim Start Afrika: Kupfer, Zinn und Bauxit). Gold markiert wie in der Bauliste; die Wahl bleibt frei.
  function empfohlen(){
    if (!aktiv() || S.nebel.unterwegs || S.nebel.offen.length !== 1) return null;
    const fehlt = startFehlt();
    const zahl = n => fehlt.filter(x => x.regionen.includes(n)).length;
    return NAMEN.filter(n => !offenRegion(n) && zahl(n) > 0).sort((a, b) => zahl(b) - zahl(a) || reiseKosten(a) - reiseKosten(b))[0] || null;
  }
  function missionZeichnen(){
    const fehlt = aktiv() ? startFehlt() : [];
    const zeigen = aktiv() && (fehlt.length > 0 || S.nebel.unterwegs && S.nebel.offen.length === 1) && typeof spielAktiv !== "undefined" && spielAktiv &&
      (typeof aktiveSeite === "undefined" || aktiveSeite === "karte") && !(typeof offenesBlatt !== "undefined" && offenesBlatt);
    document.body.classList.toggle("expedition-auf", !!zeigen);
    if (!karte){
      karte = document.createElement("section");
      karte.className = "expedition-karte"; karte.setAttribute("aria-live", "polite");
      document.getElementById("spiel")?.append(karte);
      karte.addEventListener("click", e => { const b = e.target.closest("[data-nb-ziel]"); if (b) fragen(b.dataset.nbZiel); });
    }
    karte.hidden = !zeigen;
    // Solange man das erste Ziel wählt, steht die Zeit (Durchspielen 4.12.2026: Tag 2 → 11 beim Lesen, die Tage
    // fehlten danach im Etappenziel). Sobald das Schiff fährt oder die Karte weg ist, läuft sie im alten Tempo weiter.
    const waehlt = zeigen && !S.nebel.unterwegs;
    if (waehlt && pauseVorher === null && typeof tempo !== "undefined" && tempo > 0){ pauseVorher = tempo; tempoSetzen(0); }
    else if (!waehlt && pauseVorher !== null){ const v = pauseVorher; pauseVorher = null; if (tempo === 0) tempoSetzen(v); }
    if (!zeigen) return;
    const u = S.nebel.unterwegs;
    // Ziele: Kontinente unter Nebel, die etwas vom Fehlenden haben – günstigste zuerst
    const ziele = NAMEN.filter(n => !offenRegion(n)).map(n => ({n, hat:fehlt.filter(x => x.regionen.includes(n)).map(x => MATERIAL[x.k]?.name || x.k)}))
      .filter(z => z.hat.length).sort((a, b) => reiseKosten(a.n) - reiseKosten(b.n));
    const stand = JSON.stringify([u, S.kasse, ziele.map(z => z.n + z.hat.join())]);
    if (stand === missionStand) return;
    missionStand = stand;
    const erste = S.nebel.offen.length === 1;
    karte.innerHTML = `<small>${t("mission-art")}</small><b>${erste ? t("mission-titel") : t("mission-titel-mehr")}</b><p>${erste ? t("mission-text") : t("mission-fehlt", {liste:fehlt.map(x => MATERIAL[x.k]?.name || x.k).join(", ")})}</p>` + (u
      ? `<p class="nb-unterwegs">${t("unterwegs", {region:t("region." + u.region), tage:u.rest})}</p><div class="nb-balken"><i style="width:${Math.round((1 - u.rest / u.dauer) * 100)}%"></i></div>`
      : `<div class="nb-ziele">${ziele.map(z => { const r = REGIONEN[z.n], tipp = z.n === empfohlen();
          return `<button type="button" class="nb-ziel${tipp ? " empfohlen" : ""}" data-nb-ziel="${z.n}" ${S.kasse < reiseKosten(z.n) ? "disabled" : ""}><b>${t("region." + z.n)}${tipp ? ` <em>${t("ziel-empfohlen")}</em>` : ""}</b><span>${t("ziel-hat", {liste:z.hat.join(", ")})}</span><small>${t("ziel-reise", {tage:r.tage, kosten:geldMarke(reiseKosten(z.n))})}</small></button>`; }).join("")}</div>`);
  }

  /* ---------- Weitere Kontinente: Hinweis und Katalog ---------- */
  // Für welche Materialien eines Produkts gibt es noch keine sichtbare Rohstoffquelle – und wo lägen sie?
  function fehlend(produkt){
    const out = [];
    for (const k of Object.keys(PRODUKT[produkt]?.rezept || {})){
      const minen = MINEN.filter(m => m.mat === k);
      if (minen.some(m => offen("mine", m.id))) continue;
      out.push({k, regionen:[...new Set(minen.map(m => regionVonOrt(m.id)))]});
    }
    return out;
  }
  const regionenText = l => l.map(n => t("region." + n)).join(t("oder"));
  let hinweisRegion = null;   // Region, auf die der aktuelle Expeditions-Hinweis zeigt («Ziel zeigen»)
  /* Fehlt einer Fabrik ein Rohstoff aus einer unerkundeten Region: Expedition als nächster Schritt (module/wissen.js) */
  (window.__erzweltWissenTeile ||= {}).expeditionSchritt = function(){
    hinweisRegion = null;
    if (aktiv() && !(typeof tutorialLaeuft === "function" && tutorialLaeuft())){
      for (const f of S.fabriken || []){
        const fe = fehlend(f.produkt)[0];
        if (!fe) continue;
        const u = S.nebel.unterwegs;
        if (u){ hinweisRegion = u.region; return [t("hint-unterwegs-titel"), t("hint-unterwegs", {region:t("region." + u.region), tage:u.rest})]; }
        const mat = MATERIAL[fe.k]?.name || fe.k;
        hinweisRegion = fe.regionen[0];
        return [t("hint-titel", {mat}), t("hint-text", {mat, regionen:regionenText(fe.regionen), region:t("region." + fe.regionen[0])})];
      }
    }
    return null;
  };
  // «Ziel zeigen» (objective-guide.js klickt die Aufgabenkarte): zum Expeditions-Knopf fahren
  function regionZeigen(n){
    if (typeof ansicht === "undefined" || typeof sicht === "undefined") return;
    const [mx, my] = punkt(...REGIONEN[n].mitte), z = 1;
    const h = typeof kartenSichthoehe === "function" ? kartenSichthoehe() : sicht.clientHeight;
    ansicht.z = z; ansicht.x = sicht.clientWidth / 2 - mx * z; ansicht.y = h * .6 - my * z;
    if (typeof ansichtAnwenden === "function") ansichtAnwenden();
    const chip = document.querySelector(`#welt > .expedition-chip[data-region="${n}"]`);
    if (chip){ chip.classList.remove("winkt"); void chip.offsetWidth; chip.classList.add("winkt"); }
  }
  document.addEventListener("click", e => {
    if (!hinweisRegion || !aktiv() || offenRegion(hinweisRegion)) return;
    const q = e.target.closest?.("#quest");
    if (!q || e.target.closest("button:not(.objective-guide-action)")) return;
    e.stopPropagation(); e.preventDefault();
    regionZeigen(hinweisRegion);
  }, true);
  /* Fabrik-Katalog (module/blatt.js → fester Platz {expedition}): Produkt mit Rohstoff aus unerkundetem Gebiet.
     Hinweis und Knopf zur Expedition schon vor dem Bauen, damit niemand eine Fabrik ohne Rohstoff kauft. */
  (window.__erzweltBlattTeile ||= {}).expedition = function(p){
    if (!aktiv()) return "";
    const fe = fehlend(p);
    if (!fe.length) return "";
    const liste = fe.map(x => `${MATERIAL[x.k]?.name || x.k} (${regionenText(x.regionen)})`).join(", ");
    const ziel = fe[0].regionen.find(n => !offenRegion(n)) || fe[0].regionen[0], u = S.nebel.unterwegs;
    const weiter = u && fe.every(x => x.regionen.includes(u.region))
      ? `<span>${t("katalog-unterwegs", {region:t("region." + u.region), tage:u.rest})}</span>`
      : `<button type="button" class="nb-katalog-knopf" data-nb-expedition="${ziel}">${t("katalog-knopf", {region:t("region." + ziel)})}</button>`;
    return `<div class="nb-braucht"><p>${t("katalog", {liste})}</p>${weiter}</div>`;
  };
  document.addEventListener("click", e => {
    const b = e.target.closest?.("[data-nb-expedition]");
    if (!b || !aktiv()) return;
    e.preventDefault(); e.stopPropagation();
    if (typeof blattZu === "function") blattZu();
    karteAuf(); regionZeigen(b.dataset.nbExpedition); fragen(b.dataset.nbExpedition);
  }, true);

  /* ---------- Spielstand prüfen ---------- */
  function pruefen(x){
    if (!x || typeof x !== "object" || !Array.isArray(x.offen) || x.offen.length > NAMEN.length || x.offen.some(n => !NAMEN.includes(n))) return false;
    if (x.hochsee !== undefined && typeof x.hochsee !== "boolean") return false;
    if (x.gesehen !== undefined && (!Array.isArray(x.gesehen) || x.gesehen.length > ZELLEN.length || x.gesehen.some(i => !Number.isInteger(i) || i < 0 || i >= ZELLEN.length))) return false;
    if (x.unterwegs === null || x.unterwegs === undefined) return true;
    const u = x.unterwegs;
    return typeof u === "object" && NAMEN.includes(u.region) && Number.isInteger(u.rest) && u.rest >= 0 && u.rest <= 60 && Number.isInteger(u.dauer) && u.dauer <= 60;
  }

  const stil = document.createElement("style");
  stil.id = "erzwelt-nebel-style";
  stil.textContent = `
    #welt > svg.nebelebene{position:absolute;left:0;top:0;width:1000px;height:560px;pointer-events:none;overflow:visible}
    #welt > canvas.nebelwolken{position:absolute;left:-70px;top:-70px;width:1140px;height:700px;pointer-events:none;transition:opacity 1.6s ease-in}
    #welt > canvas.nebelwolken.weg{opacity:0}
    #welt .pin.im-nebel{display:none}
    /* --nb-s (Massstab der Knöpfe) vererbt sich nicht: sonst musste der Browser bei jedem Zoomschritt alle Formen
       der Karte neu durchgehen (Schul-PC ≈ 40 ms pro Schritt). Nur die direkten Kinder holen sich den Wert. */
    @property --nb-s{syntax:"<number>";inherits:false;initial-value:1}
    #welt > .expedition-chip,#welt > .nb-schiff,#welt > .geld-plus{--nb-s:inherit}
    .expedition-chip{position:absolute;z-index:6;transform:translate(-50%,-50%) scale(var(--nb-s,1));transform-origin:50% 50%;
      display:grid;justify-items:center;gap:0;padding:7px 14px;border-radius:14px;border:2px solid #f5b73d;background:#0b3648ee;color:#fff;
      font-family:"Baloo 2",sans-serif;box-shadow:0 4px 12px #0006;cursor:pointer;white-space:nowrap}
    .expedition-chip b{font-size:15px;line-height:1.1}.expedition-chip small{font-size:11.5px;font-weight:700;color:#ffe3a1}
    .expedition-chip.unterwegs{border-color:#6fb8e0}
    .expedition-chip.winkt{animation:nbWinkt .7s ease-in-out 3}
    @keyframes nbWinkt{50%{box-shadow:0 0 0 8px #f5b73d88,0 4px 12px #0006}}
    .expedition-fenster .nb-inhalt{min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:10px 16px calc(env(safe-area-inset-bottom) + 16px);overflow-wrap:anywhere}
    .expedition-fenster .nb-inhalt > p{margin:0 0 10px}
    body:has(.expedition-fenster:not([hidden])) > #tutorial-lernfeedback{z-index:63}
    .expedition-fenster .nb-los,.expedition-karte .nb-los{display:flex;align-items:center;justify-content:center;width:100%;min-height:46px;margin-top:6px;
      border:0;border-radius:12px;background:#f5b73d;color:#3d2a00;font:800 var(--f1,15px)/1.2 "Baloo 2",sans-serif;box-shadow:0 3px 0 #b8841f}
    .nb-los:disabled{opacity:.5}
    .nb-hinweis{color:var(--grau,#6b6255);font-weight:700}
    body.expedition-auf #quest,body.expedition-auf #toasts{visibility:hidden}
    /* Unten über der Leiste: oben bleibt Europa sichtbar (die Karte lässt sich oben nicht weiter herunterziehen) */
    .expedition-karte{position:absolute;z-index:46;left:10px;right:62px;bottom:calc(var(--dockh,86px) + 10px);max-width:520px;
      background:var(--papier,#fffaf0);color:#192f36;border-radius:16px;padding:10px 13px;box-shadow:0 6px 16px #0005;border-left:5px solid #f5b73d}
    .expedition-karte[hidden]{display:none}
    .expedition-karte small{display:block;font-weight:800;color:#7a6a55;font-size:var(--f0,12px)}
    .expedition-karte b{display:block;font-family:"Baloo 2",sans-serif;font-size:var(--f2,16px);line-height:1.2}
    .expedition-karte p{margin:3px 0 0;font-weight:600;font-size:var(--f1,14px);line-height:1.4}
    .nb-braucht{margin:8px 0;padding:8px 10px;border-radius:12px;background:#fff2c9;color:#6b4a0a;font-weight:800;font-size:var(--f0,12.5px);display:grid;gap:6px}
    .nb-braucht p{margin:0}
    .nb-katalog-knopf{justify-self:start;min-height:40px;padding:6px 14px;border-radius:999px;border:2px solid #f5b73d;background:#0b3648;color:#fff;font:inherit;font-weight:800;cursor:pointer}
    .nb-schiff{position:absolute;z-index:7;width:80px;height:42px;margin:-21px 0 0 -40px;transform:scale(var(--nb-s,1));transition-property:left,top;transition-timing-function:linear;pointer-events:none}
    .nb-schiff .nb-rumpf{width:100%;height:100%;transform:rotate(var(--w,0deg));transition:transform .8s ease-in-out}
    .nb-schiff svg{display:block;width:100%;height:100%;overflow:visible;animation:nbSchaukeln 2.2s ease-in-out infinite;transform-origin:50% 50%}
    .nb-kielwasser{animation:nbKielwasser 1.4s ease-in-out infinite}
    .nb-bug{animation:nbBug 1.1s ease-in-out infinite}
    @keyframes nbSchaukeln{50%{transform:rotate(1.6deg) translateY(-.6px)}}
    @keyframes nbKielwasser{50%{opacity:.55}}
    @keyframes nbBug{50%{opacity:.45}}
    .nb-route-plan{fill:none;stroke:#fffaf0;stroke-opacity:.55;stroke-width:2;stroke-dasharray:3 6;stroke-linecap:round}
    .nb-route-weg{fill:none;stroke:#f5b73d;stroke-width:3;stroke-linecap:round}
    .nb-ziele{display:grid;gap:6px;margin-top:8px}
    /* Eine Zeile pro Ziel: Name · was es hat · Tage und Preis rechts; «empfohlen» als Fähnchen am Rand (Matty, 6.12.2026: stauchen) */
    .nb-ziel{position:relative;display:grid;grid-template-columns:auto 1fr auto;column-gap:8px;align-items:center;text-align:left;padding:8px 10px;border-radius:12px;border:2px solid #e3d7bf;background:#fff;color:#192f36;font:inherit}
    .nb-ziel.empfohlen{border:3px solid #f5b73d;background:#fff6dc}
    .nb-ziel b em{position:absolute;top:-10px;left:10px;font-style:normal;font-family:inherit;font-size:11px;line-height:16px;font-weight:800;background:#f5b73d;color:#3d2a00;border-radius:999px;padding:0 8px}
    .nb-ziel.empfohlen{margin-top:6px}
    .nb-ziel{column-gap:6px;padding:7px 8px}
    .nb-ziel > span{white-space:nowrap;overflow:hidden;text-overflow:clip}
    .nb-ziel.empfohlen:not(:disabled)::after,.expedition-chip.empfohlen::after{content:"";position:absolute;inset:-4px;border:3px solid #ffd23f;border-radius:inherit;pointer-events:none;animation:nbPuls 1.1s ease-in-out infinite}
    @keyframes nbPuls{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.04);opacity:.2}}
    .nb-ziel b{font-family:"Baloo 2",sans-serif;font-size:var(--f2,16px)}
    .nb-ziel > b{font-size:var(--f1,15px);white-space:nowrap}   /* nach «.nb-ziel b»: gleiche Spezifität, spätere Regel gewinnt */
    .nb-ziel > span{font-weight:700;font-size:var(--f0,12.5px);color:#1d5a30}   /* nur «hat …», nicht die Zahl im Geld-Abzeichen */
    .nb-ziel small .abzeichen{vertical-align:-1px}
    .nb-ziel small{font-weight:700;font-size:var(--f0,12px);color:#7a6a55;white-space:nowrap;text-align:right}
    .nb-ziel:disabled{opacity:.5}
    .nb-sicht{margin:6px 0;padding:7px 10px;border-radius:10px;background:#eef4f6;color:#294650;font-weight:600;font-size:var(--f0,13px);line-height:1.4}
    .nb-balken{height:8px;border-radius:99px;background:#00000014;margin-top:6px;overflow:hidden}
    .nb-balken i{display:block;height:100%;background:#2fbe7e;border-radius:inherit;transition:width .6s}
  `;
  document.head.append(stil);

  window.__erzweltNebel = {version:VERSION, regionen:REGIONEN, fehlend, regionZeigen, hinweisRegion:() => hinweisRegion, region, regionVonOrt, offen, offenRegion, imNebel, pruefen, starten, ankommen,
    europaZeigen, routen:ROUTEN, aufRoute, fragen, reiseKosten, zeichnen:() => { gezeichnet = ""; nebelZeichnen(); pinsPruefen(); missionZeichnen(); }};
})();
