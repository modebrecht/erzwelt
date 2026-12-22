"use strict";
/* Handy-Layout: kompakte Bedienleiste über dem Spiel.
   1. Kasse, Tag, «Verlauf», Tempo und Einstellungen stehen oben in einer Reihe.
   2. Meldungen docken links unten am Rand über der Leiste an, statt mitten über der
      Karte oder unter dem Aufgabenkasten zu schweben.
   3. Die Kartenebenen (Rohstoffquellen, Werke, Fabriken) stecken in einem
      Filter-Knopf über + und −.
   4. Aufgabe auf allen Seiten rechts (wie auf der Karte).
   5. Aufgabenkasten auf der Karte kürzer: Phase als schmale Leiste mit Text
      in einer Zeile (statt Kästchen 1–4 plus «Phase 1/4»), Zusammenhang ohne
      Kasten, und nur ein Weg zum Ziel: «Ziel zeigen».
   Nur Darstellung: keine Änderung an Spielstand oder Wirtschaft. */
(function(){
  const VERSION = 2;
  const style = document.createElement("style");
  style.id = "erzwelt-handy-layout-style";
  style.textContent = `
    /* 1. Getrennte Kasse und Tag; Verlauf nach verfügbarem Platz */
    #hud{flex-wrap:nowrap}
    #hud .hudwerte,#hud .pille.kasse,#hud .pille.kasse > div{min-width:0}
    #hud .pille.tag,#hud .hudrechts{flex:none}
    #hud #h-kasse{white-space:normal;overflow-wrap:anywhere}
    #hud #toast-history-control{position:relative;height:40px;padding:0 11px 0 9px;border-radius:13px;
      border:2px solid #ffffff2e;box-shadow:0 3px 0 #00000030;font-size:var(--f1);flex:none;white-space:nowrap}
    #hud #toast-history-control:not(.mit-text){width:40px;padding:0;display:grid;place-items:center}
    #hud #toast-history-control:not(.mit-text) svg{width:18px;height:18px}
    #hud #toast-history-control:not(.mit-text) .toast-history-label{display:none}
    #hud #toast-history-control:not(.mit-text) .toast-history-count{position:absolute;top:-4px;right:-3px;min-width:14px;height:14px;padding:0 3px;
      background:#f5b73d;color:#4a3000;font-size:11px;min-width:17px;height:17px;line-height:17px}   /* 9 → 11 px (19.12.2026, E6) */
    #hud #toast-history-control:disabled .toast-history-count,#hud #toast-history-control .toast-history-count:empty{display:none}
    /* Trefferfläche mind. 44 px hoch und seitlich bis in die Lücke (19.12.2026, E6: Tempo, Zahnrad, Verlauf 32–40 px).
       Sichtbar bleibt alles gleich gross – auf 360 px fehlt der Platz für 44 px breite Knöpfe */
    #h-tempo button,#hud #einstauf,#hud .pille.tag,#hud .pille.kasse{position:relative}
    #h-tempo button::before,#hud #einstauf::before,#hud #toast-history-control::before,#hud .pille.tag::before,#hud .pille.kasse::before{content:"";position:absolute;
      top:min(0px, calc((100% - 44px) / 2));bottom:min(0px, calc((100% - 44px) / 2));left:-1.5px;right:-1.5px}
    #filterknopf::before{content:"";position:absolute;inset:min(0px, calc((100% - 44px) / 2))}
    /* Genug Platz: Kasse und Tag einzeilig im Stil von «Verlauf» */
    #hud.hud-zeile .hudwerte,#hud.hud-zeile .pille,#hud.hud-zeile .pille > div{flex:none;min-width:auto}
    #hud.hud-zeile .pille{height:40px;min-height:40px;padding:0 6px 0 7px;gap:7px;border-radius:13px}
    #hud.hud-zeile .pille > div{display:flex;align-items:center;gap:8px}
    #hud.hud-zeile .pille i{width:24px;height:24px}
    #hud.hud-zeile .pille i svg{width:15px;height:15px}
    #hud.hud-zeile .pille.tag i{display:grid;background:none}
    #hud.hud-zeile .pille small{font:800 var(--f1)/1 "Baloo 2",sans-serif;opacity:1;margin:0;letter-spacing:0}
    #hud.hud-zeile .pille b,#hud.hud-zeile #toast-history-control .toast-history-count{
      min-width:24px;height:26px;padding:0 9px;border-radius:999px;display:grid;place-items:center;
      background:#ffffff20;font:800 var(--f1)/1 "Baloo 2",sans-serif;white-space:nowrap;font-variant-numeric:tabular-nums}
    #hud.hud-zeile #h-kasse{white-space:nowrap}
    #hud #toast-history-control .toast-history-count:empty{display:none}   /* nichts verpasst → nur das Symbol (22.12.2026) */
    #hud.hud-zeile .pille.kasse .kasse-plus{top:calc(50% - .5em);font-size:var(--f1)}
    @media (max-width:540px){
      #hud{gap:4px;padding-left:max(6px,env(safe-area-inset-left));padding-right:max(6px,env(safe-area-inset-right))}
      #hud .hudwerte{gap:4px}
      #hud .pille{min-height:40px;padding:3px 6px;gap:4px;border-radius:13px}
      #hud .pille.kasse i{width:20px;height:20px}
      #hud .pille.kasse i svg{width:13px;height:13px}
      #hud .pille.tag i{display:none}
      #hud .pille b{display:block;font-size:var(--f1);line-height:1.05}
      #hud .pille small{margin-bottom:1px}
      #hud .tempo,#hud .hudrechts{gap:3px}
      #hud .tempo button,#hud #einstauf{padding-inline:5px}
    }
    @media (max-width:360px){
      #hud .hudwerte{gap:3px}
      #hud .pille{padding-inline:4px;gap:3px}
      #hud .pille b{font-size:var(--f0)}
      #hud .pille.kasse i{width:18px;height:18px}
      #hud .tempo button,#hud #einstauf{min-width:32px;padding-inline:3px}
      #hud #toast-history-control:not(.mit-text){width:34px}
    }

    /* 2. Meldungen links unten */
    html body #toasts#toasts#toasts{top:auto;bottom:calc(var(--dockh) + 12px);left:0;
      width:min(calc(100% - 66px),430px)}

    /* 3. Knopf «Ansicht» (Filter und Namen) und Ebenen-Auswahl. Auf dem Handy zoomt man mit zwei Fingern:
       +/− nur, wo eine Maus ist (8.12.2026: die Knopfspalte deckte Ostafrika) */
    @media (max-width:819.98px) and (pointer:coarse){ #zoom [data-zoom]{display:none} }
    #zoom #filterknopf{position:relative;display:grid;place-items:center}
    #zoom #filterknopf svg{width:20px;height:20px}
    #zoom #filterknopf[aria-expanded="true"]{background:var(--gold);color:#4a3000;border-color:#fff6}
    #filterknopf .filter-punkt{position:absolute;top:-3px;right:-3px;width:12px;height:12px;border-radius:50%;
      background:var(--gold);border:2px solid #0b3648}
    #filterknopf .filter-punkt[hidden]{display:none}
    #ebenen{left:auto;right:62px;bottom:calc(var(--dockh) + 12px);max-width:none;
      flex-direction:column;flex-wrap:nowrap;gap:4px;padding:10px;border-radius:16px;
      background:var(--papier);box-shadow:0 10px 28px #0006;z-index:45;
      opacity:0;pointer-events:none;transform:translateX(8px) scale(.97);transform-origin:right bottom;
      transition:opacity .16s ease,transform .18s ease}
    body.filter-offen #ebenen{opacity:1;pointer-events:auto;transform:none}
    body.filter-offen #toasts{opacity:0;pointer-events:none}
    body.fensterauf #ebenen{opacity:0;pointer-events:none}
    #ebenen .filter-titel{margin:0 2px 4px;font-size:var(--f0);font-weight:800;color:var(--grau);
      text-transform:uppercase;letter-spacing:.05em}
    #ebenen button{background:#fff8ea;color:var(--tinte);border:2px solid #eadfc8;
      border-radius:12px;padding:8px 12px 8px 10px;font-size:var(--f1);
      justify-content:flex-start;min-width:190px}
    #ebenen button,#ebenen button[aria-pressed="false"]{opacity:1}   /* im Filterfenster alle Knöpfe gleich kräftig */
    #ebenen button i{width:14px;height:14px;border-radius:4px}
    #ebenen button::after{content:"";margin-left:auto;width:20px;height:20px;border-radius:6px;flex:none;
      border:2px solid #cdbf9f;background:#fff center/14px no-repeat}
    #ebenen button[aria-pressed="true"]::after{border-color:#2f8a5f;background-color:#3aa56f;
      background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5' fill='none' stroke='%23fff' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")}
    #ebenen button[aria-pressed="false"]{color:var(--grau)}

    /* Aufgabenkarte: aufgabe-stil.js */

  `;
  document.head.appendChild(style);

  const hud = document.getElementById("hud");
  const tempo = document.getElementById("h-tempo");
  const einstellungen = document.getElementById("einstauf");
  const spiel = document.getElementById("spiel");
  const hudwerte = hud.querySelector(".hudwerte");
  const hudrechts = hud.querySelector(".hudrechts");
  const verlauf = document.getElementById("toast-history-control");
  // Drei Stufen, die erste, die passt, gilt:
  // 1. Kasse und Tag einzeilig wie «Verlauf» (Symbol, Wort, Wert im Abzeichen)
  // 2. Kasse und Tag zweizeilig, «Verlauf» mit Text
  // 3. alles kompakt, «Verlauf» nur als Symbol
  function passt(){
    const css = getComputedStyle(hud);
    const platz = hud.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    const abstand = 2 * (parseFloat(css.columnGap) || 0);
    const breite = el => el.getBoundingClientRect().width;
    // Kasse und Tag ohne Verlaufstext messen (sonst schrumpft die Kasse mit)
    verlauf.classList.remove("mit-text");
    const werte = breite(hudwerte), rechts = breite(hudrechts);
    verlauf.classList.add("mit-text");
    return Math.ceil(werte + rechts + breite(verlauf) + abstand) <= Math.floor(platz);
  }
  function verlaufAnpassen(){
    if (!verlauf || !hudwerte || !hudrechts) return;
    hud.classList.add("hud-zeile");
    verlauf.classList.add("mit-text");
    if (passt()) return;
    hud.classList.remove("hud-zeile");
    if (passt()) return;
    verlauf.classList.remove("mit-text");
  }
  function aufgabeAusrichten(){
    if (typeof spielVerdeckt === "function" && spielVerdeckt()) return;   // nach dem Menü neu (spielstaende.js)
    verlaufAnpassen();
    masseMessen();
    if (tempo.hidden) return;
    const rechts = einstellungen.getBoundingClientRect().right;
    spiel.style.setProperty("--aufgabe-rechts", `${spiel.getBoundingClientRect().right - rechts}px`);
    spiel.style.setProperty("--aufgabe-breite", `${rechts - tempo.getBoundingClientRect().left}px`);
    /* PC: Ist zwischen Kasse/Tag/Verlauf und Tempo genug Platz, steht die Aufgabe dort in der Kopfzeile
       statt darunter (8.12.2026: bei 720p lagen Talnach und Pawlodar in Sibirien unter der Aufgabe) */
    const s = spiel.getBoundingClientRect(), links = Math.max(hudwerte.getBoundingClientRect().right,
      verlauf && verlauf.offsetParent ? verlauf.getBoundingClientRect().right : 0) + 12;
    const bis = tempo.getBoundingClientRect().left - 12;
    const oben = matchMedia("(min-width:820px)").matches && bis - links >= 440;
    spiel.classList.toggle("aufgabe-oben", oben);
    if (oben){
      spiel.style.setProperty("--aufgabe-links", `${links - s.left}px`);
      spiel.style.setProperty("--aufgabe-bis", `${s.right - bis}px`);
    }
    questHoeheMessen();
  }
  aufgabeAusrichten();
  window.__erzweltAufgabeAusrichten = aufgabeAusrichten;
  const aufgabenLayout = new ResizeObserver(aufgabeAusrichten);
  for (const element of [hud, tempo, einstellungen, hudwerte, hudrechts, verlauf]){
    if (element) aufgabenLayout.observe(element);
  }
  document.fonts?.ready.then(aufgabeAusrichten);

  /* ---------- 2. Meldungen: Höhe/Breite nicht mehr per Inline-Stil versetzen ---------- */
  const toasts = document.getElementById("toasts");
  if (toasts){
    const aufraeumen = () => {
      if (toasts.style.getPropertyValue("top")) toasts.style.removeProperty("top");
      if (toasts.style.getPropertyValue("width")) toasts.style.removeProperty("width");
    };
    new MutationObserver(aufraeumen).observe(toasts, {attributes:true, attributeFilter:["style"]});
    aufraeumen();
  }

  /* ---------- 3. Filter-Knopf ---------- */
  /* Ebenen-Symbol: der Knopf öffnet Filter und Kartennamen (karteninfo.js hängt den Namen-Knopf ins Fenster) */
  const filterSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3.5 3.5 8 12 12.5 20.5 8Z"/><path d="m3.5 12 8.5 4.5 8.5-4.5"/><path d="m3.5 16 8.5 4.5 8.5-4.5"/></g></svg>`;
  const zoom = document.getElementById("zoom");
  const ebenenEl = document.getElementById("ebenen");
  let filterKnopf = null;
  function filterPunkt(){
    if (!filterKnopf || typeof ebenen === "undefined" || !ebenen) return;
    const aus = Object.values(ebenen).some(v => !v);
    filterKnopf.querySelector(".filter-punkt").hidden = !aus;
    filterKnopf.setAttribute("aria-label", aus ? textVon("handylayout.karte-filtern-nicht-alle") : textVon("handylayout.karte-filtern"));
  }
  function filterZu(){
    document.body.classList.remove("filter-offen");
    filterKnopf?.setAttribute("aria-expanded", "false");
  }
  if (zoom && ebenenEl){
    if (!ebenenEl.querySelector(".filter-titel")){
      const titel = document.createElement("p");
      titel.className = "filter-titel";
      titel.textContent = textVon("handylayout.auf-der-karte-zeigen");
      ebenenEl.prepend(titel);
    }
    filterKnopf = document.createElement("button");
    filterKnopf.type = "button";
    filterKnopf.id = "filterknopf";
    filterKnopf.setAttribute("aria-expanded", "false");
    filterKnopf.setAttribute("aria-controls", "ebenen");
    filterKnopf.innerHTML = `${filterSvg}<span class="filter-punkt" hidden></span>`;
    zoom.prepend(filterKnopf);
    filterKnopf.addEventListener("click", ev => {
      ev.stopPropagation();
      const offen = document.body.classList.toggle("filter-offen");
      filterKnopf.setAttribute("aria-expanded", String(offen));
    });
    document.addEventListener("click", ev => {
      if (ev.target.closest("[data-ebene]")) { setTimeout(filterPunkt, 0); return; }
      if (!document.body.classList.contains("filter-offen")) return;
      if (ev.target.closest("#ebenen, #filterknopf")) return;
      filterZu();
    });
    /* Nach jedem pinsZeichnen (module/karte.js) */
    (window.__erzweltKarteTeile ||= {}).filterPunkt = filterPunkt;
    filterPunkt();
  }

  /* ---------- 4. Aufgabenkasten: Phase in einer Zeile ---------- */
  function phaseZeile(){
    const q = document.getElementById("quest");
    if (!q) return;
    const kette = q.querySelector(".tutorial-kette");
    const name = q.querySelector(".tutorial-phase-name");
    if (!kette || !name) return;
    let zeile = kette.parentElement.classList.contains("phase-zeile") ? kette.parentElement : null;
    if (!zeile){
      zeile = document.createElement("div");
      zeile.className = "phase-zeile";
      kette.before(zeile);
      zeile.append(name, kette);
    }
    zeile.hidden = !!kette.hidden;
  }
  /* Nach jedem Zeichnen der Aufgabenkarte (module/quest.js) */
  (window.__erzweltQuestTeile ||= {}).phaseZeile = phaseZeile;

  window.__erzweltHandyLayout = {version:VERSION};

  /* Lieferweg-Knopf (links unter der Kopfleiste) rutscht unter die breite Aufgabe */
  (function(){
    const q = document.getElementById("quest");
    if (!q || typeof ResizeObserver === "undefined") return;
    // Höhe kommt vom ResizeObserver (nach dem Layout, ohne erzwungene Neuberechnung).
    // Nur schreiben, wenn sie sich ändert: eine Variable auf <html> lässt die ganze Seite neu stylen.
    // «hidden» und «breit» ändern die Grösse der Karte, also meldet sich der Observer auch dann.
    const handyMq = window.matchMedia("(max-width:819px)");
    let zuletzt = -1, hoehe = 0;   // erste Höhe vom Observer (offsetHeight beim Laden erzwang eine ganze Neuberechnung)
    const setzen = () => {
      const h = handyMq.matches && !q.hidden && !q.classList.contains("breit") && hoehe > 0 ? Math.round(hoehe) + 7 : 0;
      if (h === zuletzt) return;
      zuletzt = h;
      document.documentElement.style.setProperty("--aufgabeh", h + "px");
    };
    new ResizeObserver(eintraege => {
      const e = eintraege[eintraege.length - 1];
      hoehe = e.borderBoxSize?.[0]?.blockSize ?? e.target.offsetHeight;
      setzen();
    }).observe(q);
    handyMq.addEventListener?.("change", setzen);
    setzen();
  })();
})();
