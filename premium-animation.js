"use strict";
/* ============================================================
   PREMIUM-ANIMATIONEN (zusammengeführt 8.12.2026)

   Früher drei Dateien, die direkt nacheinander geladen wurden:
   premium-animation-treatment.js, premium-animation-polish.js und
   premium-animation-treatment-v2.js. Inhalt und Reihenfolge sind gleich
   geblieben (jeder Teil ist ein eigener Block mit eigenem <style>).
   Teile für module/karte.js: animationen (Teil 1), animationen2 (Teil 3).
   ============================================================ */
/* ---------- Teil 1: früher premium-animation-treatment.js ---------- */
/* Premium treatment for world-map construction/status animation.
   Presentation only: choreographs existing visual states and one-shot transitions. */

(function(){
  const style=document.createElement("style");
  style.id="erzwelt-premium-animation-treatment-style";
  style.textContent=`
    /* --- Shared material feel --- */
    .pin .knopf{backface-visibility:hidden;transform:translateZ(0)}
    .pin-state-badge,.pin-build-tool,.pin-status-hint{backface-visibility:hidden}

    /* --- Construction: staged pulse + contact + settle --- */
    .pin.bau-status .knopf{
      animation:premiumBuildBody 2.2s cubic-bezier(.22,.8,.28,1) infinite;
    }
    @keyframes premiumBuildBody{
      0%,37%,68%,100%{transform:translateY(0) scale(1)}
      50%{transform:translateY(.7px) scale(.985)}
      58%{transform:translateY(-.6px) scale(1.015)}
    }
    .pin.bau-status .pin-build-tool{
      animation:premiumToolBody 2.2s cubic-bezier(.18,.82,.25,1) infinite;
    }
    .pin.bau-status .pin-build-tool svg{
      animation:premiumHammer 2.2s cubic-bezier(.18,.82,.25,1) infinite;
    }
    @keyframes premiumToolBody{
      0%,35%,67%,100%{transform:translate(0,0) scale(1)}
      49%{transform:translate(.8px,1px) scale(.95)}
      57%{transform:translate(-.4px,-.7px) scale(1.035)}
    }
    @keyframes premiumHammer{
      0%,18%{transform:translate(-1px,1px) rotate(-34deg)}
      38%{transform:translate(-1px,-1px) rotate(-43deg)}
      51%{transform:translate(1px,1px) rotate(24deg) scale(1.04)}
      57%{transform:translate(0,0) rotate(11deg) scale(.98)}
      70%,100%{transform:translate(-1px,1px) rotate(-31deg) scale(1)}
    }

    /* richer impact without extra DOM */
    .pin.bau-status .pin-build-tool::before{
      background:
        radial-gradient(circle at 18% 68%,#fff7c9 0 1.1px,transparent 1.5px),
        radial-gradient(circle at 42% 31%,#f5b73d 0 1.5px,transparent 1.9px),
        radial-gradient(circle at 66% 66%,#fff0a4 0 1.15px,transparent 1.55px),
        radial-gradient(circle at 86% 40%,#d9971a 0 1px,transparent 1.35px);
      filter:drop-shadow(0 0 2px #f5b73d66);
      animation:premiumImpactSpark 2.2s ease-out infinite;
    }
    .pin.bau-status .pin-build-tool::after{
      animation:premiumImpactDust 2.2s ease-out infinite;
    }
    @keyframes premiumImpactSpark{
      0%,48%{opacity:0;transform:scale(.2) rotate(-10deg)}
      52%{opacity:1;transform:scale(1.08) rotate(3deg)}
      63%,100%{opacity:0;transform:translate(-5px,-6px) scale(1.5) rotate(13deg)}
    }
    @keyframes premiumImpactDust{
      0%,49%{opacity:0;transform:translateY(2px) scale(.3)}
      55%{opacity:.68;transform:translateY(0) scale(.95)}
      74%,100%{opacity:0;transform:translate(-4px,-6px) scale(1.65)}
    }

    /* progress feels instrument-like instead of decorative */
    .pin.bau-status .pin-status-ring .ring-bg{stroke:#ffffff28;stroke-width:4.2}
    .pin.bau-status .pin-status-ring .ring-fg{
      stroke-width:4.8;
      filter:drop-shadow(0 0 2px #f5b73d55);
      transition:stroke-dasharray .62s cubic-bezier(.16,.84,.26,1),opacity .25s ease;
      animation:premiumRingGlow 3.2s ease-in-out infinite;
    }
    @keyframes premiumRingGlow{0%,100%{opacity:.82}50%{opacity:1}}

    /* badges have depth and restrained entrance */
    .pin-state-badge{box-shadow:0 1px 0 #fff8 inset,0 3px 7px #0004}
    .pin.bau-status .pin-state-badge.status-bau{
      background:linear-gradient(#ffd96d,#f5b73d);
      border-color:#fff4c6;
      text-shadow:0 1px #fff6;
    }
    .pin.inaktiv-status .pin-state-badge.status-inaktiv{
      background:linear-gradient(#f5f0e6,#ddd2be);
      border-color:#fffaf1;
    }
    .pin.world-warn-status .pin-state-badge.status-warn{
      background:linear-gradient(#f06c65,#d94741);
      border-color:#ffe0dd;
    }

    /* active pins feel alive, but calmer than building */
    .pin.aktiv-status .knopf{
      animation:premiumActiveBreath 4.8s ease-in-out infinite;
    }
    @keyframes premiumActiveBreath{
      0%,100%{box-shadow:0 0 0 2px #2fbe7e22,0 3px 5px rgba(0,0,0,.32)}
      50%{box-shadow:0 0 0 3px #2fbe7e38,0 3px 5px rgba(0,0,0,.32)}
    }
    .pin.aktiv-status .pin-state-badge.status-aktiv{
      box-shadow:0 0 0 2px #fff,0 2px 5px #0003,0 0 7px #2fbe7e55;
      animation:premiumActiveDot 3.4s ease-in-out infinite;
    }
    @keyframes premiumActiveDot{0%,100%{transform:scale(.94);opacity:.9}50%{transform:scale(1.08);opacity:1}}

    /* inactive = visually settled, not disabled-looking */
    .pin.inaktiv-status .knopf{
      filter:saturate(.72) brightness(.96);
      opacity:.94;
      animation:premiumInactiveSettle .44s cubic-bezier(.2,1.15,.35,1) both;
    }
    @keyframes premiumInactiveSettle{
      from{transform:translateY(-1px) scale(1.025)}
      to{transform:translateY(0) scale(1)}
    }

    /* warning: deliberate heartbeat rather than frantic pulsing */
    .pin.world-warn-status .knopf{
      animation:premiumWarningBeat 2.35s ease-in-out infinite;
    }
    @keyframes premiumWarningBeat{
      0%,100%{transform:scale(1)}
      42%{transform:scale(1.025)}
      50%{transform:scale(1.065)}
      61%{transform:scale(1)}
    }

    /* one-shot transition overlays */
    .premium-pin-fx{position:absolute;inset:-18px;z-index:7;pointer-events:none;border-radius:50%;overflow:visible}
    .premium-pin-fx::before,.premium-pin-fx::after{content:"";position:absolute;inset:0;border-radius:50%;pointer-events:none}
    .premium-pin-fx.complete::before{
      border:2px solid #7ce3ae;opacity:0;
      animation:premiumCompleteRing .82s cubic-bezier(.18,.8,.25,1) both;
    }
    .premium-pin-fx.complete::after{
      inset:12px;background:radial-gradient(circle,#effff6 0 18%,#6edfa655 38%,transparent 70%);
      opacity:0;animation:premiumCompleteFlash .7s ease-out both;
    }
    @keyframes premiumCompleteRing{
      0%{opacity:0;transform:scale(.55)}
      28%{opacity:.95}
      100%{opacity:0;transform:scale(1.45)}
    }
    @keyframes premiumCompleteFlash{
      0%{opacity:0;transform:scale(.5)}
      24%{opacity:1;transform:scale(1)}
      100%{opacity:0;transform:scale(1.35)}
    }
    .pin.premium-complete .knopf{animation:premiumCompleteSettle .72s cubic-bezier(.16,1.3,.3,1) both}
    @keyframes premiumCompleteSettle{
      0%{transform:scale(.96)}
      42%{transform:scale(1.13)}
      70%{transform:scale(.985)}
      100%{transform:scale(1)}
    }

    .premium-pin-fx.change::before{
      inset:5px;border:1.5px solid #ffffffb8;opacity:0;
      animation:premiumStateSweep .48s ease-out both;
    }
    @keyframes premiumStateSweep{
      0%{opacity:0;transform:scale(.75)}
      35%{opacity:.75}
      100%{opacity:0;transform:scale(1.18)}
    }

    /* freshly opened instant-build locations: staged materialisation */
    .pin.neu-status .knopf{
      animation:premiumNewSite .82s cubic-bezier(.16,1.32,.3,1) both;
    }
    .pin.neu-status .pin-build-tool{animation-duration:2.15s}
    @keyframes premiumNewSite{
      0%{opacity:.2;transform:translateY(8px) scale(.7)}
      52%{opacity:1;transform:translateY(-2px) scale(1.09)}
      74%{transform:translateY(.5px) scale(.985)}
      100%{transform:translateY(0) scale(1)}
    }

    /* quiet mode preserves hierarchy, removes secondary continuous polish */
    body[data-anim="1"] .pin.bau-status .knopf,
    body[data-anim="1"] .pin.bau-status .pin-build-tool,
    body[data-anim="1"] .pin.bau-status .pin-build-tool svg,
    body[data-anim="1"] .pin.bau-status .pin-build-tool::before,
    body[data-anim="1"] .pin.bau-status .pin-build-tool::after{animation-duration:3s}
    body[data-anim="1"] .pin.bau-status .pin-status-ring .ring-fg,
    body[data-anim="1"] .pin.aktiv-status .knopf,
    body[data-anim="1"] .pin.aktiv-status .pin-state-badge.status-aktiv{animation:none}

  `;
  document.head.appendChild(style);

  const previous=new Map();
  const timers=new WeakMap();

  function pinId(pin){return `${pin.dataset.pin||"?"}:${pin.dataset.id||"?"}`;}
  function parseState(pin){
    try{return JSON.parse(pin.dataset.worldStateKey||"null");}catch{return null;}
  }
  function fx(pin,type){
    if(!pin||window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;
    pin.querySelector(".premium-pin-fx")?.remove();
    const el=document.createElement("span");el.className=`premium-pin-fx ${type}`;
    pin.querySelector(".knopf")?.appendChild(el);
    if(type==="complete")pin.classList.add("premium-complete");
    const old=timers.get(pin);if(old)clearTimeout(old);
    timers.set(pin,setTimeout(()=>{el.remove();pin.classList.remove("premium-complete");timers.delete(pin);},type==="complete"?900:560));
  }
  function inspectTransitions(){
    document.querySelectorAll("#welt .pin[data-pin][data-id]").forEach(pin=>{
      const id=pinId(pin),state=parseState(pin);if(!state)return;
      const prev=previous.get(id);
      if(prev){
        if(prev.kind==="bau"&&state.kind!=="bau")fx(pin,"complete");
        else if(prev.kind!==state.kind)fx(pin,"change");
      }
      previous.set(id,state);
    });
  }

  /* Nach jedem Zeichnen (module/karte.js) */
  (window.__erzweltKarteTeile ||= {}).animationen=inspectTransitions;
  inspectTransitions();

  window.__erzweltPremiumAnimationTreatment={
    version:1,
    features:["construction-choreography","impact-materiality","progress-instrument","completion-transition","status-transition","active-restraint","warning-heartbeat","quiet-mode","reduced-motion"]
  };
})();

/* ---------- Teil 2: früher premium-animation-polish.js ---------- */
/* Final premium polish for recent process, sale and tutorial animations.
   Presentation only; no game-state or simulation changes. */

(function(){
  const style=document.createElement("style");
  style.id="erzwelt-premium-animation-polish-style";
  style.textContent=`
    /* Process scenes: premium staging without extra continuous DOM work. */
    .prozessszene{
      animation:premiumProcessSceneIn .46s cubic-bezier(.18,1.08,.32,1) both;
      box-shadow:inset 0 1px #ffffff90,0 6px 16px #3c2d1812;
    }
    @keyframes premiumProcessSceneIn{
      from{opacity:0;transform:translateY(5px) scale(.985)}
      to{opacity:1;transform:translateY(0) scale(1)}
    }
    .prozessszene.aktiv .prozess-meta-pfeil{
      box-shadow:inset 0 1px #ffffffa0,0 2px 6px #23734f18;
      animation:premiumProcessArrow 3.4s ease-in-out infinite;
    }
    @keyframes premiumProcessArrow{
      0%,20%,100%{transform:scale(1);box-shadow:inset 0 1px #ffffffa0,0 2px 6px #23734f10}
      42%{transform:scale(1.08);box-shadow:inset 0 1px #ffffffa0,0 3px 10px #23734f28}
      60%{transform:scale(1)}
    }
    .prozessszene.aktiv .prozess-status i{
      box-shadow:0 0 0 2px #fff,0 0 7px #2fbe7e55;
      animation:premiumProcessStatus 3.4s ease-in-out infinite;
    }
    @keyframes premiumProcessStatus{
      0%,100%{transform:scale(.9);opacity:.85}
      50%{transform:scale(1.08);opacity:1}
    }
    .prozess-materialliste span.ok{box-shadow:inset 0 1px #ffffff90}
    .prozess-materialliste span.fehlt{animation:premiumMissingMaterial 2.4s ease-in-out infinite}
    @keyframes premiumMissingMaterial{
      0%,100%{box-shadow:inset 0 0 0 1px #e9aaa4,0 0 0 0 #e0504a00}
      50%{box-shadow:inset 0 0 0 1px #e9aaa4,0 0 0 3px #e0504a14}
    }

    /* Tutorial feedback: one clean acknowledgement, not arcade confetti. */
    #tutorial-lernfeedback{
      box-shadow:inset 0 1px #ffffffc0,0 9px 24px #0003;
    }

    /* Quiet mode: retain hierarchy, remove secondary continuous polish. */
    body[data-anim="1"] .prozessszene.aktiv .prozess-meta-pfeil,
    body[data-anim="1"] .prozessszene.aktiv .prozess-status i,
    body[data-anim="1"] .prozess-materialliste span.fehlt{animation:none}

  `;
  document.head.appendChild(style);

  window.__erzweltPremiumAnimationPolish={
    version:1,
    features:["process-staging","sale-feedback","tutorial-feedback","quiet-mode","reduced-motion"]
  };
})();

/* ---------- Teil 3: früher premium-animation-treatment-v2.js ---------- */
/* Premium animation treatment v2.
   Event-driven presentation polish only: no gameplay, economy, save or balance changes. */

(function(){
  const style=document.createElement("style");
  style.id="erzwelt-premium-animation-treatment-v2-style";
  style.textContent=`
    .premium-v2-fx{position:absolute;inset:-20px;z-index:8;pointer-events:none;border-radius:50%;overflow:visible}
    .premium-v2-fx::before,.premium-v2-fx::after{content:"";position:absolute;pointer-events:none}
    .premium-v2-fx.tick::before{inset:4px;border-radius:50%;border:2px solid #ffd66f;opacity:0;animation:premiumV2TickRing .62s cubic-bezier(.16,.84,.26,1) both}
    .premium-v2-fx.tick::after{width:7px;height:7px;right:6px;top:7px;border-radius:50%;background:#fff7cc;box-shadow:-9px 5px 0 -1px #f5b73d,3px 10px 0 -2px #fff0a4;opacity:0;animation:premiumV2TickSpark .62s ease-out both}
    @keyframes premiumV2TickRing{0%{opacity:0;transform:scale(.76)}30%{opacity:.78}100%{opacity:0;transform:scale(1.18)}}
    @keyframes premiumV2TickSpark{0%,18%{opacity:0;transform:translate(0,0) scale(.5)}32%{opacity:1}100%{opacity:0;transform:translate(5px,-8px) scale(1.15)}}
    .premium-v2-fx.final::before{inset:-3px;border-radius:50%;border:2px solid #8ce6b5;opacity:0;box-shadow:0 0 14px #64d99a66;animation:premiumV2FinalRing .95s cubic-bezier(.16,.9,.25,1) both}
    .premium-v2-fx.final::after{inset:8px;border-radius:50%;background:radial-gradient(circle at 50% 50%,#ffffff 0 8%,#bdf3d555 27%,transparent 58%),conic-gradient(from 0deg,transparent 0 8%,#baf1d088 8% 10%,transparent 10% 23%,#fff7c988 23% 25%,transparent 25% 48%,#baf1d088 48% 50%,transparent 50% 73%,#fff7c988 73% 75%,transparent 75%);opacity:0;animation:premiumV2FinalFlash .86s ease-out both}
    @keyframes premiumV2FinalRing{0%{opacity:0;transform:scale(.55)}25%{opacity:1}72%{opacity:.42}100%{opacity:0;transform:scale(1.55)}}
    @keyframes premiumV2FinalFlash{0%{opacity:0;transform:scale(.58) rotate(-10deg)}22%{opacity:.95;transform:scale(1) rotate(0)}100%{opacity:0;transform:scale(1.42) rotate(12deg)}}
    body[data-anim] .pin.premium-v2-final .knopf{animation:premiumV2FinalSettle .82s cubic-bezier(.16,1.28,.3,1) both}   /* schlägt die ruhigen Regeln body[data-anim="1"] … .knopf */
    @keyframes premiumV2FinalSettle{0%{transform:scale(.96)}32%{transform:scale(1.14)}58%{transform:scale(.985)}78%{transform:scale(1.025)}100%{transform:scale(1)}}
    .pin.bau-status .pin-state-badge.status-bau{overflow:hidden}
    .pin.bau-status .pin-state-badge.status-bau::after{content:"";position:absolute;inset:-4px -18px;background:linear-gradient(105deg,transparent 25%,#ffffff80 48%,transparent 68%);transform:translateX(-120%);animation:premiumV2BuildBadgeGlint 4.6s ease-in-out infinite;pointer-events:none}
    @keyframes premiumV2BuildBadgeGlint{0%,70%,100%{transform:translateX(-120%)}82%{transform:translateX(120%)}}
    .pin.bau-status .pin-status-ring{filter:drop-shadow(0 2px 3px #0002)}
    .prozess-reaktor,.fabrikmaschine{isolation:isolate}
    .prozess-reaktor::after,.fabrikmaschine::after{content:"";position:absolute;inset:13px;border-radius:50%;z-index:-1;background:radial-gradient(circle,#fff8d8 0 14%,#f5b73d42 38%,transparent 72%);opacity:0;transform:scale(.7)}
    .raff-prozess.aktiv .prozess-reaktor::after{animation:premiumV2MachineBeat 2.4s .8s ease-out infinite}
    .fabrik-prozess.aktiv .fabrikmaschine::after{animation:premiumV2MachineBeat 2.6s 1.02s ease-out infinite}
    @keyframes premiumV2MachineBeat{0%,38%{opacity:0;transform:scale(.68)}47%{opacity:.78;transform:scale(1)}67%,100%{opacity:0;transform:scale(1.38)}}
    .raff-prozess.aktiv .prozess-reaktor svg{animation:premiumV2MachineSettle 2.4s .8s ease-in-out infinite}
    .fabrik-prozess.aktiv .fabrikmaschine svg{animation:premiumV2MachineSettle 2.6s 1.02s ease-in-out infinite}
    @keyframes premiumV2MachineSettle{0%,43%,70%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(.8px) scale(.985)}58%{transform:translateY(-.5px) scale(1.012)}}
    .materialblock,.produktkarton{overflow:hidden}
    .materialblock::before,.produktkarton::after{content:"";position:absolute;top:-30%;bottom:-30%;width:16px;background:linear-gradient(90deg,transparent,#ffffffb8,transparent);transform:translateX(-55px) rotate(14deg);opacity:0;pointer-events:none}
    .raff-prozess.aktiv .materialblock::before{animation:premiumV2OutputGlint 2.4s 1.1s ease-in-out infinite}
    .fabrik-prozess.aktiv .produktkarton::after{animation:premiumV2OutputGlint 2.6s 1.34s ease-in-out infinite}
    @keyframes premiumV2OutputGlint{0%,38%{opacity:0;transform:translateX(-55px) rotate(14deg)}48%{opacity:.82}67%{opacity:0;transform:translateX(58px) rotate(14deg)}100%{opacity:0}}
    .prozessszene.aktiv .prozesslinie{box-shadow:0 1px 0 #fff8,0 3px 6px #5b49311a}
    body[data-anim="1"] .pin.bau-status .pin-state-badge.status-bau::after,body[data-anim="1"] .prozess-reaktor::after,body[data-anim="1"] .fabrikmaschine::after,body[data-anim="1"] .raff-prozess.aktiv .prozess-reaktor svg,body[data-anim="1"] .fabrik-prozess.aktiv .fabrikmaschine svg,body[data-anim="1"] .materialblock::before,body[data-anim="1"] .produktkarton::after{animation:none!important}
  `;
  document.head.appendChild(style);
  const last=new Map(),cleanup=new WeakMap();
  const idFor=pin=>`${pin.dataset.pin||"?"}:${pin.dataset.id||"?"}`;
  function stateFor(pin){try{return JSON.parse(pin.dataset.worldStateKey||"null");}catch{return null;}}
  function emit(pin,type){
    if(!pin||window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;
    pin.querySelector(".premium-v2-fx")?.remove();
    const fx=document.createElement("span");fx.className=`premium-v2-fx ${type}`;pin.querySelector(".knopf")?.appendChild(fx);
    if(type==="final")pin.classList.add("premium-v2-final");
    const prior=cleanup.get(pin);if(prior)clearTimeout(prior);
    cleanup.set(pin,setTimeout(()=>{fx.remove();pin.classList.remove("premium-v2-final");cleanup.delete(pin);},type==="final"?1050:700));
  }
  function inspect(){
    document.querySelectorAll("#welt .pin[data-pin][data-id]").forEach(pin=>{
      const id=idFor(pin),state=stateFor(pin);if(!state)return;
      const prev=last.get(id);
      if(prev){
        if(prev.kind==="bau"&&state.kind!=="bau")emit(pin,"final");
        else if(prev.kind==="bau"&&state.kind==="bau"&&(prev.rest!==state.rest||prev.progress!==state.progress))emit(pin,"tick");
      }
      last.set(id,state);
    });
  }
  /* Nach jedem Zeichnen (module/karte.js) */
  (window.__erzweltKarteTeile ||= {}).animationen2=inspect;
  inspect();
  window.__erzweltPremiumAnimationTreatmentV2={version:1,features:["build-day-tick","construction-finale","machine-beat","output-glint","sale-materiality","transport-depth","tutorial-completion-line","quiet-mode","reduced-motion"]};
})();

/* ---------- Teil 4: Feier beim Etappenziel (9.12.2026) ----------
   Matty: «wenn man dann später die geforderte Summe erreicht, dann halt erst Celebration». Ist das Ziel erreicht
   (am Etappenende oder später beim Weiterspielen), springt die Medaille kurz auf und Konfetti fliegt einmal heraus.
   Nur Darstellung; body[data-anim="0"] (Animationen aus) zeigt die Medaille ruhig. */
(function(){
  const FARBEN=["#f2b632","#2f9e8f","#e0564b","#3a6ea5","#8bc34a","#f08a3c"];
  const style=document.createElement("style");
  style.id="erzwelt-feier-style";
  style.textContent=`
    .abschluss-medaille{position:relative}
    .abschluss-medaille.feiert>svg{animation:feierMedaille .9s cubic-bezier(.2,1.4,.4,1) both}
    @keyframes feierMedaille{0%{transform:scale(.4) rotate(-14deg);opacity:0}60%{transform:scale(1.15) rotate(4deg);opacity:1}100%{transform:none}}
    .feier{position:absolute;left:44px;top:50%;width:0;height:0;pointer-events:none;z-index:2}
    .feier i{position:absolute;left:-4px;top:-6px;width:8px;height:12px;border-radius:2px;background:var(--c);opacity:0;
      animation:feierStueck 1.5s cubic-bezier(.15,.7,.35,1) var(--v) forwards}
    .feier i:nth-child(3n){width:7px;height:7px;border-radius:50%}
    @keyframes feierStueck{0%{opacity:1;transform:translate(0,0) rotate(0)}70%{opacity:1}
      100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r))}}
    body[data-anim="0"] .feier{display:none}
    body[data-anim="0"] .abschluss-medaille.feiert>svg{animation:none}
  `;
  document.head.appendChild(style);
  (window.__erzweltMeldungenTeile ||= {}).feier=function(){
    if(!S?.ende?.geschafft)return;
    const kopf=document.querySelector("#d-text .abschluss-medaille");
    if(!kopf || kopf.classList.contains("keine") || kopf.querySelector(".feier"))return;
    const n=24, stuecke=Array.from({length:n},(_,i)=>{
      const w=(i/n)*Math.PI*2+(i%3)*.17, weit=70+(i*37%60);
      return `<i style="--c:${FARBEN[i%FARBEN.length]};--x:${Math.round(Math.cos(w)*weit*1.6)}px;--y:${Math.round(Math.sin(w)*weit-30)}px;--r:${(i*67%360)-180}deg;--v:${(i%4)*.05}s"></i>`;
    }).join("");
    kopf.insertAdjacentHTML("afterbegin",`<div class="feier" aria-hidden="true">${stuecke}</div>`);
    kopf.classList.add("feiert");
  };
})();
