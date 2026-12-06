"use strict";
/* Sichtbare Prozessanimationen für die drei zentralen Umwandlungen:
   Rohstoff -> Material und Materialien -> Produkt.
   Reine Darstellung; keine Änderungen an Spielregeln oder Berechnungen. */

(function(){
  const style=document.createElement("style");
  style.id="erzwelt-process-animation-style";
  style.textContent=`
    .prozessszene{
      --prozess-farbe:#5b8f7a;
      position:relative;overflow:hidden;margin:10px 0 12px;padding:10px 10px 8px;
      min-height:150px;border-radius:18px;background:linear-gradient(180deg,#fffdf7,#f3ead8);
      border:1px solid #dfd1b8;box-shadow:inset 0 1px 0 #fff;
    }
    .prozess-kopf{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;
      color:var(--grau);font-size:var(--f0);font-weight:800;text-align:center;margin-bottom:5px}
    .prozess-kopf b{color:var(--tinte);font-size:var(--f1)}
    .prozess-kopf span:first-child{text-align:left}.prozess-kopf span:last-child{text-align:right}
    .prozessbahn{position:relative;height:82px;display:grid;grid-template-columns:1fr 72px 1fr;align-items:center;gap:5px}
    .prozesslinie{position:absolute;left:12%;right:12%;top:50%;height:4px;transform:translateY(-50%);
      border-radius:99px;background:repeating-linear-gradient(90deg,#c9b99d 0 10px,#eee3cf 10px 18px);opacity:.8}
    .prozessszene.aktiv .prozesslinie{animation:prozessBand 1.15s linear infinite}
    @keyframes prozessBand{to{background-position:18px 0}}
    .prozess-roh,.prozess-ausgang{position:relative;z-index:2;height:62px;display:flex;align-items:center;justify-content:center}
    /* Erz = Gestein mit etwas Metall: graue Brocken mit Körnern in der Materialfarbe */
    .rohbrocken{position:absolute;width:24px;height:20px;border-radius:50% 42% 55% 35%;
      background:radial-gradient(circle at 30% 35%,var(--prozess-farbe) 0 2.6px,transparent 3.2px),
        radial-gradient(circle at 66% 58%,var(--prozess-farbe) 0 2.2px,transparent 2.8px),
        radial-gradient(circle at 44% 74%,var(--prozess-farbe) 0 1.8px,transparent 2.4px),
        linear-gradient(150deg,#a39b8e,#7d766b);
      border:2px solid #5f594f;box-shadow:0 2px 3px #0002}
    .rohbrocken:nth-child(1){transform:translate(-20px,-11px) rotate(-14deg)}
    .rohbrocken:nth-child(2){transform:translate(2px,8px) rotate(11deg);width:15px;height:14px}
    .rohbrocken:nth-child(3){transform:translate(20px,-6px) rotate(24deg);width:13px;height:12px}
    .prozessszene.aktiv .rohbrocken:nth-child(1){animation:rohRein 2.4s ease-in infinite}
    .prozessszene.aktiv .rohbrocken:not(:first-child){display:none}
    @keyframes rohRein{0%,12%{opacity:0;transform:translate(-34px,-9px) scale(.8)}25%{opacity:1}72%{opacity:1}88%,100%{opacity:0;transform:translate(52px,0) scale(.55)}}
    .prozess-reaktor{position:relative;z-index:3;width:66px;height:70px;display:grid;place-items:center}
    .prozess-reaktor svg{width:62px;height:62px;overflow:visible}
    .prozess-zahn{transform-origin:32px 31px}
    .prozessszene.aktiv .prozess-zahn{animation:prozessDreh 2.8s linear infinite}
    @keyframes prozessDreh{to{transform:rotate(360deg)}}
    .prozess-fluessig{transform-origin:32px 43px}
    .prozessszene.aktiv .prozess-fluessig{animation:prozessPuls 1.25s ease-in-out infinite}
    @keyframes prozessPuls{0%,100%{transform:scaleY(.88);opacity:.72}50%{transform:scaleY(1.08);opacity:1}}
    /* Material = Barren (Oberseite hell, Vorderseite in Materialfarbe) */
    .materialblock{position:relative;width:52px;height:30px;display:grid;place-items:end center;padding-bottom:3px;
      color:#fff;font-weight:900;font-family:"Baloo 2",sans-serif;filter:drop-shadow(0 3px 3px #0003)}
    .materialblock svg.barren{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
    .materialblock .prozess-mat-sym{position:relative;z-index:1;font-size:13px;line-height:1;text-shadow:0 1px 1px #0005}
    /* Abraum: Was vom Gestein übrig bleibt */
    .prozess-abraum{position:absolute;left:50%;bottom:-6px;transform:translateX(-50%);z-index:4;display:flex;align-items:flex-end;gap:4px;pointer-events:none}
    .prozess-abraum i{display:block;width:26px;height:11px;border-radius:50% 50% 3px 3px;background:radial-gradient(circle at 30% 60%,#8a8378 0 2px,transparent 2.6px),radial-gradient(circle at 70% 40%,#6f695f 0 2px,transparent 2.6px),#a39b8e;border:1.5px solid #7d766b}
    .prozess-abraum small{font-size:10.5px;font-weight:800;color:#7d766b;line-height:1}
    .prozessszene.aktiv .prozess-abraum i{animation:abraumWachs 2.4s ease-in-out infinite}
    @keyframes abraumWachs{0%,40%{transform:scaleY(.8)}70%,100%{transform:scaleY(1.05)}}
    .prozess-rauch{opacity:0}
    .prozessszene.aktiv .prozess-rauch{animation:raffRauch 2.2s ease-out infinite}
    @keyframes raffRauch{0%{opacity:0;transform:translateY(6px)}30%{opacity:.9}100%{opacity:0;transform:translateY(-6px)}}
    .prozessszene.aktiv .materialblock{animation:materialRaus 2.4s .88s ease-out infinite}
    @keyframes materialRaus{0%,25%{opacity:0;transform:translateX(-42px) scale(.55)}42%{opacity:1}68%{transform:translateX(0) scale(1)}88%,100%{opacity:0;transform:translateX(30px) scale(.92)}}
    .prozess-status{display:flex;justify-content:center;align-items:center;gap:7px;min-height:23px;margin-top:2px;
      color:var(--grau);font-size:var(--f0);font-weight:700;text-align:center}
    .prozess-status i{width:8px;height:8px;border-radius:50%;background:#a99a80}
    .prozessszene.aktiv .prozess-status i{background:var(--gruen);box-shadow:0 0 0 4px #2fbe7e1c}

    .fabrik-prozess{--prozess-farbe:#b5703c}
    .fabrik-prozess .prozessbahn{grid-template-columns:1fr 82px 1fr}
    .rezeptchips{position:relative;z-index:2;height:68px;display:flex;align-items:center;align-content:center;justify-content:center;gap:5px;flex-wrap:wrap;max-width:105px;margin:auto}
    .rezeptchip{width:26px;height:26px;border-radius:8px;background:var(--chip);border:2px solid #fff;color:#fff;
      display:grid;place-items:center;font-size:11px;font-family:"Baloo 2",sans-serif;font-weight:900;box-shadow:0 2px 4px #0002}
    /* Ab 5 Materialien kleinere Chips in bis zu drei Reihen, damit alle sichtbar sind */
    .rezeptchips.viele{gap:3px;align-content:center;max-width:89px}
    .rezeptchips.viele .rezeptchip{width:20px;height:20px;border-radius:6px;font-size:10px;border-width:1.5px}
    .fabrik-prozess.aktiv .rezeptchips{animation:chipRein 2.6s ease-in infinite}
    @keyframes chipRein{0%,12%{opacity:0;transform:translateX(-25px) scale(.75)}24%{opacity:1}68%{opacity:1}84%,100%{opacity:0;transform:translateX(58px) scale(.55)}}
    .fabrikmaschine{position:relative;z-index:3;width:78px;height:70px;display:grid;place-items:center}
    .fabrikmaschine svg{width:76px;height:64px;overflow:visible}
    .fabrikrad{transform-box:fill-box;transform-origin:center}
    .fabrikarm{transform-box:view-box;transform-origin:62px 43px}
    .fabrik-prozess.aktiv .fabrikarm{animation:armNick 1.6s ease-in-out infinite}
    @keyframes armNick{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(6deg)}}
    @media(prefers-reduced-motion:reduce){.fabrik-prozess.aktiv .fabrikarm{animation:none}}
    .fabrik-prozess.aktiv .fabrikrad{animation:prozessDreh 2.1s linear infinite}
    .fabriklicht{opacity:.35}
    .fabrik-prozess.aktiv .fabriklicht{animation:fabrikBlink 1.1s steps(2,end) infinite}
    @keyframes fabrikBlink{50%{opacity:1}}
    .produktkarton{position:relative;width:48px;height:40px;border-radius:5px;background:#d6aa67;border:2px solid #fff;
      box-shadow:0 3px 5px #0002;color:#5b3b17;display:grid;place-items:center;font-size:10px;font-weight:900;text-align:center;line-height:1.05;padding:3px}
    .produktkarton::before{content:"";position:absolute;top:6px;left:0;right:0;border-top:2px solid #a7793e66}
    .fabrik-prozess.aktiv .produktkarton{animation:produktRaus 2.6s 1.12s ease-out infinite}
    @keyframes produktRaus{0%,22%{opacity:0;transform:translateX(-48px) scale(.6)}40%{opacity:1}70%{transform:translateX(0) scale(1)}90%,100%{opacity:0;transform:translateX(34px) scale(.94)}}
    .fabrik-prozess.im-bau .prozesslinie,.fabrik-prozess.im-bau .rezeptchips,.fabrik-prozess.im-bau .produktkarton{opacity:.28}

    body[data-anim="1"] .rohbrocken:nth-child(3){display:none}
    body[data-anim="0"] .prozessszene .prozesslinie{background:#ddd0b7}

  `;
  document.head.appendChild(style);

  function esc(text){
    return String(text??"").replace(/[&<>\"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  }

  /* Raffinerie: Halle mit Kamin; im Fenster glüht das flüssige Metall (Farbe des Materials) */
  function reaktorSvg(){
    return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="44" y="4" width="9" height="22" rx="2" fill="#4f6f62"/><rect x="42" y="2" width="13" height="5" rx="2" fill="#3f5c50"/>
      <path class="prozess-rauch" d="M48 -6a5 5 0 1 1 6 0" fill="none" stroke="#c9d3cf" stroke-width="3" stroke-linecap="round"/>
      <path d="M6 58V28l14-8v8l14-8v8l14-8v38z" fill="#5b8f7a" stroke="#3f6b5a" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="2" y="56" width="58" height="5" rx="2" fill="#3f6b5a"/>
      <rect x="14" y="34" width="28" height="18" rx="3" fill="#2a3a34"/>
      <path class="prozess-fluessig" d="M15 45q13 -5 26 0v5q0 1-1 1H16q-1 0-1-1z" fill="var(--prozess-farbe)"/>
      <path d="M17 44q11 -3 22 0" stroke="#ffffffa0" stroke-width="1.5" fill="none"/>
      <g class="prozess-zahn" transform="translate(28 40)"><circle r="0.1" fill="none"/></g>
    </svg>`;
  }

  /* Fertigung: Montagestrasse – Förderband mit Werkstück, Roboterarm, Zahnrad, Kontrolllicht */
  function fabrikSvg(){
    return `<svg viewBox="0 0 82 68" aria-hidden="true">
      <path d="M4 58V20l12-8v8l12-8v8l12-8v8l12-8v8l12-8v8l12-8v46z" fill="#f1e2c8" stroke="#c98b58" stroke-width="2.2" stroke-linejoin="round"/>
      <g transform="translate(15 33)"><g class="fabrikrad"><circle r="7" fill="#fff3d9" stroke="#7b664d" stroke-width="2"/><path d="M0-5V5M-5 0H5M-3.5-3.5 3.5 3.5M3.5-3.5-3.5 3.5" stroke="#7b664d" stroke-width="1.6"/></g></g>
      <circle class="fabriklicht" cx="70" cy="26" r="3.5" fill="#2fbe7e"/>
      <rect x="4" y="50" width="74" height="8" rx="3" fill="#59656b"/>
      ${[10,22,34,46,58,70].map(x=>`<circle cx="${x}" cy="54" r="2.4" fill="#9aa7b0"/>`).join("")}
      <rect x="28" y="44" width="18" height="6" rx="1.5" fill="#2f8a5f"/><rect x="34" y="42" width="6" height="3" fill="#1d262b"/>
      <circle cx="31" cy="47" r="1" fill="#f5cd55"/><circle cx="43" cy="47" r="1" fill="#f5cd55"/>
      <rect x="56" y="43" width="12" height="7" rx="1.5" fill="#d4922a"/>
      <g class="fabrikarm"><path d="M62 43 L56 28 L42 34" fill="none" stroke="#f5b73d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="62" cy="43" r="3.4" fill="#d4922a"/><circle cx="56" cy="28" r="3" fill="#d4922a"/>
        <path d="M42 34 V40 M39 40 H45 M39 40 V43 M45 40 V43" stroke="#59656b" stroke-width="2" stroke-linecap="round"/></g>
    </svg>`;
  }

  /* Raffinerie-Szene: ersetzt die Fassung des Kerns (Reihenfolge: module/blatt.js) */
  (window.__erzweltBlattTeile ||= {}).szeneRaff=function(def,r){
    const first=(typeof bestesRaffMaterial==="function"&&bestesRaffMaterial(def))||(def.spezial||[])[0]||Object.keys(MATERIAL)[0];
    const mat=MATERIAL[first]||{};
    const T=k=>textVon("transformation.szene."+k);   // Wörter in texte.de.js, Gerüst hier
    return `<div class="szene prozessszene raff-prozess" data-szene="prozess-raff-${esc(def.id)}" data-prozess="raff" data-id="${esc(def.id)}" style="--prozess-farbe:${esc(mat.farbe||"#5b8f7a")}">
      <div class="prozess-kopf"><span>${T("rohstoff")}</span><b>${T("raffination")}</b><span>${T("material")}</span></div>
      <div class="prozessbahn"><div class="prozesslinie"></div>
        <div class="prozess-roh"><span class="rohbrocken"></span><span class="rohbrocken"></span><span class="rohbrocken"></span></div>
        <div class="prozess-reaktor">${reaktorSvg()}<div class="prozess-abraum"><i></i><small>${T("abraum")}</small></div></div>
        <div class="prozess-ausgang"><div class="materialblock"><svg class="barren" viewBox="0 0 52 30" aria-hidden="true"><path d="M8 1 H44 L51 11 H1Z" style="fill:var(--prozess-farbe)"/><path d="M8 1 H44 L51 11 H1Z" fill="#ffffff70"/><path d="M1 11 H51 V27 Q51 29 49 29 H3 Q1 29 1 27Z" style="fill:var(--prozess-farbe)"/><path d="M1 11 H51 V29 H1Z" fill="#0000001a"/><path d="M13 4 H32" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/></svg><span class="prozess-mat-sym">${esc(mat.sym||"")}</span></div></div>
      </div>
      <div class="prozess-status"><i></i><span class="prozess-status-text">${T("rohstoff-zu-material")}</span></div>
      <div class="schweber"></div>
    </div>`;
  };

  (window.__erzweltBlattTeile ||= {}).szeneFabrik=function(f,def){   // module/blatt.js
    const idx=Math.max(0,S.fabriken.indexOf(f));
    const keys=Object.keys(def.rezept||{}); // alle Materialien zeigen – das Smartphone braucht 10
    const chips=keys.map(k=>`<span class="rezeptchip" style="--chip:${MATERIAL[k]?.farbe||"#8c8c8c"}">${esc(MATERIAL[k]?.sym||k)}</span>`).join("");
    const T=k=>textVon("transformation.szene."+k);
    const bild=(typeof produktBild === "function" && produktBild(f.produkt)) || "";
    return `<div class="szene prozessszene fabrik-prozess ${f.restbau>0?"im-bau":""}" data-szene="prozess-fab-${idx}" data-prozess="fab" data-index="${idx}" data-product="${esc(f.produkt)}">
      <div class="prozess-kopf"><span>${T("materialien")}</span><b>${T("fertigung")}</b><span>${T("produkt")}</span></div>
      <div class="prozessbahn"><div class="prozesslinie"></div>
        <div class="rezeptchips ${keys.length>4?"viele":""}">${chips}</div>
        <div class="fabrikmaschine">${fabrikSvg()}</div>
        <div class="prozess-ausgang"><div class="produktkarton ${bild ? "mit-bild" : ""}" title="${esc(def.name)}">${bild || esc(def.name)}</div></div>
      </div>
      <div class="prozess-status"><i></i><span class="prozess-status-text">${textVon("transformation.szene.materialien-zu", {produkt:esc(def.name)})}</span></div>
      <div class="schweber"></div>
    </div>`;
  };

  // Eigene Rohstoffquelle mit Personal liefert dieses Material laufend nach
  const liefertNach=k=>Object.keys(S.minen).some(id=>{const m=S.minen[id],d=MINEN.find(x=>x.id===id);return d&&d.mat===k&&m.arbeiter>0&&(m.stillBis||0)<=S.tag;});
  const geliefert=()=>Object.keys(MATERIAL).filter(liefertNach);
  function bestesRaffMaterial(def){
    const keys=Object.keys(MATERIAL).filter(k=>(S.erz[k]||0)>.5);
    if(keys.length){
      keys.sort((a,b)=>{
        const aSpec=(def.spezial||[]).includes(a)?1:0,bSpec=(def.spezial||[]).includes(b)?1:0;
        return bSpec-aSpec || (S.erz[b]||0)-(S.erz[a]||0);
      });
      return keys[0];
    }
    return geliefert()[0]||(def.spezial||[])[0]||Object.keys(MATERIAL)[0];
  }

  function factoryCanRun(f){
    if(!f||f.restbau>0||f.arbeiter<=0)return false;
    const def=PRODUKT[f.produkt];
    return Object.keys(def.rezept||{}).every(k=>(S.mat[k]||0)>=def.rezept[k]);
  }

  function updateTransformationScenes(){
    document.querySelectorAll(".raff-prozess[data-id]").forEach(scene=>{
      const def=RAFF_ORTE.find(x=>x.id===scene.dataset.id);
      if(!def)return;
      const r=S.raff[def.id];
      const k=bestesRaffMaterial(def),mat=MATERIAL[k];
      const active=!!r&&r.arbeiter>0&&((S.erz[k]||0)>.5||liefertNach(k));
      scene.classList.toggle("aktiv",active);
      scene.style.setProperty("--prozess-farbe",mat?.farbe||"#5b8f7a");
      const sym=scene.querySelector(".prozess-mat-sym");if(sym&&sym.textContent!==String(mat?.sym||""))sym.textContent=mat?.sym||"";
      const status=!r?textVon("transformation.vorschau-rohstoff-material"):r.arbeiter<=0?textVon("transformation.kein-personal-zugewiesen"):(S.erz[k]||0)<=.5&&!liefertNach(k)?textVon("transformation.kein-rohstoff-im-lager"):`${mat?.rohstoff||"Rohstoff"} → ${mat?.name||"Material"}`;
      const st=scene.querySelector(".prozess-status-text");if(st&&st.textContent!==status)st.textContent=status;
    });
    document.querySelectorAll(".fabrik-prozess[data-index]").forEach(scene=>{
      const f=S.fabriken[Number(scene.dataset.index)],def=f&&PRODUKT[f.produkt];
      if(!f||!def)return;
      const active=factoryCanRun(f);
      scene.classList.toggle("aktiv",active);
      scene.classList.toggle("im-bau",f.restbau>0);
      const status=f.restbau>0?textVon("transformation.im-bau-noch-tage", {p1:(f.restbau)}):f.arbeiter<=0?textVon("transformation.kein-personal-zugewiesen"):active?textVon("transformation.materialien", {p1:(def.name)}):textVon("transformation.mindestens-ein-material-fehlt");
      const st=scene.querySelector(".prozess-status-text");if(st&&st.textContent!==status)st.textContent=status;
    });
  }

  /* Nach jedem Zeichnen (module/karte.js) */
  (window.__erzweltKarteTeile ||= {}).prozessSzenen=updateTransformationScenes;

  updateTransformationScenes();
  window.__erzweltProcessAnimations={version:1,features:["raffination","fertigung"]};
})();
