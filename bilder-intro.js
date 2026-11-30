"use strict";

async function introBildDekodieren(src){
  const bild = new Image(1600, 900);
  bild.className = "intro-bild";
  bild.decoding = "async";
  bild.src = src;
  try { await bild.decode(); return bild; }
  catch { return null; }
}

/* Geschichte zum Spielstart: drei Bilder aus dem eigenen 3D-Dorf (geschichte-bilder.js).
   Intro der Firma (Gegenwart): drei eigene SVG-Bilder (firma-intro-bilder.js) – nur beim Direktstart in der
   Gegenwart und über «Intro erneut ansehen»; nach dem Zeitsprung erklärt die Zeitsprung-Karte dasselbe. */
function geschichteZeigen(gruendung = false){
  const bilder = window.GESCHICHTE_BILDER || [];
  if (!bilder.length){ if (gruendung) schwierigkeitZeigen(); return; }
  const folien = bilder.map((src, k) => ({src, hintergrund:"", alt:textVon("story.alt" + (k + 1)), text:textVon("story.text" + (k + 1))}));
  bilderIntroZeigen(gruendung, {folien, titel:textVon("story.titel"), merken:"geschichteGesehen", schluss:textVon("story.los")});
}
// Handy hochkant: eigene Hochformat-Fassung der Bilder (sonst bliebe ein schmaler Streifen mit viel leerem Platz)
const firmaFolien = () => ((innerHeight > innerWidth * 1.1 && window.FIRMA_BILDER_HOCH) || window.FIRMA_BILDER || []).map((src, k) => ({src, hintergrund:"", alt:textVon("firma.alt" + (k + 1)), text:textVon("firma.text" + (k + 1))}));
// Intro der Firma beim Direktstart in der Gegenwart (einmal pro Gerät)
function firmaIntroZeigen(){
  metaLaden();
  if (META.bilderIntroGesehen || !firmaFolien().length) return;
  bilderIntroZeigen(false, {folien:firmaFolien(), titel:textVon("firma.titel"), schluss:textVon("intro.gruenden")});
}

function bilderIntroZeigen(gruendung = false, opt = {}){
  const dialog = $("#bilder-intro");
  if (dialog.open) return;
  // «Intro erneut ansehen» im Dorf: die Geschichte des Dorfs, nicht das Rohstoff-Intro der Firma
  if (!gruendung && !opt.folien && !opt.schluss && S?.siedlung && !S.siedlung.fertig && window.GESCHICHTE_BILDER?.length) return geschichteZeigen(false);
  const folien = opt.folien || firmaFolien();
  if (!folien.length) return;
  const vorherigerFokus = document.activeElement;
  const spiel = S, vorherTempo = tempo;
  let index = 0;
  let touchStart = null;
  let aktiv = true;
  let wechselt = false;

  tempoSetzen(0);
  dialog.classList.toggle("geschichte", !!opt.folien && opt.titel === textVon("story.titel"));
  dialog.innerHTML = `
    <div class="intro-innen">
      <header><h2 id="bilder-intro-titel">${opt.titel || textVon("firma.titel")}</h2><span class="intro-zaehler" aria-live="polite"></span>
        <button type="button" class="intro-sprung" hidden>${textVon("intro.ueberspringen")}</button></header>
      <img class="intro-bild" width="1600" height="900" decoding="async">
      <p class="intro-text" aria-live="polite">${textVon("intro.laedt")}</p>
      <div class="intro-punkte" aria-hidden="true">${folien.map(() => "<span></span>").join("")}</div>
      <nav aria-label="${textVon("intro.navigation")}">
        <button type="button" class="cta still intro-zurueck" disabled hidden>${textVon("intro.zurueck")}</button>
        <button type="button" class="cta intro-weiter" disabled>${textVon("intro.weiter")}</button>
      </nav>
    </div>`;
  const innen = dialog.querySelector(".intro-innen");
  let bild = dialog.querySelector(".intro-bild");
  const begleittext = dialog.querySelector(".intro-text");
  const weiter = dialog.querySelector(".intro-weiter");
  const zurueck = dialog.querySelector(".intro-zurueck");
  const sprung = dialog.querySelector(".intro-sprung");
  const zaehler = dialog.querySelector(".intro-zaehler");
  const punkte = dialog.querySelectorAll(".intro-punkte span");
  let animation;

  async function folienwechsel(nach){
    wechselt = true;
    const {src, hintergrund, alt, text} = folien[nach];
    const geladen = await introBildDekodieren(src);
    if (!aktiv) return;
    const hatteFokus = document.activeElement === zurueck;
    const ersteFolie = weiter.disabled;
    index = nach;
    animation?.cancel();
    if (geladen){
      geladen.alt = alt;
      if (geladen !== bild) bild.replaceWith(geladen);
      bild = geladen;
    } else {
      bild.remove();
      bild = Object.assign(new Image(1600, 900), {className:"intro-bild", alt});
      begleittext.before(bild);
    }
    dialog.style.setProperty("--intro-bg", hintergrund ? `url("${hintergrund}")` : "radial-gradient(120% 90% at 50% 30%,#2f6d4a,#123a30 60%,#0b2620)");
    begleittext.textContent = text;
    zaehler.textContent = `${index + 1} / ${folien.length}`;
    punkte.forEach((punkt, i) => punkt.classList.toggle("aktiv", i === index));
    zurueck.disabled = index === 0;
    weiter.disabled = false;
    if (ersteFolie || (hatteFokus && zurueck.disabled)) weiter.focus();
    weiter.textContent = index < folien.length - 1 ? textVon("intro.weiter") : opt.schluss || textVon(gruendung ? "intro.gruenden" : "intro.schliessen");
    if (!ersteFolie && geladen && OPT.anim > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches){
      animation = bild.animate([{opacity:.65}, {opacity:1}], 150);
    }
    wechselt = false;
  }
  function navigieren(richtung){
    const nach = index + richtung;
    if (!wechselt && nach >= 0 && nach < folien.length) folienwechsel(nach);
  }
  function beenden(){
    aktiv = false;
    animation?.cancel();
    dialog.close();
    dialog.replaceChildren();
    dialog.style.removeProperty("--intro-bg");
    if (S !== spiel || !spielAktiv) return;
    if (gruendung){
      metaLaden();
      META[opt.merken || "bilderIntroGesehen"] = true;
      metaSpeichern();
      schwierigkeitZeigen();
    } else {
      metaLaden(); META[opt.merken || "bilderIntroGesehen"] = true; metaSpeichern();
      tempoSetzen(vorherTempo);
      vorherigerFokus?.focus();
    }
  }
  zurueck.onclick = () => navigieren(-1);
  sprung.onclick = beenden;
  weiter.onclick = () => index === folien.length - 1 ? beenden() : navigieren(1);
  dialog.onkeydown = e => {
    if (!["Escape", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Escape") beenden();
    else navigieren(e.key === "ArrowRight" ? 1 : -1);
  };
  dialog.oncancel = e => { e.preventDefault(); beenden(); };
  innen.ontouchstart = e => { touchStart = e.target === bild && e.touches.length === 1 ? e.touches[0] : null; };
  innen.ontouchcancel = () => { touchStart = null; };
  innen.ontouchend = e => {
    if (!touchStart) return;
    const ende = e.changedTouches[0];
    const dx = ende.clientX - touchStart.clientX, dy = ende.clientY - touchStart.clientY;
    touchStart = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.3 * Math.abs(dy)) navigieren(dx < 0 ? 1 : -1);
  };
  dialog.showModal();
  dialog.scrollTop = 0;
  folienwechsel(0);
}

/* Intro schlicht: ein grosser «Weiter»-Knopf; «Überspringen» ist ausgeblendet (Wunsch Matty, 30.11.) – bleibt nur für Esc und Tests */
(function(){
  const st = document.createElement("style");
  st.textContent = `
    .intro-innen .intro-sprung[hidden]{display:none!important}
    .intro-innen .intro-sprung:not([hidden]){display:inline-flex!important;align-items:center;min-height:36px;padding:0 12px;border:0;border-radius:999px;
      background:#00000055;color:#fff;font:inherit;font-size:var(--f1);font-weight:800;margin-left:auto}
    .intro-innen header .intro-zaehler{margin-left:auto}
    .intro-innen header .intro-zaehler + .intro-sprung{margin-left:10px}
    .intro-innen nav .intro-weiter{min-height:54px;font-size:var(--f3)}
    .intro-innen .intro-text{font-size:var(--f3);line-height:1.4;text-shadow:0 2px 8px #0009}
    .intro-innen .intro-zurueck{display:none!important}
    #bilder-intro.geschichte .intro-bild{object-fit:cover;object-position:50% 50%}
    .intro-innen nav .intro-weiter{flex:1 1 100%}`;
  document.head.append(st);
})();
