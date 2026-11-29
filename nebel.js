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
    afrika:     {box:[-20, -36, 52, 34],  mitte:[20, 4],     kosten:50000,  tage:5},
    suedamerika:{box:[-92, -56, -30, 12], mitte:[-60, -14],  kosten:120000, tage:8},
    nordamerika:{box:[-170, 12, -50, 78], mitte:[-98, 32],  kosten:150000, tage:8},
    australien: {box:[110, -48, 180, -11],mitte:[134, -26],  kosten:150000, tage:10},
    asien:      {box:[45, -11, 180, 78],  mitte:[102, 28],    kosten:120000, tage:8}
  };
  const NAMEN = Object.keys(REGIONEN);
  const aktiv = () => typeof S !== "undefined" && S && S.nebel && Array.isArray(S.nebel.offen);
  const lonLat = (x, y) => [x / KARTE_B * 360 - 180, 78 - y / KARTE_H * 138];
  const punkt = (lon, lat) => [(lon + 180) / 360 * KARTE_B, (78 - lat) / 138 * KARTE_H];
  function region(lon, lat){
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
  const ZELLEN = [];
  for (let r = 0; r < ZEILEN; r++) for (let c = 0; c < SPALTEN; c++){
    const x = HW * (c + .5 * (r & 1)), y = 1.5 * HR * r;
    ZELLEN.push({x, y, region:region(...lonLat(x, y))});
  }
  let ebene = null, gezeichnet = "";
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
    if (!aktiv()){ document.querySelectorAll("#welt > svg.nebelebene, #welt > .expedition-chip").forEach(e => e.remove()); ebene = null; return; }
    if (!el) return;
    const stand = S.nebel.offen.join(",");
    if (stand === gezeichnet) return;
    const vorher = gezeichnet ? new Set(gezeichnet.split(",")) : null;
    gezeichnet = stand;
    let html = `<defs><symbol id="nb-wolke" viewBox="-22 -22 44 44"><g fill="#cfe3ea" opacity=".13"><circle cx="-6" cy="2" r="7"/><circle cx="3" cy="-2" r="8"/><circle cx="9" cy="5" r="5.5"/></g></symbol></defs>`;
    for (const z of ZELLEN){
      if (offenRegion(z.region) && !(vorher && !vorher.has(z.region))) continue;
      const neu = vorher && !vorher.has(z.region) && offenRegion(z.region);
      const m = REGIONEN[z.region].mitte, [mx, my] = punkt(...m);
      const verz = neu ? Math.min(1.6, Math.hypot(z.x - mx, z.y - my) / 260).toFixed(2) : 0;
      html += `<g class="nb-zelle${neu ? " lichtet" : ""}" style="${neu ? `animation-delay:${verz}s` : ""}" transform="translate(${z.x.toFixed(1)} ${z.y.toFixed(1)})">
        <polygon points="${HEX}"/><use href="#nb-wolke" x="-22" y="-22" width="44" height="44"/></g>`;
    }
    el.innerHTML = html;
    if (vorher) setTimeout(() => { el.querySelectorAll(".lichtet").forEach(g => g.remove()); }, 2800);
    chipsZeichnen();
  }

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
      b.type = "button"; b.className = "expedition-chip" + (u && u.region === n ? " unterwegs" : "");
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

  /* ---------- Expedition starten ---------- */
  let fenster = null;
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
    const zuWenig = S.kasse < r.kosten;
    fenster.innerHTML = `<div class="tafel"><button type="button" class="xzu" data-nb="zu" aria-label="Schliessen">${typeof IK !== "undefined" ? IK.x : "×"}</button>
      <h2>${t("titel", {region:t("region." + n)})}</h2><p>${t("text." + n)}</p><p class="nb-hinweis">${t("bewilligung")}</p>
      ${u ? `<p class="nb-hinweis">${t("schon-unterwegs", {region:t("region." + u.region), tage:u.rest})}</p>`
        : `<button type="button" class="nb-los" data-nb="los" data-region="${n}" ${zuWenig ? "disabled" : ""}>${t("starten", {kosten:chf(r.kosten), tage:r.tage})}</button>
           ${zuWenig ? `<p class="nb-hinweis">${t("zu-wenig-geld")}</p>` : ""}`}</div>`;
    fenster.hidden = false; fensterKlasse?.();
  }
  function starten(n){
    if (!aktiv() || offenRegion(n) || S.nebel.unterwegs) return;
    const r = REGIONEN[n];
    if (S.kasse < r.kosten) return;
    S.kasse -= r.kosten; S.ausgegeben += r.kosten;
    S.nebel.unterwegs = {region:n, rest:r.tage, dauer:r.tage};
    notiz(t("gestartet", {region:t("region." + n), tage:r.tage}), "geld");
    window.__erzweltErfolgFeier?.kaufTon?.();
    if (typeof tempo !== "undefined" && tempo === 0) tempoSetzen(1);
    speichern(); chipsZeichnen(); karteAuf(); zeichnen();
  }
  function ankommen(){
    const u = S.nebel.unterwegs;
    S.nebel.unterwegs = null;
    if (!S.nebel.offen.includes(u.region)) S.nebel.offen.push(u.region);
    const funde = MINEN.filter(m => regionVonOrt(m.id) === u.region).map(m => `${m.ort} (${MATERIAL[m.mat]?.name || m.mat})`);
    notiz(t("erkundet", {region:t("region." + u.region), funde:funde.slice(0, 6).join(", ")}), "gut");
    window.__erzweltErfolgFeier?.kaufTon?.();
    nebelZeichnen(); pinsPruefen(); speichern();
    if (typeof zeigeAuf === "function" && u.region === "afrika") zeigeAuf("katanga", 1.15);
    zeichnen();
  }
  (window.__erzweltTagTeile ||= {}).nebel = () => {
    if (!aktiv() || !S.nebel.unterwegs) return;
    S.nebel.unterwegs.rest--;
    if (S.nebel.unterwegs.rest <= 0) ankommen(); else chipsZeichnen();
  };

  /* ---------- Pins unter Nebel ausblenden ---------- */
  function pinsPruefen(){
    for (const pin of document.querySelectorAll("#welt .pin[data-pin][data-id]")){
      const zu = aktiv() && !offen(pin.dataset.pin, pin.dataset.id);
      if (pin.classList.contains("im-nebel") !== zu) pin.classList.toggle("im-nebel", zu);
    }
  }
  if (typeof pinsZeichnen === "function"){
    const alt = pinsZeichnen;
    pinsZeichnen = function(){ const out = alt.apply(this, arguments); pinsPruefen(); return out; };
  }
  // Nach jedem Zeichnen (module/karte.js ruft nur benannte Teile auf, darum hier umhüllen)
  if (typeof zeichnen === "function"){
    const alt = zeichnen;
    zeichnen = function(){ const out = alt.apply(this, arguments); nebelZeichnen(); pinsPruefen(); missionZeichnen(); return out; };
  }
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
  if (typeof zeigeAuf === "function"){
    const alt = zeigeAuf;
    zeigeAuf = function(id){
      if (aktiv() && ORT[id] && !offenRegion(regionVonOrt(id))) return europaZeigen();
      return alt.apply(this, arguments);
    };
  }
  // Knöpfe behalten ihre Bildschirmgrösse wie die Pins
  if (typeof pinGroesse === "function"){
    const alt = pinGroesse;
    pinGroesse = function(){
      const out = alt.apply(this, arguments);
      const k = Math.max(0.62, Math.min(1, 0.45 + ansicht.z * 0.55));
      document.getElementById("welt")?.style.setProperty("--nb-s", (k / ansicht.z).toFixed(3));
      return out;
    };
  }
  const karteAuf = () => { if (typeof aktiveSeite !== "undefined" && aktiveSeite !== "karte" && typeof seiteWechseln === "function") seiteWechseln("karte"); };

  /* ---------- Expeditions-Aufgabe vor dem Tutorial ---------- */
  let karte = null, missionStand = "";
  function missionZeichnen(){
    const zeigen = aktiv() && !offenRegion("afrika") && typeof spielAktiv !== "undefined" && spielAktiv &&
      (typeof aktiveSeite === "undefined" || aktiveSeite === "karte") && !(typeof offenesBlatt !== "undefined" && offenesBlatt);
    document.body.classList.toggle("expedition-auf", !!zeigen);
    if (!karte){
      karte = document.createElement("section");
      karte.className = "expedition-karte"; karte.setAttribute("aria-live", "polite");
      document.getElementById("spiel")?.append(karte);
      karte.addEventListener("click", e => { const b = e.target.closest("[data-nb-mission]"); if (b && !b.disabled) starten("afrika"); });
    }
    karte.hidden = !zeigen;
    if (!zeigen) return;
    const u = S.nebel.unterwegs, r = REGIONEN.afrika;
    const stand = JSON.stringify([u, S.kasse >= r.kosten]);
    if (stand === missionStand) return;
    missionStand = stand;
    karte.innerHTML = `<small>${t("mission-art")}</small><b>${t("mission-titel")}</b><p>${t("mission-text")}</p>` + (u
      ? `<p class="nb-unterwegs">${t("unterwegs", {region:t("region." + u.region), tage:u.rest})}</p><div class="nb-balken"><i style="width:${Math.round((1 - u.rest / u.dauer) * 100)}%"></i></div>`
      : `<button type="button" class="nb-los" data-nb-mission ${S.kasse < r.kosten ? "disabled" : ""}>${t("starten", {kosten:chf(r.kosten), tage:r.tage})}</button>`);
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
  if (typeof naechsterSchritt === "function"){
    const alt = naechsterSchritt;
    naechsterSchritt = function(){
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
      return alt.apply(this, arguments);
    };
  }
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
  function katalogMarkieren(){
    if (!aktiv()) return;
    for (const b of document.querySelectorAll('#blattinhalt [data-tun="fab-bau"][data-p]')){
      const karte = b.closest(".karte");
      if (!karte || karte.querySelector(".nb-braucht")) continue;
      const fe = fehlend(b.dataset.p);
      if (!fe.length) continue;
      const liste = fe.map(x => `${MATERIAL[x.k]?.name || x.k} (${regionenText(x.regionen)})`).join(", ");
      b.insertAdjacentHTML("beforebegin", `<p class="nb-braucht">${t("katalog", {liste})}</p>`);
    }
  }
  if (typeof blattFuellen === "function"){
    const alt = blattFuellen;
    blattFuellen = function(){ const out = alt.apply(this, arguments); katalogMarkieren(); return out; };
  }

  /* ---------- Spielstand prüfen ---------- */
  function pruefen(x){
    if (!x || typeof x !== "object" || !Array.isArray(x.offen) || x.offen.length > NAMEN.length || x.offen.some(n => !NAMEN.includes(n))) return false;
    if (x.unterwegs === null || x.unterwegs === undefined) return true;
    const u = x.unterwegs;
    return typeof u === "object" && NAMEN.includes(u.region) && Number.isInteger(u.rest) && u.rest >= 0 && u.rest <= 60 && Number.isInteger(u.dauer) && u.dauer <= 60;
  }

  const stil = document.createElement("style");
  stil.id = "erzwelt-nebel-style";
  stil.textContent = `
    #welt > svg.nebelebene{position:absolute;left:0;top:0;width:1000px;height:560px;pointer-events:none;overflow:visible}
    .nb-zelle polygon{fill:#0c2932;fill-opacity:.93;stroke:#1c4552;stroke-width:1}
    .nb-zelle.lichtet{animation:nbLichten 1.1s ease-in forwards}
    @keyframes nbLichten{to{opacity:0}}
    @media(prefers-reduced-motion:reduce){.nb-zelle.lichtet{animation-duration:.01s}}
    #welt .pin.im-nebel{display:none!important}
    .expedition-chip{position:absolute;z-index:6;transform:translate(-50%,-50%) scale(var(--nb-s,1));transform-origin:50% 50%;
      display:grid;justify-items:center;gap:0;padding:7px 14px;border-radius:14px;border:2px solid #f5b73d;background:#0b3648ee;color:#fff;
      font-family:"Baloo 2",sans-serif;box-shadow:0 4px 12px #0006;cursor:pointer;white-space:nowrap}
    .expedition-chip b{font-size:15px;line-height:1.1}.expedition-chip small{font-size:11.5px;font-weight:700;color:#ffe3a1}
    .expedition-chip.unterwegs{border-color:#6fb8e0}
    .expedition-chip.winkt{animation:nbWinkt .7s ease-in-out 3}
    @keyframes nbWinkt{50%{box-shadow:0 0 0 8px #f5b73d88,0 4px 12px #0006}}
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
    .nb-braucht{margin:6px 0 0;padding:6px 9px;border-radius:10px;background:#fff2c9;color:#6b4a0a;font-weight:800;font-size:var(--f0,12.5px)}
    .nb-balken{height:8px;border-radius:99px;background:#00000014;margin-top:6px;overflow:hidden}
    .nb-balken i{display:block;height:100%;background:#2fbe7e;border-radius:inherit;transition:width .6s}
  `;
  document.head.append(stil);

  window.__erzweltNebel = {version:VERSION, regionen:REGIONEN, fehlend, regionZeigen, hinweisRegion:() => hinweisRegion, region, regionVonOrt, offen, offenRegion, imNebel, pruefen, starten, ankommen,
    europaZeigen, zeichnen:() => { gezeichnet = ""; nebelZeichnen(); pinsPruefen(); missionZeichnen(); }};
})();
