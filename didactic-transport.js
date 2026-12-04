"use strict";
/* Beispiel einer Lieferkette auf der Weltkarte. */

const RESSOURCEN_ANIMATIONSFAKTOR = 2.5;
const transportBewegungReduziert = matchMedia("(prefers-reduced-motion: reduce)");
let transportRouteCache = "";

const transportMobileStyle = document.createElement("style");
// Die Legende unten rechts lag am PC über dem Zoom-Knopf «−». Der Knopf «Lieferweg» oben links
// (premium-spielgefuehl.js) zeigt dasselbe, darum bleibt die Legende überall aus (4.12.2026).
transportMobileStyle.textContent = `#didaktik-transport-legende{display:none!important}`;
document.head.append(transportMobileStyle);

function svgEl(tag, attrs){
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, wert] of Object.entries(attrs)) el.setAttribute(key, String(wert));
  return el;
}

function lieferkurve(a, b, bogen){
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const laenge = Math.max(1, Math.hypot(dx, dy));
  const offset = Math.min(40, laenge * bogen);
  const cx = (a[0] + b[0]) / 2 - dy / laenge * offset;
  const cy = (a[1] + b[1]) / 2 + dx / laenge * offset;
  const pfad = `M ${a[0].toFixed(1)} ${a[1].toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
  return {pfad, laenge};
}

function liefersymbol(art, farbe){
  const attrs = {fill:farbe, stroke:"#fffaf0", "stroke-width":1.2};
  if (art === "punkt") return svgEl("circle", {...attrs, class:"lieferpunkt", r:3.6});
  const symbol = svgEl("g", {class:"lieferfahrzeug"});
  const pfad = art === "schiff"
    ? "M-7 -3.4H2Q5 -3.3 8 0Q5 3.3 2 3.4H-7Z"
    : "M8 0Q7-1.3 5-1.3H1.9L-1.9-6H-4L-2.4-1.3H-5L-7-3.2H-8L-7 0L-8 3.2H-7L-5 1.3H-2.4L-4 6H-1.9L1.9 1.3H5Q7 1.3 8 0Z";
  symbol.append(svgEl("path", {...attrs, d:pfad, "stroke-linejoin":"round"}));
  if (art === "schiff"){
    symbol.append(svgEl("rect", {x:-4.7, y:-1.85, width:5.7, height:3.7, rx:.55, fill:"#143b51"}));
  }
  return symbol;
}

/* Fahrende Lieferpunkte: kleine HTML-Marken über der Liefer-Ebene, bewegt per Web Animation (transform, opacity).
   Das läuft auf dem Grafikchip. Vorher fuhren sie per SVG-SMIL (animateMotion): jedes Bild brauchte den Haupt-Thread,
   und der Browser rechnete dabei alle anderen Bewegungen der Karte mit (Schul-PC: grösster Teil der Rechenzeit in
   der Firma). Weg und Takt wie bisher: gleichmässig entlang der Kurve, Ein- und Ausblenden bei 8 % und 88 %.
   Jede Marke gehört zu einer Gruppe der Liefer-Ebene; verschwindet die Gruppe, verschwindet die Marke. */
const lieferMarken = [];
let lieferPausiert = false;
function lieferMarkenEbene(){
  const ebene = lieferEbene();
  if (!ebene) return null;
  let box = ebene.parentNode.querySelector(":scope > .liefermarken");
  if (!box){ box = document.createElement("div"); box.className = "liefermarken"; box.setAttribute("aria-hidden", "true"); ebene.after(box); }
  return box;
}
function lieferMarkenAufraeumen(){
  for (let k = lieferMarken.length - 1; k >= 0; k--){
    const m = lieferMarken[k];
    if (!m.gruppe.isConnected || !m.div.isConnected){ m.anim.cancel(); m.div.remove(); lieferMarken.splice(k, 1); }
  }
}
function lieferMarkenPausieren(steht){
  lieferPausiert = !!steht;
  for (const m of lieferMarken) steht ? m.anim.pause() : m.anim.play();
}
// Gleichmässig entlang der Kurve «M ax ay Q cx cy bx by» (wie animateMotion), mit Richtung (rotate:auto)
function lieferBilder(pfad){
  const z = (pfad.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  if (z.length < 6) return null;
  const [ax, ay, cx, cy, bx, by] = z;
  const punkt = t => [(1 - t) * (1 - t) * ax + 2 * (1 - t) * t * cx + t * t * bx, (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * cy + t * t * by];
  const richtung = t => Math.atan2(2 * (1 - t) * (cy - ay) + 2 * t * (by - cy), 2 * (1 - t) * (cx - ax) + 2 * t * (bx - cx)) * 180 / Math.PI;
  const N = 96, laengen = [0];
  for (let i = 1; i <= N; i++){ const [x0, y0] = punkt((i - 1) / N), [x1, y1] = punkt(i / N); laengen.push(laengen[i - 1] + Math.hypot(x1 - x0, y1 - y0)); }
  const gesamt = laengen[N] || 1;
  const tBei = anteil => { const soll = anteil * gesamt; let i = 1; while (i < N && laengen[i] < soll) i++;
    const a = laengen[i - 1], b = laengen[i]; return (i - 1 + (b > a ? (soll - a) / (b - a) : 0)) / N; };
  const offsets = [...new Set([...Array.from({length:25}, (_, k) => k / 24), .08, .88])].sort((a, b) => a - b);
  let vorher = null;
  return offsets.map(o => {
    const t = tBei(o), [x, y] = punkt(t);
    let w = richtung(t); if (vorher !== null){ while (w - vorher > 180) w -= 360; while (w - vorher < -180) w += 360; } vorher = w;
    const opacity = o < .08 ? o / .08 : o <= .88 ? 1 : Math.max(0, (1 - o) / .12);
    return {offset:o, transform:`translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${w.toFixed(1)}deg)`, opacity:+opacity.toFixed(3)};
  });
}
function liefersymbolZeichnen(el, pfad, sekunden, farbe){
  const dauer = (sekunden * RESSOURCEN_ANIMATIONSFAKTOR).toFixed(2) + "s";
  const art = OPT.lieferanzeige;
  const box = lieferMarkenEbene(), bilder = lieferBilder(pfad);
  if (!box || !bilder) return;   // aufgeräumt wird über den MutationObserver der Ebene (Gruppe ist hier noch nicht eingehängt)
  const div = document.createElement("div");
  div.className = "liefermarke";
  div.dataset.lieferanzeige = art; div.dataset.pfad = pfad; div.dataset.dauer = dauer; div.dataset.gruppe = el.id || "";
  const bild = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  bild.setAttribute("viewBox", "-10 -10 20 20"); bild.setAttribute("aria-hidden", "true");
  bild.append(liefersymbol(art, farbe));
  div.append(bild); box.append(div);
  const anim = div.animate(bilder, {duration:sekunden * RESSOURCEN_ANIMATIONSFAKTOR * 1000, iterations:Infinity});
  if (lieferPausiert) anim.pause();
  lieferMarken.push({div, gruppe:el, anim});
}

function beispielLinieZeichnen(el, von, nach, farbe, punktfarbe, dauer, reduziert){
  const {pfad} = lieferkurve(px(von), px(nach), .08);
  el.append(
    svgEl("path", {d:pfad, fill:"none", stroke:"#fff3c7", "stroke-width":7, "stroke-linecap":"round", opacity:.16}),
    svgEl("path", {class:"lieferlinie", d:pfad, fill:"none", stroke:farbe, "stroke-width":3, "stroke-linecap":"round", "stroke-dasharray":"8 8", opacity:.82})
  );
  if (!reduziert) liefersymbolZeichnen(el, pfad, dauer, punktfarbe);
}

function ensureTransportLegend(sichtbar){
  let legend = document.getElementById("didaktik-transport-legende");
  if (!legend){
    legend = document.createElement("div");
    legend.id = "didaktik-transport-legende";
    legend.style.cssText = "position:absolute;right:10px;bottom:calc(var(--dockh) + 10px);z-index:12;background:#0b3648e8;color:white;border:1px solid #ffffff30;border-radius:13px;padding:7px 9px;font-size:var(--f0);font-weight:800;line-height:1.25;pointer-events:none";
    legend.innerHTML = textVon("didactictransp.beispiel-lieferweg-rohstoffquelle-raffinerie");
    document.getElementById("sicht")?.append(legend);
  }
  legend.hidden = !sichtbar;
}

/* Eigene, dünne SVG-Ebene für Lieferlinien und -punkte über der Weltkarte.
   Vorher lagen die ~60 animierten Punkte in der Weltkarte selbst: jeder Schritt machte die
   detaillierte Karte (Küsten, Landschaft mit Clip-Pfaden) ungültig, und der Browser malte sie
   bei jedem Bild neu. Getrennt bleibt die Karte zwischengespeichert, nur diese Ebene bewegt sich. */
function lieferEbene(){
  const karte = document.querySelector("#welt svg.weltkarte");
  if (!karte) return null;
  let ebene = karte.parentNode.querySelector(":scope > svg.lieferebene");
  if (!ebene){
    ebene = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    ebene.setAttribute("class", "lieferebene");
    ebene.setAttribute("viewBox", karte.getAttribute("viewBox"));
    ebene.setAttribute("aria-hidden", "true");
    karte.after(ebene);
    new MutationObserver(lieferMarkenAufraeumen).observe(ebene, {childList:true, subtree:true});
  }
  return ebene;
}
(function(){
  const st = document.createElement("style");
  st.textContent = "#welt > svg.lieferebene{position:absolute;left:0;top:0;width:1000px;height:560px;overflow:visible;pointer-events:none;will-change:transform}"
    + "#welt > .liefermarken{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}"
    + "#welt > .liefermarken .liefermarke{position:absolute;left:0;top:0;width:0;height:0;opacity:0}"
    + "#welt > .liefermarken .liefermarke > svg{position:absolute;left:-10px;top:-10px;width:20px;height:20px;overflow:visible;display:block}";
  document.head.append(st);
})();

function lieferwegTransportZeichnen(){
  const svg = lieferEbene();
  if (!svg) return;
  const route = beispielKette();
  const sichtbar = !!route && aktiveSeite === "karte" && !offenesBlatt && !tutorialLaeuft();
  ensureTransportLegend(sichtbar);
  const vorhanden = svg.querySelector("#didaktik-transport");
  if (!sichtbar){
    vorhanden?.remove(); lieferMarkenAufraeumen();
    transportRouteCache = "";
    return;
  }
  const reduziert = OPT.anim === 0 || transportBewegungReduziert.matches;
  const {mineId, raffId, fabId} = route;
  const schluessel = [mineId, raffId, fabId, reduziert, OPT.lieferanzeige].join("|");
  if (schluessel === transportRouteCache && vorhanden) return;
  transportRouteCache = schluessel;
  vorhanden?.remove(); lieferMarkenAufraeumen();   // sofort, nicht erst im MutationObserver

  const gruppe = svgEl("g", {id:"didaktik-transport", "pointer-events":"none"});
  beispielLinieZeichnen(gruppe, mineId, raffId, "#f08c2e", "#ffd17a", 6.4, reduziert);
  beispielLinieZeichnen(gruppe, raffId, fabId, "#6fb8e0", "#d7f0ff", 8.8, reduziert);
  svg.append(gruppe);
}

/* Nach jedem Zeichnen (Reihenfolge: module/karte.js) */
(window.__erzweltKarteTeile ||= {}).transport = () => lieferwegTransportZeichnen();
lieferwegTransportZeichnen();
