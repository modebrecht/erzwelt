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
`;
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
    /* Stickeralbum (8.12.2026): jeder Erdteil eine Albumseite mit Zähler; leere Plätze mit Nummer wie im
       Sammelalbum, gefundene Tiere als Sticker (leicht schräg, «×2» = doppelt gefunden) */
    const gesehen = new Set();
    let nr = 0;
    const gruppen = Object.entries(TIERE).map(([g, liste]) => {
      const eigene = liste.filter(t => !gesehen.has(t[1]) && gesehen.add(t[1]));
      const da = eigene.filter(t => album[t[1]]).length;
      const zellen = eigene.map(([zeichen, id], i) => { nr++;
        return album[id]
          ? `<li class="tier-karte gefunden" title="${tierName(id)}" style="--dreh:${[-2, 1.5, -1, 2.2][(nr + i) % 4]}deg"><span aria-hidden="true">${zeichen}</span><small>${tierName(id)}</small>${album[id] > 1 ? `<em>×${album[id]}</em>` : ""}</li>`
          : `<li class="tier-karte" aria-label="${textVon("tiere.albumOffen")}"><b aria-hidden="true">${nr}</b></li>`; }).join("");
      return zellen ? `<section class="album-seite ${da === eigene.length ? "voll" : ""}"><h4>${textVon("tiere.gruppe." + g)}<span>${da}/${eigene.length}</span></h4><ul class="tier-album">${zellen}</ul></section>` : "";
    }).join("");
    return `<div class="karte tieralbum"><h3>${textVon("tiere.albumTitel")}</h3>
      <div class="album-stand"><i style="width:${(gefunden / ALLE_NAMEN.length * 100).toFixed(1)}%"></i></div>
      <div class="unter">${textVon("tiere.albumStand", {anzahl:gefunden, gesamt:ALLE_NAMEN.length})}</div>${gruppen}</div>`;
  };
  stil.textContent += `
    .album-stand{height:10px;border-radius:99px;background:#efe4cb;overflow:hidden;margin:6px 0 4px}
    .album-stand i{display:block;height:100%;border-radius:99px;background:linear-gradient(#f6cf52,#e0a92a)}
    .album-seite{margin-top:10px;padding:8px 10px 12px;border-radius:12px;background:
      linear-gradient(90deg,#0000000a 1px,transparent 1px) 0 0/16px 16px,linear-gradient(#fffaf0,#fbf0d8);box-shadow:inset 0 0 0 1.5px #ead9b2,0 2px 0 #e2cf9f}
    .album-seite h4{display:flex;align-items:center;justify-content:space-between;margin:0 0 8px;font:800 calc(15px*var(--fs,1))/1.2 "Baloo 2",sans-serif}
    .album-seite h4 span{font:800 12px/1 Nunito,sans-serif;padding:4px 8px;border-radius:99px;background:#efe4cb;color:#7a6a55}
    .album-seite.voll h4 span{background:linear-gradient(#f6cf52,#e0a92a);color:#5a3d00}
    .tier-album{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:8px}
    .tier-karte{position:relative;display:grid;justify-items:center;align-content:center;gap:2px;min-height:64px;padding:6px 4px;border-radius:9px;
      background:#fdf6e6;color:#b8a582;text-align:center;box-shadow:inset 0 0 0 2px #fdf6e6,inset 0 0 0 3.5px #d8c8a4}
    .tier-karte b{font:800 18px/1 "Baloo 2",sans-serif;opacity:.7}
    .tier-karte span{font-size:28px;line-height:1.1}
    .tier-karte small{font-size:calc(11px*var(--fs,1));line-height:1.2;font-weight:700}
    .tier-karte.gefunden{color:var(--tinte);transform:rotate(var(--dreh,0deg));
      background:linear-gradient(135deg,#ffffff 0%,#fffdf6 50%,#f3ecdf 100%);box-shadow:0 0 0 3px #fff,0 3px 6px #00000033}
    .tier-karte em{position:absolute;top:-7px;right:-7px;font:900 11px/1 "Baloo 2",sans-serif;font-style:normal;color:#fff;background:#e07a2e;
      border-radius:99px;padding:4px 5px;box-shadow:0 0 0 2px #fff}`;

  window.__erzweltKartenTiere = {version:2, tiere:TIERE, auftauchen, fangen, albumAbgleichen, stand: () => ({gelaufen, tier: tier && tier.name, tierId: tier && tier.id, rest: tierRest})};
})();
