"use strict";
/* Blatt einer eigenen Rohstoffquelle: Lohn direkt unter der Belegschaft.
   - Reihenfolge: Werte → Belegschaft → Lohnstufe → Zufriedenheit → Ausbau →
     Sicherheit → Herkunftsnachweis. So sieht man Personal, Lohn und ihre
     Wirkung zusammen, statt drei Bildschirme auseinander.
   - Der Lohnregler zeigt live Lohnkosten und erwartete Förderung.
     Übernommen wird die Wahl beim Loslassen.
   - Ändert sich Lohn, Belegschaft oder Ausbau, steigen kurz rote/grüne
     Zeichen mit echten Zahlen auf (z. B. «Förderung +12 pro Tag», «Lohn +CHF 1'900
     pro Monat») und verschwinden nach 6 Sekunden. Auch bei Raffinerie
     («Verarbeitung») und Fabrik («Herstellung»). Früher Prozent: damit konnten
     Schüler nichts anfangen (Matty, 6.12.2026).
   - Die doppelten Überschriften «Lohn → Zufriedenheit → Streik» und
     «Sicherheit → Unfallrisiko» entfallen (stehen in den Karten selbst).
   Nur Darstellung, keine Spiellogik. */
(function(){
  const VERSION = 2;
  const style = document.createElement("style");
  style.id = "erzwelt-blatt-ordnung-style";
  style.textContent = `
    #blattinhalt .lohn-karte{min-width:0;overflow-wrap:anywhere}
    .lohn-regler-kopf{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 8px}
    .lohn-regler-kopf span{font-size:var(--f0);font-weight:700;color:var(--grau);flex:1;min-width:0}
    .lohn-regler-kopf b{font-size:var(--f3);color:#8a5a0c;background:#fff3d3;border-radius:10px;padding:3px 9px;font-variant-numeric:tabular-nums}
    #blattinhalt .lohn-regler{display:block;margin:0;width:100%;max-width:100%;touch-action:pan-y}
    .lohn-skala{position:relative;display:flex;justify-content:space-between;font-size:var(--f0);font-weight:700;color:var(--grau);margin:-2px 0 8px}
    .lohn-skala span:nth-child(2){position:absolute;left:27.2727%;transform:translateX(-15%)}
    .lohn-kennzahlen{margin-bottom:6px}
    .lohn-kennzahlen b{font-variant-numeric:tabular-nums}
    #delta-ebene{position:fixed;inset:0;z-index:60;pointer-events:none}
    .delta-chip{position:absolute;transform:translateX(-100%);white-space:nowrap;padding:4px 9px;border-radius:99px;
      font:800 13px/1.2 "Baloo 2",sans-serif;box-shadow:0 4px 12px #0003;animation:deltaSteigt 6s ease-out forwards}
    .delta-chip.gut{background:#2fbe7e;color:#fff}
    .delta-chip.schlecht{background:#e0504a;color:#fff}
    @keyframes deltaSteigt{0%{opacity:0;transform:translate(-100%,8px)}8%{opacity:1;transform:translate(-100%,0)}
      75%{opacity:1;transform:translate(-100%,-22px)}100%{opacity:0;transform:translate(-100%,-30px)}}
    body[data-anim="0"] .delta-chip{animation:deltaRuhig 6s step-end forwards}
    @keyframes deltaRuhig{0%{opacity:1}100%{opacity:0}}
    #blattinhalt .lohn-hinweis{margin:6px 0 2px;font-size:var(--f0);color:var(--grau);font-weight:600}
  `;
  document.head.appendChild(style);

  const karte = (inhalt, titel) => [...inhalt.children].find(k => k.querySelector(":scope > h3")?.textContent.trim().startsWith(titel));

  const foerderung = id => lohnVorschau(id).menge;
  let lohnGezogen=null;
  function vorschau(r){
    const id=r.dataset.id, p=+r.value;
    if(!S.minen[id]||!lohnGueltig(p)) return;
    const v=lohnVorschau(id,p), box=r.closest(".lohn-karte");
    if(!box) return;
    box.querySelector("[data-lohn-wert]").textContent=p+" %";
    box.querySelector("[data-lohn-person]").textContent=chf(v.person);
    box.querySelector("[data-lohn-kosten]").textContent=chf(v.kosten);
    box.querySelector("[data-lohn-ziel]").textContent=Math.round(v.ziel)+" %";
    box.querySelector("[data-lohn-menge]").textContent=textVon("kern.mine.pro-tag",{n:Math.round(v.menge)});
    r.style.setProperty("--p",(p-LOHN_MIN)/(LOHN_MAX-LOHN_MIN)*100+"%");
    r.setAttribute("aria-valuetext",p+" % · "+chf(v.person));
  }
  function uebernehmen(r){
    if(lohnGezogen===r) lohnGezogen=null;
    reglerAktiv=false;
    const id=r.dataset.id, m=S.minen[id], p=+r.value;
    if(!r.isConnected||!m||!lohnGueltig(p)||p===lohnProzent(m)) return;
    const fokus=document.activeElement===r;
    // Keine Gratis-Zufriedenheit durch Hin- und Herschieben: nur das Ziel ändert sich.
    lohnSetzen(m,p);
    notiz(textVon("kern.mine.lohn-aenderung",{ort:MINEN.find(d=>d.id===id).ort,prozent:p}),"gut");
    window.__erzweltKnowledgeQuestFlow?.lohnGeaendert?.();
    speichern();blattStand="";seitenStand="";zeichnen();
    if(fokus)requestAnimationFrame(()=>document.querySelector('.lohn-regler[data-id="'+id+'"]')?.focus({preventScroll:true}));
  }
  const greifen=e=>{const r=e.target.closest?.(".lohn-regler");if(r){lohnGezogen=r;reglerAktiv=true;}};
  document.addEventListener("pointerdown",greifen,true);
  document.addEventListener("touchstart",greifen,{capture:true,passive:true});
  document.addEventListener("input",e=>{const r=e.target.closest?.(".lohn-regler");if(r){lohnGezogen=r;reglerAktiv=true;vorschau(r);}});
  document.addEventListener("change",e=>{const r=e.target.closest?.(".lohn-regler");if(r)uebernehmen(r);});
  const loslassen=()=>{const r=lohnGezogen;if(r)setTimeout(()=>{if(lohnGezogen===r)uebernehmen(r);},40);};
  document.addEventListener("pointerup",loslassen,true);
  document.addEventListener("pointercancel",loslassen,true);
  document.addEventListener("touchend",loslassen,true);
  const teile=window.__erzweltBlattTeile ||= {}, vorherGezogen=teile.reglerGezogen;
  teile.reglerGezogen=(art,id)=>!!(lohnGezogen?.isConnected&&art==="mine"&&lohnGezogen.dataset.id===String(id))||vorherGezogen?.(art,id);

  function ordnen(id){
    const inhalt = document.getElementById("blattinhalt");
    if (!inhalt) return;
    const beleg = karte(inhalt, textVon("blattordnung.belegschaft")), lohn = karte(inhalt, textVon("blattordnung.lohnstufe")),
          zuf = karte(inhalt, textVon("blattordnung.zufriedenheit"));
    if (beleg && lohn && beleg.nextElementSibling !== lohn) beleg.after(lohn);
    if (lohn && zuf && lohn.nextElementSibling !== zuf) lohn.after(zuf);
    inhalt.querySelector(":scope > .mine-ursachen")?.remove();


  }

  /* ---------- Delta-Anzeige ---------- */
  let letzter = null;
  const kostenVon = id => { const m = S.minen[id], def = MINEN.find(x => x.id === id); return lohnVorschau(id).kosten; };
  // Änderung als Zahl mit Vorzeichen: Menge pro Tag (eine Stelle unter 10) oder CHF pro Monat
  function plusMinus(d, geld){
    const a = Math.abs(d), v = d > 0 ? "+" : "−";
    if (geld) return v + chf(Math.round(a / 10) * 10);
    return v + (a < 10 ? (Math.round(a * 10) / 10).toLocaleString("de-CH") : Math.round(a).toLocaleString("de-CH"));
  }
  function chip(text, gut, x, y){
    let ebene = document.getElementById("delta-ebene");
    if (!ebene){ ebene = document.createElement("div"); ebene.id = "delta-ebene"; document.body.appendChild(ebene); }
    const c = document.createElement("span");
    c.className = "delta-chip " + (gut ? "gut" : "schlecht");
    c.textContent = text;
    c.style.left = x + "px"; c.style.top = y + "px";
    ebene.appendChild(c);
    setTimeout(() => c.remove(), 6100);
  }
  // Stand eines Blatts: was es pro Tag liefert und was das Personal pro Monat kostet
  function stand(art, id){
    if (art === "mine"){ const m = S.minen[id];
      return {schluessel:[lohnProzent(m), m.arbeiter, m.ausbau || 0].join(), menge:foerderung(id), lohn:kostenVon(id), wort:"foerderung"}; }
    if (art === "raff"){ const r = S.raff[id], d = RAFF_ORTE.find(x => x.id === id);
      return {schluessel:[r.arbeiter, r.ausbau || 0].join(), wort:"verarbeitung",
        menge:d.kapazitaet * ausbauFaktor(r.ausbau) * (r.arbeiter / d.plaetze) * globalWert("hafen") * perkMult("durchsatz"),
        lohn:r.arbeiter * LAND[d.land].lohn}; }
    const fab = S.fabriken.filter(f => f.land === id);
    return {schluessel:fab.map(f => [f.produkt, f.arbeiter, f.ausbau || 0, f.restbau > 0].join(":")).join(), wort:"herstellung",
      menge:fab.reduce((a, f) => a + (f.restbau > 0 ? 0 : Math.floor(f.arbeiter * PRODUKT[f.produkt].proArbeiter * perkMult("fabrik"))), 0),
      lohn:fab.reduce((a, f) => a + f.arbeiter * LAND[f.land].lohn, 0)};
  }
  function deltaPruefen(art, id){
    const jetzt = {art, id, ...stand(art, id)};
    const vor = letzter;
    letzter = jetzt;
    if (!vor || vor.art !== art || vor.id !== id || vor.schluessel === jetzt.schluessel) return;
    const inhalt = document.getElementById("blattinhalt");
    // Sichtbarer Regler (Fabrik: mehrere Linien, der erste im DOM kann weit unten liegen)
    const regler = [...inhalt.querySelectorAll('input[type="range"]')].map(e => e.closest(".karte") || e)
      .find(k => { const b = k.getBoundingClientRect(); return b.bottom > 60 && b.top < innerHeight - 60; });
    const ziel = art !== "mine" ? regler : vor.schluessel.split(",")[0] !== jetzt.schluessel.split(",")[0] ? karte(inhalt, textVon("blattordnung.lohnstufe"))
      : regler || karte(inhalt, textVon("blattordnung.belegschaft"));
    const blatt = document.getElementById("blatt").getBoundingClientRect();
    const r = (ziel || inhalt).getBoundingClientRect();
    const x = Math.min(r.right, blatt.right) - 12;
    let y = Math.min(Math.max(r.top, blatt.top + 40), innerHeight - 110) + 10;
    const dm = jetzt.menge - vor.menge, dl = jetzt.lohn - vor.lohn;
    if (Math.abs(dm) >= 0.05){ chip(textVon("blattordnung." + jetzt.wort, {p1:plusMinus(dm)}), dm > 0, x, y); y += 30; }
    if (Math.abs(dl) >= 5) chip(textVon("blattordnung.lohnkosten", {p1:plusMinus(dl, true)}), dl < 0, x, y);
  }

  /* Nach jedem Füllen (module/blatt.js) */
  (window.__erzweltBlattTeile ||= {}).ordnen = function(art, id){
    if (art === "mine" && S.minen[id]){ ordnen(id); deltaPruefen(art, id); }
    else if ((art === "raff" && S.raff[id]) || (art === "fab" && S.fabriken.some(f => f.land === id))) deltaPruefen(art, id);
    else letzter = null;
  };
  window.__erzweltBlattOrdnung = {version:VERSION};
})();
