"use strict";
/* ============================================================
   DORF (siedlung.js): Spielstand prüfen (Import)
   Prüft S.siedlung Feld für Feld, bevor ein importierter Stand gilt.
   Aus siedlung.js ausgelagert (6.12.2026); Regeln und Listen kommen über k.
   ============================================================ */
window.__erzweltSiedlungPruefen = function(k){
  const {EXTRA, GEBAEUDE, LEUTE_NAMEN, N, TYPEN, UPG, VERSION, WERTE, alteKarteUmziehen, nameSauber} = k;
    /* ---------- Spielstand prüfen (Import) ---------- */
    const zahlOk = (n, a, b) => typeof n === "number" && Number.isFinite(n) && n >= a && n <= b;
    function pruefen(x){
      if (!x || typeof x !== "object" || Array.isArray(x)) return false;
      try { alteKarteUmziehen(x); } catch (e){ return false; }   // Spielstand von vor der grossen Karte
      if (typeof x.typ !== "string" || x.typ.length !== N || [...x.typ].some(c => !TYPEN.includes(c))) return false;
      if (!x.geb || typeof x.geb !== "object" || Object.entries(x.geb).some(([i, g]) => !/^\d+$/.test(i) || +i >= N || !GEBAEUDE.includes(g))) return false;
      if (!x.arbeit || typeof x.arbeit !== "object" || Object.entries(x.arbeit).some(([i, n]) => !/^\d+$/.test(i) || +i >= N || !zahlOk(n, 0, 100))) return false;
      if (!Array.isArray(x.liste) || x.liste.length > N || x.liste.some(i => !Number.isInteger(i) || i < 0 || i >= N)) return false;
      for (const k of ["holz", "wasser", "nahrung", "erz", "kupfer", "zinn", "bronze"]) if (!zahlOk(x[k], 0, WERTE.max)) return false;
      if (!zahlOk(x.bronzeGesamt, 0, 1e6) || !zahlOk(x.handel, 0, 100)) return false;
      if (!Number.isInteger(x.leute) || x.leute < 0 || x.leute > 200 || !Number.isInteger(x.maxLeute) || x.maxLeute > 200) return false;
      if (!Number.isInteger(x.axt) || x.axt < 0 || x.axt >= WERTE.axt.length) return false;
      if (!zahlOk(x.wachsen, 0, 100) || !zahlOk(x.zeit, 0, 1e7) || !Number.isInteger(x.gefaellt) || x.gefaellt < 0) return false;
      if (x.holzBauHinweisGesehen !== undefined && typeof x.holzBauHinweisGesehen !== "boolean") return false;
      if (x.jahr !== undefined && !zahlOk(x.jahr, 0, 1e7)) return false;
      if (x.upg !== undefined && (!x.upg || typeof x.upg !== "object" || Array.isArray(x.upg) || Object.entries(x.upg).some(([k, v]) => !UPG.some(u => u.id === k) || v !== true))) return false;
      if (x.erkundet !== undefined && (!Array.isArray(x.erkundet) || x.erkundet.length > N || x.erkundet.some(i => !Number.isInteger(i) || i < 0 || i >= N))) return false;
      if (x.kunde !== undefined && x.kunde !== null && (typeof x.kunde !== "object" || !Number.isInteger(x.kunde.ziel) || x.kunde.ziel < 0 || x.kunde.ziel >= N || !zahlOk(x.kunde.rest, -5, 60))) return false;
      if (x.nuss !== undefined && (!x.nuss || typeof x.nuss !== "object" || Array.isArray(x.nuss) || Object.entries(x.nuss).some(([i, n]) => !/^\d+$/.test(i) || +i >= N || !zahlOk(n, 0, 1e7)))) return false;
      if (x.namen !== undefined && (!Array.isArray(x.namen) || x.namen.length > 200 || x.namen.some(n => !LEUTE_NAMEN.includes(n)))) return false;
      if (x.name !== undefined && (typeof x.name !== "string" || x.name.length > 24 || nameSauber(x.name) !== x.name)) return false;
      if (x.start !== undefined && ![1, 2, 3, 4].includes(x.start)) return false;
      if (x.neu !== undefined && (!Array.isArray(x.neu) || x.neu.length > 10 || x.neu.some(g => !EXTRA.includes(g)))) return false;
      if (x.neuLetzt !== undefined && !EXTRA.includes(x.neuLetzt)) return false;
      if (x.neuZeit !== undefined && !zahlOk(x.neuZeit, 0, 1e7)) return false;
      for (const k of ["barren", "barrenGesamt", "hort", "eingeladen"]) if (x[k] !== undefined && (!Number.isInteger(x[k]) || x[k] < 0 || x[k] > 1e6)) return false;
      if (x.fragen !== undefined && (!x.fragen || typeof x.fragen !== "object" || Array.isArray(x.fragen) ||
        Object.entries(x.fragen).some(([ep, l]) => !["1", "2", "3", "4"].includes(ep) || !Array.isArray(l) || l.length > 5 || l.some(v => v !== null && typeof v !== "boolean")))) return false;
      for (const k of ["kohle", "eisen", "baumwolle", "garn"]) if (x[k] !== undefined && !zahlOk(x[k], 0, WERTE.max)) return false;
      for (const k of ["franken", "frankenGesamt"]) if (x[k] !== undefined && !zahlOk(x[k], 0, 1e7)) return false;
      if (x.eisenGesamt !== undefined && !zahlOk(x.eisenGesamt, 0, 1e6)) return false;
      if (x.nachbar !== undefined && (!Number.isInteger(x.nachbar) || x.nachbar < 0 || x.nachbar >= N)) return false;
      if (x.haendler !== undefined && x.haendler !== null){   // Händler (5.12.2026)
        const h = x.haendler;
        if (typeof h !== "object" || Array.isArray(h) || !zahlOk(h.uhr, 0, 1000) || !zahlOk(h.weg, 0, 60) || typeof h.da !== "boolean") return false;
        for (const k of ["preis", "min", "n", "gebot"]) if (h[k] !== undefined && (!Number.isInteger(h[k]) || h[k] < 0 || h[k] > 1e5)) return false;
        if (h.geduld !== undefined && ![0, 1, 2, 3].includes(h.geduld)) return false;
        if (h.her !== undefined && ![0, 1, 2].includes(h.her)) return false;
        if (h.art !== undefined && !["fuss", "ochsen", "boot", "pferd", "plan", "zug"].includes(h.art)) return false;
        if (h.rede !== undefined && !["", "haendler.fast", "haendler.zu-wenig"].includes(h.rede)) return false;
        if (h.erst !== undefined && typeof h.erst !== "boolean") return false;
        if (h.da && !(h.preis > 0 && h.n > 0)) return false;
      }
      if (x.nachbarGefunden !== undefined && typeof x.nachbarGefunden !== "boolean") return false;
      if (x.nachbarUhr !== undefined && !zahlOk(x.nachbarUhr, 0, 1e7)) return false;
      if (x.bohnerz !== undefined && (!Array.isArray(x.bohnerz) || x.bohnerz.length > 6 || x.bohnerz.some(i => !Number.isInteger(i) || i < 0 || i >= N))) return false;
      if (typeof x.aktiv !== "boolean" || typeof x.fertig !== "boolean" || ![1, 2, 3, 4].includes(x.epoche) || x.v !== VERSION || !Number.isInteger(x.seed)) return false;
      return true;
    }

    /* Stil des Dorfs: siedlung-stil.js (direkt danach geladen) */

  return {pruefen};
};
