"use strict";
const SHOULD_DIDAKTIK_VERSION = 1;
const RAFF_SPEZIAL = {
  r_china:["seltene","silizium","indium","tantal"],
  r_malay:["seltene","zinn","tantal"],
  r_chile:["kupfer","lithium","silber"],
  r_de:["kupfer","zinn","silber","indium","gold"],
  r_usa:["lithium","nickel","kobalt","seltene"],
  r_pori:["kupfer"],
  r_pawlodar:["alu"]
};
RAFF_ORTE.forEach(r=>{r.spezial=RAFF_SPEZIAL[r.id]||[];});

const ketteShould=WISSEN.find(s=>s.id==="kette");
if(ketteShould){
  ketteShould.kurz=textVon("didacticshould.rohstoff-raffinerie-fabrik-markt");
  ketteShould.text=[
    textVon("didacticshould.eine-lieferkette-verbindet-mehrere"),
    textVon("didacticshould.die-entfernung-ist-geografische")
  ];
}
const chemShould=WISSEN.find(s=>s.id==="chemie");
if(chemShould){
  chemShould.text=[
    textVon("didacticshould.die-ausbeute-ist-ein"),
    textVon("didacticshould.jede-raffinerie-kann-im")
  ];
}

const modellShould=WISSEN.find(s=>s.id==="modell");
if(modellShould&&modellShould.text){
  modellShould.text[1]=textVon("didacticshould.der-kern-des-modells");
}
function shouldMigration(){
  if(!S||typeof S!=="object")return;
  // Schon aktuell: nichts tun (früher performance-pass.js)
  if(S.shouldDidaktikVersion===SHOULD_DIDAKTIK_VERSION&&S.wissenGesehen&&typeof S.wissenGesehen==="object")return;
  if(!S.wissenGesehen||typeof S.wissenGesehen!=="object")S.wissenGesehen={};
  S.shouldDidaktikVersion=SHOULD_DIDAKTIK_VERSION;
}
/* Praxisaufgabe einer Wissensstufe: Fassung in knowledge-quest-flow.js.
   Hier nur deklariert, damit knowledge-quest-flow.js sie ersetzen kann. */
function wissenPraxis(segId,stufe){}   // Platzhalter: Fassung in knowledge-quest-flow.js
/* Lupe: vor und nach dem Füllen (Reihenfolge: module/wissen.js) */
(window.__erzweltWissenTeile ||= {}).lupeVor=function(segId){
  shouldMigration();
  S.wissenGesehen[segId]=true;
};
(window.__erzweltWissenTeile ||= {}).lupeVoraussetzung=function(segId){
  const seg=WISSEN.find(s=>s.id===segId),next=seg&&naechsterPerk(seg);
  if(!seg||!next){speichern();return;}
  const idx=seg.perks.indexOf(next),praxis=wissenPraxis(segId,idx);
  const button=document.querySelector("#lupeinhalt [data-tun='perk']");
  const card=button?.closest(".perkkarte");
  if(card){
    card.querySelector(".didaktik-praxis")?.remove();
    const note=document.createElement("div");
    note.className="notiz didaktik-praxis";
    note.innerHTML=textVon("didacticshould.voraussetzung", {p1:(praxis.text), p2:(praxis.ok?textVon("didacticshould.voraussetzung-erfuellt-die-verbesserung"):textVon("didacticshould.voraussetzung-noch-nicht-erfuellt-2"))});
    button?.before(note);
  }
  if(button){
    const vorherGesperrt=idx>0&&!S.perks[seg.perks[idx-1].id];
    const preis=perkKosten(next),genug=S.kasse>=preis,quizOk=perkFrei(segId);
    const geht=praxis.ok&&!vorherGesperrt&&genug&&quizOk;
    button.disabled=!geht;
    button.classList.toggle("puls",geht);
    button.innerHTML=vorherGesperrt?textVon("didacticshould.vorherige-verbesserung-fehlt"):!praxis.ok?textVon("didacticshould.voraussetzung-noch-nicht-erfuellt"):!quizOk?textVon("quiz.zuerst"):!genug?textVon("didacticshould.zu-wenig-geld")+chf(preis):IK.gluehbirne+textVon("didacticshould.verbesserung-finanzieren")+chf(preis);
  }
  speichern();
};
/* Alles läuft und jede Fabrik macht etwa so viel, wie gekauft wird: Wachsen geht nur mit einem weiteren Produkt */
function neuesProduktHinweis(){
  const laufen=S.fabriken.filter(f=>f.restbau===0&&f.arbeiter>0);
  if(!laufen.length||S.fabriken.some(f=>f.restbau>0)||!laufen.every(f=>fabrikProduktion(f.produkt)>=nachfrage(f.produkt)*0.85))return null;
  // Erst wachsen, wenn die Kette steht: kein Engpass, gut zwei Monate gelaufen, Geld für Fabrik und Rohstoffquelle da.
  // Nicht «Monat im Plus» verlangen: auf Schwer macht das Ladekabel allein jeden Monat Verlust (Kontrolllauf Schwer)
  if(S.tag<60||S.kasse<400000||window.__erzweltEngpass?.engpass?.())return null;
  const p=laufen[0].produkt;
  return[textVon("didacticshould.zweites-produkt"),textVon("didacticshould.zweites-produkt-text",{produkt:PRODUKT[p].name,n:Math.round(nachfrage(p))})];
}
/* Hinweis für die Aufgabenkarte ausserhalb von Tutorial und Wissens-Quest:
   ersetzt die Fassung des Kerns (Reihenfolge: module/wissen.js) */
(window.__erzweltWissenTeile ||= {}).hinweis=function(){
  const minen=offeneMinen();
  if(!minen.length)return[textVon("didacticshould.noch-keine-rohstoffquelle"),textVon("didacticshould.welches-material-brauchst-du")];
  const ohne=minen.find(id=>S.minen[id].arbeiter===0);
  if(ohne)return[textVon("didacticshould.eine-rohstoffquelle-steht-still"),textVon("didacticshould.hat-kein-personal-pruefe", {p1:(MINEN.find(x=>x.id===ohne).ort)})];
  const gefahr=minen.find(id=>S.minen[id].zufriedenheit<35&&S.minen[id].arbeiter>0);
  if(gefahr)return[textVon("didacticshould.niedrige-zufriedenheit-in")+MINEN.find(x=>x.id===gefahr).ort,textVon("didacticshould.die-zufriedenheit-ist-niedrig")];
  if(!Object.keys(S.raff).length)return[textVon("didacticshould.noch-keine-raffinerie-vorhanden"),textVon("didacticshould.in-deiner-lieferkette-fehlt")];
  const aktiveRaff=Object.keys(S.raff).filter(id=>S.raff[id].arbeiter>0);
  if(!aktiveRaff.length)return[textVon("didacticshould.die-verarbeitung-steht-still"),textVon("didacticshould.du-hast-eine-raffinerie")];
  const kapa=aktiveRaff.reduce((a,id)=>{const d=RAFF_ORTE.find(x=>x.id===id);return a+d.kapazitaet*ausbauFaktor(S.raff[id].ausbau)*(S.raff[id].arbeiter/d.plaetze);},0);
  // Nur wenn mehr Material auch mehr verkauft: Macht jede Fabrik schon so viel, wie gekauft wird, hilft eine grössere Raffinerie nicht
  // (Testlauf Einfach 6.12.2026: der Hinweis stand bis Tag 720 und verdeckte «Wachsen mit einem neuen Produkt»)
  const mehrHilft=!S.fabriken.length||S.fabriken.some(f=>f.restbau===0&&f.arbeiter>0&&fabrikProduktion(f.produkt)<nachfrage(f.produkt)*0.85);
  if(mehrHilft&&Object.keys(S.erz).filter(k=>(S.mat[k]||0)<MAT_LAGER_VOLL).reduce((a,k)=>a+(+S.erz[k]||0),0)>kapa*5)return[textVon("didacticshould.rohstoffbestand-ist-hoch"),textVon("didacticshould.vergleiche-foerderung-und-raffineriedurchsatz")];
  if(!S.fabriken.length)return[textVon("didacticshould.noch-keine-fabrik-vorhanden"),textVon("didacticshould.welche-produkte-passen-zu")];
  const leer=S.fabriken.find(f=>f.restbau===0&&f.arbeiter===0);
  if(leer)return[textVon("didacticshould.eine-fabrik-steht-still"),textVon("didacticshould.die-anlage-ist-fertig")];
  for(const f of S.fabriken){
    if(f.restbau>0)continue;
    const fehlt=Object.keys(PRODUKT[f.produkt].rezept).filter(k=>(S.mat[k]||0)<PRODUKT[f.produkt].rezept[k]*3);
    if(fehlt.length)return[textVon("didacticshould.produktion-stockt")+fehlt.map(k=>MATERIAL[k].name).join(", "),textVon("didacticshould.kette-rueckwaerts")];
  }
  if(warenLager()>0&&verkaufsKraft()===0)return[textVon("didacticshould.fertige-ware-liegt-im"),textVon("didacticshould.vergleiche-lager-nachfrage-und")];
  if(warenLager()>verkaufsKraft()*12&&verkaufsKraft()>0){
    // Verkauf schafft schon die ganze Nachfrage: mehr Verkaufspersonal hilft nicht, die Fabrik macht zu viel (Testlauf 6.12.2026:
    // Verbesserung «Fabrik +12 %» → 43 statt 39 Stück, Lager 1100, Preis −35 %)
    const produkte=S.fabriken.filter(f=>f.restbau===0&&f.arbeiter>0).map(f=>f.produkt).filter((p,i,a)=>a.indexOf(p)===i);
    const zuviel=produkte.find(p=>fabrikProduktion(p)>nachfrage(p)*1.03);
    if(zuviel&&verkaufsKraft()>=produkte.reduce((a,p)=>a+nachfrage(p),0))return[textVon("didacticshould.warenbestand-ist-hoch"),textVon("didacticshould.zu-viel-produktion",{produkt:PRODUKT[zuviel].name,n:Math.round(nachfrage(zuviel)),m:fabrikProduktion(zuviel)})];
    return[textVon("didacticshould.warenbestand-ist-hoch"),textVon("didacticshould.mehr-verkauf")];
  }
  if(freieArbeiter()>15)return[freieArbeiter()+textVon("didacticshould.personen-ohne-aufgabe"),textVon("didacticshould.pruefe-ob-du-dieses")];
  if(S.ruf<55)return[textVon("didacticshould.ein-niedriger-ruf-senkt"),textVon("didacticshould.pruefe-meldungen-und-fruehere")];
  // Das Ziel braucht ein zweites Produkt. Dieser Hinweis kommt darum vor «Verbesserung möglich»
  // (Kontrolllauf Mittel, 5.12.2026: mit dem Ladekabel allein nur +15–40k pro Monat, Ziel 3 Mio)
  // Einfach auch (Testlauf 6.12.2026: mit einem Produkt 397k–574k in 720 Tagen, damals Ziel 1 Mio)
  {const w=neuesProduktHinweis();if(w)return w;}
  const praxisOffen=WISSEN.filter(seg=>{const p=naechsterPerk(seg);return p&&wissenPraxis(seg.id,seg.perks.indexOf(p)).ok;});
  if(praxisOffen.length)return[textVon("didacticshould.voraussetzung-fuer-eine-verbesserung"),textVon("didacticshould.im-reiter-wissen-findest")];
  const nahe=minen.find(id=>ausbauVerdoppelt(S.minen[id].ausbau||0));
  if(nahe)return[textVon("didacticshould.naechste-ausbaustufe-mit-groesserer"),textVon("didacticshould.vergleiche-kosten-und-wirkung")];
  // Materiallager voll: die Raffinerie lässt den Rohstoff liegen, die Leute in der Quelle arbeiten umsonst
  const voll=Object.keys(MATERIAL).find(k=>(S.mat[k]||0)>=MAT_LAGER_VOLL&&(S.erz[k]||0)>MAT_LAGER_VOLL/3&&materialMine(k)&&S.minen[materialMine(k)].arbeiter>5);
  if(voll){const m=MINEN.find(x=>x.id===materialMine(voll));return[textVon("didacticshould.lager-voll",{mat:MATERIAL[voll].name}),textVon("didacticshould.lager-voll-text",{mat:MATERIAL[voll].name,ort:m.ort})];}
  // Alles läuft und jede Fabrik macht etwa so viel, wie gekauft wird: Wachsen geht nur mit einem weiteren Produkt
  // (Durchspielen 4.12.2026: ab Tag ~550 gab es keine Aufgabe mehr, nur Warten)
  return neuesProduktHinweis();
};
/* Aufgabenkarte: Kopf «Hinweis» ausserhalb des Tutorials setzt module/quest.js. */
/* Spieltag (tagVor): steht jetzt im Kern */

function kmDistanz(idA,idB){
  const a=ORT[idA],b=ORT[idB];if(!a||!b)return 0;const rad=x=>x*Math.PI/180,dLat=rad(b[1]-a[1]),dLon=rad(b[0]-a[0]);
  const q=Math.sin(dLat/2)**2+Math.cos(rad(a[1]))*Math.cos(rad(b[1]))*Math.sin(dLon/2)**2;
  return 6371*2*Math.atan2(Math.sqrt(q),Math.sqrt(1-q));
}
/* Lieferweg-Beispiel: nur neu rechnen, wenn sich Standorte geändert haben (früher performance-pass.js) */
const lieferwegStand=()=>JSON.stringify([
  tutorialLaeuft()?S.tutorial:-1,
  Object.keys(S.minen).sort(),Object.keys(S.raff).sort(),
  S.fabriken.map(f=>[f.produkt,f.land,f.restbau===0?0:1])
]);
let beispielStand="",beispielWert=null;
function beispielKette(){
  const stand=lieferwegStand();
  if(stand===beispielStand)return beispielWert;
  beispielStand=stand;beispielWert=beispielKetteRechnen();
  return beispielWert;
}
function beispielKetteRechnen(){
  if(tutorialLaeuft())return null;
  const fabrik=S.fabriken.find(f=>f.restbau===0);if(!fabrik)return null;
  const fabId="f_"+fabrik.land;if(!ORT[fabId])return null;
  const rezept=Object.keys(PRODUKT[fabrik.produkt].rezept);
  const mineIds=offeneMinen().filter(id=>rezept.includes(MINEN.find(x=>x.id===id)?.mat)),raffIds=Object.keys(S.raff);
  if(!mineIds.length||!raffIds.length)return null;
  let best=null;
  for(const mineId of mineIds){const mat=MINEN.find(x=>x.id===mineId).mat;
    for(const raffId of raffIds){const bonus=(RAFF_SPEZIAL[raffId]||[]).includes(mat)?0.85:1,d1=kmDistanz(mineId,raffId),d2=kmDistanz(raffId,fabId),score=(d1+d2)*bonus;
      if(!best||score<best.score)best={mineId,raffId,fabId,mat,d1,d2,score,fabrik};}}
  return best;
}
let lieferwegZuletzt="";
function lieferwegZeichnen(){
  const stand=lieferwegStand()+"|"+aktiveSeite+"|"+(offenesBlatt?`${offenesBlatt.art}:${offenesBlatt.id}`:"-");
  if(stand===lieferwegZuletzt)return;
  lieferwegZuletzt=stand;
  if(!document.querySelector("svg.weltkarte"))return;
  let note=document.getElementById("didaktik-route-note");
  if(!note){
    note=document.createElement("div");note.id="didaktik-route-note";
    note.style.cssText="position:absolute;left:10px;bottom:calc(var(--dockh) + 10px);z-index:12;max-width:min(310px,calc(100vw - 82px));background:#fffaf0ee;color:#241c14;border:1px solid #d9c9aa;border-radius:14px;padding:8px 10px;box-shadow:0 3px 12px #0002;font-size:var(--f0);font-weight:700;line-height:1.3;pointer-events:none";
    document.getElementById("sicht")?.appendChild(note);
  }
  const r=beispielKette(),sichtbar=!!r&&aktiveSeite==="karte"&&!offenesBlatt;note.hidden=!sichtbar;if(!sichtbar)return;
  const mine=MINEN.find(x=>x.id===r.mineId),raff=RAFF_ORTE.find(x=>x.id===r.raffId),km=(Math.round((r.d1+r.d2)/100)*100).toLocaleString("de-CH");
  note.innerHTML=textVon("didacticshould.beispielweg-auf-der-karte", {p1:(mine.ort), p2:(raff.ort), p3:(LAND[r.fabrik.land].name), p4:(km)});
}
/* Vor jedem Zeichnen shouldMigration, danach Lieferweg (Reihenfolge: module/karte.js) */
Object.assign((window.__erzweltKarteTeile ||= {}), {shouldVor:() => shouldMigration(), lieferweg:() => lieferwegZeichnen()});
shouldMigration();seitenStand="";blattStand="";zeichnen();
