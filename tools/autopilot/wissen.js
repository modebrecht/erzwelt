/* Wissen-Strategie für den Firmen-Autopiloten: window.__faModus = "ignore" | "halb" | "voll" */
window.__faW = {
  log: [],
  notiz(t){ this.log.push(`[Tag ${S.tag}] ${t}`); return t; },
  // Wie eine Schülerin, die liest, was die Verbesserung «jetzt» bringt: kaufen, wenn das Geld in höchstens 12 Monaten zurück ist
  jetzt(perk){ return window.__erzweltPerkJetzt?.wirkungJetzt(perk).text || ""; },
  lohnt(perk){ if (window.__faModus === "max") return true; const t = this.jetzt(perk), m = t.match(/Nach etwa (\d+) Monaten/); return !!m && +m[1] <= 12 && !/Achtung/.test(t); },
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
      if (perkFrei(seg.id) && this.lohnt(n) && S.kasse >= perkKosten(n) + reserve){ if (aktiveSeite !== "wissen") seiteWechseln("wissen"); lupeFuellen(seg.id); return this.notiz("Feld offen für Perk " + n.id); }
    }
    /* Kapitel: halb 6, voll 12 */
    const G = __erzweltGeschichte, max = m === "halb" ? 6 : 12;
    /* max: Produktentwicklung mit Experte, Ziel = Produkt mit Fabrik und tiefster Stufe */
    if (m === "max"){ const r = this.forschung(); if (r) return r; }
    const gelesen = G.kapitel.filter(id => G.stand(id) >= 1).length;
    if (gelesen < max && S.kasse > 200000){
      const id = G.kapitel.find(id => !(G.stand(id) >= 1) && G.erreichbar(id));
      if (id){ if (!G.bezahlt(id)) G.kaufen(id); else G.kapitelZeigen(id); return this.notiz("Kapitel " + id + " geöffnet"); }
    }
    return "";
  }
};
