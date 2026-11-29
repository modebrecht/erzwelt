"use strict";

let introBilderBereit;

async function introBildDekodieren(src){
  const bild = new Image(1672, 941);
  bild.className = "intro-bild";
  bild.decoding = "async";
  bild.src = src;
  try { await bild.decode(); return bild; }
  catch { return null; }
}

function bilderIntroVorbereiten(){
  if (!/^https?:$/.test(location.protocol)) return null;
  introBilderBereit ??= fetch("./assets/intro/bilder.json")
    .then(antwort => {
      if (!antwort.ok) throw new Error(textVon("bilderintro.intro-bilder-nicht-verfuegbar"));
      return antwort.json();
    })
    .then(bundle => Object.fromEntries(Object.entries(bundle).map(([datei, {src}]) => [
      "./" + datei, introBildDekodieren(src)
    ])))
    .catch(() => null);
  return introBilderBereit;
}

/* Geschichte zum Spielstart: drei Bilder aus dem eigenen 3D-Dorf (geschichte-bilder.js).
   Das Rohstoff-Intro (vier Bilder) kommt erst beim Sprung in die Gegenwart. */
function geschichteZeigen(gruendung = false){
  const bilder = window.GESCHICHTE_BILDER || [];
  if (!bilder.length){ if (gruendung) schwierigkeitZeigen(); return; }
  const folien = bilder.map((src, k) => ({src, hintergrund:"", alt:textVon("story.alt" + (k + 1)), text:textVon("story.text" + (k + 1))}));
  bilderIntroZeigen(gruendung, {folien, titel:textVon("story.titel"), merken:"geschichteGesehen", schluss:textVon("story.los")});
}
// Rohstoff-Intro beim Einstieg in die Gegenwart (einmal pro Gerät)
function firmaIntroZeigen(){
  metaLaden();
  if (META.bilderIntroGesehen) return;
  bilderIntroZeigen(false, {schluss:textVon("intro.gruenden")});
}

function bilderIntroZeigen(gruendung = false, opt = {}){
  const dialog = $("#bilder-intro");
  if (dialog.open) return;
  // «Intro erneut ansehen» im Dorf: die Geschichte des Dorfs, nicht das Rohstoff-Intro der Firma
  if (!gruendung && !opt.folien && !opt.schluss && S?.siedlung && !S.siedlung.fertig && window.GESCHICHTE_BILDER?.length) return geschichteZeigen(false);
  const folien = opt.folien || JSON.parse($("#erzwelt-intro-bilder").textContent);
  const bilderBereit = opt.folien ? null : bilderIntroVorbereiten();
  const vorherigerFokus = document.activeElement;
  const spiel = S, vorherTempo = tempo;
  let index = 0;
  let touchStart = null;
  let aktiv = true;
  let wechselt = false;

  tempoSetzen(0);
  dialog.classList.toggle("geschichte", !!opt.folien);
  dialog.innerHTML = `
    <div class="intro-innen">
      <header><h2 id="bilder-intro-titel">${opt.titel || textVon("intro.titel")}</h2><span class="intro-zaehler" aria-live="polite"></span>
        <button type="button" class="intro-sprung">${textVon("intro.ueberspringen")}</button></header>
      <img class="intro-bild" width="1672" height="941" decoding="async">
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
    const bereit = await bilderBereit;
    if (!aktiv) return;
    const geladen = await bereit?.[src] ?? await introBildDekodieren(src);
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
      bild = Object.assign(new Image(1672, 941), {className:"intro-bild", alt});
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

/* Intro schlicht: «Überspringen» klein oben rechts, ein grosser «Weiter»-Knopf */
(function(){
  const st = document.createElement("style");
  st.textContent = `
    .intro-innen .intro-sprung{display:inline-flex!important;align-items:center;min-height:36px;padding:0 12px;border:0;border-radius:999px;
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
