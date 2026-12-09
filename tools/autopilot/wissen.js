/* Wissen-Strategie für den Firmen-Autopiloten: window.__faModus = "ignore" | "halb" | "voll" */
window.__faW = {
  log: [],
  notiz(t){ this.log.push(`[Tag ${S.tag}] ${t}`); return t; },
  // Wie eine Schülerin, die liest, was die Verbesserung «jetzt» bringt: kaufen, wenn das Geld in höchstens 12 Monaten zurück ist
  jetzt(perk){ return window.__erzweltPerkJetzt?.wirkungJetzt(perk).text || ""; },
  /* Wie eine gute Spielerin (8.12.2026): nie kaufen, solange das laufende Geschäft im Minus ist (Schwer ging so pleite);
     sonst «max» alles, «voll»/«halb» nur, was in 12 Monaten zurück ist */
  imMinus(){ const mb = S.monatsBilanz; return !!mb && mb.letzt !== null && mb.letzt !== undefined && mb.letzt < 0; },
  lohnt(perk){ if (this.imMinus()) return false; if (window.__faModus === "max") return true; const t = this.jetzt(perk), m = t.replace(/einem Monat/i, "1 Monaten").match(/nach etwa (\d+) Monaten/i); return !!m && +m[1] <= 12 && !/Achtung/.test(t); },
  quizFelder(){ const alle = WISSEN.map(s => s.id).filter(id => __erzweltWissenQuiz.richtig[id]); return (window.__faModus === "halb") ? alle.slice(0, Math.ceil(alle.length / 2)) : alle; },
  forschung(){
    const PE = window.__erzweltProduktentwicklung; if (!PE || !PE.offen()) return "";
    const d = S.produktForschung || {};
    const prods = [...new Set(S.fabriken.filter(f => f.restbau === 0).map(f => f.produkt))].filter(p => PE.stufe(p) < 5);
    const zielOk = d.ziel && prods.includes(d.ziel);
    if (d.forscher && zielOk) return "";
    if (!prods.length) return "";
    if (aktiveSeite !== "wissen") seiteWechseln("wissen");
    const reiter = document.querySelector('[data-pe-reiter="forschung"]');
    if (reiter && !reiter.classList.contains("aktiv")){ reiter.click(); return "pe reiter"; }
    if (!d.forscher){ const b = document.querySelector('[data-pe-einstellen="experte"]'); if (b){ b.click(); return this.notiz("Forschung: Experte eingestellt"); } }
    if (!zielOk){ const p = prods.sort((a, b) => PE.stufe(a) - PE.stufe(b))[0], b = document.querySelector(`[data-pe-ziel="${p}"]`);
      if (b){ b.click(); return this.notiz("Forschungsziel " + p + " (Stufe " + PE.stufe(p) + ")"); } }
    return "";
  },
  schritt(){
    const m = window.__faModus || "voll";
    if (m === "ignore") return "";
    /* offenes Kapitel: richtig beantworten, Denkfrage «a» */
    const gs = document.querySelector('#lupe:not([hidden]) [data-gs-antwort]:not([disabled])');
    if (gs && !document.querySelector('#lupe .quiz-antwort.richtig[data-gs-antwort]')){ const id = gs.dataset.gsAntwort, r = __erzweltGeschichte.richtig[id];
      document.querySelector(`#lupe [data-gs-antwort="${id}"][data-nr="${r}"]`)?.click(); return this.notiz("Kapitel " + id + " beantwortet"); }
    const dk = document.querySelector('#lupe:not([hidden]) [data-gs-denk][data-wahl="a"]:not([disabled]):not(.richtig)');
    if (dk && __erzweltGeschichte.stand2?.(dk.dataset.gsDenk) === undefined){ dk.click(); return this.notiz("Denkfrage " + dk.dataset.gsDenk); }
    const qz = document.querySelector('#lupe:not([hidden]) [data-quiz]:not([disabled])');
    if (qz && !(__erzweltWissenQuiz.stand(qz.dataset.quiz) >= 1)){ const seg = qz.dataset.quiz, r = __erzweltWissenQuiz.richtigJetzt?.(seg) ?? __erzweltWissenQuiz.richtig[seg];
      document.querySelector(`#lupe [data-quiz="${seg}"][data-nr="${r}"]`)?.click(); return this.notiz("Quiz " + seg); }
    /* Perk-Knopf im offenen Feld */
    const pk = document.querySelector('#lupe:not([hidden]) [data-tun="perk"]:not([disabled])');
    const reserve = 300000;
    if (pk){ const e = PERK_INDEX[pk.dataset.p];
      if (e && this.lohnt(e.perk) && S.kasse >= perkKosten(e.perk) + reserve){ pk.click(); return this.notiz("Perk " + pk.dataset.p + " für " + perkKosten(e.perk) + " · " + this.jetzt(e.perk)); } }
    if (document.querySelector('#lupe:not([hidden])')){ document.querySelectorAll("#lupe .xzu").forEach(b => b.offsetParent && b.click()); return "wissen zu"; }
    if (this.pause && performance.now() < this.pause) return "";
    this.pause = performance.now() + 6000;
    /* Quiz offen? Feld öffnen (Quiz beantwortet dann __fa) */
    const quizErlaubt = this.quizFelder();
    for (const seg of WISSEN){
      if (!quizErlaubt.includes(seg.id)) continue;
      const st = __erzweltWissenQuiz.stand(seg.id);
      if (__erzweltWissenQuiz.richtig[seg.id] && !(st >= 1)){ if (aktiveSeite !== "wissen") seiteWechseln("wissen"); lupeFuellen(seg.id);
        if (document.querySelector('#lupe:not([hidden]) [data-quiz]')) return this.notiz("Feld offen für Quiz " + seg.id); }
      const n = naechsterPerk(seg); if (!n) continue;
      // Nur öffnen, wenn der Knopf auch geht (Voraussetzung erfüllt) – sonst öffnete «halb» das Feld Geologie immer wieder,
      // die Zeit stand im Wissen still und die Wissens-Quest «Lohn» kam nie dran (9.12.2026, Schülertyp normal)
      const praxisOk = typeof wissenPraxis !== "function" || wissenPraxis(seg.id, seg.perks.indexOf(n))?.ok !== false;
      if (perkFrei(seg.id) && praxisOk && this.lohnt(n) && S.kasse >= perkKosten(n) + reserve){ if (aktiveSeite !== "wissen") seiteWechseln("wissen"); lupeFuellen(seg.id); return this.notiz("Feld offen für Perk " + n.id); }
    }
    /* Kapitel: halb 6, voll 12 */
    const G = __erzweltGeschichte, max = m === "halb" ? 6 : 12;
    /* Produktentwicklung mit Experte, Ziel = Produkt mit Fabrik und tiefster Stufe: «max» immer, «voll» wie eine gute
       Spielerin erst, wenn das Geschäft läuft (Plus im letzten Monat, 500'000 in der Kasse) */
    if (m === "max" || (m === "voll" && !this.imMinus() && S.monatsBilanz?.letzt > 0 && S.kasse > 500000)){ const r = this.forschung(); if (r) return r; }
    const gelesen = G.kapitel.filter(id => G.stand(id) >= 1).length;
    if (gelesen < max && S.kasse > 200000){
      const id = G.kapitel.find(id => !(G.stand(id) >= 1) && G.erreichbar(id));
      if (id){ if (!G.bezahlt(id)) G.kaufen(id); else G.kapitelZeigen(id); return this.notiz("Kapitel " + id + " geöffnet"); }
    }
    return "";
  }
};
