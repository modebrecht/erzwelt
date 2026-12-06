"use strict";
/* Didaktischer Qualitäts-Pass für das Tutorial (Schritte: einfuehrung.js).
   Keine neuen Lernziele: Aufgabe + Begründung + sichtbarer Platz in der Lieferkette. */

(function(){
  const style=document.createElement("style");
  style.id="erzwelt-tutorial-enhance-style";
  style.textContent=`
    #quest.tutorial-aktiv:not(.breit){width:min(64%,300px)}
    #quest .tutorial-kette{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin:8px 0 6px}
    #quest .tutorial-phase{min-width:0;padding:4px 3px;border-radius:8px;background:#e8deca;color:#78684e;
      text-align:center;font-size:9px;font-weight:800;line-height:1.1;border:1px solid transparent}
    #quest .tutorial-phase b{display:block;font-family:"Baloo 2",sans-serif;font-size:11px;line-height:1}
    #quest .tutorial-phase.erledigt{background:#e0f2e8;color:#276b4d}
    #quest .tutorial-phase.aktiv{background:#fff0c9;color:#71500e;border-color:#edc766;box-shadow:0 0 0 2px #f5b73d20}
    #quest .tutorial-phase-name{font-size:10px;color:var(--grau);font-weight:800;text-align:center;margin:-1px 0 5px}
    #quest .tutorial-zusammenhang{margin-top:6px;padding:6px 8px;border-radius:9px;background:#eef6f3;color:#31594a;
      font-size:10.5px;line-height:1.25;font-weight:700}
    #quest .tutorial-zusammenhang b{display:inline;font-family:inherit;font-size:inherit;color:#1f6b4e;margin:0}
    #quest:not(.breit) .tutorial-phase span{display:none}
    #quest:not(.breit) .tutorial-phase{padding:4px 2px}

    #tutorial-lernfeedback{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 68px);z-index:90;
      width:min(92vw,480px);transform:translateX(-50%);pointer-events:none;padding:10px 13px;border-radius:14px;
      background:#f5fff9;color:#214f3c;border:2px solid #69bf91;box-shadow:0 7px 22px #0003;
      font-size:var(--f1);font-weight:700;text-align:center;overflow:hidden;
      animation:tutorialFeedbackEin .22s ease-out both}
    #tutorial-lernfeedback b{font-family:"Baloo 2",sans-serif;color:#17613f}
    #tutorial-lernfeedback.feedback-aus{animation:tutorialFeedbackAus 240ms ease-in both}
    #spiel #quest #tutorial-lernfeedback.in-aufgabe{position:relative;inset:auto!important;z-index:auto;width:auto;transform:none;float:none;
      margin:0 0 7px;padding:5px 9px 7px;border-width:1.5px;border-radius:10px;box-shadow:none;text-align:left;font-size:var(--f0);line-height:1.35;
      animation:aufgabeFeedbackEin .22s ease-out both}
    #spiel #quest:is(.mini,.kompakt) > #tutorial-lernfeedback.in-aufgabe{display:block!important;margin:0 0 5px}
    #spiel #quest.mini:has(> #tutorial-lernfeedback) > .klapp-knopf{top:auto!important;bottom:4px;transform:none!important}
    #quest #tutorial-lernfeedback.in-aufgabe b{display:inline;font-size:inherit;margin:0;line-height:inherit}
    #quest #tutorial-lernfeedback.in-aufgabe.feedback-aus{animation:aufgabeFeedbackAus 240ms ease-in both}
    @keyframes aufgabeFeedbackEin{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
    @keyframes aufgabeFeedbackAus{to{opacity:0}}
    .lernfeedback-zeit{position:absolute;left:0;right:0;bottom:0;height:3px;
      transform-origin:left;background:linear-gradient(90deg,#2fbe7e,#8ce6b5,#f5b73d)}
    @keyframes tutorialFeedbackEin{from{opacity:0;transform:translate(-50%,-8px)}to{opacity:1;transform:translateX(-50%)}}
    @keyframes tutorialFeedbackAus{from{opacity:1}to{opacity:0}}
  `;
  document.head.appendChild(style);

  const PHASEN=[
    // Schritt-IDs aus einfuehrung.js.
    {id:"rohstoff",nr:1,label:textVon("tutorialenhanc.rohstoffe"),steps:["kupfer-auf","kupfer-crew","alu-auf","alu-crew","zinn-auf","zinn-crew"]},
    {id:"raff",nr:2,label:textVon("tutorialenhanc.raffination"),steps:["raff","raffcrew"]},
    {id:"fab",nr:3,label:textVon("tutorialenhanc.fertigung"),steps:["fab","fab-crew"]},
    {id:"verkauf",nr:4,label:textVon("tutorialenhanc.verkauf"),steps:["verkauf","verkaeufer"]}
  ];

  function phaseFor(id){return PHASEN.findIndex(p=>p.steps.includes(id));}

  function dynamischerText(t){
    if(!t)return "";
    if(t.id==="verkauf"){
      const lager=S.ware?.[START_PRODUKT]||0;
      if(lager<=0){
        const fab=S.fabriken.find(f=>f.produkt===START_PRODUKT&&f.restbau<=0);
        if(!fab)return textVon("tutorialenhanc.noch-ist-keine-fertige");
        if(fab.arbeiter<=0)return textVon("tutorialenhanc.noch-entstehen-keine-ladekabel-2");
        const def=PRODUKT[START_PRODUKT];
        const fehlt=Object.keys(def.rezept||{}).filter(k=>(S.mat[k]||0)<def.rezept[k]);
        if(fehlt.length)return textVon("tutorialenhanc.noch-entstehen-keine-ladekabel", {p1:(fehlt.map(k=>MATERIAL[k].name).join(", "))});
        return textVon("tutorialenhanc.die-fabrik-kann-produzieren");
      }
      return textVon("tutorialenhanc.im-lager-liegen-ladekabel", {p1:(Math.round(lager))});
    }
    return t.text;
  }

  /* Tutorial in der Aufgabenkarte (Phasenkette, Zusammenhang, Meldungen darunter):
     module/quest.js. Hier bleiben Phasen und Aufgabentext. */
  Object.assign((window.__erzweltQuestTeile ||= {}), {phasen:PHASEN, phaseFor, dynamischerText});

  const reduzierteBewegung = matchMedia("(prefers-reduced-motion: reduce)");
  const bewegt = () => OPT.anim !== 0 && !reduzierteBewegung.matches;
  const AUSBLENDEN_MS = 240;
  const feedbackWarteschlange = [];
  let feedbackAktuell = null, feedbackTimer = null;

  function feedbackBeenden(){
    clearTimeout(feedbackTimer);
    feedbackTimer = null;
    if (!feedbackAktuell) return;
    feedbackAktuell.animation?.cancel();
    feedbackAktuell.element.remove();
    feedbackAktuell = null;
    if (typeof questHoeheMessen === "function") questHoeheMessen();   // Karte wieder kürzer: Seite rückt nach
  }

  function feedbackZuruecksetzen(){
    feedbackWarteschlange.length = 0;
    feedbackBeenden();
  }

  function dauerAnwenden(){
    const aktuell = feedbackAktuell;
    if (!aktuell) return;
    if (aktuell.spiel !== S){ feedbackZuruecksetzen(); return; }
    if (aktuell.element.classList.contains("feedback-aus")) return;
    const dauer = aktuell.basis * OPT.lernfeedbackdauer / 100;
    const rest = Math.max(0, dauer - (performance.now() - aktuell.seit));
    aktuell.animation?.cancel();
    const animiert = bewegt();
    aktuell.zeit.hidden = !animiert;
    if (animiert){
      aktuell.animation = aktuell.zeit.animate(
        [{transform:`scaleX(${rest/dauer})`}, {transform:"scaleX(0)"}],
        {duration:rest, fill:"forwards"}
      );
    }
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => {
      const weiter = () => { feedbackBeenden(); feedbackZeigen(); };
      if (!bewegt()){ weiter(); return; }
      aktuell.element.classList.add("feedback-aus");
      feedbackTimer = setTimeout(weiter, AUSBLENDEN_MS);
    }, rest);
  }

  function feedbackZeigen(){
    if (feedbackAktuell) return;
    const eintrag = feedbackWarteschlange.shift();
    if (!eintrag || eintrag.spiel !== S) return;
    const element = document.createElement("div");
    element.id = "tutorial-lernfeedback";
    element.setAttribute("role", "status");
    const titel = document.createElement("b");
    titel.textContent = eintrag.finale ? textVon("tutorialenhanc.tutorial-abgeschlossen") : textVon("tutorialenhanc.schritt-abgeschlossen");
    const zeit = document.createElement("span");
    zeit.className = "lernfeedback-zeit";
    zeit.setAttribute("aria-hidden", "true");
    // In der offenen Aufgabenkarte als grüne Zeile oben statt als Kasten darüber (Matty, 6.12.2026: «verschmelzen»,
    // der Kasten verdeckte die Karte). Ohne sichtbare Karte: als Kasten.
    const karte = document.getElementById("quest");
    // Auch die eingeklappte Karte nimmt die Zeile auf: der Kasten darüber verdeckte sie (Matty, 6.12.2026)
    const inKarte = karte && !karte.hidden && karte.offsetParent;
    if (inKarte){
      element.classList.add("in-aufgabe");
      titel.textContent = eintrag.finale ? "✓ " + textVon("tutorialenhanc.tutorial-abgeschlossen") + ":" : textVon("tutorialenhanc.schritt-erledigt");
      element.append(titel, " ", eintrag.text, zeit);
      karte.prepend(element);
      if (typeof questHoeheMessen === "function") questHoeheMessen();
    } else {
      element.append(titel, document.createElement("br"), eintrag.text, zeit);
      document.body.append(element);
    }
    const basis = meldungBasis(eintrag.finale || eintrag.text.length > 105);
    feedbackAktuell = {element, zeit, basis, seit:performance.now(), spiel:eintrag.spiel};
    dauerAnwenden();
  }

  function feedback(text, finale){
    feedbackWarteschlange.push({text, finale, spiel:S});
    feedbackZeigen();
  }
  reduzierteBewegung.addEventListener("change", dauerAnwenden);

  /* Nach tutorialPruefen: Rückmeldung zum erledigten Schritt (module/einfuehrung.js) */
  (window.__erzweltEinfuehrungTeile ||= {}).lernRueckmeldung=function(before,step){
    const after=S.tutorial;
    if(after>before){
      if(after>=TUTORIAL.length)feedback(textVon("tutorialenhanc.rohstoffquelle-raffinerie-fabrik-verkauf")+". "+textVon("tutorial.freigeschaltet"),true);
      else if(step?.zusammenhang)feedback(step.zusammenhang,false);
      window.__erzweltQuest?.tutorialNeu();if(typeof questZeichnen==="function")questZeichnen();
    }
  };

  if(typeof notiz==="function"){
    /* Meldungstext vor dem Anzeigen (Reihenfolge: module/meldungen.js).
       «Tutorial abgeschlossen» zeigt schon die grüne Rückmeldung; die Meldung nennt
       darum nur, was neu frei ist, statt die Überschrift zu wiederholen. */
    // «Erledigt: …» und «Tutorial geschafft» stehen schon als grüne Zeile in der Aufgabenkarte: keine zweite Meldung unten
    // (Matty, 6.12.2026: «Hinweise überlagern sich … welchen zuerst … plötzlich weg»)
    (window.__erzweltMeldungenTeile ||= {}).tutorialText=function(text){
      if(typeof text==="string"&&(text.startsWith(textVon("kern.erledigt"))||text===textVon("kern.tutorial-geschafft-alle-standorte")))return null;
      return text;
    };
  }

  // Auch andere Teile (Wissens-Quests) melden «Erledigt» als Zeile in der Aufgabenkarte statt als zweite Meldung unten
  window.__erzweltErledigt=text=>feedback(text,false);
  window.__erzweltTutorialEnhance={version:4,steps:TUTORIAL.length,phases:PHASEN.map(p=>p.id),
    mobileToastStack:true,eventDrivenToastLayout:true, dauerAnwenden, feedbackZuruecksetzen};
})();
