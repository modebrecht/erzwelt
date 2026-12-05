"use strict";
/* ============================================================
   ENGPASS-MARKEN IM HAUPTSPIEL (gleiches Muster wie in der Siedlung)

   - Kasse knapp (gelb) oder im Minus (rot): Marke an der Kasse oben.
   - Material fehlt einer Fabrik oder das Lager wird voll: rote Marke am Ort
     (Rohstoffquelle, Werk) oder am Reiter, der hilft (Markt).
   - Antippen der Marke (bei Geld auch der Kasse) öffnet eine Blase:
     Titel, kurze Erklärung, ein Knopf, der hinführt.
   - Ein neuer Engpass öffnet seine Blase einmal von selbst, wenn die
     Aufgabenkarte ihn nicht schon nennt. Geld nur bei «im Minus».
   Erkennung des Engpasses: engpass.js.
   Ersetzt die Kästen in der Aufgabenkarte, die auf dem Handy zugeklappt
   und damit unsichtbar waren. Nur Anzeige: ändert nichts am Spiel.
   ============================================================ */
(function(){
  const t = (k, w) => textVon("engpassmarken." + k, w);
  const gesehen = new Set();
  let offen = null, zuUhr = 0;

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
    // Neu: einmal von selbst öffnen, wenn kein Fenster offen ist
    if (!blase.hidden || document.body.classList.contains("fensterauf")) return;
    if (z.geld?.stufe === "rot" && !gesehen.has("geld")){ gesehen.add("geld"); zeigen("geld", true); return; }
    // Nennt die Aufgabenkarte den Engpass schon als nächsten Schritt, reicht die Marke.
    const questAktiv = !!window.__erzweltKnowledgeQuestFlow?.active?.();
    if (z.eng && questAktiv && !gesehen.has("eng:" + z.eng.titel)){ gesehen.add("eng:" + z.eng.titel); zeigen("eng", true); }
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
    const m = ziel.closest?.(".eng-marke");
    if (m || ziel.closest?.("#hud .pille.kasse.eng-an")){
      e.preventDefault(); e.stopPropagation();
      const art = !m || m.parentElement.matches(".pille.kasse") ? "geld" : "eng";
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
    @media (prefers-reduced-motion:reduce){.eng-marke.rot{animation:none}}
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
      font-weight:800;font-size:var(--f0,14px);white-space:nowrap;cursor:pointer;box-shadow:0 3px 0 #c8902a}`;
  document.head.append(stil);

  window.__erzweltEngpassMarken = {version:1, aktualisieren, zeigen, zu};
})();
