"use strict";
/* Pins bleiben im richtigen Land.
   Der Kern schiebt die Pins auseinander, damit sie tippbar bleiben (PIN_ABSTAND).
   Dabei landeten viele Pins im Meer oder im Nachbarland (Hamburg in der Nordsee,
   Kolwezi in Angola). Hier wird die Entzerrung wiederholt – mit einer Bedingung:
   Der Ankerpunkt (Spitze des Pins) muss im Land des Standorts liegen.
   Länderformen: KARTENINFO_DATEN (gleiche Projektion wie die Karte, 1000 × 560). */
(function(){
  if (typeof KARTENINFO_DATEN === "undefined" || typeof POS === "undefined" || typeof ORT === "undefined") return;
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx || typeof Path2D === "undefined") return;

  // Ländernamen der Karte, wo sie vom Spielnamen abweichen
  const KARTENNAME = { china:textVon("pinsimland.volksrepublik-china") };
  const formen = new Map();
  for (const [id, l, o, r, u, d] of KARTENINFO_DATEN.laender){
    const name = textVon("karte." + id);   // Namen in texte.de.js
    if (!formen.has(name)) formen.set(name, []);
    formen.get(name).push([l, o, r, u, new Path2D(d)]);
  }
  const landVon = id => (MINEN.find(m => m.id === id) || RAFF_ORTE.find(r => r.id === id))?.land || id.replace(/^f_/, "");
  const kartenname = id => { const land = landVon(id); return KARTENNAME[land] || LAND[land]?.name; };
  const drin = (name, x, y) => (formen.get(name) || []).some(([l, o, r, u, p]) =>
    x >= l && x <= r && y >= o && y <= u && ctx.isPointInPath(p, x, y, "evenodd"));

  const ABSTAND = 34;      // Kartenpixel ≈ 39 px auf dem Handy bei Startzoom – sicher tippbar
  const RAND_OBEN = 56;    // Platz für den Pin über dem Ankerpunkt (Finnland liegt weit oben)
  const ids = Object.keys(ORT);
  const ziel = {}, land = {};
  for (const id of ids){
    ziel[id] = geo(ORT[id]);
    land[id] = kartenname(id);
    POS[id][0] = ziel[id][0];
    POS[id][1] = Math.max(RAND_OBEN, ziel[id][1]);
  }

  // Feste Regel: nie im Meer. Weiche Regel: lieber im eigenen Land, höchstens MAXWEG vom echten Ort.
  // So dürfen Pins in engen Gegenden (Chile, Ruanda) etwas auseinanderrücken – auch knapp über die Grenze.
  const alleFormen = [...formen.values()].flat();
  const aufLand = (x, y) => alleFormen.some(([l, o, r, u, p]) => x >= l && x <= r && y >= o && y <= u && ctx.isPointInPath(p, x, y, "evenodd"));
  const MAXWEG = 30;
  const RICHTUNGEN = Array.from({length:24}, (_, i) => [Math.cos(i*Math.PI/12), Math.sin(i*Math.PI/12)]);
  function insLand(id){
    const p = POS[id], z = ziel[id], name = land[id];
    if (!name || !drin(name, z[0], z[1])) return;
    // zu weit weg: auf der Linie zum echten Ort zurückziehen
    const weg = Math.hypot(p[0]-z[0], p[1]-z[1]);
    if (weg > MAXWEG){ p[0] = z[0] + (p[0]-z[0])*MAXWEG/weg; p[1] = z[1] + (p[1]-z[1])*MAXWEG/weg; }
    const eigenes = drin(name, p[0], p[1]);
    if (eigenes || aufLand(p[0], p[1]) && weg <= MAXWEG*0.6) return;
    // im Meer (oder weit im Nachbarland): nächster Punkt an Land, das eigene Land zählt 6 px «näher»
    for (let r = 1.5; r <= 60; r += 1.5){
      let best = null, bestD = Infinity;
      for (const [cx, cy] of RICHTUNGEN){
        const x = p[0] + cx*r, y = p[1] + cy*r;
        if (y < RAND_OBEN || Math.hypot(x-z[0], y-z[1]) > MAXWEG) continue;
        const own = drin(name, x, y);
        if (!own && !aufLand(x, y)) continue;
        const d = r + (own ? 0 : 6);
        if (d < bestD){ bestD = d; best = [x, y]; }
      }
      if (best){ p[0] = best[0]; p[1] = best[1]; return; }
    }
    p[0] = z[0]; p[1] = z[1];
  }

  for (let runde = 0; runde < 200; runde++){
    let bewegt = false;
    for (let i = 0; i < ids.length; i++) for (let j = i+1; j < ids.length; j++){
      const a = POS[ids[i]], b = POS[ids[j]];
      let dx = b[0]-a[0], dy = b[1]-a[1], d = Math.hypot(dx, dy);
      if (d >= ABSTAND) continue;
      if (d < 0.01){ dx = (i % 2) - 0.5; dy = 0.3; d = Math.hypot(dx, dy); }
      const schub = (ABSTAND - d) / 2 / d * 0.5;
      // mit Querkomponente: in schmalen Ländern (Chile) weichen Pins der Länge nach aus
      const qx = dx - dy*0.8, qy = dy + dx*0.8;
      a[0] -= qx*schub; a[1] -= qy*schub;
      b[0] += qx*schub; b[1] += qy*schub;
      bewegt = true;
    }
    for (const id of ids){
      const p = POS[id], z = ziel[id];
      p[0] += (z[0]-p[0])*0.06;
      p[1] += (z[1]-p[1])*0.06;
      p[1] = Math.max(RAND_OBEN, p[1]);
      insLand(id);
    }
    if (!bewegt) break;
  }
  // Nachlauf: Pins im Nachbarland zurück ins eigene Land, wenn dort genug Platz ist
  const naechster = (id, x, y) => Math.min(...ids.filter(o => o !== id).map(o => Math.hypot(POS[o][0]-x, POS[o][1]-y)));
  for (let durchgang = 0; durchgang < 3; durchgang++) for (const id of ids){
    const p = POS[id], z = ziel[id], name = land[id];
    if (!name || drin(name, p[0], p[1]) || !drin(name, z[0], z[1])) continue;
    let best = null, bestD = Infinity;
    for (let r = 1.5; r <= 2*MAXWEG; r += 1.5) for (const [cx, cy] of RICHTUNGEN){
      const x = p[0] + cx*r, y = p[1] + cy*r;
      if (y < RAND_OBEN || Math.hypot(x-z[0], y-z[1]) > MAXWEG*1.5 || !drin(name, x, y)) continue;
      const platz = naechster(id, x, y);
      if (platz < ABSTAND*0.68) continue;
      const d = r - platz*0.05;
      if (d < bestD){ bestD = d; best = [x, y]; }
    }
    if (best){ p[0] = best[0]; p[1] = best[1]; }
  }
  for (const id of ids){
    POS[id][0] = Math.max(22, Math.min(KARTE_B-22, POS[id][0]));
    POS[id][1] = Math.min(KARTE_H-14, POS[id][1]);
  }
  // Karte ist evtl. schon gezeichnet: Ankerlinien und Pins mit den neuen Positionen auffrischen
  const anker = document.querySelector("#welt g.anker");
  if (anker && typeof ankerLinien === "function") anker.innerHTML = ankerLinien();
  // Schon gezeichnete Pins direkt verschieben (die Karte zeichnet Pins nur bei neuem Stand)
  for (const pin of document.querySelectorAll("#welt .pin[data-pin][data-id]")){
    const key = pin.dataset.pin === "fab" ? "f_" + pin.dataset.id : pin.dataset.id;
    if (!POS[key]) continue;
    pin.style.left = POS[key][0] + "px";
    pin.style.top = POS[key][1] + "px";
  }
  /* Ortsnamen entwirren: Überdecken sich zwei Namen, bleibt der wichtigere sichtbar
     (Aufgabenziel, dann eigene Standorte, dann von oben nach unten). Beim Hineinzoomen
     haben wieder mehr Namen Platz. Der Pin selbst bleibt immer sichtbar und tippbar. */
  const stil = document.createElement("style");
  stil.textContent = "#welt .pin.bez-weg .bez,#welt .pin.hinweis-weg .pin-status-hint{visibility:hidden}" +
    "#welt .pin.hinweis-hoch .pin-status-hint{top:calc(100% + 31px - var(--hoch, 0px))}";
  document.head.append(stil);
  /* Rang: Aufgabenziel 0, eigene Standorte 1, fremde 2. Statushinweise («Material fehlt»)
     zählen etwas mehr als der Name desselben Rangs; das Abzeichen am Pin bleibt immer sichtbar. */
  const rang = pin => pin.classList.contains("wink") ? 0 : pin.classList.contains("zu") ? 2 : 1;
  function namenEntwirren(){
    const pins = [...document.querySelectorAll("#welt .pin")];
    if (!pins.length) return;
    pins.forEach(p => p.classList.remove("bez-weg", "hinweis-weg", "hinweis-hoch"));
    const knoepfe = pins.map(p => ({p, k:p.querySelector(".knopf")?.getBoundingClientRect()})).filter(x => x.k);
    const daten = [];
    for (const p of pins){
      const r = rang(p);
      const bez = p.querySelector(".bez")?.getBoundingClientRect();
      if (bez && bez.width) daten.push({p, b:bez, r, weg:"bez-weg", eigenerKnopf:p.querySelector(".knopf")});
      const hint = p.querySelector(".pin-status-hint");
      const hb = hint && getComputedStyle(hint).display !== "none" ? hint.getBoundingClientRect() : null;
      if (hb && hb.width) daten.push({p, b:hb, r:r - .5, weg:"hinweis-weg"});
    }
    daten.sort((a, c) => a.r - c.r || a.b.top - c.b.top);
    const frei = [];
    const kreuzt = (a, c) => a.left < c.right - 2 && c.left < a.right - 2 && a.top < c.bottom - 2 && c.top < a.bottom - 2;
    for (const x of daten){
      // Kein Name und kein Hinweis («Material fehlt») darf einen fremden Knopf überdecken –
      // sonst liegen Zahl und Abzeichen des Nachbarn darunter. Beim Hineinzoomen ist wieder Platz.
      const stoesst = frei.some(b => kreuzt(x.b, b)) || knoepfe.some(({p, k}) => p !== x.p && kreuzt(x.b, k));
      if (stoesst && x.r > 0) x.p.classList.add(x.weg);
      else frei.push(x.b);
    }
    /* Ist der Name weg, rückt der Hinweis an seinen Platz direkt unter den Pin – sonst schwebt er
       weit unten und wirkt wie der Hinweis eines anderen Pins. Passt er dort nicht, wird er ausgeblendet. */
    for (const x of daten){
      if (x.weg !== "hinweis-weg" || !x.p.classList.contains("bez-weg") || x.p.classList.contains("hinweis-weg")) continue;
      const hint = x.p.querySelector(".pin-status-hint"), bez = x.p.querySelector(".bez");
      x.p.style.setProperty("--hoch", (hint.offsetTop - bez.offsetTop) + "px");
      x.p.classList.add("hinweis-hoch");
      const neu = hint.getBoundingClientRect();
      const andere = frei.filter(b => b !== x.b);
      if (andere.some(b => kreuzt(neu, b)) || knoepfe.some(({p, k}) => p !== x.p && kreuzt(neu, k))){
        x.p.classList.remove("hinweis-hoch");
        if (x.r > 0) x.p.classList.add("hinweis-weg");
      } else x.b = neu;
    }
  }
  let geplant = 0;
  const spaeter = () => { if (!geplant) geplant = requestAnimationFrame(() => { geplant = 0; namenEntwirren(); }); };
  if (typeof pinGroesse === "function"){
    const groesse = pinGroesse;
    pinGroesse = function(){ const out = groesse.apply(this, arguments); spaeter(); return out; };
  }
  if (typeof pinsZeichnen === "function"){
    const pinsAlt = pinsZeichnen;
    pinsZeichnen = function(){ const out = pinsAlt.apply(this, arguments); spaeter(); return out; };
  }
  spaeter();

  // Für Tests und Kontrolle
  window.__erzweltPinsImLand = () => ids.map(id => ({ id, land:land[id], drin:drin(land[id], POS[id][0], POS[id][1]), anLand:aufLand(POS[id][0], POS[id][1]),
    weg:Math.round(Math.hypot(POS[id][0]-ziel[id][0], POS[id][1]-ziel[id][1])) }));
})();
