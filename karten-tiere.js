"use strict";
/* ============================================================
   TIERE AUF DER KARTE

   Etwa alle zwei Minuten laufender Spielzeit taucht im sichtbaren Teil der
   Karte ein Tier auf (3–5 pro Kontinent, dazu Arktis, Pinguine und Meerestiere). Wer es antippt,
   bekommt einen kleinen Bonus: CHF 1’000, 1’500, 2’000, 2’500 oder 3’000.
   Nach 30 Sekunden zieht es weiter.

   - Zählt nur, wenn das Spiel läuft: nicht pausiert, kein Dialog, Seite
     sichtbar, Einführung abgeschlossen.
   - Erscheint nur, wenn die Karte offen ist, und nicht direkt auf einem Pin.
   - Der Bonus zählt als Einnahme (Kasse und Etappengewinn).
   - Nichts davon wird gespeichert ausser dem Bonus selbst.
   - Das Tieralbum gilt pro Gerät (META.tierAlbum) für alle Spielstände; jeder Spielstand
     trägt eine Kopie (S.tierAlbum), damit Export/Import es mitnimmt. Beim Laden wird zusammengeführt.
   ============================================================ */
(function(){
  const ABSTAND_S = 120;      // laufende Sekunden zwischen zwei Tieren
  const NEU_BEVORZUGT = .75;  // so oft kommt zuerst ein Tier, das noch im Album fehlt
  const SICHTBAR_S = 30;      // laufende Sekunden, die ein Tier bleibt
  const BETRAEGE = [1000, 1500, 2000, 2500, 3000];

  // [Zeichen, Tier-ID, Ort-ID, Länge, Breite]; Namen in texte.de.js (tiere.name.*, tiere.ort.*)
  const TIERE = {
    afrika: [["🦁", "loewe", "serengeti", 35, -3], ["🐘", "elefant", "okavango", 23, -19], ["🦒", "giraffe", "kenia", 37.5, 1],
             ["🦓", "zebra", "krueger-park", 31.5, -24], ["🦏", "nashorn", "namibia", 16, -20]],
    suedamerika: [["🦥", "faultier", "amazonas", -62, -4], ["🦜", "papagei", "mato-grosso", -55, -11], ["🦙", "lama", "altiplano", -69, -16],
             ["🐆", "jaguar", "pantanal", -57, -18], ["🦩", "flamingo", "atacama", -67.5, -23]],
    nordamerika: [["🐻", "grizzlybaer", "alaska", -150, 63], ["🦬", "bison", "great-plains", -102, 44], ["🦝", "waschbaer", "ohio", -83, 40],
             ["🦅", "weisskopfseeadler", "kanada", -123, 52], ["🦌", "wapiti", "rocky-mountains", -110, 45]],
    europa: [["🦊", "fuchs", "deutschland", 10, 51], ["🦔", "igel", "frankreich", 2.5, 47], ["🐺", "wolf", "finnland", 27, 63],
             ["🦌", "rothirsch", "schottland", -4.5, 57], ["🐻", "braunbaer", "karpaten", 25, 46]],
    asien: [["🐼", "panda", "sichuan", 103, 31], ["🐅", "tiger", "bengalen", 88, 23], ["🐫", "kamel", "gobi", 103, 43],
             ["🦧", "orang-utan", "borneo", 114, 1], ["🐘", "asiatischer-elefant", "thailand", 101, 16]],
    australien: [["🦘", "kaenguru", "outback", 134, -25], ["🐨", "koala", "new-south-wales", 150, -31], ["🐊", "krokodil", "kakadu", 132.5, -13]],
    arktis: [["🐻‍❄️", "eisbaer", "hudson-bay", -92, 60], ["🦉", "schneeeule", "nunavut", -100, 67],
             ["🦊", "polarfuchs", "groenland", -45, 70], ["🦌", "rentier", "lappland", 25, 68.5]],
    // Die Antarktis liegt ausserhalb der Karte – Pinguine gibt es aber auch hier:
    pinguine: [["🐧", "magellan-pinguin", "patagonien", -66, -45], ["🐧", "brillenpinguin", "kap-der-guten-hoffnung", 19.5, -33.5]],
    ozean: [["🐋", "wal", "atlantik", -38, 38], ["🐬", "delfin", "pazifik", -145, 12], ["🐢", "meeresschildkroete", "indischer-ozean", 75, -15],
             ["🦭", "robbe", "nordatlantik", -25, 58]]
  };
  const ALLE = Object.values(TIERE).flat();
  const ALLE_NAMEN = [...new Set(ALLE.map(t => t[1]))];   // Tier-IDs
  const tierName = id => textVon("tiere.name." + id);
  const ortName = id => textVon("tiere.ort." + id);
  /* Ältere Spielstände speicherten den Anzeigenamen («Löwe»): auf die ID umstellen */
  const NAME_ZU_ID = Object.fromEntries(ALLE_NAMEN.map(id => [tierName(id), id]));
  const aufIds = tab => { const out = {}; for (const [n, k] of Object.entries(tab || {})){ const id = NAME_ZU_ID[n] || n; out[id] = Math.max(out[id] || 0, k); } return out; };

  /* Album pro Gerät: höchste Anzahl aus Gerät und Spielstand gewinnt, beide werden gleich */
  function albumAbgleichen(){
    if (typeof S === "undefined" || !S) return {};
    const geraet = aufIds((META.tierAlbum && typeof META.tierAlbum === "object") ? META.tierAlbum : {});
    const zusammen = {...geraet};
    for (const [n, k] of Object.entries(aufIds(S.tierAlbum))) zusammen[n] = Math.max(zusammen[n] || 0, k);
    const neu = JSON.stringify(zusammen) !== JSON.stringify(META.tierAlbum || {});
    if (neu){ META.tierAlbum = zusammen; metaSpeichern(); }
    // Spielstand nur ersetzen, wenn ihm etwas fehlt (sonst bleibt dasselbe Objekt)
    const s = S.tierAlbum || {};
    if (Object.keys(zusammen).some(n => s[n] !== zusammen[n])) S.tierAlbum = {...zusammen};
    return S.tierAlbum || (S.tierAlbum = {});
  }

  const kartenPunkt = (lon, lat) => [(lon + 180) / 360 * KARTE_B, (78 - lat) / 138 * KARTE_H];
  let gelaufen = 0, tier = null, tierRest = 0;

  /* ---------- Darstellung ---------- */
  const stil = document.createElement("style");
  stil.id = "erzwelt-karten-tiere-style";
  stil.textContent = `
    .karten-tier{position:absolute;z-index:4;transform-origin:50% 100%;border:0;padding:0;background:none;cursor:pointer;
      width:46px;height:46px;display:grid;place-items:center;-webkit-tap-highlight-color:transparent}
    .karten-tier .tier-koerper{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;
      background:#fdf8ec;border:2px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.35),0 0 0 4px rgba(255,214,102,.45);
      font-size:24px;line-height:1;animation:tier-hopsen 1.6s ease-in-out infinite}
    .karten-tier.neu .tier-koerper{animation:tier-auftauchen .45s ease-out, tier-hopsen 1.6s ease-in-out .45s infinite}
    .karten-tier.geht{opacity:0;transition:opacity .5s}
    .karten-tier:focus-visible .tier-koerper{outline:3px solid #ffd666;outline-offset:2px}
    @keyframes tier-hopsen{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
    @keyframes tier-auftauchen{from{transform:scale(.2);opacity:0}to{transform:scale(1);opacity:1}}
    .tier-bonus{position:absolute;z-index:5;pointer-events:none;transform:translate(-50%,-100%);font-size:15px;white-space:nowrap;animation:tier-bonus 1.4s ease-out forwards}
    .tier-bonus .abzeichen{font-size:15px;padding:3px 10px 3px 4px;border:2px solid #b6f0cf;box-shadow:0 3px 8px #0005}
    @keyframes tier-bonus{from{opacity:1;margin-top:0}to{opacity:0;margin-top:-34px}}
    body[data-anim="0"] .karten-tier .tier-koerper,body[data-anim="0"] .tier-bonus{animation:none}
    @media (prefers-reduced-motion: reduce){.karten-tier .tier-koerper,.tier-bonus{animation:none}}`;
  document.head.append(stil);

  // Grösse wie bei den Pins: wachsen beim Hineinzoomen langsam mit (höchstens doppelt)
  function groesse(){
    if (!tier) return;
    const k = Math.max(0.62, Math.min(2, 0.45 + ansicht.z * 0.55));
    tier.el.style.transform = `translate(-50%,-100%) scale(${k / ansicht.z})`;
  }
  new MutationObserver(groesse).observe(welt, {attributes:true, attributeFilter:["style"]});

  /* ---------- Wo darf ein Tier auftauchen? ----------
     In der Nähe seines Orts (bis ca. 45 Kartenpunkte daneben), Landtiere auf Land,
     Meerestiere im Meer, mit Abstand zu den Pins und dort, wo man die Karte
     wirklich sieht (nicht unter Kopfleiste, Aufgabenkarte oder Meldungen). */
  const land = document.querySelector("#welt svg.weltkarte path.land:not(.kleine-inseln)");
  const istLand = (x, y) => { try { return land.isPointInFill(new DOMPoint(x, y)); } catch (e){ return true; } };
  const MEER = new Set(TIERE.ozean);
  function freierPlatz(x, y){
    for (const k in POS){ const [px, py] = POS[k]; if (Math.hypot(px - x, py - y) < 32) return false; }
    return true;
  }
  function sichtbar(x, y){
    const r = sicht.getBoundingClientRect();
    const sx = r.left + ansicht.x + x * ansicht.z, sy = r.top + ansicht.y + y * ansicht.z;
    // Mitte und Ränder des Abzeichens (es steht über dem Punkt)
    return [[0, -24], [-22, -24], [22, -24], [0, -46], [0, 0]].every(([dx, dy]) => {
      const el = document.elementFromPoint(sx + dx, sy + dy);
      return !!el && sicht.contains(el);
    });
  }
  function platz(t){
    const [x0, y0] = kartenPunkt(t[3], t[4]), meer = MEER.has(t);
    for (let i = 0; i < 14; i++){
      const w = Math.random() * Math.PI * 2, r = i === 0 ? 0 : 8 + Math.random() * 37;
      const x = x0 + Math.cos(w) * r, y = y0 + Math.sin(w) * r;
      if (istLand(x, y) !== !meer || !freierPlatz(x, y) || !sichtbar(x, y) || window.__erzweltNebel?.imNebel(x, y)) continue;
      return {t, x, y};
    }
    return null;
  }
  function kandidaten(){
    // zufällige Reihenfolge, das erste Tier mit freiem, sichtbarem Platz kommt.
    // Meist zuerst fehlende Tiere: rein zufällig bräuchte ein volles Album (38 Tiere)
    // rund 7 Stunden Spielzeit, so etwa 2 Stunden (Simulation 29.11.2026).
    const album = albumAbgleichen();
    const misch = l => l.sort(() => Math.random() - .5);
    const fehlt = misch(ALLE.filter(t => !album[t[1]])), da = misch(ALLE.filter(t => album[t[1]]));
    const liste = Math.random() < NEU_BEVORZUGT ? fehlt.concat(da) : misch(ALLE.slice());
    for (const t of liste){ const p = platz(t); if (p) return [p]; }
    return [];
  }

  /* ---------- Auftauchen, Antippen, Weiterziehen ---------- */
  function auftauchen(){
    const liste = kandidaten();
    if (!liste.length) return false;
    const {t, x, y} = liste[0];
    const [zeichen, id, ortId] = t;
    const name = tierName(id), ort = ortName(ortId);
    const el = document.createElement("button");
    el.type = "button";
    el.className = "karten-tier neu";
    el.style.left = x.toFixed(1) + "px";
    el.style.top = y.toFixed(1) + "px";
    el.setAttribute("aria-label", textVon("tiere.antippen", {tier:name, ort}));
    el.innerHTML = `<span class="tier-koerper" aria-hidden="true">${zeichen}</span>`;
    el.addEventListener("click", e => { e.stopPropagation(); fangen(); });
    el.addEventListener("pointerdown", e => e.stopPropagation());
    welt.append(el);
    tier = {el, zeichen, id, name, ort, x, y};
    tierRest = SICHTBAR_S;
    groesse();
    return true;
  }
  function weg(){
    if (!tier) return;
    const el = tier.el;
    tier = null;
    el.classList.add("geht");
    el.disabled = true;
    setTimeout(() => el.remove(), 550);
  }
  function fangen(){
    if (!tier) return;
    const {zeichen, id, name, ort, x, y} = tier;
    const betrag = BETRAEGE[Math.floor(Math.random() * BETRAEGE.length)];
    S.kasse += betrag;
    S.eingenommen += betrag;
    const bonus = document.createElement("div");
    bonus.className = "tier-bonus";
    bonus.style.left = x + "px";
    bonus.style.top = (y - 40) + "px";
    bonus.innerHTML = geldMarke(betrag, "gewinn");
    welt.append(bonus);
    setTimeout(() => bonus.remove(), 1500);
    weg();
    window.__erzweltErfolgFeier?.verkaufTon?.();
    const album = albumAbgleichen();
    const neu = !album[id];
    album[id] = Math.min(9999, (album[id] || 0) + 1);
    META.tierAlbum = {...album};
    metaSpeichern();
    notiz(textVon("tiere.gefunden", {zeichen, tier:name, ort, betrag:chf(betrag)})
      + (neu ? " " + textVon("tiere.neuImAlbum", {anzahl:Object.keys(album).length, gesamt:ALLE_NAMEN.length}) : ""), "gut");
    speichern();
    zeichnen();
  }

  /* ---------- Uhr: zählt nur laufende Spielzeit ---------- */
  const laeuft = () => spielAktiv && tempo > 0 && !modalOffen && !S.ende && S.schwierigkeit &&
    document.visibilityState === "visible" && !tutorialLaeuft();
  setInterval(() => {
    if (!spielAktiv) { if (tier) weg(); gelaufen = 0; return; }
    albumAbgleichen();
    if (!laeuft()) return;
    if (tier){
      if (--tierRest <= 0) weg();
      return;
    }
    gelaufen++;
    if (gelaufen >= ABSTAND_S && aktiveSeite === "karte" && !offenesBlatt && auftauchen()) gelaufen = 0;
  }, 1000);

  /* ---------- Tieralbum im Wissen-Reiter (module/seiten.js) ---------- */
  window.__erzweltTiere = Object.assign(window.__erzweltTiere || {}, {fortschritt:() => ({n:ALLE_NAMEN.filter(n => albumAbgleichen()[n]).length, gesamt:ALLE_NAMEN.length})});
  (window.__erzweltSeitenTeile ||= {}).tierAlbum = function(){   // module/seiten.js
    const album = albumAbgleichen();
    const gefunden = ALLE_NAMEN.filter(n => album[n]).length;
    const gesehen = new Set();
    const gruppen = Object.entries(TIERE).map(([g, liste]) => {
      const zellen = liste.filter(t => !gesehen.has(t[1]) && gesehen.add(t[1])).map(([zeichen, id]) => album[id]
        ? `<li class="tier-karte gefunden" title="${tierName(id)}"><span aria-hidden="true">${zeichen}</span><small>${tierName(id)}${album[id] > 1 ? " ×" + album[id] : ""}</small></li>`
        : `<li class="tier-karte" aria-label="${textVon("tiere.albumOffen")}"><span aria-hidden="true">?</span></li>`).join("");
      return zellen ? `<h4>${textVon("tiere.gruppe." + g)}</h4><ul class="tier-album">${zellen}</ul>` : "";
    }).join("");
    return `<div class="karte tieralbum"><h3>${textVon("tiere.albumTitel")}</h3>
      <div class="unter">${textVon("tiere.albumStand", {anzahl:gefunden, gesamt:ALLE_NAMEN.length})}</div>${gruppen}</div>`;
  };
  stil.textContent += `
    .tieralbum h4{margin:12px 0 6px;font-size:calc(13px*var(--fs,1))}
    .tier-album{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:6px}
    .tier-karte{display:grid;justify-items:center;align-content:center;gap:2px;min-height:58px;padding:6px 4px;border-radius:10px;background:#00000010;
      color:#7a6a55;text-align:center}
    .tier-karte span{font-size:26px;line-height:1.1;filter:grayscale(1);opacity:.45}
    .tier-karte small{font-size:calc(11px*var(--fs,1));line-height:1.2}
    .tier-karte.gefunden{background:#fff7e0;color:inherit;box-shadow:inset 0 0 0 1.5px #ffd666}
    .tier-karte.gefunden span{filter:none;opacity:1}`;

  window.__erzweltKartenTiere = {version:2, tiere:TIERE, auftauchen, fangen, albumAbgleichen, stand: () => ({gelaufen, tier: tier && tier.name, tierId: tier && tier.id, rest: tierRest})};
})();
