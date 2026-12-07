"use strict";
/* ============================================================
   ENGPASS-MARKEN IM HAUPTSPIEL (gleiches Muster wie in der Siedlung)

   - Kasse knapp (gelb) oder im Minus (rot): Marke an der Kasse oben.
   - Material fehlt einer Fabrik oder das Lager wird voll: rote Marke am Ort
     (Rohstoffquelle, Werk) oder am Reiter, der hilft (Markt).
   - Geld: Antippen der Marke oder der Kasse öffnet eine Blase (Titel,
     kurze Erklärung, ein Knopf, der hinführt); «im Minus» einmal von selbst.
   - Engpass (Matty, 7.12.2026): Der allererste Engpass öffnet eine grosse
     Karte: was fehlt, wo es in der Kette hängt, wie man es löst, Knopf
     «Ziel zeigen». Danach nur ein kleines Symbol über den Karten-Knöpfen;
     Symbol oder Marke antippen öffnet die grosse Karte wieder.
   - Neuer Engpass bei 4×: Das Spiel schaltet auf 1× (derselbe Engpass
     höchstens alle 60 Tage), damit auch langsame Kinder reagieren können.
   Erkennung des Engpasses: engpass.js.
   Ersetzt die Kästen in der Aufgabenkarte, die auf dem Handy zugeklappt
   und damit unsichtbar waren. Ändert am Spiel nur das Tempo.
   ============================================================ */
(function(){
  const t = (k, w) => textVon("engpassmarken." + k, w);
  const gesehen = new Set();
  let offen = null, zuUhr = 0, letzterEng = "", neuerEng = false, bremsTag = -1;
  const gebremst = {};   // Engpass → Tag, an dem er auf 1× gebremst hat

  const blase = document.createElement("div");
  blase.className = "eng-blase";
  blase.setAttribute("role", "dialog");
  blase.hidden = true;
  document.body.append(blase);

  const zustand = () => ({
    geld:window.__erzweltGeldhelfer?.inhalt?.() || null,
    eng:window.__erzweltEngpass?.engpass?.() || null
  });
  const kasse = () => document.querySelector("#hud .pille.kasse");
  function engOrt(e){
    if (!e?.ziel) return null;
    if (e.ziel.art === "seite") return document.querySelector(`#dock button[data-seite="${e.ziel.id}"]`);
    return document.querySelector(`.pin[data-pin="${e.ziel.art}"][data-id="${e.ziel.id}"] .knopf`);
  }
  function marke(el, stufe){
    if (!el) return;
    let m = el.querySelector(":scope > .eng-marke");
    if (!stufe){ m?.remove(); return; }
    if (!m){
      m = document.createElement("span");
      m.setAttribute("role", "button");
      m.setAttribute("aria-label", t("marke"));
      m.innerHTML = "<b>!</b>";
      el.append(m);
    }
    if (m.className !== "eng-marke " + stufe) m.className = "eng-marke " + stufe;
  }

  function zeigen(art, vonSelbst){
    const x = zustand()[art];
    if (!x){ zu(); return; }
    offen = art;
    const knopf = art === "geld"
      ? (x.ziel ? `<button type="button" class="eng-knopf" data-eng-seite="${x.ziel}">${x.knopf}</button>` : "")
      : (x.ziel ? `<button type="button" class="eng-knopf" data-eng-hin="1">${t(x.ziel.art === "seite" ? "zu-" + x.ziel.id : "zeigen")}</button>` : "");
    const text = art === "geld" ? x.zeilen.join("<br>") : x.text;
    blase.className = "eng-blase " + (art === "geld" ? x.stufe : "rot");
    blase.innerHTML = `<button type="button" class="eng-zu" aria-label="${t("schliessen")}">×</button>
      <div class="eng-zeile"><p><b>${x.titel}</b><br>${text}</p>${knopf}</div>`;
    const hud = document.getElementById("hud")?.getBoundingClientRect();
    blase.style.top = Math.round((hud ? hud.bottom : 56) + 10) + "px";
    blase.hidden = false;
    const k = art === "geld" && kasse()?.getBoundingClientRect(), br = blase.getBoundingClientRect();
    blase.classList.toggle("ohne-pfeil", !k);
    if (k) blase.style.setProperty("--pfeil", Math.max(10, Math.round(k.left + k.width / 2 - br.left - 7)) + "px");
    clearTimeout(zuUhr);
    if (vonSelbst) zuUhr = setTimeout(zu, 9000);
  }
  function zu(){ blase.hidden = true; offen = null; clearTimeout(zuUhr); }

  /* ---------- Grosse Engpass-Karte ---------- */
  const STUFEN = [["mine", "hacke"], ["raff", "kolben"], ["fab", "fabrik"], ["markt", "markt"]];
  function stufeVon(e){ const a = e.ziel?.art; return a === "seite" ? "markt" : a === "raff" ? "raff" : a === "fab" ? "fab" : e.mat ? "mine" : "fab"; }
  function ortVon(e){
    const id = e.umsetzen || e.ziel?.id, art = e.umsetzen ? "mine" : e.ziel?.art;
    if (art === "mine") return MINEN.find(m => m.id === id)?.ort || "";
    if (art === "raff") return RAFF_ORTE.find(r => r.id === id)?.ort || "";
    if (art === "fab") return LAND[id]?.fabrik || LAND[id]?.name || "";
    return "";
  }
  function karteHtml(e, erstes, gebremst){
    const hier = stufeVon(e), mat = e.mat && MATERIAL[e.mat];
    const kette = STUFEN.map(([st, ik]) => `<li class="${st === hier ? "hier" : ""}"><span class="eng-k-ikon">${IK[ik]}</span><b>${t("stufe-" + st)}</b>${st === hier
      ? `${ortVon(e) ? `<span class="eng-k-ort">${ortVon(e)}</span>` : ""}<small>${t("hier")}</small>` : ""}</li>`).join("");
    return `<div class="eng-karte">
      ${erstes ? `<p class="eng-k-was">${t("karte-was")}</p>` : ""}
      ${mat ? `<p class="eng-k-mat"><span style="--materialfarbe:${mat.farbe}">${mat.sym}</span>${t("karte-zeichen", {mat:mat.name, sym:mat.sym})}</p>` : ""}
      <ol class="eng-kette">${kette}</ol>
      <p class="eng-k-tun"><b>${t("karte-loesung")}</b> ${e.text}</p>
      ${gebremst ? `<p class="eng-k-tempo">${t("karte-tempo")}</p>` : ""}
    </div>`;
  }
  function hinfuehren(e){
    if (!e?.ziel) return;
    if (e.ziel.art === "seite"){ seiteWechseln(e.ziel.id); return; }
    const kamera = window.__erzweltMapFocusNavigation?.kameraZu;
    if (kamera) kamera(e.ziel.art, e.ziel.id); else window.__erzweltEngpass?.oeffnen?.(e);
  }
  function karteZeigen(vonSelbst){
    const e = zustand().eng;
    if (!e || typeof S === "undefined" || !S || S.ende || modalOffen || !document.getElementById("schleier")?.hidden) return false;
    zu();
    const erstes = !S.engpassKarte, gebremst = vonSelbst && (tempo > 1 || bremsTag === S.tag);
    S.engpassKarte = true; neuerEng = false;
    const tempoDanach = vonSelbst ? Math.min(tempo, 1) : tempo;
    let hin = null;
    tempoSetzen(0);
    document.getElementById("spiel").inert = true;
    dialogZeigen({
      art:t("karte-art"), titel:e.titel, text:karteHtml(e, erstes, gebremst), ohneSpielstand:true,
      wahlen:[...(e.ziel ? [{text:t(e.ziel.art === "seite" ? "zu-" + e.ziel.id : "ziel-zeigen"), tun:() => { hin = e; }}] : []),
        {text:t("spaeter"), tun:() => {}}],
      nachWahl:() => {
        document.getElementById("spiel").inert = false;
        tempoSetzen(tempoDanach);
        symbolZeichnen();
        if (hin) hinfuehren(hin);
      }
    });
    return true;
  }

  /* ---------- Kleines Symbol (ab dem zweiten Engpass) ---------- */
  let symbol = null;
  function symbolZeichnen(){
    const zoom = document.getElementById("zoom");
    if (!zoom) return;
    if (!symbol){
      symbol = document.createElement("button");
      symbol.type = "button";
      symbol.className = "eng-symbol";
      symbol.innerHTML = "<b>!</b>";
      symbol.setAttribute("aria-label", t("symbol"));
      symbol.hidden = true;
    }
    if (symbol.parentElement !== zoom) zoom.prepend(symbol);
    const e = typeof S !== "undefined" && S && !S.ende && S.engpassKarte ? zustand().eng : null;
    symbol.hidden = !e;
    symbol.classList.toggle("neu", !!e && neuerEng);
    if (e) symbol.title = e.titel;
  }

  function aktualisieren(){
    if (typeof S === "undefined" || !S) return;
    const z = zustand(), ort = engOrt(z.eng);
    marke(kasse(), z.geld?.stufe || null);
    kasse()?.classList.toggle("eng-an", !!z.geld);
    document.querySelectorAll(".eng-marke").forEach(m => {
      if (m.parentElement !== ort && !m.parentElement.matches(".pille.kasse")) m.remove();
    });
    marke(ort, z.eng ? "rot" : null);
    if (offen && !z[offen]) zu();
    // Neuer Engpass: bei 4× auf 1× bremsen (derselbe höchstens alle 60 Tage), Symbol pulsiert
    const schluessel = z.eng ? z.eng.titel + "|" + (z.eng.ziel ? z.eng.ziel.art + ":" + z.eng.ziel.id : "") : "";
    if (schluessel && schluessel !== letzterEng){
      neuerEng = true;
      if (tempo > 1 && !S.ende && !(S.tag - (gebremst[schluessel] ?? -1e9) < 60)){ gebremst[schluessel] = bremsTag = S.tag; tempoSetzen(1); }
    }
    if (!schluessel) neuerEng = false;
    letzterEng = schluessel;
    symbolZeichnen();
    // Neu: einmal von selbst öffnen, wenn kein Fenster offen ist
    if (!blase.hidden || document.body.classList.contains("fensterauf")) return;
    if (z.geld?.stufe === "rot" && !gesehen.has("geld")){ gesehen.add("geld"); zeigen("geld", true); return; }
    // Allererster Engpass: grosse Karte (danach nur das Symbol). Nur bei laufendem Spiel, nicht beim Laden.
    if (z.eng && !S.engpassKarte && tempo > 0) karteZeigen(true);
  }

  /* Nach jedem Zeichnen und nach den Pins (module/karte.js) */
  (window.__erzweltKarteTeile ||= {}).engpassMarken = aktualisieren;

  document.addEventListener("click", e => {
    const ziel = e.target;
    if (ziel.closest?.(".eng-zu")){ e.preventDefault(); e.stopPropagation(); zu(); return; }
    const knopf = ziel.closest?.("[data-eng-seite], [data-eng-hin]");
    if (knopf){
      e.preventDefault(); e.stopPropagation();
      const eng = zustand().eng;
      zu();
      if (knopf.dataset.engSeite) seiteWechseln(knopf.dataset.engSeite);
      else window.__erzweltEngpass?.oeffnen?.(eng);
      return;
    }
    if (ziel.closest?.(".eng-symbol")){ e.preventDefault(); e.stopPropagation(); karteZeigen(false); return; }
    const m = ziel.closest?.(".eng-marke");
    if (m || ziel.closest?.("#hud .pille.kasse.eng-an")){
      e.preventDefault(); e.stopPropagation();
      const art = !m || m.parentElement.matches(".pille.kasse") ? "geld" : "eng";
      if (art === "eng"){ karteZeigen(false); return; }
      if (offen === art) zu(); else zeigen(art);
      return;
    }
    if (!blase.hidden && !ziel.closest?.(".eng-blase")) zu();
  }, true);

  const stil = document.createElement("style");
  stil.id = "erzwelt-engpass-marken-style";
  stil.textContent = `
    .eng-marke{position:absolute;top:-7px;right:-7px;z-index:3;width:22px;height:22px;border-radius:50%;
      background:#fff6e8;border:2.5px solid #c0352b;box-shadow:0 2px 6px #0006;display:grid;place-items:center;cursor:pointer;pointer-events:auto}
    .eng-marke::after{content:"";position:absolute;inset:-11px}
    /* Auf Pins nur nach oben und rechts vergrössern: Sonst deckt die Tippfläche die Mitte des (verkleinerten) Pins ab,
       und ein Tipp auf die Mine öffnet die Erklärung statt die Mine. */
    .pin .eng-marke::after{inset:-11px -11px -2px -2px}
    .eng-marke b{color:#c0352b;font-weight:900;font-size:14px;line-height:1;font-family:Nunito,sans-serif}
    .eng-marke.gelb{border-color:#e5a01a;background:#fff8df}
    .eng-marke.gelb b{color:#a86a00}
    .eng-marke.rot{animation:engPuls 1.4s ease-in-out infinite}
    @keyframes engPuls{50%{transform:scale(1.18)}}
    #hud .pille.kasse{position:relative}
    #hud .pille.kasse.eng-an{cursor:pointer;padding-right:16px}
    #dock button{position:relative}
    .pin .knopf{position:relative}
    .eng-blase{position:fixed;left:10px;right:10px;max-width:440px;z-index:60;padding:9px 38px 9px 12px;border-radius:12px;
      background:#fffaf0;color:#192f36;box-shadow:0 6px 20px #0006;border-left:4px solid #c0352b}
    .eng-blase[hidden]{display:none}
    .eng-blase.gelb{border-left-color:#e5a01a}
    .eng-blase::before{content:"";position:absolute;top:-7px;left:var(--pfeil,24px);width:14px;height:14px;background:#fffaf0;transform:rotate(45deg);border-radius:2px}
    .eng-blase.ohne-pfeil::before{display:none}
    .eng-zeile{display:flex;align-items:flex-end;gap:10px}
    .eng-blase p{flex:1;min-width:0;margin:0;font-weight:700;line-height:1.35;font-size:var(--f0,14px)}
    .eng-blase p b{font-family:"Baloo 2",sans-serif;font-size:var(--f1,16px)}
    .eng-zu{position:absolute;top:4px;right:4px;width:30px;height:30px;border:0;border-radius:50%;background:none;font-size:20px;line-height:1;color:#6b5a44;cursor:pointer}
    .eng-zu::after{content:"";position:absolute;inset:-7px}
    .eng-knopf{flex:none;min-height:38px;padding:4px 12px;border:0;border-radius:12px;background:var(--gold,#f5b73d);color:#4a3000;
      font-weight:800;font-size:var(--f0,14px);white-space:nowrap;cursor:pointer;box-shadow:0 3px 0 #c8902a}
    /* Kleines Symbol über den Karten-Knöpfen */
    #zoom .eng-symbol{position:relative;display:grid;place-items:center;background:#fff6e8;border:2.5px solid #c0352b;color:#c0352b}
    #zoom .eng-symbol[hidden]{display:none}
    #zoom .eng-symbol b{font-size:22px;font-weight:900;line-height:1;font-family:Nunito,sans-serif}
    #zoom .eng-symbol.neu{animation:engPuls 1.4s ease-in-out infinite}
    body[data-anim="0"] #zoom .eng-symbol.neu{animation:none;box-shadow:0 0 0 3px #e0504a}
    /* Grosse Karte (im Dialog) */
    .eng-karte p{margin:0 0 10px}
    .eng-k-was{font-weight:700}
    .eng-k-mat{display:flex;align-items:center;gap:8px;font-weight:800}
    .eng-k-mat span{border:2px solid var(--materialfarbe);min-width:30px;padding:1px 4px;text-align:center;border-radius:6px;background:#fff}
    .eng-kette{list-style:none;margin:0 0 12px;padding:0;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
    .eng-kette li{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 4px;border-radius:12px;
      background:var(--papier2,#f3ead8);text-align:center;font-size:var(--f0,14px);line-height:1.2;opacity:.6}
    .eng-kette li + li::before{content:"";position:absolute;left:-6px;top:50%;width:6px;height:2px;background:#9b8a70}
    .eng-kette li.hier{opacity:1;background:#fff0ee;box-shadow:inset 0 0 0 2.5px #c0352b}
    .eng-kette li.hier small{color:#a12b22;font-weight:800;font-size:12px}
    .eng-k-ort{font-weight:800;font-size:12px}
    .eng-k-ikon svg{width:24px;height:24px}
    .eng-kette li.hier .eng-k-ikon{color:#c0352b}
    .eng-k-tun b{display:block}
    .eng-k-tempo{font-size:var(--f0,14px);color:#5b4a33}`;
  document.head.append(stil);

  window.__erzweltEngpassMarken = {version:2, aktualisieren, zeigen, zu, karteZeigen};
})();
