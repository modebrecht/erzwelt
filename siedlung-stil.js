"use strict";
/* ============================================================
   DORF (siedlung.js): Stil
   Aus siedlung.js ausgelagert (6.12.2026), damit Regeln, Zeichnen und Stil
   getrennt sind. Wird direkt nach siedlung.js geladen (patches.json):
   gleiche Stelle im <head> wie vorher.
   ============================================================ */
(function(){
  const stil = document.createElement("style");
  stil.id = "erzwelt-siedlung-style";
  stil.textContent = `
    #siedlung{position:absolute;inset:0;z-index:50;display:flex;flex-direction:column;gap:8px;padding:calc(env(safe-area-inset-top) + 8px) 8px calc(env(safe-area-inset-bottom) + 8px);
      background:radial-gradient(120% 70% at 50% 0%,#2f5b3f 0%,#173528 55%,#0f2620 100%);color:#fff;overflow:hidden}
    #siedlung[hidden],.sd-metall[hidden],.sd-metall .sd-wert[hidden]{display:none}
    /* Breite Bildschirme: wie auf dem Handy, mittig */
    #siedlung > *:not(.sd-zeitsprung){width:100%;max-width:640px;margin-left:auto;margin-right:auto}
    body.siedlung-auf #toasts,body.siedlung-auf #quest{visibility:hidden}
    /* Leistung: Die Weltkarte der Firma liegt unter dem Dorf. Ihre Animationen (winkende Pins, Hacke, Funkeln, Toast-Balken)
       liessen den Browser die ganze Karte Bild für Bild neu malen, obwohl man sie nicht sieht (Schul-PC: über die Hälfte
       der Rechenzeit). Solange das Dorf offen ist: unsichtbar und angehalten. */
    body.siedlung-auf #sicht{visibility:hidden}
    body.siedlung-auf #sicht *,body.siedlung-auf #toasts *,body.siedlung-auf #dock *{animation-play-state:paused!important}
    /* Leiste der Firma liegt unter dem Dorf (hochkant und quer verdeckt): ihr Team-Knopf hackt sonst weiter und
       zwingt den Browser zu jedem Bild durch die ganze Seite */
    body.siedlung-auf #dock{visibility:hidden}
    .sd-kopf{display:flex;align-items:center;gap:6px}
    .sd-werte{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
    .sd-wert{display:flex;align-items:center;justify-content:center;gap:4px;min-height:40px;border-radius:12px;background:#0b3648cc;border:1px solid #ffffff26;
      font-family:"Baloo 2",sans-serif;font-weight:800;font-size:calc(15px*var(--fs,1)*var(--sk,1));font-variant-numeric:tabular-nums}
    .sd-wert svg{width:22px;height:22px;flex:none}
    .sd-wert.leer{background:#8f2c26e6;border-color:#ffb4ad;animation:sdPuls 1.2s ease-in-out infinite}
    @keyframes sdPuls{50%{transform:scale(1.04)}}
    .sd-einst{width:44px;height:44px;flex:none;border-radius:12px;border:1px solid #ffffff26;background:#0b3648cc;color:#fff;display:grid;place-items:center}
    .sd-einst svg{width:22px;height:22px}
    .sd-aufgabe{background:var(--papier,#fffaf0);color:#192f36;border-radius:16px;padding:9px 12px;box-shadow:0 4px 12px #0004}
    .sd-aufgabe small{display:block;font-weight:800;color:#7a6a55;font-size:calc(12px*var(--fs,1)*var(--sk,1))}
    .sd-aufgabe p{margin:2px 0 0;font-weight:700;line-height:1.35;font-size:calc(14.5px*var(--fs,1)*var(--sk,1))}
    .sd-aufgabe .sd-knopf{margin-top:8px}
    .sd-brett{position:relative;flex:1;min-height:0;display:grid;place-items:center;overflow:hidden}
    .sd-brett > svg{width:100%;height:100%;max-height:100%;overflow:hidden;touch-action:manipulation;will-change:transform;contain:strict}   /* eigene Ebene: Änderungen an Leiste und Kopf malen das Brett nicht neu */
    .sd-brett > svg.sd-leben{position:absolute;inset:0;pointer-events:none;z-index:2}
    .sd-bewohner{animation:sdBewohner 2.2s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}
    .sd-bewohner.neu{animation:sdNeu .7s cubic-bezier(.2,1.4,.4,1) both,sdBewohner 2.2s ease-in-out .7s infinite}
    @keyframes sdBewohner{50%{transform:translateY(-1px) rotate(2deg)}}
    @keyframes sdNeu{from{transform:scale(0);opacity:0}to{transform:scale(1);opacity:1}}
    .sd-rauch1,.sd-rauch2{animation:sdRauch 3s ease-out infinite;transform-box:fill-box;transform-origin:center}
    .sd-rauch2{animation-delay:1.5s}
    @keyframes sdRauch{0%{opacity:0;transform:translate(0,0) scale(.6)}30%{opacity:.7}100%{opacity:0;transform:translate(2px,-9px) scale(1.4)}}
    body[data-anim="0"] .sd-bewohner,body[data-anim="0"] .sd-rauch1,body[data-anim="0"] .sd-rauch2{animation:none}
    .sd-feld{cursor:pointer}
    .sd-feld .sd-rand{fill:none;stroke:#00000026;stroke-width:1}
    .sd-feld.kann .sd-rand{stroke:#fff3c4;stroke-width:1.6;stroke-opacity:.75}
    .sd-feld.sd-standort-normal:not(.gewaehlt) .sd-rand{stroke:#fff3c4;stroke-width:1;stroke-opacity:.45}
    .sd-feld.sd-standort-gut:not(.gewaehlt) .sd-rand{stroke:#77ed9b;stroke-width:3.8;stroke-opacity:1}
    .sd-standort-label rect{fill:#183a27;stroke:#77ed9b;stroke-width:1}
    .sd-standort-label text{fill:#fff;font:800 7px system-ui,sans-serif}
    .sd-feld.gewaehlt .sd-rand{stroke:#f5b73d;stroke-width:3;stroke-opacity:1}
    .sd-wild{animation:sdWild 1s ease-in-out infinite;transform-origin:0 6px}
    @keyframes sdWild{50%{transform:translateY(-2px) scale(1.06)}}
    .sd-flamme{transform-origin:0 4px;animation:sdFlamme 1.1s ease-in-out infinite}
    @keyframes sdFlamme{0%,100%{transform:scale(1,1)}40%{transform:scale(.92,1.08)}70%{transform:scale(1.05,.95)}}
    body[data-anim="0"] .sd-flamme,body[data-anim="0"] .sd-wild{animation:none}
    .sd-panel{position:relative;background:var(--papier,#fffaf0);color:#192f36;border-radius:16px;padding:10px 12px;min-height:92px;box-shadow:0 4px 12px #0004}
    .sd-panel h3{overflow-wrap:anywhere;margin:0 34px 6px 0;font-family:"Baloo 2",sans-serif;font-size:calc(16px*var(--fs,1)*var(--sk,1));line-height:1.2}
    .sd-panel p{margin:0 0 6px;font-weight:700;font-size:calc(14px*var(--fs,1)*var(--sk,1));line-height:1.35}
    .sd-panel .sd-klein{font-size:calc(12.5px*var(--fs,1)*var(--sk,1));color:#5f5547}
    .sd-panel .sd-warn{color:#a3322a}
    .sd-zu{position:absolute;top:6px;right:6px;width:36px;height:36px;border-radius:10px;border:2px solid var(--alarm,#c0352b);background:#fff;font-size:22px;line-height:1;color:var(--alarm,#c0352b);box-shadow:0 2px 0 #b83c37;font-weight:800}
    .sd-knopf{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 16px;border-radius:12px;border:0;background:#f5b73d;color:#3d2a00;
      font:800 calc(14.5px*var(--fs,1)*var(--sk,1))/1.2 "Baloo 2",sans-serif;box-shadow:0 3px 0 #b8841f}
    .sd-knopf.zweit{background:#ece5d6;color:#4f4437;box-shadow:0 3px 0 #cbbfa6}
    .sd-knopf:disabled{opacity:.5}
    .sd-bauen{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
    .sd-bauen.viele .sd-bau{min-height:70px;padding:4px 1px}
    .sd-bauen.viele .sd-bau svg{width:30px;height:30px}
    .sd-bauen.viele .sd-bau b{font-size:calc(11.5px*var(--fs,1)*var(--sk,1))}
    .sd-metall{flex:none;grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:1fr}
    .sd-panel .sd-ertrag{color:#1d5a30}
    .sd-leute{position:relative}
    .sd-wachs{position:absolute;left:6px;right:6px;bottom:4px;height:4px;border-radius:3px;background:#ffffff26}
    .sd-wachs > i{display:block;height:100%;width:0;border-radius:3px;background:#82e2b4;transition:width .25s linear}
    .sd-leute.stopp .sd-wachs > i{background:#9aa4ab}
    .sd-leute.freude{animation:sdFreude .9s ease-out}
    .sd-einzug{position:fixed;width:max-content;z-index:9001;display:flex;align-items:center;height:16px;padding:0 6px 1px;border-radius:7px;background:#e8f7ee;border:2px solid #2f9e5e;color:#1d5a30;font-weight:800;font-size:calc(11px*var(--fs,1)*var(--sk,1));line-height:1;box-shadow:0 3px 10px #0004;pointer-events:none;white-space:nowrap;opacity:0;transform:translateY(-4px);transition:opacity .25s,transform .25s}
    .sd-einzug.an{opacity:1;transform:none}
    .sd-kap{font-size:max(11px, .72em);opacity:.7;font-weight:800;margin-left:1px}
    /* Tippflächen: sichtbar bleibt alles gleich gross, die Fläche zum Antippen wird unsichtbar auf etwa 44 px erweitert */
    /* Trefferfläche mind. 44 px (19.12.2026, E6): «Verlauf» und «3D» waren 30 px hoch – sichtbar bleibt alles gleich gross */
    .sd-werte .sd-wert::after,.sd-verlauf-knopf::after,.sd-grafik::after,.sd-leiste .sd-einst::after,.sd-jahreszeit::after{content:"";position:absolute;
      inset:min(-5px, calc((100% - 44px) / 2)) min(-2px, calc((100% - 44px) / 2))}
    .sd-auf-mehr{position:relative}
    .sd-auf-mehr::after{content:"";position:absolute;inset:-11px -10px}
    .sd-zu::after{content:"";position:absolute;inset:min(0px, calc((100% - 44px) / 2))}
    .sd-verlauf-knopf,.sd-grafik,.sd-leiste .sd-einst{position:relative}
    .sd-reuse-marke circle{fill:#e8f7ee;stroke:#2f9e5e;stroke-width:2}
    .sd-reuse-marke text{font:900 9px system-ui,sans-serif;text-anchor:middle;fill:#1d5a30}
    .sd-reuse-marke.voll circle{fill:#2f9e5e;stroke:#fff}
    .sd-reuse-marke.voll text{fill:#fff}
    .sd-reuse-marke.voll{animation:sdPuls 1.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
    .sd-einzug::before{content:"";z-index:-1;position:absolute;top:-6px;left:var(--pfeil,50%);width:8px;height:8px;background:#e8f7ee;border:2px solid #2f9e5e;border-right:0;border-bottom:0;transform:rotate(45deg)}
    @keyframes sdFreude{0%{transform:scale(1)}30%{transform:scale(1.18);background:#2f9e5fcc}100%{transform:scale(1)}}
    .sd-panel .sd-wachs-info{color:#1d5a30;font-weight:800}
    .sd-panel .sd-vorrat{color:#1d5a30;font-weight:800}
    .sd-panel .sd-vorrat.stopp{color:#a35a0a}
    .sd-wert.verdirbt{border-color:#f5b73d;box-shadow:inset 0 -3px 0 #f5b73d}
    .sd-panel .sd-wachs-info.stopp{color:#a3322a}
    .sd-dorfname{color:#8a5a0c}
    .sd-zeitwahl{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0 2px}
    .sd-zeitwahl button{min-height:40px;border-radius:12px;border:2px solid #e3d7bf;background:#fff;color:#192f36;font:inherit;font-weight:800}
    .sd-zeitwahl button[aria-checked="true"]{border-color:#f5b73d;background:#fff6dc}
    .sd-namen{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:4px 0 8px}
    .sd-namen button{min-width:0;overflow-wrap:anywhere;min-height:44px;border-radius:12px;border:2px solid #e3d7bf;background:#fff;color:#192f36;font:inherit;font-weight:800}
    .sd-namen button[aria-checked="true"]{border-color:#f5b73d;background:#fff6dc;box-shadow:0 0 0 2px #f5b73d55}
    .sd-namen .sd-eigen{grid-column:1/-1;border-style:dashed}
    .sd-name input[hidden]{display:none}
    .sd-name input{width:100%;box-sizing:border-box;margin:4px 0 12px;padding:12px;border-radius:12px;border:2px solid #e3d7bf;font:inherit;font-size:calc(18px*var(--fs,1)*var(--sk,1));font-weight:800;text-align:center;color:#192f36;background:#fff}
    .sd-name input:focus{outline:none;border-color:#f5b73d;box-shadow:0 0 0 3px #f5b73d55}
    .sd-abbau{display:block;margin:8px 0 0 auto;min-height:36px;padding:6px 12px;border-radius:10px;border:1.5px solid #d8cbb2;background:#fff;color:#6b5a44;font:inherit;font-size:calc(12.5px*var(--fs,1)*var(--sk,1));font-weight:800}
    .sd-abbau.frage{border-color:#c0473d;background:#fdece7;color:#8a3b28}
    .sd-abbau{position:relative;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
    .sd-abbau::before{content:"";position:absolute;inset:0 auto 0 0;width:0;background:#c0473d33;pointer-events:none}
    .sd-abbau.halten::before{width:100%;transition:width .7s linear}
    .sd-abbau.hinweis::after{content:attr(title);position:absolute;inset:0;display:grid;place-items:center;background:#fdece7;color:#8a3b28;font-size:.9em}
    .sd-panel .sd-hat{color:#8a5a0c;font-weight:800}
    .sd-upg{display:flex;align-items:center;gap:8px;margin-top:6px;padding:8px;border-radius:12px;background:#fff3d6;border:1px solid #f0d79a}
    .sd-upg > div{flex:1;min-width:0;display:grid;gap:1px}
    .sd-upg b{font-size:calc(13.5px*var(--fs,1)*var(--sk,1));line-height:1.25}
    .sd-upg small{font-size:calc(12px*var(--fs,1)*var(--sk,1));line-height:1.3;color:#5f5547;font-weight:600}
    .sd-upg small.sd-upg-wirkung{color:#1d5a30;font-weight:800}
    .sd-upg .sd-knopf{flex:none;width:auto;margin:0;padding:8px 10px;font-size:calc(13px*var(--fs,1)*var(--sk,1));white-space:nowrap}
    .sd-metall .sd-wert{min-height:32px;font-size:calc(13.5px*var(--fs,1)*var(--sk,1))}
    .sd-metall .sd-wert svg{width:20px;height:20px}
    .sd-glut{animation:sdGlut 1.4s ease-in-out infinite}
    @keyframes sdGlut{50%{opacity:.55}}
    .sd-panel:empty{display:none}
    .sd-wert[role=button]{cursor:pointer}
    .sd-bau{position:relative}
    /* Farbe des Zeitalters: Steinzeit Lehmbraun, Bronzezeit Bronze-Orange, Eisenzeit Schiefer-Blaugrau, Industrialisierung Russ-Violett
       (Rot, Grün und Gold sind für Kosten, Ertrag und Aufgabe vergeben) */
    .z1{--zf:#a0764a}.z2{--zf:#d08a2e}.z3{--zf:#5f7584}.z4{--zf:#6a4c7c}
    .sd-bau::before{content:"";position:absolute;left:10px;right:10px;top:0;height:5px;border-radius:0 0 5px 5px;background:var(--zf);pointer-events:none}
    .sd-ort.z1,.sd-ort.z2,.sd-ort.z3,.sd-ort.z4{box-shadow:inset 4px 0 0 var(--zf)}
    .sd-bau .sd-wozu{font-size:calc(11px*var(--fs,1)*var(--sk,1));font-weight:700;color:#5f5547;line-height:1.15}
    .sd-bau .sd-neu{position:absolute;top:-7px;right:-4px;font-style:normal;font-weight:900;font-size:calc(10.5px*var(--fs,1)*var(--sk,1));background:#e2553f;color:#fff;border-radius:8px;padding:1px 6px;box-shadow:0 2px 4px #0004}
    .sd-aufgabe .sd-knopf:not(:disabled):not([data-sd-tun="besuch-ende"]){animation:sd-knopf-puls 1.2s ease-in-out infinite;animation-play-state:var(--bewegung,running)}
    /* Gebäude aus der Aufgabe: goldener Rahmen, auch wenn noch Holz fehlt; baubar: pocht (grösser/kleiner) */
    .sd-bau.sd-zeig{border-color:#f5b73d;border-width:3px;background:#fff6dc}
    .sd-bau.sd-zeig{position:relative}
    .sd-bau.sd-zeig:not(:disabled)::after{content:"";position:absolute;inset:0;border:3px solid #ffd23f;border-radius:inherit;pointer-events:none;
      animation:sd-bau-puls 1.1s ease-in-out infinite;animation-play-state:var(--bewegung,running)}
    @keyframes sd-bau-puls{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1);opacity:.25}}
    body[data-anim="0"] .sd-bau.sd-zeig::after{animation:none}
    @keyframes sd-knopf-puls{0%,100%{box-shadow:0 0 0 0 #ffd23fcc}50%{box-shadow:0 0 0 7px #ffd23f00}}
    .sd-zeiger-rand{animation:sd-zeig-rand 1.1s ease-in-out infinite;animation-play-state:var(--bewegung,running)}
    @keyframes sd-zeig-rand{0%,100%{opacity:.35}50%{opacity:1}}
    .sd-zeiger-pfeil{animation:sd-zeig-hops .55s ease-in-out infinite alternate;animation-play-state:var(--bewegung,running)}
    @keyframes sd-zeig-hops{from{transform:translateY(-5px)}to{transform:translateY(0)}}
    .sd-zeiger.neu .sd-zeiger-pfeil{animation:sd-zeig-hops-neu .32s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}
    @keyframes sd-zeig-hops-neu{from{transform:translateY(-14px) scale(1.3)}to{transform:translateY(0) scale(1.1)}}
    .sd-zeiger.neu .sd-zeiger-rand{animation-duration:.4s;stroke-width:6}
    .sd-zeiger.haendler .sd-zeiger-rand{stroke-width:5;fill:#8dffcb;fill-opacity:.10;animation:sd-haendler-leuchten 1.3s ease-in-out infinite;animation-play-state:var(--bewegung,running)}
    @keyframes sd-haendler-leuchten{0%,100%{opacity:.75}50%{opacity:1;fill-opacity:.24}}

    .sd-bau{display:grid;justify-items:center;gap:1px;padding:6px 2px;border-radius:12px;border:2px solid #e3d7bf;background:#fff;color:#192f36;font:inherit;min-height:84px}
    .sd-bau svg{width:36px;height:36px}
    .sd-bau b{font-size:calc(12.5px*var(--fs,1)*var(--sk,1));line-height:1.1}
    .sd-bau small{font-size:calc(11px*var(--fs,1)*var(--sk,1));font-weight:700;color:#7a6a55;line-height:1.1;text-align:center}
    .sd-neu-info{display:block;margin-top:3px;font-weight:700;color:#5f5547}
    .sd-neu-info .sd-neu{position:static;display:inline-block;font-style:normal;font-weight:900;font-size:calc(10.5px*var(--fs,1)*var(--sk,1));background:#e2553f;color:#fff;border-radius:8px;padding:0 6px;vertical-align:1px}
    .abzeichene{display:inline-flex;gap:4px;flex-wrap:wrap;justify-content:center;vertical-align:middle}
    #siedlung .abzeichen{gap:2px;margin-top:2px;padding:1px 7px 1px 2px;font-size:calc(12px*var(--fs,1)*var(--sk,1));line-height:1.25}
    .abzeichen svg,.sd-bau .abzeichen svg,.sd-bauen.viele .sd-bau .abzeichen svg{width:17px;height:17px;padding:1px;border-radius:50%;background:#fff4e2;flex:none}
    .sd-tausch{display:inline-flex;align-items:center;gap:3px;font-weight:900}
    .sd-tausch .abzeichen{margin:0}
    .sd-panel h3:has(> .abzeichen){display:flex;align-items:center;gap:6px}
    .sd-panel h3 .abzeichen{margin:0;font-size:calc(13px*var(--fs,1)*var(--sk,1))}
    .sd-ertrag .abzeichen,.sd-upg-wirkung .abzeichen{margin:0 1px;vertical-align:1px}
    .sd-abbau .abzeichen{margin:0 0 0 4px}
    /* Wald: eine Zeile – Beil, Status, Knopf */
    .sd-faell-zeile{display:flex;align-items:center;gap:8px;margin-top:4px}
    /* Gebäude: Info klein, Fusszeile ✓ Verbesserungen links, Abbauen rechts */
    .sd-panel .sd-info p{font-size:calc(12.5px*var(--fs,1)*var(--sk,1));color:#5f5547;margin-bottom:4px}
    .sd-fuss{display:flex;align-items:center;gap:8px;margin-top:4px}
    .sd-fuss .sd-hat{flex:1;min-width:0;font-size:calc(12.5px*var(--fs,1)*var(--sk,1));line-height:1.25}
    .sd-fuss .sd-abbau{margin:0 0 0 auto;flex:none;min-height:34px;padding:4px 10px}
    /* Hochkant: eine Zählerreihe (Metall daneben, bricht nur um, wenn es zu viele sind), unten Leiste ohne Ortsnamen */
    .sd-hoch .sd-kopf{flex-wrap:wrap;gap:4px}
    .sd-hoch .sd-kopf > .sd-werte:not(.sd-metall){flex:1 1 250px}
    .sd-hoch .sd-kopf > .sd-metall{flex:1 0 auto;display:flex;gap:4px}
    .sd-hoch .sd-kopf > .sd-metall[hidden]{display:none}
    .sd-hoch .sd-kopf > .sd-metall .sd-wert{flex:1 0 auto;min-height:34px;padding:0 7px}
    .sd-hoch .sd-leiste .sd-ort{display:none}
    .sd-hoch .sd-jz-name{display:none}
    .sd-hoch .sd-leiste .sd-einst{order:9;width:36px;height:36px;border-radius:999px;background:#0b231bcc;border:0;pointer-events:auto}
    .sd-auf-mehr{display:inline-grid;place-items:center;width:24px;height:22px;margin-left:2px;padding:0;border:0;border-radius:7px;background:#00000012;color:#4f4437;font:inherit;font-size:12px;vertical-align:1px;cursor:pointer}
    /* Engpass-Marke an Zähler und Jahreszeit */
    .sd-wert,.sd-jahreszeit{position:relative}
    .sd-jahreszeit{pointer-events:auto;cursor:pointer}
    .sd-marke{position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;background:#fff6e8;border:2px solid #c0352b;box-shadow:0 2px 6px #0006;display:grid;place-items:center;pointer-events:none}
    .sd-marke[hidden]{display:none}
    .sd-wert:has(> .sd-marke:not([hidden])){padding-right:16px}
    .sd-jahreszeit:has(> .sd-marke:not([hidden])){padding-right:22px}
    .sd-marke svg{width:100%;height:100%}
    .sd-marke b{color:#c0352b;font-weight:900;font-size:14px;line-height:1}
    .sd-marke.gelb{border-color:#e5a01a;background:#fff8df}
    .sd-marke.rot{animation:sdPuls 1.4s ease-in-out infinite}
    .sd-wert.eng-rot{background:#8f2c26e6;border-color:#ffb4ad}
    .sd-blase.gelb{border-left-color:#e5a01a}
    .sd-info-knopf{margin-left:4px;vertical-align:2px}
    .sd-name-knopf{max-width:100%;overflow-wrap:anywhere;border:0;background:none;padding:0 2px;font:inherit;color:inherit;text-decoration:underline dotted 2px;text-underline-offset:3px;cursor:pointer}
    .sd-name-knopf span{font-size:.8em;opacity:.6}
    .sd-winterkarte{position:absolute;inset:0;z-index:7;display:grid;place-items:center;padding:16px;background:#06202ecc}
    .sd-winterkarte[hidden]{display:none}
    .sd-wk{width:min(100%,360px);padding:16px 18px;border-radius:16px;background:#fffaf0;color:#192f36;box-shadow:0 10px 30px #0008;text-align:center}
    .sd-wk-bild svg{display:inline-block;width:44px;height:44px;padding:6px;border-radius:50%;background:#1f4f6b}
    .sd-wk h3{margin:6px 0 8px;font-family:"Baloo 2",sans-serif;font-size:calc(19px*var(--fs,1)*var(--sk,1))}
    .sd-wk ul{margin:0 0 12px;padding:0 0 0 18px;text-align:left;font-weight:700;line-height:1.35;font-size:calc(14px*var(--fs,1)*var(--sk,1))}
    .sd-wk li{margin-bottom:4px}
    .sd-wk-ok{display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:10px;font-weight:800;cursor:pointer}
    .sd-wk-ok input{width:22px;height:22px;accent-color:#2f9e5e}
    .sd-wk .sd-knopf{width:100%}
    .sd-wk .sd-knopf:disabled{opacity:.45}
    .sd-wk .sd-klein{margin:8px 0 0;color:#6b5a44}
    .sd-blase.info{border-left-color:#2a7fa8}
    /* Blase: kompakt, Knopf rechts unten auf der Höhe der letzten Zeile, Pfeil zum Zähler */
    .sd-blase{position:absolute;left:8px;right:8px;top:8px;z-index:5;padding:8px 36px 8px 11px;border-radius:12px;background:#fffaf0;color:#192f36;box-shadow:0 6px 20px #0006;border-left:4px solid #c0352b}
    .sd-blase::before{content:"";position:absolute;top:-7px;left:var(--pfeil,24px);width:14px;height:14px;background:#fffaf0;transform:rotate(45deg);border-radius:2px}
    .sd-blase.unten{top:auto;bottom:52px}
    .sd-blase.ohne-pfeil::before{display:none}
    .sd-quer .sd-blase{position:relative;left:auto;right:auto;top:auto;bottom:auto;margin:8px 0 0;flex:none;height:auto;align-self:stretch}
    .sd-quer .sd-blase::before{display:none}
    /* Quer: links ist Platz nach unten – Bauliste umbrechen statt seitlich scrollen, alle Karten sichtbar */
    .sd-quer .sd-bauen,.sd-quer .sd-bauen.viele{flex-wrap:wrap;overflow:visible;scroll-snap-type:none}
    .sd-quer .sd-bau,.sd-quer .sd-bauen.viele .sd-bau{flex:1 0 76px;width:auto;max-width:100px}
    .sd-blase.unten::before{top:auto;bottom:-7px}
    .sd-blase[hidden]{display:none}
    .sd-blase-zeile{display:flex;align-items:center;gap:10px}
    .sd-blase p.sd-raten{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin-top:6px;font-weight:600;font-size:calc(12.5px*var(--fs,1)*var(--sk,1))}
    .sd-blase p{flex:1;min-width:0;margin:0;font-weight:700;line-height:1.3;font-size:calc(13.5px*var(--fs,1)*var(--sk,1))}
    .sd-blase .sd-zu{position:absolute;top:4px;right:4px;width:28px;height:28px;font-size:18px}
    .sd-blase .sd-knopf{flex:none;margin:0;min-height:36px;padding:4px 10px 4px 12px;white-space:nowrap;font-size:calc(13.5px*var(--fs,1)*var(--sk,1))}
    .sd-faell-zeile > span{flex:1;min-width:0;line-height:1.25}
    .sd-faell-zeile .sd-knopf{flex:none;width:auto;margin:0;min-height:40px;padding:6px 14px}
    .sd-faell-axt{flex:none;width:30px;height:30px;overflow:visible}
    .sd-faell-axt use,.sd-leben use.sd-hack{transform-box:fill-box;transform-origin:8% 92%}
    @keyframes sd-hacken{0%{transform:rotate(0)}55%{transform:rotate(-28deg)}70%{transform:rotate(14deg)}80%{transform:rotate(0)}100%{transform:rotate(0)}}
    .sd-faell-axt.hackt use,.sd-leben use.sd-hack{animation:sd-hacken .9s ease-in infinite}
    .sd-knopf .abzeichen{font-size:calc(13px*var(--fs,1)*var(--sk,1));margin:0 0 0 4px}
    .sd-knopf:disabled .abzeichen,.sd-bau:disabled .abzeichen{background:#b0786c;box-shadow:none}
    .sd-bau:disabled{opacity:.55}
    .sd-bau.sd-zeig:disabled{opacity:1}.sd-bau.sd-zeig:disabled > *{opacity:.55}   /* Rahmen der Aufgabe bleibt kräftig, auch wenn Holz fehlt */
    .sd-meldung{position:absolute;left:4px;right:4px;top:4px;z-index:3;padding:9px 12px;border-radius:12px;
      background:#0b3648f2;color:#fff;font-weight:700;border-left:5px solid #f5b73d;box-shadow:0 4px 12px #0005;font-size:calc(14px*var(--fs,1)*var(--sk,1))}
    .sd-meldung.gut{border-left-color:#2fbe7e}
    .sd-meldung{cursor:default;pointer-events:auto}
    .sd-verlauf-knopf{margin-left:auto;pointer-events:auto;display:flex;align-items:center;gap:4px;min-height:30px;padding:0 10px 0 8px;border:0;border-radius:999px;
      background:#0b231bcc;color:#fff;font:inherit;font-weight:800;font-size:calc(12px*var(--fs,1)*var(--sk,1))}
    .sd-verlauf-knopf svg{width:15px;height:15px}
    #siedlung .sd-verlauf-knopf ~ .sd-grafik{margin-left:0}   /* schlägt «#siedlung .sd-grafik{margin-left:auto}» aus dorf-3d.js */
    .sd-verlauf{position:absolute;left:6px;right:6px;top:6px;bottom:50px;z-index:6;display:flex;flex-direction:column;border-radius:14px;background:#fffaf0;color:#192f36;box-shadow:0 6px 24px #0007;overflow:hidden}
    .sd-verlauf[hidden]{display:none}
    .sd-verlauf-kopf{display:flex;align-items:center;justify-content:space-between;padding:8px 8px 6px 12px;border-bottom:1px solid #eadfca}
    .sd-verlauf-kopf h3{margin:0;font-size:calc(16px*var(--fs,1)*var(--sk,1))}
    .sd-verlauf-kopf .sd-zu{position:static}
    .sd-verlauf ol{list-style:none;margin:0;padding:6px 10px 10px;overflow-y:auto;display:grid;gap:6px}
    .sd-verlauf li{padding:6px 9px;border-radius:9px;background:#fff;border-left:4px solid #f5b73d;font-weight:700;font-size:calc(13.5px*var(--fs,1)*var(--sk,1));line-height:1.3}
    .sd-verlauf li.gut{border-left-color:#2fbe7e}
    .sd-verlauf li.warn{border-left-color:#e2553f}
    .sd-verlauf li small{display:block;font-weight:700;color:#7a6a55;font-size:calc(11px*var(--fs,1)*var(--sk,1))}
    .sd-verlauf > p{padding:12px}
    .sd-meldung.gut{top:auto;bottom:46px;left:50%;right:auto;transform:translateX(-50%);width:max-content;max-width:calc(100% - 24px);border-left:0;border-radius:999px;
      padding:7px 14px 7px 10px;background:#fffaf0f2;color:#1d5a30;box-shadow:0 4px 14px #0004;display:flex;align-items:center;gap:6px;animation:sd-toast .35s ease-out}
    .sd-meldung.warn{background:#7d2620f2;border-left-color:#ffb4ad}
    @keyframes sd-toast{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}
    #siedlung p.sd-check-titel{margin:2px 0 4px;   /* schlägt «.sd-panel p» */
      font-size:calc(12px*var(--fs,1)*var(--sk,1));color:#5f5547}
    .sd-checks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,calc(57px * var(--fs,1) * var(--sk,1))),1fr));gap:5px;margin-bottom:6px}
    .sd-check{display:grid;min-width:0;justify-items:center;gap:0;padding:5px 2px 4px;border-radius:10px;background:#e3f2e6;border:1.5px solid #9fd3ab;position:relative}
    .sd-check svg{width:20px;height:20px}
    .sd-check b{position:absolute;top:-6px;right:-4px;width:17px;height:17px;border-radius:50%;background:#2fbe7e;color:#fff;font-size:11px;line-height:17px;text-align:center}
    .sd-check small{max-width:100%;overflow-wrap:anywhere;font-size:calc(10.5px*var(--fs,1)*var(--sk,1));font-weight:800;color:#1d5a30;text-align:center;line-height:1.15}
    .sd-check.nein{background:#fbe6e3;border-color:#eaa69e}
    .sd-checks.alle-ok{display:flex;flex-wrap:wrap;gap:4px}
    .sd-checks.alle-ok .sd-check{display:inline-flex;align-items:center;gap:3px;padding:2px 8px 2px 3px;border-radius:999px}
    .sd-checks.alle-ok .sd-check svg{width:14px;height:14px}
    .sd-checks.alle-ok .sd-check b{position:static;width:14px;height:14px;line-height:14px;font-size:9px}
    .sd-checks.alle-ok .sd-check small br{display:none}
    .sd-check.nein b{background:#d2483f}
    .sd-check.nein small{color:#a3322a}
    .sd-meldung.warn{border-left-color:#e0504a}
    /* Passt eine Karte nicht (grosse Schrift, kleiner Bildschirm), lässt sie sich scrollen statt abzuschneiden */
    .sd-zeitsprung{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;overflow-y:auto;overscroll-behavior:contain;padding:20px;background:#06202ef2}
    .sd-zeitsprung > .sd-zs-karte{margin:auto;flex:none}
    .sd-zr{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#fff;overflow:hidden;
      background:linear-gradient(160deg,color-mix(in srgb,var(--zr-a) calc((1 - var(--zr-t,0)) * 100%),var(--zr-b)),#06202e);animation:sdZeit .5s ease-out both}
    .sd-zr-titel{font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#f5b73d;font-size:calc(13px*var(--fs,1)*var(--sk,1))}
    .sd-zr-jahr{font:800 clamp(38px,12vw,64px)/1 "Baloo 2",sans-serif;font-variant-numeric:tabular-nums;text-shadow:0 4px 22px #0008;min-height:1.1em}
    .sd-zr-strahl{position:relative;width:min(94%,620px);height:190px;margin-top:8px}
    .sd-zr-linie,.sd-zr-fuell{position:absolute;left:13%;top:50%;height:4px;border-radius:2px;transform:translateY(-50%)}
    .sd-zr-linie{right:13%;background:#ffffff33}
    .sd-zr-alter{font-weight:800;font-size:calc(15px*var(--fs,1)*var(--sk,1));color:#e8eef0;opacity:.85;min-height:1.2em}
    .sd-zr-fuell{width:0;background:linear-gradient(90deg,#cc7a45,#f5b73d);box-shadow:0 0 12px #f5b73d99}
    .sd-zr-station{position:absolute;top:50%;width:0;display:flex;flex-direction:column;align-items:center;opacity:.35;transition:opacity .3s}
    .sd-zr-station svg{width:30px;height:30px;padding:5px;border-radius:50%;background:#0b3648;border:2px solid #ffffff55;transform:translate(0,-50%);flex:none;transition:transform .35s cubic-bezier(.3,1.6,.5,1),border-color .3s,background .3s}
    .sd-zr-station em,.sd-zr-station small{position:absolute;white-space:nowrap;font-style:normal;text-align:center;transform:translateX(0)}
    .sd-zr-station em{bottom:calc(50% + 26px);font-weight:800;font-size:calc(11.5px*var(--fs,1)*var(--sk,1));color:#f5b73d}
    .sd-zr-station small{bottom:calc(50% + 42px);font-weight:700;font-size:calc(11px*var(--fs,1)*var(--sk,1));color:#e8eef0;max-width:110px;white-space:normal;line-height:1.15}
    .sd-zr-station.unten em{bottom:auto;top:calc(50% + 24px)}
    .sd-zr-station.unten small{bottom:auto;top:calc(50% + 40px)}
    .sd-zr-station > *:not(svg){left:50%;transform:translateX(-50%)}
    .sd-zr-station svg{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)}
    .sd-zr-station.da{opacity:1}
    .sd-zr-station.da svg{transform:translate(-50%,-50%) scale(1.25);background:#fffaf0;border-color:#f5b73d}
    .sd-zr-du{position:absolute;top:50%;width:0}
    .sd-zr-du i{position:absolute;left:-11px;top:-11px;width:22px;height:22px;border-radius:50%;background:#fff6dc;box-shadow:0 0 0 5px #f5b73d88,0 0 24px 8px #f5b73daa;animation:sdZrPuls 1s ease-in-out infinite}
    .sd-zr-du small{position:absolute;top:66px;left:50%;transform:translateX(-50%);white-space:nowrap;font-weight:800;font-size:calc(11px*var(--fs,1)*var(--sk,1));background:#f5b73d;color:#3d2a00;border-radius:999px;padding:1px 8px}
    @keyframes sdZrPuls{50%{box-shadow:0 0 0 9px #f5b73d44,0 0 30px 12px #f5b73dcc}}
    .sd-zr.angekommen .sd-zr-jahr{animation:sdZrAnkunft .6s ease-out}
    @keyframes sdZrAnkunft{40%{transform:scale(1.15);color:#f5b73d}}
    .sd-zr-weiter{position:absolute;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));border:0;border-radius:999px;background:#ffffff22;color:#fff;font:inherit;font-weight:800;padding:8px 14px}
    .sd-zeitsprung[hidden]{display:none}
    .sd-kunde-marke{transition:transform .3s linear}
    /* Händler: Marke auf der Karte (läuft an, wartet mit Sprechblase und drei Geduld-Wolken), Verhandlung im Fenster */
    .sd-haendler-marke{transition:transform .3s linear}
    .sd-haendler-marke.da .sd-hd-blase{animation:sd-hd-hups 1.4s ease-in-out infinite}
    @keyframes sd-hd-hups{0%,100%{transform:translate(0px,-30px)}50%{transform:translate(0px,-34px)}}
    .sd-hd-wolke.aus{opacity:.25}
    .sd-handel-box{margin:4px 0 10px;padding:10px 12px;border-radius:14px;background:#fff7e3;border:2px solid #f5b73d;display:grid;grid-template-columns:minmax(0,1fr);min-width:0;overflow-wrap:anywhere;gap:8px}
    .sd-hd-kopf{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .sd-hd-kopf b{min-width:0;overflow-wrap:anywhere}
    .sd-hd-geduld{display:inline-flex;flex:none;gap:3px}.sd-hd-geduld svg{width:24px;height:16px}
    .sd-hd-rede{margin:0;font-style:italic}
    .sd-hd-antwort{margin:0;font-weight:800;color:#8a3b12}
    .sd-hd-gegen{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
    .sd-hd-gegen small{flex:1 0 100%}
    .sd-hd-gegen b{min-width:min(96px,100%);max-width:100%;text-align:center;overflow-wrap:anywhere}
    .sd-handel-box > .sd-knopf{min-width:0;max-width:100%;flex-wrap:wrap;gap:4px;overflow-wrap:anywhere}
    .sd-hd-pm{min-width:44px;min-height:44px;padding:0;font-size:1.3em}
    .sd-hd-info{color:#5b5348;line-height:1.3}
    .sd-hd-rest{display:block;margin:-4px 0 0;padding:3px 7px;border-radius:8px;background:#edf5e9;color:#23562b;font-size:calc(12px*var(--fs,1)*var(--sk,1));font-weight:800;overflow-wrap:anywhere}
    .sd-hd-rest.warn{background:#fde8d9;color:#8d3a13}
    .sd-bronze-plan,.sd-bronze-personal{margin-top:4px;padding:5px 7px;border:1px solid #e1d2b9;border-radius:9px;background:#fffdf7;min-width:0;overflow-wrap:anywhere;font-size:calc(12px*var(--fs,1)*var(--sk,1));line-height:1.25}
    .sd-bronze-plan-kopf{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 6px}
    .sd-bronze-plan-kopf span{color:#5b5348;font-weight:700}
    .sd-bronze-plan small,.sd-bronze-personal small{display:block;font-size:inherit;color:#5b5348;margin-top:2px}
    .sd-bronze-personal{border-color:#e7b5a2;background:#fff4ed}
    .sd-startkapital{text-align:left;margin:0 0 10px;padding:8px 10px}
    .sd-startkapital-zeile{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 8px;align-items:baseline}
    .sd-startkapital-zeile b{white-space:normal;min-width:0}
    .sd-startkapital-total{margin-top:5px;padding-top:5px;border-top:1px solid #e1d2b9;color:#23562b;font-weight:800}
    .sd-kontor-plan .sd-grund{color:#8d3a13}
    .sd-panel:has(.sd-kontor-plan)>h3{min-height:32px;display:flex;align-items:center}
    .sd-personal-chips{display:flex;flex-wrap:wrap;gap:3px;margin:3px 0 0}
    .sd-personal-chip{display:inline-flex;align-items:center;min-width:0;max-width:100%;padding:2px 6px;border-radius:7px;background:#e3f0df;color:#23562b;font:inherit;font-weight:800;overflow-wrap:anywhere}
    button.sd-personal-chip.offen{border:1px solid #cf7862;color:#8f3326;background:#ffe1d9;min-height:28px;text-decoration:underline;text-underline-offset:2px}

    .sd-geb-bild.sd-still{filter:grayscale(1) brightness(.85);opacity:.75}
    .sd-zs-karte{width:100%;max-width:420px;min-width:0;overflow-wrap:anywhere;background:var(--papier,#fffaf0);color:#192f36;border-radius:20px;padding:20px;text-align:center;animation:sdZeit .8s ease-out both}
    .sd-zs-karte h2{font-family:"Baloo 2",sans-serif;margin:4px 0 8px}
    .sd-zs-bild{display:block;width:calc(100% + 40px);height:auto;max-height:140px;margin:-20px -20px 12px;border-radius:20px 20px 0 0}
    .sd-zs-rauch circle{animation:sdZsRauch 3.2s ease-out infinite;animation-play-state:var(--bewegung,running);transform-box:fill-box;transform-origin:center}
    .sd-zs-rauch circle:nth-child(2){animation-delay:1s}.sd-zs-rauch circle:nth-child(3){animation-delay:2s}
    @keyframes sdZsRauch{0%{transform:translateY(6px) scale(.6);opacity:0}30%{opacity:.85}100%{transform:translateY(-12px) scale(1.3);opacity:0}}
    .sd-zs-flamme{animation:sdZsFlamme .9s ease-in-out infinite alternate;animation-play-state:var(--bewegung,running);transform-box:fill-box;transform-origin:center}
    @keyframes sdZsFlamme{from{transform:scale(.85);opacity:.8}to{transform:scale(1.12);opacity:1}}
    .sd-zs-glanz{animation:sdZsGlanz 2.4s ease-in-out infinite;animation-play-state:var(--bewegung,running)}
    @keyframes sdZsGlanz{0%,100%{filter:brightness(1)}50%{filter:brightness(1.18)}}
    .sd-zs-karte p{line-height:1.5;font-weight:600;margin:0 0 14px}
    @media (max-height:780px){.sd-zs-bild{height:120px}.sd-zs-karte h2{font-size:1.3em}}
    @media (max-height:650px){.sd-zs-bild{display:none}}
    @media (max-height:900px){.sd-zs-karte{padding:16px 18px}.sd-zs-bild{width:calc(100% + 36px);margin:-16px -18px 10px}.sd-zs-karte h2{margin:2px 0 6px}.sd-zs-karte p{line-height:1.4;margin-bottom:10px}}
    .sd-zs-karte p.sd-vergleich{text-align:left}
    .sd-zs-karte p.sd-hort{display:flex;gap:8px;align-items:center;text-align:left;background:#fff3d6;border-radius:12px;padding:8px 10px}
    .sd-zs-karte p.sd-hort svg{width:30px;height:30px;flex:none}
    .sd-frage h2{font-size:calc(19px*var(--fs,1)*var(--sk,1));line-height:1.25}
    .sd-wahl{display:grid;gap:8px;margin:12px 0 10px}
    .sd-wahl button{min-height:48px;padding:10px 12px;border-radius:14px;border:2px solid #e3d7bf;background:#fff;color:#192f36;font:inherit;font-weight:700;text-align:left;line-height:1.3}
    .sd-wahl button.falsch{border-color:#e07a5f;background:#fdece7;color:#8a3b28;text-decoration:line-through}
    .sd-wahl button.richtig{border-color:#3f9a5b;background:#e5f5e9;color:#1d5a30}
    .sd-wahl button:disabled{opacity:1}
    .sd-frage .sd-rueck{min-height:1.5em;text-align:left;margin:0 0 10px}
    .sd-frage .sd-rueck:empty{display:none}
    /* Untere Leiste auf dem Brett: Jahreszeit · Dorfname/Zeit · Schalter 2D/3D (rechts, aus dorf-3d.js) */
    .sd-leiste{position:absolute;left:8px;right:8px;bottom:8px;z-index:4;display:flex;align-items:center;gap:6px;pointer-events:none}
    .sd-leiste > *{flex:none}
    .sd-jahreszeit{display:flex;align-items:center;gap:4px;padding:3px 9px 3px 5px;border-radius:999px;background:#0b231bcc;color:#fff;font-size:calc(12px*var(--fs,1)*var(--sk,1));font-weight:700;pointer-events:none}
    .sd-jahreszeit[hidden]{display:none}
    .sd-meldung[hidden],.sd-meldung.gut[hidden]{display:none}
    .sd-jahreszeit svg{width:18px;height:18px}
    .sd-jahreszeit span{opacity:.8;font-variant-numeric:tabular-nums}
    /* Kompaktes HUD: oben eine schlanke Leiste, unten eine Bauleiste – möglichst viel Karte */
    #siedlung{gap:6px}
    .sd-werte{gap:4px}
    .sd-wert{min-height:34px;border-radius:10px;gap:3px;background:#0b3648b8;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font-size:calc(14px*var(--fs,1)*var(--sk,1));box-shadow:0 2px 6px #0003}
    .sd-wert svg{width:18px;height:18px}
    .sd-einst{width:36px;height:36px;border-radius:10px;background:#0b3648b8}
    .sd-einst svg{width:19px;height:19px}
    .sd-aufgabe{position:relative;padding:6px 10px;border-radius:14px;box-shadow:0 3px 10px #0003}
    .sd-auf{display:block}
    .sd-auf-nr{flex:none;min-width:36px;height:26px;padding:0 6px;border-radius:13px;background:#f5b73d;color:#3d2a00;display:grid;place-items:center;font-family:"Baloo 2",sans-serif;font-weight:800;font-size:calc(12.5px*var(--fs,1)*var(--sk,1));font-variant-numeric:tabular-nums}
    .sd-aufgabe .sd-auf p{margin:0;font-weight:700;line-height:1.3;font-size:calc(13.5px*var(--fs,1)*var(--sk,1))}
    .sd-aufgabe .sd-tipp{display:block;margin-top:3px;color:#1f6b46;font-weight:800;font-size:calc(12.5px*var(--fs,1)*var(--sk,1))}
    /* Aufgabe: höchstens 5 Zeilen, sonst scrollen; Nummer klein unten rechts; Nebensachen als zugeklappte Knöpfe */
    .sd-aufgabe{max-height:calc(5 * 1.3 * 13.5px * var(--fs,1) * var(--sk,1) + 12px);overflow-y:auto}
    #siedlung .sd-aufgabe p .sd-auf-nr{position:static;display:inline-grid;vertical-align:1px;margin-left:2px;white-space:nowrap}
    #siedlung .sd-aufgabe .sd-auf-nr{position:absolute;right:7px;bottom:5px;min-width:0;height:18px;padding:0 6px;border-radius:9px;font-size:max(11px, calc(10.5px*var(--fs,1)*var(--sk,1)));line-height:18px;opacity:.9}
    #siedlung .sd-aufgabe .sd-auf-nr.sd-nr-zeile{position:static;margin-left:auto;flex:0 0 auto}
    .sd-knopf-zeile{display:flex;align-items:center;gap:8px;margin-top:6px}
    .sd-knopf-zeile .sd-knopf{margin:0;min-width:0;flex:0 1 auto}
    .sd-nr-platz{display:inline-block;width:44px;height:1px;vertical-align:baseline}
    .sd-extra{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-top:4px}
    .sd-klapp{display:inline-flex;align-items:center;gap:4px;min-height:24px;padding:1px 9px 1px 6px;border-radius:999px;border:1px solid #e4d6bb;background:#f6eedc;color:#5f5547;
      font:inherit;font-weight:800;font-size:calc(11.5px*var(--fs,1)*var(--sk,1));cursor:pointer}
    .sd-klapp::after{content:"▸";font-size:.9em;transition:transform .15s}
    .sd-klapp.offen::after{transform:rotate(90deg)}
    .sd-aufgabe .sd-fehlt{display:inline-flex;align-items:center;flex-wrap:wrap;min-width:0;max-width:100%;gap:4px;margin-right:3px;color:#a4471f;font-weight:800;font-size:calc(12px*var(--fs,1)*var(--sk,1))}
    .sd-aufgabe .sd-fehlt .sd-eta{font-size:inherit;font-weight:700;color:#5a6b5e;white-space:normal;min-width:0}
    .sd-fehlt .abzeichene{display:inline-flex;gap:4px}
    .sd-fehlt-tun{color:#7a6a55;font-weight:800}
    .sd-panel .sd-mehr{vertical-align:1px;min-height:20px;padding:0 8px 0 7px;margin-left:2px}
    .sd-panel .sd-mehr-text{color:#5f5547;font-size:calc(12.5px*var(--fs,1)*var(--sk,1));margin-top:-2px}
    .sd-klapp-tipp{color:#1f6b46;border-color:#bfe0c8;background:#e8f5ec}
    .sd-klapp .sd-neu{position:static;font-style:normal;font-weight:900;font-size:.9em;background:#e2553f;color:#fff;border-radius:8px;padding:0 5px}
    .sd-bronze-fortschritt{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px}
    .sd-bronze-zutat{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border:1px solid #d7c8b2;border-radius:8px;background:#f5eddf;color:#574436;font-weight:800;font-size:calc(12.5px*var(--fs,1)*var(--sk,1));font-variant-numeric:tabular-nums}
    .sd-bronze-zutat svg{width:18px;height:18px;flex:none}
    .sd-bronze-zutat.bereit{background:#e3f0df;border-color:#81ad78;color:#23562b}
    .sd-panel .sd-industrie-fortschritt{margin:5px 0 2px}
    .sd-panel .sd-bronze-hinweis,.sd-panel .sd-grund{display:block;margin-top:3px;font-size:calc(12.5px*var(--fs,1)*var(--sk,1));color:#5a6b5e}
    .sd-panel .sd-grund{color:#a4471f;font-weight:800}
    .sd-aufgabe .sd-bronze-hinweis{margin-top:3px;color:#5a6b5e;font-size:calc(12.5px*var(--fs,1)*var(--sk,1))}
    .sd-aufgabe .sd-haendler-angekommen{margin-top:4px;color:#1f6b46;font-size:calc(12.5px*var(--fs,1)*var(--sk,1));font-weight:900}
    .sd-haendler-punkte{display:inline-flex;gap:1px}
    .sd-haendler-punkte span{animation:sd-haendler-punkt 1.2s steps(1,end) infinite;animation-play-state:var(--bewegung,running)}
    .sd-haendler-punkte span:nth-child(2){animation-delay:.4s}
    .sd-haendler-punkte span:nth-child(3){animation-delay:.8s}
    @keyframes sd-haendler-punkt{0%,32%{opacity:.12}33%,100%{opacity:1}}
    body[data-anim="0"] .sd-haendler-punkte span,body[data-anim="0"] .sd-zeiger.haendler .sd-zeiger-rand{animation:none}

    .sd-aufgabe .sd-grund{display:block;margin-top:3px;color:#a4471f;font-weight:800;font-size:calc(12.5px*var(--fs,1)*var(--sk,1))}
    /* Produktionsaufgaben: eigene Info-Zeilen nur, wenn sie wirklich gebraucht werden.
       Chips, Kraft und Engpass dürfen nebeneinander umbrechen; nichts wird abgeschnitten. */
    .sd-produktions-kopf{display:flex;align-items:center;gap:6px}
    .sd-produktions-kopf p{flex:1;min-width:0}
    .sd-produktionsfluss{display:flex;align-items:center;flex-wrap:wrap;gap:2px 6px;margin-top:3px;min-width:0}
    .sd-produktionsfluss .sd-bronze-fortschritt{display:contents}
    .sd-produktionsfluss .sd-bronze-zutat{padding:1px 5px;gap:3px;max-width:100%;min-width:0;font-size:calc(12px*var(--fs,1)*var(--sk,1))}
    .sd-produktionsfluss .sd-bronze-zutat svg{width:15px;height:15px}
    .sd-produktionsfluss small:empty{display:none}
    .sd-aufgabe .sd-produktionsfluss small,.sd-panel .sd-produktionsfluss small{display:inline-block;margin:0;max-width:100%;min-width:0;line-height:1.2;font-size:calc(12px*var(--fs,1)*var(--sk,1));overflow-wrap:anywhere}
    .sd-aufgabe:has(.sd-produktions-kopf) .sd-knopf-zeile{margin-top:3px}
    .sd-aufgabe:has(.sd-produktions-kopf) .sd-knopf-zeile .sd-knopf{margin-top:0}
    .sd-aufgabe:has(.sd-produktions-kopf) .sd-extra{margin-top:3px}
    .sd-aufgabe .sd-knopf{margin:6px 0 0 0;min-height:36px;padding:6px 14px;font-size:calc(13.5px*var(--fs,1)*var(--sk,1))}
    .sd-ort{flex:0 1 auto;min-width:0;display:block;line-height:22px;padding:2px 10px;border-radius:999px;background:#0b231bcc;color:#fff;font-size:calc(11.5px*var(--fs,1)*var(--sk,1));font-weight:700;pointer-events:none;white-space:nowrap}
    .sd-ort:empty{display:none}
    @media (max-width:380px){ .sd-ort-zeit{display:none} }
    .sd-plus{position:fixed;z-index:9000;display:flex;align-items:center;gap:3px;padding:3px 9px 3px 5px;border-radius:999px;background:#fffaf0;color:#1d5a30;
      font-family:"Baloo 2",sans-serif;font-weight:800;font-size:calc(15px*var(--fs,1)*var(--sk,1));box-shadow:0 3px 10px #0005;pointer-events:none;white-space:nowrap}
    .sd-plus svg{width:20px;height:20px}
    .sd-ort .sd-dorfname{color:#ffd98a}
    .sd-panel{padding:8px 10px;min-height:0;border-radius:14px;max-height:44vh;overflow-y:auto;box-shadow:0 -2px 12px #0003}
    .sd-panel h3{margin:0 34px 4px 0;font-size:calc(14.5px*var(--fs,1)*var(--sk,1))}
    .sd-panel p{font-size:calc(13.5px*var(--fs,1)*var(--sk,1));margin-bottom:5px}
    .sd-zu{top:4px;right:4px;width:30px;height:30px;font-size:19px}
    /* 44px-Tippfläche des X bleibt vollständig im Fenster: kein horizontaler Überlauf um 3–4px. */
    .sd-panel > .sd-zu{top:7px;right:7px}
    .sd-blase > .sd-zu{top:8px;right:8px}
    .sd-blase:has([data-sd-tun="holzziel-zeigen"]) .sd-blase-zeile{flex-wrap:wrap;gap:6px}
    .sd-blase:has([data-sd-tun="holzziel-zeigen"]) .sd-blase-zeile p{flex:1 1 100%}
    .sd-bauen,.sd-bauen.viele{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:6px 2px 2px;margin:0 -2px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}
    .sd-bauen::-webkit-scrollbar{display:none}
    .sd-bau,.sd-bauen.viele .sd-bau{flex:0 0 74px;min-height:0;padding:5px 3px 4px;gap:0;border-radius:11px;scroll-snap-align:start}
    .sd-bau svg,.sd-bauen.viele .sd-bau svg{width:30px;height:30px}
    .sd-bau b,.sd-bauen.viele .sd-bau b{font-size:calc(11.5px*var(--fs,1)*var(--sk,1));line-height:1.15;text-align:center;max-width:100%;hyphens:auto;-webkit-hyphens:auto;overflow-wrap:anywhere}   /* «Schmelz-ofen» trennt statt über den Rand */
    .sd-bau .sd-wozu{font-size:max(11px, calc(10px*var(--fs,1)*var(--sk,1)));text-align:center}
    .sd-bau small{font-size:max(11px, calc(10.5px*var(--fs,1)*var(--sk,1)))}
    .sd-bau:disabled small{color:#a3322a}
    .sd-bau .sd-neu{top:-5px;right:-2px;font-size:calc(9.5px*var(--fs,1)*var(--sk,1));padding:0 5px}
    /* Bauliste kompakt: Bild und Preis in einer Zeile, darunter Name und eine Zeile «wozu»; «Neu» als roter Punkt */
    .sd-bau,.sd-bauen.viele .sd-bau{flex:0 0 72px;width:72px;min-width:0;display:grid;grid-template-columns:24px auto;grid-template-areas:"bild preis" "name name" "wozu wozu";
      justify-content:center;align-items:center;column-gap:2px;padding:4px 2px 3px}
    .sd-bau > svg{grid-area:bild;width:24px;height:24px}
    .sd-bau > .abzeichen{grid-area:preis;margin:0;gap:1px;font-size:calc(11px*var(--fs,1)*var(--sk,1));padding:0 4px 0 1px}
    .sd-bau > .abzeichen svg{width:13px;height:13px}
    .sd-bau > b{grid-area:name;margin-top:1px}
    .sd-bau > .sd-wozu{grid-area:wozu;white-space:normal;max-width:100%;overflow-wrap:anywhere;font-size:max(11px, calc(10px*var(--fs,1)*var(--sk,1)))}
    .sd-bau > .sd-neu{top:3px;right:3px;width:9px;height:9px;padding:0;border-radius:50%;font-size:0;box-shadow:0 0 0 2px #fff}
    /* Bauliste lesbar (Matty, 6.12.2026: «verschlimmbessert»): Bild gross oben, darunter Name, was es bringt, Preis zuunterst.
       Farbe des Zeitalters als Rahmen statt als Streifen; der Pfeil der Aufgabe als gelber Ring aussen */
    .sd-bau,.sd-bauen.viele .sd-bau{flex:0 0 max(94px,calc(85px*var(--fs,1)*var(--sk,1)));width:max(94px,calc(85px*var(--fs,1)*var(--sk,1)));grid-template-columns:minmax(0,1fr);grid-template-areas:"bild" "name" "wozu" "preis";
      justify-items:center;row-gap:2px;padding:5px 3px 6px;border:2.5px solid var(--zf,#e3d7bf)}
    .sd-bau::before{content:none}
    .sd-bau > svg,.sd-bauen.viele .sd-bau > svg{width:36px;height:36px}
    .sd-bauen .sd-bau:has(.sd-standort-info){grid-template-columns:minmax(0,1fr);grid-template-areas:"bild" "name" "wozu" "standort" "preis"}
    .sd-bau > .sd-standort-info{grid-area:standort;white-space:normal;max-width:100%;font-size:max(10px,calc(10px*var(--fs,1)*var(--sk,1)));font-weight:800;color:#356344; justify-self:center;text-align:center;overflow-wrap:anywhere;line-height:1.15}
    .sd-bau > .sd-rate{max-width:100%;min-width:0;display:flex;justify-content:center}
    .sd-bau > .sd-rate .abzeichen{max-width:100%;font-size:calc(11px*var(--fs,1)*var(--sk,1));padding:0 5px 0 1px;white-space:nowrap}
    .sd-bau > .sd-rate .abzeichen svg{width:13px;height:13px}
    .sd-bau > .abzeichen{grid-area:preis;max-width:100%;margin-top:2px;background:#fde4df;color:#9b2a20;box-shadow:none;border:1.5px solid #e9a79f;
      font-size:calc(12.5px*var(--fs,1)*var(--sk,1));font-weight:900;padding:1px 7px 1px 2px}
    .sd-bau > .abzeichen svg{width:15px;height:15px}
    .sd-bau.sd-zeig{border-color:var(--zf,#e3d7bf);border-width:2.5px;box-shadow:0 0 0 3px #f5b73d}
    .sd-meldung{padding:7px 10px;border-radius:11px;font-size:calc(13.5px*var(--fs,1)*var(--sk,1))}
    /* Nie zu viel Text über der Karte: Aufgabe, Meldung und Panel haben eine Höchsthöhe und scrollen sonst */
    .sd-aufgabe{max-height:min(30vh,230px);overflow-y:auto;padding-bottom:0;border-bottom:6px solid transparent;overscroll-behavior:contain;scrollbar-width:thin}
    #siedlung.sd-gewaehlt .sd-aufgabe{max-height:min(19vh,150px)}
    .sd-meldung{line-height:1.35;box-sizing:content-box;max-height:calc(3 * 1.35em);padding-bottom:0;border-bottom:7px solid transparent;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
    .sd-panel{max-height:34vh}
    /* Quer (Schul-PC mit 1280×720 → im Browser ~600 px hoch, Handy quer, Breitbild): Spalte links mit Zählern,
       Aufgabe, Meldung und Feld-Info, rechts die Karte über die ganze Höhe – sonst bleibt für die Karte kaum Platz */
    @media (min-width:640px) and (min-aspect-ratio:5/4){
      #siedlung{display:grid;grid-template-columns:minmax(250px,min(32vw,380px)) minmax(0,1fr);grid-template-rows:auto auto auto auto minmax(0,1fr);column-gap:12px;row-gap:8px}
      #siedlung > *:not(.sd-zeitsprung){max-width:none;margin:0}
      #siedlung > .sd-kopf{grid-column:1;grid-row:1}
      #siedlung > .sd-metall{grid-column:1;grid-row:2}
      #siedlung > .sd-aufgabe{grid-column:1;grid-row:3;max-height:38vh}
      #siedlung.sd-gewaehlt > .sd-aufgabe{max-height:30vh}
      /* Meldung steht in der Spalte (nicht über der Karte); siehe meldungPlatz() */
      #siedlung > .sd-meldung{grid-column:1;grid-row:4;position:relative;left:auto;right:auto;top:auto;width:auto}
      /* Gute Meldung ist sonst eine Pille mitten über der Karte (left:50 %, translateX(-50 %)). In der Spalte rutschte
         sie damit halb aus dem Bild: hier normal breit, ohne Verschieben */
      #siedlung > .sd-meldung.gut{left:auto;bottom:auto;transform:none;width:auto;max-width:none;border-radius:12px;animation:sd-toast-spalte .35s ease-out}
      @keyframes sd-toast-spalte{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
      #siedlung > .sd-panel{grid-column:1;grid-row:5;align-self:start;max-height:100%;overflow-y:auto}
      #siedlung > .sd-brett{grid-column:2;grid-row:1 / 6;min-height:0}
    }
    /* Handy quer (wenig Höhe): alles etwas kleiner */
    @media (min-width:640px) and (min-aspect-ratio:5/4) and (max-height:500px){
      #siedlung{--sk:.9;row-gap:5px;padding-top:calc(env(safe-area-inset-top) + 5px);padding-bottom:calc(env(safe-area-inset-bottom) + 5px)}
      .sd-kopf .sd-werte{grid-template-columns:repeat(2,1fr);gap:4px}   /* schmale Spalte: Zähler 2 × 2 */
      .sd-wert{min-height:28px}
      .sd-wert svg{width:16px;height:16px}
      .sd-einst{width:34px;height:34px;align-self:start}
    }
    /* Breitbild (Full HD und mehr): Spalte breiter, Schrift grösser – die Karte ist ohnehin gross */
    @media (min-width:1600px) and (min-height:850px) and (min-aspect-ratio:5/4){
      #siedlung{--sk:1.14;grid-template-columns:minmax(380px,460px) minmax(0,1fr);column-gap:20px;padding:14px 16px}
      .sd-wert{min-height:46px}
      .sd-wert svg{width:24px;height:24px}
      .sd-einst{width:46px;height:46px}
    }
    /* Kleine Handys hochkant: etwas kleinere Schrift, damit die Aufgabe nicht 4 Zeilen braucht */
    @media (max-width:380px) and (max-aspect-ratio:5/4), (max-height:680px) and (max-aspect-ratio:5/4){
      #siedlung{--sk:.93}
    }
    /* Fensteranordnung «Kompakt» */
    body[data-fenster="kompakt"] #siedlung{--sk:.88;gap:5px;row-gap:5px;padding-top:calc(env(safe-area-inset-top) + 5px);padding-bottom:calc(env(safe-area-inset-bottom) + 5px)}
    body[data-fenster="kompakt"] .sd-wert{min-height:32px;border-radius:10px;gap:3px}
    body[data-fenster="kompakt"] .sd-wert svg{width:18px;height:18px}
    body[data-fenster="kompakt"] .sd-einst{width:34px;height:34px;border-radius:10px}
    body[data-fenster="kompakt"] .sd-einst svg{width:18px;height:18px}
    body[data-fenster="kompakt"] .sd-aufgabe{padding-top:5px;padding-right:9px;border-radius:12px}
    body[data-fenster="kompakt"] .sd-panel{padding:6px 10px;min-height:0;max-height:26vh;border-radius:12px;cursor:pointer}
    body[data-fenster="kompakt"] .sd-meldung{max-height:calc(2 * 1.35em)}
    /* Grüne Meldung: mehrzeilig als abgerundete Karte statt Pille (Pille schnitt Ecken ab, Flex-Zentrierung schob die erste Zeile nach oben weg) */
    .sd-meldung.gut{display:block;border-radius:14px;padding:7px 14px 0;text-align:center;max-height:calc(4 * 1.35em)}
    /* Ort-Chip zweizeilig: Dorfname oben, Zeitalter darunter – nichts mehr mit «…» abgeschnitten */
    .sd-ort{flex:0 0 auto;line-height:1.15;padding:3px 11px;border-radius:12px;text-align:center}
    .sd-ort .sd-dorfname,.sd-ort-zeit{display:block}
    .sd-ort-zeit{font-size:.86em;font-weight:600;opacity:.85}
    @media (max-width:370px){ .sd-ort-zeit{display:none} }
    body[data-fenster="kompakt"] .sd-leiste{bottom:5px}
    @media (min-width:640px) and (min-aspect-ratio:5/4){
      body[data-fenster="kompakt"] #siedlung{grid-template-columns:minmax(230px,min(26vw,310px)) minmax(0,1fr)}
      body[data-fenster="kompakt"] #siedlung > .sd-panel{max-height:100%}
    }
    @media (min-width:1600px) and (min-height:850px) and (min-aspect-ratio:5/4){
      body[data-fenster="kompakt"] #siedlung{--sk:1;grid-template-columns:minmax(320px,380px) minmax(0,1fr)}
    }
    /* Schnee auf Bäumen und Dächern im Winter (Variable wird in die <use>-Kopien vererbt) */
    .sd-schnee{fill:#f4f8fb;opacity:var(--schnee,0);transition:opacity 1.2s}
    .sd-brett.winter{--schnee:.95}
    /* Glitzern im Wasser; steht still bei «Bewegung aus» oder «Bewegung reduzieren» */
    .sd-welle{animation:sdWelle 3.4s ease-in-out infinite alternate;animation-play-state:var(--bewegung,running)}
    .sd-welle.zwei{animation-duration:4.2s;animation-delay:-1.6s}
    @keyframes sdWelle{from{opacity:.4}to{opacity:1}}
    body[data-anim="0"] .sd-brett,body[data-anim="0"] #siedlung{--bewegung:paused}
    .sd-vogel{pointer-events:none}
    .sd-brett::after{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;opacity:0;transition:opacity 1.2s;
      background:radial-gradient(circle at 20% 30%,#fff 0 1.3px,transparent 2px) 0 0/46px 52px,radial-gradient(circle at 70% 60%,#fff 0 1px,transparent 1.6px) 0 0/34px 38px,linear-gradient(#e4f3ff38,#f0f8ff4a)}
    .sd-brett.winter::after{opacity:1;animation:sdSchnee 9s linear infinite}
    @keyframes sdSchnee{to{background-position:20px 104px,-12px 76px,0 0}}
    @keyframes sdZeit{from{opacity:0;transform:scale(.92);filter:blur(3px)}to{opacity:1;transform:none;filter:none}}
    .sd-startwahl{grid-column:1/-1;margin-top:4px}
    .sd-startwahl summary{cursor:pointer;font-weight:800;color:var(--grau,#6b6255);font-size:calc(13px*var(--fs,1)*var(--sk,1));padding:6px 2px;list-style-position:inside}
    .sd-code-zeile{display:flex;gap:6px;margin-top:4px}
    .sd-code-zeile input{flex:1;min-width:0;min-height:44px;border-radius:12px;border:2px solid #e3d7bf;padding:0 12px;font:800 calc(20px*var(--fs,1)*var(--sk,1))/1 "Baloo 2",monospace;letter-spacing:.3em;text-transform:uppercase;color:#192f36;background:#fff}
    .sd-code-zeile input:focus{outline:none;border-color:#f5b73d;box-shadow:0 0 0 3px #f5b73d55}
    .sd-code-zeile .sd-knopf{margin:0}
    .sd-code-info{margin:6px 2px 0;font-size:calc(12.5px*var(--fs,1)*var(--sk,1));font-weight:700;color:#5f5547}
    .sd-code-falsch{color:#a3322a}
    #d-wahlen .sd-code-einloesen{background:#f5b73d;color:#3d2a00;border:0;box-shadow:0 3px 0 #c98f2a;width:auto;flex:none}
    #d-wahlen .sd-code-zurueck{display:inline;background:none;border:0;box-shadow:none;min-height:0;width:auto;padding:4px 0;color:#7a6a55;text-decoration:underline;font-weight:700}
    .sd-code-ok{color:#1d5a30}
    .sd-code-zurueck{border:0;background:none;color:#7a6a55;text-decoration:underline;font:inherit;font-weight:700;padding:4px 0}
    .sd-code-karte{display:grid;justify-items:center;gap:2px;margin:10px 0;padding:10px;border-radius:12px;background:#fff6dc;border:2px dashed #f5b73d;color:#3d2a00}
    .sd-code-karte b{font:800 calc(28px*var(--fs,1)*var(--sk,1))/1.1 "Baloo 2",monospace;letter-spacing:.25em}
    .sd-code-karte small{font-size:calc(12px*var(--fs,1)*var(--sk,1));color:#6b5a3a;text-align:center}
    .sd-startwahl button{display:grid;grid-template-columns:auto 1fr;align-items:baseline;gap:8px;text-align:left;padding:8px 10px;min-width:0;border-radius:12px;border:2px solid #e3d7bf;background:#fff;color:#192f36;font:inherit}
    .sd-startwahl button span{font-size:calc(12px*var(--fs,1)*var(--sk,1));color:#7a6a55;font-weight:700}
    .sd-startwahl button[aria-checked="true"]{border-color:#f5b73d;background:#fff6dc;box-shadow:0 0 0 2px #f5b73d55}
  `;
  document.head.append(stil);
})();
