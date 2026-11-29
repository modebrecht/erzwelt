"use strict";
/* Performance/smoothness pass.
   Goal: keep the same game rules and visuals while avoiding repeated DOM rebuilds
   on fast simulation ticks. */

(function(){
  const style=document.createElement("style");
  style.id="erzwelt-performance-style";
  style.textContent=`
    #welt{will-change:transform}
    .pin{filter:none!important}
    .pin:active{filter:none!important}
    .pin .knopf{box-shadow:0 3px 5px rgba(0,0,0,.32)}
    .pin .bez{box-shadow:0 2px 4px rgba(0,0,0,.28)}
    body[data-anim="1"] .pin.foerdert .staub.b,body[data-anim="1"] .pin.foerdert .staub.c{display:none}
    #sicht.zieht .pin.foerdert .knopf>svg,#sicht.zieht .pin.foerdert .knopf>span.sym,
    #sicht.zieht .pin.foerdert .staub{animation-play-state:paused!important}
    #didaktik-transport-legende{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background:#0b3648f2!important}
    .ueberlage{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background:#06202ef2!important}
  `;
  document.head.appendChild(style);

  // Both didactic migrations are called from hot render paths. Once the current
  // state already has the required schema, skip the repeated object walk/reset.
  if(typeof didaktikMigration==="function"){
    const original=didaktikMigration;
    didaktikMigration=function(){
      const complete=!!S
        && S.didaktikVersion===DIDAKTIK_VERSION
        && S.preisMod && typeof S.preisMod==="object" && Object.keys(S.preisMod).length===0
        && Object.values(S.minen||{}).every(m=>m.sicherheit!==undefined&&m.nachweis!==undefined);
      if(complete)return;
      return original();
    };
  }
  if(typeof shouldMigration==="function"){
    const original=shouldMigration;
    shouldMigration=function(){
      const complete=!!S
        && S.shouldDidaktikVersion===SHOULD_DIDAKTIK_VERSION
        && S.wissenGesehen && typeof S.wissenGesehen==="object";
      if(complete)return;
      return original();
    };
  }

  // localStorage is synchronous. At max simulation speed the core can request a save
  // around seven times per second; coalesce those writes while still flushing on exit.
  if(typeof speichern==="function"){
    const original=speichern;
    const SAVE_INTERVAL=600;
    let ausstehend=null,timer=0,lastWrite=-1e9;
    const flushSave=()=>{
      if(timer){clearTimeout(timer);timer=0;}
      const zustand=ausstehend;
      ausstehend=null;
      if(!zustand || zustand!==S)return false;
      lastWrite=performance.now();
      return original();
    };
    speichern=function(sofort=false){
      if(!spielAktiv)return false;
      ausstehend=S;
      if(sofort)return flushSave();
      const rest=SAVE_INTERVAL-(performance.now()-lastWrite);
      if(rest<=0)return flushSave();
      if(!timer)timer=setTimeout(flushSave,rest);
    };
    window.addEventListener("pagehide",flushSave);
    window.addEventListener("beforeunload",flushSave);
    document.addEventListener("visibilitychange",()=>{if(document.hidden)flushSave();});
  }

  const sortedEntries=o=>Object.keys(o||{}).sort().map(k=>[k,o[k]]);
  // Only values that are actually visible on map pins belong in the cache key.
  // Cash, inventories, satisfaction drift and upgrades must NOT force a pin rebuild.
  const minePinState=()=>sortedEntries(S.minen).map(([id,m])=>[id,m.arbeiter,m.stillBis>S.tag?1:0]);
  const raffPinState=()=>sortedEntries(S.raff).map(([id,r])=>[id,r.arbeiter]);
  const fabPinState=()=>S.fabriken.map(f=>[f.produkt,f.land,f.arbeiter]);
  const routeState=()=>JSON.stringify([
    tutorialLaeuft()?S.tutorial:-1,
    Object.keys(S.minen).sort(),Object.keys(S.raff).sort(),
    S.fabriken.map(f=>[f.produkt,f.land,f.restbau===0?0:1])
  ]);

  if(typeof beispielKette==="function"){
    const original=beispielKette;
    let key="",value=null;
    beispielKette=function(){
      const next=routeState();
      if(next===key)return value;
      key=next; value=original();
      return value;
    };
  }

  if(typeof lieferwegZeichnen==="function"){
    const original=lieferwegZeichnen;
    let key="";
    lieferwegZeichnen=function(){
      const next=routeState()+"|"+aktiveSeite+"|"+(offenesBlatt?`${offenesBlatt.art}:${offenesBlatt.id}`:"-");
      if(next===key)return;
      key=next;
      return original();
    };
  }

  /* Karte: Stände, an denen module/karte.js erkennt, ob neu gezeichnet werden muss */
  const karteTeile=(window.__erzweltKarteTeile ||= {});

  // Pan/zoom used to rescale every pin on every pointer event, even when only panning.
  // Clamp state synchronously, but batch the DOM transform to one paint per frame and
  // recalculate individual pin sizes only when zoom actually changes.
  {
    let raf=0,lastPinZoom=NaN;
    karteTeile.ansicht=function(){
      ansichtBegrenzen();
      if(raf)return;
      raf=requestAnimationFrame(()=>{
        raf=0;
        welt.style.transform=`translate(${ansicht.x}px,${ansicht.y}px) scale(${ansicht.z})`;
        if(!Number.isFinite(lastPinZoom)||Math.abs(ansicht.z-lastPinZoom)>0.0001){
          pinGroesse();
          lastPinZoom=ansicht.z;
        }
      });
    };
  }

  karteTeile.pinsStand=()=>JSON.stringify([
    S.tutorial,minePinState(),raffPinState(),fabPinState(),
    ebenen.mine?1:0,ebenen.raff?1:0,ebenen.fab?1:0
  ]);
  karteTeile.dockStand=()=>aktiveSeite+"|"+freieArbeiter();

  /* Aufgabenkarte: Kern nur bei geändertem Inhalt neu zeichnen – in module/quest.js. */

  karteTeile.hinweiseStand=()=>(tutorialSchritt()?.ziel?.()||"-")+"|"+aktiveSeite;

  function throttleTickRender(original,identity,canSkipTick=()=>true){
    let lastIdentity="",lastTag=-1,lastPaint=0;
    return function(...args){
      const id=identity(...args);
      const now=performance.now();
      const sameIdentity=id===lastIdentity;
      const isNewSimulationTick=S.tag!==lastTag;
      // At very high simulation speeds, numeric panels do not need to rebuild at 7–8 Hz.
      // User actions on the same game day still render immediately.
      if(sameIdentity&&isNewSimulationTick&&now-lastPaint<480&&canSkipTick()){
        lastTag=S.tag;
        return;
      }
      lastIdentity=id; lastTag=S.tag; lastPaint=now;
      return original.apply(this,args);
    };
  }

  /* Blätter: Drossel in module/blatt.js */
  (window.__erzweltBlattTeile ||= {}).drossel=throttleTickRender;
  /* Reiter: Drossel in module/seiten.js */
  (window.__erzweltSeitenTeile ||= {}).drossel=throttleTickRender;

  /* Viele aktive Standorte (spätes Spiel): rund 100 kleine Animationen gleichzeitig
     (Hacke ×2, wippendes Symbol, Staub ×3 pro Pin) halbieren auf schwachen Handys die Bildrate.
     Ab 9 fördernden Pins schwingt pro Pin nur noch ein Arbeiter, das Symbol steht, ein Staubwölkchen bleibt,
     und die Arbeiter verlieren den teuren Schatten-Filter. Im frühen Spiel bleibt alles wie gehabt. */
  {
    const VIELE=9;
    const st=document.createElement("style");
    st.textContent=`
      body.viele-anlagen .pin.foerdert .knopf>svg,body.viele-anlagen .pin.foerdert .knopf>span.sym{animation:none!important}
      body.viele-anlagen .pin.foerdert .staub.b,body.viele-anlagen .pin.foerdert .staub.c{display:none}
      body.viele-anlagen .pin-arbeiter svg:nth-child(n+2) .hacke{animation:none;transform:rotate(-10deg)}
      body.viele-anlagen .knopf>.pin-arbeiter svg{filter:none}`;
    document.head.append(st);
    const pruefen=()=>{
      const n=document.querySelectorAll("#welt .pin.foerdert").length;
      document.body.classList.toggle("viele-anlagen",n>=VIELE);
    };
    if(typeof pinsZeichnen==="function"){
      const alt=pinsZeichnen;
      pinsZeichnen=function(){const out=alt.apply(this,arguments);pruefen();return out;};
    }
    pruefen();
  }

  window.__erzweltPerf={
    version:6,
    note:textVon("performancepas.memoized-map-ui-migrations")
  };
})();
