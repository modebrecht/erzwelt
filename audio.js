"use strict";
/* ============================================================
   AUDIO: Hintergrundmusik und Soundeffekte (SFX)

   Bereich «Audio» in den Einstellungen (im Spiel) und im Hauptmenü:
   - Hintergrundmusik: an/aus, Lautstärke, Lied, Wiedergabe:
     «Alle nacheinander» (Standard) oder «Ein Lied wiederholen».
     Gemerkt werden das Lied und die Stelle darin (auch nach dem Neuladen).
   - Soundtrack passend zur Epoche (Matty, 1.12.2026): Jede Zeit hat ihre
     Liste – zuerst drei eigene Lieder, danach Musik 1–3, dann von vorne.
     Steinzeit: Dorf, Ötzi, Feuer · Bronze-, Eisenzeit: Bronze, Eisen,
     Goldhandel (jede Epoche beginnt bei ihrem Lied) · Industrialisierung
     (Neuzeit): Industrie, Potosí, Goldküste · Firma (Gegenwart): Kobalt,
     Seltene Erden, Lithium, Konzern, Konflikt, Lithium heute, Römerstrassen. Beim Zeitsprung
     wechselt die Musik mit. Im Hauptmenü läuft die Liste der letzten Zeit.
   - Soundeffekte (SFX): an/aus (OPT.ton, Töne aus erfolg-feier.js),
     Lautstärke, dazu Vibration, wo das Gerät es kann.
   Alles steht in OPT und wird lokal gespeichert.

   Datenverkehr:
   - Beim Laden wird keine Musik angefordert. Der Player bekommt die Adresse
     erst beim Abspielen, und nur die des Lieds, das gerade läuft. Das nächste
     Lied wird erst geladen, wenn das aktuelle zu Ende ist.
   - Die Dateien tragen einen Prüfwert im Namen und werden ein Jahr im
     Browser behalten (vercel.json); ein zweiter Besuch lädt nichts neu.
   - Die Originale (OGG/Vorbis) werden unverändert ausgeliefert. Nur Browser
     ohne OGG (Safari vor 18.4) bekommen eine MP3-Ersatzdatei.
   - Ist die Seite im Hintergrund, pausiert die Musik.

   Lautstärke: iPads lassen die Lautstärke eines Audio-Elements nicht setzen.
   Dort läuft die Musik über Web Audio mit eigenem Lautstärkeregler.
   ============================================================ */
(function(){
  const VERSION = 1;
  if (typeof OPT === "undefined") return;

  const LIED = {
    "stein-dorf":{ogg:"audio/stein-dorf-01c099a7.ogg", mp3:"audio/stein-dorf-d7274cbd.mp3"},
    "stein-oetzi":{ogg:"audio/stein-oetzi-45b0f431.ogg", mp3:"audio/stein-oetzi-89434902.mp3"},
    "stein-feuer":{ogg:"audio/stein-feuer-9b4ca781.ogg", mp3:"audio/stein-feuer-d4284532.mp3"},
    "metall-bronze":{ogg:"audio/metall-bronze-343be266.ogg", mp3:"audio/metall-bronze-d0d91530.mp3"},
    "metall-eisen":{ogg:"audio/metall-eisen-b6875446.ogg", mp3:"audio/metall-eisen-43e47cbd.mp3"},
    "metall-gold":{ogg:"audio/metall-gold-2a006b40.ogg", mp3:"audio/metall-gold-fc729621.mp3"},
    "hightech-kobalt":{ogg:"audio/hightech-kobalt-a95a9a76.ogg", mp3:"audio/hightech-kobalt-0e0fda49.mp3"},
    "hightech-erden":{ogg:"audio/hightech-erden-c64a82ad.ogg", mp3:"audio/hightech-erden-0cabb8c4.mp3"},
    "hightech-lithium":{ogg:"audio/hightech-lithium-8195637e.ogg", mp3:"audio/hightech-lithium-6235c67b.mp3"},
    "neuzeit-industrie":{ogg:"audio/neuzeit-industrie-94441a80.ogg", mp3:"audio/neuzeit-industrie-22731f46.mp3"},
    "neuzeit-potosi":{ogg:"audio/neuzeit-potosi-de8a1834.ogg", mp3:"audio/neuzeit-potosi-8b1fb6cf.mp3"},
    "neuzeit-gold":{ogg:"audio/neuzeit-gold-a272191c.ogg", mp3:"audio/neuzeit-gold-fb099569.mp3"},
    "gegenwart-konzern":{ogg:"audio/gegenwart-konzern-8c437634.ogg", mp3:"audio/gegenwart-konzern-5ac5a7f0.mp3"},
    "gegenwart-konflikt":{ogg:"audio/gegenwart-konflikt-9c0b493d.ogg", mp3:"audio/gegenwart-konflikt-7d3ac6a1.mp3"},
    "gegenwart-lithium":{ogg:"audio/gegenwart-lithium-5ece93f2.ogg", mp3:"audio/gegenwart-lithium-6ab76717.mp3"},
    "roemer-strassen":{ogg:"audio/roemer-strassen-56fcaa2f.ogg", mp3:"audio/roemer-strassen-4c8b1acf.mp3"},
    "musik-1":{ogg:"audio/musik-1-aad43401.ogg", mp3:"audio/musik-1-45062946.mp3"},
    "musik-2":{ogg:"audio/musik-2-02f4f4e1.ogg", mp3:"audio/musik-2-5133313c.mp3"},
    "musik-3":{ogg:"audio/musik-3-35041a2c.ogg", mp3:"audio/musik-3-71ba292e.mp3"}
  };
  const KLASSIK = ["musik-1", "musik-2", "musik-3"];
  const LISTEN = {
    stein:["stein-dorf", "stein-oetzi", "stein-feuer", ...KLASSIK],
    metall:["metall-bronze", "metall-eisen", "metall-gold", ...KLASSIK],
    neuzeit:["neuzeit-industrie", "neuzeit-potosi", "neuzeit-gold", ...KLASSIK],
    hightech:["hightech-kobalt", "hightech-erden", "hightech-lithium", "gegenwart-konzern", "gegenwart-konflikt", "gegenwart-lithium", "roemer-strassen", ...KLASSIK]
  };
  // Welche Zeit läuft? Im Hauptmenü die zuletzt gespielte (gemerkt), sonst aus dem Spielstand.
  function imMenue(){ const m = document.getElementById("spielmenue"); return !!m && !m.hidden; }
  function zeitBereich(){
    if (imMenue()) return LISTEN[OPT.musikBereich] ? OPT.musikBereich : "stein";
    const z = typeof S !== "undefined" && S && S.siedlung;
    return z && z.aktiv && !z.fertig ? (z.epoche >= 4 ? "neuzeit" : z.epoche >= 2 ? "metall" : "stein") : "hightech";
  }
  function liste(){ return LISTEN[zeitBereich()]; }
  // Erstes Lied einer Zeit: Bronze- und Eisenzeit beginnen je bei ihrem Lied
  function startLied(){
    const b = zeitBereich(), z = typeof S !== "undefined" && S && S.siedlung;
    if (b === "metall" && z && !imMenue()) return LISTEN.metall[Math.max(0, Math.min(1, z.epoche - 2))];
    return LISTEN[b][0];
  }
  const naechstes = id => { const l = liste(), i = l.indexOf(id); return l[(i + 1) % l.length]; };
  const liedName = id => textVon("audio.lied." + id);

  /* ---------- Einstellungen mit Standardwerten ---------- */
  const ganz = (v, min, max, std) => Number.isInteger(v) && v >= min && v <= max ? v : std;
  OPT.musik = ganz(OPT.musik, 0, 1, 0);           // aus, bis jemand sie einschaltet
  if (typeof OPT.musikLied !== "string" || !LIED[OPT.musikLied]) OPT.musikLied = "";   // leer: erstes Lied der Zeit
  if (!LISTEN[OPT.musikBereich]) OPT.musikBereich = "stein";
  OPT.musikLaut = ganz(OPT.musikLaut, 0, 100, 40);
  OPT.musikFolge = ganz(OPT.musikFolge, 0, 1, 0);   // 0 = alle nacheinander (Standard), 1 = ein Lied wiederholen
  OPT.musikZeit = ganz(OPT.musikZeit, 0, 3600, 0);  // Stelle im Lied (Sekunden) – weiter, wo man aufgehört hat
  OPT.sfxLaut = ganz(OPT.sfxLaut, 0, 100, 100);
  // Lautstärke nach Gehör: halber Regler klingt etwa halb so laut
  const kurve = prozent => Math.pow(prozent / 100, 2);
  const speichern = () => { if (typeof optSpeichern === "function") optSpeichern(); };

  /* ---------- Player ---------- */
  let player = null, ac = null, regelung = null, geladen = "", status = "aus", wartet = false, imHintergrund = false;
  let format = null;
  function dateiformat(){
    if (format) return format;
    const probe = document.createElement("audio");
    format = probe.canPlayType && probe.canPlayType('audio/ogg; codecs="vorbis"') ? "ogg" : "mp3";
    return format;
  }
  // Kann das Gerät die Lautstärke des Elements setzen? (iPad: nein)
  function lautstaerkeSetzbar(el){
    try { el.volume = .5; const ok = Math.abs(el.volume - .5) < .01; el.volume = 1; return ok; }
    catch (e){ return false; }
  }
  function playerHolen(){
    if (player) return player;
    player = new Audio();
    player.preload = "none";
    player.loop = OPT.musikFolge === 1;
    player.addEventListener("playing", () => statusSetzen("spielt"));
    // Lied zu Ende (nur bei «alle nacheinander»): das nächste laden und spielen
    player.addEventListener("ended", () => {
      if (OPT.musikFolge === 1 || !OPT.musik) return;
      wahlSetzen(naechstes(OPT.musikLied));
      starten();
    });
    // Stelle merken (höchstens alle 5 s speichern)
    let gemerkt = 0;
    player.addEventListener("timeupdate", () => {
      const t = Math.floor(player.currentTime || 0);
      if (Math.abs(t - gemerkt) < 5) return;
      gemerkt = t; OPT.musikZeit = Math.min(3600, t); speichern();
    });
    player.addEventListener("waiting", () => statusSetzen("laedt"));
    player.addEventListener("error", () => { if (player.getAttribute("src")) statusSetzen("fehler"); });
    if (!lautstaerkeSetzbar(player)){
      const AC = window.AudioContext || window.webkitAudioContext;
      try {
        if (navigator.audioSession) navigator.audioSession.type = "playback";
        ac = new AC();
        regelung = ac.createGain();
        ac.createMediaElementSource(player).connect(regelung);
        regelung.connect(ac.destination);
      } catch (e){ ac = null; regelung = null; }
    }
    return player;
  }
  function lautSetzen(){
    if (!player) return;
    const v = kurve(OPT.musikLaut);
    if (regelung) regelung.gain.value = v;
    else player.volume = v;
  }
  // Startet die gewählte Fassung; muss aus einer Nutzeraktion heraus kommen.
  function starten(){
    if (!OPT.musik || imHintergrund) return;
    const p = playerHolen();
    if (ac && ac.state === "suspended") ac.resume().catch(() => {});
    // Gehört das gemerkte Lied nicht zu dieser Zeit, beginnt ihre Liste vorne
    if (!liste().includes(OPT.musikLied)) wahlSetzen(startLied());
    OPT.musikBereich = zeitBereich();
    if (geladen !== OPT.musikLied){
      p.pause();
      p.loop = OPT.musikFolge === 1;
      p.src = LIED[OPT.musikLied][dateiformat()];
      geladen = OPT.musikLied;
      // an der gemerkten Stelle weiter (z. B. nach dem Neuladen)
      const ab = OPT.musikZeit, lied = OPT.musikLied;
      if (ab > 0) p.addEventListener("loadedmetadata", () => { if (geladen === lied && Number.isFinite(p.duration) && ab < p.duration - 2) p.currentTime = ab; }, {once:true});
      statusSetzen("laedt");
    }
    lautSetzen();
    wartet = false;
    const versuch = p.play();
    if (versuch && versuch.catch) versuch.catch(e => {
      if (e && e.name === "NotAllowedError"){ wartet = true; statusSetzen("bereit"); }
      else if (e && e.name !== "AbortError") statusSetzen("fehler");
    });
  }
  function wahlSetzen(id){
    if (id !== OPT.musikLied) OPT.musikZeit = 0;   // neues Lied beginnt vorne
    OPT.musikLied = id;
    for (const b of document.querySelectorAll("[data-musik-wahl]")){
      const gewaehlt = b.dataset.musikWahl === id;
      b.classList.toggle("still", !gewaehlt);
      b.setAttribute("aria-checked", String(gewaehlt));
    }
    speichern();
  }
  function anhalten(){
    wartet = false;
    if (player) player.pause();
    statusSetzen("aus");
  }

  // Gespeicherte Musik setzt beim nächsten bewussten Tippen auf einen Knopf ein.
  function nutzerAktion(e){
    if (!OPT.musik || (player && !player.paused && !wartet)) return;
    if (!e.target.closest?.("button, [role=button], input, select, a")) return;
    starten();
  }
  document.addEventListener("click", nutzerAktion, true);
  document.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") nutzerAktion(e); }, true);

  // Im Hintergrund pausieren (spart Akku und Datenverkehr)
  document.addEventListener("visibilitychange", () => {
    imHintergrund = document.hidden;
    if (!player || !OPT.musik) return;
    if (imHintergrund) player.pause();
    else if (geladen) { const v = player.play(); if (v && v.catch) v.catch(() => { wartet = true; }); }
  });

  // Zeitsprung oder Spielstart: andere Zeit → deren erstes Lied (nur wenn Musik läuft)
  let letzteZeit = "", ausMenue = true;
  setInterval(() => {
    const z = typeof S !== "undefined" && S && S.siedlung;
    if (imMenue()){ ausMenue = true; return; }
    const jetzt = zeitBereich() + (zeitBereich() === "metall" && z ? z.epoche : "");
    if (jetzt === letzteZeit) return;
    const vorher = letzteZeit, vomMenue = ausMenue; letzteZeit = jetzt; ausMenue = false;
    OPT.musikBereich = zeitBereich();
    // aus dem Menü ins Spiel: das gemerkte Lied läuft weiter, wenn es zu dieser Zeit gehört; Zeitsprung: Lied der neuen Zeit
    const neu = vomMenue && liste().includes(OPT.musikLied) ? OPT.musikLied : startLied();
    if (vorher || vomMenue){
      if (OPT.musik && player && !player.paused){ if (neu !== OPT.musikLied){ wahlSetzen(neu); starten(); } }
      else wahlSetzen(neu);
    }
    const w = document.querySelector(".musik-wahl"); if (w){ w.innerHTML = wahlKnoepfe(); bereitMachen(); }
  }, 1500);

  /* ---------- Anzeige ---------- */
  function statusSetzen(neu){
    status = neu;
    const art = OPT.musik ? (neu === "spielt" ? (OPT.musikFolge === 1 ? "spielt-eins" : "spielt") : neu) : "aus";
    for (const el of document.querySelectorAll(".musik-status")){
      const id = liste().includes(OPT.musikLied) ? OPT.musikLied : startLied();
      el.textContent = textVon("audio.status." + art, {name:liedName(id), danach:liedName(naechstes(id))});
    }
  }
  const anAus = wert => textVon(wert ? "audio.an" : "audio.aus");
  // Knöpfe: die Liste der aktuellen Zeit in ihrer Reihenfolge
  function wahlKnoepfe(){
    const aktiv = liste().includes(OPT.musikLied) ? OPT.musikLied : startLied();
    return liste().map((id, k) => `<button type="button" role="radio" class="cta${id === aktiv ? "" : " still"}"
      data-musik-wahl="${id}" aria-checked="${id === aktiv}"><small>${k + 1}</small> ${liedName(id)}</button>`).join("");
  }
  // Der Bereich steht nur an einer Stelle zugleich (Einstellungen oder Hauptmenü).
  function bereich(){
    document.querySelectorAll(".audio-bereich").forEach(el => el.remove());
    const vib = window.__erzweltErfolgFeier?.kannVibrieren;
    const vibAn = vib && OPT.vib !== 0;
    return `<section class="karte audio-bereich" aria-labelledby="audio-titel">
      <h3 id="audio-titel">${textVon("audio.titel")}</h3>
      <h4>${textVon("audio.musikTitel")}</h4>
      ${regler("musik", textVon("audio.musik"), textVon("audio.musikHilfe"), 0, 1, 1, OPT.musik, anAus(OPT.musik))}
      ${regler("musikLaut", textVon("audio.musikLaut"), textVon("audio.musikLautHilfe"), 0, 100, 5, OPT.musikLaut, OPT.musikLaut + " %")}
      ${regler("musikFolge", textVon("audio.folge"), textVon("audio.folgeHilfe"), 0, 1, 1, OPT.musikFolge, textVon("audio.folge." + OPT.musikFolge))}
      <div class="reglerzeile">
        <div class="kopf"><b id="musik-wahl-titel">${textVon("audio.wahl")}</b></div>
        <div class="musik-wahl" role="radiogroup" aria-labelledby="musik-wahl-titel">${wahlKnoepfe()}</div>
        <small class="musik-status" aria-live="polite"></small>
      </div>
      <h4>${textVon("audio.sfxTitel")}</h4>
      ${regler("ton", textVon("audio.sfx"), textVon("audio.sfxHilfe"), 0, 1, 1, OPT.ton !== 0 ? 1 : 0, anAus(OPT.ton !== 0))}
      ${regler("sfxLaut", textVon("audio.sfxLaut"), textVon("audio.sfxLautHilfe"), 0, 100, 5, OPT.sfxLaut, OPT.sfxLaut + " %")}
      ${vib ? regler("vib", textVon("erfolgfeier.vibration"), textVon("audio.vibHilfe"), 0, 1, 1, vibAn ? 1 : 0, anAus(vibAn)) : ""}
    </section>`;
  }
  function bereitMachen(){
    if (player && !player.paused) statusSetzen("spielt");
    else if (!OPT.musik) statusSetzen("aus");
    else statusSetzen(status === "fehler" || status === "laedt" ? status : "bereit");
  }

  /* Nach einstFuellen: Bereich «Audio» vor «Intro erneut ansehen» (module/meldungen.js) */
  (window.__erzweltMeldungenTeile ||= {}).audio = function(){
    const ziel = document.querySelector('#einstinhalt [data-tun="intro-wiederholung"]');
    if (!ziel) return;
    ziel.insertAdjacentHTML("beforebegin", bereich());
    bereitMachen();
  };

  /* ---------- Bedienung ---------- */
  function wertSetzen(art, wert, anzeige){
    OPT[art] = wert;
    const el = document.getElementById("w-" + art);
    if (el) el.textContent = anzeige;
    const r = document.getElementById("r-" + art);
    if (r) r.style.setProperty("--p", (wert / (+r.max || 1) * 100).toFixed(1) + "%");
    speichern();
  }
  document.addEventListener("input", e => {
    const r = e.target.closest?.('[data-regler="musik"], [data-regler="musikLaut"], [data-regler="sfxLaut"], [data-regler="musikFolge"]');
    if (!r) return;
    const art = r.dataset.regler, wert = +r.value;
    if (art === "musik"){
      wertSetzen("musik", wert ? 1 : 0, anAus(wert));
      wert ? starten() : anhalten();
      bereitMachen();
    } else if (art === "musikFolge"){
      wertSetzen("musikFolge", wert ? 1 : 0, textVon("audio.folge." + (wert ? 1 : 0)));
      if (player) player.loop = OPT.musikFolge === 1;
      bereitMachen();
    } else if (art === "musikLaut"){
      wertSetzen("musikLaut", wert, wert + " %");
      lautSetzen();   // wirkt sofort, ohne Neustart
    } else {
      wertSetzen("sfxLaut", wert, wert + " %");
    }
  });
  // Nach dem Loslassen kurz anspielen, damit man die neue SFX-Lautstärke hört
  document.addEventListener("change", e => {
    if (e.target.closest?.('[data-regler="sfxLaut"]') && OPT.ton !== 0) window.__erzweltErfolgFeier?.kaufTon();
  });
  document.addEventListener("click", e => {
    const knopf = e.target.closest?.("[data-musik-wahl]");
    if (!knopf) return;
    const id = knopf.dataset.musikWahl;
    if (!LIED[id] || (id === OPT.musikLied && OPT.musik && player && !player.paused)) return;
    wahlSetzen(id);
    // Wer eine Musik antippt, will sie hören: Musik einschalten (Schalter mitziehen).
    if (!OPT.musik){
      const r = document.getElementById("r-musik");
      if (r) r.value = "1";
      wertSetzen("musik", 1, anAus(1));
    } else speichern();
    starten();
    bereitMachen();
  });

  const stil = document.createElement("style");
  stil.id = "erzwelt-audio-style";
  stil.textContent = `
    .audio-bereich{margin-top:14px}
    .audio-bereich h4{margin:14px 0 2px;font:800 var(--f2)/1.2 "Baloo 2",sans-serif;color:#a56d0c;letter-spacing:.01em}
    .audio-bereich h3 + h4{margin-top:6px}
    .musik-wahl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,calc(85px * var(--fs,1))),1fr));gap:8px;margin:6px 0 4px}
    .musik-wahl .cta{margin:0;min-width:0;min-height:44px;padding:6px 6px;font-size:var(--f1);line-height:1.15;white-space:normal;overflow-wrap:anywhere;flex-wrap:wrap;gap:3px 5px}
    .musik-wahl .cta small{display:block;font-size:.75em;opacity:.7}
    .spielmenue-audio{text-align:left}
    .spielmenue-audio .audio-bereich{margin:0;background:#faf3e4;color:#192f36;border-radius:16px;padding:14px 16px}
    .spielmenue-audio .audio-bereich h3{display:none}
    .spielmenue-audio .audio-bereich h4{margin-top:4px}
    .spielmenue-audio .audio-bereich h4 ~ h4{margin-top:16px}
    .spielmenue-audio .reglerzeile small{color:#394e52}
    #spielmenue .musik-wahl .cta.still{background:#fff;color:#192f36;border:1px solid #d8cbb0}`;
  document.head.append(stil);

  /* Hörprobe (22.12.2026, Premium-Liste Punkt 6): erzwelt.vercel.app/?hoerprobe=1 zeigt alle Lieder und Töne zum
     Anhören und Benoten – Matty hat den Ton nie gehört, ich kann nicht hören. Ohne den Parameter unsichtbar,
     ändert nichts am Spiel. */
  if (new URLSearchParams(location.search).has("hoerprobe")) addEventListener("load", () => {
    const feier = window.__erzweltErfolgFeier || {};
    const TOENE = ["knistern", "hacken", "baum", "bauen", "abbauen", "wasser", "jagd", "wild", "nuesse", "zuzug", "aufgabe",
      "warn", "wind", "fruehling", "vogel", "maeh", "pickel", "giessen", "klinge", "schritte", "horn", "tippen"];
    const box = document.createElement("section");
    box.id = "hoerprobe"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", textVon("hoerprobe.titel"));
    const knopf = (daten, name) => `<button type="button" ${daten}>${name}</button>`;
    box.innerHTML = `<h2>${textVon("hoerprobe.titel")}</h2><p>${textVon("hoerprobe.hinweis")}</p>
      <h3>${textVon("hoerprobe.toene")}</h3><div class="hp-knoepfe">${TOENE.map(a => knopf(`data-ton="${a}"`, a)).join("")}</div>
      <h3>${textVon("hoerprobe.feier")}</h3><div class="hp-knoepfe">${["feiern", "kaufTon", "verkaufTon"].map(f => knopf(`data-feier="${f}"`, f)).join("")}</div>
      <h3>${textVon("hoerprobe.musik")}</h3>${Object.entries(LIED).map(([id, q]) =>
        `<div class="hp-lied"><b>${id}</b><audio controls preload="none" src="${dateiformat() === "ogg" ? q.ogg : q.mp3}"></audio></div>`).join("")}
      <button type="button" class="cta" data-hp-zu>${textVon("hoerprobe.zu")}</button>`;
    const stilHp = document.createElement("style");
    stilHp.textContent = `#hoerprobe{position:fixed;inset:0;z-index:99999;overflow:auto;background:#f6f1e6;color:#1e2a30;padding:16px 16px 40px;font-family:"Baloo 2",sans-serif}
      #hoerprobe h3{margin:18px 0 8px}#hoerprobe .hp-knoepfe{display:flex;flex-wrap:wrap;gap:8px}
      #hoerprobe .hp-knoepfe button{min-height:44px;padding:0 14px;border-radius:12px;border:1px solid #d8cbb0;background:#fff;font:inherit;font-weight:700}
      #hoerprobe .hp-lied{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:6px 0}#hoerprobe .hp-lied b{min-width:150px}
      #hoerprobe [data-hp-zu]{margin-top:20px}`;
    document.head.append(stilHp); document.body.append(box);
    if (typeof OPT !== "undefined") OPT.ton = true;   // nur für diese Seite, damit die Töne spielen
    anhalten();
    box.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.ton) feier.dorfTon?.(b.dataset.ton);
      else if (b.dataset.feier) feier[b.dataset.feier]?.(false);
      else if ("hpZu" in b.dataset) box.remove();
    });
    // Nur ein Lied gleichzeitig
    box.addEventListener("play", e => { for (const a of box.querySelectorAll("audio")) if (a !== e.target) a.pause(); }, true);
  });

  window.__erzweltAudio = {version:VERSION, bereich, bereitMachen, starten, anhalten, sfxFaktor:() => kurve(OPT.sfxLaut),
    element:() => player, liste:() => liste(), zeitBereich,
    zustand:() => ({status, wartet, format:dateiformat(), geladen, laeuft:!!player && !player.paused,
      quelle:player?.getAttribute("src") || null, webAudio:!!regelung})};
})();
