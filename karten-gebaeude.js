"use strict";
/* Gekaufte Orte der Firma als kleine 3D-Gebäude auf der Weltkarte.
   Offene Orte bleiben runde Pins; sobald eine Quelle, Raffinerie oder Fabrik gekauft ist, steht dort ein Gebäude
   (46–55 px je Ausbau; die Karte rechnet den Zoom heraus, beim Wegzoomen wird es kleiner).
   Minen nach Abbauart: Lithium aus dem Salzsee, Silizium aus dem Quarz-Steinbruch, Gold/Silber/Zinn/Indium
   unter Tag (Förderturm), alles andere im Tagebau. Der Rohstoff bleibt als farbiges Kürzel unten links.
   Ausbau ist sichtbar: drei Bildstufen (Quelle/Raffinerie ab Ausbau 10 und 30 = erste Verdopplungen; Fabrik nach
   Grundplätzen aller Linien am Standort ab 4 und 10), dazu wächst das Gebäude von 46 über 51 auf 55 px.
   Bilder: karten-gebaeude-bilder.js (aus dorf-3d.js aufgenommen mit scripts/karten-gebaeude.mjs). */
(function(){
  const B = window.KARTEN_GEBAEUDE;
  if (!B || typeof MINEN === "undefined") return;
  const MINENART = {lithium:"salzsee", silizium:"steinbruch", gold:"untertage", silber:"untertage", zinn:"untertage", indium:"untertage"};
  const stufeVon = (n, a, b) => n >= b ? 2 : n >= a ? 1 : 0;
  function stufeVon2(typ, id){
    if (typ === "mine") return stufeVon(S.minen[id]?.ausbau || 0, 10, 30);
    if (typ === "raff") return stufeVon(S.raff[id]?.ausbau || 0, 10, 30);
    if (typ === "fab") return stufeVon(S.fabriken.filter(f => f.land === id).reduce((n, f) => n + 1 + (f.ausbau || 0), 0), 4, 10);
    return 0;
  }
  const stufe = pin => stufeVon2(pin.dataset.pin, pin.dataset.id);
  const GROESSE = [46, 51, 55];
  const artVon = (typ, id) => typ === "mine" ? (MINENART[MINEN.find(d => d.id === id)?.mat] || "tagebau")
    : typ === "raff" ? "raffinerie" : typ === "fab" ? "fabrik" : null;
  const art = pin => artVon(pin.dataset.pin, pin.dataset.id);
  const besitz = (typ, id) => typ === "mine" ? !!S.minen[id] : typ === "raff" ? !!S.raff[id] : S.fabriken.some(f => f.land === id);

  const style = document.createElement("style");
  style.id = "erzwelt-karten-gebaeude-style";
  style.textContent = `
    #welt .pin.geb .knopf{width:auto;height:auto;background:none!important;border:0!important;box-shadow:none!important;
      border-radius:0;display:block;padding:0}
    #welt .pin.geb .knopf::after{display:none}
    #welt .pin.geb .knopf > img.geb3d{display:block;max-width:46px;max-height:46px;width:auto;height:auto;
      transform-origin:50% 100%;-webkit-user-drag:none}
    #welt .pin.geb .knopf > img.geb3d[data-stufe="1"]{max-width:51px;max-height:51px}
    #welt .pin.geb .knopf > img.geb3d[data-stufe="2"]{max-width:55px;max-height:55px}
    #welt .pin.geb .knopf > img.geb3d.waechst{animation:gebWachs .9s cubic-bezier(.2,.9,.3,1)}
    @keyframes gebWachs{0%{transform:scale(.78);filter:drop-shadow(0 0 6px #f5b73d)}100%{transform:none;filter:none}}
    #welt .pin.geb .knopf > svg{display:none}
    #welt .pin.geb .knopf > .sym{position:absolute;left:-7px;bottom:-3px;min-width:23px;height:23px;padding:0 3px;
      border-radius:99px;background:var(--mat,#b5703c);color:#fff;border:2px solid #fff;display:grid;place-items:center;
      font-size:11px!important;line-height:1;box-shadow:0 1px 3px #0006}
    #welt .pin.geb .bez{margin-top:2px}
    #welt .pin.geb .staub{top:-2px}
    /* Pin-Animationen vergrössern den Knopf (Wink bis 122 %); beim Gebäude bleibt die Grösse, der Zustand wird zum Schein */
    #welt .pin.geb .knopf{animation:none!important;transform:none!important}
    /* Schein (Ziel gold, Warnung/Streik rot): schwacher Schein fest am Gebäude, darüber eine Kopie mit starkem Schein,
       deren Deckkraft pulsiert. Vorher pulsierte der filter selbst: das zwang den Browser, jedes Bild die ganze Karte
       neu zu rechnen (Schul-PC ≈ 4× mehr Arbeit). Deckkraft läuft auf dem Grafikchip. */
    #welt .pin.geb .knopf > img.geb-schein{display:none;position:absolute;left:0;top:0;max-width:46px;max-height:46px;
      width:auto;height:auto;pointer-events:none;opacity:0;will-change:opacity}
    #welt .pin.geb .knopf > img.geb-schein[data-stufe="1"]{max-width:51px;max-height:51px}
    #welt .pin.geb .knopf > img.geb-schein[data-stufe="2"]{max-width:55px;max-height:55px}
    #welt .pin.geb.wink .knopf > img.geb3d{filter:drop-shadow(0 0 2px #f5b73d) drop-shadow(0 0 1px #f5b73d)}
    #welt .pin.geb.wink .knopf > img.geb-schein{display:block;filter:drop-shadow(0 0 7px #f5b73d) drop-shadow(0 0 3px #f5b73d);
      animation:gebSchein 1.15s ease-in-out infinite}
    #welt .pin.geb.world-warn-status .knopf > img.geb3d,#welt .pin.geb.alarm .knopf > img.geb3d{
      filter:drop-shadow(0 0 1px var(--alarm,#e0483c)) drop-shadow(0 0 1px var(--alarm,#e0483c))}
    #welt .pin.geb.world-warn-status .knopf > img.geb-schein,#welt .pin.geb.alarm .knopf > img.geb-schein{display:block;
      filter:drop-shadow(0 0 4px var(--alarm,#e0483c)) drop-shadow(0 0 3px var(--alarm,#e0483c));animation:gebSchein 2.35s ease-in-out infinite}
    #welt .pin.geb.alarm .knopf > img.geb-schein{animation:gebSchein 1s infinite}
    @keyframes gebSchein{0%,100%{opacity:0}50%{opacity:1}}
    body[data-anim="0"] #welt .pin.geb .knopf > img.geb-schein{animation:none}
    #welt .pin.geb.pop .knopf > img.geb3d{animation:gebAuf .8s cubic-bezier(.2,1.5,.4,1)}
    @keyframes gebAuf{0%{transform:scale(.55,.05);opacity:0}55%{transform:scale(1,1.12);opacity:1}100%{transform:none}}
    body[data-anim="0"] #welt .pin.geb .knopf > img.geb3d{animation:none}
    /* Im Fenster des Orts: dasselbe Gebäude rechts neben dem Titel (vor dem Schliessen-Knopf) */
    #blatt .titelzeile.mit-geb{padding-right:50px}
    #blatt .titelzeile .blatt-geb{order:3;margin-left:auto;flex:none;display:flex;flex-direction:column;align-items:center;gap:1px}
    #blatt .titelzeile .blatt-geb img{display:block;max-width:78px;max-height:70px;width:auto;height:auto;filter:drop-shadow(0 3px 3px #0003)}
    #blatt .titelzeile .blatt-geb small{font-size:10px;font-weight:800;color:var(--grau);white-space:nowrap;line-height:1}
    #blatt .titelzeile .blatt-geb.vorschau img{filter:grayscale(.75) opacity(.5)}
    #blatt .titelzeile h2{overflow-wrap:anywhere}
  `;
  document.head.appendChild(style);

  function gebaeude(){
    for (const pin of document.querySelectorAll("#welt .pin[data-pin][data-id]")){
      const a = art(pin), knopf = pin.querySelector(".knopf");
      if (!a || !knopf || !B[a]) continue;
      const hat = !pin.classList.contains("zu");
      let img = knopf.querySelector(":scope > img.geb3d");
      pin.classList.toggle("geb", hat);
      if (!hat){ img?.remove(); knopf.querySelector(":scope > img.geb-schein")?.remove(); continue; }
      if (!img){ img = document.createElement("img"); img.className = "geb3d"; img.alt = ""; img.draggable = false; img.decoding = "async"; knopf.prepend(img); }
      const st = stufe(pin), bild = B[st ? a + "-" + st : a] || B[a], vorher = img.dataset.stufe;
      if (img.dataset.art !== a || vorher !== String(st)){
        img.src = bild; img.dataset.art = a; img.dataset.stufe = String(st);
        // Aufstieg: Gebäude wächst kurz (nicht beim ersten Zeichnen)
        if (vorher !== undefined && Number(vorher) < st){ img.classList.remove("waechst"); void img.offsetWidth; img.classList.add("waechst"); setTimeout(() => img.classList.remove("waechst"), 950); }
      }
      // Kopie für den pulsierenden Schein (nur bei Ziel, Warnung und Streik sichtbar)
      let schein = knopf.querySelector(":scope > img.geb-schein");
      if (!schein){ schein = document.createElement("img"); schein.className = "geb-schein"; schein.alt = ""; schein.draggable = false;
        schein.decoding = "async"; schein.setAttribute("aria-hidden", "true"); img.after(schein); }
      if (schein.dataset.stufe !== img.dataset.stufe || schein.getAttribute("src") !== img.getAttribute("src")){
        schein.src = img.getAttribute("src"); schein.dataset.stufe = img.dataset.stufe; }
    }
  }
  /* Fenster des Orts (module/blatt.js): Bild neben dem Titel; vor dem Kauf blass als Vorschau */
  function gebaeudeBild(typ, id){
    const a = artVon(typ, id); if (!a || !B[a]) return "";
    const hat = besitz(typ, id), st = hat ? stufeVon2(typ, id) : 0, bild = B[st ? a + "-" + st : a] || B[a];
    const text = hat ? (st ? textVon("karte.geb-stufe-" + st) : "") : textVon("karte.geb-vorschau");
    const teil = `<span class="blatt-geb${hat ? "" : " vorschau"}" data-art="${a}" data-stufe="${st}"><img src="${bild}" alt="">${text ? `<small>${text}</small>` : ""}</span>`;
    return teil;
  }
  (window.__erzweltBlattTeile ||= {}).gebaeudeBild = gebaeudeBild;

  /* Nach jedem pinsZeichnen (module/karte.js) */
  (window.__erzweltKarteTeile ||= {}).gebaeude = gebaeude;
  try { if (document.querySelector("#welt .pin")) gebaeude(); } catch {}
  window.__erzweltKartenGebaeude = {version:2, art, stufe, GROESSE};
})();
