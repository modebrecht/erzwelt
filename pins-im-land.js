"use strict";
/* Pins bleiben im richtigen Land.
   Der Kern schiebt die Pins auseinander, damit sie tippbar bleiben (PIN_ABSTAND).
   Dabei landeten viele Pins im Meer oder im Nachbarland (Hamburg in der Nordsee,
   Kolwezi in Angola). Hier wird die Entzerrung wiederholt – mit einer Bedingung:
   Der Ankerpunkt (Spitze des Pins) muss im Land des Standorts liegen.
   Länderformen: KARTENINFO_DATEN (gleiche Projektion wie die Karte, 1000 × 560). */
(function(){
  if (typeof KARTENINFO_DATEN === "undefined" || typeof POS === "undefined" || typeof ORT === "undefined") return;
  const ctx = document.createElement("canvas").getContext("2d", {willReadFrequently:true});
  if (!ctx || typeof Path2D === "undefined") return;

  // Ländernamen der Karte, wo sie vom Spielnamen abweichen
  const KARTENNAME = { china:textVon("pinsimland.volksrepublik-china") };
  /* Leistung (4.12.2026): Vorher prüfte jede Abfrage «liegt der Punkt in Land X?» mit isPointInPath – beim Start
     zehntausendfach, ≈ 0,8 s (Schul-PC über 3 s). Jetzt (1) eine Länderkarte als Bild: jedes Land in eigener Farbe;
     ein Punkt, dessen 4 Nachbarpixel dieselbe Farbe haben, ist eindeutig. Nur auf Kanten (Küste, Grenze) wird
     wie bisher genau geprüft – die Positionen bleiben exakt gleich. (2) Das Ergebnis hängt nur von festen Daten ab:
     es wird im Browser gespeichert und beim nächsten Start übernommen (Schlüssel: Prüfsumme über Orte und Länder). */
  const formen = new Map();
  let karte = null;   // erst bei Bedarf malen (nicht, wenn das Ergebnis gespeichert ist)
  for (const [id, l, o, r, u, d] of KARTENINFO_DATEN.laender){
    const name = textVon("karte." + id);   // Namen in texte.de.js
    if (!formen.has(name)) formen.set(name, []);
    formen.get(name).push([l, o, r, u, d]);
  }
  const F = 2, BW = KARTE_B * F, BH = KARTE_H * F, nummer = new Map([...formen.keys()].map((n, i) => [n, i + 1]));
  function karteMalen(){
    ctx.canvas.width = BW; ctx.canvas.height = BH; ctx.setTransform(F, 0, 0, F, 0, 0);
    for (const [name, teile] of formen){ const n = nummer.get(name);
      ctx.fillStyle = `rgb(${n & 255},${n >> 8},255)`;
      for (const t of teile){ t[4] = new Path2D(t[4]); ctx.fill(t[4], "evenodd"); } }
    ctx.setTransform(1, 0, 0, 1, 0, 0);   // isPointInPath rechnet in Karteneinheiten
    karte = new Uint32Array(ctx.getImageData(0, 0, BW, BH).data.buffer);
  }
  const genau = (name, x, y) => (formen.get(name) || []).some(([l, o, r, u, p]) => x >= l && x <= r && y >= o && y <= u && ctx.isPointInPath(p, x, y, "evenodd"));
  // Landnummer: 0 = Meer, −1 = Kante (genau prüfen)
  const landNr = (x, y) => { const px = Math.floor(x * F), py = Math.floor(y * F);
    if (px < 1 || py < 1 || px >= BW - 1 || py >= BH - 1) return 0;
    const i = py * BW + px, c = karte[i];
    if (c !== karte[i - 1] || c !== karte[i + 1] || c !== karte[i - BW] || c !== karte[i + BW]) return -1;
    return c === 0 ? 0 : (c >>> 24) === 255 && (c >>> 16 & 255) === 255 ? (c & 255) + (c >>> 8 & 255) * 256 : -1; };
  const landVon = id => (MINEN.find(m => m.id === id) || RAFF_ORTE.find(r => r.id === id))?.land || id.replace(/^f_/, "");
  const kartenname = id => { const land = landVon(id); return KARTENNAME[land] || LAND[land]?.name; };
  const drin = (name, x, y) => { const k = landNr(x, y); return k === -1 ? genau(name, x, y) : k > 0 && k === nummer.get(name); };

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
  const aufLand = (x, y) => { const k = landNr(x, y); return k === -1 ? [...formen.keys()].some(n => genau(n, x, y)) : k > 0; };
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

  /* Ausrichten erst beim ersten Blick auf die Weltkarte (Firma), nicht beim Start.
     Wer vorher Positionen braucht (Tests, Karte), ruft ausrichten() direkt auf. */
  // Gespeichertes Ergebnis? Prüfsumme über Orte, Länderformen und Regeln dieses Skripts
  const pruefsumme = (() => { let h = 2166136261; const text = JSON.stringify([ids, ids.map(id => ziel[id].map(v => v.toFixed(2))), land, KARTENINFO_DATEN.laender.length, ABSTAND, RAND_OBEN, MAXWEG, 2]);
    for (let k = 0; k < text.length; k++) h = Math.imul(h ^ text.charCodeAt(k), 16777619); return (h >>> 0).toString(36); })();
  let ausgerichtet = false;
  /* Vorberechnet (pins-positionen.js, erzeugt mit «node scripts/pins-berechnen.mjs»): gleiche Prüfsumme → keine
     Rechnung im Browser. Der erste Blick auf die Firma-Karte stockte sonst am Schul-PC fast 2 s. */
  const vorberechnet = typeof ERZWELT_PINS !== "undefined" && ERZWELT_PINS.pruefsumme === pruefsumme
    && ids.every(id => Array.isArray(ERZWELT_PINS.pos[id])) ? ERZWELT_PINS.pos : null;
  function ausrichten(neuRechnen){
    if (ausgerichtet && !neuRechnen) return; ausgerichtet = true;
    const SPEICHER = "erzwelt-pins-" + pruefsumme;
    let gespeichert = neuRechnen ? null : vorberechnet;
    if (!gespeichert) try { gespeichert = neuRechnen ? null : JSON.parse(localStorage.getItem(SPEICHER) || "null"); } catch {}
    if (gespeichert && ids.every(id => Array.isArray(gespeichert[id]))) for (const id of ids){ POS[id][0] = gespeichert[id][0]; POS[id][1] = gespeichert[id][1]; }
    else {
      for (const id of ids){ POS[id][0] = ziel[id][0]; POS[id][1] = Math.max(RAND_OBEN, ziel[id][1]); }
      if (!karte) karteMalen();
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
      // Zum Schluss genau prüfen: Ein Kantenpixel konnte einen Pin in den Spalt zwischen zwei
      // Ländern legen (Katanga zwischen DR Kongo und Sambia, je nach Grafik einmal «an Land», einmal nicht)
      // (Seen wie der Mweru-See). Sicher ist ein Punkt, wenn Form und Länderbild beide «eigenes Land» sagen.
      // Mit Rand: Die gespeicherten Positionen sind auf 0,01 gerundet, das darf den Punkt nicht über die Kante schieben.
      // Harte Regel wie oben: an Land (nicht unbedingt im eigenen Land). Form und Länderbild müssen es beide sagen.
      const anLandGenau = (x, y) => aufLand(x, y) && [...formen.keys()].some(n => genau(n, x, y));
      const sicher = (name, x, y) => [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]].every(([dx, dy]) => anLandGenau(x+dx, y+dy));
      const r2 = v => Math.round(v * 100) / 100;   // so steht es in pins-positionen.js
      for (const id of ids){
        const p = POS[id], z = ziel[id], name = land[id];
        p[0] = r2(p[0]); p[1] = r2(p[1]);
        if (!name || sicher(name, p[0], p[1]) || !sicher(name, z[0], z[1])) continue;
        // nächster sicherer Punkt, der anderen Pins nicht zu nahe kommt; sonst auf der Linie zum echten Ort
        let best = null;
        for (let r = .5; r <= 40 && !best; r += .5) for (const [cx, cy] of RICHTUNGEN){
          const x = r2(p[0] + cx*r), y = r2(p[1] + cy*r);
          if (y < RAND_OBEN || Math.hypot(x-z[0], y-z[1]) > MAXWEG*1.5 || naechster(id, x, y) < ABSTAND*0.68 || !sicher(name, x, y)) continue;
          best = [x, y]; break;
        }
        if (!best) for (let s = .1; s <= 1.001 && !best; s += .1){
          const x = r2(p[0] + (z[0]-p[0])*s), y = r2(p[1] + (z[1]-p[1])*s);
          if (sicher(name, x, y)) best = [x, y];
        }
        if (best){ p[0] = r2(best[0]); p[1] = r2(best[1]); }
      }
      if (!neuRechnen) try {
        for (let k = localStorage.length - 1; k >= 0; k--){ const key = localStorage.key(k); if (key?.startsWith("erzwelt-pins-") && key !== SPEICHER) localStorage.removeItem(key); }
        localStorage.setItem(SPEICHER, JSON.stringify(Object.fromEntries(ids.map(id => [id, POS[id]]))));
      } catch {}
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
  }
  // Gespeichert: sofort übernehmen (kostet nichts). Sonst erst beim ersten Blick auf die Weltkarte (module/karte.js).
  let schonDa = !!vorberechnet;
  if (!schonDa) try { schonDa = !!localStorage.getItem("erzwelt-pins-" + pruefsumme); } catch {}
  if (schonDa) ausrichten();
  else ((window.__erzweltKarteTeile ||= {}).ersterBlick ||= []).push(() => { ausrichten(); window.__erzweltKarteTeile?.namenEntwirren?.(); });
  Object.assign(window.__erzweltKarteTeile ||= {}, {pinsAusrichten:ausrichten, pinsPruefsumme:pruefsumme, pinsVorberechnet:!!vorberechnet});

  /* Ortsnamen entwirren: Überdecken sich zwei Namen, bleibt der wichtigere sichtbar
     (Aufgabenziel, dann eigene Standorte, dann von oben nach unten). Beim Hineinzoomen
     haben wieder mehr Namen Platz. Der Pin selbst bleibt immer sichtbar und tippbar. */
  const stil = document.createElement("style");
  stil.textContent = "#welt .pin.bez-weg .bez,#welt .pin.hinweis-weg .pin-status-hint{visibility:hidden}" +
    "#welt .pin.hinweis-hoch .pin-status-hint{top:calc(100% + 31px - var(--hoch, 0px))}" +
    /* Ausgeblendeter Name: Sein Platz gehört weiter zum Knopf und lag über dem Nachbar-Pin (Rubaya über Katanga).
       Dann ist nur der runde Knopf tippbar; der Klick steigt zum Pin auf (closest(".pin")). */
    "#welt .pin.bez-weg{pointer-events:none}#welt .pin.bez-weg .knopf{pointer-events:auto}" +
    /* Tippbar sind nur Knopf und Namensschild – nicht die leere Fläche daneben (der Knopf ist so breit wie sein Name,
       7.12.2026: das Feld von «Corpus Christi» lag ganz über der Mine Fresnillo). Ein Name über einem fremden Knopf
       bleibt sichtbar, nimmt aber keinen Tipp an («bez-durch»). */
    "#welt .pin{pointer-events:none}#welt .pin .knopf,#welt .pin .bez{pointer-events:auto}" +
    "#welt .pin.bez-weg .bez,#welt .pin.bez-durch .bez{pointer-events:none}";
  document.head.append(stil);
  /* Rang: Aufgabenziel 0, eigene Standorte 1, fremde 2. Statushinweise («Material fehlt»)
     zählen etwas mehr als der Name desselben Rangs; das Abzeichen am Pin bleibt immer sichtbar. */
  const rang = pin => pin.classList.contains("wink") ? 0 : pin.classList.contains("zu") ? 2 : 1;
  /* Leistung: «bez-weg»/«hinweis-weg» blenden nur aus (visibility), die Masse bleiben gleich. Darum wird nicht mehr
     erst alles entfernt und dann neu gesetzt (das liess bei jedem Spieltag alle Pins neu berechnen), sondern das
     Ergebnis berechnet und nur geänderte Klassen umgeschaltet. «hinweis-hoch» verschiebt den Hinweis und wird vor
     dem Messen entfernt. */
  function namenEntwirren(){
    if (typeof spielVerdeckt === "function" && spielVerdeckt()) return;   // Menü offen: später beim Zeichnen
    const pins = [...document.querySelectorAll("#welt .pin")];
    if (!pins.length) return;
    pins.forEach(p => { if (p.classList.contains("hinweis-hoch")) p.classList.remove("hinweis-hoch"); });
    const wunsch = new Map(pins.map(p => [p, new Set()]));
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
      if (stoesst && x.r > 0) wunsch.get(x.p).add(x.weg);
      else frei.push(x.b);
      if (x.weg === "bez-weg" && knoepfe.some(({p, k}) => p !== x.p && kreuzt(x.b, k))) wunsch.get(x.p).add("bez-durch");
    }
    /* Ist der Name weg, rückt der Hinweis an seinen Platz direkt unter den Pin – sonst schwebt er
       weit unten und wirkt wie der Hinweis eines anderen Pins. Passt er dort nicht, wird er ausgeblendet. */
    for (const x of daten){
      const w = wunsch.get(x.p);
      if (x.weg !== "hinweis-weg" || !w.has("bez-weg") || w.has("hinweis-weg")) continue;
      const hint = x.p.querySelector(".pin-status-hint"), bez = x.p.querySelector(".bez");
      x.p.style.setProperty("--hoch", (hint.offsetTop - bez.offsetTop) + "px");
      x.p.classList.add("hinweis-hoch");
      const neu = hint.getBoundingClientRect();
      const andere = frei.filter(b => b !== x.b);
      if (andere.some(b => kreuzt(neu, b)) || knoepfe.some(({p, k}) => p !== x.p && kreuzt(neu, k))){
        x.p.classList.remove("hinweis-hoch");
        if (x.r > 0) w.add("hinweis-weg");
      } else x.b = neu;
    }
    // Nur geänderte Klassen umschalten
    for (const [p, w] of wunsch) for (const k of ["bez-weg", "hinweis-weg", "bez-durch"]) if (p.classList.contains(k) !== w.has(k)) p.classList.toggle(k, w.has(k));
  }
  let geplant = 0;
  const spaeter = () => { if (!geplant) geplant = requestAnimationFrame(() => { geplant = 0; namenEntwirren(); }); };
  /* Nach den Pins und nach jeder Grössenänderung (module/karte.js) */
  (window.__erzweltKarteTeile ||= {}).namenEntwirren = spaeter;
  spaeter();

  // Für Tests und Kontrolle
  window.__erzweltPinsImLand = () => (ausrichten(), karte || karteMalen(), ids.map(id => ({ id, land:land[id], drin:drin(land[id], POS[id][0], POS[id][1]), anLand:aufLand(POS[id][0], POS[id][1]),
    weg:Math.round(Math.hypot(POS[id][0]-ziel[id][0], POS[id][1]-ziel[id][1])) })));
})();
