"use strict";
/* Erfolg feiern: Ist eine Aufgabe erledigt (Tutorial-Schritt oder
   Wissens-Quest), gibt es einen kurzen Erfolgston und Funken.
   - Ton: kurz und leise, mit Web Audio erzeugt (keine Datei). In den
     Einstellungen unter «Audio» → «Soundeffekte (SFX)» abschaltbar, mit
     eigener Lautstärke (audio.js).
   - Kaufen und selbst verkaufen haben je einen eigenen, kurzen Ton.
     (Der tägliche Verkauf durch das Team bleibt still – sonst klingelt es
     ständig.)
   - Vibration (Android): kurz bei Kauf, Verkauf und Erfolg. In den
     Einstellungen unter «Vibration» abschaltbar.
   - Funken: nutzt die bestehende Funken-Ebene; «Animationen: aus» schaltet
     sie ab.
   Nur Rückmeldung: keine Änderung an Spielstand oder Wirtschaft. */
(function(){
  const VERSION = 1;
  if (typeof OPT !== "undefined" && OPT.ton === undefined) OPT.ton = 1;
  if (typeof OPT !== "undefined" && OPT.vib === undefined) OPT.vib = 1;
  const tonAn = () => typeof OPT === "undefined" || OPT.ton !== 0;
  const kannVibrieren = typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
  const vibAn = () => kannVibrieren && (typeof OPT === "undefined" || OPT.vib !== 0);
  function vibrieren(muster){
    if (!vibAn()) return;
    try { navigator.vibrate(muster); } catch (e){}
  }

  /* ---------- Ton ---------- */
  let ctx = null;
  function audio(){
    if (!ctx){
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e){ return null; }
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }
  // Handys geben Ton erst nach einer Berührung frei – darum beim ersten Tippen vorbereiten.
  document.addEventListener("pointerdown", () => { if (tonAn()) audio(); }, {capture:true, passive:true});

  /* Kurze Tonfolge: noten = [[Frequenz, Start (s), Dauer (s)], …] */
  function spielen(noten, laut, klang){
    if (!tonAn()) return;
    const a = audio();
    if (!a) return;
    const t0 = a.currentTime + 0.02;
    const master = a.createGain();
    master.gain.value = laut * (window.__erzweltAudio ? window.__erzweltAudio.sfxFaktor() : 1);
    master.connect(a.destination);
    for (const [f, start, dauer] of noten){
      const s = t0 + start;
      for (const [typ, faktor, l] of klang){
        const o = a.createOscillator(), g = a.createGain();
        o.type = typ;
        o.frequency.value = f * faktor;
        g.gain.setValueAtTime(0.0001, s);
        g.gain.exponentialRampToValueAtTime(l, s + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, s + dauer);
        o.connect(g); g.connect(master);
        o.start(s); o.stop(s + dauer + 0.05);
      }
    }
  }
  const WARM = [["triangle", 1, 1], ["sine", 2, 0.25]];
  const HELL = [["sine", 1, 1], ["sine", 2.76, 0.18]];
  function erfolgTon(gross){
    spielen(gross
      ? [[523.25, 0, .32], [659.25, .1, .32], [783.99, .2, .32], [1046.5, .3, .7]]
      : [[783.99, 0, .32], [1174.66, .09, .32]], 0.16, WARM);
  }
  // Kaufen: kurzes, tiefes «Plopp-plopp»
  const kaufTon = () => spielen([[392, 0, .12], [523.25, .07, .16]], 0.12, WARM);
  // Selbst verkaufen: helles Münz-«Kling-kling»
  const verkaufTon = () => spielen([[1318.5, 0, .22], [1975.5, .08, .3]], 0.09, HELL);

  /* ---------- Funken ---------- */
  function feierFunken(gross){
    if (typeof funken !== "function") return;
    const quelle = document.getElementById("tutorial-lernfeedback")
      || (!document.getElementById("quest")?.hidden && document.getElementById("quest"));
    let x = innerWidth / 2, y = Math.min(innerHeight * 0.25, 180);
    if (quelle){
      const r = quelle.getBoundingClientRect();
      if (r.width && r.height){ x = r.left + r.width / 2; y = r.top + r.height / 2; }
    }
    const farben = ["#f5b73d", "#ffe9a8", "#2fbe7e", "#6fb8e0", "#fff"];
    funken(x, y, farben, gross ? 34 : 22);
    if (gross){
      setTimeout(() => funken(innerWidth * 0.25, y + 40, farben, 22), 180);
      setTimeout(() => funken(innerWidth * 0.75, y + 40, farben, 22), 320);
    }
  }

  function feiern(gross){
    erfolgTon(gross);
    vibrieren(gross ? [30, 60, 30, 60, 80] : 22);
    requestAnimationFrame(() => feierFunken(gross));
  }

  /* ---------- Auslöser: Tutorial-Schritt erledigt ---------- */
  /* Nach tutorialPruefen (module/einfuehrung.js) */
  (window.__erzweltEinfuehrungTeile ||= {}).feiern = feiern;

  /* ---------- Auslöser: Kaufen und selbst verkaufen ---------- */
  let vorAus = 0, vorEin = 0;
  document.addEventListener("click", e => {
    if (!e.target.closest?.("[data-tun]")) return;
    vorAus = S.ausgegeben; vorEin = S.eingenommen;
  }, true);
  document.addEventListener("click", e => {
    const knopf = e.target.closest?.("[data-tun]");
    if (!knopf) return;
    if (knopf.dataset.tun === "handverkauf" && S.eingenommen > vorEin){ verkaufTon(); vibrieren([12, 40, 12]); }
    else if (S.ausgegeben > vorAus){ kaufTon(); vibrieren(14); }
  });

  /* ---------- Auslöser: Wissens-Quest abgeschlossen ---------- */
  /* Neues Wissen feiern: Zählung nach jedem Zeichnen der Aufgabenkarte (module/quest.js) */
  (window.__erzweltQuestTeile ||= {}).wissenFeiern = () => feiern(false);

  /* ---------- Regler «Soundeffekte» und «Vibration» ---------- */
  /* Die Regler stehen im Bereich «Audio» (audio.js); hier nur ihre Wirkung. */
  document.addEventListener("input", e => {
    const r = e.target.closest?.('[data-regler="ton"], [data-regler="vib"]');
    if (!r) return;
    const art = r.dataset.regler;
    OPT[art] = +r.value;
    const anzeige = document.getElementById("w-" + art);
    if (anzeige) anzeige.textContent = textVon(OPT[art] ? "audio.an" : "audio.aus");
    if (typeof optSpeichern === "function") optSpeichern();
    // kurz anspielen, damit man hört bzw. spürt, wie es ist
    if (art === "ton" && OPT.ton) erfolgTon(false);
    if (art === "vib" && OPT.vib) vibrieren(22);
  });

  /* Geräusche im Dorf (3D): Feuer knistert, Beil schlägt, Vögel, Schafe – leise, folgen Ton an/aus und dem Regler «Effekte» */
  let rauschen = null;
  function rauschPuffer(a){
    if (rauschen) return rauschen;
    const n = Math.floor(a.sampleRate * .5), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return (rauschen = b);
  }
  function huelle(a, t0, spitze, an, dauer){ const g = a.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(spitze, t0 + an); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer); return g; }
  function dorfTon(art, laut = 1){
    if (!tonAn()) return;
    const a = audio();
    if (!a || a.state !== "running") return;
    const t0 = a.currentTime + 0.01, out = a.createGain();
    out.gain.value = laut * (window.__erzweltAudio ? window.__erzweltAudio.sfxFaktor() : 1);
    out.connect(a.destination);
    const rausch = (typ, freq, q, spitze, dauer) => { const s = a.createBufferSource(); s.buffer = rauschPuffer(a); const f = a.createBiquadFilter(); f.type = typ; f.frequency.value = freq; f.Q.value = q;
      const g = huelle(a, t0, spitze, .004, dauer); s.connect(f); f.connect(g); g.connect(out); s.start(t0, Math.random() * .4, dauer + .02); };
    if (art === "knistern") rausch("bandpass", 1800 + Math.random() * 2600, 3, .035 + Math.random() * .04, .025 + Math.random() * .035);
    else if (art === "hacken"){
      rausch("lowpass", 900, .7, .16, .07);
      const o = a.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(150, t0); o.frequency.exponentialRampToValueAtTime(70, t0 + .1);
      const g = huelle(a, t0, .18, .003, .12); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + .15);
    } else if (art === "vogel"){
      for (const [s0, f0, f1] of [[0, 2600, 3500], [.13, 2800, 3700], [.32, 3000, 2400]]){
        const o = a.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(f0, t0 + s0); o.frequency.exponentialRampToValueAtTime(f1, t0 + s0 + .07);
        const g = a.createGain(); g.gain.setValueAtTime(0.0001, t0 + s0); g.gain.exponentialRampToValueAtTime(.035, t0 + s0 + .01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + s0 + .08);
        o.connect(g); g.connect(out); o.start(t0 + s0); o.stop(t0 + s0 + .1); }
    } else if (art === "maeh"){
      const o = a.createOscillator(), lfo = a.createOscillator(), tiefe = a.createGain(), f = a.createBiquadFilter();
      o.type = "sawtooth"; o.frequency.value = 300 + Math.random() * 60; lfo.frequency.value = 7; tiefe.gain.value = 22;
      lfo.connect(tiefe); tiefe.connect(o.frequency); f.type = "lowpass"; f.frequency.value = 1300;
      const g = huelle(a, t0, .05, .06, .5); o.connect(f); f.connect(g); g.connect(out);
      o.start(t0); lfo.start(t0); o.stop(t0 + .55); lfo.stop(t0 + .55);
    }
  }
  window.__erzweltErfolgFeier = {version:VERSION, feiern, kaufTon, verkaufTon, dorfTon, kannVibrieren, tonStatus: () => ctx ? ctx.state : textVon("erfolgfeier.kein-ton-bisher")};
})();
