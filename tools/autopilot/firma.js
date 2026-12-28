window.__fa = {
  log: [],
  notiz(t){ this.log.push(`[Tag ${S.tag}] ${t}`); return t; },
  klick(el){ el.click(); },
  // Tempo: ohne Schülertyp immer 4×. Mit Schülertyp wie ein Kind: Einführung auf 1× (liest und klickt), danach 4× beim
  // Warten; hat das Spiel wegen eines neuen Engpasses auf 1× gebremst, erst wieder 4×, wenn das Kind darauf reagiert hat
  schnell(){
    if (!window.__schueler) return 4;
    if (typeof tutorialSchritt === "function" && tutorialSchritt()) return 1;
    const e = window.__erzweltEngpass?.engpass?.();
    return e && this.engBehandelt !== e.titel ? 1 : 4;
  },
  pin(art, id){ const k = document.querySelector(`#welt .pin[data-pin="${art}"][data-id="${id}"] .knopf`) || document.querySelector(`#welt .pin[data-pin="${art}"][data-id="${id}"]`);
    if (aktiveSeite !== "karte") seiteWechseln("karte"); if (k){ k.click(); return true; } blattFuellen(art, id); return true; },
  regler(n, box){ const r = [...(box || document.querySelector("#blatt")).querySelectorAll("input[type=range]")].find(e => e.offsetParent); if (!r) return false;
    r.value = n; r.dispatchEvent(new Event("input", {bubbles:true})); r.dispatchEvent(new Event("change", {bubbles:true})); return true; },
  zu(){ if (offenesBlatt) blattZu(); if (aktiveSeite !== "karte") seiteWechseln("karte"); document.querySelectorAll("#lupe .xzu").forEach(b => b.offsetParent && b.click()); },
  schritt(){
    if (!S.ende && tempo === 1 && this.schnell() === 4) tempoSetzen(4);
    /* Dialoge: Ereignis (erste Wahl = die verantwortungsvolle), Produkt entdeckt, Etappenende */
    const d = document.querySelector("#schleier:not([hidden]) #d-wahlen");
    if (d && d.offsetParent){
      const titel = document.querySelector("#schleier")?.innerText.replace(/\s+/g, " ").slice(0, 200);
      if (/Etappe \d · 720/.test(titel)){ return "ENDE " + titel; }
      const b = [...d.querySelectorAll("button")].find(b => !/Speichern|exportieren/.test(b.textContent));
      if (b){ this.notiz("Dialog: " + titel.slice(0, 120) + " → " + b.innerText.replace(/\s+/g, " ").slice(0, 60)); b.click(); return "dialog"; }
    }
    /* Expedition */
    const ex = document.querySelector(".expedition-fenster:not([hidden]) [data-nb='los']");
    if (ex && !ex.disabled){ ex.click(); return this.notiz("Schiff los"); }
    const ziel = document.querySelector(".expedition-karte:not([hidden]) .nb-ziel.empfohlen, .expedition-karte:not([hidden]) [data-nb-ziel]");
    if (ziel && !ziel.disabled){ ziel.click(); return "expedition wahl"; }
    if (S.nebel?.unterwegs){ if (tempo === 0) tempoSetzen(this.schnell()); return "warten"; }
    /* Einführung */
    const t = typeof tutorialSchritt === "function" ? tutorialSchritt() : null;
    if (t){
      const kauf = t.kauf?.(), crew = t.crew?.(), z = t.ziel?.();
      if (kauf){ if (!offenesBlatt || offenesBlatt.id !== kauf.id) this.pin(kauf.art, kauf.id);
        const b = [...document.querySelectorAll("#blatt button")].find(b => b.offsetParent && !b.disabled && /eröffnen|bauen|Hier bauen/i.test(b.textContent));
        if (b){ b.click(); this.zu(); return this.notiz("Tutorial: " + t.id + " gekauft"); } return "warten"; }
      if (crew){
        if (crew.tun === "vcrew"){ if (aktiveSeite !== "markt") seiteWechseln("markt"); this.regler(crew.n, document.querySelector("#seite") || document); this.zu(); return this.notiz("Tutorial: Verkauf " + crew.n); }
        const art = crew.tun === "crew" ? "mine" : crew.tun === "rcrew" ? "raff" : "fab";
        const id = art === "fab" ? S.fabriken[crew.ref].land : crew.ref;
        if (!offenesBlatt || offenesBlatt.id !== id) this.pin(art, id);
        this.regler(crew.n); this.zu(); return this.notiz("Tutorial: " + t.id + " → " + crew.n); }
      if (/^expedition:/.test(z || "")){ if (S.nebel?.unterwegs){ if (tempo === 0) tempoSetzen(this.schnell()); return "warten"; }
        const chip = document.querySelector(`.expedition-chip[data-region="${z.split(":")[1]}"]`); if (chip){ chip.click(); return this.notiz("Tutorial: Expedition " + z.split(":")[1]); } return "warten"; }
      /* Selbst verkaufen: erst den Markt öffnen, wenn Ware im Lager liegt (8.12.2026: der Autopilot wechselte sonst bei
         jedem Schritt Markt ↔ Karte, und bei 1× – 4× ist bis zum ersten Produkt gesperrt – wurde nie ein Tag fertig) */
      if ((z === "dock:markt" || t.id === "verkauf") && !(warenLager() > 0)){ if (aktiveSeite !== "karte") this.zu(); if (tempo === 0) tempoSetzen(this.schnell()); return "warten"; }
      if (z === "dock:markt" || t.id === "verkauf"){ if (aktiveSeite !== "markt") seiteWechseln("markt");
        const hv = document.querySelector('[data-tun="handverkauf"]:not([disabled])'); if (hv){ hv.click(); this.zu(); return this.notiz("selbst verkauft"); }
        this.zu(); if (tempo === 0) tempoSetzen(this.schnell()); return "warten"; }
      if (tempo === 0) tempoSetzen(this.schnell()); return "warten";
    }
    /* Wissen je nach Modus */
    const wz = window.__faW?.schritt(); if (wz) return wz;
    if (window.__faModus === "ignore"){ if (document.querySelector("#lupe:not([hidden])")) { this.zu(); return "zu"; } }
    else {
    /* Wissens-Quest abholen und Quiz */
    const hol = document.querySelector("[data-wissen-quest]");
    if (hol && hol.offsetParent){ hol.click(); return this.notiz("Wissen abgeholt " + hol.dataset.wissenQuest); }
    const qz = document.querySelector("#lupe:not([hidden]) [data-quiz]:not([disabled])");
    if (qz){ const seg = qz.dataset.quiz, r = __erzweltWissenQuiz.richtig[seg]; document.querySelector(`#lupe [data-quiz="${seg}"][data-nr="${r}"]`)?.click(); return this.notiz("Quiz " + seg); }
    if (document.querySelector("#lupe:not([hidden])") || aktiveSeite === "wissen"){ this.zu(); return "zu"; }
    }
    /* Engpass wie in der Blase */
    const e = window.__erzweltEngpass?.engpass?.();
    if (e && (!this.engZeit || performance.now() - this.engZeit > (window.__schueler?.engpassMs || 8000))){
      this.engZeit = performance.now(); this.engBehandelt = e.titel;
      this.notiz("Engpass: " + e.titel + " – " + e.text);
      if (e.ziel?.art === "seite"){ seiteWechseln("markt");
        const prod = fabrikProduktion(), n = Math.max(1, Math.ceil((prod + 2) / (STUECK_PRO_VERKAEUFER * perkMult("verkaufskraft"))));
        this.regler(n, document.querySelector("#seite") || document); this.zu(); return "verkauf " + n; }
      /* Minus-Falle: genau so viele umsetzen, wie der Hinweis sagt (8.12.2026; vorher halbierte der Autopilot die ganze Quelle),
         dann die Leute in der Quelle einsetzen, die sie braucht */
      if (e.umsetzen){ const k = e.umsetzenAnzahl || 1;
        this.pin("mine", e.ziel.id); const r = [...document.querySelectorAll("#blatt input[type=range]")].find(x => x.offsetParent);
        if (r){ const neu = Math.max(5, +r.value - k); this.regler(neu); this.zu();
          this.pin("mine", e.umsetzen); const r2 = [...document.querySelectorAll("#blatt input[type=range]")].find(x => x.offsetParent);
          if (r2) this.regler(Math.min(+r2.max || 99, +r2.value + k));
          this.zu(); return this.notiz("umsetzen: " + k + " von " + e.ziel.id + " nach " + e.umsetzen); } this.zu(); }
      if (e.ziel){ const art = e.ziel.art, id = e.ziel.id;
        if (art === "mine" && !S.minen[id]){ this.pin(art, id); const b = [...document.querySelectorAll("#blatt button")].find(b => b.offsetParent && !b.disabled && /eröffnen/i.test(b.textContent)); b?.click(); this.zu(); return this.notiz("neue Quelle " + id); }
        this.pin(art, id);
        const r = [...document.querySelector("#blatt").querySelectorAll("input[type=range]")].find(x => x.offsetParent);
        if (r && +r.value < +r.max){ const neu = Math.min(+r.max || 99, +r.value + (art === "fab" ? 12 : 8)); this.regler(neu); this.zu(); return this.notiz(art + " " + id + " → " + neu); }
        const aus = document.querySelector('#blatt [data-tun="ausbau"]:not([disabled])');
        if (aus){ aus.click(); this.zu(); return this.notiz("ausgebaut " + art + " " + id); }
        this.zu(); }
    }
    /* Wissens-Quests erledigen, wie die Aufgabenkarte es sagt */
    const q = window.__faModus === "ignore" ? null : window.__erzweltKnowledgeQuestFlow?.active?.();
    const qs = S.wissenQuestFlow || {};
    if (q === "lohn" && !qs.flags?.lohn){ const m = Object.keys(S.minen)[0]; this.pin("mine", m);
      const b = document.querySelector('#blatt input[data-tun="lohn"]'); if(b){b.value=+b.value<180?+b.value+5:175;b.dispatchEvent(new Event("input",{bubbles:true}));b.dispatchEvent(new Event("change",{bubbles:true}));} this.zu(); return this.notiz("Quest Lohn: " + (b?.value+" %")); }
    if (q === "markt" && !qs.flags?.markt){ document.querySelector("#dock button[data-seite=markt]")?.click(); setTimeout(() => this.zu(), 300); return this.notiz("Quest Markt: Markt geöffnet"); }
    if (q === "geologie" && (qs.geologieBesucht || []).length < 2){ const offen = [...document.querySelectorAll('#welt .pin[data-pin="mine"]')].filter(p => !p.classList.contains("im-nebel") && !(qs.geologieBesucht || []).includes(p.dataset.id));
      if (offen[0]){ (offen[0].querySelector(".knopf") || offen[0]).click(); this.zu(); return "quest geologie"; } }
    if (q === "ruf" && !qs.flags?.ruf){ document.querySelector("#dock button[data-seite=ziel]")?.click(); setTimeout(() => this.zu(), 300); return "quest ruf"; }
    const h = window.__erzweltWissenTeile?.hinweis?.();
    /* Zweites Produkt (Hinweis «Wachsen mit einem neuen Produkt»): E-Bike-Motor, Seltene Erden aus Mountain Pass */
    if ((this.zweit || (h && /neuen Produkt/.test(h[0]))) && !S.fabriken.some(f => f.produkt === "motor")){
      if (!this.zweit) this.notiz("Hinweis: neues Produkt");
      this.zweit = true;
      const offen = S.nebel ? (S.nebel.offen || []) : ["nordamerika"];   // Start per Code: kein Nebel
      if (!offen.includes("nordamerika")){
        if (!S.nebel?.unterwegs && S.kasse > (window.__erzweltNebel?.regionen?.nordamerika?.kosten ?? 35000) + 60000 && (!this.exZeit || performance.now() - this.exZeit > 10000)){ this.exZeit = performance.now(); if (aktiveSeite !== "karte") seiteWechseln("karte");
          const b = [...document.querySelectorAll("button")].find(b => b.offsetParent && /Nordamerika/.test(b.textContent) && /erkunden/i.test(b.textContent));
          if (b){ b.click(); return this.notiz("2. Produkt: Nordamerika erkunden"); } } }
      else if (!S.minen.mountainpass){ if (S.kasse > 380000 + 90000 + 60000){ this.pin("mine", "mountainpass"); const b = [...document.querySelectorAll("#blatt button")].find(b => b.offsetParent && !b.disabled && /eröffnen/i.test(b.textContent)); b?.click(); this.regler(15); this.zu(); return this.notiz("2. Produkt: Mountain Pass eröffnet"); } }
      else if (S.kasse > 90000){ blattFuellen("fab", "deutschland"); const d = document.querySelector("#blatt details.neue-linie"); if (d) d.open = true;
        const karte = [...document.querySelectorAll("#blatt .karte")].find(k => /E-Bike-Motor/.test(k.textContent) && /Hier bauen/.test(k.textContent));
        const b = karte && [...karte.querySelectorAll("button")].find(b => /Hier bauen/.test(b.textContent) && !b.disabled);
        if (b){ b.click(); this.zu(); return this.notiz("2. Produkt: Motorfabrik gebaut"); } this.zu(); }
    }
    const leer = S.fabriken.find(f => f.restbau === 0 && f.arbeiter === 0);
    if (leer){ blattFuellen("fab", leer.land); const i = S.fabriken.indexOf(leer);
      const r = document.querySelector(`#blatt .besetzung[data-i="${i}"] input[type=range]`) || [...document.querySelectorAll("#blatt input[type=range]")].filter(x => x.offsetParent).pop();
      if (r){ r.value = 14; r.dispatchEvent(new Event("input", {bubbles:true})); r.dispatchEvent(new Event("change", {bubbles:true})); } this.zu(); return this.notiz("Motorfabrik besetzt"); }
    if (h && /Lager voll/.test(h[0]) && (!this.hZeit || performance.now() - this.hZeit > 15000)){ this.hZeit = performance.now();
      const k = Object.keys(MATERIAL).find(k => h[0].startsWith(MATERIAL[k].name)), id = k && materialMine(k);
      if (id){ this.pin("mine", id); const r = [...document.querySelectorAll("#blatt input[type=range]")].find(x => x.offsetParent);
        if (r){ const neu = Math.max(5, Math.round(+r.value / 2)); this.regler(neu); this.zu(); return this.notiz("Hinweis " + h[0] + ": " + id + " → " + neu); } this.zu(); } }
    if (tempo !== this.schnell()) tempoSetzen(this.schnell());
    return "warten";
  }
};
