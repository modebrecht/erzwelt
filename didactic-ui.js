"use strict";
/* ---------- Sichtbare Oberflächen ---------- */
/* Markt-Reiter: ersetzt die Fassung des Kerns (Reihenfolge: module/seiten.js) */
(window.__erzweltSeitenTeile ||= {}).markt = function(){
  const kraft = verkaufsKraft(), lager = warenLager();
  const heuteSchon = S.handverkaufTag === S.tag;
  const frei = freieArbeiter();
  let handStueck = 0;
  for (const p in PRODUKT) handStueck += Math.min(S.ware[p]||0, Math.round(nachfrage(p)));

  // Eigene Produkte oben, weitere Produkte im gleichen Kartenlayout aufklappbar.
  const T = (k, w) => textVon("didacticui.markt." + k, w);
  const metrik = (label, wert, klasse="") => `<div class="daten-metrik"><span>${label}</span><b class="${klasse}">${wert}</b></div>`;
  const zeile = p => {
    const hat = (S.fabriken||[]).some(f=>f.produkt===p), prod = fabrikProduktion(p), nf = Math.round(nachfrage(p));
    return `<article class="daten-karte markt-produkt" data-produkt="${p}"><div class="daten-kopf">${typeof produktBild==="function"?produktBild(p,"pb-klein"):""}<b>${PRODUKT[p].name}</b></div><div class="daten-raster">
      ${metrik(T("produktion"),hat?prod.toLocaleString("de-CH"):"–",hat && prod < nf*.85?"zu-wenig":"")}
      ${metrik(T("nachfrage"),nf.toLocaleString("de-CH"))}
      ${metrik(T("lagerStueck"),Math.round(S.ware[p]||0).toLocaleString("de-CH"))}
      ${metrik(T("preisStueck"),chf(warenPreis(p)))}</div></article>`;
  };
  const eigen = Object.keys(PRODUKT).filter(p=>(S.ware[p]||0)>0||(S.fabriken||[]).some(f=>f.produkt===p));
  const andere = Object.keys(PRODUKT).filter(p=>!eigen.includes(p));
  const altDetails = document.querySelector("#seite .weitere-produkte");
  const offen = altDetails?.open === true;
  const prod = eigen.length ? `<div class="daten-liste">${eigen.map(zeile).join("")}</div>` : `<div class="daten-leer">${textVon("didacticui.noch-keine-fabrik")}</div>`;
  const weitere = andere.length ? `<details class="weitere-produkte" ${offen?"open":""}><summary><b>${T("weitereProdukte",{n:andere.length})}</b><span class="klapp-hinweis">${textVon(offen?"quiz.klappAus":"quiz.klappZeigen")}</span></summary><div class="daten-liste">${andere.map(zeile).join("")}</div></details>` : "";
  let ohne=0;
  const roh = Object.keys(MATERIAL).map(k=>{
    const quellen=MINEN.filter(m=>m.mat===k && S.minen[m.id]);
    const mat=Math.round(S.mat[k]||0), erz=Math.round(S.erz[k]||0);
    if(!quellen.length && !mat && !erz){ohne++;return "";}
    const quelle=quellen.length?quellen.map(m=>m.ort).join(", "):"–";
    return `<article class="daten-karte markt-material" data-material="${k}"><div class="daten-kopf"><i class="punkt" style="background:${MATERIAL[k].farbe}"></i><b>${MATERIAL[k].name}</b></div>
      <div class="daten-text">${T("spalte-quelle")}: ${quelle}</div>
      <div class="daten-raster">${metrik(T("spalte-bereit"),mat.toLocaleString("de-CH"))}${metrik(T("spalte-rohstoff"),erz.toLocaleString("de-CH"))}</div></article>`;
  }).join("");
  const leerRoh = ohne ? `<div class="daten-leer">${textVon("kurztexte.weitere-rohstoffe-noch-keine",{p1:ohne})}</div>` : "";
  const eff = S.globalMod.filter(m => m.bis > S.tag);

  // Gerüst hier, Sätze in texte.de.js (didacticui.markt.*): Texte ändern bricht kein Layout
  const v = S.verkaeufer || 0;
  const knopfText = handStueck <= 0 ? textVon("didacticui.nichts-zu-verkaufen") : heuteSchon ? textVon("didacticui.heute-schon-verkauft")
    : textVon("didacticui.selbst-verkaufen") + handStueck + textVon("abschlusszerti.stueck");
  const einfluesse = eff.length ? `<div class="karte"><h3>${textVon("didacticui.aktuelle-einfluesse")}</h3>${eff.map(m=>`<div class="zeile"><span>${textVon(m.art==="dollar"?"didacticui.dollar-fertigwaren":"didacticui.durchsatz-im-hafen")}</span><b>${textVon("didacticui.einfluss-wert", {prozent:Math.round(m.wert*100), tage:m.bis-S.tag})}</b></div>`).join("")}</div>` : "";
  return `<h1>${T("kopf")}</h1><div class="unter">${T("unter")}</div>
    <div class="verkauf-kette-mini"><span>${T("kette-produkt")}</span><b>→</b><span>${T("kette-verkauf")}</span><b>→</b><span>${T("kette-geld")}</span></div>
    <div class="karte" style="background:linear-gradient(#fffdf6,#fdf3dd)">
      <h3>${T("verkauf")}</h3>${window.__erzweltSeitenTeile.marktStand?.() || `<div class="ort">${T("lager", {n:lager})}</div>`}
      <button class="cta riesig ${(!heuteSchon&&handStueck>0)?"puls":""}" data-tun="handverkauf" ${(heuteSchon||handStueck<=0)?"disabled":""}>${IK.muenze}${knopfText}</button>
      <div class="notiz">${T("selbst-hinweis")}</div>
      <h3 style="margin-top:14px">${T("team")}</h3><div class="ort">${T("team-info", {frei, lohn:chf(VERKAUF_LOHN)})}</div>
      ${besetzung("vcrew", null, v, VERKAUF_PLAETZE)}
      <div class="zeile"><span>${T("kapazitaet")}</span><b>${T("stueck-tag", {n:kraft})}</b></div><div class="zeile"><span>${T("lohnkosten")}</span><b>${T("pro-monat", {betrag:chf(v * VERKAUF_LOHN)})}</b></div>
      <div class="zeile"><span>${T("fabriken")}</span><b>${T("stueck-tag", {n:fabrikProduktion()})}</b></div>
    </div>
    <div class="karte"><h3>${T("produkte")}</h3>${prod}${weitere}<div class="notiz">${T("produkte-hinweis")}</div></div>
    <div class="karte"><h3>${T("lager-titel")}</h3><div class="daten-liste">${roh}${leerRoh}</div><div class="notiz">${T("lager-hinweis")}</div></div>
    ${einfluesse}`;
};

document.addEventListener("toggle", e=>{
  const d=e.target; if(!d.isConnected || !d.matches?.(".weitere-produkte"))return;
  const h=d.querySelector(".klapp-hinweis");if(h)h.textContent=textVon(d.open?"quiz.klappAus":"quiz.klappZeigen");
},true);

/* Vor jedem Zeichnen (Reihenfolge: module/karte.js) */
(window.__erzweltKarteTeile ||= {}).didaktikVor = () => didaktikMigration();
document.addEventListener("click", e => {
  const b = e.target.closest("[data-didaktik='sicherheit']");
  if (!b) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const id = b.dataset.id, m = S.minen[id];
  if (!m || m.sicherheit) return;
  const kosten = Math.max(20000, Math.round(SICHERHEIT_BASIS_KOSTEN * perkMult("sicherheit") / 1000) * 1000);
  if (S.kasse < kosten) return;
  S.kasse -= kosten; S.ausgegeben += kosten; m.sicherheit = true;
  notiz(textVon("didacticui.sicherheit-verbessert", {ort:MINEN.find(x=>x.id===id).ort}), "gut");
  speichern(); blattStand=""; seitenStand=""; zeichnen();
}, true);

document.addEventListener("click", e => {
  const b = e.target.closest('[data-tun="mine-auf"]');
  if (!b) return;
  setTimeout(()=>{
    const m = S.minen[b.dataset.id];
    if (m){ if (m.sicherheit===undefined) m.sicherheit=false; if (m.nachweis===undefined) m.nachweis=false; speichern(); }
  },0);
}, false);

didaktikMigration();
seitenStand = "";
blattStand = "";
zeichnen();