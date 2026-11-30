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

  /* ---------- Geräusche im Dorf (Steinzeit/Bronzezeit, 2D und 3D) ----------
     Alles synthetisch (Rauschen + Oszillatoren), kurz und leise. Folgt «Ton an/aus» und dem Regler «Effekte».
     Arten: knistern, hacken, baum, bauen, abbauen, wasser, jagd, wild, nuesse, zuzug, aufgabe, warn, wind,
     fruehling, vogel, maeh, pickel, giessen, klinge, schritte, horn, tippen */
  let rauschen = null;
  function rauschPuffer(a){
    if (rauschen) return rauschen;
    const n = Math.floor(a.sampleRate * .5), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return (rauschen = b);
  }
  const DORF_LAUT = {knistern:.8, hacken:1.4, baum:1.2, bauen:1.2, abbauen:1, wasser:1, jagd:1.2, wild:1, nuesse:1, wind:1, pickel:.9, giessen:1, klinge:1, schritte:1, tippen:.7};
  function dorfTon(art, laut = 1){
    if (!tonAn()) return;
    if (art === "aufgabe"){ erfolgTon(false); vibrieren(22); return; }
    if (art === "zuzug"){ spielen([[523.25, 0, .22], [659.25, .11, .22], [783.99, .22, .42]], .1, WARM); return; }
    if (art === "warn"){ spielen([[329.63, 0, .2], [261.63, .16, .32]], .1, [["triangle", 1, 1]]); return; }
    if (art === "horn"){ spielen([[293.66, 0, .35], [392, .3, .5]], .08, [["sawtooth", 1, .25], ["sine", 1, 1]]); return; }
    const a = audio();
    if (!a || a.state !== "running") return;
    const t0 = a.currentTime + 0.01, out = a.createGain();
    out.gain.value = laut * (DORF_LAUT[art] || 1) * (window.__erzweltAudio ? window.__erzweltAudio.sfxFaktor() : 1);
    out.connect(a.destination);
    // Gefiltertes Rauschen mit Hülle; f1: Filter gleitet bis dahin
    const rausch = (typ, f0, q, spitze, dauer, start = 0, an = .004, f1 = 0) => {
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = t0 + start;
      s.buffer = rauschPuffer(a); s.loop = dauer > .45; f.type = typ; f.Q.value = q;
      f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dauer);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(spitze, t + an); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
      s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .4); s.stop(t + dauer + .05);
    };
    // Ton mit Tonhöhen-Gleiten
    const ton = (welle, f0, f1, spitze, dauer, start = 0, an = .004) => {
      const o = a.createOscillator(), g = a.createGain(), t = t0 + start;
      o.type = welle; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dauer * .8);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(spitze, t + an); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dauer + .05);
    };
    const vogel = (st, h) => { for (const [s0, f0, f1] of [[0, 2600, 3500], [.13, 2800, 3700], [.32, 3000, 2400]]) ton("sine", f0 * h, f1 * h, .035, .08, st + s0, .01); };
    const r = Math.random;
    switch (art){
      case "knistern": rausch("bandpass", 1800 + r() * 2600, 3, .035 + r() * .04, .025 + r() * .035); break;
      case "hacken":   // Steinbeil ins Holz: dumpfer Schlag + kurzes «Tock»
        rausch("lowpass", 900, .7, .16, .07); ton("sine", 160, 70, .2, .12); rausch("bandpass", 1300 + r() * 300, 4, .09, .04); break;
      case "baum":     // Baum ächzt, kracht, schlägt auf
        { const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
          o.type = "sawtooth"; o.frequency.setValueAtTime(95, t0); o.frequency.linearRampToValueAtTime(62, t0 + .5);
          f.type = "lowpass"; f.frequency.value = 420; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(.05, t0 + .2); g.gain.exponentialRampToValueAtTime(0.0001, t0 + .55);
          o.connect(f); f.connect(g); g.connect(out); o.start(t0); o.stop(t0 + .6); }
        for (const k of [.42, .5, .57, .66]) rausch("bandpass", 2400 + r() * 1600, 2, .07, .03, k);
        rausch("lowpass", 1400, .6, .22, .75, .48, .01, 250); ton("sine", 85, 38, .3, .35, .52); break;
      case "bauen":    // drei Hammerschläge auf Holz
        for (const k of [0, .17, .34]){ ton("sine", 440 - k * 120, 300, .16, .07, k); rausch("bandpass", 1600, 3, .1, .04, k); } break;
      case "abbauen":
        for (const k of [0, .2]){ ton("sine", 300, 200, .14, .09, k); rausch("lowpass", 700, .7, .1, .1, k); } rausch("lowpass", 900, .6, .12, .4, .38, .01, 200); break;
      case "wasser":   // Plopp + Spritzer
        ton("sine", 950, 280, .12, .13); rausch("bandpass", 2200, 1, .04, .18, .03); ton("sine", 1300, 500, .05, .08, .12); break;
      case "jagd":     // Bogensehne, Pfeil, Treffer
        ton("triangle", 210, 170, .14, .28); rausch("highpass", 2500, .7, .035, .16, .02, .03, 6000); ton("sine", 130, 60, .2, .12, .2); rausch("lowpass", 600, .7, .1, .08, .2); break;
      case "wild":     // Rascheln im Unterholz
        rausch("bandpass", 1100, .8, .05, .45, 0, .12, 1800); rausch("bandpass", 1500, .8, .04, .3, .4, .08); break;
      case "nuesse":   // Nüsse klappern in den Korb
        for (let k = 0; k < 6; k++) rausch("bandpass", 2500 + r() * 1800, 6, .06 + r() * .04, .025, k * .06 + r() * .04); break;
      case "wind":     // Winterwind
        rausch("bandpass", 300, .9, .08, 2.6, 0, .9, 900); rausch("bandpass", 700, 1.5, .03, 2, .6, .7, 350); break;
      case "fruehling": vogel(0, 1); vogel(.55, 1.15); vogel(1.2, .9); break;
      case "vogel": vogel(0, .9 + r() * .25); break;
      case "maeh":
        { const o = a.createOscillator(), lfo = a.createOscillator(), tiefe = a.createGain(), f = a.createBiquadFilter(), g = a.createGain();
          o.type = "sawtooth"; o.frequency.value = 300 + r() * 60; lfo.frequency.value = 7; tiefe.gain.value = 22;
          lfo.connect(tiefe); tiefe.connect(o.frequency); f.type = "lowpass"; f.frequency.value = 1300;
          g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(.05, t0 + .06); g.gain.exponentialRampToValueAtTime(0.0001, t0 + .5);
          o.connect(f); f.connect(g); g.connect(out); o.start(t0); lfo.start(t0); o.stop(t0 + .55); lfo.stop(t0 + .55); } break;
      case "pickel":   // Steinhammer auf Fels: hartes Klicken mit Klang
        for (const k of [0, .28]){ ton("sine", 2100, 2050, .06 - k * .08, .2, k, .002); ton("sine", 3350, 3300, .03, .14, k, .002); rausch("highpass", 3000, .7, .07, .04, k); } break;
      case "giessen":  // Bronze in die Form: Zischen und Klingen
        rausch("highpass", 3500, .7, .06, 1.1, 0, .03, 7000); ton("sine", 1480, 1470, .05, .6, .05); ton("sine", 2230, 2220, .025, .4, .05); break;
      case "klinge":   // neues Werkzeug: Schleifen + heller Klang
        rausch("bandpass", 3000, 2, .05, .25, 0, .08, 5000); ton("sine", 1760, 1760, .06, .7, .22); ton("sine", 2640, 2640, .03, .5, .22); break;
      case "schritte": for (let k = 0; k < 4; k++) rausch("lowpass", 500, .7, .09, .07, k * .22); break;
      case "tippen": ton("sine", 720, 640, .05, .05); rausch("bandpass", 2600, 2, .02, .02); break;
    }
  }
  window.__erzweltErfolgFeier = {version:VERSION, feiern, kaufTon, verkaufTon, dorfTon, kannVibrieren, tonStatus: () => ctx ? ctx.state : textVon("erfolgfeier.kein-ton-bisher")};
})();
