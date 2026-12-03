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

  // Migrationen und Lieferweg-Beispiel prüfen ihren Stand jetzt selbst (didactic-model.js, didactic-should.js).

  // Speichern sammelt schnelle Aufrufe jetzt direkt im Kern (erzwelt-core.html: speichern).

  const sortedEntries=o=>Object.keys(o||{}).sort().map(k=>[k,o[k]]);
  // Only values that are actually visible on map pins belong in the cache key.
  // Cash, inventories, satisfaction drift and upgrades must NOT force a pin rebuild.
  const minePinState=()=>sortedEntries(S.minen).map(([id,m])=>[id,m.arbeiter,m.stillBis>S.tag?1:0]);
  const raffPinState=()=>sortedEntries(S.raff).map(([id,r])=>[id,r.arbeiter]);
  const fabPinState=()=>S.fabriken.map(f=>[f.produkt,f.land,f.arbeiter]);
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

  window.__erzweltPerf={
    version:5,
    note:textVon("performancepas.memoized-map-ui-migrations")
  };
})();
