"use strict";
/* Leistungsnachweis: gespeicherte Buchungen, PDF vollständig offline. */
(function(){
  const money = (n, signed=false) => (n < 0 ? "-" : signed && n > 0 ? "+" : "") +
    textVon("abschlusszerti.chf") + Math.abs(n).toLocaleString("de-CH", {maximumFractionDigits:0});
  const number = n => n.toLocaleString("de-CH", {maximumFractionDigits:0});
  const escape = text => String(text ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  function report(){
    const daten = leistungsdatenSichern();
    const quellen = einnahmenAufteilung();
    const produkte = Object.entries(PRODUKT).map(([id,p]) => {
      const z = daten.produkte[id] || {hergestellt:0, verkauft:0, erloes:0};
      return {id, name:p.name, ...z, lager:S.ware[id] || 0};
    }).filter(p => p.hergestellt || p.verkauft || p.lager);
    const total = key => produkte.reduce((sum,p) => sum + p[key], 0);
    const minen = Object.values(S.minen);
    const profile = S.zertifikatProfil || {};
    return {
      name:String(profile.vorname ?? String(profile.name || "").trim().split(/\s+/)[0]).trim(),
      datum:new Date().toLocaleDateString("de-CH"), tag:S.tag, etappe:S.etappe || 1,
      abschluss:!!S.ende, status:S.ende ? (S.ende.grund === "insolvenz" ? textVon("abschlusszerti.insolvenz") :
        S.ende.geschafft ? (S.ende.medaille ? textVon("medaille.titel", {medaille:textVon("medaille." + S.ende.medaille)}) : textVon("slot.zielErreicht"))
        : textVon("abschlusszerti.etappenziel-verfehlt")) : textVon("abschlusszerti.zwischenstand"),
      // Medaille (8.12.2026): im Kopf gross, dazu die Schwellen
      medaille:S.ende?.geschafft ? (S.ende.medaille || medailleFuer(S.ende.gewinn)) : null,
      medaillenText:textVon("medaille.stufen", {bronze:mioText(medaillenStufen().bronze), silber:mioText(medaillenStufen().silber), gold:mioText(medaillenStufen().gold)}),
      schwierigkeit:schwierigkeitInfo().name, bonus:S.verkaufsBonus || (S.hilfsBonus ? 50 : 0),
      abTag:daten.abTag, vollstaendig:daten.vollstaendig,
      produkte, hergestellt:total("hergestellt"), verkauft:total("verkauft"), erloes:total("erloes"), lager:total("lager"),
      startkapital:S.startkapital ?? STARTKAPITAL, einnahmen:S.eingenommen, ausgaben:S.ausgegeben, quellen,
      bilanz:gesamtGewinn(), kasse:S.kasse, etappengewinn:etappenGewinn(),
      einfach:ohneInvestitionen(), investiert:investitionswert(),
      weitereKasse:S.kasse - ((S.startkapital ?? STARTKAPITAL) + gesamtGewinn()),
      ruf:Math.round(S.ruf), minen:minen.length,
      rohstoffe:new Set(Object.keys(S.minen).map(id => MINEN.find(m => m.id === id)?.mat).filter(Boolean)).size,
      raffinerien:Object.keys(S.raff).length, fabriken:S.fabriken.filter(f => f.restbau === 0).length,
      imBau:S.fabriken.filter(f => f.restbau > 0).length,
      team:S.arbeiterGesamt, verkaufsteam:S.verkaeufer || 0,
      nachweise:nachweisStatus().text, sicher:minen.filter(m => m.sicherheit).length,
      wissen:WISSEN.filter(w => S.wissenGesehen?.[w.id] || S.wissenQuestFlow?.fields?.[w.id]).length,
      wissenTotal:WISSEN.length, verbesserungen:Object.values(S.perks).filter(Boolean).length,
      // Epochen (siedlung.js, nebel.js), Geschichte und Tieralbum
      siedlung:S.siedlung ? {dorf:S.siedlung.name ? " «" + S.siedlung.name + "»" : "", zeit:textVon((S.siedlung.epoche || 1) > 1 ? "siedlung.zeit-kurz." + Math.min(4, S.siedlung.epoche) : "siedlung.zeit-kurz"), leute:S.siedlung.maxLeute, gefaellt:S.siedlung.gefaellt, axt:textVon("siedlung.axt." + S.siedlung.axt),
        bronze:Math.floor(S.siedlung.bronzeGesamt || 0), eisen:Math.floor(S.siedlung.eisenGesamt || 0), epoche:S.siedlung.epoche,
        fragen:S.siedlung.fragen ? Object.values(S.siedlung.fragen).flat().filter(v => typeof v === "boolean") : [],
        upg:Object.keys(S.siedlung.upg || {}).length, upgGesamt:window.__erzweltSiedlung?.upg?.length || 7, barren:S.siedlung.barrenGesamt || 0} : null,
      erkundet:S.nebel ? S.nebel.offen.map(n => textVon("nebel.region." + n)) : null,
      kapitel:window.__erzweltGeschichte?.fortschritt?.() || null,
      tiere:window.__erzweltTiere?.fortschritt?.() || null
    };
  }

  function zeitraum(r){
    return r.vollstaendig ? textVon("abschlusszerti.produktzahlen-seit-spielstart") : textVon("abschlusszerti.produktzahlen-ab-tag-aelterer", {p1:(r.abTag)});
  }

  /* Snapshot hinein, PDF-Bytes heraus. Kein Nachladen von Schriften oder Bibliotheken. */
  async function pdf(r){
    window.erzweltSpaet?.("vendor/pdf-lib-1.17.1.min.js");   // pdf-lib liegt in der Datei, läuft aber erst jetzt (Startzeit)
    const {PDFDocument, StandardFonts, rgb} = window.PDFLib;
    const doc = await PDFDocument.create();
    doc.setTitle(textVon("abschlusszerti.erzwelt-leistungsnachweis", {p1:(r.name)}));
    doc.setAuthor(textVon("abschlusszerti.erzwelt-informatische-bildung"));
    const regular = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const ink=rgb(.08,.19,.23), muted=rgb(.36,.42,.44), blue=rgb(.04,.21,.28);
    const green=rgb(.10,.39,.28), red=rgb(.65,.17,.16), pale=rgb(.94,.96,.96), gold=rgb(.89,.67,.26);
    const margin=40, width=515, bottom=52;
    let page, y;
    const safe = value => Array.from(String(value ?? "").normalize("NFC")).map(c => {
      if (c === "\n") return c;
      try { regular.encodeText(c); return c; } catch { return "?"; }
    }).join("");
    function text(value,x,top,size=9,font=regular,color=ink){
      page.drawText(safe(value), {x,y:842-top-size,size,font,color});
    }
    function rect(x,top,w,h,color){page.drawRectangle({x,y:842-top-h,width:w,height:h,color});}
    function wrap(value,maxWidth,size=9,font=regular){
      const lines=[];
      for(const paragraph of safe(value).split("\n")){
        let line="";
        for(const word of paragraph.split(/\s+/)){
          const next=line?line+" "+word:word;
          if(font.widthOfTextAtSize(next,size)<=maxWidth){line=next;continue;}
          if(line){lines.push(line);line="";}
          for(const c of word){
            if(font.widthOfTextAtSize(line+c,size)>maxWidth&&line){lines.push(line);line="";}
            line+=c;
          }
        }
        lines.push(line);
      }
      return lines;
    }
    function newPage(){
      page=doc.addPage([595,842]); y=40;
      if(doc.getPageCount()>1){text(textVon("abschlusszerti.erzwelt-leistungsnachweis-fortsetzung"),margin,y,11,bold,blue);y+=30;}
    }
    function space(h){if(y+h>842-bottom)newPage();}
    function paragraph(value,size=9,color=muted){
      for(const line of wrap(value,width,size)){space(size+5);text(line,margin,y,size,regular,color);y+=size+5;}
    }
    function heading(value,reserve=45){space(reserve);y+=10;text(value,margin,y,11,bold,blue);y+=22;}
    function row(label,value,highlight=false,wert=r.bilanz){
      space(22);
      if(highlight)rect(margin,y-2,width,23,pale);
      text(label,margin+7,y+3,9,highlight?bold:regular);
      const v=safe(value), font=highlight?bold:regular;
      text(v,margin+width-7-font.widthOfTextAtSize(v,9),y+3,9,font,highlight?(wert<0?red:green):ink);
      y+=23;
    }
    newPage();
    rect(0,0,595,100,blue);rect(margin,27,34,3,gold);
    text(textVon("abschlusszerti.erzwelt"),margin,38,22,bold,rgb(1,1,1));
    text(r.abschluss?textVon("abschlusszerti.abschlusszertifikat"):textVon("abschlusszerti.leistungsnachweis-zwischenstand"),margin,69,11,regular,rgb(.85,.93,.95));
    // Medaille rechts im Kopf: Band, Scheibe, Stern; links daneben Name der Medaille
    if(r.medaille){
      const farbe={gold:[rgb(.95,.78,.29),rgb(.66,.48,.07)],silber:[rgb(.90,.92,.94),rgb(.49,.54,.59)],bronze:[rgb(.86,.62,.40),rgb(.54,.33,.15)]}[r.medaille];
      const mx=520, mtop=58, rad=24;
      page.drawSvgPath("M0 0 L11 0 L17 26 L6 26 Z",{x:mx-17,y:842-6,color:rgb(.18,.44,.56)});
      page.drawSvgPath("M0 0 L-11 0 L-17 26 L-6 26 Z",{x:mx+17,y:842-6,color:rgb(.18,.44,.56)});
      page.drawCircle({x:mx,y:842-mtop,size:rad,color:farbe[0],borderColor:farbe[1],borderWidth:3});
      page.drawCircle({x:mx,y:842-mtop,size:rad*.62,borderColor:farbe[1],borderWidth:1.4,borderOpacity:.8});
      page.drawSvgPath("M0 -9 L2.6 -3 L9 -2.6 L4.1 1.8 L5.6 8.2 L0 4.8 L-5.6 8.2 L-4.1 1.8 L-9 -2.6 L-2.6 -3 Z",{x:mx,y:842-mtop,color:farbe[1]});
      const name=safe(textVon("medaille."+r.medaille)), sub=safe(S.ende?.tag ? textVon("nachspiel.zertifikat", {tag:S.ende.tag}) : textVon("slot.zielErreicht"));
      text(name,mx-rad-14-bold.widthOfTextAtSize(name,17),40,17,bold,rgb(1,1,1));
      text(sub,mx-rad-14-regular.widthOfTextAtSize(sub,9),63,9,regular,rgb(.85,.93,.95));
    }
    y=117;
    const nameLines=wrap(r.name,width,17,bold);
    nameLines.forEach(line=>{space(22);text(line,margin,y,17,bold);y+=22;});
    paragraph(textVon("abschlusszerti.datum-spieltag", {p1:(r.datum), p2:(number(r.tag))}),9);
    paragraph(textVon("abschlusszerti.etappe", {p1:(r.schwierigkeit), p2:(r.bonus?textVon("abschlusszerti.bonus-verkaufserloese", {p1:(r.bonus)}):""), p3:(r.etappe), p4:(r.status)}),9);
    if(r.abschluss&&S.ende?.grund!=="insolvenz")paragraph(r.medaillenText,9);
    y+=7;
    const metrics=[[textVon("abschlusszerti.hergestellt"),number(r.hergestellt)+textVon("abschlusszerti.stueck")],[textVon("abschlusszerti.verkauft"),number(r.verkauft)+textVon("abschlusszerti.stueck")],[textVon("abschlusszerti.verkaufserloes"),money(r.erloes)]];
    space(54);
    metrics.forEach(([label,value],i)=>{
      const x=margin+i*175;
      rect(x,y,165,47,pale);text(label,x+10,y+8,7,bold,muted);
      const size=Math.min(12,145/bold.widthOfTextAtSize(safe(value),1));
      text(value,x+10,y+23,size,bold,blue);
    });y+=54;
    heading(textVon("abschlusszerti.produktion-verkauf"),65);
    paragraph(zeitraum(r),8);
    if(!r.vollstaendig)paragraph(textVon("abschlusszerti.fruehere-mengen-und-produkterloese"),8);
    const columns=[margin+7,margin+188,margin+259,margin+323,margin+width-7];
    function tableHeader(){
      rect(margin,y,width,23,blue);
      [textVon("abschlusszerti.produkt"),textVon("abschlusszerti.hergestellt-2"),textVon("abschlusszerti.verkauft-2"),textVon("abschlusszerti.lager"),textVon("abschlusszerti.erloes-gesamt")].forEach((v,i)=>{
        const sz=8;const x=i===4?columns[i]-bold.widthOfTextAtSize(v,sz):columns[i];
        text(v,x,y+7,sz,bold,rgb(1,1,1));
      });y+=23;
    }
    space(47);tableHeader();
    if(!r.produkte.length){space(25);text(textVon("abschlusszerti.noch-keine-produkte-hergestellt"),margin+7,y+7,9);y+=25;}
    r.produkte.forEach((p,i)=>{
      const lines=wrap(p.name,173,9), height=Math.max(25,lines.length*12+10);
      if(y+height>842-bottom){newPage();tableHeader();}
      if(i%2===0)rect(margin,y,width,height,pale);
      lines.forEach((line,j)=>text(line,columns[0],y+7+j*12,9));
      [p.hergestellt,p.verkauft,p.lager].forEach((v,j)=>text(number(v),columns[j+1],y+7,9));
      const amount=money(p.erloes);
      text(amount,columns[4]-regular.widthOfTextAtSize(safe(amount),8),y+7,8);
      y+=height;
    });
    heading(textVon("abschlusszerti.finanzbilanz-seit-spielstart"),180);
    row(textVon("abschlusszerti.startkapital"),money(r.startkapital));
    if(r.quellen){
      row(textVon("monatsuebersicht.verkauf"),money(r.quellen.produkte));
      row(textVon("monatsuebersicht.verbesserungen"),money(r.quellen.verbesserungen));
      row(textVon("monatsuebersicht.tiere"),money(r.quellen.tiere));
      if(Math.abs(r.quellen.frueher)>.005){
        row(textVon("monatsuebersicht.frueher"),money(r.quellen.frueher));
        paragraph(textVon("monatsuebersicht.frueherHinweis",{tag:r.quellen.abTag}),8);
      }
    }
    row(textVon("abschlusszerti.einnahmen-gesamt"),money(r.einnahmen));
    row(textVon("abschlusszerti.ausgaben-gesamt"),money(-r.ausgaben));
    // Einfach: Investitionen zählen nicht fürs Ziel. Darum das laufende Geschäft hervorheben, nicht den Verlust durch den Aufbau
    // (Durchspielen 4.12.2026: rote Zeile −780'960, der Abschluss-Dialog sagte −61'000)
    row(textVon("abschlusszerti.gewinn-verlust-einnahmen-minus"),money(r.bilanz,true),!r.einfach);
    if(r.einfach){
      row(textVon("abschlusszerti.davon-investiert"),money(-r.investiert));
      row(textVon("abschlusszerti.laufend-gesamt"),money(r.bilanz+r.investiert,true),true,r.bilanz+r.investiert);
    }
    if(Math.abs(r.weitereKasse)>.005){
      row(textVon("abschlusszerti.weitere-kassenbewegungen"),money(r.weitereKasse,true));
      paragraph(textVon("monatsuebersicht.kassenBonusHinweis"),8);
    }
    row(textVon("abschlusszerti.schlusskasse-inklusive-startkapital"),money(r.kasse));
    if(r.etappe>1)row(textVon("abschlusszerti.gewinn-verlust-nur-etappe", {p1:(r.etappe)}),money(r.etappengewinn,true));
    paragraph(textVon("abschlusszerti.verkaufserloese-sind-einnahmen-vor"),8);
    heading(textVon("abschlusszerti.deine-lieferkette-entscheidungen"),100);
    paragraph(textVon("abschlusszerti.rohstoffquellen-rohstoffarten-raffinerien-fertige", {p1:(r.minen), p2:(r.rohstoffe), p3:(r.raffinerien), p4:(r.fabriken), p5:(r.imBau?textVon("abschlusszerti.im-bau", {p1:(r.imBau)}):"")}),9,ink);
    paragraph(textVon("abschlusszerti.team-personen-davon-im", {p1:(r.team), p2:(r.verkaufsteam), p3:(r.ruf)}),9,ink);
    paragraph(textVon("abschlusszerti.lieferkettennachweise-sicherheit-verbessert-quellen", {p1:(r.nachweise), p2:(r.sicher), p3:(r.minen)}),9,ink);
    paragraph(textVon("abschlusszerti.wissen-angesehen-bereiche-verbesserungen", {p1:(r.wissen), p2:(r.wissenTotal), p3:(r.verbesserungen)}),9,ink);
    if(r.produkte.length){
      const bestseller=[...r.produkte].sort((a,b)=>b.erloes-a.erloes)[0];
      if(bestseller.erloes>0)paragraph(textVon("abschlusszerti.hoechster-produkterloes-mit-verkauften", {p1:(bestseller.name), p2:(number(bestseller.verkauft)), p3:(money(bestseller.erloes))}),9,green);
    }
    if(r.siedlung||r.erkundet||r.kapitel){
      heading(textVon("abschlusszerti.geschichte-erkundung"),80);
      if(r.siedlung)paragraph(textVon("abschlusszerti.siedlung",r.siedlung),9,ink);
      if(r.siedlung&&r.siedlung.bronze>0)paragraph(textVon("abschlusszerti.bronze",r.siedlung),9,ink);
      if(r.siedlung&&r.siedlung.eisen>0)paragraph(textVon("abschlusszerti.eisen",r.siedlung),9,ink);
      if(r.siedlung&&(r.siedlung.upg||r.siedlung.barren))paragraph(textVon("abschlusszerti.dorf",{n:r.siedlung.upg||0,gesamt:r.siedlung.upgGesamt||7,barren:r.siedlung.barren||0}),9,ink);
      if(r.siedlung&&r.siedlung.fragen?.length)paragraph(textVon("abschlusszerti.epochen-fragen",{richtig:r.siedlung.fragen.filter(Boolean).length,gesamt:r.siedlung.fragen.length}),9,ink);
      if(r.erkundet)paragraph(textVon("abschlusszerti.erkundet",{liste:r.erkundet.join(", "),n:r.erkundet.length,gesamt:6}),9,ink);
      if(r.kapitel)paragraph(textVon("abschlusszerti.kapitel",{n:r.kapitel.n,gesamt:r.kapitel.gesamt,denk:r.kapitel.denk??0,tiere:r.tiere?.n??0,tiereGesamt:r.tiere?.gesamt??0}),9,ink);
    }
    const pages=doc.getPages();
    pages.forEach((p,i)=>{
      page=p;rect(margin,803,width,1,pale);
      text(textVon("abschlusszerti.erzwelt-rohstoffe-lieferketten-lernsimulation"),margin,813,8,regular,muted);
      text(`${i+1} / ${pages.length}`,520,813,8,regular,muted);
    });
    return doc.save();
  }

  function certificateCard(){
    const r=report();
    const K=k=>textVon("abschlusszerti.karte."+k);   // Sätze in texte.de.js, Gerüst hier
    return `<section class="karte zertifikat-karte" aria-labelledby="zertifikat-titel">
      <h2 id="zertifikat-titel">${r.abschluss?textVon("abschlusszerti.dein-pdf-abschluss"):textVon("abschlusszerti.dein-leistungsnachweis")}</h2>
      <p>${K("text")}</p>
      <div class="zertifikat-summe"><b>${money(r.bilanz,true)}</b><span>${K("summe")}</span></div>
      <p class="ort">${textVon("abschlusszerti.karte.zahlen", {hergestellt:number(r.hergestellt), verkauft:number(r.verkauft), lager:number(r.lager)})}</p>
      <p class="ort">${escape(zeitraum(r))}${r.vollstaendig?"":textVon("abschlusszerti.fruehere-fehlen")}</p>
      <form id="erzwelt-zertifikat-form">
        <label for="zertifikat-name">${K("vorname")}</label>
        <input id="zertifikat-name" name="vorname" autocomplete="given-name" maxlength="120" required value="${escape(r.name)}" placeholder="${K("platzhalter")}">
        <button type="submit" class="cta gruen">${r.abschluss?textVon("abschlusszerti.pdf-abschluss-herunterladen"):textVon("abschlusszerti.pdf-zwischenstand-herunterladen")}</button>
        <p id="zertifikat-status" role="status" aria-live="polite"></p>
      </form>
      ${r.abschluss ? `<button type="button" class="cta still" data-tun="abschluss" aria-haspopup="dialog">${textVon("abschlusszerti.zurueck-zum-abschluss")}</button>` : ""}
    </section>`;
  }
  /* Ziel-Reiter: Zertifikat-Karte vor «Neue Runde» (Reihenfolge: module/seiten.js) */
  const seitenTeile=(window.__erzweltSeitenTeile ||= {});
  seitenTeile.zielZertifikat=()=>certificateCard();
  // Ein laufender Spieltag darf das aktive Formular nicht ersetzen.
  seitenTeile.formularOffen=name=>!!(name==="ziel" && (exporting || document.activeElement?.closest("#erzwelt-zertifikat-form")));
  /* Nach dialogZeigen: PDF-Abschluss am Rundenende (module/meldungen.js) */
  (window.__erzweltMeldungenTeile ||= {}).dialogZertifikat=function(){
    if(!S.ende)return;
    const button=document.createElement("button");
    button.type="button";button.className="wahl";button.dataset.certificateOpen="1";
    button.innerHTML=`<b>${textVon("abschlusszerti.pdf-abschluss-erstellen-produkte")}</b><small>${textVon("abschlusszerti.pdf-abschluss-unter")}</small>`;
    // Abschluss kompakt (logik-fixes.js): kurz und vorne in die Reihe «PDF | Etappe 2»
    const wahlen=document.getElementById("d-wahlen"), reihe=wahlen.querySelector('[data-reihe="abschluss"]');
    const erste=wahlen.querySelector(".wahl");
    if(reihe){button.innerHTML=`<b>${textVon("abschluss.pdf")}</b>`;reihe.prepend(button);}
    else if(erste&&wahlen.closest(".dialog.abschluss")&&!S.ende.geschafft){button.innerHTML=`<b>${textVon("abschluss.pdf")}</b>`;erste.after(button);}
    else wahlen.prepend(button);
  };
  const style=document.createElement("style");
  style.textContent=`
    body:has(#erzwelt-zertifikat-form:focus-within) #quest{display:none!important}
    .zertifikat-karte{border:2px solid #75aa93}
    .zertifikat-karte p{overflow-wrap:anywhere}
    .zertifikat-karte label{display:block;font-weight:700;margin:12px 0 5px}
    .zertifikat-karte input{box-sizing:border-box;width:100%;min-width:0;min-height:44px;padding:10px;border:1px solid #9aaca8;border-radius:9px;background:#fff;color:#163c42;font:inherit}
    .zertifikat-karte input:focus-visible{outline:3px solid #2584ac;outline-offset:2px}
    .zertifikat-karte .cta{margin-top:16px;white-space:normal}
    .zertifikat-summe{display:flex;flex-direction:column;gap:3px;padding:14px;background:#eef5f0;border-radius:10px;color:#163c42}
    .zertifikat-summe b{font-size:var(--f3);overflow-wrap:anywhere}
    .zertifikat-summe span{font-size:var(--f0)}
    #zertifikat-status:empty{display:none}
  `;
  document.head.appendChild(style);
  document.addEventListener("click",e=>{
    if(!e.target.closest("[data-certificate-open]"))return;
    e.preventDefault();e.stopImmediatePropagation();
    modalOffen=false;document.getElementById("schleier").hidden=true;
    seiteWechseln("ziel");
    document.getElementById("zertifikat-name")?.focus();
  },true);
  document.addEventListener("input",e=>{
    if(!e.target.closest("#erzwelt-zertifikat-form"))return;
    S.zertifikatProfil={vorname:document.getElementById("zertifikat-name").value};
    speichern();
  });
  let exporting=false;
  document.addEventListener("submit",async e=>{
    if(e.target.id!=="erzwelt-zertifikat-form")return;
    e.preventDefault();
    if(exporting)return;
    const name=document.getElementById("zertifikat-name");
    if(!name.value.trim()){name.setCustomValidity(textVon("abschlusszerti.bitte-gib-deinen-vornamen"));name.reportValidity();name.setCustomValidity("");return;}
    S.zertifikatProfil={vorname:name.value.trim()};speichern();
    const snapshot=report(); // Alle Werte vor dem ersten await festhalten.
    const status=document.getElementById("zertifikat-status");
    exporting=true;status.textContent=textVon("abschlusszerti.pdf-wird-erstellt");
    try{
      const bytes=await pdf(snapshot);
      const url=URL.createObjectURL(new Blob([bytes],{type:"application/pdf"}));
      const link=document.createElement("a");link.href=url;
      const filename=snapshot.name.replace(/[^\p{L}\p{N}_-]+/gu,"_");
      link.download=`Erzwelt_${snapshot.abschluss?"Abschluss":"Zwischenstand"}_${filename}_Tag${snapshot.tag}.pdf`;
      document.body.appendChild(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      status.textContent="";
    }catch(error){status.textContent=textVon("abschlusszerti.das-pdf-konnte-nicht");console.error(textVon("abschlusszerti.erzwelt-pdf"),error);}
    finally{exporting=false;}
  });
  window.__erzweltCertificate={version:1,report,pdf};
})();
