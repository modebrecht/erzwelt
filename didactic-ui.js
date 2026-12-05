"use strict";
/* ---------- Sichtbare Oberflächen ---------- */
/* Markt-Reiter: ersetzt die Fassung des Kerns (Reihenfolge: module/seiten.js) */
(window.__erzweltSeitenTeile ||= {}).markt = function(){
  const kraft = verkaufsKraft(), lager = warenLager();
  const heuteSchon = S.handverkaufTag === S.tag;
  const frei = freieArbeiter();
  let handStueck = 0;
  for (const p in PRODUKT) handStueck += Math.min(S.ware[p]||0, Math.round(nachfrage(p)));

  // Eigene Produkte (Fabrik oder Lager) oben; die übrigen aufklappbar – zum Vergleichen vor dem nächsten Fabrikbau
  // Spalte «Prod.»: was die eigenen Fabriken pro Tag herstellen, direkt neben der Nachfrage (Durchspielen 4.12.2026)
  const zeile = p => { const hat = (S.fabriken||[]).some(f => f.produkt === p), prod = fabrikProduktion(p), nf = Math.round(nachfrage(p));
    return `<tr><td>${typeof produktBild === "function" ? produktBild(p, "pb-klein") : ""}${PRODUKT[p].name}</td><td class="n${hat && prod < nf * .85 ? " zu-wenig" : ""}">${hat ? prod : "–"}</td><td class="n">${nf}</td><td class="n">${S.ware[p]||0}</td><td class="n">${Math.round(warenPreis(p))}</td></tr>`; };
  const eigen = Object.keys(PRODUKT).filter(p => (S.ware[p]||0) > 0 || (S.fabriken||[]).some(f => f.produkt === p));
  const andere = Object.keys(PRODUKT).filter(p => !eigen.includes(p));
  const kopfzeile = textVon("didacticui.produkte-kopf", {produkt:textVon("didacticui.spalte-produkt")});
  const prod = eigen.length ? eigen.map(zeile).join("") : `<tr><td colspan="5" class="leer-zeile">${textVon("didacticui.noch-keine-fabrik")}</td></tr>`;
  const weitere = andere.length ? `<details class="weitere-produkte"><summary>${textVon("didacticui.weitere-produkte", {n:andere.length})}</summary><table>${kopfzeile}${andere.map(zeile).join("")}</table></details>` : "";
  const roh = Object.keys(MATERIAL).map(k => {
    const quellen = MINEN.filter(m=>m.mat===k && S.minen[m.id]);
    const quelle = quellen.length ? quellen.map(m=>m.ort).join(", ") : "–";
    return `<tr><td><i class="punkt" style="background:${MATERIAL[k].farbe}"></i> ${MATERIAL[k].name}</td><td>${quelle}</td><td class="n">${Math.round(S.mat[k]||0)}</td><td class="n">${Math.round(S.erz[k]||0)}</td></tr>`;
  }).join("");
  const eff = S.globalMod.filter(m => m.bis > S.tag);

  return textVon("didacticui.markt-verkauf-fertige-produkte", {weitere, kopf:kopfzeile, p1:(lager), p2:((!heuteSchon&&handStueck>0)?"puls":""), p3:((heuteSchon||handStueck<=0)?"disabled":""), p4:(IK.muenze), p5:(handStueck<=0?textVon("didacticui.nichts-zu-verkaufen"):heuteSchon?textVon("didacticui.heute-schon-verkauft"):textVon("didacticui.selbst-verkaufen")+handStueck+textVon("abschlusszerti.stueck")), p6:(frei), p7:(chf(VERKAUF_LOHN)), crew:(besetzung("vcrew", null, S.verkaeufer||0, VERKAUF_PLAETZE)), p8:((S.verkaeufer||0)<=0?"disabled":""), p9:((S.verkaeufer||0)<=0?"disabled":""), p10:(S.verkaeufer||0), p11:((frei<=0||(S.verkaeufer||0)>=VERKAUF_PLAETZE)?"disabled":""), p12:((frei<=0||(S.verkaeufer||0)>=VERKAUF_PLAETZE)?"disabled":""), p13:(kraft), p14:(chf((S.verkaeufer||0)*VERKAUF_LOHN)), p15:(textVon("didacticui.fabriken-stellen-her", {n:fabrikProduktion()})), p16:(prod), p17:(roh), p18:(eff.length?textVon("didacticui.aktuelle-einfluesse", {p1:(eff.map(m=>`<div class="zeile"><span>${textVon(m.art==="dollar"?"didacticui.dollar-fertigwaren":"didacticui.durchsatz-im-hafen")}</span><b>${textVon("didacticui.einfluss-wert", {prozent:Math.round(m.wert*100), tage:m.bis-S.tag})}</b></div>`).join(""))}):"")});
};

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