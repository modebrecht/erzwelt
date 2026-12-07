/* Autopilot für das Dorf: eine Aktion pro Aufruf, wie eine aufmerksame Schülerin. */
/* Folgt Aufgabe und Zeigern, reagiert auf rote Engpass-Marken, beantwortet Fragen (meist richtig). */
/* Schülertyp (lauf.mjs --schueler): window.__schueler = {falsch, notfallMs, holzAnteil}; ohne: wie bisher. */
window.__auto = {
  log: [],
  notiz(t){ this.log.push(`[${S.siedlung?.epoche}|${Math.round(S.siedlung?.jahr || 0)}s] ${t}`); return t; },
  bauen(liste){
    const A = __erzweltSiedlung;
    A.tun("bau-zeigen", liste.join(","));
    const b = [...document.querySelectorAll('#siedlung .sd-bau')].find(b => liste.includes(b.dataset.wert) && !b.disabled);
    if (!b){ A.tun("abwaehlen"); return ""; }
    b.click(); return "gebaut " + b.dataset.wert;
  },
  faellen(n = 2){
    const A = __erzweltSiedlung, z = S.siedlung;
    if (z.liste.length >= n) return "";
    const f = [...document.querySelectorAll('#siedlung .sd-feld.kann')].map(e => +e.dataset.i).filter(i => "wd".includes(z.typ[i]) && !z.liste.includes(i));
    if (!f.length) return "";
    A.feldTippen(f[0]); A.tun("abwaehlen"); return "fällen " + f[0];
  },
  schritt(){
    const A = __erzweltSiedlung, z = S.siedlung;
    if (!z || document.getElementById("siedlung")?.hidden) return "kein Dorf";
    const f = __sp.fenster(); if (f) return this.notiz(f);
    /* Fragen vor dem Zeitsprung: Antwort a ist richtig (die Reihenfolge ist gemischt) */
    const weiter = document.querySelector('#siedlung [data-sd-tun="frage-weiter"]');
    if (weiter){ weiter.click(); return "frage weiter"; }
    const antw = [...document.querySelectorAll('#siedlung [data-sd-tun="antwort"]:not([disabled])')];
    if (antw.length){ const P = window.__schueler || {}, frageText = document.querySelector('#siedlung .sd-zeitsprung')?.innerText?.slice(0, 80) || "";
      this.falschGegeben ||= new Set();
      const falsch = antw.filter(b => b.dataset.wert !== "a");
      // Schülertyp: beim ersten Versuch manchmal daneben (danach liest das Kind den Hinweis und trifft)
      if (P.falsch && falsch.length && !this.falschGegeben.has(frageText) && Math.random() < P.falsch){ this.falschGegeben.add(frageText); this.fehler = (this.fehler || 0) + 1;
        falsch[Math.floor(Math.random() * falsch.length)].click(); return this.notiz("Frage falsch beantwortet"); }
      this.falschGegeben.add(frageText);
      const b = antw.find(b => b.dataset.wert === "a") || antw[0]; this.notiz("Frage: " + document.querySelector('#siedlung .sd-frage, #siedlung [class*=frage] h2')?.textContent?.slice(0, 60)); b.click(); return "antwort"; }
    /* Kapitel offen: richtige Antwort (wie nach dem Lesen) */
    const gs = document.querySelector('#lupe:not([hidden]) [data-gs-antwort]:not([disabled])');
    if (gs){ const id = gs.dataset.gsAntwort, r = __erzweltGeschichte.richtig[id];
      document.querySelector(`#lupe [data-gs-antwort="${id}"][data-nr="${r}"]`).click(); return this.notiz("Kapitel " + id + " beantwortet"); }
    const kauf = [...document.querySelectorAll('#lupe:not([hidden]) button')].find(b => b.offsetParent && !b.disabled && /Öffnen für/.test(b.textContent));
    if (kauf){ kauf.click(); return this.notiz("Kapitel gekauft: " + kauf.textContent.trim()); }
    if (document.querySelector('#lupe:not([hidden]) .quiz-karte.geloest')){ document.querySelector('#lupe .xzu')?.click(); return "kapitel zu"; }
    /* Zeitsprung: Animation abwarten, dann auf der Kapitelkarte «Starten» */
    const zs = [...document.querySelectorAll('[class*=zeitsprung], [class*=zeitreise]')].find(e => e.offsetParent);
    if (zs){ const los = [...zs.querySelectorAll('button')].find(b => b.offsetParent && !b.disabled && (b.classList.contains("sd-knopf") || /Starten|Weiter|Los/.test(b.textContent)));
      if (los){ this.notiz("Zeitsprung-Karte: " + zs.innerText.replace(/\s+/g, " ").slice(0, 160)); los.click(); return "zeitsprung " + los.textContent.trim(); }
      return "warten"; }
    /* Knopf in der Aufgabe (Beil, Kapitel, Zeitsprung, Garn verkaufen …) */
    const k = document.querySelector('#siedlung .sd-aufgabe .sd-knopf:not([disabled])');
    if (k){ const t = k.textContent.trim().slice(0, 40); k.click(); return this.notiz("Aufgabe-Knopf: " + t); }
    /* Engpässe wie eine Schülerin, die die roten Marken sieht */
    const p = A.personal();
    const P = window.__schueler || {};
    const jetzt = performance.now(), frei = !this.bauZeit || jetzt - this.bauZeit > (P.notfallMs || 25000);
    // Reagiert auf die gelbe oder rote Marke (seit 7.12.2026 gelb nach Zeit: «reicht keine 45 s mehr»), sonst erst bei fast leer
    const marken = A.engpaesse?.() || {};
    if (frei && (marken.wasser || z.wasser < 5) && z.holz >= 24){ this.bauZeit = jetzt; const r = this.bauen(["brunnen"]); if (r) return this.notiz(r + " (Wasser " + Math.round(z.wasser) + ")"); }
    if (frei && (marken.nahrung?.stufe === "rot" || marken.nahrung?.art === "nahrung-knapp" || z.nahrung < 3) && z.holz >= 24){ this.bauZeit = jetzt; const r = this.bauen(A.bauListe().includes("feld") ? ["feld", "stall"] : ["jaeger"]); if (r) return this.notiz(r + " (Nahrung " + Math.round(z.nahrung) + ")"); }
    /* Zeiger der Aufgabe */
    const zg = A.zeiger();
    const sicht = new Set(A.sicht());
    for (const i of zg.felder || []){
      { const hs = A.zustand3d().haendler; if (window.__haendlerIgnorieren && hs?.da && i === hs.stand) continue; }
      const g = z.geb[i];
      if (!sicht.has(i)){ A.feldTippen(i); const kb = document.querySelector('#siedlung .sd-panel [data-sd-tun="kundschafter"]:not([disabled])');
        if (kb){ kb.click(); A.tun("abwaehlen"); return this.notiz("Kundschafter los"); } A.tun("abwaehlen"); continue; }
      if ("wd".includes(z.typ[i]) && !g){ if (!z.liste.includes(i)){ A.feldTippen(i); A.tun("abwaehlen"); return "zeiger: fällen " + i; } continue; }
      A.feldTippen(i);
      if (g){ const u = document.querySelector('#siedlung .sd-panel [data-sd-tun="upg"]:not([disabled])');
        if (u){ u.click(); A.tun("abwaehlen"); return this.notiz("verbessert " + g + " " + u.dataset.wert); }
        const sonst = document.querySelector('#siedlung .sd-panel .sd-knopf:not([disabled]):not(.zweit)');
        if (sonst && !/abbauen|Abbauen/.test(sonst.textContent)){ const t = sonst.textContent.trim().slice(0, 30); sonst.click(); A.tun("abwaehlen"); return this.notiz("panel " + g + ": " + t); }
        A.tun("abwaehlen"); continue; }
      const zielBau = [...(zg.bau || []), ...(A.zeiger().bau || [])];
      const b = [...document.querySelectorAll('#siedlung .sd-bau')].find(b => zielBau.includes(b.dataset.wert) && !b.disabled);
      if (b){ b.click(); return this.notiz("zeiger: gebaut " + b.dataset.wert); }
      const pk = [...document.querySelectorAll('#siedlung .sd-panel .sd-knopf:not([disabled]):not(.zweit)')].find(b => !/bbauen|Abbrechen|Leeren/.test(b.textContent) && b.dataset.sdTun !== "kundschafter" && b.dataset.sdTun !== "faellen");
      if (pk){ const t = pk.textContent.trim().slice(0, 30); pk.click(); A.tun("abwaehlen"); return this.notiz("panel: " + t); }
      const kunde = document.querySelector('#siedlung .sd-panel [data-sd-tun="kundschafter"]:not([disabled])');
      if (kunde){ kunde.click(); A.tun("abwaehlen"); return this.notiz("Kundschafter"); }
      A.tun("abwaehlen");
    }
    /* Holz nachschieben */
    const cap = +((document.querySelector('#siedlung .sd-werte .sd-holz')?.textContent || "").split("/")[1]) || 60;
    if (z.holz < (P.holzAnteil ?? 0.6) * cap){ const r = this.faellen(2); if (r) return r; }
    return "warten";
  }
};
