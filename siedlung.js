"use strict";
/* ============================================================
   EPOCHE 1 · SIEDLUNG IN DEN ALPEN (Steinzeit)

   Kleines Aufbauspiel vor der eigentlichen Rohstoff-Firma (Idee: Matty,
   29.11.2026, angelehnt an «Forest Nothing»). Sechseck-Karte voller Wald und
   Nebel; von einer Lichtung mit Lagerfeuer aus fällt man Wald, deckt den Nebel
   auf und baut Brunnen, Felder, Hütten und einen Holzfäller. Werkzeug:
   Steinbeil → geschliffenes Steinbeil → Kupferbeil (nach dem Kapitel «Ötzi»).
   Danach Zeitsprung in die Gegenwart (bestehendes Spiel).

   - Sanftes Überleben: Fehlt Wasser, Nahrung oder Holz fürs Feuer, wächst das
     Dorf nicht und Durst bremst die Arbeit. Niemand stirbt.
   - Leute: Gebäude mit Arbeit (Brunnen, Feld, Holzfäller) brauchen je 1 Person,
     alle anderen fällen die angetippten Bäume.
   - Läuft nur, wenn kein Fenster offen ist und die Seite sichtbar ist; die
     Hauptspiel-Zeit steht so lange still.
   - Zustand: S.siedlung (wird gespeichert und beim Import geprüft, pruefen()).
   - Start: Wahl «Steinzeit-Siedlung / Gegenwart» im Schwierigkeits-Dialog.
   Texte: texte.de.js (siedlung.*). Zahlen unten (WERTE) sind Spielbalance.
   ============================================================ */
(function(){
  const VERSION = 1;
  const SP = 12, ZE = 16, N = SP * ZE;         // Spalten, Zeilen, Felder (Heimtal 8 × 12 darin, siehe Karte)
  const R = 24, W3 = Math.sqrt(3) * R;          // Sechseck-Radius (spitz oben)
  const {TYPEN, GEBAEUDE, MIT_PERSON, ALTE_WERKE, WERTE, DORFNAMEN, NAMEN_W, NAMEN_M, UPG, TAUSCH, STUFEN} = window.__erzweltSiedlungWerte;   // Spielbalance und feste Listen: siedlung-werte.js
  const stillgelegt = i => Z().epoche >= 4 && ALTE_WERKE.includes(Z().geb[i]);
  const arbeitsplatz = g => MIT_PERSON.includes(g) && !(Z().epoche >= 4 && ALTE_WERKE.includes(g));
  const LEUTE_NAMEN = [...NAMEN_W, ...NAMEN_M];
  const nameSauber = x => String(x || "").replace(/[^\p{L}\p{N} '\-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 20);
  const esc = x => String(x).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
  const stufe = () => STUFEN[typeof S !== "undefined" && S && S.schwierigkeit] || STUFEN.mittel;
  // Schwer: Bauwerke kosten mehr Holz (STUFEN.schwer.bauHolz, 7.12.2026). An einer Stelle, damit Bauliste, Hinweise,
  // Abbauen und Prüfen gleich rechnen: WERTE.kosten liefert den Preis der aktuellen Stufe (aufgerundet).
  if (!WERTE.kostenBasis){
    WERTE.kostenBasis = WERTE.kosten;
    WERTE.kosten = new Proxy(WERTE.kostenBasis, {get:(o, k) => typeof o[k] === "number" ? Math.ceil(o[k] * (stufe().bauHolz || 1)) : o[k]});
  }
  // Was die Leute pro Sekunde trinken bzw. essen
  const essenProS = art => WERTE.verbrauch[art] * stufe().verbrauch * (stufe().essen || 1) * Z().leute;
  const t = (k, w) => textVon("siedlung." + k, w);
  const klappOffen = {};   // aufgeklappte Nebensachen der Aufgabe: {neu: Gebäude, tipp: Text}
  // Einstellung «Fensteranordnung» (gilt in allen Epochen): 0 = Normal, 1 = Kompakt – alles etwas kleiner,
  // Zusatztexte (Tipp, «Neu», Beschreibung im Feld) zugeklappt; antippen klappt sie auf
  const fensterStufe = () => (typeof OPT !== "undefined" && OPT.fenster === 1) ? 1 : 0;
  function fensterAnwenden(){ document.body.dataset.fenster = fensterStufe() ? "kompakt" : "normal"; }
  fensterAnwenden();
  (window.__erzweltMeldungenTeile ||= {}).fenster = function(){
    if (document.getElementById("r-fenster") || typeof regler !== "function") return;
    const vor = document.getElementById("r-meldungstakt")?.closest(".reglerzeile") || document.getElementById("lieferanzeige")?.closest(".reglerzeile");
    if (!vor) return;
    const f = fensterStufe();
    vor.insertAdjacentHTML("afterend", regler("fenster", t("fenster.titel"), t("fenster.hilfe"), 0, 1, 1, f, t("fenster." + f)));
  };
  document.addEventListener("input", e => {
    const r = e.target.closest?.('[data-regler="fenster"]');
    if (!r) return;
    OPT.fenster = +r.value;
    const w = document.getElementById("w-fenster"); if (w) w.textContent = t("fenster." + OPT.fenster);
    fensterAnwenden();
    if (typeof optSpeichern === "function") optSpeichern();
  });
  const zahl = n => Math.floor(n).toLocaleString("de-CH");

  /* ---------- Karte ----------
     Ganze Karte 12 × 16 Felder. Das Heimtal (die frühere Karte, 8 × 12) liegt unten rechts (ab Spalte 4, Zeile 4);
     dazu kommen das Westtal hinter dem Bach (mit See) und oben das Hochtal hinter dem Grat (mit Bergsee).
     Neue Gebiete sind im Nebel und gehen mit Kundschafter, Brücke, Einbaum oder Pass auf. */
  function gitter(sp, ze){
    const cr = i => [i % sp, Math.floor(i / sp)];
    const idx = (c, r) => (c < 0 || r < 0 || c >= sp || r >= ze) ? -1 : r * sp + c;
    const nachbarn = i => {
      const [c, r] = cr(i), ungerade = r & 1;
      const d = ungerade ? [[0,-1],[1,-1],[-1,0],[1,0],[0,1],[1,1]] : [[-1,-1],[0,-1],[-1,0],[1,0],[-1,1],[0,1]];
      return d.map(([dc, dr]) => idx(c + dc, r + dr)).filter(j => j >= 0);
    };
    const wuerfel = i => { const [c, r] = cr(i); const x = c - (r - (r & 1)) / 2; return [x, r, -x - r]; };
    const abstand = (a, b) => { const p = wuerfel(a), q = wuerfel(b); return Math.max(Math.abs(p[0]-q[0]), Math.abs(p[1]-q[1]), Math.abs(p[2]-q[2])); };
    return {sp, ze, n:sp * ze, cr, idx, nachbarn, abstand};
  }
  const {cr, idx, nachbarn, abstand} = gitter(SP, ZE);
  const mitte = i => { const [c, r] = cr(i); return [W3 * (c + .5 * (r & 1)) + W3 / 2, 1.5 * R * r + R]; };
  const TAL = {sp:8, ze:12, c:4, r:4};          // Lage des Heimtals (Versatz gerade → Sechseck-Nachbarn bleiben gleich)
  const START = idx(7, 13);
  const imTal = i => cr(i)[0] >= TAL.c && cr(i)[1] >= TAL.r;
  const vomTal = k => idx(k % TAL.sp + TAL.c, Math.floor(k / TAL.sp) + TAL.r);   // Feld der alten 8×12-Karte → grosse Karte

  function zufall(seed){ // mulberry32
    return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed);
      x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  }
  // Heimtal wie bisher (gleicher Zufall → alte Spielstände und neue Karten passen zusammen)
  function talKarte(seed){
    const g = gitter(TAL.sp, TAL.ze), {cr, idx, nachbarn, abstand} = g, N = g.n, SP = TAL.sp, ZE = TAL.ze, START = idx(3, 9);
    const z = zufall(seed), typ = Array(N).fill("w");
    for (let i = 0; i < N; i++){
      const r = cr(i)[1];
      if (r === 0 || (r === 1 && z() < .55)) typ[i] = "f";
      else if (z() < (r < 5 ? .45 : .3)) typ[i] = "d";
    }
    // Zwei Fels-Felder mit Kupfererz (erst in der Bronzezeit sichtbar), rechts vom Bach
    const fels = [...Array(SP).keys()].map(c => idx(c, 1)).filter(i => typ[i] === "f" && cr(i)[0] >= 3);
    const erz = fels.length >= 2 ? fels.sort(() => z() - .5).slice(0, 2) : [idx(4, 1), idx(5, 1)];
    for (const i of erz) typ[i] = "e";
    // Bach von oben nach unten, links vom Lager – durchgehend (Lücken geschlossen), damit er eine Grenze ist
    let c = 1 + (z() < .5 ? 1 : 0), vorher = -1;
    for (let r = 0; r < ZE; r++){
      c = Math.max(1, Math.min(2, c + (z() < .33 ? -1 : z() < .5 ? 1 : 0)));
      let i = idx(c, r);
      if (abstand(i, START) <= 1) i = idx(Math.max(0, c - 1), r);
      if (vorher >= 0 && !nachbarn(vorher).includes(i)) typ[idx(cr(vorher)[0], r)] = "b";   // gleiche Spalte ist immer Nachbar
      typ[i] = "b"; vorher = i;
      // kleiner See in der Mitte (Platz für Pfahlbauten)
      const see = idx(cr(i)[0] + 1, r);
      if (r >= 5 && r <= 7 && see >= 0 && abstand(see, START) >= 2 && !"fe".includes(typ[see])) typ[see] = "b";
    }
    // ein paar Wiesen im Wald
    for (let k = 0; k < 7; k++){
      const i = Math.floor(z() * N);
      if ("wd".includes(typ[i]) && cr(i)[1] > 1) typ[i] = "g";
    }
    for (const j of [START, ...nachbarn(START)]) typ[j] = "l";
    // Haselsträucher: nur hinter dem Bach (nicht ohne Brücke erreichbar)
    const drin = new Set([START]), weg = [START];
    while (weg.length){ const i = weg.pop(); for (const j of nachbarn(i)) if (!drin.has(j) && !"bfe".includes(typ[j])){ drin.add(j); weg.push(j); } }
    const hinten = [...Array(N).keys()].filter(i => !drin.has(i) && "wdg".includes(typ[i]) && cr(i)[1] >= 3).sort(() => z() - .5);
    for (const i of hinten.slice(0, 2)) typ[i] = "h";
    return typ.join("");
  }
  // Rund ums Heimtal: Westtal (Wald, Wiesen, See, Hasel), Hochtal hinter dem Grat (Wald, Wiesen, Bergsee als Quelle des Bachs)
  function erweitern(tal, seed){
    const z = zufall((seed ^ 0x2545f491) >>> 0), t = Array(N).fill("w");
    for (let r = 0; r < ZE; r++) for (let c = 0; c < SP; c++){
      const i = idx(c, r), ic = c - TAL.c, ir = r - TAL.r;
      if (ic >= 0 && ir >= 0){ t[i] = tal[ir * TAL.sp + ic]; continue; }
      if (r === 0) t[i] = "f";
      else if (r === 1) t[i] = z() < .6 ? "f" : "d";
      else if (r <= 3) t[i] = z() < .3 ? "d" : z() < .25 ? "g" : "w";
      else if (r === TAL.r) t[i] = c >= 2 ? "f" : "d";
      else t[i] = z() < .35 ? "d" : z() < .12 ? "g" : "w";
    }
    for (const [c, r] of [[1, 10], [2, 10], [1, 11], [0, 11]]) t[idx(c, r)] = "b";
    const quelle = [...Array(SP).keys()].map(c => idx(c, TAL.r)).find(i => t[i] === "b");
    if (quelle !== undefined){ const qc = cr(quelle)[0]; for (const j of [idx(qc, 3), idx(qc, 2), idx(qc + 1, 2)]) if (j >= 0) t[j] = "b"; }
    // Pass im Grat: ein Waldfeld im Fels, dahinter kein Fels
    const offen = [8, 9, 10].some(c => "wdg".includes(t[idx(c, TAL.r)]));   // schon da (z. B. zweimal erweitert) → nichts tun
    const pass = offen ? undefined : [9, 8, 10].map(c => idx(c, TAL.r)).find(i => t[i] === "f");
    if (pass !== undefined){ t[pass] = "d"; for (const j of nachbarn(pass)) if (cr(j)[1] === TAL.r + 1 && t[j] === "f"){ t[j] = "d"; break; } }
    const west = [...Array(N).keys()].filter(i => cr(i)[0] <= 2 && cr(i)[1] >= TAL.r + 1 && "wdg".includes(t[i])).sort(() => z() - .5);
    for (const i of west.slice(0, 2)) t[i] = "h";
    return t.join("");
  }
  const neueKarte = seed => erweitern(talKarte(seed), seed);
  // Alte Spielstände (8 × 12) in die grosse Karte setzen: Felder umrechnen, Rand dazu erzeugen
  function alteKarteUmziehen(x){
    if (!x || typeof x !== "object" || typeof x.typ !== "string" || x.typ.length !== TAL.sp * TAL.ze || !Number.isInteger(x.seed)) return;
    const umz = k => /^\d+$/.test(String(k)) && +k < TAL.sp * TAL.ze ? vomTal(+k) : k;
    const tabelle = o => o && typeof o === "object" && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).map(([k, v]) => [umz(k), v])) : o;
    x.typ = erweitern(x.typ, x.seed);
    x.geb = tabelle(x.geb); x.arbeit = tabelle(x.arbeit); x.nuss = tabelle(x.nuss);
    if (Array.isArray(x.liste)) x.liste = x.liste.map(umz);
    if (Array.isArray(x.erkundet)) x.erkundet = x.erkundet.map(umz);
    if (x.kunde && Number.isInteger(x.kunde.ziel)) x.kunde.ziel = umz(x.kunde.ziel);
  }
  function neu(){
    const seed = Math.floor(Math.random() * 1e9);
    return {v:VERSION, aktiv:true, fertig:false, epoche:1, seed, typ:neueKarte(seed), geb:{[START]:"feuer"},
      arbeit:{}, liste:[], ...WERTE.start, holz:stufe().start, wasser:stufe().start, nahrung:stufe().start, jahr:0, wachsen:0, axt:0, zeit:0, gefaellt:0, maxLeute:WERTE.start.leute,
      erz:0, eisenerz:0, kupfer:0, zinn:0, bronze:0, bronzeGesamt:0, handel:0, upg:{}, barren:0, barrenGesamt:0, eingeladen:0,
      name:DORFNAMEN[seed % DORFNAMEN.length], erkundet:[], kunde:null, nuss:{}};
  }

  /* ---------- Zustand lesen ---------- */
  const Z = () => S.siedlung;
  const typ = i => Z().typ[i];
  const geb = i => Z().geb[i];
  const anzahl = art => Object.values(Z().geb).filter(g => g === art).length;
  const offen = i => typ(i) === "l" || typ(i) === "g" || !!geb(i);
  // Mit dem Einbaum befahrbares Wasser: zusammenhängende Wasserfelder bis stegReichweite vom Steg
  function bootWasser(){
    const w = new Set();
    for (const [k, g] of Object.entries(Z().geb)){
      if (g !== "steg") continue;
      const st = +k, weg = nachbarn(st).filter(j => typ(j) === "b");
      weg.forEach(j => w.add(j));
      while (weg.length){ const i = weg.pop(); for (const j of nachbarn(i)) if (!w.has(j) && typ(j) === "b" && abstand(j, st) <= WERTE.stegReichweite){ w.add(j); weg.push(j); } }
    }
    return w;
  }
  function erreicht(){
    const ok = new Set([START]), weg = [START], boot = bootWasser();
    while (weg.length){
      const i = weg.pop();
      for (const j of nachbarn(i)) if (!ok.has(j) && (typ(j) === "l" || !!geb(j) || boot.has(j) || (typ(j) === "g" && nachbarn(j).some(k => typ(k) === "l" || geb(k))))){
        ok.add(j); weg.push(j);
      }
    }
    return ok;
  }
  function sichtbar(err){
    const s = new Set();
    for (let i = 0; i < N; i++) if (abstand(i, START) <= 2) s.add(i);
    for (const i of err){ s.add(i); for (const j of nachbarn(i)) s.add(j); }
    // Jäger kennen den Wald rundherum; Kundschafter haben Felder erkundet
    for (const [k, g] of Object.entries(Z().geb)) if (g === "jaeger") for (let i = 0; i < N; i++) if (abstand(i, +k) <= WERTE.jaegerSicht) s.add(i);
    for (const i of Z().erkundet || []) s.add(i);
    // Ab der Bronzezeit kennen die Leute nach 1000 Jahren ihr ganzes Tal (auch die Berge mit dem grünen Erz).
    // Nur die Berge zu zeigen ergab Inseln im Nebel – der Nebel liegt jetzt zusammenhängend über den fremden Tälern.
    if (Z().epoche >= 2) for (let i = 0; i < N; i++) if (imTal(i)) s.add(i);
    return s;
  }
  const faellbar = (i, err) => "wd".includes(typ(i)) && nachbarn(i).some(j => err.has(j));
  // Warum ist ein Feld zu weit weg? Nur Wald dazwischen → fällen; Wasser dazwischen → Brücke; sonst Berge
  function zuWeit(i, err){
    const kommt = ueber => { const ok = new Set(err), weg = [...err];
      while (weg.length){ const k = weg.pop(); for (const j of nachbarn(k)){ if (j === i) return true; if (!ok.has(j) && ueber.includes(typ(j))){ ok.add(j); weg.push(j); } } }
      return false; };
    return kommt("wdlgh") ? "zu-weit" : kommt("wdlghb") ? "zu-weit-wasser" : "zu-weit-berg";
  }
  const baubar = (i, err) => err.has(i) && !geb(i) && (typ(i) === "l" || typ(i) === "g") && i !== Z().nachbar;
  // Nachbardorf: im Westtal, das nächste freie Feld (Wiese, Lichtung oder Wald) zum Feuer – einmal festgelegt
  function nachbarOrt(){
    const z = Z();
    if (Number.isInteger(z.nachbar)) return z.nachbar;
    const erz = new Set(z.bohnerz || []);   // nicht auf ein Bohnerz-Feld (Eisenzeit)
    const kand = [...Array(N).keys()].filter(i => cr(i)[0] < TAL.c && cr(i)[1] >= TAL.r + 2 && "wdgl".includes(typ(i)) && !geb(i) && !erz.has(i) && !nachbarn(i).some(j => typ(j) === "b"))
      .sort((a, b) => abstand(a, START) - abstand(b, START) || a - b);
    if (!kand.length) return -1;
    z.nachbar = kand[0];
    z.typ = z.typ.slice(0, z.nachbar) + "g" + z.typ.slice(z.nachbar + 1);   // das Dorf steht auf einer Wiese
    return z.nachbar;
  }
  // Brücke nur, wenn sie etwas Neues erschliesst: über höchstens BRUECKE_MAX Wasserfelder (dieses mitgezählt) liegt
  // Land, das man noch nicht erreicht. Jedes Feld ist eine eigene Brücke (Holz pro Feld). Schon erreichbares Wasser
  // (Einbaum) braucht keine Brücke. Länger nicht: sonst baut man quer über einen See.
  const BRUECKE_MAX = 3;
  // Eigenes Ufer: alles Land, das man ohne Brücke erreicht (zu Fuss durch Wald, Wiese, Lichtung). Fels zählt nicht dazu:
  // sonst galt das Bohnerz drüben als «eigenes Ufer» (die Berge berühren beide Ufer), und die Brücke dorthin fehlte
  // (Testlauf 3D, 6.12.2026: Eisenzeit hing bei «Mach einen Weg zum Bohnerz»).
  // Ein Wald am eigenen Ufer ist kein «neues Land», sonst führt die Brücke den Bach entlang statt hinüber.
  const uferMerk = new WeakMap();
  function eigenesUfer(err){
    if (uferMerk.has(err)) return uferMerk.get(err);
    const ok = new Set(), weg = [];
    for (const i of err) if (typ(i) !== "b"){ ok.add(i); weg.push(i); }
    while (weg.length){ const i = weg.pop();
      for (const j of nachbarn(i)) if (!ok.has(j) && "wdglh".includes(typ(j))){ ok.add(j); weg.push(j); } }
    uferMerk.set(err, ok); return ok;
  }
  const neuesLand = (j, err) => !err.has(j) && typ(j) !== "b" && !eigenesUfer(err).has(j);
  // Abstand in Wasserfeldern bis zum neuen Land (1 = direkt daneben), sonst Infinity
  function brueckeRest(i, err){
    let rand = [i]; const gesehen = new Set(rand);
    for (let n = 1; n <= BRUECKE_MAX && rand.length; n++){
      if (rand.some(w => nachbarn(w).some(j => neuesLand(j, err)))) return n;
      const weiter = [];
      for (const w of rand) for (const j of nachbarn(w)) if (!gesehen.has(j) && !err.has(j) && typ(j) === "b" && !geb(j)){ gesehen.add(j); weiter.push(j); }
      rand = weiter;
    }
    return Infinity;
  }
  const brueckebar = (i, err) => typ(i) === "b" && !geb(i) && !err.has(i) && nachbarn(i).some(j => err.has(j)) && brueckeRest(i, err) <= BRUECKE_MAX;
  const nussBereit = i => ((Z().nuss || {})[i] || 0) <= Z().zeit;
  // Kundschafter: nur zu Nebelfeldern direkt am Rand des Sichtbaren
  const amNebelrand = (i, sicht) => !sicht.has(i) && nachbarn(i).some(j => sicht.has(j));
  const sammelbar = (i, err) => typ(i) === "h" && nachbarn(i).some(j => err.has(j));
  // Kupfermine in der Bronze- und Eisenzeit (Bronze braucht man weiter für Schmuck, Gefässe und Barren);
  // ab der Industrialisierung kommen die Metalle mit der Bahn
  const minebar = (i, err) => Z().epoche >= 2 && Z().epoche <= 3 && typ(i) === "e" && !geb(i) && nachbarn(i).some(j => err.has(j));
  // Bronzezeit: Hütten werden zu Blockhäusern aus Rundholz (Vorbild Savognin-Padnal) mit Platz für 4
  const hausPlatz = () => Z().epoche >= 4 ? WERTE.platzArbeiter : Z().epoche >= 3 ? WERTE.platzKelten : Z().epoche >= 2 ? WERTE.platzBlockhaus : WERTE.platzHuette;
  const hausArt = () => Z().epoche >= 4 ? "arbeiterhaus" : Z().epoche >= 3 ? "keltenhaus" : Z().epoche >= 2 ? "blockhaus" : "huette";
  const platz = () => WERTE.platzFeuer + hausPlatz() * anzahl("huette");
  const holzPlatz = () => WERTE.lagerBasis + WERTE.lagerPlus * anzahl("lager");
  /* Hände fürs Holz: Haben alle Leute eine feste Arbeit (z. B. 3 Leute: Brunnen, Feld, Jäger), fällt niemand mehr
     Bäume – und ohne Holz gibt es keine Hütte und keine neuen Leute. Fehlt Holz für die nächste Aufgabe und sind
     Bäume markiert, bleibt darum eine Person frei; das Gebäude zuhinterst in der Reihenfolge wartet so lange. */
  let holzHaende = false;
  function personal(){
    const z = Z(), stellen = Object.entries(z.geb).filter(([, g]) => arbeitsplatz(g))
      .sort((a, b) => MIT_PERSON.indexOf(a[1]) - MIT_PERSON.indexOf(b[1]) || a[0] - b[0]);
    const haende = holzHaende && z.liste.length > 0 && z.leute <= stellen.length && z.leute > 1 ? 1 : 0;
    const arbeiten = Math.min(stellen.length, z.leute - haende);
    const besetzt = new Set(stellen.slice(0, arbeiten).map(([i]) => +i));
    return {besetzt, frei:Math.max(0, z.leute - arbeiten), stellen:stellen.length, fuersHolz:haende};
  }
  const axtFaktor = () => WERTE.axt[Z().axt] || 1;
  const waldUm = i => { let n = 0; for (let j = 0; j < N; j++) if ("wd".includes(typ(j)) && abstand(i, j) <= 2) n++; return n; };
  const jagdAnteil = i => Math.min(1, waldUm(i) / WERTE.jaegerWald);
  const hat = (id, extra) => extra === id || !!(Z().upg || {})[id];
  const mal = (id, extra) => hat(id, extra) ? WERTE.upgFaktor : 1;
  // Händler: Karren (+50 %) und Boot (+50 %) bringen Zinn schneller
  // Ertrag eines besetzten Gebäudes pro Sekunde (extra = angenommene Verbesserung für die Vorschau)
  // Ertrag, den ein Gebäude g auf Feld i hätte (für die Bauliste; Feld im Sommer gerechnet)
  function ertragAls(i, g){
    const zz = Z(), alt = zz.geb[i];
    zz.geb[i] = g;
    try { return ertrag(i, undefined, true); } catch { return null; } finally { if (alt === undefined) delete zz.geb[i]; else zz.geb[i] = alt; }
  }
  function ertrag(i, extra, sommer){
    const g = geb(i);
    if (g === "brunnen") return {art:"wasser", n:WERTE.brunnen * (nachbarn(i).some(j => typ(j) === "b") ? WERTE.brunnenBach : 1) * mal("eimer", extra)};
    if (g === "feld") return {art:"nahrung", n:istWinter() && !sommer ? 0 : WERTE.feld * mal("pflug", extra) * mal("schar", extra) * (hat("muehle", extra) ? 1.25 : 1)};
    if (g === "jaeger") return {art:"nahrung", n:WERTE.jaeger * jagdAnteil(i) * mal("bogen", extra)};
    if (g === "stall") return {art:"nahrung", n:WERTE.stall * mal("rind", extra)};
    if (g === "holzfaeller") return {art:"holz", n:WERTE.holzfaellerArbeit * axtFaktor() * WERTE.ertrag.w / WERTE.arbeit.w};
    if (g === "mine") return {art:"erz", n:WERTE.mine * mal("feuersetzen", extra)};
    if (g === "ofen") return {art:"kupfer", n:WERTE.ofen * mal("blasebalg", extra)};
    if (g === "steg") return {art:"nahrung", n:WERTE.stegFisch * (istWinter() && !sommer ? .5 : 1)};
    if (g === "grube") return {art:"bohnerz", n:WERTE.grube};
    if (g === "koehler") return {art:"kohle", n:WERTE.koehler};
    if (g === "rennofen") return {art:"eisen", n:WERTE.rennofen};
    if (g === "spinnerei") return {art:"garn", n:WERTE.spinnerei};
    return null;
  }
  let heute = false;   // Dorfbesuch: Ansicht «heute» (gleicher Ort, heutiges Dorf)
  const HEUTE = {huette:"haus", feuer:"kirche", brunnen:"dorfbrunnen", stall:"scheune", mine:"museum", grube:"museum", spinnerei:"museum", bahnhof:"bahnhof", schule:"schule", wasserrad:"wasserrad", feld:"feld", bruecke:"bruecke"};
  // Bild eines Gebäudes: Pfahlbau am Wasser, Blockhaus ab der Bronzezeit, im «heute»-Besuch das heutige Gegenstück
  function bild(i){
    const g = geb(i);
    if (heute) return g === "huette" && istPfahlbau(i) ? "unesco" : HEUTE[g] || "haus";
    if (g === "huette") return istPfahlbau(i) ? "pfahlbau" : hausArt();
    if (g === "feuer" && Z().epoche >= 4) return "kirche";   // um 1850 ist die Dorfmitte eine Kirche mit Platz
    return g;
  }
  const hausBild = (g, amWasser) => g !== "huette" ? g : amWasser && Z().epoche <= 2 ? "pfahlbau" : hausArt();
  const istPfahlbau = i => Z().epoche <= 2 && geb(i) === "huette" && nachbarn(i).some(j => typ(j) === "b");   // Pfahlbauten (Aussehen) bis Ende Bronzezeit
  // Jedes Haus am Wasser hat eine Reuse (alle Zeitalter). Sie füllt sich bis reuseMax, Nahrung gibt es erst beim Leeren.
  const fischtAmWasser = i => geb(i) === "huette" && nachbarn(i).some(j => typ(j) === "b");
  const reuseStand = i => Math.floor((Z().reuse || {})[i] || 0);
  const vorratSchutz = () => stufe().vorrat + WERTE.speicherPlus * anzahl("speicher") + WERTE.raeucherPlus * anzahl("raeucher") * (hat("salz") ? 2 : 1);
  // Erst eine Verbesserung, die jetzt geht; eine gesperrte (z. B. Hakenpflug ohne Rind) nur, wenn sonst keine bleibt.
  // So bekommt ein Feld in der Eisenzeit die Pflugschar auch ohne Rind vom Nachbardorf (7.12.2026).
  const naechstesUpg = g => { const offen = UPG.filter(u => u.geb === g && u.ep <= Z().epoche && !hat(u.id) && (!u.nach || hat(u.nach)));
    return offen.find(u => !u.braucht || hat(u.braucht)) || offen[0]; };
  const leisten = k => Object.entries(k).every(([r, n]) => (Z()[r] || 0) >= n);
  const abbauHolz = g => Math.floor((g === "bruecke" ? stufe().bruecke : WERTE.kosten[g] || 0) / 2);
  const dorf = () => esc(Z().name || DORFNAMEN[0]);
  const einladenKosten = () => ({nahrung:Math.min(WERTE.einladenMax, stufe().einladen + WERTE.einladenPlus * (Z().eingeladen || 0)), wasser:WERTE.einladenWasser});
  // Warum gerade niemand zuzieht (null = es wächst)
  function wachsGrund(){
    const z = Z();
    if (z.leute >= platz()) return "grund-platz";
    if (z.wasser <= 0) return "grund-wasser";
    if (z.nahrung <= 0) return "grund-nahrung";
    if (z.holz <= 0) return "grund-holz";
    return null;
  }
  // Neue Person: Name, Meldung, Funken am Leute-Zähler und Ton
  function zuzug(eingeladen){
    const z = Z();
    z.leute++; z.maxLeute = Math.max(z.maxLeute, z.leute);
    const vergeben = new Set(z.namen || []), frei = LEUTE_NAMEN.filter(n => !vergeben.has(n));
    const name = (frei.length ? frei : LEUTE_NAMEN)[Math.floor(Math.random() * (frei.length || LEUTE_NAMEN.length))];
    (z.namen ||= []).push(name); if (z.namen.length > 200) z.namen.shift();
    // Keine grosse Meldung mehr: kleines Schild unter dem Leute-Zähler («Ortwin ist eingezogen»), im Verlauf bleibt es
    const text = t("eingezogen", {name});
    stillMelden(text, "gut");
    const chip = ebene?.querySelector(".sd-werte .sd-leute");
    if (chip){
      let s = document.querySelector("body > .sd-einzug"); if (!s){ s = document.createElement("div"); s.className = "sd-einzug"; s.setAttribute("role", "status"); document.body.append(s); }
      const r = chip.getBoundingClientRect();
      // Mittig unter dem Leute-Zähler, mit Pfeil nach oben; am Bildrand nach innen geschoben
      s.textContent = text; s.style.top = Math.round(r.bottom + 7) + "px";
      const w = s.offsetWidth || 120, mitte = r.left + r.width / 2, links = Math.min(innerWidth - w - 6, Math.max(6, mitte - w / 2));
      s.style.left = Math.round(links) + "px"; s.style.setProperty("--pfeil", Math.round(mitte - links - 5) + "px");
      s.classList.remove("an"); void s.offsetWidth; s.classList.add("an");
      clearTimeout(s._uhr); s._uhr = setTimeout(() => s.classList.remove("an"), 2600);
    }
    if (chip && (typeof OPT === "undefined" || OPT.anim !== 0)){
      chip.classList.remove("freude"); void chip.offsetWidth; chip.classList.add("freude");
      if (typeof funkenAn === "function") funkenAn(chip, ["#f5b73d", "#ffe08a", "#82e2b4", "#fff"], 18);
    }
    ton("zuzug");
  }
  // Kosten als rotes Abzeichen mit Symbol (Holz, Nahrung, Bronze …) – man sieht sofort, womit man bezahlt
  // Abzeichen aus erzwelt-core.html (gleich wie das Geld in der Firma)
  const abz = (...a) => window.erzAbzeichen(...a);
  const preis = k => Object.entries(k).map(([r, n]) => abz(IKON[r] || "", n, "kosten", `${n} ${t(r)}`)).join("");
  const kostenText = k => `<span class="sd-preise">${preis(k)}</span>`;
  // Ertrag als grünes Abzeichen «+8» mit Symbol – überall gleich wie die Kosten, nur grün (zusatz z. B. "/min")
  const gewinn = (k, zusatz = "") => Object.entries(k).map(([r, n]) => abz(IKON[r] || "", `+${n}${zusatz}`, "gewinn", `+${n} ${t(r)}${zusatz}`)).join("");
  // Verbrauch pro Minute: rotes Abzeichen «−3/min»
  const verbrauch = (k, zusatz = "/min") => Object.entries(k).map(([r, n]) => abz(IKON[r] || "", `${n}${zusatz}`, "kosten", `${n} ${t(r)}${zusatz}`)).join("");
  // Tausch «5 Bronze → 1 Barren» als zwei Abzeichen
  const tausch = (gibt, kriegt) => `<span class="sd-preise sd-tausch">${preis(gibt)}<span aria-hidden="true">→</span>${gewinn(kriegt)}</span>`;
  // «Brücke bauen · 15 Holz» → «Brücke bauen» + rotes Abzeichen, «Nüsse sammeln · +4 Nahrung» → grünes (Texte bleiben übersetzbar)
  function knopfPreis(text){
    for (const r of Object.keys(IKON)){
      const m = text.match(new RegExp(" · (\\+?)(\\d+) " + t(r) + "$"));
      if (m) return text.slice(0, m.index) + " " + (m[1] ? gewinn({[r]:+m[2]}) : preis({[r]:+m[2]}));
    }
    return text;
  }

  /* ---------- Aufgaben ---------- */
  const SCHRITTE_1 = [
    ["baum", () => Z().gefaellt > 0],
    ["brunnen", () => anzahl("brunnen") > 0],
    ["feld", () => anzahl("feld") > 0 || anzahl("jaeger") > 0],
    ["huette", () => anzahl("huette") > 0],
    ["axt", () => Z().axt >= 1],
    ["holzfaeller", () => anzahl("holzfaeller") > 0],
    ["lager", () => anzahl("lager") > 0],
    ["speicher", () => anzahl("speicher") > 0 || anzahl("raeucher") > 0],
    ["verbessern", () => Object.keys(Z().upg || {}).length > 0],
    ["wachsen", () => Z().maxLeute >= WERTE.ziel],
    ["oetzi", () => ((S.geschichte || {}).oetzi || 0) >= 1],
    ["fertig", () => false]
  ];
  const kapitel = id => ((S.geschichte || {})[id] || 0) >= 1;
  /* Schritt «verbessern»: Fehlt Nahrung und Wasser ist genug da, zeigt er auf den Jäger (Pfeil und Bogen) statt auf
     den Brunnen (Durchspielen 4.12.2026: «mehr Wasser» bei 179 Wasser und 0 Nahrung). Die Wahl bleibt für den Schritt. */
  let verbessernWahl = null;
  function verbessernGeb(){
    const z = Z();
    if (verbessernWahl && verbessernWahl.seed === z.seed) return verbessernWahl.g;
    const g = anzahl("jaeger") && !hat("bogen") && z.nahrung < 20 && z.wasser > 40 ? "jaeger" : "brunnen";
    verbessernWahl = {g, seed:z.seed};
    return g;
  }
  const SCHRITTE_2 = [
    ["weg", () => { const err = erreicht(); return [...Array(N).keys()].some(i => typ(i) === "e" && nachbarn(i).some(j => err.has(j))); }],
    ["mine", () => anzahl("mine") > 0],
    ["ofen", () => anzahl("ofen") > 0],
    ["handel", () => anzahl("handel") > 0],
    ["bronze", () => Z().bronzeGesamt >= WERTE.bronzeZiel || Z().axt >= 3],
    ["bronzeaxt", () => Z().axt >= 3],
    ["barren", () => (Z().barrenGesamt || 0) >= 1 || kapitel("bronze")],
    ["wachsen2", () => Z().maxLeute >= WERTE.ziel2],
    ["kap-bronze", () => kapitel("bronze")],
    ["fertig2", () => false]
  ];
  // Eisenzeit (Kelten): Bohnerz im Westtal finden und erreichen, dann je ein neuer Bau oder Schritt pro Aufgabe
  const SCHRITTE_3 = [
    ["erkunden", () => anzahl("grube") > 0 || bohnerz().some(i => sichtbar(erreicht()).has(i))],
    ["uebersetzen", () => { if (anzahl("grube") > 0) return true; const err = erreicht(); return bohnerz().some(i => err.has(i) || nachbarn(i).some(j => err.has(j))); }],
    ["grube", () => anzahl("grube") > 0],
    ["koehler", () => anzahl("koehler") > 0],
    ["rennofen", () => anzahl("rennofen") > 0],
    ["eisen", () => (Z().eisenGesamt || 0) >= WERTE.eisenZiel || Z().axt >= 4],
    ["schmiede", () => anzahl("schmiede") > 0],
    ["eisenaxt", () => Z().axt >= 4],
    ["schar", () => hat("schar")],   // Pflugschar aus Eisen: Felder geben mehr (Matty, 7.12.2026: Eisenzeit war zu kurz)
    ["niederwald", () => hat("niederwald")],
    ["wachsen3", () => Z().maxLeute >= WERTE.ziel3],
    ["kap-eisen", () => kapitel("eisen")],
    ["fertig3", () => false]
  ];
  // Industrialisierung: Wasserkraft, Fabrik, Handel mit Franken, Bahn, Dampf, Schule (Fabrikgesetz), Arbeiterhäuser
  const SCHRITTE_4 = [
    ["wasserrad", () => anzahl("wasserrad") > 0],
    ["spinnerei", () => anzahl("spinnerei") > 0],
    ["verkaufen", () => (Z().frankenGesamt || 0) >= WERTE.verkaufZiel],
    ["kontor", () => anzahl("kontor") > 0],
    ["bahnhof", () => anzahl("bahnhof") > 0],
    ["dampf", () => anzahl("dampf") > 0],
    ["schule", () => anzahl("schule") > 0],
    ["wachsen4", () => Z().maxLeute >= WERTE.ziel4],
    ["fertig4", () => false]
  ];
  const schritte = () => Z().epoche >= 4 ? SCHRITTE_4 : Z().epoche >= 3 ? SCHRITTE_3 : Z().epoche >= 2 ? SCHRITTE_2 : SCHRITTE_1;
  // Kraft für die Spinnereien: Wasserräder (nicht im Winter – der Bach friert) und Dampfmaschinen (mit Kohle)
  const dampfLaeuft = () => (Z().kohle || 0) > 0;
  function kraft(){ const p = personal(); return (istWinter() ? 0 : anzahl("wasserrad")) * WERTE.kraftJe + [...p.besetzt].filter(i => geb(i) === "dampf").length * (dampfLaeuft() ? WERTE.kraftJe : 0); }
  // Spinnereien, die gerade laufen (besetzt und mit Kraft)
  function laufendeSpinnereien(){ const p = personal(), k = kraft(); return [...p.besetzt].filter(i => geb(i) === "spinnerei").sort((a, b) => a - b).slice(0, k); }
  // Bohnerz: rote Erzkörner im Boden des Westtals (wie im Jura) – Felder fest pro Karte, ab der Eisenzeit
  const bohnerz = () => Z().bohnerz || [];
  const istBohnerz = i => bohnerz().includes(i);
  function bohnerzFelder(){
    const z = Z(), r = zufall((z.seed ^ 0x51ed27) >>> 0);
    const kand = [...Array(N).keys()].filter(i => cr(i)[0] <= 3 && cr(i)[1] >= 5 && cr(i)[1] <= 14 && "wdgl".includes(typ(i)) && !geb(i) && i !== z.nachbar).sort(() => r() - .5);   // nicht aufs Nachbardorf
    const wahl = [];
    for (const abst of [2, 1]) for (const i of kand) if (wahl.length < 3 && !wahl.includes(i) && wahl.every(j => abstand(i, j) >= abst)) wahl.push(i);
    return wahl;
  }
  const aktuellerSchritt = () => schritte().findIndex(([, f]) => !f());
  /* Bauliste wächst mit der Anleitung: am Anfang nur, was die Aufgabe braucht (Steinzeit ab Aufgabe Nr.) */
  const BAU_ALLE = ["brunnen", "feld", "jaeger", "huette", "holzfaeller", "lager", "stall", "speicher", "raeucher", "steg"];
  const BAU_AB = {brunnen:1, feld:2, jaeger:2, huette:3, holzfaeller:5, lager:6, speicher:7};   // Stall, Räucherhaus, Steg: siehe EXTRA
  const BAU_AB_2 = {ofen:2, handel:3};
  const BAU_AB_3 = {grube:2, koehler:3, rennofen:4, schmiede:6};
  const BAU_AB_4 = {wasserrad:0, spinnerei:1, kontor:3, bahnhof:4, dampf:5, schule:6};
  /* Bauten ohne eigene Aufgabe (Stall, Räucherhaus, Steg) werden einzeln vorgestellt – nie mehrere auf einmal:
     ab «Dorf wachsen» (Steinzeit) bzw. «Bronze sammeln» (Bronzezeit, z. B. nach Code-Start). Der nächste kommt,
     wenn der letzte gebaut ist oder nach 60 s. Gespeichert in z.neu (Liste der vorgestellten). */
  const EXTRA = ["stall", "raeucher", "steg"], NEU_PAUSE = 60;
  // Zeitalter, aus dem ein Gebäude stammt (Farbstreifen in der Bauliste: 1 Steinzeit … 4 Industrialisierung)
  const zeitVon = g => g in BAU_AB_4 ? 4 : g in BAU_AB_3 ? 3 : g in BAU_AB_2 || g === "mine" ? 2 : 1;
  const vorgestellt = g => (Z().neu || []).includes(g) || anzahl(g) > 0;
  const neuAb = () => Z().epoche >= 4 ? 99 : Z().epoche >= 3 ? 9 : Z().epoche >= 2 ? 4 : 9;
  function neuFreischalten(){
    const z = Z(), nr = aktuellerSchritt();
    if (besuch || nr < neuAb()) return;
    const offen = EXTRA.filter(g => !vorgestellt(g));
    for (const g of EXTRA) if (anzahl(g) > 0 && !(z.neu || []).includes(g)) (z.neu ||= []).push(g);   // schon gebaut: gilt als bekannt
    if (!offen.length) return;
    const letzter = z.neuLetzt;
    if (letzter && anzahl(letzter) === 0 && (z.zeit || 0) - (z.neuZeit || 0) < NEU_PAUSE) return;
    const g = offen[0];
    (z.neu ||= []).push(g); z.neuLetzt = g; z.neuZeit = z.zeit || 0;
    melden(t("neu-frei", {name:t("geb." + g), info:t("neu-info." + g)}), "gut"); ton("aufgabe", 1);
    panelStand = ""; aufgabeStand = "";
  }
  // Gerade neu vorgestellt und noch nicht gebaut → Hinweis in der Aufgabe und «NEU» am Bauknopf
  const neuAktuell = () => { const z = Z(), g = z.neuLetzt; return g && anzahl(g) === 0 && (z.zeit || 0) - (z.neuZeit || 0) < 2 * NEU_PAUSE ? g : ""; };
  function bauListe(){
    const nr = aktuellerSchritt(), basis = BAU_ALLE.filter(g => EXTRA.includes(g) ? vorgestellt(g) : (Z().epoche >= 2 || nr < 0 || nr >= BAU_AB[g] || anzahl(g) > 0));
    if (Z().epoche >= 4) return [...basis.filter(g => !["jaeger", "steg"].includes(g) || anzahl(g) > 0), ...Object.keys(BAU_AB_4).filter(g => nr < 0 || nr >= BAU_AB_4[g] || anzahl(g) > 0)];
    // Eisenzeit: Bronze-Ofen und Handel gibt es weiter, sobald eine Kupfermine steht
    if (Z().epoche >= 3) return [...basis, ...Object.keys(BAU_AB_2).filter(g => anzahl("mine") > 0 || anzahl(g) > 0), ...Object.keys(BAU_AB_3).filter(g => nr < 0 || nr >= BAU_AB_3[g] || anzahl(g) > 0)];
    if (Z().epoche >= 2) return [...basis, ...Object.keys(BAU_AB_2).filter(g => nr < 0 || nr >= BAU_AB_2[g] || anzahl(g) > 0)];
    return basis;
  }
  const bauNeu = g => { const nr = aktuellerSchritt(); return g === neuAktuell() || (Z().epoche >= 4 ? BAU_AB_4[g] === nr : Z().epoche >= 3 ? BAU_AB_3[g] === nr : Z().epoche >= 2 ? BAU_AB_2[g] === nr : BAU_AB[g] === nr && nr > 0); };
  /* Zeiger der Anleitung: welche Felder blinken, welche Knöpfe in der Bauliste leuchten */
  const ZIEL_BAU = {brunnen:["brunnen"], feld:["feld", "jaeger"], huette:["huette"], holzfaeller:["holzfaeller"], lager:["lager"], speicher:["speicher"], ofen:["ofen"], handel:["handel"],
    koehler:["koehler"], rennofen:["rennofen"], schmiede:["schmiede"], schar:["feld"], spinnerei:["spinnerei"], kontor:["kontor"], bahnhof:["bahnhof"], dampf:["dampf"], schule:["schule"]};
  // Weg zum Bohnerz: kürzester Weg vom Erreichten; Wasser braucht eine Brücke, Wald muss gefällt werden.
  // Liefert das erste Feld dieses Wegs, das noch nicht erreicht ist (dort zeigt der Pfeil hin).
  function wegZumErz(err, sicht){
    const ziele = new Set(bohnerz()), kosten = new Map(), von = new Map(), q = [];
    for (const i of err){ kosten.set(i, 0); q.push(i); }
    while (q.length){
      q.sort((a, b) => kosten.get(a) - kosten.get(b));
      const i = q.shift();
      if (ziele.has(i)){ let k = i; while (von.has(k) && !err.has(von.get(k))) k = von.get(k);
        // Eine Wiese wird erst betretbar, wenn daneben freies Land liegt: dann auf den Wald daneben zeigen (sonst Sackgasse)
        if (typ(k) === "g"){ const w = nachbarn(k).find(j => "wd".includes(typ(j)) && nachbarn(j).some(m => err.has(m))); if (w !== undefined) return w; }
        return k; }
      for (const j of nachbarn(i)){
        if ("feh".includes(typ(j))) continue;   // Fels und Haselsträucher bleiben stehen
        // Erster Schritt ins Wasser nur, wo eine Brücke erlaubt ist – sonst zeigt der Pfeil auf einen Bach ohne
        // Brücken-Knopf (7.12.2026: Eisenzeit hing bei «Mach einen Weg zum Bohnerz», 1 von 15 Zufallskarten)
        if (typ(j) === "b" && err.has(i) && !brueckebar(j, err)) continue;
        // (das erste Feld nach dem Erreichten ist immer sichtbar; dahinter darf der Weg durch den Nebel gehen)
        const c = kosten.get(i) + (typ(j) === "b" ? 3 : "wd".includes(typ(j)) ? 2 : 1);
        if (!kosten.has(j) || c < kosten.get(j)){ kosten.set(j, c); von.set(j, i); q.push(j); }
      }
    }
    return -1;
  }
  // Wartet ein Händler, zeigt immer ein Pfeil auf seinen Stand (zusätzlich zu den Pfeilen der Aufgabe, als letzter)
  function zeiger(){
    const r = zeigerAufgabe(), z = Z(), st = z?.haendler?.da && !besuch && !heute ? haendlerStand() : -1;
    return st >= 0 ? {...r, felder:[...r.felder.filter(f => f !== st), st]} : r;
  }
  function zeigerAufgabe(){
    const leer = {felder:[], bau:[]};
    if (besuch || heute) return leer;
    const z = Z(), [id] = schritte()[aktuellerSchritt()] || [], err = erreicht(), alle = [...Array(N).keys()];
    const nahe = (f, n, d = i => abstand(i, START)) => alle.filter(f).sort((a, b) => d(a) - d(b) || a - b).slice(0, n);
    const wald = () => z.liste.length ? [] : nahe(i => faellbar(i, err), 2);
    if (id === "baum") return {felder:wald(), bau:[]};
    if (id === "weg"){
      const erz = alle.filter(i => typ(i) === "e");
      return {felder:z.liste.length ? [] : nahe(i => faellbar(i, err), 2, i => Math.min(...erz.map(e => abstand(i, e)))), bau:[]};
    }
    if (id === "mine") return {felder:nahe(i => minebar(i, err), 2), bau:[]};
    if (id === "erkunden"){ const sicht = sichtbar(err), erz = bohnerz();
      return {felder:z.kunde ? [] : nahe(i => amNebelrand(i, sicht), 2, i => Math.min(...erz.map(e => abstand(i, e)))), bau:[]}; }
    if (id === "uebersetzen"){ const k = wegZumErz(err, sichtbar(err)); return {felder:k >= 0 && !z.liste.includes(k) ? [k] : [], bau:[]}; }
    if (id === "grube"){
      const erz = bohnerz().filter(i => !geb(i));
      if (z.holz < WERTE.kosten.grube) return {felder:wald(), bau:["grube"], holz:true};
      const offen = erz.filter(i => baubar(i, err)), zuFaellen = erz.filter(i => faellbar(i, err) && !z.liste.includes(i));
      return {felder:offen.length ? offen.slice(0, 2) : zuFaellen.slice(0, 2), bau:auswahl >= 0 && istBohnerz(auswahl) ? ["grube"] : []};
    }
    if (id === "eisenaxt" || id === "eisen" || id === "verkaufen"){ return {felder:[], bau:[]}; }
    if (id === "wasserrad"){
      if (z.holz < WERTE.kosten.wasserrad) return {felder:wald(), bau:["wasserrad"], holz:true};
      const amBach = i => nachbarn(i).some(j => typ(j) === "b"), ufer = i => baubar(i, err) && amBach(i);
      if (auswahl >= 0 && ufer(auswahl)) return {felder:[], bau:["wasserrad"]};
      const frei = nahe(ufer, 2);
      // kein freies Ufer: Wald am Bach fällen
      return {felder:frei.length ? frei : z.liste.some(amBach) ? [] : nahe(i => faellbar(i, err) && amBach(i), 2), bau:["wasserrad"]};
    }
    if (id === "niederwald"){ return {felder:auswahl >= 0 && geb(auswahl) === "koehler" ? [] : nahe(i => geb(i) === "koehler", 1), bau:[]}; }
    if (id === "schar" && anzahl("feld")){ return {felder:auswahl >= 0 && geb(auswahl) === "feld" ? [] : nahe(i => geb(i) === "feld", 1), bau:[]}; }
    if (id === "axt") return {felder:z.holz < WERTE.axtKosten[1] ? wald() : [], bau:[]};
    if (id === "verbessern"){ const g = verbessernGeb(), u = UPG.find(x => x.id === (g === "jaeger" ? "bogen" : "eimer"));
      return {felder:z.holz < u.kosten.holz ? wald() : auswahl >= 0 && geb(auswahl) === g ? [] : nahe(i => geb(i) === g, 1), bau:[]}; }
    // Dorf wachsen lassen: Zeiger auf das, was fehlt (Durchspielen 2, 4.12.2026: «Fehlt: Platz», aber kein Zeiger)
    const wg = id && id.startsWith("wachsen") ? wachsGrund() : "";
    const bau = wg === "grund-platz" ? ["huette"] : wg === "grund-wasser" ? ["brunnen"] : wg === "grund-nahrung" ? nahrungBau() : ZIEL_BAU[id];
    if (wg === "grund-holz") return {felder:wald(), bau:[]};
    if (!bau || !bau.length) return leer;
    if (z.holz < Math.min(...bau.map(g => WERTE.kosten[g]))) return {felder:wald(), bau, holz:true};
    if (auswahl >= 0 && baubar(auswahl, err)) return {felder:[], bau};
    const amWald = i => holzfaellerWald(i).length > 0;
    const f = nahe(i => baubar(i, err) && (id !== "holzfaeller" || amWald(i)), 3);
    const irgendwo = f.length ? f : nahe(i => baubar(i, err), 3);
    return {felder:irgendwo.length ? irgendwo : wald(), bau};   // kein Platz mehr: zuerst Wald fällen
  }
  // Standort-Vorschau: nur Anzeige, keine Änderungen an Baukosten, Produktion oder den
  // logischen Aufgabenzeigern (die auch beim Nachwachsen des Waldes verwendet werden).
  const standortGebaeude = ["brunnen", "jaeger", "holzfaeller"];
  const holzfaellerReichweite = () => WERTE.holzfaellerReichweite + (hat("holztransport") ? WERTE.holzfaellerReichweitePlus : 0);
  // Holzfäller gehen zu Fuss: Wald und Hasel sind begehbar, Fels und Erz nicht.
  // Wasser zählt ausschliesslich mit einer gebauten Brücke, nicht mit einem Einbaum.
  const holzFussFeld = (i, bruecken = true) => i >= 0 && i < N && ("lgwdh".includes(typ(i)) || (bruecken && typ(i) === "b" && geb(i) === "bruecke"));
  function holzFussWege(start, weite = N, bruecken = true){
    const wege = new Map();
    if (!holzFussFeld(start, bruecken)) return wege;
    wege.set(start, [start]);
    const rand = [start];
    for (let k = 0; k < rand.length; k++){
      const i = rand[k], weg = wege.get(i);
      if (weg.length - 1 >= weite) continue;
      for (const j of nachbarn(i)) if (!wege.has(j) && holzFussFeld(j, bruecken)){
        wege.set(j, [...weg, j]); rand.push(j);
      }
    }
    return wege;
  }
  function holzfaellerWald(i){
    const z = Z(), weite = holzfaellerReichweite(),
      nah = holzFussWege(i, weite, false), alle = holzFussWege(i, weite);
    // Zuerst auf dem eigenen Ufer arbeiten; erst danach die Brücke nehmen.
    return [...alle].filter(([j]) => "wd".includes(typ(j)) && !z.liste.includes(j))
      .map(([j, weg]) => ({j, weg:nah.get(j) || weg, nah:nah.has(j)}))
      .sort((a, b) => Number(b.nah) - Number(a.nah) || a.weg.length - b.weg.length ||
        (z.arbeit[b.j] || 0) - (z.arbeit[a.j] || 0) || a.j - b.j);
  }
  function standortWert(i, g){
    return g === "holzfaeller" ? holzfaellerWald(i).length : ertragAls(i, g)?.n || 0;
  }
  function standortText(i, g){
    if (g === "brunnen") return t(nachbarn(i).some(j => typ(j) === "b") ? "standort.brunnengut" : "standort.brunnennormal", {n:Math.round((WERTE.brunnenBach-1)*100)});
    if (g === "jaeger") return t("standort.jaeger", {n:Math.round(jagdAnteil(i) * 100)});
    if (g === "holzfaeller") return t("standort.holz", {n:holzfaellerWald(i).length});
    return "";
  }
  let bauplatzAnzeige = null, anzeigeZeiger = [];
  function bauplatzHinweis(err, ziele){
    if (heute || besuch) return null;
    const z = Z(), g = (wunschBau.length ? wunschBau : ziele.bau).find(g => standortGebaeude.includes(g) && bauListe().includes(g) && z.holz >= WERTE.kosten[g]);
    if (!g) return null;
    const felder = [...err].filter(i => baubar(i, err)).map(i => ({i, wert:standortWert(i,g)}));
    if (!felder.length) return null;
    const max = Math.max(...felder.map(f => f.wert));
    for (const f of felder){
      f.gut = g === "brunnen" ? nachbarn(f.i).some(j => typ(j) === "b") : max > 0 && f.wert === max;
      f.label = g === "holzfaeller" ? t("standort.baeume", {n:f.wert}) : t("standort.rate", {n:Math.round(f.wert*60)});
    }
    if (!felder.some(f => f.gut)) return null;
    // Maximal drei Zahlen, damit die Karte übersichtlich bleibt. Alle geeigneten Plätze behalten den grünen Rand.
    const beste = felder.filter(f => f.gut).sort((a,b) => abstand(a.i,START)-abstand(b.i,START)||a.i-b.i);
    const etiketten = new Set(beste.slice(0,3).map(f => f.i));
    return {g, felder:felder.map(f => ({i:f.i, gut:f.gut, label:etiketten.has(f.i)?f.label:""})), beste:beste.slice(0,3).map(f=>f.i)};
  }
  // Jahreszeit: läuft erst ab der Aufgabe «Holzlager» (Vorrat für den Winter), damit der Anfang ruhig bleibt
  // und der Winter genau dann kommt, wenn Vorräte das Thema sind
  const jahrLaeuft = () => Z().epoche >= 2 || aktuellerSchritt() >= 6;
  const imJahr = () => (Z().jahr || 0) % (WERTE.sommerS + WERTE.winterS);
  const istWinter = () => jahrLaeuft() && imJahr() >= WERTE.sommerS;
  // Feuerholz: eigener Faktor stufe().feuer (9.12.2026, Mittel/Schwer wie Einfach), sonst wie Essen stufe().verbrauch
  const feuerFaktor = () => stufe().feuer ?? stufe().verbrauch;
  const winterEinheit = () => WERTE.verbrauch.feuer * feuerFaktor() * stufe().winter;   // Holz/s eines Feuers im Winter
  const feuerProS = () => istWinter() ? winterEinheit() * (1 + WERTE.huetteHeizen * anzahl("huette")) : WERTE.verbrauch.feuer * feuerFaktor();

  const epocheText = () => Z().epoche >= 4 ? t("zeit.4") : Z().epoche >= 3 ? t("zeit.3") : Z().epoche >= 2 ? t("zeit.2") : t("zeit");

  /* ---------- Bilder (eigene SVG): siedlung-bilder.js (davor geladen) ---------- */
  const {HEX, FARBE, hexPunkte, HEX_OBEN, HEX_SEITE, dunkler, VARIANTE, variante, HEX_GROSS, baum, laubbaum, busch, stein, DEFS, IKON} = window.__erzweltSiedlungBilder;


  /* ---------- Darstellung ---------- */
  let ebene = null, auswahl = -1, gezeichnet = "", meldungUhr = 0, abbauFrage = -1;
  let wild = null, wildUhr = 0;
  let haendlerNeuBis = 0;   // gerade angekommen: Pfeil hüpft ein paar Sekunden stärker (nur Anzeige, nicht gespeichert)
  const haendlerNeu = () => !!Z()?.haendler?.da && performance.now() < haendlerNeuBis;
  let besuch = false, besuchTempo = 1;   // Dorf besuchen (nach dem Zeitsprung): nur anschauen, nichts läuft       // {i, art, rest} – Wildtier für ein paar Sekunden im Wald (nicht gespeichert)
  function ebeneBauen(){
    if (ebene) return ebene;
    ebene = document.createElement("div");
    ebene.id = "siedlung";
    ebene.hidden = true;
    ebene.innerHTML = `<header class="sd-kopf">
        <div class="sd-werte">${["holz", "wasser", "nahrung", "leute"].map(k =>
          `<span class="sd-wert sd-${k}" title="${t(k)}" role="button" tabindex="0" data-sd-chip="${k}">${IKON[k]}<b data-sd="${k}">0</b><i class="sd-marke" aria-hidden="true" hidden></i></span>`).join("")}</div>
        <button type="button" class="sd-einst" aria-label="${textVon("html.aria.einstellungen")}"></button></header>
      <div class="sd-werte sd-metall" hidden>${["erz", "eisenerz", "kupfer", "zinn", "bronze", "baumwolle", "garn", "franken", "kohle", "eisen", "barren"].map(k =>
          `<span class="sd-wert sd-${k}" title="${t(k)}">${IKON[k]}<b data-sd="${k}">0</b></span>`).join("")}</div>
      <section class="sd-aufgabe" aria-live="polite"></section>
      <div class="sd-brett"><div class="sd-meldung" role="status" hidden></div><div class="sd-blase" role="dialog" hidden></div><div class="sd-leiste"><div class="sd-jahreszeit" role="button" tabindex="0" data-sd-tun="chip" data-wert="jahreszeit" hidden></div><div class="sd-ort"></div><button type="button" class="sd-verlauf-knopf" data-sd-tun="verlauf" aria-label="${t("verlauf-knopf")}" title="${t("verlauf-knopf")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 1-6.4 2.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M3.5 3.5v5h5M12 7v5l3.5 2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><b class="sd-verlauf-zahl">0</b></button></div><div class="sd-verlauf" role="dialog" aria-modal="true" hidden></div><svg class="sd-leben" aria-hidden="true"></svg><svg class="sd-feldkarte" viewBox="0 0 ${(W3 * (SP + .5)).toFixed(1)} ${(1.5 * R * (ZE - 1) + 2 * R).toFixed(1)}" role="img" aria-label="${t("titel")}"></svg></div>
      <section class="sd-panel"></section>
      <div class="sd-zeitsprung" hidden></div>
      <div class="sd-winterkarte" role="dialog" aria-modal="true" hidden></div>`;
    document.getElementById("spiel").append(ebene);
    // Quer: Meldung in die Spalte links (unter die Aufgabe), hochkant: oben über der Karte
    const quer = matchMedia("(min-width:640px) and (min-aspect-ratio:5/4)");
    // Quer (Schul-PC): Meldung und Engpass-Blase in die linke Spalte unter die Aufgabe, die Karte bleibt frei
    const meldungPlatz = () => { const m = ebene.querySelector(".sd-meldung"), b = ebene.querySelector(".sd-blase");
      if (quer.matches){ ebene.querySelector(".sd-aufgabe").after(b, m); ebene.classList.add("sd-quer"); }
      else { ebene.querySelector(".sd-brett").prepend(m, b); ebene.classList.remove("sd-quer"); } };
    meldungPlatz(); quer.addEventListener?.("change", meldungPlatz);
    // Hochkant: Erz, Kupfer … als kleine Zähler in die obere Reihe (keine eigene Zeile mehr), Zahnrad nach unten in die Leiste
    const kopfOrdnen = () => { const kopf = ebene.querySelector(".sd-kopf"), metall = ebene.querySelector(".sd-metall"), einst = ebene.querySelector(".sd-einst"), leiste = ebene.querySelector(".sd-leiste");
      if (quer.matches){ kopf.after(metall); kopf.append(einst); ebene.classList.remove("sd-hoch"); }
      else { kopf.append(metall); leiste.append(einst); ebene.classList.add("sd-hoch"); } };
    kopfOrdnen(); quer.addEventListener?.("change", kopfOrdnen);
    const einst = ebene.querySelector(".sd-einst");
    einst.innerHTML = typeof IK !== "undefined" ? IK.zahnrad : "⚙";
    einst.addEventListener("click", () => document.getElementById("einstauf")?.click());
    // Zähler oben antippen: kurz erklären; «Leute» öffnet den Überblick beim Feuer
    const chipTippen = k => {
      if (besuch) return;
      const e = engpaesse()[k];
      // Leute: immer der Überblick am Feuer, bei einem Engpass dazu die Blase oben
      if (k === "leute"){ auswahl = START; abbauFrage = -1; alles(); if (e) blaseZeigen(k, e); return; }
      if (e){ blaseZeigen(k, e); return; }
      blaseZeigen(k, null);
    };
    ebene.querySelectorAll("[data-sd-chip]").forEach(el => {
      el.addEventListener("click", () => chipTippen(el.dataset.sdChip));
      el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " "){ e.preventDefault(); chipTippen(el.dataset.sdChip); } });
    });
    ebene.querySelector(".sd-brett > svg.sd-feldkarte").addEventListener("click", e => {
      const f = e.target.closest("[data-i]");
      if (f) feldTippen(+f.dataset.i);
      else if (auswahl >= 0) tun("abwaehlen");   // leere Stelle antippen schliesst die Karte
    });
    // Karte nach unten wischen schliesst sie (nur wenn ihr Inhalt oben steht, sonst scrollt man)
    { const panel = ebene.querySelector(".sd-panel"); let y0 = null, x0 = 0;
      // Touch-Ereignisse statt Pointer: beim Wischen bricht der Browser Pointer-Ereignisse ab, Touch läuft weiter
      panel.addEventListener("touchstart", e => { const p = e.touches[0]; y0 = panel.scrollTop <= 0 && e.touches.length === 1 ? p.clientY : null; x0 = p.clientX; }, {passive:true});
      panel.addEventListener("touchmove", e => { const p = e.touches[0]; if (y0 !== null && p.clientY - y0 > 70 && Math.abs(p.clientX - x0) < 50){ y0 = null; tun("abwaehlen"); } }, {passive:true});
      panel.addEventListener("touchend", () => { y0 = null; }, {passive:true}); }
    // Abbauen: gedrückt halten (0,7 s, Balken füllt sich) statt «Wirklich abbauen?»; kurz tippen zeigt den Hinweis.
    // Tastatur (Enter/Leertaste) behält die Nachfrage mit zweitem Drücken.
    { let uhr = 0, knopf = null;
      const los = () => { clearTimeout(uhr); knopf?.classList.remove("halten"); knopf = null; };
      ebene.addEventListener("pointerdown", e => { const k = e.target.closest("[data-sd-halten]"); if (!k || k.disabled) return;
        knopf = k; k.classList.remove("hinweis"); k.classList.add("halten"); uhr = setTimeout(() => { los(); abbauFrage = auswahl; tun("abbauen"); }, 700); });
      for (const ev of ["pointerup", "pointerleave", "pointercancel"]) ebene.addEventListener(ev, e => { if (!knopf) return;
        if (ev === "pointerup"){ const k = knopf; k.classList.add("hinweis"); setTimeout(() => k.classList.remove("hinweis"), 1600); }
        los(); }, true);
      ebene.addEventListener("click", e => { const k = e.target.closest("[data-sd-halten]"); if (k && e.detail === 0) tun(k.dataset.sdHalten); }); }
    ebene.addEventListener("click", e => {
      const b = e.target.closest("[data-sd-tun]");
      if (b && !b.disabled) tun(b.dataset.sdTun, b.dataset.wert);
      const kl = e.target.closest("[data-sd-klapp]");
      if (kl){ const k = kl.dataset.sdKlapp, wert = k === "mehr" ? kl.dataset.wert : k === "neu" ? neuAktuell() : nebenTipp(); klappOffen[k] = klappOffen[k] === wert ? null : wert;
        if (k === "mehr"){ panelStand = ""; panelZeichnen(); } else { aufgabeStand = ""; aufgabeZeichnen(); } return; }
      // Kompakt: Feld-Info antippen klappt die Zusatztexte auf und wieder zu
      const klapp = !b && document.body.dataset.fenster === "kompakt" && !e.target.closest("button, a, input, [data-geschichte]") && e.target.closest(".sd-panel");
      if (klapp) klapp.classList.toggle("sd-offen");
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !ebene.querySelector(".sd-verlauf").hidden) verlaufZeigen(false); });
    return ebene;
  }

  function brettZeichnen(){
    const z = Z(), err = erreicht(), sicht = heute ? new Set(Array.from({length:N}, (_, k) => k)) : sichtbar(err);
    const aufgabenZeiger = zeiger();
    bauplatzAnzeige = bauplatzHinweis(err, aufgabenZeiger);
    const haendler = z.haendler?.da && !besuch && !heute ? haendlerStand() : -1;
    anzeigeZeiger = bauplatzAnzeige && !baubar(auswahl,err) ? [...bauplatzAnzeige.beste, ...(haendler >= 0 && !bauplatzAnzeige.beste.includes(haendler) ? [haendler] : [])] : aufgabenZeiger.felder;
    const standorte = new Map((bauplatzAnzeige?.felder || []).map(f=>[f.i,f]));
    const schluessel = (heute ? "heute|" : "") + z.typ + JSON.stringify(z.geb) + z.liste.join(",") + "|" + auswahl + "|" + z.epoche + "|" + (wild ? wild.i + wild.art : "")
      + "|" + [...sicht].length + "|" + (z.kunde ? z.kunde.ziel : "") + "|" + JSON.stringify(z.nuss || {}) + "|" + anzeigeZeiger.join(",") + "|" + JSON.stringify(bauplatzAnzeige) + "|" + Object.keys(z.geb).map(k => fischtAmWasser(+k) ? reuseStand(+k) : "").join("")
      + "|" + (z.haendler ? [z.haendler.da, z.haendler.weg > 0, z.haendler.geduld, z.haendler.art, haendlerNeu()].join(",") : "");
    if (schluessel === gezeichnet) return;
    gezeichnet = schluessel;
    // Kamera folgt dem Erkundeten: sichtbare Felder plus ein Nebelring, mindestens 5 Felder breit
    const blick = heute ? sichtbar(err) : sicht;   // «heute»: gleicher Ausschnitt wie damals
    const rand = new Set(blick); for (const i of blick) for (const j of nachbarn(i)) rand.add(j);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const i of rand){ const [x, y] = mitte(i); x0 = Math.min(x0, x - W3 / 2); x1 = Math.max(x1, x + W3 / 2); y0 = Math.min(y0, y - R); y1 = Math.max(y1, y + R); }
    const minB = W3 * 5.5, minH = R * 7;
    if (x1 - x0 < minB){ const m = (x0 + x1) / 2; x0 = m - minB / 2; x1 = m + minB / 2; }
    if (y1 - y0 < minH){ const m = (y0 + y1) / 2; y0 = m - minH / 2; y1 = m + minH / 2; }
    // «bewegt»/«zeiger»: alles, was sich dauernd bewegt (Flamme, Axt, Wildtier, Zeiger, Kundschafter), kommt auf die kleine
    // Ebene .sd-leben. Eine Bewegung im grossen Brett zwingt den Browser, alle ≈ 1700 Formen neu zu vermessen und zu malen.
    let html = DEFS, nebel = "", wolken = "", oben = "", bewegt = "", zeigerHtml = "";
    for (let i = 0; i < N; i++){
      const [x, y] = mitte(i), sieht = sicht.has(i), g = geb(i), ty = typ(i);
      if (!sieht && (x < x0 - W3 * 1.5 || x > x1 + W3 * 1.5 || y < y0 - R * 2 || y > y1 + R * 2)) continue;   // Nebel ausserhalb des Ausschnitts nicht zeichnen
      const pos = `transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"`;
      // Nebel: eine zusammenhängende, weiche Wand (alle Nebelfelder in einer weichgezeichneten Gruppe)
      if (!sieht){
        nebel += `<g class="sd-feld nebel" data-i="${i}" ${pos}><polygon points="${HEX_GROSS}" fill="#24363b"/></g>`;
        if ((i * 7 + 3) % 4 === 0) wolken += `<use href="#sd-nebel" ${pos} x="-34" y="-34" width="68" height="68"/>`;
        if (i === auswahl) oben += `<polygon ${pos} points="${HEX}" fill="none" stroke="#f5b73d" stroke-width="3"/>`;
        if (z.kunde && z.kunde.ziel === i) zeigerHtml += `<g class="sd-kunde-marke" style="${kundeOrt()}"><use href="#sd-kundschafter" x="-11" y="-11" width="22" height="22"/></g>`;
        continue;
      }
      const kann = faellbar(i, err) || baubar(i, err) || minebar(i, err) || (sammelbar(i, err) && nussBereit(i));
      const platz = standorte.get(i);
      html += `<g class="sd-feld${kann ? " kann" : ""}${platz ? platz.gut ? " sd-standort-gut" : " sd-standort-normal" : ""}${i === auswahl ? " gewaehlt" : ""}" data-i="${i}" ${pos}>
        ${(() => { const f = heute && (g || ty === "l") && g !== "bruecke" ? FARBE.g : FARBE[ty];
          return `<polygon points="${HEX_SEITE}" fill="${dunkler(f, .62)}"/><polygon points="${HEX_OBEN}" fill="${f}"/><polygon points="${HEX_OBEN}" fill="url(#sd-licht)"/>`; })()}`;
      {
        const grund = ty === "e" ? (z.epoche >= 2 && !g ? "e" : "f") : g === "bruecke" ? "b" : heute && (g || ty === "l") ? "g" : (g ? "platz" : ty);
        html += `<use href="#sd-${variante(grund, i)}" x="-24" y="-24" width="48" height="48"/>`;
        // Wellen auf freiem Wasser: auf der kleinen Ebene (im Brett liess ihre Bewegung jedes Bild alle Wasserfelder neu rechnen)
        if (grund === "b" && !g){ const wx = (x - 24).toFixed(1), wy = (y - 24).toFixed(1);
          bewegt += `<use class="sd-welle" href="#sd-welle-a" x="${wx}" y="${wy}" width="48" height="48"/><use class="sd-welle zwei" href="#sd-welle-b" x="${wx}" y="${wy}" width="48" height="48"/>`; }
        if (!g && z.epoche === 3 && istBohnerz(i) && !heute) html += `<use class="sd-erzboden" href="#sd-bohnerz" x="-24" y="-24" width="48" height="48"/>`;
        if (i === z.nachbar && !g) html += `<use class="sd-geb-bild" data-bild="nachbar" href="#sd-nachbar" x="-28" y="-29" width="56" height="56"/>`;
        if (g) html += `<use class="sd-geb-bild${stillgelegt(i) ? " sd-still" : ""}" data-bild="${bild(i)}" href="#sd-${bild(i)}" x="-28" y="-29" width="56" height="56"/>`;
        if (g && bild(i) === "feuer") bewegt += `<use href="#sd-flammen" x="${(x - 28).toFixed(1)}" y="${(y - 29).toFixed(1)}" width="56" height="56"/>`;
        if (g && !heute && UPG.some(u => u.geb === g && hat(u.id))) html += `<use href="#sd-upg-marke" x="8" y="-20" width="12" height="12"/>`;
        if (g && !heute && fischtAmWasser(i) && reuseStand(i)) html += `<g class="sd-reuse-marke${reuseStand(i) >= WERTE.reuseMax ? " voll" : ""}" transform="translate(-19 1)"><circle r="8"/><text y="3.5">${reuseStand(i)}</text></g>`;
        if (z.liste.includes(i) || z.arbeit[i]){
          const anteil = Math.min(1, (z.arbeit[i] || 0) / WERTE.arbeit[ty]);
          html += `<circle r="10" fill="#0b3648cc"/><circle class="sd-ring" data-ring="${i}" r="10" fill="none" stroke="#f5b73d" stroke-width="3"
            stroke-dasharray="${(anteil * 62.8).toFixed(1)} 62.8" transform="rotate(-90)"/>`;
          const axt = `<use class="${z.arbeit[i] ? "sd-hack" : ""}" href="#sd-axt" x="-8" y="-8" width="16" height="16"/>`;
          if (z.arbeit[i]) bewegt += `<g ${pos}>${axt}</g>`; else html += axt;
        }
        if (wild && wild.i === i) bewegt += `<g ${pos}><g class="sd-wild"><circle r="15" fill="#fff6d6" opacity=".85"/><use href="#sd-wild-${wild.art}" x="-13" y="-13" width="26" height="26"/></g></g>`;
      }
      html += `<polygon class="sd-rand" points="${HEX_OBEN}"/>${platz?.label ? `<g class="sd-standort-label" pointer-events="none"><rect x="-20" y="3" width="40" height="14" rx="4"/><text y="13" text-anchor="middle">${platz.label}</text></g>` : ""}</g>`;
    }
    // Zeiger der Anleitung: blinkender Rand und hüpfender Pfeil über den passenden Feldern
    for (const i of anzeigeZeiger){   // Wildtiere ohne Pfeil: sie bleiben dafür länger (wildDa)
      const [x, y] = mitte(i), amHaendler = z.haendler?.da && i === haendlerStand(), hoch = amHaendler ? -44 : 0, farbe = amHaendler ? "#8dffcb" : standorte.get(i)?.gut ? "#77ed9b" : "#ffd23f";   // beim Händler über Sprechblase und Wolken
      zeigerHtml += `<g class="sd-zeiger${amHaendler ? " haendler" : ""}${amHaendler && haendlerNeu() ? " neu" : ""}" data-i="${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" pointer-events="none"><polygon class="sd-zeiger-rand" points="${HEX}" fill="none" stroke="${farbe}" stroke-width="4"/>
        <g class="sd-zeiger-pfeil"><path transform="translate(0 ${hoch})" d="M-5 -36 h10 v9 h6 l-11 12 l-11 -12 h6z" fill="${farbe}" stroke="#3a2a00" stroke-width="1.6" stroke-linejoin="round"/></g></g>`;
    }
    html += `<g class="sd-nebelwand" filter="url(#sd-weich)">${nebel}</g><g class="sd-wolken" pointer-events="none">${wolken}</g>${oben}`;
    const svg = ebene.querySelector(".sd-brett > svg.sd-feldkarte");
    svg.innerHTML = html;
    svg.setAttribute("viewBox", [x0, y0, x1 - x0, y1 - y0].map(n => n.toFixed(1)).join(" "));
    const leben = lebenGeruest();
    leben.querySelector(".sd-bewegt-ebene").innerHTML = bewegt;
    leben.querySelector(".sd-zeiger-ebene").innerHTML = zeigerHtml + haendlerMarke();
    window.__erzweltDorf3d?.neu?.();   // 3D-Brett (dorf-3d.js) neu aufbauen
    leben.setAttribute("viewBox", svg.getAttribute("viewBox"));
  }

  /* ---------- Leben im Dorf: Leute am Feuer und bei den Hütten, Holzträger, Rauch ----------
     Eigene SVG-Ebene über dem Brett (gleiche viewBox), damit das Brett nicht neu gezeichnet wird. */
  const LEBEN_DEFS = `<defs>
    <symbol id="sd-mensch" viewBox="-6 -12 12 16"><circle cx="0" cy="-8.6" r="2.4" fill="#f2c18d"/><path d="M-2.4 -9.6 q2.4 -2.6 4.8 0" fill="#5a3a1c"/>
      <path d="M-3 -6 Q0 -7.4 3 -6 L3.4 0 H-3.4Z" fill="#9c6b3e"/><path d="M-1.6 0 v3.4 M1.6 0 v3.4" stroke="#5a3a1c" stroke-width="1.5" stroke-linecap="round"/></symbol>
    <symbol id="sd-traeger" viewBox="-8 -14 16 18"><g transform="rotate(-8)"><rect x="-7" y="-12" width="13" height="3.2" rx="1.6" fill="#a57240"/><ellipse cx="6" cy="-10.4" rx="1.3" ry="1.6" fill="#e3c08d"/></g>
      <circle cx="0" cy="-8.4" r="2.4" fill="#f2c18d"/><path d="M-3 -6 Q0 -7.4 3 -6 L3.4 0 H-3.4Z" fill="#7d5532"/>
      <path d="M-1.6 0 v3.4 M1.6 0 v3.4" stroke="#5a3a1c" stroke-width="1.5" stroke-linecap="round"/></symbol>
    <!-- Wellen auf dem Wasser: zwei Kämme pro Feld, je ein eigenes Bild, dessen Deckkraft pulsiert (siehe brettZeichnen) -->
    <symbol id="sd-welle-a" viewBox="-24 -24 48 48"><path d="M-14 -7 q3.5 -3 7 0 t7 0" fill="none" stroke="#e8f6ff" stroke-linecap="round" stroke-width="1.5" opacity=".8"/></symbol>
    <symbol id="sd-welle-b" viewBox="-24 -24 48 48"><path d="M-2 4 q3.5 -3 7 0 t7 0" fill="none" stroke="#e8f6ff" stroke-linecap="round" stroke-width="1.5" opacity=".8"/></symbol>
    <!-- Flamme hier, nicht im Brett: ein bewegtes Symbol im Brett liesse das ganze Brett jedes Bild neu vermessen -->
    <symbol id="sd-flammen" viewBox="-24 -24 48 48"><g class="sd-flamme"><path d="M0 -14 C6 -6 8 0 3 5 C1 2 -1 2 -3 5 C-8 0 -5 -6 0 -14Z" fill="#f08c2e"/><path d="M0 -6 C3 -2 3 2 1 4 C0 2 -1 2 -2 4 C-3 1 -2 -2 0 -6Z" fill="#ffd66b"/></g></symbol>
    <symbol id="sd-rauch" viewBox="-6 -14 12 16"><g fill="#e8eef0"><circle class="sd-rauch1" cx="0" cy="-2" r="2.2"/><circle class="sd-rauch2" cx="1" cy="-2" r="2.6"/></g></symbol></defs>`;
  let lebenStand = "";
  function lebenGeruest(){
    const leben = ebene.querySelector(".sd-leben");
    if (!leben.querySelector(".sd-zeiger-ebene")) leben.innerHTML = LEBEN_DEFS
      + `<g class="sd-bewegt-ebene"></g><g class="sd-bewohner-ebene"></g><g class="sd-traeger-ebene"></g><g class="sd-zeiger-ebene"></g>`;
    return leben;
  }
  function lebenZeichnen(){
    const z = Z(), leben = lebenGeruest();
    const bewohner = leben.querySelector(".sd-bewohner-ebene");
    const orte = [START, ...Object.keys(z.geb).map(Number).filter(i => i !== START && z.geb[i] === "huette"),
      ...Object.keys(z.geb).map(Number).filter(i => !["feuer", "huette", "mine", "bruecke"].includes(z.geb[i]))];
    const n = Math.min(z.leute, 14);
    const stand = n + "|" + orte.join(",");
    if (stand === lebenStand) return;
    const vorher = bewohner.querySelectorAll(".sd-bewohner").length;
    lebenStand = stand;
    let html = "";
    for (let k = 0; k < n; k++){
      const ort = orte[k % orte.length], [x, y] = mitte(ort), w = k * 2.39 + (ort === START ? 0 : 1), r = ort === START ? 15 : 13;
      const neu = vorher > 0 && k >= vorher;
      html += `<use class="sd-bewohner${neu ? " neu" : ""}" href="#sd-mensch" style="animation-delay:${(k * .37 % 2).toFixed(2)}s" x="${(x + Math.cos(w) * r - 4).toFixed(1)}" y="${(y + Math.sin(w) * r * .7 - 6).toFixed(1)}" width="8" height="11"/>`;
    }
    for (const i of Object.keys(z.geb).map(Number).filter(i => z.geb[i] === "huette")){
      const [x, y] = mitte(i);
      html += `<use class="sd-rauchwolke" href="#sd-rauch" x="${(x + 2).toFixed(1)}" y="${(y - 26).toFixed(1)}" width="10" height="13"/>`;
    }
    bewohner.innerHTML = html;
  }
  // Ein kleiner Vogelschwarm zieht ab und zu über das Dorf (nur mit Bewegung)
  let vogelUhr = 20 + Math.random() * 20;
  function voegel(dt){
    vogelUhr -= dt;
    if (vogelUhr > 0) return;
    vogelUhr = 35 + Math.random() * 25;
    if (typeof OPT !== "undefined" && OPT.anim === 0) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const g = ebene?.querySelector(".sd-leben .sd-traeger-ebene"), vb = ebene?.querySelector(".sd-leben")?.viewBox?.baseVal;
    if (!g || !vb || !vb.width) return;
    const schwarm = document.createElementNS("http://www.w3.org/2000/svg", "g");
    schwarm.setAttribute("class", "sd-vogel");
    schwarm.innerHTML = [[0, 0, 1], [-7, 4, .8], [-6, -5, .85], [-13, 1, .7]].map(([x, y, k]) =>
      `<path d="M${x - 3 * k} ${y} q${1.5 * k} ${-2 * k} ${3 * k} 0 q${1.5 * k} ${-2 * k} ${3 * k} 0" fill="none" stroke="#24363b" stroke-width="1.1" stroke-linecap="round"/>`).join("");
    g.append(schwarm);
    const y0 = vb.y + vb.height * (.2 + Math.random() * .4), links = Math.random() < .5;
    const xa = links ? vb.x - 20 : vb.x + vb.width + 20, xb = links ? vb.x + vb.width + 20 : vb.x - 20;
    if (!links) schwarm.style.scale = "-1 1";
    const a = schwarm.animate([{transform:`translate(${xa}px,${y0}px)`}, {transform:`translate(${(xa + xb) / 2}px,${y0 - vb.height * .08}px)`}, {transform:`translate(${xb}px,${y0 + vb.height * .04}px)`}],
      {duration:9000, easing:"linear"});
    a.onfinish = () => schwarm.remove();
  }
  function holzTragen(von){
    if (!ebene || typeof OPT !== "undefined" && OPT.anim === 0) return;
    const g = ebene.querySelector(".sd-leben .sd-traeger-ebene");
    if (!g) return;
    const lager = [START, ...Object.keys(Z().geb).map(Number).filter(i => Z().geb[i] === "lager")].sort((a, b) => abstand(von, a) - abstand(von, b))[0];
    const [x0, y0] = mitte(von), [x1, y1] = mitte(lager);
    const el = document.createElementNS("http://www.w3.org/2000/svg", "use");
    el.setAttribute("href", "#sd-traeger"); el.setAttribute("width", "11"); el.setAttribute("height", "12");
    el.setAttribute("x", "-5.5"); el.setAttribute("y", "-10");
    g.append(el);
    const dauer = 900 + abstand(von, lager) * 650;
    const a = el.animate([{transform:`translate(${x0}px,${y0}px)`}, {transform:`translate(${x1}px,${y1 + 6}px)`}], {duration:dauer, easing:"ease-in-out"});
    a.onfinish = () => el.remove();
  }
  function ringeAktualisieren(){
    for (const el of ebene.querySelectorAll("[data-ring]")){
      const i = +el.dataset.ring, anteil = Math.min(1, (Z().arbeit[i] || 0) / (WERTE.arbeit[typ(i)] || 10));
      el.setAttribute("stroke-dasharray", (anteil * 62.8).toFixed(1) + " 62.8");
    }
  }

  function kopfZeichnen(){
    const z = Z();
    const setze = (k, v) => { const el = ebene.querySelector(`[data-sd="${k}"]`); if (el.textContent !== v) el.textContent = v; };
    // Menge gross, Platz klein und blass («14/19» = 14 Leute, Platz für 19) – damit es nicht wie das Aufgabenziel aussieht
    const setzePlatz = (k, n, kap) => { const el = ebene.querySelector(`[data-sd="${k}"]`), h = `${n}<small class="sd-kap">/${kap}</small>`; if (el.innerHTML !== h) el.innerHTML = h; };
    setzePlatz("holz", zahl(z.holz), holzPlatz()); setze("wasser", zahl(z.wasser)); setze("nahrung", zahl(z.nahrung)); setzePlatz("leute", z.leute, platz());
    ebene.querySelector(".sd-werte .sd-leute").title = t("leute-titel", {n:z.leute, platz:platz()});
    // Balken bis zur nächsten Person (grau, wenn das Wachsen stillsteht)
    const chip = ebene.querySelector(".sd-leute");
    let balken = chip.querySelector(".sd-wachs");
    if (!balken){ chip.insertAdjacentHTML("beforeend", `<i class="sd-wachs" aria-hidden="true"><i></i></i>`); balken = chip.querySelector(".sd-wachs"); }
    const anteil = besuch ? 0 : Math.min(1, z.wachsen / stufe().wachsenS);
    balken.firstChild.style.width = (anteil * 100).toFixed(1) + "%";
    chip.classList.toggle("stopp", !besuch && !!wachsGrund());
    const metall = ebene.querySelector(".sd-metall");
    metall.hidden = z.epoche < 2;
    if (z.epoche >= 2){ for (const k of ["erz", "eisenerz", "kupfer", "zinn", "bronze", "baumwolle", "garn", "franken", "kohle", "eisen", "barren"]) setze(k, zahl(z[k] || 0));
      const kohleChip = ebene.querySelector(".sd-metall .sd-kohle"); if (kohleChip) kohleChip.title = t(z.epoche >= 4 ? "steinkohle" : "kohle");
      // Zähler erscheinen nacheinander, wenn die Aufgabe sie einführt (Erz mit der Mine, Kupfer mit dem Ofen, Zinn mit dem Handel …;
      // Eisenzeit: Eisenerz mit der Grube, Kohle mit dem Köhler, Eisen mit dem Rennofen; von der Bronze nur Bronze und
      // Barren, solange Mine, Ofen oder Handel stehen (sonst wird die Leiste zu lang); Kupfererz, Kupfer, Zinn im Gebäude)
      const nie = 1e9, nr = aktuellerSchritt(), bronzeKette = anzahl("mine") + anzahl("ofen") + anzahl("handel") > 0 ? 0 : nie;
      const ab = z.epoche >= 4 ? {baumwolle:1, garn:1, franken:2, kohle:5, barren:99, erz:nie, eisenerz:nie, kupfer:nie, zinn:nie, bronze:nie, eisen:nie}
        : z.epoche >= 3 ? {eisenerz:2, kohle:3, eisen:4, bronze:bronzeKette, barren:bronzeKette, erz:nie, kupfer:nie, zinn:nie, baumwolle:nie, garn:nie, franken:nie}
        : {erz:0, kupfer:2, zinn:3, bronze:4, barren:6, eisenerz:nie, kohle:nie, eisen:nie, baumwolle:nie, garn:nie, franken:nie};
      for (const [k, s2] of Object.entries(ab)){ const el = ebene.querySelector(".sd-metall .sd-" + k), da = s2 < nie && (nr < 0 || nr >= s2 || (z[k] || 0) > 0); if (el.hidden === da) el.hidden = !da; } }
    ebene.querySelector(".sd-wasser").classList.toggle("leer", z.wasser <= 0);
    ebene.querySelector(".sd-nahrung").classList.toggle("leer", z.nahrung <= 0);
    ebene.querySelector(".sd-holz").classList.toggle("leer", z.holz <= 0);
    markenZeigen();
    ebene.querySelector(".sd-nahrung").classList.toggle("verdirbt", z.nahrung > vorratSchutz() + 1);
    // Jahreszeit oben links auf dem Brett, Schnee im Winter
    const jz = ebene.querySelector(".sd-jahreszeit"), laeuft = jahrLaeuft() && !besuch, winter = laeuft && istWinter();
    jz.hidden = !laeuft;
    if (laeuft){
      const rest = Math.ceil(winter ? WERTE.sommerS + WERTE.winterS - imJahr() : WERTE.sommerS - imJahr());
      // Leistung: Gerüst nur beim Wechsel Sommer/Winter neu, sonst nur die Sekunden (jedes Schreiben lässt das Brett neu messen)
      if (jz.dataset.zeit !== (winter ? "w" : "s")){
        jz.dataset.zeit = winter ? "w" : "s";
        jz.innerHTML = `${IKON[winter ? "winter" : "sommer"]}<b class="sd-jz-name">${t(winter ? "winter" : "sommer")}</b> <span class="sd-jz-rest"></span><i class="sd-marke" aria-hidden="true" hidden></i>`;
      }
      const restText = t(winter ? "winter-rest" : "sommer-rest", {s:rest}), restEl = jz.querySelector(".sd-jz-rest");
      if (restEl.textContent !== restText) restEl.textContent = restText;
    }
    ebene.querySelector(".sd-brett").classList.toggle("winter", winter);
    if (laeuft) markenZeigen();
  }

  let aufgabeStand = "", letzteAufgabe = null, wirdGehackt = false;
  const anmarsch = {}, anmarschZeit = i => 1.5 + 1.6 * abstand(i, START);   // Sekunden zum Baum (nicht gespeichert)
  const helferAmBaum = (i, frei) => { const k = Z().liste.indexOf(i); return k < 0 ? 0 : Math.max(0, Math.min(WERTE.proBaum, frei - k * WERTE.proBaum)); };
  const tonZuletzt = {}, tonUhr = {knistern:.5, vogel:5, maeh:9, wind:3, pickel:3, hacken:.4, amboss:2};
  let aufOffen = true, aufZuletzt = "", aufUhr = 0;
  const aufQuer = matchMedia("(min-width:640px) and (min-aspect-ratio:5/4)");
  function aufZuklappen(){
    if (aufQuer.matches) return;
    if (auswahl >= 0){ aufUhr = setTimeout(aufZuklappen, 2000); return; }
    aufOffen = false; aufgabeZeichnen();
  }
  // Zugeklappt: nur der erste Satz (+ Fortschritt wie «20/43»), Rest mit ▾ – ohne «…», nichts wird mitten im Wort gekürzt
  function aufgabeKurz(text){
    if (aufOffen) return text;
    const m = String(text).match(/^([^<]*?[.!?])\s+(\S[\s\S]*)$/);
    if (!m) return text;
    const bleibt = (m[2].match(/<b>[^<]*<\/b>|<small class="sd-grund">[\s\S]*?<\/small>/g) || []).join(" ");
    return `${m[1]}${bleibt ? " " + bleibt : ""} <button type="button" class="sd-auf-mehr" data-sd-tun="aufgabe-auf" aria-label="${t("mehr")}" aria-expanded="false">▾</button>`;
  }
  // Holz für die Bauaufgabe: das billigste Gebäude, das sie erfüllt (Feld oder Jäger: 24, nicht 30), wie bei den Zeigern
  const bauKosten = id => { if (id === "axt") return WERTE.axtKosten[1]; const l = (ZIEL_BAU[id] || [id]).map(g => WERTE.kosten[g]).filter(Boolean); return l.length ? Math.min(...l) : 0; };
  function aufgabeZeichnen(){
    if (besuch){
      if (aufgabeStand === "besuch|" + heute) return;
      aufgabeStand = "besuch|" + heute;
      ebene.querySelector(".sd-ort").innerHTML = "";
      ebene.querySelector(".sd-aufgabe").innerHTML = `<small><b class="sd-dorfname">${dorf()}</b> · ${heute ? t("heute-art") : t("besuch-art", {zeit:epocheText()})}</small>
        <p>${heute ? t("heute-text", {dorf:dorf()}) : t("besuch-text")}</p>
        <div class="sd-zeitwahl" role="radiogroup" aria-label="${t("zeitwahl")}">
          <button type="button" role="radio" data-sd-tun="damals" aria-checked="${!heute}">${t("damals-knopf")}</button>
          <button type="button" role="radio" data-sd-tun="heute" aria-checked="${heute}">${t("heute-knopf")}</button></div>
        <button type="button" class="sd-knopf" data-sd-tun="besuch-ende">${t("besuch-zurueck")}</button>`;
      return;
    }
    const liste = schritte(), nr = aktuellerSchritt(), [id] = liste[nr], z = Z();
    // Neuer Schritt: einmal ganz zeigen. Nur hochkant nach 8 s auf den ersten Satz zuklappen, und nur, wenn gerade
    // kein Feld gewählt ist: Sonst verschiebt sich die Bauliste unter dem Finger (Fehlklick). Quer bleibt sie offen.
    const aufId = z.epoche + "/" + nr;
    if (aufId !== aufZuletzt){ aufZuletzt = aufId; aufOffen = true; clearTimeout(aufUhr); aufUhr = setTimeout(aufZuklappen, 8000); }
    const fehlHolz = Math.max(0, bauKosten(id) - z.holz), holzHinweis = fehlHolz ? holzEta(fehlHolz) : "";
    const industrie = id === "verkaufen" ? industrieFortschritt(true) : "";
    const bronzePhase = z.epoche === 2 && ["handel","bronze","bronzeaxt","barren"].includes(id);
    const bronzePlan = bronzePhase ? bronzePlanHtml() : "";
    const bronzePersonal = z.epoche === 2 ? bronzePersonalHtml() : "";
    const bronzeHilfe = bronzePhase && id !== "bronze" && ["bronzeaxt","barren"].includes(id)
      && z.bronze < (id === "bronzeaxt" ? WERTE.bronzeAxt : WERTE.barrenBronze) ? bronzeFortschritt() : "";
    const eisenPhase = z.epoche === 3 && ["grube","koehler","rennofen","eisen","schmiede","eisenaxt","schar"].includes(id);
    const eisenPlan = eisenPhase ? eisenPlanHtml() : "";
    const eisenPersonal = z.epoche === 3 ? produktionsPersonalHtml(["grube","koehler","rennofen","schmiede"],"eisen") : "";
    const eisenHilfe = eisenPhase && (id === "eisenaxt" && (z.eisen||0) < WERTE.eisenAxt || id === "schar" && (z.eisen||0) < UPG.find(u=>u.id==="schar").kosten.eisen) ? eisenFortschritt() : "";
    const stand = neuAktuell() + "|" + z.epoche + "|" + nr + "|" + z.maxLeute + "|" + (id === "axt" && z.holz >= WERTE.axtKosten[1]) + "|" + (id === "bronzeaxt" && z.bronze >= WERTE.bronzeAxt) + "|" + (id === "bronze" ? Math.floor(z.bronzeGesamt) : "") + "|" + (z.barren || 0) + "|" + (id === "barren" && z.bronze >= WERTE.barrenBronze) + "|" + z.name + "|" + (id === "bronze" ? bronzeFortschritt() : "") + "|" + (id.startsWith("wachsen") ? wachsGrund() + z.leute : "") + "|" + (id.startsWith("wachsen") || id === "bronze" || id === "eisen" ? nebenTipp() : "")
      + "|" + (id === "eisen" ? Math.floor(z.eisenGesamt || 0) + eisenFortschritt() : "") + "|" + (id === "eisenaxt" && (z.eisen || 0) >= WERTE.eisenAxt)
      + "|" + bronzePlan + "|" + bronzePersonal + "|" + bronzeHilfe + "|" + eisenPlan + "|" + eisenPersonal + "|" + eisenHilfe
      + "|" + (id === "verkaufen" ? Math.floor(z.garn || 0) + "/" + Math.floor(z.frankenGesamt || 0) + "/" + Math.floor(z.baumwolle || 0) + industrie : "") + "|" + (id === "spinnerei" || id === "dampf" ? istWinter() : "")
      + "|" + (fehlHolz ? Math.ceil(fehlHolz) + holzHinweis : "") + "|" + nebenTipp() + "|" + JSON.stringify(klappOffen) + "|" + aufOffen
      + "|" + (id === "erkunden" && !z.kunde ? Math.max(0, Math.ceil(stufe().kunde.n - z.nahrung)) : "");
    if (stand === aufgabeStand) return;
    aufgabeStand = stand;
    if (letzteAufgabe && letzteAufgabe[0] === z.epoche && nr > letzteAufgabe[1]) ton("aufgabe", 1);
    letzteAufgabe = [z.epoche, nr];
    let knopf = "";
    if (id === "oetzi") knopf = `<button type="button" class="sd-knopf" data-geschichte="oetzi">${t("kapitel-lesen")}</button>`;
    if (id === "axt"){
      const k = WERTE.axtKosten[1];
      knopf = `<button type="button" class="sd-knopf" data-sd-tun="axt" ${Z().holz < k ? "disabled" : ""}>${knopfPreis(t("axt-verbessern", {axt:t("axt.1"), holz:k}))}</button>`;
    }
    if (id === "fertig") knopf = `<button type="button" class="sd-knopf" data-sd-tun="bronzezeit">${t("weiter-bronzezeit")}</button>`;
    if (id === "bronzeaxt") knopf = `<button type="button" class="sd-knopf" data-sd-tun="bronzeaxt" ${z.bronze < WERTE.bronzeAxt ? "disabled" : ""}>${knopfPreis(t("bronzeaxt-giessen", {bronze:WERTE.bronzeAxt}))}</button>`;
    if (id === "kap-bronze") knopf = `<button type="button" class="sd-knopf" data-geschichte="bronze">${t("kapitel-bronze")}</button>`;
    if (id === "kap-eisen") knopf = `<button type="button" class="sd-knopf" data-geschichte="eisen">${t("kapitel-eisen")}</button>`;
    if (id === "barren") knopf = `<button type="button" class="sd-knopf" data-sd-tun="barren" ${z.bronze >= WERTE.barrenBronze ? "" : "disabled"}>${knopfPreis(t("barren-giessen", {bronze:WERTE.barrenBronze}))}</button>`;
    if (id === "fertig2") knopf = `<button type="button" class="sd-knopf" data-sd-tun="zeitsprung">${t("weiter-eisenzeit")}</button>`;
    if (id === "eisenaxt") knopf = `<button type="button" class="sd-knopf" data-sd-tun="eisenaxt" ${(z.eisen || 0) >= WERTE.eisenAxt && anzahl("schmiede") ? "" : "disabled"}>${t("eisenaxt-titel")} ${preis({eisen:WERTE.eisenAxt})}</button>`;
    if (id === "fertig3") knopf = `<button type="button" class="sd-knopf" data-sd-tun="zeitsprung">${t("weiter-industrie")}</button>`;
    if (id === "fertig4") knopf = `<button type="button" class="sd-knopf" data-sd-tun="zeitsprung">${t("weiter-zeitsprung")}</button>`;
    if (id === "verkaufen") knopf = `<button type="button" class="sd-knopf" data-sd-tun="garn-verkaufen" ${(z.garn || 0) >= WERTE.garnVerkauf ? "" : "disabled"}>${t("garn-verkaufen")} ${tausch({garn:WERTE.garnVerkauf}, {franken:WERTE.garnVerkauf * WERTE.garnPreis})}</button>`;
    const neuG = neuAktuell();
    const zielL = id === "wachsen4" ? WERTE.ziel4 : id === "wachsen3" ? WERTE.ziel3 : id === "wachsen2" ? WERTE.ziel2 : WERTE.ziel;
    let text = id.startsWith("wachsen") ? t("schritt." + id, {ziel:zielL, platz:hausPlatz()}) + ` <b>${t("leute-ziel", {n:z.leute, ziel:zielL})}</b>`
      : id === "bronze" ? t("produktion.bronze") + ` <b>${Math.min(WERTE.bronzeZiel, Math.floor(z.bronzeGesamt))}/${WERTE.bronzeZiel}</b>`
      : id === "eisen" ? t("produktion.eisen") + ` <b>${Math.min(WERTE.eisenZiel, Math.floor(z.eisenGesamt || 0))}/${WERTE.eisenZiel}</b>`
      : id === "verkaufen" ? t("produktion.garn") + ` <b>${Math.min(WERTE.verkaufZiel, Math.floor(z.frankenGesamt || 0))}/${WERTE.verkaufZiel} ${t("franken-kurz")}</b>`
      : t("schritt." + id + (id === "verbessern" && verbessernGeb() === "jaeger" ? "-jaeger" : ""), {bronze:WERTE.barrenBronze, eisen:id === "schar" ? UPG.find(u => u.id === "schar").kosten.eisen : WERTE.eisenAxt, holz:WERTE.kosten.grube})
        // Bauaufgabe und zu wenig Holz: sagen, wie viel fehlt (und wer helfen kann)
        ;
    const wg = id.startsWith("wachsen") && wachsGrund(), was = wg && wg.replace("grund-", "");   // platz, wasser, nahrung, holz
    const fehlt = wg ? `<span class="sd-fehlt">${t("fehlt")} <span class="sd-preise"><span class="abzeichen">${IKON[was === "platz" ? "leute" : was] || ""}<span>${t("fehlt-" + was)}</span></span></span> <span class="sd-fehlt-tun">${t("fehlt-" + was + "-tun")}</span></span>`
      : fehlHolz ? `<span class="sd-fehlt">${t("fehlt")} ${kostenText({holz:Math.ceil(fehlHolz)})}${holzHinweis}</span>`
      // Kundschafter braucht Proviant: wie bei Gebäuden auf der Karte zeigen (19.12.2026, E4: Mittel wartete 4 Min. ohne Hinweis)
      : id === "erkunden" && !z.kunde && z.nahrung < stufe().kunde.n ? `<span class="sd-fehlt">${t("fehlt")} ${kostenText({nahrung:Math.ceil(stufe().kunde.n - z.nahrung)})}</span>` : "";
    const nrText = Math.min(nr + 1, liste.length) + "/" + liste.length;
    // Nebensachen («Neu», Tipp) immer zugeklappt: eine kleine Zeile, antippen klappt auf (Platz für die Karte)
    const tipp = nebenTipp(), auf = k => klappOffen[k] === (k === "neu" ? neuG : tipp);
    // Zeile «Fehlt / Neu / Tipp»; nrZeile = Aufgabennummer ganz rechts in dieser Zeile
    const extraZeile = (nrZeile = "") => `<div class="sd-extra">${fehlt}${neuG ? `<button type="button" class="sd-klapp${auf("neu") ? " offen" : ""}" data-sd-klapp="neu" aria-expanded="${auf("neu")}"><em class="sd-neu">${t("neu")}</em> ${t("geb." + neuG)}</button>` : ""}${tipp ? `<button type="button" class="sd-klapp sd-klapp-tipp${auf("tipp") ? " offen" : ""}" data-sd-klapp="tipp" aria-expanded="${auf("tipp")}">${t("tipp").replace(":", "")}</button>` : ""}${nrZeile}</div>`
      + (auf("neu") ? `<small class="sd-neu-info">${t("neu-info." + neuG)}</small>` : "") + (auf("tipp") ? `<small class="sd-tipp">${tipp}</small>` : "");
    const hatExtra = !!(fehlt || neuG || tipp);
    const nrTitel = t("aufgabe", {nr:Math.min(nr + 1, liste.length), gesamt:liste.length});
    // Nummer unten rechts; ein unsichtbarer Platzhalter am Ende der letzten Zeile hält ihr den Platz frei
    // (in der Zeile mit «Fehlt / Neu / Tipp» steht sie als letztes Element ganz rechts)
    const nrB = `<b class="sd-auf-nr" title="${nrTitel}">${nrText}</b>`;
    const produktion = ["bronze", "eisen", "verkaufen"].includes(id);
    if (!produktion) text = aufgabeKurz(text);
    const nrZeile = `<b class="sd-auf-nr sd-nr-zeile" title="${nrTitel}">${nrText}</b>`;
    const kopf = produktion ? `<div class="sd-produktions-kopf"><p>${text}</p>${nrZeile}</div>` : `<p>${text}</p>`;
    const html = id === "bronze" ? `${kopf}${bronzePersonal}${bronzeFortschritt()}${bronzePlan}${hatExtra ? extraZeile() : ""}`
      : id === "eisen" ? `${kopf}${eisenPersonal}${eisenFortschritt()}${eisenPlan}${hatExtra ? extraZeile() : ""}`
      : knopf ? `${kopf}${industrie}${bronzePersonal}${bronzeHilfe}${eisenPersonal}${eisenHilfe}${hatExtra ? extraZeile() : ""}<div class="sd-knopf-zeile">${knopf}${produktion ? "" : nrZeile}</div>${bronzePlan}${eisenPlan}`
      : hatExtra ? `<p>${text}</p>${bronzePersonal}${bronzePlan}${eisenPersonal}${eisenHilfe}${eisenPlan}${extraZeile(nrZeile)}` : `<p>${text} ${nrB}</p>${bronzePersonal}${bronzePlan}${eisenPersonal}${eisenHilfe}${eisenPlan}`;   // Nummer fliesst wie ein Wort am Textende mit – überdeckt nie Text
    ebene.querySelector(".sd-aufgabe").innerHTML = `<div class="sd-auf">${html}</div>`;
    const ort = ebene.querySelector(".sd-ort");   // kurz in der Leiste («Haselberg · Jungsteinzeit»), ganz als Hinweis
    ort.className = "sd-ort z" + Math.min(4, z.epoche || 1);
    ort.innerHTML = `<b class="sd-dorfname">${dorf()}</b><span class="sd-ort-zeit">${epocheText().split(" · ")[0]}</span>`; ort.title = dorf() + " · " + epocheText();
  }

  // Dieselben Arbeitsplätze und Kraftregeln wie in schritt(): keine eigene Produktionsberechnung für die UI.
  function industrieFortschritt(verkauf = false, ort = null){
    const z = Z(), p = personal(), an = g => [...p.besetzt].filter(i => geb(i) === g).length;
    const gesamt = anzahl("spinnerei"), besetzt = an("spinnerei"), laufen = laufendeSpinnereien();
    const wasser = istWinter() ? 0 : anzahl("wasserrad") * WERTE.kraftJe;
    const dampf = dampfLaeuft() ? an("dampf") * WERTE.kraftJe : 0;
    const bw = Math.max(0, z.baumwolle || 0), garn = Math.max(0, z.garn || 0);
    const aktiv = bw > 0 && garn < WERTE.max ? laufen.length : 0;
    const zahl = v => v > 0 && v < 1 ? "&lt; 1" : String(Math.floor(v));
    const dampfBau = bauListe().includes("dampf") || anzahl("dampf") > 0;
    let art = "industrie-laeuft", warn = false;
    if (verkauf && garn >= WERTE.garnVerkauf) art = "industrie-verkaufsbereit";
    else if (!gesamt) { art = "industrie-keine-spinnerei"; warn = true; }
    else if (!besetzt || (ort !== null && !p.besetzt.has(ort))) { art = "industrie-person"; warn = true; }
    else if (garn >= WERTE.max) { art = "industrie-garn-voll"; warn = true; }
    else if (!bw) { art = anzahl("kontor") ? "industrie-baumwolle-kontor" : "industrie-baumwolle"; warn = true; }
    else if (laufen.length < besetzt && (ort === null || !laufen.includes(ort))){
      warn = true;
      if (anzahl("dampf") && !an("dampf")) art = "industrie-dampf-person";
      else if (anzahl("dampf") && !dampfLaeuft()) art = "industrie-kohle";
      else if (istWinter()) art = dampfBau ? "industrie-winter-dampf" : "industrie-winter-warten";
      else art = "industrie-wasserkraft";
    } else if (besetzt < gesamt && ort === null) { art = "industrie-person"; warn = true; }
    const chip = (id, icon, label, ok) => `<span class="sd-bronze-zutat${ok ? " bereit" : ""}" data-industrie="${id}">${IKON[icon] || ""}${label}</span>`;
    const chips = chip("spinnereien", "leute", t("industrie-spinnereien", {n:aktiv, max:gesamt}), aktiv > 0 && aktiv === gesamt)
      + chip("baumwolle", "baumwolle", t("industrie-baumwollstand", {n:zahl(bw)}), bw > 0)
      + (verkauf ? chip("garn", "garn", t("industrie-garnstand", {n:zahl(Math.min(garn, WERTE.garnVerkauf)), max:WERTE.garnVerkauf}), garn >= WERTE.garnVerkauf) : "");
    return `<div class="sd-produktionsfluss"><div class="sd-bronze-fortschritt sd-industrie-fortschritt">${chips}</div><small class="sd-bronze-hinweis">${t("industrie-kraftstand", {wasser, dampf, n:Math.min(gesamt,wasser+dampf), max:gesamt})}</small><small class="${warn ? "sd-grund" : "sd-bronze-hinweis"}">${t(art)}</small></div>`;
  }

  // Eisen entsteht kontinuierlich, auch wenn die Zutaten in derselben Sekunde direkt
  // verbraucht werden. Vorratszahlen und Produktionsstatus deshalb getrennt anzeigen.
  function eisenFortschritt(){
    const z = Z(), p = personal(), arbeitet = g => [...p.besetzt].some(i => geb(i) === g);
    const erz = Math.max(0, z.eisenerz || 0), kohle = Math.max(0, z.kohle || 0);
    const holzDa = z.holz > WERTE.koehlerReserve, grube = arbeitet("grube"), koehler = arbeitet("koehler"), ofen = arbeitet("rennofen");
    const eps = 1e-8, erzDa = erz > eps || grube, kohleDa = kohle > eps || (koehler && holzDa);
    const erzBereit = erz + eps >= WERTE.rennErz, kohleBereit = kohle + eps >= WERTE.rennKohle;
    // Unbesetzte Arbeitsplätze sind bereits in der antippbaren Personalzeile benannt.
    const person = g => anzahl(g) ? "" : t("bronze-grund-person", {geb:t("geb." + g)});
    const fehltHolz = Math.max(0, Math.ceil(WERTE.koehlerReserve + WERTE.koehlerHolz - z.holz));
    const holzHinweis = t("eisen-grund-holz") + " " + t("eisen-holz-reserve",{reserve:WERTE.koehlerReserve, fehlt:fehltHolz});
    let hinweis = "", warnung = false;
    if (!ofen){ hinweis = person("rennofen"); warnung = true; }
    else if (z.eisen >= WERTE.eisenMax){ hinweis = t("eisen-vorrat-voll"); }
    else if (!erzDa){ hinweis = anzahl("grube") && !grube ? person("grube") : t("eisen-grund-erz"); warnung = true; }
    else if (!kohleDa){ hinweis = anzahl("koehler") && !koehler ? person("koehler") : !holzDa ? holzHinweis : t("eisen-grund-kohle"); warnung = true; }
    else if (!holzDa && !kohleBereit){ hinweis = holzHinweis; warnung = true; }
    else if (!grube && !erzBereit){ hinweis = person("grube"); warnung = true; }
    else if (!koehler && !kohleBereit){ hinweis = person("koehler"); warnung = true; }
    else hinweis = !erzBereit || !kohleBereit ? t("eisen-direkt") : t("eisen-bereit");
    const anteil = (v, max) => String(Math.floor(Math.min(max, v + eps)*10)/10).replace(".", ",");
    const zutat = (art, v, max) => `<span class="sd-bronze-zutat${v + eps >= max ? " bereit" : ""}" data-eisen-zutat="${art}">${IKON[art]}${t("eisen-zutat", {art:t(art), n:anteil(v,max), max})}</span>`;
    return `<div class="sd-produktionsfluss"><div class="sd-bronze-fortschritt sd-eisen-fortschritt" aria-label="${t("eisen-rezept")}">${zutat("bohnerz", erz, WERTE.rennErz)}${zutat("kohle", kohle, WERTE.rennKohle)}</div>${hinweis?`<small class="${warnung ? "sd-grund" : "sd-bronze-hinweis"}">${hinweis}</small>`:""}</div>`;
  }
  // Ziel 12 ist kumulativ; Axt und Pflugschar kosten 5 und 4 aus dem aktuellen Vorrat.
  // Die Herstellung überlappt mit dem Ziel, nicht 12 + 5 + 4 addieren.
  function eisenPlanDaten(){
    const z=Z(), axt=z.axt<4?WERTE.eisenAxt:0, schar=hat("schar")?0:UPG.find(u=>u.id==="schar").kosten.eisen;
    const vorrat=Math.max(0,z.eisen||0), ziel=z.axt>=4?0:Math.max(0,WERTE.eisenZiel-(z.eisenGesamt||0));
    const eisen=Math.max(0,ziel,axt+schar-vorrat), erz=Math.max(0,eisen*WERTE.rennErz-(z.eisenerz||0));
    const kohle=Math.max(0,eisen*WERTE.rennKohle-(z.kohle||0)), holz=kohle*WERTE.koehlerHolz;
    return {axt,schar,vorrat,eisen,erz,kohle,holz};
  }
  function eisenPlanHtml(){
    const v=eisenPlanDaten(), f=n=>String(Math.ceil(Math.max(0,n-1e-8)*10)/10).replace(".",",");
    if(!v.axt&&!v.schar&&!v.eisen)return "";
    const werkzeuge=v.axt&&v.schar?t("eisen-plan-beide",v):t(v.axt?"eisen-plan-axt":"eisen-plan-schar",{n:v.axt||v.schar});
    const lager=t("eisen-plan-vorrat",{n:String(Math.floor(v.vorrat*10+1e-8)/10).replace(".",",")});
    const herstellung=v.eisen>1e-8?t("eisen-plan-herstellung",{n:f(v.eisen)}):t("eisen-plan-bereit");
    const rohstoffe=v.eisen>1e-8?t("eisen-plan-rohstoffe",{erz:f(v.erz),kohle:f(v.kohle),holz:f(v.holz)}):"";
    return `<div class="sd-bronze-plan sd-eisen-plan" data-eisen-bedarf="${f(v.eisen)}"><div class="sd-bronze-plan-kopf"><b>${herstellung}</b><span>${lager}</span></div><small>${werkzeuge}</small>${rohstoffe?`<small>${rohstoffe}</small>`:""}</div>`;
  }
  // Ausstehende Pflichtausgaben berücksichtigen vorhandene Bronze und bereits erfüllte Ziele.
  // Ein Guss erzeugt 10 Bronze aus 9 Kupfer und 1 Zinn, auch wenn nur 5 Bronze fehlen.
  function bronzePlanDaten(){
    const z=Z(), axt=z.axt<3?WERTE.bronzeAxt:0, barren=(z.barrenGesamt||0)<1&&!kapitel("bronze")?WERTE.barrenBronze:0;
    const bedarf=axt+barren, vorrat=Math.floor(z.bronze||0);
    const guss=Math.ceil(Math.max(0,bedarf-vorrat,axt?WERTE.bronzeZiel-(z.bronzeGesamt||0):0)/10);
    const zinn=Math.max(0,guss-Math.floor(z.zinn||0)), kupfer=Math.max(0,9*guss-Math.floor(z.kupfer||0));
    const proLieferung=haendlerMenge(), unterwegs=z.haendler?.da?Math.max(1,z.haendler.n||proLieferung):proLieferung;
    const lieferungen=zinn?1+Math.ceil(Math.max(0,zinn-unterwegs)/proLieferung):0;
    return {axt,barren,bedarf,vorrat,guss,zinn,kupfer,lieferungen,proLieferung,unterwegs};
  }
  function bronzePlanHtml(){
    const v=bronzePlanDaten();
    if(!v.bedarf)return "";
    const ziel=v.axt&&v.barren?t("bronze-plan-beide",{axt:v.axt,barren:v.barren,bedarf:v.bedarf}):t(v.axt?"bronze-plan-axt":"bronze-plan-barren",{bedarf:v.bedarf});
    const lager=t("bronze-plan-vorrat",{n:v.vorrat,bedarf:v.bedarf});
    const guss=v.guss?t("bronze-plan-guss",{n:v.guss*10}):t("bronze-plan-bereit");
    const kupfer=v.kupfer?t(v.kupfer===1?"bronze-plan-kupfer-eins":"bronze-plan-kupfer",{n:v.kupfer}):"";
    const zinn=v.zinn?t(v.zinn===1?"bronze-plan-zinn-eins":"bronze-plan-zinn",{n:v.zinn,lieferungen:t(v.lieferungen===1?"bronze-plan-lieferung":"bronze-plan-lieferungen",{n:v.lieferungen})}):"";
    return `<div class="sd-bronze-plan" data-bronze-guss="${v.guss}" data-bronze-zinn="${v.zinn}" data-bronze-lieferungen="${v.lieferungen}"><div class="sd-bronze-plan-kopf"><b>${ziel}</b><span>${lager}</span></div><small>${guss}${kupfer?" · "+kupfer:""}</small>${zinn?`<small>${zinn}</small>`:""}</div>`;
  }
  function bronzePersonalHtml(){ return produktionsPersonalHtml(["mine","ofen","handel"],"bronze"); }
  function produktionsPersonalHtml(gebaeude,phase){
    const z=Z(),p=personal(),arten=gebaeude.map(g=>{
      const orte=Object.keys(z.geb).map(Number).filter(i=>geb(i)===g), offen=orte.filter(i=>!p.besetzt.has(i));
      return {g,orte,offen};
    }).filter(r=>r.orte.length);
    if(!arten.some(r=>r.offen.length))return "";
    const chips=arten.map(({g,orte,offen})=>{
      const label=t("bronze-personal-stand",{geb:t("geb."+g),besetzt:orte.length-offen.length,gesamt:orte.length});
      return offen.length?`<button type="button" class="sd-personal-chip offen" data-sd-tun="${phase}-person-zeigen" data-wert="${offen[0]}" aria-label="${t("bronze-personal-zeigen",{geb:t("geb."+g)})}">${label}</button>`:`<span class="sd-personal-chip">${label}</span>`;
    }).join("");
    const hinweis=p.fuersHolz?t("bronze-personal-holz"):z.leute<platz()?t("bronze-personal-einladen"):t("bronze-personal-huette");
    return `<div class="sd-bronze-personal${phase==="eisen"?" sd-eisen-personal":""}"><b>${t("bronze-personal-titel")}</b><div class="sd-personal-chips">${chips}</div><small>${hinweis}</small></div>`;
  }
  // Warum gerade keine Bronze entsteht (für die Aufgabe «Sammle Bronze»): erst Personen, dann Holz, dann Nahrung für den Händler
  function bronzeGrund(){
    const z = Z();
    if (anzahl("ofen") && z.holz < 1) return t("bronze-grund-holz");
    if (anzahl("handel") && z.zinn < 1 && z.haendler?.da) return t("bronze-grund-haendler");
    if (anzahl("handel") && z.zinn < 1 && z.nahrung < WERTE.haendlerZinn * WERTE.handelNahrung * 1.4) return t("bronze-grund-nahrung");
    return "";
  }
  function bronzeFortschritt(){
    const z = Z(), kupfer = Math.min(9, Math.floor(z.kupfer || 0)), zinn = Math.min(1, Math.floor(z.zinn || 0));
    const grund = bronzeGrund(), handelAktiv=haendlerStand()>=0, unterwegs = handelAktiv && !z.haendler?.da && z.haendler?.weg > 0, angekommen = handelAktiv && !!z.haendler?.da;
    const p=personal(), personalFehlt=["mine","ofen","handel"].some(g=>anzahl(g)&&![...p.besetzt].some(i=>geb(i)===g));
    const hinweis = angekommen ? t("bronze-grund-haendler") : unterwegs ? t("bronze-haendler-unterwegs") : personalFehlt ? "" : grund || (zinn < 1 ? t("bronze-haendler-warten") : kupfer < 9 ? t("bronze-kupfer-warten") : t("bronze-bereit"));
    const punkte = unterwegs ? '<span class="sd-haendler-punkte" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span>' : "";
    const warnung = !personalFehlt && grund && grund !== hinweis ? `<small class="sd-grund">${grund}</small>` : "";
    return `<div class="sd-produktionsfluss"><div class="sd-bronze-fortschritt" role="group" aria-label="${t("bronze-rezept")}"><span class="sd-bronze-zutat${kupfer >= 9 ? " bereit" : ""}">${IKON.kupfer}${t("bronze-kupfer-stand", {n:kupfer})}</span><span class="sd-bronze-zutat${zinn >= 1 ? " bereit" : ""}">${IKON.zinn}${t("bronze-zinn-stand", {n:zinn})}</span></div><small class="${angekommen ? "sd-haendler-angekommen" : grund && grund === hinweis && !unterwegs ? "sd-grund" : "sd-bronze-hinweis"}">${hinweis}${punkte}</small>${warnung}</div>`;
  }
  // Nebenziel für Wartezeiten (Aufgaben «10 Leute», «30 Bronze»): eine Sache, die man jetzt tun kann
  /* Tipps (zugeklappt unter der Aufgabe) – weniger ist mehr:
     nur in den langen Aufgaben (Dorf wachsen, Bronze, Eisen sammeln), wo man wartet und Zeit hat. In den
     Bauaufgaben lenkt ein Tipp nur ab. Wildtiere: kein Tipp – der Pfeil auf der Karte zeigt sie sofort,
     und bis ein Tipp aufgeklappt ist, sind sie weg. Verbesserungen zeigt die Marke am Gebäude. */
  // Feld-Info: was das Gebäude tut steht sofort da; Geschichte und Einzelheiten (im Text nach «|») hinter «Mehr ▸»
  // Gebäude-Info: beim ersten Öffnen eines Typs ganz, danach nur «Info ▸» (aufklappbar)
  let ersteInfo = "", infoKnopf = "";
  function gebInfo(name, text){
    const z = Z(), schl = name + "@" + auswahl;
    if (!(z.infoGesehen ||= []).includes(name)){ z.infoGesehen.push(name); ersteInfo = schl; }
    if (ersteInfo === schl || klappOffen.mehr === name){ infoKnopf = ""; return mehrText(name, text); }
    // zugeklappt: kein eigener Absatz, der Knopf steht im Titel (siehe %INFO%)
    infoKnopf = `<button type="button" class="sd-klapp sd-mehr sd-info-knopf" data-sd-klapp="mehr" data-wert="${name}" aria-expanded="false">${t("info")}</button>`;
    return "";
  }
  function mehrText(name, text){
    const [kurz, mehr] = String(text).split("|"), offen = klappOffen.mehr === name;
    if (!mehr) return `<p>${kurz}</p>`;
    return `<p>${kurz} <button type="button" class="sd-klapp sd-mehr${offen ? " offen" : ""}" data-sd-klapp="mehr" data-wert="${name}" aria-expanded="${offen}">${t("mehr")}</button></p>`
      + (offen ? `<p class="sd-mehr-text">${mehr}</p>` : "");
  }
  function nebenTipp(){
    const z = Z(), err = erreicht(), alle = [...Array(N).keys()];
    const id = String(schritte()[aktuellerSchritt()]?.[0] || "");
    if (!/^(wachsen|bronze$|eisen$)/.test(id)) return "";
    if (alle.some(i => sammelbar(i, err) && nussBereit(i))) return t("tipp-nuesse");
    if (alle.some(i => fischtAmWasser(i) && reuseStand(i) >= WERTE.reuseMax)) return t("tipp-reuse");
    // (Verbesserungen zeigt die Marke am Gebäude; «zu wenig Holz» sagt die rote Zeile – kein Tipp mehr dafür)
    const sicht = sichtbar(err);
    if (!z.kunde && z.nahrung >= stufe().kunde.n + 10 && alle.some(i => amNebelrand(i, sicht))) return t("tipp-kundschafter");
    return "";
  }
  // Überblick fürs Feuer-Panel: Wachsen, Vorrat, wer arbeitet, Werkzeug
  function ueberblick(){
    const z = Z(), p = personal(), voll = z.leute >= platz(), zeigen = z.epoche >= 2 || aktuellerSchritt() >= 3;
    const kachel = (ikon, ok, text) => `<span class="sd-check${ok ? "" : " nein"}">${IKON[ikon]}<b aria-hidden="true">${ok ? "✓" : "✗"}</b><small>${text}</small></span>`;
    const grund = wachsGrund();
    const wachs = `<p class="sd-klein sd-wachs-info${grund ? " stopp" : ""}">${grund ? t(grund) : t("naechste-person", {s:Math.max(1, Math.ceil(stufe().wachsenS - z.wachsen))})}</p>`;
    const ueber = z.nahrung > vorratSchutz() + 1;
    const alleOk = z.wasser > 0 && z.nahrung > 0 && z.holz > 0 && !voll;   // alles da: kleine Zeile statt Kacheln (mehr Platz für die Karte)
    return `<p class="sd-check-titel">${t("check-titel")}</p><div class="sd-checks${alleOk ? " alle-ok" : ""}">${kachel("wasser", z.wasser > 0, t("check.wasser"))}${kachel("nahrung", z.nahrung > 0, t("check.nahrung"))}${kachel("holz", z.holz > 0, t("check.holz"))}${kachel("leute", !voll, voll ? t("check.voll") : t("check.platz", {n:platz() - z.leute}))}</div>
      ${zeigen ? wachs : ""}
      <p class="sd-klein">${p.frei > 0 || !p.stellen ? t("arbeiter", {besetzt:Math.min(z.leute, p.stellen), frei:p.frei}) : t("ohne-arbeiter")} · ${t("werkzeug", {axt:t("axt." + z.axt), faktor:String(axtFaktor()).replace(".", ",")})}</p>`;
  }
  function nachbarPanel(){
    const z = Z(), ep = z.epoche;
    if (ep >= 4) return `<h3>${t("nachbar.titel-stadt")}</h3><p>${t("nachbar.stadt")}</p>`;
    const zeilen = TAUSCH.filter(a => a.ep.includes(ep)).map(a => {
      const u = a.upg && UPG.find(x => x.id === a.upg), kosten = u ? u.kosten : a.kosten;
      if (u && hat(u.id)) return `<div class="sd-upg erledigt"><div><b>${t("nachbar." + a.id)}</b><small>${t("nachbar.erledigt")}</small></div></div>`;
      const fehltGeb = a.braucht && !anzahl(a.braucht), warten = a.warten && (z.nachbarUhr || 0) > z.zeit;
      const info = fehltGeb ? t("nachbar.braucht-" + a.braucht) : warten ? t("nachbar.warten", {s:Math.ceil(z.nachbarUhr - z.zeit)}) : t("nachbar." + a.id + "-info");
      const gibt = a.gibt ? ` → ${`<span class="sd-preise">${gewinn(a.gibt)}</span>`}` : "";
      return `<div class="sd-upg"><div><b>${t("nachbar." + a.id)}</b><small>${info}</small></div>
        <button type="button" class="sd-knopf" data-sd-tun="tauschen" data-wert="${a.id}" ${!fehltGeb && !warten && leisten(kosten) ? "" : "disabled"}>${kostenText(kosten)}${gibt}</button></div>`;
    }).join("");
    return `<h3>${t("nachbar.titel")}</h3>${mehrText("nachbar", t("nachbar.info"))}${zeilen}`;
  }
  let panelStand = "";
  function panelZeichnen(){
    if (besuch){
      const z = Z(), html = heute ? `<p>${t("heute-info")}</p>` : `<p class="sd-klein">${t("arbeiter", {besetzt:Math.min(z.leute, personal().stellen), frei:personal().frei})} · ${t("werkzeug", {axt:t("axt." + z.axt), faktor:String(axtFaktor()).replace(".", ",")})}</p>`;
      if (panelStand !== "besuch|" + html){ panelStand = "besuch|" + html; ebene.querySelector(".sd-panel").innerHTML = html; }
      return;
    }
    const z = Z(), err = erreicht(), sicht = sichtbar(err), p = personal();
    const i = auswahl;
    let html = "";
    if (i >= 0 && i === z.nachbar && sicht.has(i)) html = nachbarPanel();
    else if (i >= 0 && !sicht.has(i)){
      const k = stufe().kunde;
      if (z.kunde) html = `<p>${t("nebel")}</p><p class="sd-klein">${t("kundschafter-unterwegs", {s:Math.max(1, Math.ceil(z.kunde.rest))})}</p>`;
      else if (amNebelrand(i, sicht)) html = `<h3>${t("nebel-titel")}</h3><p>${t("kundschafter-info", {felder:k.felder})}</p>
        <button type="button" class="sd-knopf" data-sd-tun="kundschafter" ${z.nahrung >= k.n ? "" : "disabled"}>${knopfPreis(t("kundschafter-knopf", {n:k.n}))}</button>`
        // Zu wenig Nahrung: sagen, was fehlt, und gleich zum Feld oder Jäger führen (Durchspielen 4.12.2026: grauer Knopf ohne Grund)
        + (z.nahrung < k.n ? `<p class="sd-klein sd-kunde-fehlt">${t("kundschafter-fehlt", {n:Math.ceil(k.n - z.nahrung)})}</p>${(b => b ? `<button type="button" class="sd-knopf zweit" data-sd-tun="${b.tun}" data-wert="${b.wert}">${b.text}</button>` : "")(bauKnopf(nahrungBau(), "eng.nahrung-knopf"))}` : "");
      else html = `<p>${t("nebel")}</p><p class="sd-klein">${t("nebel-weit")}</p>`;
    }
    else if (i >= 0 && geb(i)){
      const g = geb(i);
      let status = "", fuss = "";
      if (arbeitsplatz(g)) status = p.besetzt.has(i) ? "" : `<p class="sd-warn">${t("geb.ohne-person")}</p>`;
      if (g === "holzfaeller") status += `<p class="sd-klein">${t("geb.holzfaeller-reichweite", {n:holzfaellerReichweite()})}</p>`;
      if (g === "holzfaeller" && holzfaellerZiel(i) === undefined) status += pflanzOrt(i) !== undefined ? `<p class="sd-klein">${t("geb.holzfaeller-pflanzt", {s:WERTE.pflanzS})}</p>` : `<p class="sd-warn">${t("geb.kein-wald")}</p>`;
      if (g === "jaeger") status += `<p class="sd-klein">${t("geb.jaeger-wald", {wald:waldUm(i), prozent:Math.round(jagdAnteil(i) * 100)})}</p>`;
      if (g === "lager") status += `<p class="sd-klein">${t("lager-stand", {holz:Math.floor(z.holz), platz:holzPlatz()})}</p>`;
      if (g === "speicher" || g === "raeucher") status += `<p class="sd-klein">${t("vorrat-stand", {n:Math.floor(z.nahrung), schutz:vorratSchutz()})}</p>`;
      const proMin = f => Math.max(1, Math.round(WERTE.verbrauch.feuer * feuerFaktor() * f * 60));
      // Ertrag pro Minute (nur wenn besetzt) und nächste Verbesserung mit Vorher/Nachher
      const e = ertrag(i), proMinute = (extra, sommer) => Math.round(ertrag(i, extra, sommer).n * 60);
      const ertragMarke = e && p.besetzt.has(i) ? gewinn({[e.art]:proMinute()}, "/min") : "";
      if (fischtAmWasser(i)){ const n = reuseStand(i);
        const rest = Math.ceil((WERTE.reuseMax - ((z.reuse || {})[i] || 0)) / WERTE.pfahlFisch);
        status += `<div class="sd-faell-zeile"><span class="sd-klein">${t(n >= WERTE.reuseMax ? "reuse-voll" : "reuse-info", {n, max:WERTE.reuseMax, s:rest})}</span>
          <button type="button" class="sd-knopf" data-sd-tun="reuse-leeren" ${n ? "" : "disabled"}>${t("reuse-leeren")}${n ? " " + gewinn({nahrung:n}) : ""}</button></div>`; }
      const fertig = UPG.filter(u => u.geb === g && hat(u.id));
      const hatText = fertig.length ? `<span class="sd-hat">${fertig.map(u => "✓ " + t("upg." + u.id)).join(" · ")}</span>` : "";
      const u = naechstesUpg(g);
      if (u){
        const fehlt = (u.braucht && !hat(u.braucht)) || u.nachbar;
        const wirkung = u.nachbar ? t(z.nachbarGefunden ? "upg-beim-nachbar" : "upg-beim-nachbar-suchen") : fehlt ? t("upg-braucht." + u.braucht) : ["hund", "salz", "niederwald", "wagen", "boot", "holztransport"].includes(u.id) ? t("upg." + u.id + "-wirkung") : e ? t("upg-wirkung", {vorher:gewinn({[e.art]:proMinute(undefined, true)}, "/min"), nachher:gewinn({[e.art]:proMinute(u.id, true)}, "/min")}) : "";
        status += `<div class="sd-upg"><div><b>${t("upg-titel", {name:t("upg." + u.id)})}</b><small>${t("upg." + u.id + "-info")}</small><small class="sd-upg-wirkung">${wirkung}</small></div>
          ${u.nachbar ? "" : `<button type="button" class="sd-knopf" data-sd-tun="upg" data-wert="${u.id}" ${leisten(u.kosten) && !fehlt ? "" : "disabled"}>${kostenText(u.kosten)}</button>`}</div>`;
      }
      if (g === "spinnerei") status += industrieFortschritt(false, i);
      if (g === "kontor") status += kontorUebersicht(i);
      if (g === "wasserrad") status += `<p class="sd-klein">${t(istWinter() ? "wasserrad-winter" : "wasserrad-stand", {n:WERTE.kraftJe})}</p>`;
      if (g === "schmiede" && z.axt < 4) status += `<div class="sd-upg"><div><b>${t("eisenaxt-titel")}</b><small>${t("eisenaxt-info")}</small></div>
          <button type="button" class="sd-knopf" data-sd-tun="eisenaxt" ${(z.eisen || 0) >= WERTE.eisenAxt ? "" : "disabled"}>${kostenText({eisen:WERTE.eisenAxt})}</button></div>`;
      // Eisenzeit: Kupfererz, Kupfer und Zinn haben oben keinen eigenen Zähler mehr, darum hier im Gebäude
      if (z.epoche === 3 && ["mine", "ofen", "handel"].includes(g)) status += `<p class="sd-klein">${t("bronze-vorrat", {erz:Math.floor(z.erz || 0), kupfer:Math.floor(z.kupfer || 0), zinn:Math.floor(z.zinn || 0)})}</p>`;
      if (g === "ofen") status += `<div class="sd-upg"><div><b>${t("barren-titel", {n:z.barren || 0})}</b><small>${t("barren-info", {bronze:WERTE.barrenBronze})}</small></div>
          <button type="button" class="sd-knopf" data-sd-tun="barren" ${z.bronze >= WERTE.barrenBronze ? "" : "disabled"}>${tausch({bronze:WERTE.barrenBronze}, {barren:1})}</button></div>`;
      if (g === "handel" && (z.barrenGesamt || 0) > 0) status += `<div class="sd-upg"><div><b>${t("barren-tausch-titel", {n:z.barren || 0})}</b><small>${t("barren-tausch-info", {n:WERTE.barrenNahrung})}</small></div>
          <button type="button" class="sd-knopf" data-sd-tun="barren-tauschen" ${(z.barren || 0) >= 1 ? "" : "disabled"}>${tausch({barren:1}, {nahrung:WERTE.barrenNahrung})}</button></div>`;
      if (g === "feuer"){
        status += ueberblick();
        const k = einladenKosten(), voll = z.leute >= platz();
        status += `<div class="sd-upg"><div><b>${t("einladen-titel")}</b><small>${voll ? t("einladen-voll") : t("einladen-info")}</small></div>
          <button type="button" class="sd-knopf" data-sd-tun="einladen" ${!voll && leisten(k) ? "" : "disabled"}>${kostenText(k)}</button></div>`;
      }
      let haendlerHtml = "";
      if ((g === "handel" || g === "kontor") && i === haendlerStand(p)){
        if (z.haendler?.da) haendlerHtml = haendlerBlock();
        else if (z.haendler?.weg > 0) status = `<p class="sd-klein">${t("haendler.unterwegs", {titel:t("haendler.art." + (z.haendler.art || haendlerArt()))})}</p>` + status;
      }
      if (g !== "feuer") fuss = `<button type="button" class="sd-abbau${abbauFrage === i ? " frage" : ""}" data-sd-halten="abbauen" title="${t("abbauen-halten")}">${t(abbauFrage === i ? "abbauen-frage" : "abbauen")} ${gewinn({holz:abbauHolz(g)})}</button>`;
      const gName = g === "huette" ? hausBild(g, istPfahlbau(i)) : g;
      html = g === "feuer" ? `<h3>${t(z.epoche >= 4 ? "geb.dorfplatz" : "geb.feuer")} · <button type="button" class="sd-name-knopf" data-sd-tun="name-aendern" aria-label="${t("name-aendern", {dorf:dorf()})}">${dorf()} <span aria-hidden="true">✎</span></button>${z.epoche < 4 ? " " + verbrauch({holz:proMin(istWinter() ? stufe().winter : 1)}) : ""}</h3>${status}`
        : `<h3>${t("geb." + gName)}${ertragMarke ? " " + ertragMarke : ""}%INFO%</h3>%HAENDLER%<div class="sd-info">${gebInfo(gName, t("geb." + gName + "-info", {nahrung:WERTE.handelNahrung, reserve:WERTE.handelReserve, zinnSpaet:WERTE.zinnSpaet, bronzeSpaet:WERTE.bronzeSpaet, fisch:Math.round(WERTE.pfahlFisch * 60), fischSteg:Math.round(WERTE.stegFisch * 60), schutz:WERTE.speicherPlus, holzMin:Math.round(WERTE.raeucherHolz * 60 * 10) / 10, basis:WERTE.lagerBasis, mehr:WERTE.lagerPlus, holz:proMin(1), winter:proMin(stufe().winter), kHolz:WERTE.koehlerHolz, kRest:WERTE.koehlerReserve, kMax:WERTE.kohleMax, rErz:WERTE.rennErz, rKohle:WERTE.rennKohle, eMax:WERTE.eisenMax, heizen:proMin(stufe().winter * WERTE.huetteHeizen), platz:hausPlatz()}))}</div>${status}${hatText || fuss ? `<div class="sd-fuss">${hatText}${fuss}</div>` : ""}`;
      html = html.replace("%INFO%", infoKnopf ? " " + infoKnopf : "");
      html = html.replace("%HAENDLER%", haendlerHtml);   // wartender Händler gleich unter dem Titel
      if (stillgelegt(i)) html = `<h3>${t("geb." + g)} · ${t("still-titel")}</h3><p>${t("still-info")}</p><div class="sd-fuss">${fuss}</div>`;
    } else if (i >= 0 && "wd".includes(typ(i))){
      const imAuftrag = z.liste.includes(i), dicht = typ(i) === "d";
      // Kompakt: Titel mit grünem Holz-Abzeichen, darunter EINE Zeile (Beil + Status + Knopf)
      const helfer = imAuftrag ? helferAmBaum(i, p.frei) : 0;
      html = `<h3>${t(dicht ? "dichter-wald" : "wald")} ${gewinn({holz:WERTE.ertrag[typ(i)]})}</h3>` + (istBohnerz(i) && z.epoche >= 3 ? `<p class="sd-klein sd-erz-info">${t("bohnerz-wald")}</p>` : "") + (!faellbar(i, err) ? `<p>${t(zuWeit(i, err))}</p>`
        : imAuftrag ? `<div class="sd-faell-zeile"><svg class="sd-faell-axt${helfer ? " hackt" : ""}" viewBox="-12 -12 24 24" aria-hidden="true"><use href="#sd-axt" x="-12" y="-12" width="24" height="24"/></svg>
            <span class="sd-ertrag">${t(helfer > 1 ? "wird-gefaellt" : helfer === 1 ? "wird-gefaellt-1" : "wird-gefaellt-niemand", {n:helfer})}</span>
            <button type="button" class="sd-knopf zweit" data-sd-tun="faellen" data-wert="${i}">${t("faellen-stopp")}</button></div>${dicht ? `<p class="sd-klein">${t("dichter-wald-info")}</p>` : ""}`
        : `<div class="sd-faell-zeile"><button type="button" class="sd-knopf" data-sd-tun="faellen" data-wert="${i}">${t("faellen")}</button><span class="sd-klein">${t(dicht ? "dichter-wald-info" : "faellen-info")}</span></div>`);
    } else if (i >= 0 && baubar(i, err)){
      const amUfer = nachbarn(i).some(j => typ(j) === "b");
      // Erzgrube nur auf Bohnerz; auf Bohnerz zuerst die Grube anbieten
      const liste = bauListe().filter(g => (g !== "steg" || amUfer) && (g !== "wasserrad" || amUfer) && (g !== "grube" || istBohnerz(i))).sort((a, b) => istBohnerz(i) ? (b === "grube") - (a === "grube") : wunschBau.includes(b) - wunschBau.includes(a)), ziel = [...zeiger().bau, ...wunschBau];
      html = `<h3>${t(istBohnerz(i) && z.epoche >= 3 ? "bohnerz-titel" : typ(i) === "g" ? "wiese" : "lichtung")}</h3><div class="sd-bauen${liste.length > 4 ? " viele" : ""}">` + liste.map(g => {
        const k = WERTE.kosten[g], fehlt = Math.ceil(k - z.holz);
        const amWasser = nachbarn(i).some(j => typ(j) === "b"), bach = g === "brunnen" && amWasser;
        // Was es hier bringt, als Zahl («+33/min Wasser») statt «mehr Wasser» (Matty, 6.12.2026); sonst ein kurzes Wort
        const e = ertragAls(i, g), rate = e && e.n > 0 ? Math.max(1, Math.round(e.n * 60)) : 0;
        const zusatz = standortText(i,g), aktuellHolz = g !== "holzfaeller" || holzfaellerWald(i).length > 0;
        const wozu = rate && aktuellHolz ? `<span class="sd-wozu sd-rate">${gewinn({[e.art]:rate}, "/min")}</span>` : "";
        const standort = zusatz ? `<small class="sd-standort-info">${zusatz}</small>` : "";
        const info = wozu || (!zusatz ? `<span class="sd-wozu">${t(bach ? "wozu.brunnen-bach" : "wozu." + g)}</span>` : "");
        return `<button type="button" class="sd-bau z${zeitVon(g)}${ziel.includes(g) ? " sd-zeig" : ""}" data-sd-tun="bauen" data-wert="${g}" ${fehlt > 0 ? "disabled" : ""}>
          ${bauNeu(g) ? `<em class="sd-neu">${t("neu")}</em>` : ""}<svg viewBox="-24 -24 48 48" aria-hidden="true"><use href="#sd-${hausBild(g, amWasser)}" x="-24" y="-24" width="48" height="48"/></svg>
          <b>${t("geb." + hausBild(g, amWasser))}</b>${info}${standort}${preis({holz:k})}</button>`;
      }).join("") + `</div>`;
    } else if (i >= 0 && typ(i) === "e" && z.epoche >= 4) html = `<h3>${t("erzfels-alt-titel")}</h3><p>${t("erzfels-alt")}</p>`;
    else if (i >= 0 && typ(i) === "e" && z.epoche >= 2){
      html = minebar(i, err) ? `<h3>${t("geb.mine")}</h3><p>${t("erzfels")}</p><button type="button" class="sd-knopf" data-sd-tun="mine" ${z.holz < WERTE.kosten.mine ? "disabled" : ""}>${knopfPreis(t("mine-bauen", {holz:WERTE.kosten.mine}))}</button>`
        : `<p>${t("erzfels-weit")}</p>`;
    } else if (i >= 0 && "fe".includes(typ(i))) html = `<p>${t("fels")}</p>`;
    else if (i >= 0 && typ(i) === "b") html = `<h3>${t("bach-titel")}</h3><p>${t("bach")}</p>` + (brueckebar(i, err)
      ? `<button type="button" class="sd-knopf" data-sd-tun="bruecke" ${z.holz >= stufe().bruecke ? "" : "disabled"}>${knopfPreis(t("bruecke-bauen", {holz:stufe().bruecke}))}</button>` : "");
    else if (i >= 0 && typ(i) === "h"){
      const bereit = nussBereit(i), nah = sammelbar(i, err);
      html = `<h3>${t("hasel-titel")}</h3><p>${t("hasel-info")}</p>` + (!nah ? `<p class="sd-klein">${t("hasel-weit")}</p>`
        : `<button type="button" class="sd-knopf" data-sd-tun="nuesse" ${bereit ? "" : "disabled"}>${bereit ? t("nuesse-knopf", {n:WERTE.nussNahrung}) : t("nuesse-warten", {s:Math.ceil(z.nuss[i] - z.zeit)})}</button>`);
    }
    else if (i >= 0) html = `<p>${t(zuWeit(i, err))}</p>`;
    // Nichts ausgewählt: kein zweites Feld unten – die Aufgabe oben reicht (Überblick beim Feuer)
    const stand = i + "|" + html;
    if (stand === panelStand){ haendlerRestAktualisieren(); return; }
    panelStand = stand;
    ebene.classList.toggle("sd-gewaehlt", i >= 0);   // Feld gewählt: Aufgabe oben kürzer, damit die Karte sichtbar bleibt
    ebene.querySelector(".sd-panel").innerHTML = html + (i >= 0 ? `<button type="button" class="sd-zu" data-sd-tun="abwaehlen" aria-label="${t("schliessen")}">×</button>` : "");
    haendlerRestAktualisieren();
    bauListeRollen(i);
  }
  // Bauliste: Neu gewähltes Feld rollt zum Gebäude, das die Aufgabe verlangt. Zeichnet die Liste nur neu
  // (z. B. weil Holz dazukommt), bleibt sie dort, wo man sie hingerollt hat.
  let bauRolle = {i:-1, x:0};
  function bauListeRollen(i){
    const liste = ebene.querySelector(".sd-bauen");
    if (!liste) return;
    if (bauRolle.i === i) liste.scrollLeft = bauRolle.x;
    else {
      const ziel = liste.querySelector(".sd-zeig");
      if (ziel){
        const a = liste.getBoundingClientRect(), b = ziel.getBoundingClientRect();
        const links = liste.scrollLeft + b.left - a.left - (a.width - b.width) / 2;
        const ruhig = typeof OPT !== "undefined" && OPT.anim === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches;
        liste.scrollTo({left:Math.max(0, links), behavior:ruhig ? "auto" : "smooth"});
      }
      bauRolle = {i, x:Math.max(0, liste.scrollLeft)};
    }
    liste.addEventListener("scroll", () => { bauRolle = {i, x:liste.scrollLeft}; }, {passive:true});
  }
  function alles(){ brettZeichnen(); lebenZeichnen(); kopfZeichnen(); aufgabeZeichnen(); panelZeichnen(); kundeBewegen(); haendlerBewegen(); }
  // Kundschafter unterwegs: Anteil des Wegs vom Feuer zum Ziel (0 … 1); ältere Spielstände ohne Dauer stehen schon am Ziel
  const kundeAnteil = () => { const k = Z().kunde; return !k ? 0 : k.dauer ? Math.min(1, Math.max(0, 1 - k.rest / k.dauer)) : 1; };
  function kundeOrt(){
    const k = Z().kunde, [x0, y0] = mitte(START), [x1, y1] = mitte(k.ziel), a = kundeAnteil();
    return `transform:translate(${(x0 + (x1 - x0) * a).toFixed(1)}px,${(y0 + (y1 - y0) * a).toFixed(1)}px)`;
  }
  function kundeBewegen(){
    const m = Z().kunde && ebene.querySelector(".sd-kunde-marke");
    if (m) m.setAttribute("style", kundeOrt());
  }

  // Meldungen in einer kleinen Warteschlange: eine neue Meldung überschreibt die laufende erst, wenn diese
  // mindestens kurz zu lesen war (sonst gingen «gebaut», «Zuzug» und «Winter» kurz nacheinander verloren).
  // Warnungen kommen vor Freude-Meldungen dran; gleiche Texte nur einmal.
  const meldeSchlange = []; let meldungSeit = 0;
  // Lesezeit: Grundzeit + Zeit pro Zeichen (Sek B, auf Einfach mehr)
  // Regler «Meldungsdauer» in den Einstellungen (50–200 %) gilt auch im Dorf
  const meldeFaktor = () => (typeof OPT !== "undefined" && OPT.meldungsdauer > 0 ? OPT.meldungsdauer : 100) / 100;
  const meldeDauer = (n = 60) => (3000 + n * 70 + (S.schwierigkeit === "einfach" ? 1500 : 0)) * meldeFaktor();
  const meldeMin = (n = 60) => (2200 + n * 45 + (S.schwierigkeit === "einfach" ? 800 : 0)) * meldeFaktor();
  // Ertrag (plus, z. B. {nahrung:4}) als grünes Abzeichen hinter dem Satz – wie überall sonst im Spiel
  const plusHtml = plus => plus ? ` <span class="sd-preise">${gewinn(plus)}</span>` : "";
  function meldungZeigen(text, art, plus){
    const m = ebene.querySelector(".sd-meldung");
    m.textContent = text; m.dataset.text = text; if (plus) m.insertAdjacentHTML("beforeend", plusHtml(plus));
    m.className = "sd-meldung " + art; m.hidden = false; meldungSeit = performance.now();
    if (art === "warn") ton("warn", 1.5);
    clearTimeout(meldungUhr);
    meldungUhr = setTimeout(meldungWeiter, meldeSchlange.length ? meldeMin(text.length) : meldeDauer(text.length));
  }
  function meldungWeiter(){
    const m = ebene.querySelector(".sd-meldung");
    if (meldeSchlange.length){ const [text, art, plus] = meldeSchlange.shift(); meldungZeigen(text, art, plus); }
    else m.hidden = true;
  }
  const meldeLog = [];   // die letzten Meldungen (auch wartende) – für Tests
  // Verlauf: alle Meldungen dieser Sitzung (neueste zuerst, max. 40) – auch die, die in der Warteschlange weggefallen sind
  const verlauf = [];
  // Nur in den Verlauf (und das Test-Log), ohne Meldung auf dem Bildschirm. Zählt nicht als «neu»: Bau-Animation,
  // Schild unter dem Leute-Zähler oder Symbol auf der Karte zeigen es schon (22.12.2026: Zähler stand ab Minute 15 auf 40)
  function stillMelden(text, art = "", plus = null){
    meldeLog.push(text); if (meldeLog.length > 8) meldeLog.shift();
    if (verlauf[0]?.text !== text){ verlauf.unshift({text, art, plus, wann:performance.now()}); if (verlauf.length > 40) verlauf.pop(); }
  }
  // Zahl am Verlauf = nur Meldungen, die das Kind NICHT gesehen hat (in der vollen Warteschlange weggefallen)
  function melden(text, art = "", plus = null){
    meldeLog.push(text); if (meldeLog.length > 8) meldeLog.shift();
    if (verlauf[0]?.text !== text){ verlauf.unshift({text, art, plus, wann:performance.now()}); if (verlauf.length > 40) verlauf.pop(); }
    const m = ebene.querySelector(".sd-meldung");
    const jetzt = m.dataset.text ?? m.textContent;
    const offen = !m.hidden && performance.now() - meldungSeit < meldeMin(jetzt.length);
    if (!m.hidden && jetzt === text) return;
    if (!offen && !meldeSchlange.length){ meldungZeigen(text, art, plus); return; }
    if (meldeSchlange.some(([x]) => x === text)) return;
    if (art === "warn") meldeSchlange.unshift([text, art, plus]); else meldeSchlange.push([text, art, plus]);
    // Voll: die älteste gewöhnliche Meldung fällt weg, nicht die neue (Warnungen bleiben)
    if (meldeSchlange.length > 3){ const alt = meldeSchlange.findIndex(([, a]) => a !== "warn"); meldeSchlange.splice(alt >= 0 ? alt : 0, 1); verlaufNeu++; verlaufZahl(); }
    clearTimeout(meldungUhr);
    meldungUhr = setTimeout(meldungWeiter, Math.max(0, meldeMin(jetzt.length) - (performance.now() - meldungSeit)));
  }

  // Zahl nur für verpasste Meldungen (seit dem letzten Öffnen); sonst nur das Symbol – keine «Pflicht»-Zahl
  let verlaufNeu = 0;
  function verlaufZahl(){ const b = ebene?.querySelector(".sd-verlauf-zahl"); if (!b) return; const neu = Math.min(verlaufNeu, 40); b.textContent = neu ? String(neu) : ""; b.hidden = !neu; }
  function verlaufZeigen(auf){
    const v = ebene.querySelector(".sd-verlauf");
    if (!auf){ v.hidden = true; return; }
    const jetzt = performance.now(), wann = ms => { const min = Math.floor((jetzt - ms) / 60000); return min < 1 ? t("verlauf-jetzt") : t("verlauf-min", {n:min}); };
    v.innerHTML = `<div class="sd-verlauf-kopf"><h3>${t("verlauf-titel")}</h3><button type="button" class="sd-zu" data-sd-tun="verlauf-zu" aria-label="${t("schliessen")}">×</button></div>`
      + (verlauf.length ? `<ol>${verlauf.map(e => `<li class="${e.art}"><small>${wann(e.wann)}</small>${e.text.replace(/[&<>]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;"})[c])}${plusHtml(e.plus)}</li>`).join("")}</ol>`
        : `<p class="sd-klein">${t("verlauf-leer")}</p>`);
    v.hidden = false;
    v.querySelector(".sd-zu").focus({preventScroll:true});
  }

  /* ---------- Handeln ---------- */
  /* ---------- Engpässe: Marke am Zähler statt Meldung ----------
     Rot = passiert gerade (Holz geht verloren, Wasser leer …), gelb = bald (knapp, verdirbt, Winter kommt).
     Antippen → Blase mit Erklärung und Knopf, der direkt zur Lösung führt. Beim ersten Mal öffnet sie sich von selbst. */
  let wunschBau = [], blaseArt = "", blaseBauZiel = "", blaseUhr = 0;
  const gesehen = new Set();
  const lagerVoll = () => Z().holz >= holzPlatz() - .5;
  // Ohne Wald in Reichweite findet ein Jäger kaum Wild: dann nicht vorschlagen (Kontrolllauf Schwer: 4 Jäger brachten 8/min)
  const nahrungBau = () => ["feld", "jaeger", "stall", "steg"].filter(g => bauListe().includes(g) && (g !== "jaeger" || waldInReichweite()));
  const bauKnopf = (liste, text) => { liste = liste.filter(g => bauListe().includes(g)); if (!liste.length) return null;
    return {tun:"bau-zeigen", wert:liste.join(","), bild:hausBild(liste[0]),
      text:liste.length === 1 ? t("geb." + hausBild(liste[0])) + " " + preis({holz:WERTE.kosten[liste[0]]}) : t("eng.oder", {a:t("geb." + liste[0]), b:t("geb." + liste[1])})}; };
  // Frühe Bauaufgaben: bei fast vollem Lager zuerst die Aufgabe lösen, statt Platz für noch mehr Holz zu schaffen.
  // Der Knopf öffnet nur den passenden Bauplatz; Kosten und Bauentscheidung bleiben unverändert.
  function holzBauZiel(){
    const z = Z(), [id] = schritte()[aktuellerSchritt()] || [];
    if (z.epoche !== 1 || besuch || !z.gefaellt) return null;
    if (id === "axt" && z.holz >= WERTE.axtKosten[1]) return {art:"lager-axt", bild:"axt"};
    if (!["brunnen", "feld", "huette", "holzfaeller", "lager", "speicher"].includes(id)) return null;
    const liste = (ZIEL_BAU[id] || []).filter(g => bauListe().includes(g) && z.holz >= WERTE.kosten[g]);
    const g = liste[0], err = erreicht();
    if (!g) return null;
    const frei = [...err].filter(i => baubar(i, err)).sort((a,b) => abstand(a,START)-abstand(b,START));
    const ort = standortGebaeude.includes(g) ? frei.sort((a,b)=>standortWert(b,g)-standortWert(a,g)||abstand(a,START)-abstand(b,START)||a-b)[0] : frei[0];
    return ort === undefined ? null : {art:"lager-bau", bild:hausBild(g), g, ort};
  }
  function engpaesse(){
    const z = Z(), e = {};
    if (besuch || !ebene || aktuellerSchritt() === 0 && !z.gefaellt) return e;
    const wald = {tun:"wald-zeigen", text:t("eng.wald-knopf"), bild:"axt"};
    const nahrung = bauKnopf(nahrungBau(), "eng.nahrung-knopf"), brunnen = bauKnopf(["brunnen"], "eng.brunnen-knopf");
    // Holz
    if (z.holz < 1) e.holz = {stufe:"rot", art:"holz-leer", knopf:wald};
    else {
      const offen = blaseArt === "lager-bau" || blaseArt === "lager-axt";
      const blase = ebene.querySelector(".sd-blase");
      const ziel = z.holz >= holzPlatz() - (offen && !blase.hidden ? 15 : 10) ? holzBauZiel() : null;
      if (ziel) e.holz = {stufe:lagerVoll() ? "rot" : "gelb", ...ziel,
        knopf:{tun:"holzziel-zeigen", bild:ziel.bild, text:t(ziel.g ? "eng.bauplatz-zeigen" : "eng.axt-zeigen")}};
      else if (lagerVoll() && (z.liste.length || anzahl("holzfaeller"))) e.holz = {stufe:"rot", art:"lager", knopf:bauKnopf(["lager"], "eng.lager-knopf"), bild:"lager"};
    }
    // Gelb, sobald der Vorrat beim jetzigen Verbrauch in weniger als WERTE.warnS Sekunden leer ist (7.12.2026: «unter 10»
    // reichte bei 75 Leuten nur noch 2 Sekunden – langsame Kinder kamen nie rechtzeitig)
    const bald = art => { const r = raten(art), netto = (r.minus - r.plus) / 60; return netto > 0 && z[art] / netto < WERTE.warnS; };
    // Wasser
    if (z.wasser < 1) e.wasser = {stufe:"rot", art:"wasser-leer", knopf:brunnen, bild:"brunnen"};
    else if (z.wasser < 10 || bald("wasser")) e.wasser = {stufe:"gelb", art:"wasser-knapp", knopf:brunnen, bild:"brunnen"};
    // Nahrung
    if (z.nahrung < 1) e.nahrung = {stufe:"rot", art:"nahrung-leer", knopf:nahrung, bild:"feld"};
    else if (z.nahrung < 10 || bald("nahrung")) e.nahrung = {stufe:"gelb", art:"nahrung-knapp", knopf:nahrung, bild:"feld"};
    else if (z.nahrung > vorratSchutz() + 5) e.nahrung = {stufe:"gelb", art:"verderb", knopf:bauKnopf(["speicher", "raeucher"], "eng.speicher-knopf"), bild:"speicher"};
    // Leute: warum niemand zuzieht
    const g = wachsGrund();
    if (g === "grund-platz" && (z.epoche >= 2 || aktuellerSchritt() >= 3)) e.leute = {stufe:"gelb", art:"platz", knopf:bauKnopf(["huette"], "eng.haus-knopf"), bild:hausBild("huette")};
    else if (g === "grund-wasser") e.leute = {...e.wasser, art:"leute-wasser"};
    else if (g === "grund-nahrung") e.leute = {...e.nahrung, art:"leute-nahrung"};
    else if (g === "grund-holz") e.leute = {...e.holz, art:"leute-holz"};
    return e;
  }
  const markeBild = b => b === "winter" ? IKON.winter : b === "axt" ? `<svg viewBox="-12 -12 24 24"><use href="#sd-axt" x="-12" y="-12" width="24" height="24"/></svg>`
    : b ? `<svg viewBox="-24 -24 48 48"><use href="#sd-${b}" x="-24" y="-26" width="48" height="48"/></svg>` : "<b>!</b>";
  function markenZeigen(){
    if (!ebene) return;
    const e = engpaesse();
    for (const k of ["holz", "wasser", "nahrung", "leute", "jahreszeit"]){
      const chip = ebene.querySelector(k === "jahreszeit" ? ".sd-jahreszeit" : ".sd-werte .sd-" + k), m = chip?.querySelector(".sd-marke");
      if (!m) continue;
      const x = e[k], schluessel = x ? x.stufe + x.art : "";
      if (m.dataset.s !== schluessel){ m.dataset.s = schluessel; m.hidden = !x; m.className = "sd-marke " + (x ? x.stufe : ""); m.innerHTML = x ? markeBild(x.bild || x.knopf?.bild) : ""; }
      chip.classList.toggle("eng-rot", x?.stufe === "rot");
      // Beim ersten Mal von selbst erklären (nur echte Probleme, nicht wenn schon etwas offen ist)
      const bauHinweis = x?.art === "lager-bau" || x?.art === "lager-axt";
      const automatisch = bauHinweis ? k === "holz" && !Z().holzBauHinweisGesehen && !pausiert() && !ebene.querySelector(".sd-bauen .sd-zeig:not(:disabled)")
        : x?.stufe === "rot" && !gesehen.has(x.art);
      if (x && automatisch && ebene.querySelector(".sd-blase").hidden && ebene.querySelector(".sd-meldung").hidden){
        gesehen.add(x.art); blaseZeigen(k, x);
      }
    }
    // Problem gelöst → Blase zu
    const b = ebene.querySelector(".sd-blase");
    if (!b.hidden && blaseArt && (!Object.values(e).some(x => x.art === blaseArt) ||
      (blaseArt === "lager-bau" && e.holz?.g !== blaseBauZiel))) b.hidden = true;
  }
  // Einmal pro Spiel: Winter erklären, Spiel steht still bis «Verstanden» angekreuzt und «Weiter» getippt
  function winterKarte(){
    const k = ebene.querySelector(".sd-winterkarte");
    k.innerHTML = `<div class="sd-wk"><div class="sd-wk-bild">${IKON.winter}</div><h3>${t("wk.titel")}</h3>
      <ul><li>${t("wk.feld")}</li><li>${t("wk.holz")}</li><li>${t("wk.vorrat")}</li></ul>
      <label class="sd-wk-ok"><input type="checkbox"> ${t("eng.verstanden")}</label>
      <button type="button" class="sd-knopf" data-sd-tun="winter-ok" disabled>${t("wk.weiter")}</button><p class="sd-klein">${t("wk.spaeter")}</p></div>`;
    k.querySelector("input").addEventListener("change", e => { k.querySelector("button").disabled = !e.target.checked; });
    k.hidden = false;
  }
  /* Ertrag und Verbrauch pro Minute für Wasser und Nahrung: Die Blase zeigt beides, damit man sieht, wie viel fehlt
     (Durchspielen 4.12.2026: Lernende bauten blind Felder, weil nur «Keine Nahrung» dastand). */
  const waldInReichweite = () => { const err = erreicht(); return [...Array(N).keys()].some(i => "wd".includes(typ(i)) && (err.has(i) || nachbarn(i).some(j => err.has(j)))); };
  function holzRaten(){
    const z = Z(), p = personal();
    holzRein = holzRein.filter(([t]) => t > spielUhr - 60);
    const fenster = Math.max(20, Math.min(60, spielUhr));
    const plus = holzRein.reduce((a, [, n]) => a + n, 0) * 60 / fenster;
    let minus = feuerProS() + anzahl("raeucher") * WERTE.raeucherHolz;
    for (const i of p.besetzt){
      if (geb(i) === "koehler" && (z.kohle || 0) < WERTE.kohleMax && z.holz > WERTE.koehlerReserve) minus += ertrag(i).n * WERTE.koehlerHolz;
      if (geb(i) === "ofen" && (z.erz || 0) > 0 && !(z.bronze >= WERTE.bronzeSpaet)) minus += ertrag(i).n * WERTE.ofenHolz;
    }
    return {plus:Math.round(plus), minus:Math.round(minus * 60)};
  }
  /* Warten ohne Ziel ist zäh (Analyse 19.12.: ein Drittel bis die Hälfte der Dorf-Zeit «Fehlt: Holz»): Kommt netto Holz
     herein, zeigt die Aufgabe, wann es reicht («≈ 30 s»), gerundet, damit die Zahl nicht zappelt (22.12.2026). */
  function holzEta(fehlt){
    if (fehlt <= 0) return "";
    const z = Z(), p = personal();
    const manuell = z.liste.length > 0 && p.frei > 0;
    const holzfaeller = [...p.besetzt].filter(i => geb(i) === "holzfaeller");
    const automatisch = holzfaeller.some(i => holzfaellerZiel(i) !== undefined);
    const hinweis = text => ` <small class="sd-eta">${text}</small>`;
    // Die Rate der letzten Minute ist kein laufender Countdown: Ohne Fällauftrag kommt kein neues Holz.
    if (!manuell && !automatisch){
      if (z.liste.length) return hinweis(t("wird-gefaellt-niemand"));
      if (holzfaeller.some(i => pflanzOrt(i) !== undefined)) return hinweis(t("fehlt-holz-pflanzt"));
      return hinweis(t(waldInReichweite() ? "fehlt-holz-aktiv" : "fehlt-holz-wald"));
    }
    const r = holzRaten(), netto = r.plus - r.minus;
    const s = netto > 0 ? fehlt / netto * 60 : Infinity;
    if (s > 600) return manuell ? hinweis(t("fehlt-holz-weiter")) : "";
    const dauer = s < 60 ? t("fehlt-eta-s", {n:Math.max(10, Math.ceil(s / 10) * 10)}) : t("fehlt-eta-min", {n:Math.ceil(s / 60)});
    return hinweis(t(manuell ? "fehlt-eta-faellen" : "fehlt-eta-ertrag", {dauer}));
  }
  function raten(art){
    if (art === "holz") return {...holzRaten(), n:0};
    const z = Z(), p = personal();
    let plus = 0;
    for (const i of p.besetzt){ const e = ertrag(i); if (e && e.art === art && geb(i) !== "steg") plus += e.n; }
    let minus = essenProS(art);
    const proMin = n => Math.round(n * 60);
    // Wie viel bringt ein weiteres Gebäude? Brunnen ohne Bach, Feld im Sommer
    const g = art === "wasser" ? "brunnen" : bauListe().includes("feld") ? "feld" : "jaeger";
    const eins = g === "brunnen" ? WERTE.brunnen * mal("eimer") : g === "feld" ? WERTE.feld * mal("pflug") * mal("schar") * (hat("muehle") ? 1.25 : 1) : WERTE.jaeger;
    const fehlt = Math.max(0, minus - plus), n = fehlt > 0 ? Math.ceil(fehlt / eins) : 0;
    return {plus:proMin(plus), minus:proMin(minus), n, geb:g};
  }
  function ratenZeile(art){
    const r = raten(art);
    const zeile = `${t("eng.raten-plus")} ${gewinn({[art]:r.plus}, "/min")} ${t("eng.raten-minus")} ${verbrauch({[art]:r.minus})}`;
    const holzFehlt = art === "holz" && r.minus > r.plus ? " " + t(waldInReichweite() ? "eng.raten-holz" : "eng.raten-holz-kein-wald") : "";
    return `<p class="sd-raten">${zeile}${r.n ? " " + t(r.n === 1 ? "eng.raten-fehlt-1" : "eng.raten-fehlt", {n:r.n, geb:t("geb." + r.geb + (r.n === 1 ? "" : "-mehrzahl"))}) : ""}${holzFehlt}</p>`;
  }
  function blaseZeigen(k, x){
    const z = Z(), b = ebene.querySelector(".sd-blase"), werte = {n:Math.floor(z.holz), platz:holzPlatz(), schutz:vorratSchutz(),
      s:Math.ceil(istWinter() ? WERTE.sommerS + WERTE.winterS - imJahr() : WERTE.sommerS - imJahr()), holz:verbrauch({holz:Math.max(1, Math.round(feuerProS() * 60))}), dorf:dorf(), zeit:epocheText().split(" · ")[0]};
    const art = x ? x.art : k === "jahreszeit" ? (istWinter() ? "winter-info" : "sommer-info") : "info-" + k;
    const knopf = x?.knopf;
    if (art === "lager-bau" || art === "lager-axt"){
      werte.ziel = x.g ? t("geb." + x.bild) : "";
      blaseBauZiel = x.g || "";
      if (!Z().holzBauHinweisGesehen){ Z().holzBauHinweisGesehen = true; speichern(); }
    }
    b.className = "sd-blase " + (x?.stufe || "info") + (k === "jahreszeit" ? " unten" : "");
    b.innerHTML = `<button type="button" class="sd-zu" data-sd-tun="blase-zu" aria-label="${t("schliessen")}">×</button>
      <div class="sd-blase-zeile"><p><b>${t("eng." + art + ".titel", werte)}</b> ${t("eng." + art + ".info", werte)}${!knopf && x?.stufe ? " " + t("eng.bald") : ""}</p>`
      // Knopf rechts neben dem Text (kurz: Gebäude + Kosten), keine eigene Zeile
      + (knopf ? `<button type="button" class="sd-knopf" data-sd-tun="${knopf.tun}" data-wert="${knopf.wert || ""}">${knopf.text}</button>` : "") + `</div>`
      + (/wasser/.test(art) ? ratenZeile("wasser") : /nahrung/.test(art) ? ratenZeile("nahrung") : /holz|^lager$/.test(art) && !/winter|sommer/.test(art) ? ratenZeile("holz") : "");
    // Pfeil zeigt auf den Zähler, zu dem die Blase gehört
    b.hidden = false;
    // Pfeil zeigt auf den Zähler, wenn der über (bzw. bei «unten» unter) der Blase liegt; sonst kein Pfeil
    const chip = ebene.querySelector(k === "jahreszeit" ? ".sd-jahreszeit" : ".sd-werte .sd-" + k), br = b.getBoundingClientRect(), r = chip?.getBoundingClientRect();
    const passt = r && (b.classList.contains("unten") ? r.top >= br.bottom - 2 : r.bottom <= br.top + 2);
    b.classList.toggle("ohne-pfeil", !passt);
    if (passt) b.style.setProperty("--pfeil", Math.round(r.left + r.width / 2 - br.left - 8) + "px"); blaseArt = x?.stufe ? x.art : "";
    clearTimeout(blaseUhr); if (!x) blaseUhr = setTimeout(() => { b.hidden = true; }, 7000);
  }
  function feldTippen(i){
    if (besuch) return;
    wunschBau = [];
    if (wild && wild.i === i){ wildFangen(); return; }
    ton("tippen", .08);
    const err = erreicht();
    auswahl = i === auswahl ? -1 : i; abbauFrage = -1;
    // Wald direkt fällen: Antippen eines erreichbaren Waldes setzt ihn auf die Liste
    if (auswahl >= 0 && faellbar(i, err) && !Z().liste.includes(i)) Z().liste.push(i);
    alles();
  }
  function tun(was, wert){
    if (typeof was === "string" && was.startsWith("haendler-")){ haendlerTun(was); return; }
    if (was === "verlauf" || was === "verlauf-zu"){ verlaufZeigen(was === "verlauf"); if (was === "verlauf"){ verlaufNeu = 0; verlaufZahl(); } return; }
    const z = Z();
    if (was === "abwaehlen"){ auswahl = -1; abbauFrage = -1; wunschBau = []; alles(); return; }
    if (was === "bronze-person-zeigen" || was === "eisen-person-zeigen"){
      const bronze=was==="bronze-person-zeigen", i=Number(wert);
      if(z.epoche!==(bronze?2:3)||!Number.isInteger(i)||!(bronze?["mine","ofen","handel"]:["grube","koehler","rennofen","schmiede"]).includes(geb(i)))return;
      auswahl=-1;feldTippen(i);return;
    }
    if (was === "blase-zu"){ ebene.querySelector(".sd-blase").hidden = true; return; }
    if (was === "aufgabe-auf"){ aufOffen = true; clearTimeout(aufUhr); aufgabeZeichnen(); return; }
    if (was === "chip"){ blaseZeigen(wert, engpaesse()[wert] || null); return; }
    if (was === "winter-ok"){ if (!ebene.querySelector(".sd-winterkarte input").checked) return; z.winterOk = true; ebene.querySelector(".sd-winterkarte").hidden = true; speichern(); return; }
    if (was === "holzziel-zeigen"){
      ebene.querySelector(".sd-blase").hidden = true;
      const ziel = holzBauZiel();
      if (!ziel) return;
      if (!ziel.g){
        aufOffen = true; clearTimeout(aufUhr); aufgabeStand = ""; aufgabeZeichnen();
        ebene.querySelector('.sd-aufgabe [data-sd-tun="axt"]')?.focus({preventScroll:true});
        return;
      }
      auswahl = ziel.ort; abbauFrage = -1; wunschBau = [ziel.g]; gezeichnet = ""; panelStand = ""; alles();
      return;
    }
    if (was === "bau-zeigen"){
      ebene.querySelector(".sd-blase").hidden = true;
      const err = erreicht(), frei = [...err].filter(i => baubar(i, err)).sort((a, b) => abstand(a, START) - abstand(b, START));
      if (!frei.length){ melden(t("lager-kein-platz"), "warn"); return; }
      // Am Bach bauen, wenn ein Steg gewünscht ist und es nur dort geht
      const liste = String(wert).split(","), amBach = i => nachbarn(i).some(j => typ(j) === "b");
      const g = liste.find(g => standortGebaeude.includes(g));
      const ort = g && liste[0] === g ? frei.sort((a,b)=>standortWert(b,g)-standortWert(a,g)||abstand(a,START)-abstand(b,START)||a-b)[0]
        : frei.find(i => liste.some(g => g !== "steg" || amBach(i))) ?? frei[0];
      auswahl = ort; abbauFrage = -1; wunschBau = liste; gezeichnet = ""; panelStand = ""; alles();
      return;
    }
    if (was === "wald-zeigen"){
      ebene.querySelector(".sd-blase").hidden = true;
      const err = erreicht(), w = [...Array(N).keys()].filter(i => faellbar(i, err) && !z.liste.includes(i)).sort((a, b) => abstand(a, START) - abstand(b, START))[0];
      if (w === undefined){ auswahl = -1; alles(); return; }
      auswahl = -1; feldTippen(w); return;
    }
    if (was === "bruecke"){
      const k = stufe().bruecke;
      const erreichtVorher = erreicht();
      if (auswahl < 0 || z.holz < k || !brueckebar(auswahl, erreichtVorher)) return;
      z.holz -= k; z.geb[auswahl] = "bruecke";
      ton("bauen");
      // Noch kein Ufer erreicht: das nächste Wasserfeld auf dem kürzesten Weg gleich auswählen (Knopf «Brücke bauen»)
      const err2 = erreicht(), weiter = nachbarn(auswahl).filter(j => brueckebar(j, err2)).sort((a, b) => brueckeRest(a, err2) - brueckeRest(b, err2))[0];
      const amUfer = nachbarn(auswahl).some(j => neuesLand(j, erreichtVorher));   // Land drüben (nicht Wald am eigenen Ufer)
      if (!amUfer && weiter !== undefined){
        melden(t("bruecke-weiter"), "gut"); auswahl = weiter;
      } else { melden(t("bruecke-gebaut"), "gut"); auswahl = -1; }
      gezeichnet = ""; panelStand = ""; speichern(); alles(); return;
    }
    if (was === "reuse-leeren"){
      const n = auswahl >= 0 && fischtAmWasser(auswahl) ? reuseStand(auswahl) : 0;
      if (!n) return;
      z.nahrung = Math.min(WERTE.max, z.nahrung + n); z.reuse[auswahl] -= n;
      ertragZeigen(auswahl, n, "nahrung"); stillMelden(t("reuse-geleert"), "gut", {nahrung:n}); ton("nuesse");
      gezeichnet = ""; panelStand = ""; speichern(); alles(); return;
    }
    if (was === "nuesse"){
      if (auswahl < 0 || !sammelbar(auswahl, erreicht()) || !nussBereit(auswahl)) return;
      z.nahrung = Math.min(WERTE.max, z.nahrung + WERTE.nussNahrung);
      ertragZeigen(auswahl, WERTE.nussNahrung, "nahrung");
      (z.nuss ||= {})[auswahl] = Math.ceil(z.zeit + WERTE.nussS);
      melden(t("nuesse-gesammelt"), "gut", {nahrung:WERTE.nussNahrung}); ton("nuesse");
      gezeichnet = ""; panelStand = ""; speichern(); alles(); return;
    }
    if (was === "kundschafter"){
      const k = stufe().kunde, sicht = sichtbar(erreicht());
      if (auswahl < 0 || z.kunde || z.nahrung < k.n || !amNebelrand(auswahl, sicht)) return;
      // Der Kundschafter läuft vom Feuer bis zum Ziel: Grundzeit plus 1,2 s pro Feld Weg
      const dauer = k.s + 1.2 * abstand(START, auswahl);
      z.nahrung -= k.n; z.kunde = {ziel:auswahl, rest:dauer, dauer};
      melden(t("kundschafter-los", {s:k.s}), ""); ton("schritte");
      gezeichnet = ""; panelStand = ""; speichern(); alles(); return;
    }
    if (was === "einladen"){
      const k = einladenKosten();
      if (z.leute >= platz() || !leisten(k)) return;
      z.nahrung -= k.nahrung; z.wasser -= k.wasser; z.eingeladen = (z.eingeladen || 0) + 1;
      zuzug(true); panelStand = ""; speichern(); alles(); return;
    }
    if (was === "name-aendern"){ nameZeigen(); return; }
    if (was === "name-los"){
      const feld = ebene.querySelector(".sd-name input");
      z.name = nameWahl || nameSauber(feld?.value) || DORFNAMEN[z.seed % DORFNAMEN.length];
      ebene.querySelector(".sd-zeitsprung").hidden = true;
      aufgabeStand = ""; panelStand = ""; speichern(); alles(); return;
    }
    // Abbauen: halbes Holz zurück, die Person wird frei (zweimal tippen gegen Versehen)
    if (was === "abbauen"){
      const i = auswahl, g = geb(i);
      if (i < 0 || !g || g === "feuer") return;
      if (g === "huette" && z.leute > platz() - hausPlatz()){ melden(t("abbau-bewohnt"), "warn"); return; }
      if (abbauFrage !== i){ abbauFrage = i; panelStand = ""; alles(); return; }
      const zurueck = abbauHolz(g);
      delete z.geb[i];
      z.holz = Math.min(holzPlatz(), z.holz + zurueck);
      abbauFrage = -1; auswahl = -1;
      melden(t("abgebaut", {name:t("geb." + g)}), "gut", zurueck ? {holz:zurueck} : null); ton("abbauen");
      gezeichnet = ""; panelStand = ""; lebenStand = ""; aufgabeStand = ""; speichern(); alles(); return;
    }
    if (was === "faellen"){
      const i = +wert, k = z.liste.indexOf(i);
      delete anmarsch[i];
      if (k >= 0){ z.liste.splice(k, 1); delete z.arbeit[i]; } else z.liste.push(i);
      alles(); return;
    }
    if (was === "bauen"){
      const k = WERTE.kosten[wert];
      if (auswahl < 0 || z.holz < k || !baubar(auswahl, erreicht())) return;
      if (wert === "steg" && !nachbarn(auswahl).some(j => typ(j) === "b")) return;
      if (wert === "grube" && !istBohnerz(auswahl)) return;
      if (wert === "wasserrad" && !nachbarn(auswahl).some(j => typ(j) === "b")) return;
      z.holz -= k; z.geb[auswahl] = wert; if (typ(auswahl) === "g") setzeTyp(auswahl, "l");
      stillMelden(t("gebaut", {name:t("geb." + wert)}), "gut");   // keine Meldung: Bau-Animation und Ton zeigen es
      if (wert === "spinnerei" && anzahl("spinnerei") === 1) setTimeout(() => melden(t("kinderarbeit"), ""), 400);
      ton("bauen"); if (wert === "brunnen" || wert === "steg") setTimeout(() => ton("wasser"), 520);
      auswahl = -1; speichern(); alles(); return;
    }
    if (was === "axt"){
      const kosten = WERTE.axtKosten[z.axt + 1];
      if (!kosten || z.holz < kosten) return;
      z.holz -= kosten; z.axt++;
      melden(t("axt-neu", {axt:t("axt." + z.axt), faktor:String(axtFaktor()).replace(".", ",")}), "gut");
      ton("klinge");
      speichern(); alles(); return;
    }
    if (was === "mine"){
      const k = WERTE.kosten.mine;
      if (auswahl < 0 || z.holz < k || !minebar(auswahl, erreicht())) return;
      z.holz -= k; z.geb[auswahl] = "mine";
      stillMelden(t("gebaut", {name:t("geb.mine")}), "gut"); ton("bauen"); setTimeout(() => ton("pickel"), 600);
      auswahl = -1; speichern(); alles(); return;
    }
    if (was === "tauschen"){
      const a = TAUSCH.find(x => x.id === wert), u = a && a.upg && UPG.find(x => x.id === a.upg);
      if (!a || !a.ep.includes(z.epoche) || auswahl !== z.nachbar || (a.braucht && !anzahl(a.braucht)) || (u && hat(u.id))) return;
      if (a.warten && (z.nachbarUhr || 0) > z.zeit) return;
      const kosten = u ? u.kosten : a.kosten;
      if (!leisten(kosten)) return;
      for (const [r, n] of Object.entries(kosten)) z[r] -= n;
      if (u) (z.upg ||= {})[u.id] = true;
      for (const [r, n] of Object.entries(a.gibt || {})) z[r] = Math.min(r === "holz" ? holzPlatz() : WERTE.max, (z[r] || 0) + n);
      if (a.warten) z.nachbarUhr = z.zeit + a.warten;
      melden(t("nachbar." + a.id + "-fertig"), "gut"); ton("bauen");
      gezeichnet = ""; panelStand = ""; speichern(); alles(); return;
    }
    if (was === "upg"){
      const u = UPG.find(x => x.id === wert);
      if (!u || u.nachbar || hat(u.id) || u !== naechstesUpg(u.geb) || !leisten(u.kosten) || (u.braucht && !hat(u.braucht))) return;
      for (const [r, n] of Object.entries(u.kosten)) z[r] -= n;
      (z.upg ||= {})[u.id] = true;
      stillMelden(t("upg-fertig", {name:t("upg." + u.id)}), "gut");   // Marke am Gebäude + Karte zeigen es
      ton(["bogen", "axt"].includes(u.id) ? "klinge" : "bauen");
      gezeichnet = ""; panelStand = ""; speichern(); alles(); return;
    }
    if (was === "barren"){
      if (z.bronze < WERTE.barrenBronze) return;
      z.bronze -= WERTE.barrenBronze; z.barren = (z.barren || 0) + 1; z.barrenGesamt = (z.barrenGesamt || 0) + 1;
      melden(t("barren-gegossen", {n:z.barren}), "gut");
      ton("giessen");
      panelStand = ""; speichern(); alles(); return;
    }
    if (was === "barren-tauschen"){
      if ((z.barren || 0) < 1) return;
      z.barren--; z.nahrung = Math.min(WERTE.max, z.nahrung + WERTE.barrenNahrung);
      melden(t("barren-getauscht"), "gut", {nahrung:WERTE.barrenNahrung});
      window.__erzweltErfolgFeier?.verkaufTon?.();
      panelStand = ""; speichern(); alles(); return;
    }
    if (was === "bronzeaxt"){
      if (z.bronze < WERTE.bronzeAxt || z.axt >= 3) return;
      z.bronze -= WERTE.bronzeAxt; z.axt = 3;
      melden(t("axt-neu", {axt:t("axt.3"), faktor:"2,5"}), "gut"); ton("giessen"); setTimeout(() => ton("klinge"), 900);
      speichern(); alles(); return;
    }
    if (was === "eisenaxt"){
      if ((z.eisen || 0) < WERTE.eisenAxt || z.axt >= 4 || !anzahl("schmiede")) return;
      z.eisen -= WERTE.eisenAxt; z.axt = 4;
      melden(t("axt-neu", {axt:t("axt.4"), faktor:"3"}), "gut"); ton("klinge");
      panelStand = ""; speichern(); alles(); return;
    }
    if (was === "eisenzeit-los"){ eisenzeitBeginnen(); return; }
    if (was === "industrie-los"){ industrieBeginnen(); return; }
    if (was === "garn-verkaufen"){
      if ((z.garn || 0) < WERTE.garnVerkauf) return;
      z.garn -= WERTE.garnVerkauf; frankenDazu(WERTE.garnVerkauf * WERTE.garnPreis);
      melden(t("garn-verkauft", {n:WERTE.garnVerkauf}), "gut", {franken:WERTE.garnVerkauf * WERTE.garnPreis}); window.__erzweltErfolgFeier?.verkaufTon?.();
      panelStand = ""; speichern(); alles(); return;
    }
    if (was === "bronzezeit"){ fragenZeigen("1", 0); return; }
    if (was === "bronzezeit-los"){
      z.epoche = 2; delete z.neuLetzt; ebene.querySelector(".sd-zeitsprung").hidden = true;
      const wald = waldZurueck();
      gezeichnet = ""; aufgabeStand = ""; panelStand = ""; speichern(); alles();
      verwandeln();
      if (anzahl("huette")) melden(t("verwandelt", {n:WERTE.platzBlockhaus}) + (Object.keys(Z().geb).some(i => istPfahlbau(+i)) ? " " + t("verwandelt-pfahlbau") : ""), "gut");
      if (wald) melden(t("wald-zurueck", {n:wald}), "gut");
      return;
    }
    if (was === "zeitsprung"){ fragenZeigen(String(Math.min(4, Math.max(2, Z().epoche))), 0); return; }
    if (was === "antwort"){ antworten(wert); return; }
    if (was === "frage-weiter"){ const f = frage; frage = null; f.nr + 1 < FRAGEN[f.ep] ? fragenZeigen(f.ep, f.nr + 1) : zeitsprungZeigen({1:"bronzezeit", 2:"eisenzeit", 3:"industrie"}[f.ep]); return; }
    if (was === "besuch-ende"){ besuchEnde(); return; }
    if (was === "heute" || was === "damals"){ heute = was === "heute"; gezeichnet = ""; panelStand = ""; aufgabeStand = ""; lebenStand = ""; alles(); return; }
    if (was === "gegenwart"){ beenden(); return; }
  }
  /* ---------- Händler: siedlung-haendler.js (davor geladen) ---------- */
  const {zufallZw, haendlerArt, haendlerStand, haendlerWare, haendlerZahl, haendlerTakt, haendlerMenge, haendlerNoetig, haendlerAngebot, haendlerSchritt, haendlerZeit, haendlerFort, haendlerHandel, haendlerTun, haendlerBlock, haendlerRestAktualisieren, haendlerOrt, haendlerMarke, haendlerBewegen} = window.__erzweltSiedlungHaendler({R, W3, WERTE, Z, alles, anzahl, ertragZeigen, geb, hat, istWinter, mal, melden, mitte, personal, stillMelden, t, tausch,
    ebene:() => ebene, neuBis:ms => { haendlerNeuBis = ms; },
    frisch:(...was) => { if (was.includes("brett")) gezeichnet = ""; if (was.includes("panel")) panelStand = ""; if (was.includes("aufgabe")) aufgabeStand = ""; }});
  // Kontor (Industrialisierung): verkauft Garn, kauft Kohle (mit Bahnhof und Dampfmaschine), Nahrung und Holz; Baumwolle bringt der Händler
  let kontorUhr = 0;
  function frankenDazu(n){ const z = Z(); z.franken = (z.franken || 0) + n; z.frankenGesamt = (z.frankenGesamt || 0) + n; }
  const kontorReserve = z => (z.baumwolle || 0) < 10 ? Math.ceil(10 * WERTE.baumwollPreis * WERTE.preisSpanne[1]) : 0;
  function kontorUebersicht(i){
    const z=Z(), p=personal(), reserve=kontorReserve(z);
    const aktiv=p.besetzt.has(i), kohle=anzahl("bahnhof")&&anzahl("dampf");
    const kauf = (art,k,grenze) => t("kontor-kauf-zeile",{art:t(art),n:k.n,preis:chf(k.fr),grenze});
    return `<div class="sd-bronze-plan sd-kontor-plan"><div class="sd-bronze-plan-kopf"><b>${t("kontor-automatik")}</b><span class="${aktiv?"":"sd-grund"}">${t(aktiv?"kontor-aktiv":"kontor-pausiert")}</span></div>
      <small>${t("kontor-verkauf-zeile",{n:WERTE.garnVerkauf,preis:chf(WERTE.garnPreis)})}</small>
      <small>${kauf("nahrung",WERTE.kontorNahrung,20)}</small><small>${kauf("holz",WERTE.kontorHolz,20)}</small>
      <small>${kohle?kauf("steinkohle",WERTE.kontorKohle,10):t("kontor-kohle-spaeter")}</small>
      ${reserve?`<small>${t("kontor-reserve",{preis:chf(reserve)})}</small>`:""}</div>`;
  }
  function kontorZeit(dt){
    const z = Z();
    kontorUhr += dt * (anzahl("bahnhof") ? 2 : 1);
    if (kontorUhr < WERTE.kontorS) return;
    kontorUhr = Math.min(kontorUhr - WERTE.kontorS, WERTE.kontorS);
    // Garn ab 10 verkaufen. Ist keine Baumwolle mehr da, auch den Rest: sonst fehlt das Geld für die nächste Lieferung
    const keineBw = (z.baumwolle || 0) < 1;
    if ((z.garn || 0) >= WERTE.garnVerkauf || (keineBw && (z.garn || 0) >= 1)){ const n = Math.floor(z.garn); z.garn -= n; frankenDazu(n * WERTE.garnPreis); }
    // Wenig Baumwolle: für Kohle und Holz nur ausgeben, was über dem Preis von 10 Baumwolle liegt (Nahrung geht vor)
    const reserve = kontorReserve(z);
    const kauf = (k, r, rest = 0) => { if ((z.franken || 0) - k.fr < rest) return; z.franken -= k.fr; z[r] = Math.min(WERTE.max, (z[r] || 0) + k.n); };
    if (anzahl("bahnhof") && anzahl("dampf") && (z.kohle || 0) < 10) kauf(WERTE.kontorKohle, "kohle", reserve);
    if (z.nahrung < 20) kauf(WERTE.kontorNahrung, "nahrung");
    // Holz war im 19. Jh. knapp (Wälder übernutzt): das Kontor kauft Brennholz von weiter her
    if (z.holz < 20) kauf(WERTE.kontorHolz, "holz", reserve);
  }
  // Kupfererz (Berg) und Bohnerz (Eisenzeit): Nachwachsender Wald darf den Weg dorthin nicht wieder zumachen
  const erzErreicht = err => [...Array(N).keys()].some(i => typ(i) === "e" && nachbarn(i).some(j => err.has(j)))
    || bohnerz().some(i => err.has(i) || nachbarn(i).some(j => err.has(j)));
  // Frühling: junge Bäume auf leeren Lichtungen am Rand (mind. 3 Felder vom Feuer, neben Wald)
  /* Holz-Notbremse: Einmal pro Minute prüfen, ob Holz im Lager plus Holz im erreichbaren Wald (auch Wald hinter
     Wald, aber nicht über Wasser oder Berge) für die nächste Aufgabe reicht. Wenn nicht, wächst im nächsten
     Frühling doppelt so viel Wald nach – nur für dieses eine Jahr. Niemand soll ohne Holz feststecken. */
  let holzPruefUhr = 0, waldDoppelt = false, waldDoppeltGewesen = false;
  function holzImWald(){
    const z = Z(), ok = new Set(erreicht()), weg = [...ok];
    let holz = 0;
    while (weg.length){ const k = weg.pop(); for (const j of nachbarn(k)) if (!ok.has(j) && "wd".includes(typ(j)) && imTal(j)){ ok.add(j); weg.push(j); holz += WERTE.ertrag[typ(j)] || 0; } }
    return holz;
  }
  function holzBedarf(){
    const id = String(schritte()[aktuellerSchritt()]?.[0] || "");
    return (WERTE.kosten[id] || (id === "uebersetzen" ? stufe().bruecke : id === "axt" ? WERTE.axtKosten[1] : 0)) + 30;   // + Reserve für Feuer und Winter
  }
  let nachbarUhr2 = 0;
  function nachbarPruefen(dt){
    const z = Z();
    if (z.nachbarGefunden || z.epoche >= 4) return;
    nachbarUhr2 += dt; if (nachbarUhr2 < 2) return; nachbarUhr2 = 0;
    const i = nachbarOrt();
    if (i >= 0 && sichtbar(erreicht()).has(i)){ z.nachbarGefunden = true; melden(t("nachbar.gefunden"), "gut"); ton("fruehling"); gezeichnet = ""; speichern(); }
  }
  let haendeUhr = 0, haendeVorher = 0;
  function holzPruefen(dt){
    haendeUhr += dt;
    if (haendeUhr >= 1){   // «Hände fürs Holz» (personal) einmal pro Sekunde neu bestimmen
      haendeUhr = 0;
      holzHaende = Z().holz < Math.max(20, holzBedarf() - 30);
      const p = personal();
      if (p.fuersHolz && !haendeVorher){
        const wartet = Object.entries(Z().geb).filter(([, g]) => arbeitsplatz(g)).find(([i]) => !p.besetzt.has(+i));
        if (wartet) melden(t("haende-holz", {geb:t("geb." + bild(+wartet[0]))}));
      }
      haendeVorher = p.fuersHolz;
    }
    holzPruefUhr += dt;
    if (holzPruefUhr < 60) return;
    holzPruefUhr = 0;
    if (Z().holz + holzImWald() < holzBedarf()) waldDoppelt = true;
  }
  // Holzfäller: Reichweite 4 (mit Holztransport 5) begehbare Schritte.
  const pflanzUhr = {};
  const holzfaellerZiel = i => holzfaellerWald(i)[0]?.j;
  // Wo er pflanzen kann: leere Lichtung direkt daneben, nicht auf einem Feld, auf das die Aufgabe gerade zeigt
  // Holzfäller pflanzt neben sich; ist dort alles bebaut, auch ein Feld weiter (Kontrolllauf Schwer: mitten im Dorf
  // pflanzte er nie, «Kein Wald» blieb stehen)
  const pflanzOrt = i => {
    const frei = j => typ(j) === "l" && !geb(j) && !Z().liste.includes(j) && !zeiger().felder.includes(j);
    const wege = holzFussWege(i, 2);
    return [...wege.keys()].filter(j => j !== i && frei(j))
      .sort((a, b) => wege.get(a).length - wege.get(b).length || a - b)[0];
  };
  function nachwachsen(){
    const z = Z();
    // zuerst Lichtungen neben Wald; ist kaum Wald mehr da, bringen Wind und Vögel Samen auch auf freie Lichtungen
    // weiter weg (sonst könnte ein ganz abgeholztes Tal nie mehr Holz geben – Sackgasse)
    const leer = i => typ(i) === "l" && !geb(i) && !z.liste.includes(i) && abstand(i, START) >= 3;
    const weit = (a, b) => abstand(b, START) - abstand(a, START);
    const mitWald = [...Array(N).keys()].filter(i => leer(i) && nachbarn(i).some(j => "wd".includes(typ(j)))).sort(weit);
    const doppelt = waldDoppelt; waldDoppelt = false;
    // Notfall: Ist kein Wald mehr in Reichweite (alles gefällt, der Rest jenseits vom Bach), wachsen mindestens 3 Felder
    // nahe beim Dorf nach (Kontrolllauf Schwer, 5.12.2026: Holz 0, Brücke 40 Holz, nur 1 Feld pro Frühling, Sackgasse)
    const err = erreicht(), waldNah = [...Array(N).keys()].filter(i => "wd".includes(typ(i)) && (err.has(i) || nachbarn(i).some(j => err.has(j)))).length;
    const not = waldNah < 3;
    const soviel = Math.max(not ? 3 : 0, (stufe().wald + (hat("niederwald") ? WERTE.niederwaldPlus : 0)) * (doppelt ? 2 : 1));
    if (doppelt) waldDoppeltGewesen = true;
    const nahZuerst = (a, b) => abstand(a, START) - abstand(b, START);
    const samen = mitWald.length >= soviel && !not ? [] : [...Array(N).keys()].filter(i => leer(i) && !mitWald.includes(i) && !nachbarn(i).some(j => geb(j)) && (!not || err.has(i) || nachbarn(i).some(j => err.has(j)))).sort(not ? nahZuerst : weit);
    const orte = (not ? [...samen, ...mitWald] : [...mitWald, ...samen]).slice(0, soviel + 12);
    let n = 0;
    for (const i of orte){
      if (n >= soviel) break;
      const vorher = erreicht(), erzVorher = erzErreicht(vorher);
      // nicht auf die Spitze eines frisch gefällten Wegs (sonst wächst ein Weg, z. B. zum Bohnerz, gleich wieder zu)
      if (vorher.has(i) && nachbarn(i).filter(j => vorher.has(j)).length < 2) continue;
      setzeTyp(i, "w");
      const nachher = erreicht();
      const getrennt = Object.keys(z.geb).some(k => vorher.has(+k) && !nachher.has(+k)) || (erzVorher && !erzErreicht(nachher))
        || nachher.size < vorher.size - 1;   // neuer Wald darf keine Felder abschneiden (keinen Weg zumachen)
      if (getrennt){ setzeTyp(i, "l"); continue; }
      delete z.arbeit[i]; n++;
    }
    if (n) gezeichnet = "";
    return n;
  }
  // Zeitsprung in die Bronzezeit: die Blockhäuser wachsen eines nach dem anderen aus den Hütten
  function verwandeln(){
    if (typeof OPT !== "undefined" && OPT.anim === 0) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    ebene.querySelectorAll('.sd-geb-bild[data-bild="blockhaus"], .sd-geb-bild[data-bild="keltenhaus"], .sd-geb-bild[data-bild="arbeiterhaus"]').forEach((el, k) => {
      el.style.transformBox = "fill-box"; el.style.transformOrigin = "50% 100%";
      el.animate([{transform:"scale(.35)", opacity:0}, {transform:"scale(1.12)", opacity:1, offset:.7}, {transform:"scale(1)", opacity:1}],
        {duration:650, delay:300 + k * 220, easing:"ease-out", fill:"backwards"});
    });
  }
  // Ertrag fliegt vom Feld zum Zähler oben («+8 Holz»), der Zähler hüpft kurz
  function ertragZeigen(i, n, art){
    if (!ebene || ebene.hidden || !(n > 0)) return;
    const ziel = ebene.querySelector(".sd-" + art); if (!ziel) return;
    const ruhig = (typeof OPT !== "undefined" && OPT.anim === 0) || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const hupf = () => ziel.animate?.([{transform:"scale(1)"}, {transform:"scale(1.16)"}, {transform:"scale(1)"}], {duration:300, easing:"ease-out"});
    if (ruhig){ hupf(); return; }
    const d3 = window.__erzweltDorf3d;
    let xy = d3?.info?.().aktiv ? d3.bildschirmVon(i) : null;
    if (!xy){ const el = ebene.querySelector(`.sd-feldkarte .sd-feld[data-i="${i}"]`); if (!el) return; const b = el.getBoundingClientRect(); xy = [b.left + b.width / 2, b.top + b.height / 2]; }
    const zr = ziel.getBoundingClientRect();
    const x0 = xy[0], y0 = xy[1], dx = zr.left + zr.width / 2 - x0, dy = zr.top + zr.height / 2 - y0;
    const el = document.createElement("div");
    el.className = "sd-plus"; el.innerHTML = `${IKON[art] || ""}<b>+${Math.round(n)}</b>`;
    el.style.left = x0 + "px"; el.style.top = y0 + "px";
    document.body.append(el);
    const a = el.animate([{transform:"translate(-50%,-50%) scale(.5)", opacity:0}, {transform:"translate(-50%,-110%) scale(1.15)", opacity:1, offset:.22},
      {transform:"translate(-50%,-110%) scale(1)", opacity:1, offset:.45}, {transform:`translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.6)`, opacity:.9}],
      {duration:1150, easing:"cubic-bezier(.55,0,.5,1)"});
    a.onfinish = () => { el.remove(); hupf(); };
  }
  function setzeTyp(i, neu){ const a = Z().typ.split(""); a[i] = neu; Z().typ = a.join(""); }
  // Holz der letzten Spielminute (für die Blase am Holz-Zähler: Ertrag pro Minute)
  let spielUhr = 0, holzRein = [];
  function gefaellt(i){
    const z = Z(), ty = typ(i);
    holzRein.push([spielUhr, Math.min(WERTE.ertrag[ty], Math.max(0, holzPlatz() - z.holz))]);
    const voll = z.holz + WERTE.ertrag[ty] > holzPlatz();
    z.holz = Math.min(holzPlatz(), z.holz + WERTE.ertrag[ty]);
    warnung.lager = voll;
    ertragZeigen(i, WERTE.ertrag[ty], "holz");
    setzeTyp(i, "l"); delete z.arbeit[i]; z.gefaellt++;
    setTimeout(() => holzTragen(i), 60);
    ton("baum", 1.2);
    const k = z.liste.indexOf(i); if (k >= 0) z.liste.splice(k, 1);
    if (auswahl === i) auswahl = -1;
  }

  /* ---------- Wild: Reh und Wildschwein im Wald, Steinbock am Fels ---------- */
  function wildZeit(dt){
    if (wild){
      wild.rest -= dt;
      // Jagdhund: stellt das Wild von allein, wenn ein Jäger besetzt ist
      if (hat("hund") && WERTE.wildDa - wild.rest >= WERTE.hundS && [...personal().besetzt].some(i => geb(i) === "jaeger")){ wildFangen(true); return; }
      if (wild.rest <= 0){ wild = null; } return;
    }
    wildUhr += dt;
    if (wildUhr < WERTE.wildS) return;
    const sicht = sichtbar(erreicht());
    // nur Felder mitten im Sichtbaren (nicht am Nebelrand, wo Wolken das Tier verdecken)
    const orte = [...sicht].filter(i => "wdfe".includes(typ(i)) && !geb(i) && !Z().liste.includes(i) && nachbarn(i).every(j => sicht.has(j)));
    if (!orte.length) return;
    wildUhr = 0;
    const i = orte[Math.floor(Math.random() * orte.length)];
    const art = "fe".includes(typ(i)) ? "steinbock" : Math.random() < .5 ? "reh" : "wildschwein";
    wild = {i, art, rest:WERTE.wildDa};
    stillMelden(t("wild-da", {tier:t("wild." + art)})); ton("wild");   // keine Meldung: das Symbol auf der Karte reicht
  }
  function wildFangen(hund){
    const z = Z(), art = wild.art, n = Math.round(WERTE.wildNahrung * mal("bogen"));
    ertragZeigen(wild.i, n, "nahrung");
    wild = null;
    z.nahrung = Math.min(WERTE.max, z.nahrung + n);
    melden(t(hund ? "wild-hund" : "wild-erlegt", {tier:t("wild." + art)}), "gut", {nahrung:n});
    ton("jagd");
    alles();
  }

  /* ---------- Zeit ---------- */
  let warnung = {};
  function schritt(dt){
    spielUhr += dt;
    const z = Z(), p = personal(), durst = z.wasser <= 0;
    const tempoArbeit = axtFaktor() * (durst ? .5 : 1);
    // Bäume fällen: freie Leute arbeiten am ersten Baum der Liste
    const err = erreicht();
    z.liste = z.liste.filter(i => faellbar(i, err) || z.arbeit[i]);
    // Höchstens 2 pro Baum; wer übrig ist, nimmt den nächsten Baum der Liste. Gearbeitet wird erst, wenn die Leute
    // hingelaufen sind (2D: Wegzeit nach Abstand; 3D: bis eine Figur wirklich am Baum steht, sonst nach doppelter Wegzeit)
    wirdGehackt = false;
    if (z.liste.length && p.frei > 0){
      const d3 = window.__erzweltDorf3d, mit3d = document.getElementById("siedlung")?.classList.contains("mit-3d");
      z.liste.slice(0, Math.ceil(p.frei / WERTE.proBaum)).forEach((i, k) => {
        const n = Math.min(WERTE.proBaum, p.frei - k * WERTE.proBaum);
        if (anmarsch[i] === undefined) anmarsch[i] = anmarschZeit(i);
        anmarsch[i] -= dt;
        const am = mit3d && d3?.amBaum ? d3.amBaum(i) : null;
        // gearbeitet wird nur der Teil des Zeitschritts nach der Ankunft
        const ab = am === true ? dt : Math.min(dt, -anmarsch[i] - (am === null ? 0 : anmarschZeit(i)));
        if (ab <= 0) return;
        wirdGehackt = true;
        z.arbeit[i] = (z.arbeit[i] || 0) + n * tempoArbeit * ab;
        if (z.arbeit[i] >= WERTE.arbeit[typ(i)]){ delete anmarsch[i]; gefaellt(i); }
      });
    }
    // Gebäude mit Personal (Industrialisierung: welche Spinnereien laufen, ob die Dampfmaschine Kohle braucht)
    const laufen = z.epoche >= 4 ? laufendeSpinnereien() : [];
    const kraftNoetig = z.epoche >= 4 && [...p.besetzt].filter(i => geb(i) === "spinnerei").length > (istWinter() ? 0 : anzahl("wasserrad")) * WERTE.kraftJe;
    for (const i of p.besetzt){
      const g = geb(i);
      if (g === "brunnen") z.wasser += ertrag(i).n * dt;
      if (g === "feld" || g === "jaeger" || g === "stall") z.nahrung += ertrag(i).n * dt;
      if (g === "holzfaeller"){
        // Fällt Wald bis 4 bzw. 5 Felder weit (nächster zuerst); ist keiner mehr da, pflanzt er junge Bäume auf leere Lichtungen daneben
        const ziel = holzfaellerZiel(i);
        if (ziel !== undefined){
          z.arbeit[ziel] = (z.arbeit[ziel] || 0) + WERTE.holzfaellerArbeit * tempoArbeit * dt;
          if (z.arbeit[ziel] >= WERTE.arbeit[typ(ziel)]) gefaellt(ziel);
        } else {
          pflanzUhr[i] = (pflanzUhr[i] || 0) + tempoArbeit * dt;
          if (pflanzUhr[i] >= WERTE.pflanzS){ const ort = pflanzOrt(i); if (ort !== undefined){ pflanzUhr[i] = 0;
            // nicht pflanzen, wenn der Baum ein Gebäude oder das Erz vom Dorf abschneidet (wie beim Nachwachsen)
            const vorher = erreicht(), erzVorher = erzErreicht(vorher); setzeTyp(ort, "w"); const nachher = erreicht();
            if (Object.keys(z.geb).some(k => vorher.has(+k) && !nachher.has(+k)) || (erzVorher && !erzErreicht(nachher)) || nachher.size < vorher.size - 1) setzeTyp(ort, "l"); } }
        }
      }
      if (g === "mine") z.erz = Math.min(WERTE.max, z.erz + ertrag(i).n * dt);
      // Der Bronze-Ofen ruht, wenn genug Bronze da ist (Durchspielen 2: Bronze 45 → 225, das Holz war weg;
      // Kontrolllauf Schwer: schon in der Bronzezeit 115 Bronze, Holz 0 im Winter)
      if (g === "ofen" && !(z.bronze >= WERTE.bronzeSpaet)){
        const menge = Math.min(ertrag(i).n * dt, z.erz, z.holz / WERTE.ofenHolz);
        if (menge > 0){ z.erz -= menge; z.holz -= menge * WERTE.ofenHolz; z.kupfer = Math.min(WERTE.max, z.kupfer + menge); }
        if (z.kupfer >= 9 && z.zinn >= 1){
          z.kupfer -= 9; z.zinn -= 1; z.bronze = Math.min(WERTE.max, z.bronze + 10); z.bronzeGesamt += 10;
          melden(t("bronze-gegossen"), "gut"); ton("giessen");
        }
      }
      if (g === "grube") z.eisenerz = Math.min(WERTE.max, (z.eisenerz || 0) + ertrag(i).n * dt);
      if (g === "koehler" && (z.kohle || 0) < WERTE.kohleMax){
        // der Meiler nimmt nur Holz über einer Reserve (Feuer, Bauen) und hört auf, wenn genug Kohle da ist
        const m = Math.min(ertrag(i).n * dt, Math.max(0, z.holz - WERTE.koehlerReserve) / WERTE.koehlerHolz, WERTE.kohleMax - (z.kohle || 0));
        if (m > 0){ z.holz -= m * WERTE.koehlerHolz; z.kohle = Math.min(WERTE.max, (z.kohle || 0) + m); }
      }
      if (g === "rennofen" && (z.eisen || 0) < WERTE.eisenMax){   // genug Luppen auf Vorrat → Ofen ruht (spart Kohle und Holz)
        const m = Math.min(ertrag(i).n * dt, (z.eisenerz || 0) / WERTE.rennErz, (z.kohle || 0) / WERTE.rennKohle);
        if (m > 0){ z.eisenerz -= m * WERTE.rennErz; z.kohle -= m * WERTE.rennKohle; z.eisen = Math.min(WERTE.max, (z.eisen || 0) + m); z.eisenGesamt = (z.eisenGesamt || 0) + m; }
      }
      if (g === "spinnerei" && laufen.includes(i)){
        const m = Math.min(WERTE.spinnerei * dt, z.baumwolle || 0);
        if (m > 0){ z.baumwolle -= m; z.garn = Math.min(WERTE.max, (z.garn || 0) + m); }
      }
      if (g === "dampf" && kraftNoetig) z.kohle = Math.max(0, (z.kohle || 0) - WERTE.dampfKohle * dt);
      if (g === "kontor") kontorZeit(dt);
    }
    haendlerZeit(dt);   // Händler kommt, wartet am Stand (siehe haendlerZeit)
    // Kundschafter unterwegs: bei Ankunft werden das Ziel und Nachbarn im Nebel sichtbar
    if (z.kunde){
      z.kunde.rest -= dt;
      if (z.kunde.rest <= 0){
        const sicht = sichtbar(erreicht()), ziel = z.kunde.ziel;
        const neu = [ziel, ...nachbarn(ziel).filter(j => !sicht.has(j))].slice(0, stufe().kunde.felder);
        z.erkundet = [...new Set([...(z.erkundet || []), ...neu])];
        const fund = neu.some(j => typ(j) === "h") ? t("fund-hasel") : neu.some(j => typ(j) === "e" || typ(j) === "f") ? t("fund-fels") : neu.some(j => typ(j) === "b") ? t("fund-wasser") : "";
        melden(t("kundschafter-zurueck", {n:neu.length, fund}), "gut"); ton("horn");
        z.kunde = null; gezeichnet = ""; panelStand = "";
      }
    }
    // Häuser am Wasser fischen, Räucherhäuser brauchen Holz
    for (const [k, g] of Object.entries(z.geb)){
      if (fischtAmWasser(+k)){ const r = (z.reuse ||= {}); r[k] = Math.min(WERTE.reuseMax, (r[k] || 0) + WERTE.pfahlFisch * dt); }
      if (g === "raeucher") z.holz = Math.max(0, z.holz - WERTE.raeucherHolz * dt);
    }
    // Verbrauch
    z.wasser = Math.max(0, Math.min(WERTE.max, z.wasser - essenProS("wasser") * dt));
    z.nahrung = Math.max(0, Math.min(WERTE.max, z.nahrung - essenProS("nahrung") * dt));
    z.holz = Math.max(0, z.holz - feuerProS() * dt);
    // Vorräte: was über dem sicheren Lager liegt, verdirbt langsam (im Winter langsamer)
    const ueber = z.nahrung - vorratSchutz();
    if (ueber > 0) z.nahrung -= ueber * (istWinter() ? WERTE.verderbWinter : WERTE.verderbSommer) * stufe().verderb * dt;
    // Jahreszeiten: Warnung vor dem Winter, Meldung bei Winter und Frühling
    if (jahrLaeuft()){
      const vorher = imJahr();
      z.jahr = (z.jahr || 0) + dt;
      const jetzt = imJahr(), grenze = WERTE.sommerS - WERTE.winterWarnS;
      const erstesJahr = z.jahr < WERTE.sommerS + WERTE.winterS;
      if (vorher < grenze && jetzt >= grenze && jetzt < WERTE.sommerS && !z.winterOk && ebene && !window.__ohneWinterkarte) winterKarte();
      else if (vorher < WERTE.sommerS && jetzt >= WERTE.sommerS){ if (erstesJahr) melden(t("winter-da", {n:Math.max(1, Math.round(feuerProS() * 60))}), "warn"); ton("wind"); }
      else if (jetzt < vorher){ ton("fruehling"); waldDoppeltGewesen = false; const n = nachwachsen();
        melden(t(n ? (waldDoppeltGewesen ? "fruehling-wald-doppelt" : z.jahr < 2 * (WERTE.sommerS + WERTE.winterS) ? "fruehling-wald" : "fruehling-wald-kurz") : "fruehling"), "gut"); }
    }
    // Wachsen
    const gut = z.wasser > 0 && z.nahrung > 0 && z.holz > 0;
    if (gut && z.leute < platz()){
      z.wachsen += dt * (anzahl("schule") ? 1.25 : 1);   // Schule: Familien ziehen lieber her
      if (z.wachsen >= stufe().wachsenS){
        z.wachsen = 0; zuzug(false);
      }
    } else z.wachsen = Math.max(0, z.wachsen - dt);
    // Warnungen nur beim Wechsel melden
    const jetzt = {durst, hunger:z.nahrung <= 0, feuer:z.holz <= 0, verderb:ueber > 5, voll:z.leute >= platz() && gut && (z.epoche >= 2 || aktuellerSchritt() >= 3)};
    // Weniger dringende Hinweise (Vorrat, Platz) warten, bis die aktuelle Meldung weg ist
    const besetztMeldung = ebene && !ebene.querySelector(".sd-meldung").hidden;
    for (const [k, an] of Object.entries(jetzt)){
      if (an && !warnung[k] && besetztMeldung && (k === "verderb" || k === "voll")) continue;
      // «Hütten voll» steht bei «Dorf wachsen» schon in der Aufgabe (rot) – nicht doppelt als Meldung
      if (k === "voll" && an && !warnung[k] && /^(wachsen|huette$)/.test(String(schritte()[aktuellerSchritt()]?.[0]))){ warnung[k] = an; continue; }
      // Keine Meldung mehr: Marke am Zähler zeigt es (rot öffnet beim ersten Mal die Blase)
      warnung[k] = an;
    }
    // Ötzi gelesen → Kupferbeil; Kapitel Eisen → Eisenaxt
    if (kapitel("oetzi") && z.axt < 2){ z.axt = 2; melden(t("axt-neu", {axt:t("axt.2"), faktor:"2"}), "gut"); }
    // Eisenaxt gibt es in der Eisenzeit aus der Schmiede (nicht mehr vom Kapitel)
    z.zeit += dt;
  }

  function pausiert(){ return document.visibilityState !== "visible" || !document.getElementById("einst")?.hidden ||
    !document.getElementById("lupe")?.hidden || !document.getElementById("schleier")?.hidden || !ebene.querySelector(".sd-zeitsprung").hidden
    || !ebene.querySelector(".sd-verlauf").hidden || !ebene.querySelector(".sd-winterkarte").hidden; }   // Winterkarte: Spiel steht, bis «Verstanden»   // beim Lesen im Verlauf steht die Zeit still
  /* Geräusche: Ereignisse (Bauen, Fällen, Jagd …) und Umgebung (Feuer, Vögel/Wind, Schafe, Mine).
     Nur wenn das Dorf sichtbar läuft; im 3D-Dorf kommt das Hacken im Takt der Figuren aus dorf-3d.js. */
  function ton(art, abstand = .25){
    if (!ebene || ebene.hidden || besuch || pausiert()) return;
    const j = performance.now(); if (j - (tonZuletzt[art] || 0) < abstand * 1000) return;
    tonZuletzt[art] = j; window.__erzweltErfolgFeier?.dorfTon?.(art);
  }
  function umgebungTon(dt){
    const z = Z(), p = personal(), mit3d = document.getElementById("siedlung")?.classList.contains("mit-3d");
    const zufall = (k, a, b) => { if ((tonUhr[k] -= dt) > 0) return false; tonUhr[k] = a + Math.random() * b; return true; };
    if (z.holz > 0 && z.epoche < 4 && zufall("knistern", .3, .9)) ton("knistern", 0);
    if (istWinter()){ if (zufall("wind", 9, 10)) ton("wind", 0); }
    else if (zufall("vogel", 8, 12)) ton("vogel", 0);
    if (anzahl("stall") && zufall("maeh", 14, 16)) ton("maeh", 0);
    const arbeit = g => [...p.besetzt].some(i => geb(i) === g);
    if (arbeit("mine") && zufall("pickel", 4, 5)) ton("pickel", 0);
    if (arbeit("schmiede") && zufall("amboss", 3, 4)) ton("pickel", 0);
    if (!mit3d && (wirdGehackt || arbeit("holzfaeller")) && zufall("hacken", .75, .35)) ton("hacken", 0);
  }
  let letzte = performance.now(), sicherung = 0;
  setInterval(() => {
    const jetzt = performance.now(), dt = Math.min(1, (jetzt - letzte) / 1000);
    letzte = jetzt;
    if (besuch && !(typeof spielAktiv !== "undefined" && spielAktiv && S && S.siedlung)) besuch = false;
    const aktiv = typeof spielAktiv !== "undefined" && spielAktiv && S && S.siedlung && (besuch || (S.siedlung.aktiv && !S.siedlung.fertig));
    if (!ebene) ebeneBauen();
    if (ebene.hidden === aktiv){ ebene.hidden = !aktiv; document.body.classList.toggle("siedlung-auf", aktiv); gezeichnet = ""; panelStand = ""; aufgabeStand = ""; lebenStand = ""; }
    if (!aktiv) return;
    angleichen(S.siedlung);
    if (typeof tempo !== "undefined" && tempo > 0) tempoSetzen(0);
    if (!besuch && !pausiert()){ schritt(dt); wildZeit(dt); holzPruefen(dt); nachbarPruefen(dt); umgebungTon(dt); neuFreischalten(); }
    if (!pausiert()) voegel(dt);
    alles(); ringeAktualisieren();
    sicherung += dt;
    if (!besuch && sicherung > 5){ sicherung = 0; speichern(); }
  }, 250);

  // Ältere Spielstände: In der Eisenzeit lag das Eisenerz früher im Erz-Vorrat (Kupfermine gab es da nicht)
  function angleichen(z){
    if (z.epoche >= 3 && z.eisenerz === undefined){ z.eisenerz = z.erz || 0; z.erz = 0; }
  }
  /* ---------- Start und Zeitsprung ---------- */
  function starten(ab){
    S.siedlung = neu();
    if (["bronzezeit", "eisenzeit", "industrie"].includes(ab)) bronzezeitDorf();
    if (ab === "eisenzeit" || ab === "industrie") eisenzeitDorf();
    if (ab === "industrie") industrieDorf();
    verlauf.length = 0; verlaufNeu = 0; verlaufZahl(); if (ebene) verlaufZeigen(false);
    auswahl = -1; warnung = {}; gezeichnet = ""; panelStand = ""; aufgabeStand = ""; lebenStand = "";
    tempoSetzen(0); speichern();
    ebeneBauen(); nameZeigen();
  }
  // Modus «Bronzezeit» (zweite Lektion): fertiges Dorf von rund 10 Leuten, Kupferbeil, Start bei «Weg zum Erz»
  function bronzezeitDorf(){
    const z = Z();
    z.typ = [...z.typ].map((c, i) => "wdg".includes(c) && abstand(i, START) <= 2 ? "l" : c).join("");
    const frei = () => [...erreicht()].filter(i => typ(i) === "l" && !geb(i)).sort((a, b) => abstand(a, START) - abstand(b, START) || a - b);
    const amBach = frei().find(i => nachbarn(i).some(j => typ(j) === "b"));
    if (amBach !== undefined) z.geb[amBach] = "brunnen";
    // wie am Ende der Steinzeit: 2 Hütten (werden Blockhäuser für je 8) – für 27 Leute braucht es noch eines
    for (const g of ["huette", "huette", "feld", "holzfaeller", "lager", "speicher", "brunnen", "feld", amBach === undefined ? "brunnen" : "stall"]){
      const i = frei()[0]; if (i !== undefined) z.geb[i] = g;
    }
    Object.assign(z, {epoche:2, start:2, leute:14, maxLeute:14, axt:2, gefaellt:8, holz:80, wasser:40, nahrung:stufe().vorrat, jahr:0});
  }
  // Zeitsprung in die Industrialisierung: Häuser werden Arbeiterhäuser; Erzgrube, Köhlerei, Rennofen und der alte
  // Händler werden aufgegeben (Eisen und Kohle kommen jetzt mit der Bahn); erste Baumwolle und etwas Geld
  // Zeitsprung: In Hunderten von Jahren wächst auf leeren Lichtungen wieder Wald (nicht nahe beim Feuer, und nur
  // wo dadurch kein Gebäude abgeschnitten wird). Sonst wäre das Tal in der nächsten Epoche ohne Holz (Durchlauf 1.12.).
  function waldZurueck(){
    const z = Z(), vorher = erreicht(), gebaeude = Object.keys(z.geb).map(Number).filter(i => vorher.has(i));
    const kand = [...Array(N).keys()].filter(i => typ(i) === "l" && !geb(i) && !z.liste.includes(i) && abstand(i, START) >= 3)
      .sort((a, b) => abstand(b, START) - abstand(a, START) || a - b);
    let n = 0;
    for (const i of kand){
      const alt = z.typ; z.typ = alt.slice(0, i) + "w" + alt.slice(i + 1);
      const err = erreicht();
      if (gebaeude.every(g => err.has(g))){ n++; delete z.arbeit[i]; } else z.typ = alt;
    }
    return n;
  }
  function industrieBeginnen(){
    const z = Z();
    z.epoche = 4; delete z.neuLetzt; ebene.querySelector(".sd-zeitsprung").hidden = true;
    industrieUmbau(z);
    const wald = waldZurueck();
    gezeichnet = ""; aufgabeStand = ""; panelStand = ""; speichern(); alles();
    verwandeln();
    melden(t("verwandelt-4", {n:WERTE.platzArbeiter}), "gut");
    if (wald) melden(t("wald-zurueck", {n:wald}), "gut");
  }
  function industrieUmbau(z){
    Object.assign(z, {erz:0, eisenerz:0, kohle:0, eisen:0, baumwolle:WERTE.startBaumwolle, garn:0, franken:WERTE.startFranken, frankenGesamt:0});
    if (z.haendler) Object.assign(z.haendler, {da:false, weg:0, uhr:0, rede:""});
  }
  // Modus «Industrialisierung» (vierte Lektion): Dorf der Eisenzeit mit Arbeiterhäusern
  function industrieDorf(){
    const z = Z();
    industrieUmbau(z);
    const frei = () => [...erreicht()].filter(i => typ(i) === "l" && !geb(i)).sort((a, b) => abstand(a, START) - abstand(b, START) || a - b);
    // ein Haus mehr als die Eisenzeit-Lektion (Ziel dort seit 7.12.2026 45 Leute): bis 80 Leute braucht es wie vorher zwei neue Häuser
    for (const g of ["feld", "stall", "huette"]){ const i = frei()[0]; if (i !== undefined) z.geb[i] = g; }
    Object.assign(z, {epoche:4, start:4, leute:30, maxLeute:WERTE.ziel3, axt:4, nahrung:60, wasser:60});
  }
  // Modus «Eisenzeit» (dritte Lektion): Bronzezeit-Dorf mit 3 Pfostenhäusern, Bronzeaxt, ohne Mine und Ofen
  function eisenzeitDorf(){
    const z = Z();
    for (const [k, g] of Object.entries(z.geb)) if (g === "mine" || g === "ofen" || g === "handel") delete z.geb[k];
    const frei = () => [...erreicht()].filter(i => typ(i) === "l" && !geb(i)).sort((a, b) => abstand(a, START) - abstand(b, START) || a - b);
    for (const g of ["huette", "brunnen", "jaeger"]){ const i = frei()[0]; if (i !== undefined) z.geb[i] = g; }
    Object.assign(z, {epoche:3, start:3, leute:18, maxLeute:WERTE.ziel2, axt:3, holz:80, kohle:0, eisen:0, eisenGesamt:0, upg:{eimer:true}});
    z.bohnerz = bohnerzFelder();
  }
  // Dorfname: beim Start und später über das Lagerfeuer änderbar (Vorschlag bleibt, wenn das Kind nichts eingibt)
  // Alle Vorschläge als Knöpfe, zuunterst «Eigener Name …» mit Eingabefeld
  let nameWahl = "";
  function nameZeigen(){
    const el = ebene.querySelector(".sd-zeitsprung"), z = Z(), eigen = !!z.name && !DORFNAMEN.includes(z.name);
    nameWahl = eigen ? "" : (z.name || DORFNAMEN[0]);
    el.innerHTML = `<div class="sd-zs-karte sd-name"><small>${epocheText()}</small><h2>${t("name-titel")}</h2><p>${t(Z().epoche >= 4 ? "name-text-4" : Z().epoche >= 3 ? "name-text-3" : Z().epoche >= 2 ? "name-text-2" : "name-text")}</p>
      <div class="sd-namen" role="radiogroup" aria-label="${t("name-titel")}">${DORFNAMEN.map(n =>
        `<button type="button" role="radio" data-sd-name="${n}" aria-checked="${n === nameWahl}">${n}</button>`).join("")}
        <button type="button" role="radio" class="sd-eigen" data-sd-name="" aria-checked="${eigen}">${t("name-eigen")}</button></div>
      <input type="text" maxlength="20" autocomplete="off" enterkeyhint="done" value="${eigen ? dorf() : ""}" placeholder="${t("name-platzhalter")}" aria-label="${t("name-eigen")}" ${eigen ? "" : "hidden"}>
      <button type="button" class="sd-knopf" data-sd-tun="name-los">${t("name-los")}</button></div>`;
    el.hidden = false;
    const feld = el.querySelector("input");
    feld.addEventListener("keydown", e => { if (e.key === "Enter") tun("name-los"); });
    el.querySelector(".sd-namen").addEventListener("click", e => {
      const b = e.target.closest("[data-sd-name]"); if (!b) return;
      nameWahl = b.dataset.sdName;
      el.querySelectorAll("[data-sd-name]").forEach(x => x.setAttribute("aria-checked", String(x === b)));
      feld.hidden = !!nameWahl;
      if (!nameWahl) feld.focus();
    });
  }
  /* ---------- Fragen vor dem Zeitsprung ----------
     Kurze Lernkontrolle zu dem, was das Kind im Dorf selbst erlebt hat. Falsch = Hinweis und nochmals,
     kein Abzug. Gespeichert wird nur, ob die erste Wahl richtig war (fürs Zertifikat). */
  const FRAGEN = {"1":3, "2":3, "3":3, "4":3};
  let frage = null;
  function fragenZeigen(ep, nr){
    const el = ebene.querySelector(".sd-zeitsprung"), k = `frage.${ep}.${nr + 1}.`;
    const wahl = ["a", "b", "c"].sort(() => Math.random() - .5);
    frage = {ep, nr, erst:true};
    el.innerHTML = `<div class="sd-zs-karte sd-frage"><small>${t("frage-kopf", {nr:nr + 1, n:FRAGEN[ep]})}</small><h2>${t(k + "f")}</h2>
      <div class="sd-wahl">${wahl.map(w => `<button type="button" data-sd-tun="antwort" data-wert="${w}">${t(k + w)}</button>`).join("")}</div>
      <p class="sd-rueck" aria-live="polite"></p></div>`;
    el.hidden = false;
  }
  function antworten(w){
    if (!frage) return;
    const el = ebene.querySelector(".sd-zeitsprung"), k = `frage.${frage.ep}.${frage.nr + 1}.`, rueck = el.querySelector(".sd-rueck");
    const z = Z(), richtig = w === "a";
    if (frage.erst){
      z.fragen = z.fragen || {};
      (z.fragen[frage.ep] = z.fragen[frage.ep] || [])[frage.nr] = richtig;
      frage.erst = false;
    }
    const b = el.querySelector(`[data-wert="${w}"]`);
    if (!richtig){
      b.disabled = true; b.classList.add("falsch");
      rueck.innerHTML = `<b>${t("frage-falsch")}</b> ${t(k + "h")}`;
      return;
    }
    el.querySelectorAll(".sd-wahl button").forEach(x => { x.disabled = true; });
    b.classList.add("richtig");
    rueck.innerHTML = `<b>${t("frage-richtig")}</b> ${t(k + "e")}`;
    rueck.insertAdjacentHTML("afterend", `<button type="button" class="sd-knopf" data-sd-tun="frage-weiter">${t("frage-weiter")}</button>`);
    window.__erzweltErfolgFeier?.kaufTon?.();
    speichern();
  }
  /* ---------- Bilder der Zeitsprünge: siedlung-bilder.js ---------- */
  const {ZS_BILD} = window.__erzweltSiedlungBilder;
  /* ---------- Zeitreise (Zeitstrahl vor der Zeitsprung-Karte): siedlung-zeitreise.js (davor geladen) ---------- */
  const {zeitreise} = window.__erzweltSiedlungZeitreise({t, ebene:() => ebene});
  function zeitsprungZeigen(art){
    const ziel = ["bronzezeit", "eisenzeit", "industrie"].includes(art) ? art : "gegenwart";
    codeMerken(ziel);
    zeitreise(ziel, () => zeitsprungKarte(ziel === "gegenwart" ? undefined : ziel));
  }
  function zeitsprungKarte(art){
    const el = ebene.querySelector(".sd-zeitsprung");
    el.innerHTML = art === "industrie"
      ? `<div class="sd-zs-karte">${ZS_BILD.industrie}<small>${t("zeit.4")}</small><h2>${t("industrie-titel")}</h2><p>${t("industrie-text")}</p>
        ${codeKarte("industrie")}<button type="button" class="sd-knopf" data-sd-tun="industrie-los">${t("industrie-los")}</button></div>`
      : art === "eisenzeit"
      ? `<div class="sd-zs-karte">${ZS_BILD.eisenzeit}<small>${t("zeit.3")}</small><h2>${t("eisenzeit-titel")}</h2><p>${t("eisenzeit-text")}</p>
        ${codeKarte("eisenzeit")}<button type="button" class="sd-knopf" data-sd-tun="eisenzeit-los">${t("eisenzeit-los")}</button></div>`
      : art === "bronzezeit"
      ? `<div class="sd-zs-karte">${ZS_BILD.bronzezeit}<small>${t("zeit.2")}</small><h2>${t("bronzezeit-titel")}</h2><p>${t("bronzezeit-text")}</p>
        ${codeKarte("bronzezeit")}<button type="button" class="sd-knopf" data-sd-tun="bronzezeit-los">${t("bronzezeit-los")}</button></div>`
      : `<div class="sd-zs-karte">${ZS_BILD.gegenwart}<small>${t("zeit.heute")}</small><h2>${t("zeitsprung-titel")}</h2><p class="sd-vergleich">${t("zeitsprung-text")}</p>
        ${firmenStartkapitalHtml()}
        ${codeKarte("gegenwart")}<button type="button" class="sd-knopf" data-sd-tun="gegenwart">${t("zeitsprung-los")}</button></div>`;
    el.hidden = false;
  }
  const hortBarren = () => Math.min(WERTE.hortMax, Z().barren || 0);
  // Dieselben Beträge wie in beenden(): das Geld der Fabrikzeit geht nicht in die Firmenkasse über.
  function firmenStartkapital(){
    const hort=hortBarren(), bonus=hort*WERTE.hortCHF, zuschlag=CODE_STARTZUSCHLAG[S.schwierigkeit]||0;
    return {grund:S.kasse,hort,bonus,zuschlag,total:S.kasse+bonus+zuschlag};
  }
  function firmenStartkapitalHtml(){
    const v=firmenStartkapital(), zeile=(label,betrag)=>`<div class="sd-startkapital-zeile"><span>${label}</span><b>${chf(betrag)}</b></div>`;
    return `<div class="sd-bronze-plan sd-startkapital" data-startkapital="${v.total}">
      ${zeile(t("firma-kapital-grund"),v.grund)}${v.zuschlag?zeile(t("firma-kapital-zuschlag"),v.zuschlag):""}
      ${v.bonus?zeile(t("firma-kapital-hort",{n:v.hort}),v.bonus):""}
      <div class="sd-startkapital-total">${zeile(t("firma-kapital-total"),v.total)}</div>
      <small>${t("firma-kapital-dorf")}${v.bonus?" "+t("firma-kapital-museum"):""}</small>
    </div>`;
  }

  // Zeitsprung in die Eisenzeit: Blockhäuser werden keltische Pfostenhäuser. Kupfermine, Bronze-Ofen und Handel
  // bleiben und arbeiten weiter (Bronze für Schmuck, Gefässe, Barren); neu kommt Eisen aus dem Bohnerz im Westtal
  function eisenzeitBeginnen(){
    const z = Z();
    z.epoche = 3; ebene.querySelector(".sd-zeitsprung").hidden = true;
    if (z.haendler) Object.assign(z.haendler, {da:false, weg:0, uhr:0, rede:""});   // neuer Händler im neuen Zeitalter
    z.eisenerz = 0; z.kohle = 0; z.eisen = 0; z.eisenGesamt = 0;   // Mine, Ofen und Handel bleiben: Bronze braucht man weiter
    z.bohnerz = bohnerzFelder();
    delete z.neuLetzt;   // ein «Neu»-Hinweis aus der Bronzezeit gilt nicht mehr
    const wald = waldZurueck();
    gezeichnet = ""; aufgabeStand = ""; panelStand = ""; speichern(); alles();
    verwandeln();
    melden(t("verwandelt-3", {n:WERTE.platzKelten}), "gut");
    if (wald) melden(t("wald-zurueck", {n:wald}), "gut");
  }
  function beenden(){
    const z = Z(), {hort,bonus,zuschlag} = firmenStartkapital();
    // Hortfund: übrige Barren vergraben, Jahrtausende später verkauft ein Museum sie für die Firma
    if (hort){ S.kasse += bonus; z.hort = hort; z.barren = 0; }
    // Startzuschlag wie beim Code-Start, der Hort kommt obendrauf (Matty, 7.12.2026: ohne ihn rutschten
    // Dorf-Firmen auf Mittel nach der Motorfabrik oft ins Minus)
    if (zuschlag){ S.kasse += zuschlag; S.startkapital = STARTKAPITAL + zuschlag; }
    z.fertig = true; z.aktiv = false;
    S.nebel = {offen:["europa"], unterwegs:null};   // Epoche 3: Start in Europa, Rest unter Nebel (nebel.js)
    ebene.querySelector(".sd-zeitsprung").hidden = true;
    ebene.hidden = true; document.body.classList.remove("siedlung-auf");
    speichern(); tempoSetzen(1); zeichnen();
    window.__erzweltNebel?.zeichnen();
    setTimeout(() => window.__erzweltNebel?.europaZeigen(), 50);
    // Kein eigenes Firma-Intro nach dem Zeitsprung: die Zeitsprung-Karte hat es schon erklärt (das Intro bleibt
    // über «Intro erneut ansehen» erreichbar)
    try { metaLaden(); META.bilderIntroGesehen = true; metaSpeichern(); } catch (e) {}
  }

  /* ---------- Dorf besuchen (zwischen den Zeiten) ----------
     Nach dem Zeitsprung lässt sich die Siedlung im Wissen → Geschichte wieder anschauen.
     Nur Besuch: die Siedlung läuft nicht weiter, die Gegenwart steht still, nichts wird gespeichert. */
  function besuchStart(){
    if (!S?.siedlung?.fertig) return;
    besuchTempo = typeof tempo !== "undefined" && tempo > 0 ? tempo : 1;
    besuch = true; heute = false; auswahl = -1; wild = null;
    if (ebene){ ebene.querySelector(".sd-meldung").hidden = true; clearTimeout(meldungUhr); meldeSchlange.length = 0; }
    gezeichnet = ""; panelStand = ""; aufgabeStand = ""; lebenStand = "";
    tempoSetzen(0);
  }
  function besuchEnde(){
    besuch = false; heute = false; gezeichnet = "";
    ebene.hidden = true; document.body.classList.remove("siedlung-auf");
    tempoSetzen(besuchTempo); zeichnen();
  }
  document.addEventListener("click", e => { if (e.target.closest?.("[data-sd-besuch]")) besuchStart(); });
  /* Erster Eintrag in der Liste «Geschichte»: dein Dorf besuchen (geschichte.js) */
  (window.__erzweltSeitenTeile ||= {}).geschichteVorne = () => {
    if (!S?.siedlung?.fertig) return "";
    const knopf = `<button type="button" class="gs-kapitel sd-besuch-knopf" data-sd-besuch><svg class="gs-mini" viewBox="-30 -14 60 28" aria-hidden="true">
        <rect x="-30" y="-14" width="60" height="28" fill="#5c9a45"/><rect x="-30" y="4" width="60" height="10" fill="#dcc690"/>
        <path d="M-24 8 L-15 -6 L-6 8Z" fill="#d6a54e"/><rect x="-21" y="3" width="12" height="6" fill="#b07b4a"/><rect x="-16.5" y="4" width="3" height="5" fill="#5a3a1c"/>
        <path d="M4 9 L10 9 M5 7 L9 10" stroke="#6b4a2b" stroke-width="1.6"/><path d="M7 -3 C10 1 11 4 8 7 C7 5 6 5 5 7 C3 4 4 1 7 -3Z" fill="#f08c2e"/>
        <path d="M20 -9 L26 3 H14Z" fill="#2c5e2a"/><rect x="19" y="3" width="2" height="4" fill="#6b4a2b"/></svg>
      <span class="gs-zeit">${epocheText()}</span><b>${t("besuch-knopf")}</b><span class="gs-zeit">${t("besuch-unter")}</span></button>`;
    return knopf;
  };

  /* Codes wie bei alten Gameboy-Spielen (Matty, 29.11.2026): Wer eine Zeit abschliesst, bekommt einen
     5-stelligen Code. Damit beginnt ein neues Spiel direkt in der nächsten Zeit. Ohne Code: immer Steinzeit.
     Codes ohne verwechselbare Zeichen (kein O/0, I/1). */
  const CODES = {bronzezeit:"BZ7KQ", eisenzeit:"EZ5HT", industrie:"FB6RK", gegenwart:"GW4XR"};
  const codeVon = eingabe => { const c = String(eingabe || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/O/g, "0").replace(/I/g, "1");
    return Object.keys(CODES).find(k => CODES[k].replace(/O/g, "0").replace(/I/g, "1") === c) || null; };
  function codeMerken(art){
    if (typeof META === "undefined") return;
    META.codes = {...(META.codes || {}), [art]:true}; metaSpeichern?.();
  }
  const codeKarte = art => `<p class="sd-code-karte"><span>${t("code-bekommen", {zeit:t("start-" + art)})}</span><b>${CODES[art]}</b><small>${t("code-erklaerung", {zeit:t("start-" + art)})}</small></p>`;
  let startWahl = "steinzeit";
  /* Nach dem Schwierigkeitsdialog: Code für Bronze- und Eisenzeit (module/einfuehrung.js) */
  (window.__erzweltEinfuehrungTeile ||= {}).startWahl = function(){
    const wahlen = document.getElementById("d-wahlen");
    if (!wahlen) return;
    startWahl = "steinzeit";
    // Code eingeben (zugeklappt): ohne Code beginnt jede Geschichte in der Steinzeit
    const box = document.createElement("details");
    box.className = "sd-startwahl sd-code";
    const bekannt = Object.keys(CODES).filter(k => (typeof META !== "undefined" && META.codes || {})[k]);
    box.innerHTML = `<summary>${t("code-titel")}</summary>
      <div class="sd-code-zeile"><input type="text" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${t("code-feld")}" placeholder="·····">
        <button type="button" class="sd-knopf sd-code-einloesen">${t("code-einloesen")}</button></div>
      <p class="sd-code-info" aria-live="polite">${bekannt.length ? t("code-deine", {liste:bekannt.map(k => t("start-" + k) + " " + CODES[k]).join(" · ")}) : t("code-hinweis")}</p>`;
    const feld = box.querySelector("input"), info = box.querySelector(".sd-code-info");
    const einloesen = () => {
      const art = codeVon(feld.value);
      if (!art){ info.innerHTML = `<span class="sd-code-falsch">${t("code-falsch")}</span>`; feld.animate?.([{transform:"translateX(0)"}, {transform:"translateX(-6px)"}, {transform:"translateX(6px)"}, {transform:"translateX(0)"}], 260); return; }
      startWahl = art; codeMerken(art);
      info.innerHTML = `<span class="sd-code-ok">${t("code-ok", {zeit:t("start-" + art)})}</span> <button type="button" class="sd-code-zurueck" data-sd-start="steinzeit">${t("code-doch-steinzeit")}</button>`;
    };
    box.querySelector(".sd-code-einloesen").addEventListener("click", einloesen);
    feld.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); einloesen(); } });
    box.addEventListener("click", e => { if (e.target.closest("[data-sd-start='steinzeit']")){ startWahl = "steinzeit"; feld.value = ""; info.textContent = t("code-hinweis"); } });
    wahlen.append(box);
    for (const b of wahlen.querySelectorAll(".wahl.schwierigkeit")){
      const klick = b.onclick;
      if (klick) b.onclick = function(){ const r = klick.apply(this, arguments); document.body.classList.remove("vor-start");
        if (startWahl !== "gegenwart") starten(startWahl);
        else {
          // Auch per Code: Start in Europa, Rest unter Nebel – wie nach dem Dorf (Matty, 6.12.2026: Expeditionen nicht überspringen)
          S.nebel = {offen:["europa"], unterwegs:null};
          const zuschlag = CODE_STARTZUSCHLAG[S.schwierigkeit] || 0;   // Zuschlag für den Code-Start (nicht auf Einfach)
          if (zuschlag){ S.kasse += zuschlag; S.startkapital = STARTKAPITAL + zuschlag; }
          speichern();
          window.__erzweltNebel?.zeichnen(); setTimeout(() => { if (S.nebel) window.__erzweltNebel?.europaZeigen(); }, 50);
          if (typeof firmaIntroZeigen === "function") firmaIntroZeigen();
        }
        return r; };
    }
  };

  /* ---------- Spielstand prüfen (Import): siedlung-pruefen.js (davor geladen) ---------- */
  const {pruefen} = window.__erzweltSiedlungPruefen({EXTRA, GEBAEUDE, LEUTE_NAMEN, N, TYPEN, UPG, VERSION, WERTE, alteKarteUmziehen, nameSauber});
  // Für das 3D-Brett (dorf-3d.js): alles, was es zum Zeichnen braucht – nur lesen, die Logik bleibt hier
  function zustand3d(){
    const z = Z(), err = erreicht();
    return {err, typ:z.typ, geb:z.geb, sicht:heute ? new Set(Array.from({length:N}, (_, k) => k)) : sichtbar(err), epoche:z.epoche, axt:z.axt || 0, heute, besuch,
      wild, kunde:z.kunde, auswahl, liste:z.liste, arbeit:z.arbeit, winter:istWinter(), leute:z.leute, seed:z.seed, holz:z.holz, holzPlatz:holzPlatz(),
      sammelbar:i => sammelbar(i, err) && nussBereit(i), kann:i => faellbar(i, err) || baubar(i, err) || minebar(i, err), zeiger:anzeigeZeiger, bauplatzAnzeige, nachbar:z.nachbarGefunden && z.epoche < 4 ? z.nachbar : -1, reuse:i => fischtAmWasser(i) ? reuseStand(i) / WERTE.reuseMax : -1, bohnerz:z.bohnerz || [], upg:z.upg || {}, jahr:jahrLaeuft() ? imJahr() / WERTE.sommerS : -1,
      ...(() => { const p = personal(), holzwege = {};
        for (const i of p.besetzt) if (geb(i) === "holzfaeller") holzwege[i] = holzfaellerWald(i)[0]?.weg || [];
        return {besetzt:[...p.besetzt], frei:p.frei, holzwege}; })(),
      holzFussWeg:(von, nach) => holzFussWege(von).get(nach),
      haendler:(() => { const h = z.haendler, st = h && (h.da || h.weg > 0) ? haendlerStand() : -1;   // Händler im 3D-Dorf
        return st >= 0 ? {art:h.art || haendlerArt(), da:!!h.da, stand:st, geduld:h.geduld ?? 3, neu:haendlerNeu()} : null; })()};
  }
  window.__erzweltSiedlung = {version:VERSION, engpaesse:() => engpaesse(), pflanzUhr:() => ({...pflanzUhr}), holzfaellerZiel:i => holzfaellerZiel(i), pflanzOrt:i => pflanzOrt(i), werte:WERTE, nachbarOrt, holzNot:() => ({imWald:holzImWald(), bedarf:holzBedarf(), doppelt:waldDoppelt}), holzPruefen, tonErlaubt:() => !!ebene && !ebene.hidden && !besuch && !pausiert(), meldeLog:() => meldeLog.join(" | "), zustand3d, zeiger:() => zeiger(), bauListe:() => bauListe(), bild:i => bild(i), pfahlbau:i => istPfahlbau(i), START, SP, ZE, pruefen, starten, neu, neueKarte, erreicht:() => erreicht(), personal:() => personal(),
    name:() => (S && S.siedlung && S.siedlung.name) || "", vorratSchutz:() => vorratSchutz(), sicht:() => [...sichtbar(erreicht())], nachbarn, abstand, laeuft:() => !!(S && S.siedlung && S.siedlung.aktiv && !S.siedlung.fertig), barren:() => (S.siedlung && S.siedlung.barren) || 0,
    barrenZahlen:n => { const z = S.siedlung; if (!z || (z.barren || 0) < n) return false; z.barren -= n; aufgabeStand = ""; return true; }, upg:UPG,
    schritt:dt => schritt(dt), istWinter:() => istWinter(), stufe:() => stufe(), feuerProS:() => feuerProS(), zeitsprungKarte:art => zeitsprungKarte(art), nameZeigen:() => nameZeigen(), fragenZeigen:(ep, nr) => fragenZeigen(ep, nr), still:i => stillgelegt(i), kundeAnteil:() => kundeAnteil(), wildZeigen:(i, art) => { wild = {i, art, rest:WERTE.wildDa}; gezeichnet = ""; }, wild:() => wild, tun, feldTippen, aktuellerSchritt:() => schritte()[aktuellerSchritt()][0], fragen:FRAGEN, START, N};
})();
