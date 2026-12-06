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
  const TYPEN = "wdglbfeh";                     // Wald, dicht, Wiese (grass), Lichtung, Bach, Fels, Erz im Fels, Haselstrauch
  const GEBAEUDE = ["feuer", "huette", "brunnen", "feld", "jaeger", "holzfaeller", "lager", "mine", "ofen", "handel", "stall", "speicher", "raeucher", "bruecke", "steg", "grube", "koehler", "rennofen", "schmiede", "wasserrad", "spinnerei", "kontor", "bahnhof", "dampf", "schule"];
  const MIT_PERSON = ["brunnen", "feld", "jaeger", "stall", "holzfaeller", "grube", "koehler", "rennofen", "schmiede", "spinnerei", "kontor", "dampf", "schule", "mine", "ofen", "handel", "steg"];
  // Eisenzeit: der Händler wartet nur noch auf Barren (kein Zinn mehr nötig) – braucht keine Person
  // Ab der Industrialisierung (um 1850) kommen Erz, Kohle, Eisen und Metalle mit der Bahn: die alten Werke
  // bleiben stehen, aber stillgelegt (keine Arbeit, kein Ertrag, grau)
  const ALTE_WERKE = ["grube", "koehler", "rennofen", "handel", "mine", "ofen"];
  const stillgelegt = i => Z().epoche >= 4 && ALTE_WERKE.includes(Z().geb[i]);
  const arbeitsplatz = g => MIT_PERSON.includes(g) && !(Z().epoche >= 4 && ALTE_WERKE.includes(g));
  const WERTE = {
    start:{holz:15, wasser:15, nahrung:15, leute:3},
    // Baukosten in Holz (30.11.: verdoppelt – eine Epoche darf 20–30 Minuten dauern, Holz soll knapp sein)
    kosten:{huette:30, brunnen:24, feld:30, jaeger:24, stall:50, holzfaeller:40, lager:30, speicher:40, raeucher:50, mine:60, ofen:50, handel:40, steg:36, grube:30, koehler:40, rennofen:50, schmiede:40, wasserrad:40, spinnerei:60, kontor:50, bahnhof:70, dampf:60, schule:50},
    lagerBasis:60, lagerPlus:100,
    arbeit:{w:14, d:22}, ertrag:{w:8, d:13}, proBaum:2,
    brunnen:.55, brunnenBach:1.5, feld:.45, holzfaellerArbeit:.6, pflanzS:25,
    verbrauch:{wasser:.12, nahrung:.10, feuer:.06},
    // Hütte = Familienhaus (Jungsteinzeit 5–8 Leute), Blockhaus grösser; Ziel Steinzeit 13 (Feuer 3 + 2 Hütten), Bronzezeit 27 Leute – je Epoche 12–16 min (Matty, 30.11.)
    platzFeuer:3, platzHuette:5, platzBlockhaus:8, wachsenS:25, ziel:13, ziel2:27, max:999,
    axt:[1, 1.5, 2, 2.5, 3], axtKosten:[0, 30],
    // Epoche 2: Mine → Erz, Ofen: Erz + ½ Holz → Kupfer, 9 Kupfer + 1 Zinn → 10 Bronze, Händler: 2 Nahrung → 1 Zinn alle 6 s
    // Jäger: bis .55 Nahrung/s bei 6+ Waldfeldern im Umkreis 2; Wild alle ~35 s, 12 s sichtbar, +8 Nahrung
    jaeger:.55, jaegerWald:6, wildS:35, wildDa:25, wildNahrung:8,
    mine:.2, ofen:.5, ofenHolz:.5, handelS:6, handelNahrung:2, handelReserve:15, zinnSpaet:10,
    haendlerS:40, haendlerWeg:6, haendlerZinn:3, haendlerZinnWagen:5, planS:30, planBaumwolle:60, zugBaumwolle:120, baumwollPreis:1.5, baumwolleVoll:200,
    preisSpanne:[.8, 1.4], minSpanne:[.65, .85], bronzeSpaet:50, bronzeAxt:30, bronzeZiel:30,
    // Jahreszeiten (ab der ersten Hütte): 90 s Sommer, 30 s Winter; im Winter braucht das Feuer mehr Holz, das Feld gibt nichts
    sommerS:90, winterS:30, winterWarnS:10,
    // Im Winter heizt jede Hütte halb so viel wie das Feuer (Matty: Einfach nicht überfordern);
    // im Frühling wachsen bis 2 leere Lichtungen am Rand wieder zu Wald (der Wald ist sonst endlich: 550–670 Holz)
    huetteHeizen:.5, jaegerSicht:2, nussNahrung:15, nussS:120,   // Haselnüsse wachsen in 2 Minuten nach
    // Stall: Ziegen und Schafe, .35 Nahrung/s auch im Winter. Verbesserungen: je +50 %.
    // Barren: 5 Bronze → 1 Barren; Händler: 1 Barren → 15 Nahrung; übrige Barren werden beim Zeitsprung
    // zum Hortfund (je CHF 5000, höchstens 20 Barren)
    stall:.35, upgFaktor:1.5, hundS:2.5, barrenBronze:5, barrenNahrung:15, hortCHF:5000, hortMax:20,
    // Einladen am Feuer: Nahrung (Start je Stufe, +5 pro Einladung, höchstens 60) + Wasser → sofort 1 Person
    einladenPlus:5, einladenMax:60, einladenWasser:10,
    // Vorräte: bis stufe().vorrat (+ Speicher, Räucherhaus) ist Nahrung sicher gelagert, der Rest verdirbt –
    // im Sommer schneller als im Winter. Räucherhaus braucht etwas Holz; Salz (Bronzezeit) verdoppelt es.
    // Pfahlbau: Hütte am Wasser, fischt ein wenig ohne Person.
    speicherPlus:50, raeucherPlus:50, raeucherHolz:.02, verderbSommer:.008, verderbWinter:.002, pfahlFisch:8 / 120, reuseMax:8,   // Reuse: in 2 Minuten voll
    // Bootssteg mit Einbaum (Vorbild: über 4000 Jahre alter Einbaum aus dem Bodensee): eine Person fischt
    // (.3 Nahrung/s, im Winter die Hälfte); mit dem Einbaum ist Wasser bis 3 Felder vom Steg befahrbar
    stegFisch:.3, stegReichweite:3,
    // Eisenzeit (Kelten): Bohnerz aus flachen Gruben, Holzkohle aus dem Meiler (2 Holz → 1 Kohle), Rennofen:
    // 1 Erz + 2 Kohle → 1 Eisen (Luppe), Schmiede macht daraus Werkzeug. Keltisches Pfostenhaus: Platz für 10.
    // Industrialisierung (um 1850): Wasserrad treibt 2 Spinnereien (im Winter friert der Bach), Dampfmaschine mit Kohle
    // ebenfalls 2; Spinnerei: Baumwolle → Garn; Kontor kauft Baumwolle, Kohle und Nahrung und verkauft Garn (Franken);
    // mit Bahnhof doppelt so schnell. Arbeiterhaus: Platz für 15.
    spinnerei:.6, kraftJe:2, dampfKohle:.08, kontorS:5, kontorBaumwolle:{n:10, fr:15}, kontorKohle:{n:10, fr:12}, kontorNahrung:{n:20, fr:12}, kontorHolz:{n:15, fr:10},
    garnPreis:3, garnVerkauf:10, verkaufZiel:25, platzArbeiter:15, ziel4:75, startBaumwolle:25, startFranken:20,
    grube:.25, koehler:.3, koehlerHolz:2, koehlerReserve:25, kohleMax:30, eisenMax:20, rennofen:.15, rennErz:1, rennKohle:2, eisenZiel:8, eisenAxt:5, platzKelten:10, ziel3:35, niederwaldPlus:4
  };
  // Dorfnamen (Vorschlag beim Start) und Namen für neue Leute (erfunden; echte Namen aus der Steinzeit kennt man nicht)
  const DORFNAMEN = ["Bachwil", "Eibenau", "Birkenhof", "Steinach", "Erlenbach", "Seewil", "Haselberg", "Moosrain"];
  // 100 alt klingende Namen, je 50 weiblich und 50 männlich (Matty, 29.11.2026); Wiborada, Verena, Regula, Gallus, Otmar,
  // Notker, Fridolin und Meinrad sind alte Schweizer Heiligennamen. Neue Leute bekommen zufällig einen freien Namen.
  const NAMEN_W = ["Annelore", "Hildegard", "Gertrud", "Adelheid", "Mechthild", "Kunigunde", "Walburga", "Irmgard", "Hedwig", "Ottilie", "Brunhilde", "Gisela", "Roswitha", "Liselotte", "Erna", "Frieda", "Hermine", "Elfriede", "Waltraud", "Gunhild", "Ida", "Berta", "Klothilde", "Rosalinde", "Wilhelmine", "Theresia", "Notburga", "Reinhild", "Sieglinde", "Ursula", "Margarete", "Agathe", "Ludmilla", "Mathilde", "Edeltraud", "Hiltrud", "Irmtraud", "Kreszentia", "Leokadia", "Philomena", "Wiborada", "Verena", "Regula", "Odilia", "Hulda", "Gundula", "Amalie", "Josefa", "Kunhild", "Elsbeth"];
  const NAMEN_M = ["Adalbert", "Bertold", "Eberhard", "Gottfried", "Hildebrand", "Kunibert", "Leopold", "Meinrad", "Notker", "Ortwin", "Rupert", "Siegfried", "Theobald", "Ulrich", "Wolfram", "Arnold", "Burkhard", "Dietrich", "Engelbert", "Fridolin", "Gebhard", "Hartmut", "Ingolf", "Konrad", "Lambert", "Gerold", "Oswald", "Pankraz", "Reinhold", "Sebald", "Traugott", "Volkmar", "Walther", "Wendelin", "Wigbert", "Alois", "Benedikt", "Eusebius", "Gallus", "Hermann", "Isidor", "Jodok", "Kasimir", "Ludwig", "Magnus", "Otmar", "Rochus", "Severin", "Vinzenz", "Xaver"];
  const LEUTE_NAMEN = [...NAMEN_W, ...NAMEN_M];
  const nameSauber = x => String(x || "").replace(/[^\p{L}\p{N} '\-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 20);
  const esc = x => String(x).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
  // Verbesserungen je Gebäudeart (gelten für alle Gebäude dieser Art). Kosten in Holz, Nahrung oder Bronze.
  const UPG = [
    {id:"eimer", geb:"brunnen", ep:1, kosten:{holz:15}},
    {id:"pflug", geb:"feld", ep:1, kosten:{holz:25}, braucht:"rind"},
    {id:"rind", geb:"stall", ep:1, kosten:{holz:15, nahrung:20}, nachbar:true},   // nur beim Nachbardorf
    {id:"bogen", geb:"jaeger", ep:1, kosten:{holz:20}},
    {id:"hund", geb:"jaeger", ep:1, kosten:{holz:15, nahrung:15}, nach:"bogen"},
    {id:"feuersetzen", geb:"mine", ep:2, kosten:{holz:30}},
    {id:"blasebalg", geb:"ofen", ep:2, kosten:{bronze:10}},
    {id:"wagen", geb:"handel", ep:2, kosten:{bronze:10}},
    {id:"boot", geb:"handel", ep:2, kosten:{holz:40, bronze:5}, nach:"wagen"},
    {id:"salz", geb:"raeucher", ep:2, kosten:{barren:1}},
    {id:"niederwald", geb:"koehler", ep:3, kosten:{holz:20}},
    {id:"schar", geb:"feld", ep:3, kosten:{eisen:4}},
    {id:"muehle", geb:"feld", ep:3, kosten:{eisen:3, nahrung:20}, nachbar:true}   // Drehmühle: Wissen vom Nachbardorf
  ];
  /* Nachbardorf (Idee Matty, 1.12.2026): liegt im Westtal unter dem Nebel. Ein Kundschafter (oder der Jäger)
     entdeckt es, dann kann man tauschen – je nach Epoche andere Angebote. Gibt Rind und Drehmühle (Wissen),
     Brennholz gegen Nahrung (hilft, wenn das Holz knapp ist), in der Bronzezeit Holz gegen Bronzebarren
     (Barren waren ein frühes Zahlungsmittel). In der Industrialisierung läuft der Handel übers Kontor. */
  const TAUSCH = [
    {id:"rind", ep:[1, 2, 3], upg:"rind", braucht:"stall"},
    {id:"muehle", ep:[3], upg:"muehle"},
    {id:"brennholz", ep:[1, 2, 3], kosten:{nahrung:15}, gibt:{holz:20}, warten:30},
    {id:"barrenholz", ep:[2], kosten:{barren:1}, gibt:{holz:30}, warten:30}
  ];
  // Schwierigkeit (Matty, 29.11.2026): Startvorrat, Verbrauch, Wachsen; Feuerholz im Winter +50 % / +100 % / +200 %
  const STUFEN = {
    // vorrat: sicher gelagert ohne Speicher · verderb: Faktor fürs Verderben · einladen: Nahrung für die erste Einladung
    // kunde: Kundschafter (Nahrung, Sekunden unterwegs, Felder) · bruecke: Holz · wald: Felder, die im Frühling nachwachsen
    // essen: Faktor nur für Wasser und Nahrung der Leute (4.12.2026: im Durchspielen klebte Nahrung in jeder Epoche bei 0).
    // Gerechnet mit Sommer/Winter und Eimer, ohne Jäger/Stall/Fisch: Anteil der Leute, die nur für Essen und Wasser arbeiten,
    // Ep1–Ep4 ≈ Einfach 31/30/17/17 %, Mittel 46/41/29/25 %, Schwer 46/44/34/31 % (vorher Mittel 46/44/34/31, Schwer 62/56/40/39).
    // Matty: Schon Einfach ist anspruchsvoll, Mittel/Schwer nicht viel schwerer. Schwer bleibt schwerer über Winter, Vorrat, Verderb, Wald.
    einfach:{start:25, verbrauch:.7, essen:.75, wachsenS:14, winter:1.5, vorrat:40, verderb:.5, einladen:15, kunde:{n:5, s:3, felder:4}, bruecke:20, wald:3},
    mittel:{start:15, verbrauch:1, essen:.8, wachsenS:18, winter:2, vorrat:30, verderb:1, einladen:20, kunde:{n:10, s:5, felder:3}, bruecke:30, wald:2},
    schwer:{start:10, verbrauch:1.25, essen:.8, wachsenS:22, winter:3, vorrat:20, verderb:1.5, einladen:25, kunde:{n:15, s:8, felder:3}, bruecke:40, wald:1}
  };
  const stufe = () => STUFEN[typeof S !== "undefined" && S && S.schwierigkeit] || STUFEN.mittel;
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
  const naechstesUpg = g => UPG.find(u => u.geb === g && u.ep <= Z().epoche && !hat(u.id) && (!u.nach || hat(u.nach)));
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
    koehler:["koehler"], rennofen:["rennofen"], schmiede:["schmiede"], spinnerei:["spinnerei"], kontor:["kontor"], bahnhof:["bahnhof"], dampf:["dampf"], schule:["schule"]};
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
    const amWald = i => nachbarn(i).some(j => "wd".includes(typ(j)));
    const f = nahe(i => baubar(i, err) && (id !== "holzfaeller" || amWald(i)), 3);
    const irgendwo = f.length ? f : nahe(i => baubar(i, err), 3);
    return {felder:irgendwo.length ? irgendwo : wald(), bau};   // kein Platz mehr: zuerst Wald fällen
  }
  // Jahreszeit: läuft erst ab der Aufgabe «Holzlager» (Vorrat für den Winter), damit der Anfang ruhig bleibt
  // und der Winter genau dann kommt, wenn Vorräte das Thema sind
  const jahrLaeuft = () => Z().epoche >= 2 || aktuellerSchritt() >= 6;
  const imJahr = () => (Z().jahr || 0) % (WERTE.sommerS + WERTE.winterS);
  const istWinter = () => jahrLaeuft() && imJahr() >= WERTE.sommerS;
  const winterEinheit = () => WERTE.verbrauch.feuer * stufe().verbrauch * stufe().winter;   // Holz/s eines Feuers im Winter
  const feuerProS = () => istWinter() ? winterEinheit() * (1 + WERTE.huetteHeizen * anzahl("huette")) : WERTE.verbrauch.feuer * stufe().verbrauch;

  const epocheText = () => Z().epoche >= 4 ? t("zeit.4") : Z().epoche >= 3 ? t("zeit.3") : Z().epoche >= 2 ? t("zeit.2") : t("zeit");

  /* ---------- Bilder (eigene SVG) ---------- */
  const HEX = [0,1,2,3,4,5].map(k => { const a = Math.PI / 180 * (60 * k - 90); return (R * Math.cos(a)).toFixed(2) + "," + (R * Math.sin(a)).toFixed(2); }).join(" ");
  const FARBE = {w:"#5c9a45", d:"#467f37", g:"#a3cb6f", l:"#c6c98a", b:"#5aa9d9", f:"#a3abb0", e:"#a3abb0", h:"#8fbf5f"};
  // Tiefe: Oberseite etwas kleiner, darunter eine dunklere Seitenkante (wie ein Spielbrett-Modell)
  const hexPunkte = (k, dy = 0) => [0,1,2,3,4,5].map(n => { const a = Math.PI / 180 * (60 * n - 90); return (R * k * Math.cos(a)).toFixed(2) + "," + (R * k * Math.sin(a) + dy).toFixed(2); }).join(" ");
  const HEX_OBEN = hexPunkte(.95), HEX_SEITE = hexPunkte(.95, 3.4);
  const dunkler = (hex, f) => "#" + [1, 3, 5].map(k => Math.round(parseInt(hex.slice(k, k + 2), 16) * f).toString(16).padStart(2, "0")).join("");
  // Varianten je Feldart, fest pro Feld gewählt (kein Stempel-Muster)
  const VARIANTE = {w:["w", "w2", "w3"], d:["d", "d2"], l:["l", "l2"], g:["g", "g2"]};
  const variante = (art, i) => { const v = VARIANTE[art]; return v ? v[((i * 2654435761) >>> 0) % v.length] : art; };
  const HEX_GROSS = [0,1,2,3,4,5].map(k => { const a = Math.PI / 180 * (60 * k - 90); return (R * 1.08 * Math.cos(a)).toFixed(2) + "," + (R * 1.08 * Math.sin(a)).toFixed(2); }).join(" ");
  // Nadelbaum: drei Stufen, Licht von links oben, Schatten am Boden; Laubbaum: runde Krone
  const baum = (x, y, k = 1, dunkel = false) => {
    const [a1, a2, a3] = dunkel ? ["#1f4d24", "#2a6230", "#367a3a"] : ["#2d6a2c", "#3d8a3a", "#56a84c"];
    return `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="1.5" cy="8.6" rx="6.5" ry="1.8" fill="#0000002e"/>
      <rect x="-1.3" y="4.5" width="2.6" height="4.4" rx=".8" fill="#5e3f24"/>
      <path d="M0 -3 L7.6 5.6 H-7.6Z" fill="${a1}"/><path d="M0 -8.5 L6.2 1.6 H-6.2Z" fill="${a2}"/><path d="M0 -14 L4.6 -3 H-4.6Z" fill="${a3}"/>
      <path d="M0 -14 L-4.6 -3 H-1.6Z M0 -8.5 L-6.2 1.6 H-2.4Z M0 -3 L-7.6 5.6 H-3Z" fill="#ffffff1f"/>
      <path d="M0 -3 L7.6 5.6 H3Z" fill="#00000024"/>
      <path class="sd-schnee" d="M0 -14 L3 -7.2 Q1.4 -8.4 0 -7.4 Q-1.4 -8.4 -3 -7.2Z M-4 -1.6 L-6.2 1.6 Q-3 .2 0 1.2 Q3 .2 6.2 1.6 L4 -1.6Z"/></g>`;
  };
  const laubbaum = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="1.5" cy="8.4" rx="6.8" ry="1.8" fill="#0000002e"/>
      <path d="M-.9 8.4 V1.5 M.9 8.4 V1.5" stroke="#5e3f24" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="-3.6" cy="-1" r="4.6" fill="#4a8f3a"/><circle cx="3.4" cy="-1.6" r="4.8" fill="#3f7f33"/><circle cx="0" cy="-5.6" r="5.2" fill="#5aa547"/>
      <circle cx="-2.2" cy="-6.8" r="2.2" fill="#ffffff26"/><circle cx="4" cy="0" r="2.6" fill="#00000018"/>
      <path class="sd-schnee" d="M-5 -7.4 Q0 -12.6 5 -7.4 Q2.6 -8.6 0 -8 Q-2.6 -8.6 -5 -7.4Z"/></g>`;
  const busch = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="1" cy="3" rx="5" ry="1.4" fill="#0000002a"/>
      <circle cx="-2.4" cy="0" r="3" fill="#4a8f3a"/><circle cx="2" cy="-.6" r="3.2" fill="#5aa547"/><circle cx="1" cy="-2" r="1.4" fill="#ffffff22"/></g>`;
  const stein = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="2.4" rx="5" ry="1.3" fill="#00000026"/>
      <path d="M-4.6 2 L-3.6 -2.4 L0 -4 L3.8 -2.2 L4.6 2Z" fill="#9aa3a8"/><path d="M-3.6 -2.4 L0 -4 L.6 0 L-4.6 2Z" fill="#b8c0c4"/></g>`;
  const DEFS = `<defs>
    <symbol id="sd-w" viewBox="-24 -24 48 48"><g fill="#6aa94f"><path d="M-14 12 q2 -3 4 0Z"/><path d="M10 -12 q2 -3 4 0Z"/></g>
      ${baum(-10, 1, .95)}${laubbaum(9, -6, .95)}${baum(1, -11, .8)}${baum(6, 9, .9)}${laubbaum(-4, 12, .7)}</symbol>
    <symbol id="sd-w2" viewBox="-24 -24 48 48"><g fill="#6aa94f"><path d="M12 12 q2 -3 4 0Z"/></g>
      ${laubbaum(-9, -3, 1)}${laubbaum(8, -9, .9)}${baum(10, 7, .85)}${laubbaum(-2, 10, .8)}${busch(-14, 12, .8)}</symbol>
    <symbol id="sd-w3" viewBox="-24 -24 48 48">${baum(-9, -6, .95)}${baum(9, 1, .95)}${stein(-7, 11, .9)}${baum(1, 12, .75)}
      <g fill="#c9473f"><circle cx="13" cy="12" r="1.3"/></g><path d="M13 12.6 v1.4" stroke="#efe6d2" stroke-width=".9"/></symbol>
    <symbol id="sd-d2" viewBox="-24 -24 48 48">${baum(-12, -6, .95, true)}${baum(1, -12, 1, true)}${baum(12, -3, .9, true)}
      <g transform="translate(-2 9) rotate(-14)"><rect x="-9" y="-1.8" width="18" height="3.6" rx="1.8" fill="#6b4a2b"/><ellipse cx="9" cy="0" rx="1.4" ry="1.8" fill="#c9a06b"/><path d="M-6 -1.8 v-1.6 M2 -1.8 v-2" stroke="#4f7d3a" stroke-width="1"/></g>
      ${baum(-12, 12, .75, true)}${baum(13, 12, .8, true)}</symbol>
    <symbol id="sd-d" viewBox="-24 -24 48 48">${baum(-12, -5, .9, true)}${baum(0, -11, 1, true)}${baum(12, -4, .95, true)}
      ${baum(-7, 7, 1, true)}${baum(6, 8, .95, true)}${baum(-14, 13, .7, true)}${baum(14, 12, .75, true)}${baum(0, 16, .7, true)}</symbol>
    <symbol id="sd-g" viewBox="-24 -24 48 48"><g stroke="#6f9a43" stroke-width="1.4" stroke-linecap="round" fill="none">
      <path d="M-10 6 l-2 -5 M-10 6 l0 -6 M-10 6 l2 -5"/><path d="M7 -6 l-2 -5 M7 -6 l0 -6 M7 -6 l2 -5"/><path d="M4 12 l-2 -4 M4 12 l2 -4"/></g>
      <circle cx="-3" cy="-8" r="1.8" fill="#fff6c9"/><circle cx="12" cy="6" r="1.6" fill="#f3a7c0"/><circle cx="-12" cy="-4" r="1.5" fill="#fff6c9"/></symbol>
    <symbol id="sd-l" viewBox="-24 -24 48 48"><g fill="#c9b07a"><ellipse cx="2" cy="1" rx="13" ry="6" opacity=".5"/></g>
      <g><ellipse cx="-9" cy="5" rx="4.2" ry="2.6" fill="#7a5332"/><ellipse cx="-9" cy="4.2" rx="3.3" ry="1.8" fill="#e0bb84"/><ellipse cx="-9" cy="4.2" rx="1.8" ry=".9" fill="none" stroke="#b98a55" stroke-width=".5"/></g>
      <g><ellipse cx="9" cy="-6" rx="3.6" ry="2.2" fill="#7a5332"/><ellipse cx="9" cy="-6.7" rx="2.8" ry="1.5" fill="#e0bb84"/><ellipse cx="9" cy="-6.7" rx="1.4" ry=".7" fill="none" stroke="#b98a55" stroke-width=".5"/></g>
      <g stroke="#7fa047" stroke-width="1.2" stroke-linecap="round"><path d="M3 11 l-1.6 -3.4 M3 11 l0 -3.8 M3 11 l1.6 -3.4"/><path d="M-12 -7 l-1.2 -2.8 M-12 -7 l1.2 -2.8"/><path d="M14 6 l-1.2 -2.8 M14 6 l1.2 -2.8"/></g>
      <g fill="#a99c86"><ellipse cx="-2" cy="-10" rx="1.6" ry="1.1"/><ellipse cx="11" cy="12" rx="1.3" ry=".9"/></g></symbol>
    <symbol id="sd-l2" viewBox="-24 -24 48 48"><g fill="#c9b07a"><ellipse cx="-1" cy="2" rx="12" ry="5.5" opacity=".5"/></g>
      <g transform="translate(-7 -6)"><rect x="-5" y="0" width="10" height="2.6" rx="1.3" fill="#9c6b3e"/><rect x="-4" y="-2.4" width="9" height="2.6" rx="1.3" fill="#a57240"/>
        <ellipse cx="-5" cy="1.3" rx="1" ry="1.3" fill="#e0bb84"/><ellipse cx="-4" cy="-1.1" rx="1" ry="1.3" fill="#e0bb84"/></g>
      <g><ellipse cx="8" cy="6" rx="3.8" ry="2.3" fill="#7a5332"/><ellipse cx="8" cy="5.3" rx="3" ry="1.6" fill="#e0bb84"/></g>
      <g fill="#f3e17a"><circle cx="-10" cy="9" r="1.1"/><circle cx="-6" cy="11" r="1"/></g><g fill="#f3a7c0"><circle cx="12" cy="-8" r="1.1"/></g>
      <g stroke="#7fa047" stroke-width="1.1" stroke-linecap="round"><path d="M2 -10 l-1 -2.6 M2 -10 l1 -2.6"/><path d="M-1 12 l-1 -2.6 M-1 12 l1 -2.6"/></g></symbol>
    <symbol id="sd-g2" viewBox="-24 -24 48 48"><g stroke="#6f9a43" stroke-width="1.4" stroke-linecap="round" fill="none"><path d="M-12 -4 l-2 -5 M-12 -4 l0 -6 M-12 -4 l2 -5"/><path d="M9 10 l-2 -5 M9 10 l0 -6 M9 10 l2 -5"/></g>
      ${stein(6, -6, .8)}<g fill="#fff6c9"><circle cx="-4" cy="6" r="1.7"/><circle cx="-8" cy="10" r="1.4"/></g><g fill="#b58cd6"><circle cx="2" cy="10" r="1.5"/><circle cx="12" cy="1" r="1.3"/></g>
      <g fill="#f3a7c0"><circle cx="-2" cy="-10" r="1.4"/></g></symbol>
    <symbol id="sd-platz" viewBox="-24 -24 48 48"><ellipse cx="0" cy="2" rx="17" ry="9" fill="#c7a76e" opacity=".55"/>
      <g stroke="#8fa552" stroke-width="1.1" stroke-linecap="round"><path d="M-16 8 l-1 -2.6 M-16 8 l1 -2.6"/><path d="M16 -6 l-1 -2.6 M16 -6 l1 -2.6"/></g></symbol>
    <symbol id="sd-b" viewBox="-24 -24 48 48"><ellipse cx="0" cy="0" rx="16" ry="12" fill="#4a98cc" opacity=".55"/>
      <g fill="none" stroke="#e8f6ff" stroke-linecap="round" opacity=".8"><path d="M-12 12 q2.5 -2.2 5 0" stroke-width="1.2"/></g>
      <g stroke="#4f7d3a" stroke-width="1.2" stroke-linecap="round"><path d="M15 9 v-6 M17 10 v-4.5 M13 10 v-3.6"/></g>
      <g fill="#7a5332"><ellipse cx="15" cy="2.6" rx=".9" ry="2"/></g></symbol>
    <symbol id="sd-f" viewBox="-24 -24 48 48"><path d="M-18 12 L-6 -10 L1 1 L7 -6 L18 12Z" fill="#7d878d"/>
      <path d="M-6 -10 L-2 -3 L-5 -4 L-8 -2 L-10 -3Z" fill="#fff"/><path d="M7 -6 L10 -1 L7 -2 L4 0Z" fill="#fff"/><path d="M-6 -10 L1 1 L-3 12 H-18Z" fill="#00000014"/></symbol>
    <symbol id="sd-feuer" viewBox="-24 -24 48 48"><g fill="#8d969b" stroke="#5e676c" stroke-width=".8">
      <circle cx="-8" cy="7" r="3"/><circle cx="-2" cy="10" r="3"/><circle cx="5" cy="10" r="3"/><circle cx="10" cy="5" r="2.8"/><circle cx="-10" cy="1" r="2.6"/></g>
      <path d="M-6 6 L6 2 M-5 2 L7 7" stroke="#6b4a2b" stroke-width="2.4" stroke-linecap="round"/>
      </symbol>
    <symbol id="sd-nachbar" viewBox="-24 -24 48 48"><use href="#sd-huette" x="-22" y="-20" width="30" height="30"/><use href="#sd-huette" x="-6" y="-12" width="30" height="30"/>
      <path d="M-14 12 h28" stroke="#8a6a44" stroke-width="1.6" stroke-linecap="round"/><path d="M-12 9 v5 M-4 9 v5 M4 9 v5 M12 9 v5" stroke="#8a6a44" stroke-width="1.4"/>
      <path d="M15 -16 v14" stroke="#5b4630" stroke-width="1.2"/><path d="M15 -16 l7 2.5 l-7 2.5z" fill="#d2483f"/></symbol>
    <symbol id="sd-huette" viewBox="-24 -24 48 48"><ellipse cx="0" cy="11.5" rx="15" ry="3" fill="#0000002e"/>
      <path d="M-11 -1 H11 V11 H-11Z" fill="#b98557"/>
      <g stroke="#946338" stroke-width=".9" fill="none"><path d="M-11 3 q2.75 -1.6 5.5 0 t5.5 0 t5.5 0 t5.5 0"/><path d="M-11 7 q2.75 -1.6 5.5 0 t5.5 0 t5.5 0 t5.5 0"/></g>
      <path d="M-11 -1 V11 M11 -1 V11 M-3.5 -1 V11 M3.5 -1 V11" stroke="#7a5332" stroke-width="1.3"/>
      <path d="M-15 1 L0 -16 L15 1Z" fill="#d9b25c"/><path d="M-15 1 L0 -16 L0 1Z" fill="#c79d48"/>
      <g stroke="#a98236" stroke-width=".8" stroke-linecap="round"><path d="M-11 -2 l3 -4 M-6 -2 l3 -6 M-1 -2 l1.5 -8 M4 -2 l-2 -7 M9 -2 l-3 -5"/></g>
      <path d="M-15 1 L0 -16 L15 1" fill="none" stroke="#9c7a2e" stroke-width="1.2" stroke-linejoin="round"/>
      <path class="sd-schnee" d="M-9 -6 L0 -16 L9 -6 Q6 -7.6 3 -6.6 Q0 -8 -3 -6.6 Q-6 -7.6 -9 -6Z"/>
      <path d="M-2.6 11 V5 Q0 2.6 2.6 5 V11Z" fill="#4a2f17"/></symbol>
    <symbol id="sd-brunnen" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="13" ry="3" fill="#0002"/>
      <!-- Jungsteinzeit: Schacht mit Holzkasten aus überkreuzten Stämmen, Seil an einer Querstange auf zwei Astgabeln -->
      <path d="M-12 0 L0 -6 L12 0 L0 6Z" fill="#3d86b8" stroke="#6b4a2a" stroke-width="2.2"/>
      <path d="M-12 0 V8 L0 14 V6Z" fill="#9a6a3c"/><path d="M12 0 V8 L0 14 V6Z" fill="#7d532d"/>
      <g stroke="#5c3b1e" stroke-width="1" fill="none"><path d="M-12 3 L0 9 L12 3"/><path d="M-12 6 L0 12 L12 6"/></g>
      <path d="M-13 -1 L-15 -2 M13 -1 L15 -2 M-1 7 L1 8" stroke="#6b4a2a" stroke-width="2" stroke-linecap="round"/>
      <path d="M-10 2 V-14 M10 2 V-14" stroke="#7a5532" stroke-width="2"/><path d="M-10 -14 l-2 -3 M-10 -14 l2 -3 M10 -14 l-2 -3 M10 -14 l2 -3" stroke="#7a5532" stroke-width="1.4"/>
      <path d="M-12 -15 H12" stroke="#8a6038" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M0 -15 V-6" stroke="#5a3a1c" stroke-width="1"/><path d="M-3 -7 h6 l-1 5 h-4Z" fill="#c8a06a" stroke="#7a5532" stroke-width=".8"/></symbol>
    <symbol id="sd-feld" viewBox="-24 -24 48 48"><ellipse cx="0" cy="11" rx="18" ry="3.4" fill="#0000001f"/>
      <path d="M-19 0 L-2 -12 L19 0 L2 12Z" fill="#9c6b3e"/>
      <g fill="#e3b94f">${[0, 1, 2, 3, 4].map(k => `<path d="M${-15 + k * 4.2} ${2.4 - k * 3} L${-12.6 + k * 4.2} ${0.7 - k * 3} L${3.8 + k * 4.2} ${10.9 - k * 3} L${1.4 + k * 4.2} ${12.6 - k * 3}Z"/>`).join("")}</g>
      <g fill="#f4d675">${[0, 1, 2, 3, 4].map(k => [0, 1, 2, 3].map(j => `<ellipse cx="${-12.4 + k * 4.2 + j * 4.2}" cy="${1.6 - k * 3 + j * 2.6}" rx=".9" ry="1.9" transform="rotate(-30 ${-12.4 + k * 4.2 + j * 4.2} ${1.6 - k * 3 + j * 2.6})"/>`).join("")).join("")}</g>
      <g transform="translate(13 7)"><path d="M-3 4 L0 -5 L3 4Z" fill="#d8a93e"/><path d="M-2.4 0 H2.4" stroke="#8a5a1c" stroke-width="1"/><path d="M0 -5 l-1.6 -2 M0 -5 l1.6 -2 M0 -5 v-2.4" stroke="#d8a93e" stroke-width=".9" stroke-linecap="round"/></g></symbol>
    <symbol id="sd-holzfaeller" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="14" ry="3" fill="#0002"/>
      <rect x="-12" y="-2" width="13" height="12" rx="1.5" fill="#9c6b3e"/><path d="M-14 -1 L-5.5 -11 L3 -1Z" fill="#7a5532"/>
      <g fill="#a57240" stroke="#6b4a2b" stroke-width=".8"><circle cx="7" cy="9" r="3"/><circle cx="12" cy="9" r="3"/><circle cx="9.5" cy="4.5" r="3"/></g>
      <g fill="#e3c08d"><circle cx="7" cy="9" r="1.2"/><circle cx="12" cy="9" r="1.2"/><circle cx="9.5" cy="4.5" r="1.2"/></g>
      <path d="M8 -12 L14 -2" stroke="#6b4a2b" stroke-width="1.8" stroke-linecap="round"/><path d="M6 -13 Q10 -16 12 -11 L9 -9Z" fill="#b9c2c7"/></symbol>
"    <symbol id="sd-e" viewBox="-24 -24 48 48"><path d="M-18 12 L-6 -10 L1 1 L7 -6 L18 12Z" fill="#7d878d"/>
      <path d="M-6 -10 L-2 -3 L-5 -4 L-8 -2 L-10 -3Z" fill="#fff"/><path d="M-6 -10 L1 1 L-3 12 H-18Z" fill="#00000014"/>
      <g fill="#2fae74" stroke="#145c3c" stroke-width=".7"><path d="M-6 4 l3 -2 l2 3 l-3 2Z"/><path d="M4 6 l3 -3 l3 2 l-2 3Z"/><path d="M-1 9 l2 -2 l2 2 l-2 1Z"/><path d="M8 -1 l2 -2 l2 2 l-2 2Z"/></g>
      <g fill="#7be0b0"><circle cx="-4" cy="3" r=".7"/><circle cx="6" cy="5" r=".7"/></g></symbol>
    <symbol id="sd-mine" viewBox="-24 -24 48 48"><path d="M-19 12 L-7 -11 L0 -1 L7 -9 L19 12Z" fill="#8a9398"/><path d="M-7 -11 L0 -1 L-4 12 H-19Z" fill="#ffffff14"/>
      <g fill="#2fae74" stroke="#145c3c" stroke-width=".5"><path d="M-13 4 l2 -1.6 l1.6 2 l-2 1.4Z"/><path d="M12 6 l2 -1.6 l1.8 1.6 l-2 1.6Z"/></g>
      <path d="M-9 12 V0 Q0 -7 9 0 V12Z" fill="#1f1b18"/>
      <path d="M-10 12 V-1 M10 12 V-1" stroke="#7a5532" stroke-width="2.6" stroke-linecap="round"/><path d="M-12 -2 H12" stroke="#8a6038" stroke-width="2.8" stroke-linecap="round"/>
      <g stroke="#9aa3a8" stroke-width="1"><path d="M-6 12 L-3 5 M6 12 L3 5"/><path d="M-5.2 10 H5.2 M-4.2 7.6 H4.2" stroke-width=".7"/></g>
      <g transform="translate(0 6)"><path d="M-4.6 -2.2 H4.6 L3.6 2 H-3.6Z" fill="#6b4a2b"/><g fill="#2fae74"><circle cx="-2" cy="-2.4" r="1.6"/><circle cx="1" cy="-3" r="1.7"/><circle cx="3" cy="-2.2" r="1.2"/></g>
        <circle cx="-2.4" cy="2.6" r="1.1" fill="#3d3a36"/><circle cx="2.4" cy="2.6" r="1.1" fill="#3d3a36"/></g>
      <g transform="translate(11.5 -4)"><path d="M0 0 v3" stroke="#5a3a1c" stroke-width=".8"/><rect x="-1.4" y="3" width="2.8" height="3.4" rx=".6" fill="#f5c04a" stroke="#6b4a2b" stroke-width=".5"/></g></symbol>
    <symbol id="sd-ofen" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="12" ry="3" fill="#0002"/>
      <path d="M-10 11 Q-11 -4 -4 -10 H4 Q11 -4 10 11Z" fill="#b5683a"/><path d="M-4 -10 H4 V-15 H-4Z" fill="#8c4f2b"/>
      <path d="M-4 11 V4 Q0 0 4 4 V11Z" fill="#3a1d10"/><path class="sd-glut" d="M-3 11 V6 Q0 3 3 6 V11Z" fill="#ff9f3a"/>
      <path d="M-8 2 Q0 -2 8 2" stroke="#8c4f2b" stroke-width="1" fill="none"/><path d="M-2 -16 q-2 -3 1 -6 M2 -16 q2 -3 -1 -6" stroke="#ffffff66" stroke-width="1.2" fill="none"/></symbol>
    <!-- Eisenzeit: Erzgrube (Gruben mit rotem Erz, Korb), Köhlerei (rauchender Meiler, Holzstapel), Rennofen (Lehmschacht
         mit Luppe), Schmiede (Dach, Amboss, Esse), keltisches Pfostenhaus, Bohnerz-Körner auf dem Feld -->
    <symbol id="sd-grube" viewBox="-24 -24 48 48"><ellipse cx="0" cy="11" rx="16" ry="3.4" fill="#0002"/>
      <ellipse cx="-6" cy="3" rx="9" ry="4.5" fill="#7a3b1e"/><ellipse cx="-6" cy="3" rx="6.5" ry="3" fill="#4a2312"/>
      <ellipse cx="8" cy="7" rx="7" ry="3.6" fill="#7a3b1e"/><ellipse cx="8" cy="7" rx="4.6" ry="2.3" fill="#4a2312"/>
      <g fill="#b0502a"><circle cx="-12" cy="-3" r="1.6"/><circle cx="-9" cy="-5" r="1.3"/><circle cx="-5" cy="-4" r="1.5"/><circle cx="13" cy="1" r="1.4"/></g>
      <path d="M7 -10 h8 l-1 7 h-6Z" fill="#c8a06a" stroke="#7a5532" stroke-width=".8"/><g fill="#b0502a"><circle cx="9.5" cy="-9.5" r="1.2"/><circle cx="12" cy="-10" r="1.2"/></g>
      <path d="M-16 -12 L-4 -2" stroke="#7a5532" stroke-width="1.8" stroke-linecap="round"/><path d="M-6 -4 l3 -2 l1 3Z" fill="#8a8f93"/></symbol>
    <symbol id="sd-koehler" viewBox="-24 -24 48 48"><ellipse cx="0" cy="11" rx="16" ry="3.4" fill="#0002"/>
      <path d="M-14 10 Q-14 -8 0 -9 Q14 -8 14 10Z" fill="#4e3b2a"/><path d="M-10 8 Q-10 -4 0 -5 Q10 -4 10 8" fill="none" stroke="#6b5440" stroke-width="1.2"/>
      <path d="M-3 -9 h6 v3 h-6Z" fill="#2a1d14"/><path class="sd-glut" d="M-2 -8 h4 v1.5 h-4Z" fill="#ff8a2e"/>
      <g fill="#eef2f4"><circle cx="1" cy="-13" r="2.6" opacity=".85"/><circle cx="3" cy="-17" r="3.2" opacity=".6"/><circle cx="0" cy="-21" r="3.4" opacity=".4"/></g>
      <g fill="#a57240"><rect x="12" y="4" width="10" height="2.6" rx="1.3"/><rect x="13" y="1" width="9" height="2.6" rx="1.3"/><rect x="14" y="-2" width="7" height="2.6" rx="1.3"/></g></symbol>
    <symbol id="sd-rennofen" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="12" ry="3" fill="#0002"/>
      <path d="M-8 11 L-6 -12 H6 L8 11Z" fill="#a8613a"/><path d="M-6 -12 H6" stroke="#7d4424" stroke-width="2.5"/>
      <path d="M-4 11 V4 Q0 1 4 4 V11Z" fill="#2a1408"/><path class="sd-glut" d="M-3 11 V6 Q0 4 3 6 V11Z" fill="#ff8a2e"/>
      <ellipse cx="-14" cy="9" rx="5" ry="3" fill="#5d6469"/><path d="M-17 8 q3 -2 6 0" stroke="#9aa3a8" stroke-width="1" fill="none"/>
      <path d="M8 4 L16 1 L18 6 L10 8Z" fill="#8a6038"/><path d="M-1 -14 q-2 -3 1 -6 M2 -14 q2 -3 -1 -6" stroke="#ffffff66" stroke-width="1.2" fill="none"/></symbol>
    <symbol id="sd-schmiede" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="16" ry="3" fill="#0002"/>
      <path d="M-14 -2 V11 M14 -2 V11" stroke="#6b4a2b" stroke-width="2"/><path d="M-18 -1 L0 -13 L18 -1 L15 1 L0 -9 L-15 1Z" fill="#c9a24a"/>
      <rect x="-12" y="3" width="9" height="8" rx="1" fill="#8a8f93"/><path class="sd-glut" d="M-10 5 h5 v3 h-5Z" fill="#ff8a2e"/>
      <path d="M2 4 h10 l-2 2 h-2 v4 h-4 v-4 h-2Z" fill="#3c4246"/><path d="M7 -1 l4 4" stroke="#7a5532" stroke-width="1.6"/><rect x="9" y="-3" width="4" height="2.5" fill="#5d6469" transform="rotate(45 11 -2)"/></symbol>
    <symbol id="sd-keltenhaus" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="17" ry="3.4" fill="#0002"/>
      <path d="M-13 11 V1 H13 V11Z" fill="#c9b08a"/><path d="M-13 1 V11 M-6 1 V11 M6 1 V11 M13 1 V11" stroke="#7a5532" stroke-width="1.6"/>
      <path d="M-18 3 L0 -18 L18 3 L13 3 L0 -12 L-13 3Z" fill="#c9a24a"/><path d="M-16 2 L0 -16 L16 2" stroke="#a8842e" stroke-width="1" fill="none"/>
      <rect x="-2.5" y="4" width="5" height="7" fill="#3d2614"/><path d="M-1 -19 V-15" stroke="#7a5532" stroke-width="1.4"/></symbol>
    <symbol id="sd-bohnerz" viewBox="-24 -24 48 48"><g fill="#b0502a" stroke="#6e2a12" stroke-width=".6">
      <circle cx="-9" cy="6" r="2.3"/><circle cx="-5" cy="9" r="1.8"/><circle cx="-12" cy="10" r="1.6"/><circle cx="7" cy="8" r="2.1"/><circle cx="11" cy="5" r="1.6"/><circle cx="3" cy="11" r="1.5"/></g></symbol>
    <!-- Industrialisierung (um 1850): Wasserrad, Spinnerei mit Kamin, Kontor, Bahnhof mit Lok, Dampfmaschine, Schule, Arbeiterhaus -->
    <symbol id="sd-wasserrad" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="14" ry="3" fill="#0002"/>
      <path d="M2 11 V-4 H16 V11Z" fill="#c9b08a"/><path d="M0 -3 L9 -11 L18 -3Z" fill="#8a5a3a"/>
      <circle cx="-6" cy="2" r="10" fill="none" stroke="#7a5532" stroke-width="2.6"/><circle cx="-6" cy="2" r="2.4" fill="#5a3a1c"/>
      <g stroke="#7a5532" stroke-width="1.6">${[0, 1, 2, 3, 4, 5].map(k => `<path d="M-6 2 L${(-6 + 10 * Math.cos(k * Math.PI / 3)).toFixed(1)} ${(2 + 10 * Math.sin(k * Math.PI / 3)).toFixed(1)}"/>`).join("")}</g>
      <path d="M-16 9 Q-6 13 4 9" stroke="#5aa9d9" stroke-width="2.4" fill="none"/></symbol>
    <symbol id="sd-spinnerei" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="18" ry="3.2" fill="#0002"/>
      <path d="M-17 11 V-3 H13 V11Z" fill="#d9cdb4"/><path d="M-19 -2 L-2 -10 L15 -2Z" fill="#8f4a36"/>
      <g fill="#46606b">${[-14, -8, -2, 4, 10].map(x => `<rect x="${x}" y="0" width="3.6" height="4"/><rect x="${x}" y="6" width="3.6" height="4"/>`).join("")}</g>
      <rect x="14" y="-16" width="4" height="27" fill="#9c5a42"/><g fill="#d0d6da"><circle cx="16" cy="-19" r="2.4" opacity=".8"/><circle cx="18" cy="-23" r="3" opacity=".55"/></g></symbol>
    <symbol id="sd-kontor" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="16" ry="3" fill="#0002"/>
      <path d="M-12 11 V-4 H12 V11Z" fill="#e3d8be"/><path d="M-14 -3 L0 -12 L14 -3Z" fill="#7d4a36"/>
      <rect x="-3" y="3" width="6" height="8" fill="#5a3a1c"/><rect x="-10" y="0" width="4" height="4" fill="#46606b"/><rect x="6" y="0" width="4" height="4" fill="#46606b"/>
      <g fill="#f4efe2" stroke="#c9b89a" stroke-width=".8"><rect x="-19" y="5" width="7" height="6" rx="1.5"/><rect x="-17" y="0" width="6" height="5" rx="1.5"/></g>
      <rect x="13" y="6" width="7" height="5" fill="#a57240"/></symbol>
    <symbol id="sd-bahnhof" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="18" ry="3" fill="#0002"/>
      <path d="M-20 10 H20 M-20 13 H20" stroke="#5d6469" stroke-width="1.4"/><g stroke="#7a5532" stroke-width="1.6">${[-17, -11, -5, 1, 7, 13, 19].map(x => `<path d="M${x} 9 V14"/>`).join("")}</g>
      <path d="M-16 6 V-6 H2 V6Z" fill="#e3d8be"/><path d="M-18 -5 L-7 -13 L4 -5Z" fill="#8f4a36"/><rect x="-10" y="-1" width="5" height="7" fill="#5a3a1c"/>
      <rect x="5" y="0" width="11" height="7" rx="1" fill="#3b3f46"/><rect x="13" y="-4" width="5" height="11" rx="1" fill="#5d6469"/><rect x="7" y="-4" width="2.5" height="4" fill="#3b3f46"/>
      <circle cx="8" cy="9" r="2" fill="#c9473f"/><circle cx="15" cy="9" r="2" fill="#c9473f"/><circle cx="8" cy="-7" r="2" fill="#dfe6ea"/></symbol>
    <symbol id="sd-dampf" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="15" ry="3" fill="#0002"/>
      <path d="M-13 11 V-1 H9 V11Z" fill="#b9a48a"/><path d="M-15 0 L-2 -7 L11 0Z" fill="#6b5a4a"/>
      <rect x="-9" y="3" width="10" height="7" rx="3.5" fill="#3b3f46"/><circle class="sd-glut" cx="-4" cy="7" r="1.6" fill="#ff8a2e"/>
      <rect x="4" y="-17" width="4" height="18" fill="#3b3f46"/><g fill="#d0d6da"><circle cx="6" cy="-20" r="2.6" opacity=".85"/><circle cx="8" cy="-24" r="3.2" opacity=".55"/></g>
      <g fill="#2b2b2b"><path d="M11 11 L13 6 L18 6 L20 11Z"/></g></symbol>
    <symbol id="sd-schule" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="16" ry="3" fill="#0002"/>
      <path d="M-14 11 V-2 H14 V11Z" fill="#efe6d0"/><path d="M-16 -1 L0 -10 L16 -1Z" fill="#8f4a36"/>
      <rect x="-3" y="-17" width="6" height="8" fill="#efe6d0"/><path d="M-4 -16 L0 -20 L4 -16Z" fill="#8f4a36"/><circle cx="0" cy="-13" r="1.6" fill="#c9a24a"/>
      <g fill="#46606b"><rect x="-11" y="1" width="4" height="4"/><rect x="7" y="1" width="4" height="4"/></g><rect x="-2.5" y="4" width="5" height="7" fill="#5a3a1c"/></symbol>
    <symbol id="sd-arbeiterhaus" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="16" ry="3.2" fill="#0002"/>
      <path d="M-13 11 V-6 H13 V11Z" fill="#e0d2b4"/><path d="M-15 -5 L0 -15 L15 -5Z" fill="#8f4a36"/>
      <g fill="#46606b">${[-10, -3, 4].map(x => `<rect x="${x}" y="-3" width="4" height="4"/><rect x="${x}" y="3" width="4" height="4"/>`).join("")}</g><rect x="9" y="3" width="3.6" height="8" fill="#5a3a1c"/>
      <rect x="7" y="-15" width="3" height="5" fill="#7d4a36"/></symbol>
    <symbol id="sd-hd-wolke" viewBox="-12 -8 24 16"><path d="M-8 6 h16 a5 5 0 0 0 0 -10 a6 6 0 0 0 -10 -2 a4.5 4.5 0 0 0 -6 6 a3 3 0 0 0 0 6z" fill="#ffffff" stroke="#5d7f95" stroke-width="1.4"/></symbol>
    <symbol id="sd-hd-fuss" viewBox="-24 -24 48 48"><ellipse cx="0" cy="18" rx="12" ry="3" fill="#0003"/>
      <rect x="-13" y="-10" width="12" height="16" rx="2" fill="#8a5a32" stroke="#3a2412" stroke-width="1.5"/><path d="M-13 -4 h12 M-13 1 h12" stroke="#5c3a1d" stroke-width="1.2"/>
      <path d="M-2 18 l2 -12 l2 12" stroke="#3a2412" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="-4" y="-8" width="10" height="15" rx="4" fill="#b5703c" stroke="#3a2412" stroke-width="1.5"/>
      <circle cx="1" cy="-13" r="5" fill="#e7b48a" stroke="#3a2412" stroke-width="1.5"/><path d="M10 -14 v32" stroke="#6b4a2a" stroke-width="2.2" stroke-linecap="round"/></symbol>
    <symbol id="sd-hd-ochsen" viewBox="-24 -24 48 48"><ellipse cx="0" cy="17" rx="20" ry="3" fill="#0003"/>
      <rect x="-21" y="-6" width="16" height="11" rx="2" fill="#a0703f" stroke="#3a2412" stroke-width="1.5"/><circle cx="-13" cy="9" r="6" fill="#7b5132" stroke="#3a2412" stroke-width="1.5"/><circle cx="-13" cy="9" r="1.6" fill="#3a2412"/>
      <path d="M-5 0 h6" stroke="#3a2412" stroke-width="2"/><ellipse cx="9" cy="2" rx="9" ry="6" fill="#d9cbb3" stroke="#3a2412" stroke-width="1.5"/>
      <path d="M3 7 v9 M7 7 v9 M12 7 v9 M16 7 v9" stroke="#3a2412" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="19" cy="-2" rx="4.5" ry="4" fill="#d9cbb3" stroke="#3a2412" stroke-width="1.5"/>
      <path d="M16 -6 q-3 -5 1 -6 M22 -6 q3 -5 -1 -6" stroke="#f5e6c8" stroke-width="1.8" fill="none"/></symbol>
    <symbol id="sd-hd-boot" viewBox="-24 -24 48 48"><path d="M-22 6 q22 14 44 0 z" fill="#6b4a2a" stroke="#2c1b0c" stroke-width="1.6"/>
      <path d="M-20 6 h40" stroke="#2c1b0c" stroke-width="1.4"/><rect x="-14" y="-4" width="10" height="10" rx="2" fill="#8394a7" stroke="#2c1b0c" stroke-width="1.3"/>
      <rect x="2" y="-9" width="8" height="14" rx="3" fill="#b5703c" stroke="#2c1b0c" stroke-width="1.4"/><circle cx="6" cy="-13" r="4.5" fill="#e7b48a" stroke="#2c1b0c" stroke-width="1.4"/>
      <path d="M12 -8 l8 18" stroke="#6b4a2a" stroke-width="2.4" stroke-linecap="round"/><path d="M-22 12 q6 -3 12 0 q6 3 12 0 q6 -3 12 0 q6 3 10 0" stroke="#8fd0f0" stroke-width="2" fill="none"/></symbol>
    <symbol id="sd-hd-pferd" viewBox="-24 -24 48 48"><ellipse cx="0" cy="17" rx="21" ry="3" fill="#0003"/>
      <rect x="-22" y="-7" width="15" height="10" rx="2" fill="#a0703f" stroke="#3a2412" stroke-width="1.5"/>
      <g stroke="#3a2412" stroke-width="1.3" fill="none"><circle cx="-14" cy="8" r="6.5" fill="#e3c9a0"/><path d="M-14 1.5 v13 M-20.5 8 h13 M-18.6 3.4 l9.2 9.2 M-18.6 12.6 l9.2 -9.2"/></g>
      <path d="M-7 -2 h7" stroke="#3a2412" stroke-width="2"/><ellipse cx="8" cy="0" rx="9" ry="5.5" fill="#8a5a32" stroke="#3a2412" stroke-width="1.5"/>
      <path d="M2 5 v11 M6 5 v11 M11 5 v11 M15 5 v11" stroke="#3a2412" stroke-width="2.2" stroke-linecap="round"/><path d="M14 -3 l6 -9 l3 1 l-2 9 z" fill="#8a5a32" stroke="#3a2412" stroke-width="1.5"/><path d="M15 -6 l4 -6" stroke="#2c1b0c" stroke-width="2"/></symbol>
    <symbol id="sd-hd-plan" viewBox="-24 -24 48 48"><ellipse cx="0" cy="17" rx="22" ry="3" fill="#0003"/>
      <path d="M-23 0 v-8 q8 -12 16 0 v8 z" fill="#f3ead8" stroke="#3a2412" stroke-width="1.5"/><rect x="-23" y="0" width="16" height="5" fill="#8a5a32" stroke="#3a2412" stroke-width="1.4"/>
      <g stroke="#3a2412" stroke-width="1.2" fill="none"><circle cx="-19" cy="10" r="5" fill="#e3c9a0"/><circle cx="-10" cy="10" r="5" fill="#e3c9a0"/><path d="M-19 5 v10 M-24 10 h10 M-10 5 v10 M-15 10 h10"/></g>
      <path d="M-7 1 h6" stroke="#3a2412" stroke-width="2"/><ellipse cx="7" cy="1" rx="8" ry="5" fill="#5c3a1d" stroke="#2c1b0c" stroke-width="1.4"/><ellipse cx="9" cy="-2" rx="7" ry="4" fill="#8a5a32" stroke="#2c1b0c" stroke-width="1.2"/>
      <path d="M1 5 v11 M5 5 v11 M10 5 v11 M14 5 v11" stroke="#2c1b0c" stroke-width="2" stroke-linecap="round"/><path d="M14 -4 l6 -8 l3 1 l-2 8 z" fill="#8a5a32" stroke="#2c1b0c" stroke-width="1.4"/></symbol>
    <symbol id="sd-hd-zug" viewBox="-24 -24 48 48"><path d="M-24 16 h48" stroke="#6b5a48" stroke-width="2.5"/>
      <rect x="-23" y="-6" width="15" height="14" rx="2" fill="#f3ead8" stroke="#2c2c2c" stroke-width="1.5"/><path d="M-23 -1 h15" stroke="#c9b99d" stroke-width="1.5"/>
      <path d="M-8 4 h3" stroke="#2c2c2c" stroke-width="2"/><rect x="-5" y="-2" width="18" height="10" rx="3" fill="#2f3b44" stroke="#111" stroke-width="1.5"/><rect x="10" y="-10" width="11" height="18" rx="2" fill="#7a2f2a" stroke="#111" stroke-width="1.5"/>
      <rect x="1" y="-12" width="5" height="10" fill="#2f3b44" stroke="#111" stroke-width="1.3"/><circle cx="3" cy="-17" r="3.5" fill="#d9d9d9" opacity=".8"/>
      <g fill="#b23a2e" stroke="#111" stroke-width="1.2"><circle cx="-19" cy="11" r="3.5"/><circle cx="-12" cy="11" r="3.5"/><circle cx="0" cy="11" r="4"/><circle cx="9" cy="11" r="4"/><circle cx="17" cy="11" r="3.5"/></g></symbol>
    <symbol id="sd-handel" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="16" ry="3" fill="#0000002e"/>
      <path d="M-12 -3 V11 M12 -3 V11" stroke="#6b4a2b" stroke-width="2"/>
      <path d="M-15 -3 L-11 -11 H11 L15 -3Z" fill="#e8e1cf"/><g fill="#c9473f"><path d="M-11 -11 H-6.6 L-8.6 -3 H-15Z"/><path d="M-2.2 -11 H2.2 L2.2 -3 H-2.2Z"/><path d="M6.6 -11 H11 L15 -3 H8.6Z"/></g>
      <path d="M-15 -3 q1.9 2 3.75 0 t3.75 0 t3.75 0 t3.75 0 t3.75 0 t3.75 0 t3.75 0 t3.75 0" fill="#c9473f"/>
      <rect x="-11" y="4" width="22" height="3.6" rx="1" fill="#a57240"/><rect x="-11" y="7.6" width="22" height="3.4" fill="#8a6038"/>
      <g transform="translate(-6 2.4)"><path d="M-3 1.6 L-2 -.6 H2 L3 1.6Z" fill="#cc7a45"/><path d="M-2 -.6 H2 L1.4 -1.8 H-1.4Z" fill="#e59a63"/></g>
      <g transform="translate(0 2.4)"><path d="M-3 1.6 L-2 -.6 H2 L3 1.6Z" fill="#9aa4ab"/><path d="M-2 -.6 H2 L1.4 -1.8 H-1.4Z" fill="#c6ced3"/></g>
      <g transform="translate(6.6 1.4)"><path d="M-2.6 2.6 Q-3 -1 0 -2.4 Q3 -1 2.6 2.6Z" fill="#d6b45a"/><path d="M-1 -2.2 q1 -1.4 2 0" stroke="#8a6038" stroke-width=".7" fill="none"/></g></symbol>
    <symbol id="sd-jaeger" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="15" ry="3" fill="#0000002e"/>
      <path d="M-14 11 L-4 -10 L6 11Z" fill="#8a6038"/><path d="M-4 -10 L6 11 H0Z" fill="#6b4a2b"/>
      <g stroke="#5a3a1c" stroke-width=".8"><path d="M-11 5 L-1 5 M-9 0 L-2 0"/></g><path d="M-7 11 L-4 3 L-1 11Z" fill="#3a2614"/>
      <path d="M-4 -10 L-7 -15 M-4 -10 L-1 -15" stroke="#6b4a2b" stroke-width="1.4" stroke-linecap="round"/>
      <g transform="translate(10 -1)"><path d="M-2 -9 V9" stroke="#7a5532" stroke-width="1.6"/><path d="M-2 -6 L6 -6 L6 6 L-2 6Z" fill="#c9a06b" stroke="#8a6038" stroke-width=".7"/>
        <path d="M0 -4 h4 M0 0 h4 M0 4 h3" stroke="#a5784a" stroke-width=".6"/></g>
      <g transform="translate(-14 -2) rotate(-12)"><path d="M0 -9 Q6 0 0 9" fill="none" stroke="#7a5532" stroke-width="1.6"/><path d="M0 -9 V9" stroke="#efe6d2" stroke-width=".6"/></g></symbol>
    <symbol id="sd-wild-reh" viewBox="-14 -14 28 28"><ellipse cx="0" cy="2" rx="7.5" ry="4" fill="#a86b3c"/><path d="M-5 5 v7 M-2 5 v7 M3 5 v7 M6 5 v7" stroke="#6b4a2b" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M5 0 Q8 -6 9 -8" stroke="#a86b3c" stroke-width="3" stroke-linecap="round"/><ellipse cx="9.5" cy="-8.5" rx="3" ry="2.2" fill="#a86b3c"/>
      <path d="M8 -10 l-1 -4 M10 -10 l1 -4 M7.5 -12.5 l-2 -1 M11.5 -12.5 l2 -1" stroke="#6b4a2b" stroke-width="1" stroke-linecap="round"/><circle cx="10.4" cy="-9" r=".6" fill="#222"/>
      <ellipse cx="-6" cy="1" rx="2" ry="1.5" fill="#f3e6cf"/></symbol>
    <symbol id="sd-wild-wildschwein" viewBox="-14 -14 28 28"><ellipse cx="-1" cy="2" rx="8.5" ry="5.5" fill="#4a3a30"/><path d="M-6 6 v5 M-2 7 v4 M2 7 v4 M5 6 v5" stroke="#2e241d" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M6 -1 L12 1 L12 4 L6 5Z" fill="#5a483c"/><ellipse cx="12" cy="2.5" rx="1.3" ry="1.6" fill="#c99"/><path d="M9.5 4 q2 1 2.5 -1" stroke="#fff" stroke-width="1" fill="none"/>
      <path d="M3 -4 l1 -3 l2 2.5Z" fill="#4a3a30"/><circle cx="8" cy="0" r=".7" fill="#111"/><path d="M-7 -2 q-4 -2 -3 2" stroke="#4a3a30" stroke-width="1" fill="none"/></symbol>
    <symbol id="sd-wild-steinbock" viewBox="-14 -14 28 28"><ellipse cx="0" cy="3" rx="7" ry="4" fill="#9a8a74"/><path d="M-4 6 v6 M-1 6 v6 M3 6 v6 M5.5 6 v6" stroke="#5e5446" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M5 1 Q7 -4 8 -6" stroke="#9a8a74" stroke-width="3" stroke-linecap="round"/><ellipse cx="8.5" cy="-6.5" rx="2.6" ry="2" fill="#9a8a74"/>
      <path d="M7.5 -8 Q2 -16 -4 -10" fill="none" stroke="#5e5446" stroke-width="1.8" stroke-linecap="round"/><path d="M9 -8 Q5 -15 0 -11" fill="none" stroke="#6f6454" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M10 -5 l1 3" stroke="#5e5446" stroke-width="1"/><circle cx="9.3" cy="-7" r=".6" fill="#222"/></symbol>
    <symbol id="sd-upg-marke" viewBox="-6 -6 12 12"><circle r="5.4" fill="#f5b73d" stroke="#8a5a0c" stroke-width="1"/><path d="M-2.6 1.4 L0 -1.4 L2.6 1.4" fill="none" stroke="#5a3a00" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="sd-stall" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="15" ry="3" fill="#0002"/>
      <rect x="-13" y="-4" width="13" height="11" rx="1" fill="#a57240"/><path d="M-16 -3 L-6.5 -12 L3 -3Z" fill="#7a5532"/><path d="M-11 -6 h9 M-9 -9 h5" stroke="#6b4a2b" stroke-width=".8"/>
      <path d="M-9 7 V1 Q-6.5 -1.5 -4 1 V7Z" fill="#4a2f17"/>
      <g stroke="#c9a06b" stroke-width="1.5" stroke-linecap="round"><path d="M0 4 H16 M0 9 H16"/><path d="M1 2 V11 M8 2 V11 M15 2 V11"/></g>
      <g transform="translate(9 3)"><ellipse cx="0" cy="0" rx="4.6" ry="3.3" fill="#f6f1e6" stroke="#cfc6b2" stroke-width=".6"/><circle cx="-1.6" cy="-1.2" r="1.6" fill="#fbf7ee"/><circle cx="1.6" cy="-1.3" r="1.6" fill="#fbf7ee"/>
        <ellipse cx="4.6" cy="-.6" rx="1.7" ry="1.4" fill="#3d332b"/><path d="M-2.5 3 v2.4 M2.5 3 v2.4" stroke="#3d332b" stroke-width="1"/></g>
      <g transform="translate(6 -6)"><ellipse cx="0" cy="0" rx="4" ry="2.6" fill="#9c7a55"/><path d="M3 -1 l2.4 -1.6 l.6 2.4Z" fill="#9c7a55"/>
        <path d="M4.6 -2.4 Q3.4 -6 1.6 -5.4" fill="none" stroke="#5e4a36" stroke-width=".9" stroke-linecap="round"/><path d="M-2 2.4 v2.4 M2 2.4 v2.4" stroke="#5e4a36" stroke-width="1"/>
        <path d="M5.4 0 l.4 1.8" stroke="#5e4a36" stroke-width=".7"/></g></symbol>
    <linearGradient id="sd-licht" x1="0" y1="0" x2=".55" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient>
    <filter id="sd-weich" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="3.2"/></filter>
    <symbol id="sd-h" viewBox="-24 -24 48 48"><g fill="#3f7d32"><circle cx="-8" cy="2" r="7"/><circle cx="2" cy="-4" r="8"/><circle cx="9" cy="4" r="7"/><circle cx="0" cy="7" r="7"/></g>
      <g fill="#5a9a43"><circle cx="-6" cy="0" r="4"/><circle cx="4" cy="-6" r="4.5"/><circle cx="9" cy="2" r="3.5"/></g>
      <g fill="#b98a4a" stroke="#7a5532" stroke-width=".7"><circle cx="-3" cy="5" r="2.2"/><circle cx="1" cy="6.5" r="2.2"/><circle cx="6" cy="-1" r="2"/><circle cx="-7" cy="-3" r="2"/></g></symbol>
    <symbol id="sd-bruecke" viewBox="-24 -24 48 48"><g stroke="#5a3a1c" stroke-width="1.2"><path d="M-16 -7 H16 M-16 7 H16"/></g>
      <g fill="#a57240" stroke="#6b4a2b" stroke-width=".8">${[-14, -9, -4, 1, 6, 11].map(x => `<rect x="${x}" y="-6" width="4.2" height="12" rx="1"/>`).join("")}</g>
      <g fill="#6b4a2b"><circle cx="-16" cy="-7" r="1.6"/><circle cx="16" cy="-7" r="1.6"/><circle cx="-16" cy="7" r="1.6"/><circle cx="16" cy="7" r="1.6"/></g></symbol>
    <symbol id="sd-kundschafter" viewBox="-12 -12 24 24"><circle r="10" fill="#fff6d6" stroke="#f5b73d" stroke-width="1.6"/>
      <circle cx="0" cy="-4" r="2.4" fill="#f2c18d"/><path d="M-3 -1.4 Q0 -2.6 3 -1.4 L3.4 4 H-3.4Z" fill="#7d5532"/><path d="M4 -6 V6" stroke="#6b4a2b" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M-1.6 4 v3 M1.6 4 v3" stroke="#5a3a1c" stroke-width="1.3" stroke-linecap="round"/></symbol>
    <symbol id="sd-blockhaus" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="15" ry="3" fill="#0002"/>
      <g fill="#9aa3a8" stroke="#6b7479" stroke-width=".7"><rect x="-13" y="8" width="5" height="3.4" rx="1"/><rect x="-7.5" y="8" width="6" height="3.4" rx="1"/><rect x="-1" y="8" width="6" height="3.4" rx="1"/><rect x="5.5" y="8" width="7.5" height="3.4" rx="1"/></g>
      <rect x="-11" y="-4.6" width="22" height="3.2" rx="1.6" fill="#9c6b3e" stroke="#6b4a2b" stroke-width=".6"/><rect x="-11" y="-1.4" width="22" height="3.2" rx="1.6" fill="#9c6b3e" stroke="#6b4a2b" stroke-width=".6"/><rect x="-11" y="1.8" width="22" height="3.2" rx="1.6" fill="#9c6b3e" stroke="#6b4a2b" stroke-width=".6"/><rect x="-11" y="5" width="22" height="3.2" rx="1.6" fill="#9c6b3e" stroke="#6b4a2b" stroke-width=".6"/>
      <g fill="#b98a55"><circle cx="-11" cy="-3" r="1.6"/><circle cx="-11" cy=".2" r="1.6"/><circle cx="-11" cy="3.4" r="1.6"/><circle cx="-11" cy="6.6" r="1.6"/>
        <circle cx="11" cy="-3" r="1.6"/><circle cx="11" cy=".2" r="1.6"/><circle cx="11" cy="3.4" r="1.6"/><circle cx="11" cy="6.6" r="1.6"/></g>
      <path d="M-15 -4 L0 -16 L15 -4Z" fill="#7a5532"/><path d="M-15 -4 L0 -16 L0 -4Z" fill="#6b4a2b"/>
      <path class="sd-schnee" d="M-11 -7 L0 -16 L11 -7 Q5.5 -9 0 -8 Q-5.5 -9 -11 -7Z"/>
      <g stroke="#5a3a1c" stroke-width=".7"><path d="M-10 -8 h20 M-5 -12 h10"/></g>
      <rect x="-2.6" y="1" width="5.2" height="7" rx="1" fill="#4a2f17"/></symbol>
    <symbol id="sd-haus" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="14" ry="3" fill="#0002"/>
      <rect x="-10" y="-4" width="20" height="15" rx="1" fill="#f4efe4" stroke="#cfc6b2" stroke-width=".7"/><path d="M-13 -3 L0 -15 L13 -3Z" fill="#c4473a"/><path d="M-13 -3 L0 -15 L0 -3Z" fill="#a9372c"/>
      <g fill="#7cb5d8" stroke="#5a6b75" stroke-width=".6"><rect x="-7.5" y="0" width="5" height="4.5"/><rect x="2.5" y="0" width="5" height="4.5"/></g>
      <rect x="-2" y="5" width="4" height="6" fill="#7a5532"/><rect x="5" y="-13" width="2.6" height="5" fill="#8a8f93"/></symbol>
    <symbol id="sd-kirche" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="15" ry="3" fill="#0002"/>
      <rect x="-12" y="-1" width="16" height="12" fill="#f4efe4" stroke="#cfc6b2" stroke-width=".7"/><path d="M-14 0 L-4 -8 L6 0Z" fill="#8a8f93"/>
      <rect x="4" y="-12" width="8" height="23" fill="#ece5d6" stroke="#cfc6b2" stroke-width=".7"/><path d="M3 -12 L8 -21 L13 -12Z" fill="#5f6a70"/>
      <circle cx="8" cy="-7" r="2" fill="#fff" stroke="#6b7479" stroke-width=".6"/><path d="M8 -7 v-1.4 M8 -7 h1" stroke="#333" stroke-width=".5"/>
      <path d="M8 -21 v-2.6 M6.8 -22.4 h2.4" stroke="#c9a03a" stroke-width=".8"/><path d="M-7 11 V6 Q-5 4 -3 6 V11Z" fill="#7a5532"/></symbol>
    <symbol id="sd-dorfbrunnen" viewBox="-24 -24 48 48"><ellipse cx="0" cy="11" rx="13" ry="3" fill="#0002"/>
      <path d="M-12 2 H12 L10 10 H-10Z" fill="#a9b1b6" stroke="#6b7479" stroke-width=".8"/><rect x="-11" y="2" width="22" height="2.4" fill="#5aa9d9"/>
      <rect x="-2" y="-12" width="4" height="14" rx="1" fill="#9aa3a8" stroke="#6b7479" stroke-width=".7"/><path d="M2 -7 h5 v2" fill="none" stroke="#6b7479" stroke-width="1.3"/>
      <path d="M7 -4 q1 3 0 6" stroke="#7cc3ea" stroke-width="1.2" fill="none"/><path d="M-3.4 -14 h6.8" stroke="#6b7479" stroke-width="1.4" stroke-linecap="round"/>
      <rect x="-1.2" y="-18" width="2.4" height="4" fill="#d52b1e"/><rect x="-.4" y="-17.4" width=".8" height="2.8" fill="#fff"/><rect x="-1" y="-16.4" width="2" height=".8" fill="#fff"/></symbol>
    <symbol id="sd-scheune" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="15" ry="3" fill="#0002"/>
      <rect x="-12" y="-2" width="24" height="13" fill="#b5523f"/><path d="M-14 -1 L0 -13 L14 -1Z" fill="#6f777c"/>
      <rect x="-4.5" y="2" width="9" height="9" fill="#8a3b2e"/><path d="M-4.5 2 L4.5 11 M4.5 2 L-4.5 11" stroke="#f4efe4" stroke-width="1"/>
      <path d="M-12 -2 h24" stroke="#f4efe4" stroke-width=".8"/></symbol>
    <symbol id="sd-museum" viewBox="-24 -24 48 48"><path d="M-18 12 L-6 -10 L1 1 L7 -6 L18 12Z" fill="#7d878d"/>
      <path d="M-10 12 V2 Q0 -6 10 2 V12Z" fill="#2a2622"/><path d="M-10 12 V2 Q0 -6 10 2 V12" fill="none" stroke="#8a6038" stroke-width="2.4"/>
      <rect x="-9" y="-16" width="18" height="8" rx="1.5" fill="#f4efe4" stroke="#8a6038" stroke-width=".8"/>
      <path d="M-5 -10 L1 -14 M-1 -14 q3 -1 4 1" stroke="#5a3a1c" stroke-width="1.2" fill="none" stroke-linecap="round"/><circle cx="5" cy="-12" r="1.6" fill="#2fae74"/></symbol>
    <symbol id="sd-unesco" viewBox="-24 -24 48 48"><path d="M-17 12 q4 -2.4 8 0 t8 0 t8 0 t8 0" stroke="#bfe6fb" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <g stroke="#6b4a2b" stroke-width="2" stroke-linecap="round"><path d="M-12 6 V13 M-6 7 V13 M10 6 V13"/></g>
      <path d="M-4 9 V-2 M4 9 V-2" stroke="#5f6a70" stroke-width="1.6"/><rect x="-9" y="-13" width="18" height="12" rx="1.5" fill="#1f5fa8" stroke="#123c6b" stroke-width=".8"/>
      <path d="M-5.5 -4 L0 -9.5 L5.5 -4Z" fill="none" stroke="#fff" stroke-width="1"/><path d="M-4 -4 V-6 M-1.4 -4 V-6.6 M1.4 -4 V-6.6 M4 -4 V-6" stroke="#fff" stroke-width=".8"/></symbol>
    <symbol id="sd-pfahlbau" viewBox="-24 -24 48 48"><path d="M-18 12 q4.5 -2.4 9 0 t9 0 t9 0 t9 0" stroke="#d8f0fc" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <g stroke="#5e3f24" stroke-width="2" stroke-linecap="round"><path d="M-10 2 V13 M-4 2 V12.5 M4 2 V13 M10 2 V12.5"/></g>
      <rect x="-14" y="0" width="28" height="3.4" rx="1" fill="#8a6038"/><path d="M-14 1.7 H14" stroke="#6b4a2b" stroke-width=".6"/>
      <path d="M-10 -9 H10 V0 H-10Z" fill="#b98557"/><g stroke="#946338" stroke-width=".8" fill="none"><path d="M-10 -5 q2.5 -1.4 5 0 t5 0 t5 0 t5 0"/></g>
      <path d="M-13.5 -7 L0 -20 L13.5 -7Z" fill="#d9b25c"/><path d="M-13.5 -7 L0 -20 L0 -7Z" fill="#c79d48"/>
      <g stroke="#a98236" stroke-width=".8" stroke-linecap="round"><path d="M-9 -8 l3 -4 M-4 -8 l2 -6 M2 -8 l-1 -6 M7 -8 l-3 -4"/></g>
      <path d="M-13.5 -7 L0 -20 L13.5 -7" fill="none" stroke="#9c7a2e" stroke-width="1.1" stroke-linejoin="round"/>
      <path class="sd-schnee" d="M-8 -12 L0 -20 L8 -12 Q4 -13.6 0 -12.8 Q-4 -13.6 -8 -12Z"/>
      <path d="M-2.4 0 V-4.6 Q0 -6.6 2.4 -4.6 V0Z" fill="#4a2f17"/></symbol>
    <symbol id="sd-speicher" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="12" ry="3" fill="#0002"/>
      <g stroke="#6b4a2b" stroke-width="2" stroke-linecap="round"><path d="M-7 4 V12 M7 4 V12 M0 4 V12"/></g>
      <rect x="-10" y="-6" width="20" height="11" rx="2" fill="#c99a5b" stroke="#8a6038" stroke-width=".8"/><path d="M-13 -5 L0 -16 L13 -5Z" fill="#d6b45a"/><path d="M-13 -5 L0 -16 L0 -5Z" fill="#c4a04a"/>
      <g fill="#f0cf62" stroke="#a7802f" stroke-width=".6"><ellipse cx="-4" cy="0" rx="1.4" ry="2.4" transform="rotate(-20 -4 0)"/><ellipse cx="0" cy="-.6" rx="1.4" ry="2.4"/><ellipse cx="4" cy="0" rx="1.4" ry="2.4" transform="rotate(20 4 0)"/></g></symbol>
    <symbol id="sd-steg" viewBox="-24 -24 48 48"><ellipse cx="0" cy="13" rx="17" ry="3" fill="#2f78a8" opacity=".5"/>
      <g stroke="#5a3a1c" stroke-width="2"><path d="M-12 -2 V11 M-4 -2 V12 M4 -2 V12 M12 -2 V11"/></g>
      <rect x="-15" y="-5" width="30" height="5" rx="1" fill="#a57240"/><g stroke="#6b4a2b" stroke-width=".7"><path d="M-9 -5 v5 M-3 -5 v5 M3 -5 v5 M9 -5 v5"/></g>
      <path d="M-18 7 Q-6 13 10 7 Q-4 9 -18 7Z" fill="#7a5530"/><path d="M-14 8 Q-6 10.5 5 8" stroke="#3d2614" stroke-width="1.4" fill="none"/>
      <path d="M8 -12 L14 8" stroke="#6b4a2b" stroke-width="1.6"/><ellipse cx="7.5" cy="-13" rx="2" ry="3" fill="#a57240"/></symbol>
    <symbol id="sd-raeucher" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="13" ry="3" fill="#0002"/>
      <rect x="-10" y="-3" width="20" height="14" rx="1.5" fill="#7d5a3a"/><path d="M-13 -2 L0 -13 L13 -2Z" fill="#5a3a1c"/>
      <g stroke="#3d2a18" stroke-width=".8"><path d="M-6 1 v3 M0 1 v3 M6 1 v3"/></g>
      <g fill="#b5523f"><ellipse cx="-6" cy="6" rx="2" ry="3"/><ellipse cx="0" cy="6.4" rx="2.2" ry="3.2"/><ellipse cx="6" cy="6" rx="2" ry="3"/></g>
      <g fill="#e8eef0" opacity=".85"><circle cx="2" cy="-15" r="2.4"/><circle cx="5" cy="-19" r="3"/><circle cx="1" cy="-22" r="2.2"/></g></symbol>
    <symbol id="sd-lager" viewBox="-24 -24 48 48"><ellipse cx="0" cy="12" rx="15" ry="3" fill="#0002"/>
      <path d="M-14 -6 L0 -14 L14 -6Z" fill="#8a6038"/><path d="M-12 -6 V11 M12 -6 V11" stroke="#6b4a2b" stroke-width="2.2"/>
      <g fill="#a57240" stroke="#6b4a2b" stroke-width=".7"><circle cx="-7" cy="8" r="3.2"/><circle cx="0" cy="8" r="3.2"/><circle cx="7" cy="8" r="3.2"/>
        <circle cx="-3.5" cy="2.5" r="3.2"/><circle cx="3.5" cy="2.5" r="3.2"/><circle cx="0" cy="-3" r="3.2"/></g>
      <g fill="#e3c08d"><circle cx="-7" cy="8" r="1.3"/><circle cx="0" cy="8" r="1.3"/><circle cx="7" cy="8" r="1.3"/><circle cx="-3.5" cy="2.5" r="1.3"/><circle cx="3.5" cy="2.5" r="1.3"/><circle cx="0" cy="-3" r="1.3"/></g></symbol>
    <symbol id="sd-nebel" viewBox="-24 -24 48 48"><g fill="#d8e2e5" opacity=".13"><circle cx="-7" cy="2" r="7"/><circle cx="3" cy="-2" r="8"/><circle cx="9" cy="5" r="6"/></g></symbol>
    <symbol id="sd-axt" viewBox="-12 -12 24 24"><path d="M-6 8 L5 -5" stroke="#6b4a2b" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M2 -9 Q9 -10 9 -2 L4 -1 Q5 -5 1 -5Z" fill="#cfd6db" stroke="#57606a" stroke-width=".8"/></symbol>
  </defs>`;
  const IKON = {
    holz:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="7" rx="3.5" fill="#a57240"/><ellipse cx="19" cy="12.5" rx="2.6" ry="3.5" fill="#e3c08d" stroke="#8a6038"/><path d="M6 11h8" stroke="#7a5532" stroke-linecap="round"/></svg>',
    wasser:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 C16 9 18 12 18 15 a6 6 0 0 1-12 0 C6 12 8 9 12 3Z" fill="#4aa3d8"/><path d="M9 15 a3 3 0 0 0 3 3" stroke="#e8f6ff" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
    nahrung:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 V8" stroke="#a7802f" stroke-width="1.6"/><g fill="#f0cf62" stroke="#a7802f" stroke-width=".8"><ellipse cx="9.5" cy="9" rx="2" ry="3.2" transform="rotate(-25 9.5 9)"/><ellipse cx="14.5" cy="9" rx="2" ry="3.2" transform="rotate(25 14.5 9)"/><ellipse cx="9.5" cy="14" rx="2" ry="3.2" transform="rotate(-25 9.5 14)"/><ellipse cx="14.5" cy="14" rx="2" ry="3.2" transform="rotate(25 14.5 14)"/><ellipse cx="12" cy="5" rx="1.8" ry="3"/></g></svg>',
    erz:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17 L8 8 L15 6 L20 12 L17 19 L8 20Z" fill="#8d969b"/><g fill="#2fae74"><path d="M9 12l2-2 2 2-2 2Z"/><path d="M14 15l2-2 2 2-2 2Z"/></g></svg>',
    // Drei Metalle, drei Formen (nicht nur Farben): Kupfer als Ochsenhaut-Barren mit vier «Ohren» (so wurde Kupfer in der Bronzezeit gehandelt),
    // Zinn als zwei dünne Stangen, Bronze als runder Gusskuchen
    kupfer:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6 L8 8 Q12 9.5 16 8 L21 6 L19 12 L21 18 L16 16 Q12 14.5 8 16 L3 18 L5 12Z" fill="#cc7a45" stroke="#8a4a22" stroke-width="1" stroke-linejoin="round"/><path d="M8 10 Q12 11.3 16 10" stroke="#eba774" stroke-width="1.3" fill="none" stroke-linecap="round"/></svg>',
    zinn:'<svg viewBox="0 0 24 24" aria-hidden="true"><g stroke="#6e787e" stroke-width="1"><rect x="3" y="7" width="18" height="4" rx="2" fill="#b7c0c6"/><rect x="5" y="13" width="16" height="4" rx="2" fill="#9aa4ab"/></g><path d="M6 8.3 H17" stroke="#e8edf0" stroke-width="1" stroke-linecap="round"/></svg>',
    bronze:'<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="14" rx="9" ry="5" fill="#8c5f22"/><ellipse cx="12" cy="12.5" rx="9" ry="5" fill="#c08a3a" stroke="#8c5f22" stroke-width="1"/><ellipse cx="10" cy="11.3" rx="4" ry="1.6" fill="#e0b46a"/></svg>',
    barren:'<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke-linecap="round"><path d="M4 17 Q12 5 20 17" stroke="#8c5f22" stroke-width="4.2"/><path d="M4 17 Q12 5 20 17" stroke="#d9a650" stroke-width="2"/></g><path d="M3 18 h3 M18 18 h3" stroke="#8c5f22" stroke-width="2.4" stroke-linecap="round"/></svg>',
    bohnerz:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18 Q12 13 21 18 V20 H3Z" fill="#c9a77a"/><g fill="#b0502a" stroke="#6e2a12" stroke-width=".7"><circle cx="8" cy="13" r="2.6"/><circle cx="13" cy="10" r="2.2"/><circle cx="16" cy="15" r="2.4"/><circle cx="11" cy="16" r="1.8"/></g></svg>',
    baumwolle:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22 V13" stroke="#6b4a2b" stroke-width="1.6"/><g fill="#fdfbf5" stroke="#d8d2c2" stroke-width=".8"><circle cx="9" cy="9" r="4"/><circle cx="15" cy="9" r="4"/><circle cx="12" cy="5.5" r="4"/></g><path d="M8 13 L12 11 L16 13" stroke="#5e8f3a" stroke-width="1.4" fill="none"/></svg>',
    garn:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4 H16 L15 7 H9Z M9 17 H15 L16 20 H8Z" fill="#a57240"/><rect x="8.5" y="7" width="7" height="10" rx="1.5" fill="#e9dfc8"/><path d="M8.5 9 L15.5 10 M8.5 11.5 L15.5 12.5 M8.5 14 L15.5 15" stroke="#c9b89a" stroke-width="1"/></svg>',
    franken:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="#e3c25a" stroke="#a8842e" stroke-width="1.4"/><text x="12" y="15.5" text-anchor="middle" font-size="9" font-weight="900" fill="#6b5212" font-family="sans-serif">Fr</text></svg>',
    kohle:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17 L6 11 L11 10 L13 14 L10 18Z" fill="#2b2b2b"/><path d="M11 18 L13 12 L19 11 L21 16 L17 19Z" fill="#3b3b3b"/><path d="M7 7 L11 5 L14 8 L11 10Z" fill="#454545"/><path d="M6 12 L9 11" stroke="#7a7a7a" stroke-width="1"/></svg>',
    eisen:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15 C3 10 8 7 12 8 C17 7 21 10 20 15 C19 19 6 20 4 15Z" fill="#5d6469"/><path d="M7 12 C9 10 14 10 17 12" stroke="#9aa3a8" stroke-width="1.4" fill="none"/><circle cx="9" cy="15" r="1" fill="#3c4246"/><circle cx="15" cy="15" r="1.2" fill="#3c4246"/></svg>',
    winter:'<svg viewBox="0 0 24 24" aria-hidden="true"><g stroke="#9fd8ff" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6"/><path d="M9.3 4.4 12 6.6l2.7-2.2M9.3 19.6 12 17.4l2.7 2.2"/></g></svg>',
    sommer:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="#ffd34d"/><g stroke="#ffd34d" stroke-width="2" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></g></svg>',
    leute:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2" fill="#f5c27a"/><path d="M3.5 20 a5.5 5.5 0 0 1 11 0Z" fill="#b8762f"/><circle cx="16.5" cy="9.5" r="2.6" fill="#f5c27a"/><path d="M12.5 20 a4.5 4.5 0 0 1 8.5 -2 V20Z" fill="#8a6038"/></svg>'
  };
  IKON.eisenerz = IKON.bohnerz;   // Eisenzeit: Eisenerz aus der Grube (rote Bohnerz-Körner)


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
    const schluessel = (heute ? "heute|" : "") + z.typ + JSON.stringify(z.geb) + z.liste.join(",") + "|" + auswahl + "|" + z.epoche + "|" + (wild ? wild.i + wild.art : "")
      + "|" + [...sicht].length + "|" + (z.kunde ? z.kunde.ziel : "") + "|" + JSON.stringify(z.nuss || {}) + "|" + zeiger().felder.join(",") + "|" + Object.keys(z.geb).map(k => fischtAmWasser(+k) ? reuseStand(+k) : "").join("")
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
      html += `<g class="sd-feld${kann ? " kann" : ""}${i === auswahl ? " gewaehlt" : ""}" data-i="${i}" ${pos}>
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
      html += `<polygon class="sd-rand" points="${HEX_OBEN}"/></g>`;
    }
    // Zeiger der Anleitung: blinkender Rand und hüpfender Pfeil über den passenden Feldern
    for (const i of zeiger().felder){   // Wildtiere ohne Pfeil: sie bleiben dafür länger (wildDa)
      const [x, y] = mitte(i), amHaendler = z.haendler?.da && i === haendlerStand(), hoch = amHaendler ? -44 : 0;   // beim Händler über Sprechblase und Wolken
      zeigerHtml += `<g class="sd-zeiger${amHaendler && haendlerNeu() ? " neu" : ""}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" pointer-events="none"><polygon class="sd-zeiger-rand" points="${HEX}" fill="none" stroke="#ffd23f" stroke-width="4"/>
        <g class="sd-zeiger-pfeil"><path transform="translate(0 ${hoch})" d="M-5 -36 h10 v9 h6 l-11 12 l-11 -12 h6z" fill="#ffd23f" stroke="#3a2a00" stroke-width="1.6" stroke-linejoin="round"/></g></g>`;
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
    const stand = neuAktuell() + "|" + z.epoche + "|" + nr + "|" + z.maxLeute + "|" + (id === "axt" && z.holz >= WERTE.axtKosten[1]) + "|" + (id === "bronzeaxt" && z.bronze >= WERTE.bronzeAxt) + "|" + (id === "bronze" ? Math.floor(z.bronzeGesamt) : "") + "|" + (z.barren || 0) + "|" + (id === "barren" && z.bronze >= WERTE.barrenBronze) + "|" + z.name + "|" + (id === "bronze" ? bronzeGrund() : "") + "|" + (id.startsWith("wachsen") ? wachsGrund() + z.leute : "") + "|" + (id.startsWith("wachsen") || id === "bronze" || id === "eisen" ? nebenTipp() : "")
      + "|" + (id === "eisen" ? Math.floor(z.eisenGesamt || 0) + eisenGrund() : "") + "|" + (id === "eisenaxt" && (z.eisen || 0) >= WERTE.eisenAxt)
      + "|" + (id === "verkaufen" ? Math.floor(z.garn || 0) + "/" + Math.floor(z.frankenGesamt || 0) + "/" + Math.floor(z.baumwolle || 0) : "") + "|" + (id === "spinnerei" || id === "dampf" ? istWinter() : "")
      + "|" + (bauKosten(id) && z.holz < bauKosten(id) ? Math.ceil(bauKosten(id) - z.holz) : "") + "|" + nebenTipp() + "|" + JSON.stringify(klappOffen) + "|" + aufOffen;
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
    const tippZeile = () => "";   // Tipps stehen zugeklappt unter der Aufgabe (siehe extra)
    const zielL = id === "wachsen4" ? WERTE.ziel4 : id === "wachsen3" ? WERTE.ziel3 : id === "wachsen2" ? WERTE.ziel2 : WERTE.ziel;
    let text = id.startsWith("wachsen") ? t("schritt." + id, {ziel:zielL, platz:hausPlatz()}) + ` <b>${t("leute-ziel", {n:z.leute, ziel:zielL})}</b>`
      : id === "bronze" ? t("schritt.bronze", {ziel:WERTE.bronzeZiel}) + ` <b>${Math.min(WERTE.bronzeZiel, Math.floor(z.bronzeGesamt))}/${WERTE.bronzeZiel}</b>` + (bronzeGrund() ? `<small class="sd-grund">${bronzeGrund()}</small>` : tippZeile())
      : id === "eisen" ? t("schritt.eisen") + ` <b>${Math.min(WERTE.eisenZiel, Math.floor(z.eisenGesamt || 0))}/${WERTE.eisenZiel}</b>` + (eisenGrund() ? `<small class="sd-grund">${eisenGrund()}</small>` : tippZeile())
      : id === "verkaufen" ? t("schritt.verkaufen", {n:WERTE.garnVerkauf}) + ` <b>${Math.min(WERTE.verkaufZiel, Math.floor(z.frankenGesamt || 0))}/${WERTE.verkaufZiel} ${t("franken-kurz")}</b>` + ((z.baumwolle || 0) < 1 && (z.garn || 0) < WERTE.garnVerkauf ? `<small class="sd-grund">${t("baumwolle-leer")}</small>` : "")
      : t("schritt." + id + (id === "verbessern" && verbessernGeb() === "jaeger" ? "-jaeger" : ""), {bronze:WERTE.barrenBronze, eisen:WERTE.eisenAxt, holz:WERTE.kosten.grube})
        // Bauaufgabe und zu wenig Holz: sagen, wie viel fehlt (und wer helfen kann)
        ;
    const wg = id.startsWith("wachsen") && wachsGrund(), was = wg && wg.replace("grund-", "");   // platz, wasser, nahrung, holz
    const fehlt = wg ? `<span class="sd-fehlt">${t("fehlt")} <span class="sd-preise"><span class="abzeichen">${IKON[was === "platz" ? "leute" : was] || ""}<span>${t("fehlt-" + was)}</span></span></span> <span class="sd-fehlt-tun">${t("fehlt-" + was + "-tun")}</span></span>`
      : bauKosten(id) && z.holz < bauKosten(id) ? `<span class="sd-fehlt">${t("fehlt")} ${kostenText({holz:Math.ceil(bauKosten(id) - z.holz)})}</span>` : "";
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
    text = aufgabeKurz(text);
    const nrZeile = `<b class="sd-auf-nr sd-nr-zeile" title="${nrTitel}">${nrText}</b>`;
    const html = knopf ? `<p>${text}</p>${hatExtra ? extraZeile() : ""}<div class="sd-knopf-zeile">${knopf}${nrZeile}</div>`
      : hatExtra ? `<p>${text}</p>${extraZeile(nrZeile)}` : `<p>${text} ${nrB}</p>`;   // Nummer fliesst wie ein Wort am Textende mit – überdeckt nie Text
    ebene.querySelector(".sd-aufgabe").innerHTML = `<div class="sd-auf">${html}</div>`;
    const ort = ebene.querySelector(".sd-ort");   // kurz in der Leiste («Haselberg · Jungsteinzeit»), ganz als Hinweis
    ort.className = "sd-ort z" + Math.min(4, z.epoche || 1);
    ort.innerHTML = `<b class="sd-dorfname">${dorf()}</b><span class="sd-ort-zeit">${epocheText().split(" · ")[0]}</span>`; ort.title = dorf() + " · " + epocheText();
  }

  // Warum gerade kein Eisen entsteht: Personen, dann Holz für den Köhler, dann Erz
  function eisenGrund(){
    const z = Z(), p = personal();
    for (const g of ["grube", "koehler", "rennofen"]) if (anzahl(g) && ![...p.besetzt].some(i => geb(i) === g)) return t("bronze-grund-person", {geb:t("geb." + g)});
    if (anzahl("koehler") && z.holz <= WERTE.koehlerReserve + 1 && (z.kohle || 0) < WERTE.rennKohle) return t("eisen-grund-holz");
    return "";
  }
  // Warum gerade keine Bronze entsteht (für die Aufgabe «Sammle Bronze»): erst Personen, dann Holz, dann Nahrung für den Händler
  function bronzeGrund(){
    const z = Z(), p = personal();
    for (const g of ["mine", "ofen", "handel"]) if (anzahl(g) && ![...p.besetzt].some(i => geb(i) === g)) return t("bronze-grund-person", {geb:t("geb." + g)});
    if (anzahl("ofen") && z.holz < 1) return t("bronze-grund-holz");
    if (anzahl("handel") && z.zinn < 1 && z.haendler?.da) return t("bronze-grund-haendler");
    if (anzahl("handel") && z.zinn < 1 && z.nahrung < WERTE.haendlerZinn * WERTE.handelNahrung * 1.4) return t("bronze-grund-nahrung");
    return "";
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
      if (g === "holzfaeller" && holzfaellerZiel(i) === undefined) status += pflanzOrt(i) !== undefined ? `<p class="sd-klein">${t("geb.holzfaeller-pflanzt", {s:WERTE.pflanzS})}</p>` : `<p class="sd-warn">${t("geb.kein-wald")}</p>`;
      if (g === "jaeger") status += `<p class="sd-klein">${t("geb.jaeger-wald", {wald:waldUm(i), prozent:Math.round(jagdAnteil(i) * 100)})}</p>`;
      if (g === "lager") status += `<p class="sd-klein">${t("lager-stand", {holz:Math.floor(z.holz), platz:holzPlatz()})}</p>`;
      if (g === "speicher" || g === "raeucher") status += `<p class="sd-klein">${t("vorrat-stand", {n:Math.floor(z.nahrung), schutz:vorratSchutz()})}</p>`;
      const proMin = f => Math.max(1, Math.round(WERTE.verbrauch.feuer * stufe().verbrauch * f * 60));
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
        const wirkung = u.nachbar ? t(z.nachbarGefunden ? "upg-beim-nachbar" : "upg-beim-nachbar-suchen") : fehlt ? t("upg-braucht." + u.braucht) : ["hund", "salz", "niederwald", "wagen", "boot"].includes(u.id) ? t("upg." + u.id + "-wirkung") : e ? t("upg-wirkung", {vorher:gewinn({[e.art]:proMinute(undefined, true)}, "/min"), nachher:gewinn({[e.art]:proMinute(u.id, true)}, "/min")}) : "";
        status += `<div class="sd-upg"><div><b>${t("upg-titel", {name:t("upg." + u.id)})}</b><small>${t("upg." + u.id + "-info")}</small><small class="sd-upg-wirkung">${wirkung}</small></div>
          ${u.nachbar ? "" : `<button type="button" class="sd-knopf" data-sd-tun="upg" data-wert="${u.id}" ${leisten(u.kosten) && !fehlt ? "" : "disabled"}>${kostenText(u.kosten)}</button>`}</div>`;
      }
      if (g === "spinnerei" && p.besetzt.has(i) && !laufendeSpinnereien().includes(i)) status += `<p class="sd-warn">${t(istWinter() && anzahl("wasserrad") && !anzahl("dampf") ? "spinnerei-winter" : "spinnerei-kraft")}</p>`;
      if (g === "spinnerei" && (z.baumwolle || 0) < 1) status += `<p class="sd-warn">${t("baumwolle-leer")}</p>`;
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
        const wozu = rate ? `<span class="sd-wozu sd-rate">${gewinn({[e.art]:rate}, "/min")}</span>` : `<span class="sd-wozu">${t(bach ? "wozu.brunnen-bach" : "wozu." + g)}</span>`;
        return `<button type="button" class="sd-bau z${zeitVon(g)}${ziel.includes(g) ? " sd-zeig" : ""}" data-sd-tun="bauen" data-wert="${g}" ${fehlt > 0 ? "disabled" : ""}>
          ${bauNeu(g) ? `<em class="sd-neu">${t("neu")}</em>` : ""}<svg viewBox="-24 -24 48 48" aria-hidden="true"><use href="#sd-${hausBild(g, amWasser)}" x="-24" y="-24" width="48" height="48"/></svg>
          <b>${t("geb." + hausBild(g, amWasser))}</b>${wozu}${preis({holz:k})}</button>`;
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
    if (stand === panelStand) return;
    panelStand = stand;
    ebene.classList.toggle("sd-gewaehlt", i >= 0);   // Feld gewählt: Aufgabe oben kürzer, damit die Karte sichtbar bleibt
    ebene.querySelector(".sd-panel").innerHTML = html + (i >= 0 ? `<button type="button" class="sd-zu" data-sd-tun="abwaehlen" aria-label="${t("schliessen")}">×</button>` : "");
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
  function meldungZeigen(text, art){
    const m = ebene.querySelector(".sd-meldung");
    m.textContent = text; m.className = "sd-meldung " + art; m.hidden = false; meldungSeit = performance.now();
    if (art === "warn") ton("warn", 1.5);
    clearTimeout(meldungUhr);
    meldungUhr = setTimeout(meldungWeiter, meldeSchlange.length ? meldeMin(text.length) : meldeDauer(text.length));
  }
  function meldungWeiter(){
    const m = ebene.querySelector(".sd-meldung");
    if (meldeSchlange.length){ const [text, art] = meldeSchlange.shift(); meldungZeigen(text, art); }
    else m.hidden = true;
  }
  const meldeLog = [];   // die letzten Meldungen (auch wartende) – für Tests
  // Verlauf: alle Meldungen dieser Sitzung (neueste zuerst, max. 40) – auch die, die in der Warteschlange weggefallen sind
  const verlauf = [];
  // Nur in den Verlauf (und das Test-Log), ohne Meldung auf dem Bildschirm
  function stillMelden(text, art = ""){
    meldeLog.push(text); if (meldeLog.length > 8) meldeLog.shift();
    if (verlauf[0]?.text !== text){ verlauf.unshift({text, art, wann:performance.now()}); if (verlauf.length > 40) verlauf.pop(); verlaufNeu++; verlaufZahl(); }
  }
  function melden(text, art = ""){
    meldeLog.push(text); if (meldeLog.length > 8) meldeLog.shift();
    if (verlauf[0]?.text !== text){ verlauf.unshift({text, art, wann:performance.now()}); if (verlauf.length > 40) verlauf.pop(); verlaufNeu++; verlaufZahl(); }
    const m = ebene.querySelector(".sd-meldung");
    const offen = !m.hidden && performance.now() - meldungSeit < meldeMin(m.textContent.length);
    if (!m.hidden && m.textContent === text) return;
    if (!offen && !meldeSchlange.length){ meldungZeigen(text, art); return; }
    if (meldeSchlange.some(([x]) => x === text)) return;
    if (art === "warn") meldeSchlange.unshift([text, art]); else meldeSchlange.push([text, art]);
    // Voll: die älteste gewöhnliche Meldung fällt weg, nicht die neue (Warnungen bleiben)
    if (meldeSchlange.length > 3){ const alt = meldeSchlange.findIndex(([, a]) => a !== "warn"); meldeSchlange.splice(alt >= 0 ? alt : 0, 1); }
    clearTimeout(meldungUhr);
    meldungUhr = setTimeout(meldungWeiter, Math.max(0, meldeMin(m.textContent.length) - (performance.now() - meldungSeit)));
  }

  // Zahl nur für ungelesene Einträge (seit dem letzten Öffnen); sonst nur das Symbol – keine «Pflicht»-Zahl
  let verlaufNeu = 0;
  function verlaufZahl(){ const b = ebene?.querySelector(".sd-verlauf-zahl"); if (!b) return; const neu = Math.min(verlaufNeu, 40); b.textContent = neu ? String(neu) : ""; b.hidden = !neu; }
  function verlaufZeigen(auf){
    const v = ebene.querySelector(".sd-verlauf");
    if (!auf){ v.hidden = true; return; }
    const jetzt = performance.now(), wann = ms => { const min = Math.floor((jetzt - ms) / 60000); return min < 1 ? t("verlauf-jetzt") : t("verlauf-min", {n:min}); };
    v.innerHTML = `<div class="sd-verlauf-kopf"><h3>${t("verlauf-titel")}</h3><button type="button" class="sd-zu" data-sd-tun="verlauf-zu" aria-label="${t("schliessen")}">×</button></div>`
      + (verlauf.length ? `<ol>${verlauf.map(e => `<li class="${e.art}"><small>${wann(e.wann)}</small>${e.text.replace(/[&<>]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;"})[c])}</li>`).join("")}</ol>`
        : `<p class="sd-klein">${t("verlauf-leer")}</p>`);
    v.hidden = false;
    v.querySelector(".sd-zu").focus({preventScroll:true});
  }

  /* ---------- Handeln ---------- */
  /* ---------- Engpässe: Marke am Zähler statt Meldung ----------
     Rot = passiert gerade (Holz geht verloren, Wasser leer …), gelb = bald (knapp, verdirbt, Winter kommt).
     Antippen → Blase mit Erklärung und Knopf, der direkt zur Lösung führt. Beim ersten Mal öffnet sie sich von selbst. */
  let wunschBau = [], blaseArt = "", blaseUhr = 0;
  const gesehen = new Set();
  const lagerVoll = () => Z().holz >= holzPlatz() - .5;
  // Ohne Wald in Reichweite findet ein Jäger kaum Wild: dann nicht vorschlagen (Kontrolllauf Schwer: 4 Jäger brachten 8/min)
  const nahrungBau = () => ["feld", "jaeger", "stall", "steg"].filter(g => bauListe().includes(g) && (g !== "jaeger" || waldInReichweite()));
  const bauKnopf = (liste, text) => { liste = liste.filter(g => bauListe().includes(g)); if (!liste.length) return null;
    return {tun:"bau-zeigen", wert:liste.join(","), bild:hausBild(liste[0]),
      text:liste.length === 1 ? t("geb." + hausBild(liste[0])) + " " + preis({holz:WERTE.kosten[liste[0]]}) : t("eng.oder", {a:t("geb." + liste[0]), b:t("geb." + liste[1])})}; };
  function engpaesse(){
    const z = Z(), e = {};
    if (besuch || !ebene || aktuellerSchritt() === 0 && !z.gefaellt) return e;
    const wald = {tun:"wald-zeigen", text:t("eng.wald-knopf"), bild:"axt"};
    const nahrung = bauKnopf(nahrungBau(), "eng.nahrung-knopf"), brunnen = bauKnopf(["brunnen"], "eng.brunnen-knopf");
    // Holz
    if (z.holz < 1) e.holz = {stufe:"rot", art:"holz-leer", knopf:wald};
    else if (lagerVoll() && (z.liste.length || anzahl("holzfaeller"))) e.holz = {stufe:"rot", art:"lager", knopf:bauKnopf(["lager"], "eng.lager-knopf"), bild:"lager"};
    // Wasser
    if (z.wasser < 1) e.wasser = {stufe:"rot", art:"wasser-leer", knopf:brunnen, bild:"brunnen"};
    else if (z.wasser < 10) e.wasser = {stufe:"gelb", art:"wasser-knapp", knopf:brunnen, bild:"brunnen"};
    // Nahrung
    if (z.nahrung < 1) e.nahrung = {stufe:"rot", art:"nahrung-leer", knopf:nahrung, bild:"feld"};
    else if (z.nahrung < 10) e.nahrung = {stufe:"gelb", art:"nahrung-knapp", knopf:nahrung, bild:"feld"};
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
      if (x && x.stufe === "rot" && !gesehen.has(x.art) && ebene.querySelector(".sd-blase").hidden && ebene.querySelector(".sd-meldung").hidden){ gesehen.add(x.art); blaseZeigen(k, x); }
    }
    // Problem gelöst → Blase zu
    const b = ebene.querySelector(".sd-blase");
    if (!b.hidden && blaseArt && !Object.values(e).some(x => x.art === blaseArt)) b.hidden = true;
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
    if (was === "blase-zu"){ ebene.querySelector(".sd-blase").hidden = true; return; }
    if (was === "aufgabe-auf"){ aufOffen = true; clearTimeout(aufUhr); aufgabeZeichnen(); return; }
    if (was === "chip"){ blaseZeigen(wert, engpaesse()[wert] || null); return; }
    if (was === "winter-ok"){ if (!ebene.querySelector(".sd-winterkarte input").checked) return; z.winterOk = true; ebene.querySelector(".sd-winterkarte").hidden = true; speichern(); return; }
    if (was === "bau-zeigen"){
      ebene.querySelector(".sd-blase").hidden = true;
      const err = erreicht(), frei = [...err].filter(i => baubar(i, err)).sort((a, b) => abstand(a, START) - abstand(b, START));
      if (!frei.length){ melden(t("lager-kein-platz"), "warn"); return; }
      // Am Bach bauen, wenn ein Steg gewünscht ist und es nur dort geht
      const liste = String(wert).split(","), amBach = i => nachbarn(i).some(j => typ(j) === "b");
      const ort = frei.find(i => liste.some(g => g !== "steg" || amBach(i))) ?? frei[0];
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
      ertragZeigen(auswahl, n, "nahrung"); stillMelden(t("reuse-geleert", {n}), "gut"); ton("nuesse");
      gezeichnet = ""; panelStand = ""; speichern(); alles(); return;
    }
    if (was === "nuesse"){
      if (auswahl < 0 || !sammelbar(auswahl, erreicht()) || !nussBereit(auswahl)) return;
      z.nahrung = Math.min(WERTE.max, z.nahrung + WERTE.nussNahrung);
      ertragZeigen(auswahl, WERTE.nussNahrung, "nahrung");
      (z.nuss ||= {})[auswahl] = Math.ceil(z.zeit + WERTE.nussS);
      melden(t("nuesse-gesammelt", {n:WERTE.nussNahrung}), "gut"); ton("nuesse");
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
      melden(t("abgebaut", {name:t("geb." + g), holz:zurueck}), "gut"); ton("abbauen");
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
      melden(t("barren-getauscht", {n:WERTE.barrenNahrung}), "gut");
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
      melden(t("garn-verkauft", {n:WERTE.garnVerkauf, fr:WERTE.garnVerkauf * WERTE.garnPreis}), "gut"); window.__erzweltErfolgFeier?.verkaufTon?.();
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
  /* ---------- Händler (Matty, 5.12.2026) ----------
     Statt «alle 6 s 1 Zinn» kommt ein Händler sichtbar ins Dorf und wartet am Handelsplatz (Bronze-, Eisenzeit)
     bzw. am Kontor (Industrialisierung), bis man mit ihm verhandelt. Sein Preis schwankt (Weg, Jahreszeit).
     Annehmen, ablehnen oder ein Gegenangebot machen: Ist es zu tief, verliert er eine von drei «Geduld-Wolken»
     und kommt etwas entgegen; ohne Geduld zieht er weiter. Er wartet, bis man ihn antippt.
     Aussehen je Zeitalter: zu Fuss mit Trage → «Karren»: Ochsenkarren mit Scheibenrädern → «Boot»: Einbaum;
     Eisenzeit: Pferdewagen mit Speichenrädern; Industrialisierung: Planwagen mit zwei Pferden, mit Bahnhof ein Zug. */
  const zufallZw = (a, b) => a + Math.random() * (b - a);
  function haendlerArt(){
    const z = Z();
    if (z.epoche >= 4) return anzahl("bahnhof") ? "zug" : "plan";
    if (hat("boot")) return "boot";
    return z.epoche >= 3 ? "pferd" : hat("wagen") ? "ochsen" : "fuss";
  }
  // Stand, an dem der Händler hält: besetzter Handelsplatz (Ep. 2–3) bzw. besetztes Kontor (Ep. 4)
  function haendlerStand(p = personal()){
    const z = Z(), g = z.epoche >= 4 ? "kontor" : z.epoche >= 2 ? "handel" : null;
    if (!g) return -1;
    const i = [...p.besetzt].find(k => geb(k) === g);
    return i === undefined ? -1 : i;
  }
  const haendlerWare = () => Z().epoche >= 4 ? "baumwolle" : "zinn";
  const haendlerZahl = () => Z().epoche >= 4 ? "franken" : "nahrung";
  const haendlerTakt = () => Z().epoche >= 4 ? WERTE.planS : WERTE.haendlerS / mal("boot");
  function haendlerMenge(){
    const z = Z();
    if (z.epoche >= 4) return anzahl("bahnhof") ? WERTE.zugBaumwolle : WERTE.planBaumwolle;
    return hat("wagen") ? WERTE.haendlerZinnWagen : WERTE.haendlerZinn;
  }
  // Kommt gerade ein Händler? Nicht, wenn genug Ware da ist (Eisenzeit: Zinn-Vorrat, Industrie: Baumwolle)
  function haendlerNoetig(){
    const z = Z();
    if (z.epoche >= 4) return (z.baumwolle || 0) < WERTE.baumwolleVoll;
    return !(z.epoche >= 3 && z.zinn >= WERTE.zinnSpaet);
  }
  function haendlerAngebot(){
    const z = Z(), basis = z.epoche >= 4 ? WERTE.baumwollPreis : WERTE.handelNahrung;
    let n = haendlerMenge();
    const faktor = zufallZw(...WERTE.preisSpanne) + (z.epoche < 4 && istWinter() ? .2 : 0);   // im Winter ist Nahrung knapp und mehr wert
    let preis = Math.max(1, Math.round(n * basis * faktor));
    // Industrie: Reicht das Geld nicht für die ganze Lieferung, bringt er weniger (in Zehnern, mindestens 10). Sonst Sackgasse:
    // ohne Baumwolle kein Garn, ohne Garn kein Geld (Testlauf Einfach 6.12.2026: 1 Fr, 7 Garn, 0 Baumwolle)
    if (z.epoche >= 4 && (z.franken || 0) < preis){
      n = Math.max(10, Math.floor((z.franken || 0) / (basis * faktor) / 10) * 10);
      preis = Math.max(1, Math.round(n * basis * faktor));
    }
    const min = Math.max(1, Math.round(preis * zufallZw(...WERTE.minSpanne)));
    const her = z.epoche >= 4 ? 0 : Math.floor(Math.random() * 3);
    return {preis, min, n, geduld:3, gebot:Math.max(1, Math.round(preis * .7)), her, rede:""};
  }
  const haendlerSchritt = () => (Z().haendler?.preis || 0) > 40 ? 5 : 1;
  function haendlerZeit(dt){
    const z = Z(), h = z.haendler || (z.haendler = {uhr:Math.max(0, haendlerTakt() - 6), weg:0, da:false});   // der erste kommt bald
    const stand = haendlerStand();
    if (stand < 0) return;
    if (h.da) return;   // er wartet, bis man ihn antippt
    if (h.weg > 0){
      h.weg -= dt;
      if (h.weg <= 0){
        h.weg = 0; Object.assign(h, haendlerAngebot(), {da:true}); haendlerNeuBis = performance.now() + 6000;
        haendlerAnkunft = {erst:!h.erst, seit:performance.now()}; h.erst = true;   // gemeldet in haendlerBewegen, sobald er am Stand steht
        window.__erzweltErfolgFeier?.verkaufTon?.();
        gezeichnet = ""; panelStand = ""; aufgabeStand = "";
      }
      return;
    }
    if (!haendlerNoetig()) return;
    h.uhr += dt;
    if (h.uhr >= haendlerTakt()){ h.uhr = 0; h.weg = WERTE.haendlerWeg; h.art = haendlerArt(); gezeichnet = ""; }
  }
  function haendlerFort(textKey){
    const z = Z(), h = z.haendler;
    Object.assign(h, {da:false, weg:0, uhr:0, rede:""});
    if (textKey) stillMelden(t(textKey), "");
    gezeichnet = ""; panelStand = ""; aufgabeStand = ""; speichern(); alles();
  }
  function haendlerHandel(preis){
    const z = Z(), h = z.haendler, zahl = haendlerZahl(), ware = haendlerWare();
    if ((z[zahl] || 0) < preis) return;
    z[zahl] -= preis; z[ware] = Math.min(WERTE.max, (z[ware] || 0) + h.n);
    const stand = haendlerStand();
    if (stand >= 0) ertragZeigen(stand, h.n, ware);
    window.__erzweltErfolgFeier?.verkaufTon?.();
    const text = t("haendler.handel", {n:h.n, ware:t("haendler.ware." + ware), preis, zahl:t("haendler.zahl." + zahl)});
    Object.assign(h, {da:false, weg:0, uhr:0, rede:""});
    stillMelden(text, "gut");
    gezeichnet = ""; panelStand = ""; aufgabeStand = ""; speichern(); alles();
  }
  function haendlerTun(was){
    const z = Z(), h = z.haendler;
    if (!h || !h.da) return;
    const zahl = haendlerZahl(), hab = Math.floor(z[zahl] || 0);
    if (was === "haendler-ja"){ haendlerHandel(h.preis); return; }
    if (was === "haendler-nein"){ haendlerFort("haendler.weg-nein"); return; }
    if (was === "haendler-minus" || was === "haendler-plus"){
      const s = haendlerSchritt();
      h.gebot = Math.max(1, Math.min(h.preis - 1, h.gebot + (was === "haendler-plus" ? s : -s)));
      panelStand = ""; alles(); return;
    }
    if (was === "haendler-bieten"){
      if (h.gebot > hab || h.gebot >= h.preis) return;
      if (h.gebot >= h.min){ haendlerHandel(h.gebot); return; }
      h.geduld--;
      if (h.geduld <= 0){ haendlerFort("haendler.weg-geduld"); return; }
      h.rede = h.gebot >= h.min * .85 ? "haendler.fast" : "haendler.zu-wenig";
      h.preis = Math.max(h.min, Math.round(h.preis - (h.preis - h.gebot) * .3));   // er kommt etwas entgegen
      h.gebot = Math.min(h.gebot, h.preis - 1);
      gezeichnet = ""; panelStand = ""; speichern(); alles();
    }
  }
  function haendlerBlock(){
    const z = Z(), h = z.haendler, ware = haendlerWare(), zahl = haendlerZahl(), hab = Math.floor(z[zahl] || 0);
    const her = ware === "zinn" ? t("haendler.her." + h.her) : t("haendler.her.baumwolle");
    const wolken = [0, 1, 2].map(k => `<svg class="sd-hd-wolke${k < h.geduld ? "" : " aus"}" viewBox="0 0 24 16" aria-hidden="true"><use href="#sd-hd-wolke" width="24" height="16"/></svg>`).join("");
    // Seine Antwort steht unter den Knöpfen, damit beim nächsten Tippen nichts verrutscht
    return `<div class="sd-handel-box">
      <div class="sd-hd-kopf"><b>${t("haendler.art." + haendlerArt())}</b><span class="sd-hd-geduld" role="img" aria-label="${t("haendler.geduld", {n:h.geduld})}">${wolken}</span></div>
      <p class="sd-hd-rede">${t("haendler.angebot", {n:h.n, ware:t("haendler.ware." + ware), her, preis:h.preis, zahl:t("haendler.zahl." + zahl)})}</p>
      <button type="button" class="sd-knopf" data-sd-tun="haendler-ja" ${hab >= h.preis ? "" : "disabled"}>${t("haendler.ja")} ${tausch({[zahl]:h.preis}, {[ware]:h.n})}</button>
      <div class="sd-hd-gegen"><small>${t("haendler.gegen")}</small>
        <button type="button" class="sd-knopf zweit sd-hd-pm" data-sd-tun="haendler-minus" aria-label="${t("haendler.weniger")}" ${h.gebot <= 1 ? "disabled" : ""}>−</button>
        <b>${h.gebot} ${t("haendler.zahl." + zahl)}</b>
        <button type="button" class="sd-knopf zweit sd-hd-pm" data-sd-tun="haendler-plus" aria-label="${t("haendler.mehr")}" ${h.gebot >= h.preis - 1 ? "disabled" : ""}>+</button>
        <button type="button" class="sd-knopf" data-sd-tun="haendler-bieten" ${h.gebot <= hab && h.gebot < h.preis ? "" : "disabled"}>${t("haendler.bieten")}</button></div>
      ${h.rede ? `<p class="sd-hd-antwort">${t(h.rede)}</p>` : ""}
      ${hab < h.gebot ? `<p class="sd-warn">${t("haendler.zu-wenig-vorrat", {zahl:t("haendler.zahl." + zahl)})}</p>` : ""}
      <button type="button" class="sd-knopf zweit" data-sd-tun="haendler-nein">${t("haendler.nein")}</button>
      <small class="sd-hd-info">${t("haendler.info")}</small></div>`;
  }
  // 2D-Karte: Händler läuft vom Rand zum Stand; dort Sprechblase mit «…» und drei Geduld-Wolken
  function haendlerOrt(){
    const h = Z().haendler, stand = haendlerStand();
    const [x1, y1] = mitte(stand), ziel = [x1 + 16, y1 + 4];
    if (h.da) return `transform:translate(${ziel[0].toFixed(1)}px,${ziel[1].toFixed(1)}px)`;
    const a = 1 - Math.max(0, Math.min(1, h.weg / WERTE.haendlerWeg)), x0 = x1 - W3 * 4, y0 = y1 + R * 1.5;
    return `transform:translate(${(x0 + (ziel[0] - x0) * a).toFixed(1)}px,${(y0 + (ziel[1] - y0) * a).toFixed(1)}px)`;
  }
  function haendlerMarke(){
    const z = Z(), h = z.haendler;
    if (!h || (!h.da && !(h.weg > 0)) || haendlerStand() < 0) return "";
    const art = h.art || haendlerArt();
    const blase = h.da ? `<g class="sd-hd-blase" transform="translate(0 -30)"><path d="M-17 -11 h34 a6 6 0 0 1 6 6 v8 a6 6 0 0 1 -6 6 h-12 l-5 6 l-5 -6 h-12 a6 6 0 0 1 -6 -6 v-8 a6 6 0 0 1 6 -6z" fill="#fffdf5" stroke="#3a2a00" stroke-width="1.6"/>
        <g fill="#3a2a00"><circle cx="-7" cy="-1" r="2"/><circle cx="0" cy="-1" r="2"/><circle cx="7" cy="-1" r="2"/></g>
        ${[0, 1, 2].map(k => `<use href="#sd-hd-wolke" class="sd-hd-wolke${k < h.geduld ? "" : " aus"}" x="${-23 + k * 16}" y="-26" width="14" height="10"/>`).join("")}</g>` : "";
    return `<g class="sd-haendler-marke${h.da ? " da" : ""}" style="${haendlerOrt()}" pointer-events="none"><use href="#sd-hd-${art}" x="-15" y="-15" width="30" height="30"/>${blase}</g>`;
  }
  // Meldung «angekommen» erst, wenn er am Stand steht: In 3D läuft er noch ein paar Felder (Matty, 6.12.2026).
  // Spätestens nach 20 s melden (falls 3D ihn nicht hinbringt).
  let haendlerAnkunft = null;
  function haendlerBewegen(){
    const z = Z(), h = z?.haendler, m = h && h.weg > 0 && ebene.querySelector(".sd-haendler-marke");
    if (m) m.setAttribute("style", haendlerOrt());
    if (!haendlerAnkunft) return;
    if (!h?.da){ haendlerAnkunft = null; return; }
    const mit3d = document.getElementById("siedlung")?.classList.contains("mit-3d"), d3 = window.__erzweltDorf3d;
    if (mit3d && d3?.haendlerAmStand && !d3.haendlerAmStand() && performance.now() - haendlerAnkunft.seit < 20000) return;
    if (haendlerAnkunft.erst) melden(t(z.epoche >= 4 ? "haendler.erst-4" : "haendler.erst"), "gut");
    else stillMelden(t("haendler.da", {titel:t("haendler.art." + haendlerArt())}), "");
    haendlerAnkunft = null;
  }
  // Kontor (Industrialisierung): verkauft Garn, kauft Kohle (mit Bahnhof und Dampfmaschine), Nahrung und Holz; Baumwolle bringt der Händler
  let kontorUhr = 0;
  function frankenDazu(n){ const z = Z(); z.franken = (z.franken || 0) + n; z.frankenGesamt = (z.frankenGesamt || 0) + n; }
  function kontorZeit(dt){
    const z = Z();
    kontorUhr += dt * (anzahl("bahnhof") ? 2 : 1);
    if (kontorUhr < WERTE.kontorS) return;
    kontorUhr = Math.min(kontorUhr - WERTE.kontorS, WERTE.kontorS);
    // Garn ab 10 verkaufen. Ist keine Baumwolle mehr da, auch den Rest: sonst fehlt das Geld für die nächste Lieferung
    const keineBw = (z.baumwolle || 0) < 1;
    if ((z.garn || 0) >= WERTE.garnVerkauf || (keineBw && (z.garn || 0) >= 1)){ const n = Math.floor(z.garn); z.garn -= n; frankenDazu(n * WERTE.garnPreis); }
    // Wenig Baumwolle: für Kohle und Holz nur ausgeben, was über dem Preis von 10 Baumwolle liegt (Nahrung geht vor)
    const reserve = (z.baumwolle || 0) < 10 ? Math.ceil(10 * WERTE.baumwollPreis * WERTE.preisSpanne[1]) : 0;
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
  // Holzfäller: Reichweite 2, nächstes Waldfeld zuerst (angefangene bevorzugt)
  const pflanzUhr = {};
  const holzfaellerZiel = i => [...Array(N).keys()].filter(j => "wd".includes(typ(j)) && !Z().liste.includes(j) && abstand(i, j) <= 2)
    .sort((a, b) => abstand(i, a) - abstand(i, b) || (Z().arbeit[b] || 0) - (Z().arbeit[a] || 0) || a - b)[0];
  // Wo er pflanzen kann: leere Lichtung direkt daneben, nicht auf einem Feld, auf das die Aufgabe gerade zeigt
  // Holzfäller pflanzt neben sich; ist dort alles bebaut, auch ein Feld weiter (Kontrolllauf Schwer: mitten im Dorf
  // pflanzte er nie, «Kein Wald» blieb stehen)
  const pflanzOrt = i => {
    const frei = j => typ(j) === "l" && !geb(j) && !Z().liste.includes(j) && !zeiger().felder.includes(j);
    const nah = nachbarn(i).filter(frei).sort((a, b) => a - b);
    if (nah.length) return nah[0];
    return [...new Set(nachbarn(i).flatMap(j => nachbarn(j)))].filter(j => j !== i && frei(j)).sort((a, b) => a - b)[0];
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
    melden(t(hund ? "wild-hund" : "wild-erlegt", {tier:t("wild." + art), n}), "gut");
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
        // Fällt Wald bis 2 Felder weit (nächster zuerst); ist keiner mehr da, pflanzt er junge Bäume auf leere Lichtungen daneben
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
    for (const g of ["feld", "stall"]){ const i = frei()[0]; if (i !== undefined) z.geb[i] = g; }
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
  /* ---------- Bilder der Zeitsprünge (eigene SVG) ---------- */
  const ZS_BILD = {
    // Steinzeit → Bronzezeit: Berg mit grünem Erz, Schmelzofen mit Glut, Kupfer + Zinn = Bronze
    bronzezeit:`<svg class="sd-zs-bild" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${t("zs-bild.bronzezeit")}">
      <defs><linearGradient id="zs1-himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fbfd3"/><stop offset=".75" stop-color="#f3d9a6"/></linearGradient>
        <radialGradient id="zs1-glut" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe27a"/><stop offset=".55" stop-color="#ff8a2e"/><stop offset="1" stop-color="#ff8a2e" stop-opacity="0"/></radialGradient>
        <linearGradient id="zs1-bronze" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0b46a"/><stop offset=".5" stop-color="#c9823e"/><stop offset="1" stop-color="#8f5524"/></linearGradient></defs>
      <rect width="320" height="160" fill="url(#zs1-himmel)"/>
      <circle cx="262" cy="46" r="17" fill="#ffe7a8"/><circle cx="262" cy="46" r="26" fill="#ffe7a8" opacity=".35"/>
      <path d="M0 92 L48 44 L82 74 L122 30 L168 82 L206 52 L250 92Z" fill="#8d969b"/>
      <path d="M48 44 L60 56 L52 58 L42 52Z M122 30 L136 46 L126 48 L112 42Z" fill="#f6f9fb"/>
      <path d="M150 92 L214 34 L286 92Z" fill="#7d868b"/><path d="M214 34 L228 48 L216 50 L202 46Z" fill="#f6f9fb"/>
      <g fill="#2fae74" stroke="#0d4a2c" stroke-width="1"><path d="M232 74 l6 -9 l6 9 l-6 6Z"/><path d="M246 80 l4 -7 l5 7 l-5 5Z"/><path d="M222 82 l4 -6 l4 6 l-4 4Z"/></g>
      <path d="M0 96 Q80 80 160 92 T320 90 V160 H0Z" fill="#86b552"/>
      <path d="M0 118 Q90 104 180 116 T320 112 V160 H0Z" fill="#c9ab6e"/>
      <g transform="translate(36 70)"><path d="M0 34 V16 L22 2 L44 16 V34Z" fill="#b98557"/><path d="M-6 18 L22 -2 L50 18 L44 20 L22 5 L0 20Z" fill="#d4a64a"/><rect x="17" y="21" width="10" height="13" fill="#3d2614"/></g>
      <g class="sd-zs-rauch" fill="#eef2f4"><circle cx="152" cy="40" r="6"/><circle cx="158" cy="30" r="8" opacity=".8"/><circle cx="150" cy="18" r="9" opacity=".55"/></g>
      <g transform="translate(130 56)">
        <circle class="sd-zs-flamme" cx="22" cy="2" r="16" fill="url(#zs1-glut)"/>
        <path d="M6 58 L10 6 H34 L38 58Z" fill="#b5683a"/><path d="M8 8 H36" stroke="#8a4a24" stroke-width="4"/>
        <path d="M14 56 a8 8 0 0 1 16 0Z" fill="#ffb347"/>
        <ellipse cx="-10" cy="52" rx="12" ry="6" fill="#a86b3c"/><path d="M0 51 H10" stroke="#8a4a24" stroke-width="3"/>
      </g>
      <g transform="translate(30 128)" font-family="inherit" font-weight="800" font-size="10" fill="#3d2a00">
        <rect x="0" y="0" width="40" height="16" rx="3" fill="#cc7a45"/><path d="M4 3 H36" stroke="#f0a676" stroke-width="2"/>
        <text x="20" y="28" text-anchor="middle">Kupfer</text>
        <text x="58" y="13" text-anchor="middle" font-size="16">+</text>
        <rect x="74" y="0" width="40" height="16" rx="3" fill="#aeb6bb"/><path d="M78 3 H110" stroke="#e3e9ec" stroke-width="2"/>
        <text x="94" y="28" text-anchor="middle">Zinn</text>
        <text x="132" y="13" text-anchor="middle" font-size="16">=</text>
      </g>
      <g transform="translate(184 104)" class="sd-zs-glanz">
        <path d="M6 30 L40 0 L48 8 L14 38Z" fill="#7a5530"/>
        <path d="M30 -8 C46 -10 58 0 56 16 C52 10 44 8 38 10 Z" fill="url(#zs1-bronze)" stroke="#6b3f18" stroke-width="1.2"/>
        <text x="30" y="52" text-anchor="middle" font-family="inherit" font-weight="800" font-size="10" fill="#3d2a00">Bronze</text>
      </g>
    </svg>`,
    // Industrialisierung → Gegenwart: Dorf, Zeitlinie über 170 Jahre, Stadt mit Fabrik und Smartphone
    // Bronzezeit → Eisenzeit: Keltendorf am Waldrand, rauchender Kohlenmeiler, Rennofen mit Glut, Amboss; Erz + Holzkohle = Eisen
    eisenzeit:`<svg class="sd-zs-bild" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${t("zs-bild.eisenzeit")}">
      <defs><linearGradient id="zs3-himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fc3d1"/><stop offset=".8" stop-color="#efe0bd"/></linearGradient>
        <radialGradient id="zs3-glut" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe27a"/><stop offset=".55" stop-color="#ff7a2e"/><stop offset="1" stop-color="#ff7a2e" stop-opacity="0"/></radialGradient></defs>
      <rect width="320" height="160" fill="url(#zs3-himmel)"/>
      <path d="M0 86 L40 52 L76 78 L120 44 L160 80 L210 50 L262 84 L320 60 V100 H0Z" fill="#8d969b"/>
      <path d="M40 52 L50 62 L42 64 L32 58Z M120 44 L132 56 L122 58 L110 52Z M210 50 L222 62 L212 64 L200 58Z" fill="#f6f9fb"/>
      <g fill="#3f7a3a"><path d="M0 96 L8 74 L16 96Z"/><path d="M12 98 L22 70 L32 98Z"/><path d="M28 98 L36 78 L44 98Z"/><path d="M284 98 L294 72 L304 98Z"/><path d="M300 98 L310 76 L320 98Z"/></g>
      <path d="M0 98 Q80 86 160 96 T320 94 V160 H0Z" fill="#86b552"/>
      <path d="M0 122 Q90 108 180 120 T320 116 V160 H0Z" fill="#c9ab6e"/>
      <!-- Pfostenhaus -->
      <g transform="translate(22 78)"><path d="M2 40 V18 H50 V40Z" fill="#d8c29a"/><path d="M2 18 V40 M14 18 V40 M38 18 V40 M50 18 V40" stroke="#7a5532" stroke-width="2"/>
        <path d="M-6 21 L26 -8 L58 21 L52 22 L26 -1 L0 22Z" fill="#d4a64a"/><rect x="21" y="26" width="10" height="14" fill="#3d2614"/></g>
      <!-- Kohlenmeiler -->
      <g transform="translate(118 96)"><path d="M0 18 Q0 -4 26 -6 Q52 -4 52 18Z" fill="#5a4330"/><path d="M8 10 l6 -4 l6 4Z M30 4 l6 -4 l6 4Z" fill="#5e8f3a"/>
        <g class="sd-zs-rauch" fill="#eef2f4"><circle cx="26" cy="-12" r="5"/><circle cx="30" cy="-22" r="7" opacity=".8"/><circle cx="25" cy="-34" r="8" opacity=".55"/></g></g>
      <!-- Rennofen mit Glut und Luppe -->
      <g transform="translate(196 62)"><circle class="sd-zs-flamme" cx="14" cy="0" r="12" fill="url(#zs3-glut)"/>
        <path d="M2 60 L6 4 H22 L26 60Z" fill="#b5683a"/><path d="M5 18 H23 M4 32 H24 M3 46 H25" stroke="#8a4a24" stroke-width="2"/>
        <path d="M9 60 V52 Q14 48 19 52 V60Z" fill="#ffb347"/><ellipse cx="40" cy="58" rx="9" ry="5" fill="#5d6469"/></g>
      <!-- Amboss mit Axt -->
      <g transform="translate(262 112)"><rect x="0" y="0" width="16" height="12" fill="#7a5532"/><path d="M-6 -6 H22 L18 0 H-2Z" fill="#3c4246"/><path d="M4 -12 L14 -8" stroke="#3c4246" stroke-width="4"/></g>
      <g transform="translate(24 128)" font-family="inherit" font-weight="800" font-size="10" fill="#3d2a00">
        <g fill="#b0502a"><circle cx="8" cy="8" r="5"/><circle cx="18" cy="6" r="4"/><circle cx="28" cy="9" r="5"/></g>
        <text x="18" y="27" text-anchor="middle">Bohnerz</text>
        <text x="50" y="13" text-anchor="middle" font-size="16">+</text>
        <g fill="#2b2b2b"><path d="M64 14 L68 4 L76 3 L79 10 L74 15Z"/><path d="M78 15 L80 6 L88 5 L90 12 L85 16Z"/></g>
        <text x="77" y="27" text-anchor="middle">Holzkohle</text>
        <text x="108" y="13" text-anchor="middle" font-size="16">=</text>
        <path d="M120 14 C118 6 128 2 134 4 C142 3 146 8 144 14 C142 19 122 19 120 14Z" fill="#5d6469"/>
        <text x="132" y="27" text-anchor="middle">Eisen</text>
      </g>
    </svg>`,
    // Eisenzeit → Industrialisierung: Spinnerei am Bach mit Wasserrad, Bahn mit Dampflok, Baumwolle von weit her
    industrie:`<svg class="sd-zs-bild" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${t("zs-bild.industrie")}">
      <defs><linearGradient id="zs4-himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9c4cf"/><stop offset=".8" stop-color="#ece3cf"/></linearGradient></defs>
      <rect width="320" height="160" fill="url(#zs4-himmel)"/>
      <path d="M0 82 L50 46 L90 70 L140 38 L190 72 L240 44 L320 78 V100 H0Z" fill="#8d969b"/>
      <path d="M50 46 L60 56 L52 58 L42 52Z M140 38 L152 50 L142 52 L130 46Z M240 44 L252 56 L242 58 L230 52Z" fill="#f6f9fb"/>
      <path d="M0 96 Q80 84 160 94 T320 92 V160 H0Z" fill="#86b552"/>
      <path d="M0 118 Q60 110 110 122 Q150 132 200 118 V160 H0Z" fill="#5aa9d9"/>
      <!-- Spinnerei mit Kamin und Wasserrad -->
      <g transform="translate(40 58)"><path d="M0 54 V14 H84 V54Z" fill="#d9cdb4"/><path d="M-4 15 L42 -4 L88 15Z" fill="#8f4a36"/>
        <g fill="#46606b">${[6, 20, 34, 48, 62].map(x => `<rect x="${x}" y="20" width="9" height="9"/><rect x="${x}" y="36" width="9" height="9"/>`).join("")}</g>
        <rect x="88" y="-22" width="9" height="76" fill="#9c5a42"/><g class="sd-zs-rauch" fill="#d0d6da"><circle cx="93" cy="-28" r="6"/><circle cx="98" cy="-38" r="8" opacity=".8"/><circle cx="94" cy="-50" r="9" opacity=".55"/></g>
        <circle cx="-8" cy="46" r="17" fill="none" stroke="#7a5532" stroke-width="4"/><circle cx="-8" cy="46" r="4" fill="#5a3a1c"/>
        ${[0, 1, 2, 3, 4, 5].map(k => `<path d="M-8 46 L${(-8 + 17 * Math.cos(k * Math.PI / 3)).toFixed(1)} ${(46 + 17 * Math.sin(k * Math.PI / 3)).toFixed(1)}" stroke="#7a5532" stroke-width="2.4"/>`).join("")}</g>
      <!-- Bahn -->
      <path d="M150 112 H320 M150 116 H320" stroke="#5d6469" stroke-width="2"/>
      <g transform="translate(206 84)"><rect x="0" y="10" width="34" height="18" rx="3" fill="#3b3f46"/><rect x="28" y="0" width="16" height="28" rx="2" fill="#5d6469"/><rect x="6" y="0" width="7" height="11" fill="#3b3f46"/>
        <circle cx="10" cy="30" r="5" fill="#c9473f"/><circle cx="30" cy="30" r="5" fill="#c9473f"/><g class="sd-zs-rauch" fill="#eef2f4"><circle cx="9" cy="-6" r="5"/><circle cx="2" cy="-12" r="6" opacity=".75"/></g>
        <rect x="46" y="14" width="30" height="14" rx="2" fill="#7a5532"/><g fill="#f4efe2"><circle cx="54" cy="12" r="5"/><circle cx="64" cy="11" r="5"/><circle cx="72" cy="13" r="4"/></g><circle cx="52" cy="30" r="4" fill="#3b3f46"/><circle cx="70" cy="30" r="4" fill="#3b3f46"/></g>
      <g transform="translate(176 134)" font-family="inherit" font-weight="800" font-size="10" fill="#3d2a00">
        <g fill="#fdfbf5" stroke="#c9b89a"><circle cx="8" cy="8" r="5"/><circle cx="16" cy="6" r="5"/><circle cx="12" cy="12" r="4"/></g>
        <text x="12" y="25" text-anchor="middle">Baumwolle</text>
        <text x="44" y="13" text-anchor="middle" font-size="16">→</text>
        <rect x="60" y="1" width="12" height="16" rx="2" fill="#e9dfc8" stroke="#a57240"/>
        <text x="66" y="25" text-anchor="middle">Garn</text>
        <text x="94" y="13" text-anchor="middle" font-size="16">→</text>
        <circle cx="116" cy="9" r="8" fill="#e3c25a" stroke="#a8842e"/>
        <text x="116" y="25" text-anchor="middle">Franken</text>
      </g>
    </svg>`,
    gegenwart:`<svg class="sd-zs-bild" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${t("zs-bild.gegenwart")}">
      <defs><linearGradient id="zs2-himmel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f3d9a6"/><stop offset=".55" stop-color="#b9d3dc"/><stop offset="1" stop-color="#7fb2cf"/></linearGradient>
        <linearGradient id="zs2-schirm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f6f9a"/><stop offset="1" stop-color="#0b3648"/></linearGradient></defs>
      <rect width="320" height="160" fill="url(#zs2-himmel)"/>
      <path d="M0 112 Q70 100 140 110 T320 104 V160 H0Z" fill="#86b552"/>
      <path d="M180 108 Q250 100 320 104 V160 H180Z" fill="#9aa3a8" opacity=".55"/>
      <g transform="translate(14 76)">
        <g><path d="M0 34 V18 L18 6 L36 18 V34Z" fill="#b98557"/><path d="M-5 20 L18 2 L41 20 L36 22 L18 9 L0 22Z" fill="#d4a64a"/><rect x="14" y="23" width="8" height="11" fill="#3d2614"/></g>
        <g transform="translate(40 10) scale(.8)"><path d="M0 34 V18 L18 6 L36 18 V34Z" fill="#9c6b3e"/><path d="M-5 20 L18 2 L41 20 L36 22 L18 9 L0 22Z" fill="#d4a64a"/></g>
        <path d="M70 34 a10 10 0 0 1 20 -2 L86 34Z" fill="#b5683a"/>
        <g class="sd-zs-rauch" fill="#eef2f4"><circle cx="80" cy="18" r="4"/><circle cx="84" cy="9" r="5" opacity=".7"/></g>
      </g>
      <path d="M58 132 C110 124 130 144 176 134 S236 124 262 130" fill="none" stroke="#fffaf0" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>
      <g fill="#3d2a00" font-family="inherit" font-weight="800" font-size="10" text-anchor="middle">
        <circle cx="58" cy="132" r="5" fill="#cc7a45"/><text x="58" y="150">um 1850</text>
        <circle cx="262" cy="130" r="5" fill="#1a8dc3"/><text x="262" y="150">heute</text>
      </g>
      <g transform="translate(150 34)" fill="#5f7480">
        <rect x="0" y="40" width="22" height="46"/><rect x="26" y="20" width="26" height="66" fill="#4d6470"/><rect x="56" y="34" width="20" height="52"/>
        <rect x="80" y="50" width="34" height="36" fill="#6f777c"/><rect x="88" y="26" width="7" height="26" fill="#6f777c"/><rect x="100" y="32" width="6" height="20" fill="#6f777c"/>
        <g fill="#ffe7a8"><rect x="4" y="46" width="4" height="4"/><rect x="12" y="56" width="4" height="4"/><rect x="31" y="26" width="4" height="4"/><rect x="41" y="38" width="4" height="4"/><rect x="31" y="52" width="4" height="4"/><rect x="60" y="42" width="4" height="4"/><rect x="66" y="60" width="4" height="4"/></g>
        <g class="sd-zs-rauch" fill="#dfe6ea"><circle cx="92" cy="18" r="5"/><circle cx="97" cy="8" r="7" opacity=".7"/></g>
      </g>
      <g transform="translate(272 54)" class="sd-zs-glanz">
        <rect x="0" y="0" width="38" height="70" rx="7" fill="#192f36"/><rect x="3" y="6" width="32" height="56" rx="3" fill="url(#zs2-schirm)"/>
        <circle cx="12" cy="18" r="4.5" fill="#cc7a45"/><circle cx="26" cy="18" r="4.5" fill="#aeb6bb"/><circle cx="12" cy="32" r="4.5" fill="#d9dfe3"/><circle cx="26" cy="32" r="4.5" fill="#f5b73d"/><circle cx="12" cy="46" r="4.5" fill="#2fae74"/><circle cx="26" cy="46" r="4.5" fill="#8a6fd1"/>
        <rect x="14" y="64" width="10" height="2" rx="1" fill="#5f7480"/>
      </g>
      <text x="160" y="154" text-anchor="middle" font-family="inherit" font-weight="800" font-size="11" fill="#fffaf0" stroke="#3d2a00" stroke-width="3" paint-order="stroke">170 Jahre</text>
    </svg>`
  };
  /* ---------- Zeitreise: Zeitstrahl mit hochzählender Jahreszahl vor der Zeitsprung-Karte ----------
     Jahre negativ = v. Chr. Meilensteine (Schweiz/Europa): Ötzi um 3300 v. Chr., ältestes Rad (Laibacher Moor) um 3100 v. Chr.,
     Bronze ab etwa 2200 v. Chr.; Eisen ab etwa 800 v. Chr., Römer in den Alpen 15 v. Chr., Buchdruck um 1450,
     Dampfmaschine 1769 (James Watt), Smartphones mit Touchscreen ab 2007. */
  const ZR_IKON = {
    bahn:`<rect x="3" y="8" width="12" height="8" rx="1.5" fill="#3b3f46"/><rect x="13" y="5" width="6" height="11" rx="1" fill="#5d6469"/><rect x="5" y="4" width="3" height="5" fill="#3b3f46"/><circle cx="7" cy="18" r="2.4" fill="#c9473f"/><circle cx="15" cy="18" r="2.4" fill="#c9473f"/><path d="M1 21 H23" stroke="#7a5532" stroke-width="1.6"/><circle cx="6.5" cy="2.5" r="1.6" fill="#dfe6ea"/>`,
    rakete:`<path d="M12 2 C16 6 16 13 14 17 H10 C8 13 8 6 12 2Z" fill="#e8edf0"/><circle cx="12" cy="9" r="1.8" fill="#1f8ac0"/><path d="M10 15 L7 19 L10 18Z M14 15 L17 19 L14 18Z" fill="#c9473f"/><path d="M11 18 L12 22 L13 18Z" fill="#ff9f3a"/>`,
    salz:`<path d="M6 9 C6 6 18 6 18 9 L19 19 C19 21 5 21 5 19Z" fill="#c9a77a"/><path d="M7 9 C9 11 15 11 17 9" stroke="#8a6a44" stroke-width="1.4" fill="none"/><g fill="#fff"><circle cx="9" cy="6" r="1.4"/><circle cx="12" cy="5" r="1.6"/><circle cx="15" cy="6" r="1.3"/></g>`,
    kelten:`<path d="M4 20 V12 L12 4 L20 12 V20Z" fill="#9c7a52"/><path d="M2 13 L12 3 L22 13 L19 14 L12 7 L5 14Z" fill="#c9a24a"/><rect x="10" y="14" width="4" height="6" fill="#3d2614"/><circle cx="12" cy="10" r="1.6" fill="#ffd23f"/>`,
    beil:`<path d="M5 19 L15 7" stroke="#7a5530" stroke-width="2.6" stroke-linecap="round"/><path d="M12 3 L20 7 L17 12 L10 8Z" fill="#9aa3a8"/>`,
    rad:`<circle cx="12" cy="12" r="8" fill="none" stroke="#9c6b3e" stroke-width="2.6"/><circle cx="12" cy="12" r="2.4" fill="#9c6b3e"/><path d="M12 4 V20 M4 12 H20" stroke="#9c6b3e" stroke-width="1.6"/>`,
    bronze:`<path d="M5 19 L14 8" stroke="#7a5530" stroke-width="2.6" stroke-linecap="round"/><path d="M11 3 C18 2 22 7 21 13 C19 10 16 9 14 10Z" fill="#d08a3e"/>`,
    eisen:`<path d="M5 19 L14 8" stroke="#5a3a1c" stroke-width="2.6" stroke-linecap="round"/><path d="M11 3 C18 2 22 7 21 13 C19 10 16 9 14 10Z" fill="#6f777c"/>`,
    roemer:`<path d="M5 15 C5 8 9 5 12 5 C15 5 19 8 19 15Z" fill="#c9a24a"/><path d="M12 2 C15 2 17 4 17 6 H7 C7 4 9 2 12 2Z" fill="#c9473f"/><rect x="5" y="15" width="14" height="3" rx="1" fill="#8a6a2a"/>`,
    buch:`<path d="M3 6 C7 4 10 5 12 7 C14 5 17 4 21 6 V19 C17 17 14 18 12 20 C10 18 7 17 3 19Z" fill="#e8e1cf" stroke="#7a6a55" stroke-width="1.4"/><path d="M12 7 V20" stroke="#7a6a55" stroke-width="1.4"/>`,
    dampf:`<rect x="4" y="11" width="13" height="8" rx="2" fill="#5f7480"/><rect x="14" y="6" width="4" height="7" fill="#5f7480"/><circle cx="17" cy="4" r="2.2" fill="#dfe6ea"/><circle cx="20" cy="2.5" r="1.6" fill="#dfe6ea"/><circle cx="8" cy="20" r="2" fill="#192f36"/><circle cx="14" cy="20" r="2" fill="#192f36"/>`,
    handy:`<rect x="6" y="2" width="12" height="20" rx="2.5" fill="#192f36"/><rect x="7.5" y="4.5" width="9" height="14" rx="1" fill="#1f8ac0"/><circle cx="10" cy="8" r="1.3" fill="#cc7a45"/><circle cx="14" cy="8" r="1.3" fill="#f5b73d"/><circle cx="10" cy="12" r="1.3" fill="#2fae74"/><circle cx="14" cy="12" r="1.3" fill="#d9dfe3"/>`,
    dorf:`<path d="M3 20 V12 L12 5 L21 12 V20Z" fill="#b98557"/><path d="M1 13 L12 3 L23 13 L20 14 L12 7 L4 14Z" fill="#d4a64a"/><rect x="10" y="14" width="4" height="6" fill="#3d2614"/>`
  };
  const ZEITREISE = {
    bronzezeit:{von:-3300, bis:-2200, farben:["#1c3a2c", "#4a3418"], stationen:[[-3300, "beil", "zr.oetzi"], [-3100, "rad", "zr.rad"], [-2200, "bronze", "zr.bronze"]]},
    eisenzeit:{von:-2200, bis:-800, farben:["#4a3418", "#3a3030"], stationen:[[-2200, "bronze", "zr.bronze"], [-1500, "salz", "zr.salz"], [-800, "eisen", "zr.eisen"]]},
    industrie:{von:-450, bis:1850, farben:["#3a3030", "#3b3f46"], stationen:[[-450, "kelten", "zr.latene"], [-15, "roemer", "zr.roemer"], [1450, "buch", "zr.buch"], [1769, "dampf", "zr.dampf"], [1847, "bahn", "zr.bahn"]]},
    gegenwart:{von:1850, bis:2026, farben:["#3b3f46", "#0d3550"], stationen:[[1882, "bahn", "zr.gotthard"], [1969, "rakete", "zr.mond"], [2007, "handy", "zr.handy"]]}
  };
  const jahrText = j => j < 0 ? t("zr.vchr", {n:Math.round(-j)}) : j >= 2026 ? t("zr.jetzt") : String(Math.round(j));
  // Grobe Zeitalter (Schweiz): Jungsteinzeit, Bronzezeit ab ~2200 v. Chr., Eisenzeit ab ~800 v. Chr., Römerzeit ab 15 v. Chr., Mittelalter ab ~500, Neuzeit ab ~1500
  const zeitalter = j => t(j < -2200 ? "zr.alter.stein" : j < -800 ? "zr.alter.bronze" : j < -15 ? "zr.alter.eisen" : j < 500 ? "zr.alter.roemer" : j < 1500 ? "zr.alter.mittel" : j < 2000 ? "zr.alter.neu" : "zr.alter.heute");
  let zeitreiseUhr = 0;
  function zeitreise(art, danach){
    const r = ZEITREISE[art], el = ebene.querySelector(".sd-zeitsprung");
    const ruhig = (typeof OPT !== "undefined" && OPT.anim === 0) || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!r || ruhig){ danach(); return; }
    // Stationen gleichmässig auf dem Strahl; die Jahreszahl läuft je Abschnitt verschieden schnell
    const jahre = r.stationen.map(s => s[0]); if (jahre[0] > r.von) jahre.unshift(r.von); if (jahre[jahre.length - 1] < r.bis) jahre.push(r.bis);
    const xs = jahre.map((_, k) => 13 + 74 * k / (jahre.length - 1));
    const zwischen = (a, w, v) => { for (let k = 1; k < a.length; k++) if (v <= a[k] || k === a.length - 1){ const f = (v - a[k - 1]) / (a[k] - a[k - 1] || 1); return w[k - 1] + (w[k] - w[k - 1]) * Math.max(0, Math.min(1, f)); } return w[0]; };
    const x = j => zwischen(jahre, xs, j), jahrBei = xx => zwischen(xs, jahre, xx);
    el.innerHTML = `<div class="sd-zr" style="--zr-a:${r.farben[0]};--zr-b:${r.farben[1]}" role="img" aria-label="${t("zr.titel")}: ${jahrText(r.von)} – ${jahrText(r.bis)}">
      <small class="sd-zr-titel">${t("zr.titel")}</small><b class="sd-zr-jahr">${jahrText(r.von)}</b><span class="sd-zr-alter">${zeitalter(r.von)}</span>
      <div class="sd-zr-strahl"><i class="sd-zr-linie"></i><i class="sd-zr-fuell"></i>
        ${r.stationen.map(([j, ikon, text], k) => `<span class="sd-zr-station${k % 2 ? " unten" : ""}" data-j="${j}" style="left:${x(j).toFixed(1)}%"><svg viewBox="0 0 24 24" aria-hidden="true">${ZR_IKON[ikon]}</svg><em>${jahrText(j)}</em><small>${t(text)}</small></span>`).join("")}
        <span class="sd-zr-du" style="left:${x(r.von).toFixed(1)}%"><i></i><small>${t("zr.du")}</small></span></div>
      <button type="button" class="sd-zr-weiter">${t("zr.ueberspringen")}</button></div>`;
    el.hidden = false;
    const alter = el.querySelector(".sd-zr-alter"), jahr = el.querySelector(".sd-zr-jahr"), du = el.querySelector(".sd-zr-du"), fuell = el.querySelector(".sd-zr-fuell"), box = el.querySelector(".sd-zr");
    const stationen = [...el.querySelectorAll(".sd-zr-station")];
    const dauer = 4200, start = performance.now();
    let fertig = false;
    const ende = () => { if (fertig) return; fertig = true; cancelAnimationFrame(zeitreiseUhr); el.onclick = null; danach(); };
    const schritt = jetzt => {
      if (fertig) return;
      const p = Math.min(1, (jetzt - start - 500) / dauer), e = p <= 0 ? 0 : p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const xx = 13 + 74 * e, j = jahrBei(xx);
      jahr.textContent = jahrText(j);
      du.style.left = xx.toFixed(2) + "%"; fuell.style.width = (xx - 13).toFixed(2) + "%"; alter.textContent = zeitalter(j);
      box.style.setProperty("--zr-t", e.toFixed(3));
      for (const s of stationen) if (!s.classList.contains("da") && xx >= parseFloat(s.style.left) - .2){ s.classList.add("da"); window.__erzweltErfolgFeier?.kaufTon?.(); }
      if (p < 1) zeitreiseUhr = requestAnimationFrame(schritt);
      else { box.classList.add("angekommen"); setTimeout(ende, 1100); }
    };
    zeitreiseUhr = requestAnimationFrame(schritt);
    el.onclick = ende;
  }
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
        ${hortBarren() ? `<p class="sd-hort">${IKON.barren}<span>${t(hortBarren() === 1 ? "hortfund-1" : "hortfund", {n:hortBarren(), betrag:chf(hortBarren() * WERTE.hortCHF)})}</span></p>` : ""}
        ${codeKarte("gegenwart")}<button type="button" class="sd-knopf" data-sd-tun="gegenwart">${t("zeitsprung-los")}</button></div>`;
    el.hidden = false;
  }
  const hortBarren = () => Math.min(WERTE.hortMax, Z().barren || 0);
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
    const z = Z(), hort = hortBarren();
    // Hortfund: übrige Barren vergraben, Jahrtausende später verkauft ein Museum sie für die Firma
    if (hort){ S.kasse += hort * WERTE.hortCHF; z.hort = hort; z.barren = 0; }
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
          S.nebel = {offen:["europa"], unterwegs:null}; speichern();
          window.__erzweltNebel?.zeichnen(); setTimeout(() => { if (S.nebel) window.__erzweltNebel?.europaZeigen(); }, 50);
          if (typeof firmaIntroZeigen === "function") firmaIntroZeigen();
        }
        return r; };
    }
  };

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

  /* ---------- Stil ---------- */
  const stil = document.createElement("style");
  stil.id = "erzwelt-siedlung-style";
  stil.textContent = `
    #siedlung{position:absolute;inset:0;z-index:50;display:flex;flex-direction:column;gap:8px;padding:calc(env(safe-area-inset-top) + 8px) 8px calc(env(safe-area-inset-bottom) + 8px);
      background:radial-gradient(120% 70% at 50% 0%,#2f5b3f 0%,#173528 55%,#0f2620 100%);color:#fff;overflow:hidden}
    #siedlung[hidden],.sd-metall[hidden],.sd-metall .sd-wert[hidden]{display:none}
    /* Breite Bildschirme: wie auf dem Handy, mittig */
    #siedlung > *:not(.sd-zeitsprung){width:100%;max-width:640px;margin-left:auto;margin-right:auto}
    body.siedlung-auf #toasts,body.siedlung-auf #quest{visibility:hidden}
    /* Leistung: Die Weltkarte der Firma liegt unter dem Dorf. Ihre Animationen (winkende Pins, Hacke, Funkeln, Toast-Balken)
       liessen den Browser die ganze Karte Bild für Bild neu malen, obwohl man sie nicht sieht (Schul-PC: über die Hälfte
       der Rechenzeit). Solange das Dorf offen ist: unsichtbar und angehalten. */
    body.siedlung-auf #sicht{visibility:hidden}
    body.siedlung-auf #sicht *,body.siedlung-auf #toasts *,body.siedlung-auf #dock *{animation-play-state:paused!important}
    /* Leiste der Firma liegt unter dem Dorf (hochkant und quer verdeckt): ihr Team-Knopf hackt sonst weiter und
       zwingt den Browser zu jedem Bild durch die ganze Seite */
    body.siedlung-auf #dock{visibility:hidden}
    .sd-kopf{display:flex;align-items:center;gap:6px}
    .sd-werte{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
    .sd-wert{display:flex;align-items:center;justify-content:center;gap:4px;min-height:40px;border-radius:12px;background:#0b3648cc;border:1px solid #ffffff26;
      font-family:"Baloo 2",sans-serif;font-weight:800;font-size:calc(15px*var(--fs,1)*var(--sk,1));font-variant-numeric:tabular-nums}
    .sd-wert svg{width:22px;height:22px;flex:none}
    .sd-wert.leer{background:#8f2c26e6;border-color:#ffb4ad;animation:sdPuls 1.2s ease-in-out infinite}
    @keyframes sdPuls{50%{transform:scale(1.04)}}
    .sd-einst{width:44px;height:44px;flex:none;border-radius:12px;border:1px solid #ffffff26;background:#0b3648cc;color:#fff;display:grid;place-items:center}
    .sd-einst svg{width:22px;height:22px}
    .sd-aufgabe{background:var(--papier,#fffaf0);color:#192f36;border-radius:16px;padding:9px 12px;box-shadow:0 4px 12px #0004}
    .sd-aufgabe small{display:block;font-weight:800;color:#7a6a55;font-size:calc(12px*var(--fs,1)*var(--sk,1))}
    .sd-aufgabe p{margin:2px 0 0;font-weight:700;line-height:1.35;font-size:calc(14.5px*var(--fs,1)*var(--sk,1))}
    .sd-aufgabe .sd-knopf{margin-top:8px}
    .sd-brett{position:relative;flex:1;min-height:0;display:grid;place-items:center;overflow:hidden}
    .sd-brett > svg{width:100%;height:100%;max-height:100%;overflow:hidden;touch-action:manipulation;will-change:transform;contain:strict}   /* eigene Ebene: Änderungen an Leiste und Kopf malen das Brett nicht neu */
    .sd-brett > svg.sd-leben{position:absolute;inset:0;pointer-events:none;z-index:2}
    .sd-bewohner{animation:sdBewohner 2.2s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}
    .sd-bewohner.neu{animation:sdNeu .7s cubic-bezier(.2,1.4,.4,1) both,sdBewohner 2.2s ease-in-out .7s infinite}
    @keyframes sdBewohner{50%{transform:translateY(-1px) rotate(2deg)}}
    @keyframes sdNeu{from{transform:scale(0);opacity:0}to{transform:scale(1);opacity:1}}
    .sd-rauch1,.sd-rauch2{animation:sdRauch 3s ease-out infinite;transform-box:fill-box;transform-origin:center}
    .sd-rauch2{animation-delay:1.5s}
    @keyframes sdRauch{0%{opacity:0;transform:translate(0,0) scale(.6)}30%{opacity:.7}100%{opacity:0;transform:translate(2px,-9px) scale(1.4)}}
    body[data-anim="0"] .sd-bewohner,body[data-anim="0"] .sd-rauch1,body[data-anim="0"] .sd-rauch2{animation:none}
    @media(prefers-reduced-motion:reduce){.sd-bewohner,.sd-rauch1,.sd-rauch2{animation:none}}
    .sd-feld{cursor:pointer}
    .sd-feld .sd-rand{fill:none;stroke:#00000026;stroke-width:1}
    .sd-feld.kann .sd-rand{stroke:#fff3c4;stroke-width:1.6;stroke-opacity:.75}
    .sd-feld.gewaehlt .sd-rand{stroke:#f5b73d;stroke-width:3;stroke-opacity:1}
    .sd-wild{animation:sdWild 1s ease-in-out infinite;transform-origin:0 6px}
    @keyframes sdWild{50%{transform:translateY(-2px) scale(1.06)}}
    .sd-flamme{transform-origin:0 4px;animation:sdFlamme 1.1s ease-in-out infinite}
    @keyframes sdFlamme{0%,100%{transform:scale(1,1)}40%{transform:scale(.92,1.08)}70%{transform:scale(1.05,.95)}}
    body[data-anim="0"] .sd-flamme,body[data-anim="0"] .sd-wild{animation:none}
    @media(prefers-reduced-motion:reduce){.sd-flamme,.sd-wert.leer{animation:none}}
    .sd-panel{position:relative;background:var(--papier,#fffaf0);color:#192f36;border-radius:16px;padding:10px 12px;min-height:92px;box-shadow:0 4px 12px #0004}
    .sd-panel h3{margin:0 34px 6px 0;font-family:"Baloo 2",sans-serif;font-size:calc(16px*var(--fs,1)*var(--sk,1));line-height:1.2}
    .sd-panel p{margin:0 0 6px;font-weight:700;font-size:calc(14px*var(--fs,1)*var(--sk,1));line-height:1.35}
    .sd-panel .sd-klein{font-size:calc(12.5px*var(--fs,1)*var(--sk,1));color:#5f5547}
    .sd-panel .sd-warn{color:#a3322a}
    .sd-zu{position:absolute;top:6px;right:6px;width:36px;height:36px;border-radius:10px;border:0;background:#00000010;font-size:22px;line-height:1;color:#192f36}
    .sd-knopf{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 16px;border-radius:12px;border:0;background:#f5b73d;color:#3d2a00;
      font:800 calc(14.5px*var(--fs,1)*var(--sk,1))/1.2 "Baloo 2",sans-serif;box-shadow:0 3px 0 #b8841f}
    .sd-knopf.zweit{background:#ece5d6;color:#4f4437;box-shadow:0 3px 0 #cbbfa6}
    .sd-knopf:disabled{opacity:.5}
    .sd-bauen{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
    .sd-bauen.viele .sd-bau{min-height:70px;padding:4px 1px}
    .sd-bauen.viele .sd-bau svg{width:30px;height:30px}
    .sd-bauen.viele .sd-bau b{font-size:calc(11.5px*var(--fs,1)*var(--sk,1))}
    .sd-metall{flex:none;grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:1fr}
    .sd-panel .sd-ertrag{color:#1d5a30}
    .sd-leute{position:relative}
    .sd-wachs{position:absolute;left:6px;right:6px;bottom:4px;height:4px;border-radius:3px;background:#ffffff26}
    .sd-wachs > i{display:block;height:100%;width:0;border-radius:3px;background:#82e2b4;transition:width .25s linear}
    .sd-leute.stopp .sd-wachs > i{background:#9aa4ab}
    .sd-leute.freude{animation:sdFreude .9s ease-out}
    .sd-einzug{position:fixed;width:max-content;z-index:9001;display:flex;align-items:center;height:16px;padding:0 6px 1px;border-radius:7px;background:#e8f7ee;border:2px solid #2f9e5e;color:#1d5a30;font-weight:800;font-size:calc(11px*var(--fs,1)*var(--sk,1));line-height:1;box-shadow:0 3px 10px #0004;pointer-events:none;white-space:nowrap;opacity:0;transform:translateY(-4px);transition:opacity .25s,transform .25s}
    .sd-einzug.an{opacity:1;transform:none}
    .sd-kap{font-size:.72em;opacity:.7;font-weight:800;margin-left:1px}
    /* Tippflächen: sichtbar bleibt alles gleich gross, die Fläche zum Antippen wird unsichtbar auf etwa 44 px erweitert */
    .sd-werte .sd-wert::after,.sd-verlauf-knopf::after,.sd-grafik::after,.sd-leiste .sd-einst::after,.sd-jahreszeit::after{content:"";position:absolute;inset:-5px -2px}
    .sd-verlauf-knopf,.sd-grafik,.sd-leiste .sd-einst{position:relative}
    .sd-reuse-marke circle{fill:#e8f7ee;stroke:#2f9e5e;stroke-width:2}
    .sd-reuse-marke text{font:900 9px system-ui,sans-serif;text-anchor:middle;fill:#1d5a30}
    .sd-reuse-marke.voll circle{fill:#2f9e5e;stroke:#fff}
    .sd-reuse-marke.voll text{fill:#fff}
    @media (prefers-reduced-motion:no-preference){ .sd-reuse-marke.voll{animation:sdPuls 1.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center} }
    .sd-einzug::before{content:"";z-index:-1;position:absolute;top:-6px;left:var(--pfeil,50%);width:8px;height:8px;background:#e8f7ee;border:2px solid #2f9e5e;border-right:0;border-bottom:0;transform:rotate(45deg)}
    @keyframes sdFreude{0%{transform:scale(1)}30%{transform:scale(1.18);background:#2f9e5fcc}100%{transform:scale(1)}}
    .sd-panel .sd-wachs-info{color:#1d5a30;font-weight:800}
    .sd-panel .sd-vorrat{color:#1d5a30;font-weight:800}
    .sd-panel .sd-vorrat.stopp{color:#a35a0a}
    .sd-wert.verdirbt{border-color:#f5b73d;box-shadow:inset 0 -3px 0 #f5b73d}
    .sd-panel .sd-wachs-info.stopp{color:#a3322a}
    .sd-dorfname{color:#8a5a0c}
    .sd-zeitwahl{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0 2px}
    .sd-zeitwahl button{min-height:40px;border-radius:12px;border:2px solid #e3d7bf;background:#fff;color:#192f36;font:inherit;font-weight:800}
    .sd-zeitwahl button[aria-checked="true"]{border-color:#f5b73d;background:#fff6dc}
    .sd-namen{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:4px 0 8px}
    .sd-namen button{min-height:44px;border-radius:12px;border:2px solid #e3d7bf;background:#fff;color:#192f36;font:inherit;font-weight:800}
    .sd-namen button[aria-checked="true"]{border-color:#f5b73d;background:#fff6dc;box-shadow:0 0 0 2px #f5b73d55}
    .sd-namen .sd-eigen{grid-column:1/-1;border-style:dashed}
    .sd-name input[hidden]{display:none}
    .sd-name input{width:100%;box-sizing:border-box;margin:4px 0 12px;padding:12px;border-radius:12px;border:2px solid #e3d7bf;font:inherit;font-size:calc(18px*var(--fs,1)*var(--sk,1));font-weight:800;text-align:center;color:#192f36;background:#fff}
    .sd-name input:focus{outline:none;border-color:#f5b73d;box-shadow:0 0 0 3px #f5b73d55}
    .sd-abbau{display:block;margin:8px 0 0 auto;min-height:36px;padding:6px 12px;border-radius:10px;border:1.5px solid #d8cbb2;background:#fff;color:#6b5a44;font:inherit;font-size:calc(12.5px*var(--fs,1)*var(--sk,1));font-weight:800}
    .sd-abbau.frage{border-color:#c0473d;background:#fdece7;color:#8a3b28}
    .sd-abbau{position:relative;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
    .sd-abbau::before{content:"";position:absolute;inset:0 auto 0 0;width:0;background:#c0473d33;pointer-events:none}
    .sd-abbau.halten::before{width:100%;transition:width .7s linear}
    .sd-abbau.hinweis::after{content:attr(title);position:absolute;inset:0;display:grid;place-items:center;background:#fdece7;color:#8a3b28;font-size:.9em}
    .sd-panel .sd-hat{color:#8a5a0c;font-weight:800}
    .sd-upg{display:flex;align-items:center;gap:8px;margin-top:6px;padding:8px;border-radius:12px;background:#fff3d6;border:1px solid #f0d79a}
    .sd-upg > div{flex:1;min-width:0;display:grid;gap:1px}
    .sd-upg b{font-size:calc(13.5px*var(--fs,1)*var(--sk,1));line-height:1.25}
    .sd-upg small{font-size:calc(12px*var(--fs,1)*var(--sk,1));line-height:1.3;color:#5f5547;font-weight:600}
    .sd-upg small.sd-upg-wirkung{color:#1d5a30;font-weight:800}
    .sd-upg .sd-knopf{flex:none;width:auto;margin:0;padding:8px 10px;font-size:calc(13px*var(--fs,1)*var(--sk,1));white-space:nowrap}
    .sd-metall .sd-wert{min-height:32px;font-size:calc(13.5px*var(--fs,1)*var(--sk,1))}
    .sd-metall .sd-wert svg{width:20px;height:20px}
    .sd-glut{animation:sdGlut 1.4s ease-in-out infinite}
    @keyframes sdGlut{50%{opacity:.55}}
    .sd-panel:empty{display:none}
    .sd-wert[role=button]{cursor:pointer}
    .sd-bau{position:relative}
    /* Farbe des Zeitalters: Steinzeit Lehmbraun, Bronzezeit Bronze-Orange, Eisenzeit Schiefer-Blaugrau, Industrialisierung Russ-Violett
       (Rot, Grün und Gold sind für Kosten, Ertrag und Aufgabe vergeben) */
    .z1{--zf:#a0764a}.z2{--zf:#d08a2e}.z3{--zf:#5f7584}.z4{--zf:#6a4c7c}
    .sd-bau::before{content:"";position:absolute;left:10px;right:10px;top:0;height:5px;border-radius:0 0 5px 5px;background:var(--zf);pointer-events:none}
    .sd-ort.z1,.sd-ort.z2,.sd-ort.z3,.sd-ort.z4{box-shadow:inset 4px 0 0 var(--zf)}
    .sd-bau .sd-wozu{font-size:calc(11px*var(--fs,1)*var(--sk,1));font-weight:700;color:#5f5547;line-height:1.15}
    .sd-bau .sd-neu{position:absolute;top:-7px;right:-4px;font-style:normal;font-weight:900;font-size:calc(10.5px*var(--fs,1)*var(--sk,1));background:#e2553f;color:#fff;border-radius:8px;padding:1px 6px;box-shadow:0 2px 4px #0004}
    .sd-aufgabe .sd-knopf:not(:disabled):not([data-sd-tun="besuch-ende"]){animation:sd-knopf-puls 1.2s ease-in-out infinite;animation-play-state:var(--bewegung,running)}
    /* Gebäude aus der Aufgabe: goldener Rahmen, auch wenn noch Holz fehlt; baubar: pocht (grösser/kleiner) */
    .sd-bau.sd-zeig{border-color:#f5b73d!important;border-width:3px!important;background:#fff6dc}
    .sd-bau.sd-zeig{position:relative}
    .sd-bau.sd-zeig:not(:disabled)::after{content:"";position:absolute;inset:-3px;border:3px solid #ffd23f;border-radius:inherit;pointer-events:none;
      animation:sd-bau-puls 1.1s ease-in-out infinite;animation-play-state:var(--bewegung,running)}
    @keyframes sd-bau-puls{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.07);opacity:.25}}
    @media (prefers-reduced-motion:reduce){.sd-bau.sd-zeig::after{animation:none}}
    body[data-anim="0"] .sd-bau.sd-zeig::after{animation:none}
    @keyframes sd-knopf-puls{0%,100%{box-shadow:0 0 0 0 #ffd23fcc}50%{box-shadow:0 0 0 7px #ffd23f00}}
    .sd-zeiger-rand{animation:sd-zeig-rand 1.1s ease-in-out infinite;animation-play-state:var(--bewegung,running)}
    @keyframes sd-zeig-rand{0%,100%{opacity:.35}50%{opacity:1}}
    .sd-zeiger-pfeil{animation:sd-zeig-hops .55s ease-in-out infinite alternate;animation-play-state:var(--bewegung,running)}
    @keyframes sd-zeig-hops{from{transform:translateY(-5px)}to{transform:translateY(0)}}
    .sd-zeiger.neu .sd-zeiger-pfeil{animation:sd-zeig-hops-neu .32s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}
    @keyframes sd-zeig-hops-neu{from{transform:translateY(-14px) scale(1.3)}to{transform:translateY(0) scale(1.1)}}
    .sd-zeiger.neu .sd-zeiger-rand{animation-duration:.4s;stroke-width:6}
    .sd-bau{display:grid;justify-items:center;gap:1px;padding:6px 2px;border-radius:12px;border:2px solid #e3d7bf;background:#fff;color:#192f36;font:inherit;min-height:84px}
    .sd-bau svg{width:36px;height:36px}
    .sd-bau b{font-size:calc(12.5px*var(--fs,1)*var(--sk,1));line-height:1.1}
    .sd-bau small{font-size:calc(11px*var(--fs,1)*var(--sk,1));font-weight:700;color:#7a6a55;line-height:1.1;text-align:center}
    .sd-neu-info{display:block;margin-top:3px;font-weight:700;color:#5f5547}
    .sd-neu-info .sd-neu{position:static;display:inline-block;font-style:normal;font-weight:900;font-size:calc(10.5px*var(--fs,1)*var(--sk,1));background:#e2553f;color:#fff;border-radius:8px;padding:0 6px;vertical-align:1px}
    .abzeichene{display:inline-flex;gap:4px;flex-wrap:wrap;justify-content:center;vertical-align:middle}
    #siedlung .abzeichen{gap:2px;margin-top:2px;padding:1px 7px 1px 2px;font-size:calc(12px*var(--fs,1)*var(--sk,1));line-height:1.25}
    .abzeichen svg,.sd-bau .abzeichen svg,.sd-bauen.viele .sd-bau .abzeichen svg{width:17px;height:17px;padding:1px;border-radius:50%;background:#fff4e2;flex:none}
    .sd-tausch{display:inline-flex;align-items:center;gap:3px;font-weight:900}
    .sd-tausch .abzeichen{margin:0}
    .sd-panel h3:has(> .abzeichen){display:flex;align-items:center;gap:6px}
    .sd-panel h3 .abzeichen{margin:0;font-size:calc(13px*var(--fs,1)*var(--sk,1))}
    .sd-ertrag .abzeichen,.sd-upg-wirkung .abzeichen,.sd-feuer-info .abzeichen{margin:0 1px;vertical-align:1px}
    .sd-abbau .abzeichen{margin:0 0 0 4px}
    /* Wald: eine Zeile – Beil, Status, Knopf */
    .sd-faell-zeile{display:flex;align-items:center;gap:8px;margin-top:4px}
    /* Gebäude: Info klein, Fusszeile ✓ Verbesserungen links, Abbauen rechts */
    .sd-panel .sd-info p{font-size:calc(12.5px*var(--fs,1)*var(--sk,1));color:#5f5547;margin-bottom:4px}
    .sd-fuss{display:flex;align-items:center;gap:8px;margin-top:4px}
    .sd-fuss .sd-hat{flex:1;min-width:0;font-size:calc(12.5px*var(--fs,1)*var(--sk,1));line-height:1.25}
    .sd-fuss .sd-abbau{margin:0 0 0 auto;flex:none;min-height:34px;padding:4px 10px}
    /* Hochkant: eine Zählerreihe (Metall daneben, bricht nur um, wenn es zu viele sind), unten Leiste ohne Ortsnamen */
    .sd-hoch .sd-kopf{flex-wrap:wrap;gap:4px}
    .sd-hoch .sd-kopf > .sd-werte:not(.sd-metall){flex:1 1 250px}
    .sd-hoch .sd-kopf > .sd-metall{flex:1 0 auto;display:flex;gap:4px}
    .sd-hoch .sd-kopf > .sd-metall[hidden]{display:none}
    .sd-hoch .sd-kopf > .sd-metall .sd-wert{flex:1 0 auto;min-height:34px;padding:0 7px}
    .sd-hoch .sd-leiste .sd-ort{display:none!important}
    .sd-hoch .sd-jz-name{display:none}
    .sd-hoch .sd-leiste .sd-einst{order:9;width:36px;height:36px;border-radius:999px;background:#0b231bcc;border:0;pointer-events:auto}
    .sd-auf-mehr{display:inline-grid;place-items:center;width:24px;height:22px;margin-left:2px;padding:0;border:0;border-radius:7px;background:#00000012;color:#4f4437;font:inherit;font-size:12px;vertical-align:1px;cursor:pointer}
    /* Engpass-Marke an Zähler und Jahreszeit */
    .sd-wert,.sd-jahreszeit{position:relative}
    .sd-jahreszeit{pointer-events:auto;cursor:pointer}
    .sd-marke{position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;background:#fff6e8;border:2px solid #c0352b;box-shadow:0 2px 6px #0006;display:grid;place-items:center;pointer-events:none}
    .sd-marke[hidden]{display:none}
    .sd-wert:has(> .sd-marke:not([hidden])){padding-right:16px}
    .sd-jahreszeit:has(> .sd-marke:not([hidden])){padding-right:22px}
    .sd-marke svg{width:100%;height:100%}
    .sd-marke b{color:#c0352b;font-weight:900;font-size:14px;line-height:1}
    .sd-marke.gelb{border-color:#e5a01a;background:#fff8df}
    .sd-marke.rot{animation:sdPuls 1.4s ease-in-out infinite}
    .sd-wert.eng-rot{background:#8f2c26e6;border-color:#ffb4ad}
    .sd-blase.gelb{border-left-color:#e5a01a}
    .sd-info-knopf{margin-left:4px;vertical-align:2px}
    .sd-name-knopf{border:0;background:none;padding:0 2px;font:inherit;color:inherit;text-decoration:underline dotted 2px;text-underline-offset:3px;cursor:pointer}
    .sd-name-knopf span{font-size:.8em;opacity:.6}
    .sd-winterkarte{position:absolute;inset:0;z-index:7;display:grid;place-items:center;padding:16px;background:#06202ecc}
    .sd-winterkarte[hidden]{display:none}
    .sd-wk{width:min(100%,360px);padding:16px 18px;border-radius:16px;background:#fffaf0;color:#192f36;box-shadow:0 10px 30px #0008;text-align:center}
    .sd-wk-bild svg{display:inline-block;width:44px;height:44px;padding:6px;border-radius:50%;background:#1f4f6b}
    .sd-wk h3{margin:6px 0 8px;font-family:"Baloo 2",sans-serif;font-size:calc(19px*var(--fs,1)*var(--sk,1))}
    .sd-wk ul{margin:0 0 12px;padding:0 0 0 18px;text-align:left;font-weight:700;line-height:1.35;font-size:calc(14px*var(--fs,1)*var(--sk,1))}
    .sd-wk li{margin-bottom:4px}
    .sd-wk-ok{display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:10px;font-weight:800;cursor:pointer}
    .sd-wk-ok input{width:22px;height:22px;accent-color:#2f9e5e}
    .sd-wk .sd-knopf{width:100%}
    .sd-wk .sd-knopf:disabled{opacity:.45}
    .sd-wk .sd-klein{margin:8px 0 0;color:#6b5a44}
    .sd-blase.info{border-left-color:#2a7fa8}
    /* Blase: kompakt, Knopf rechts unten auf der Höhe der letzten Zeile, Pfeil zum Zähler */
    .sd-blase{position:absolute;left:8px;right:8px;top:8px;z-index:5;padding:8px 36px 8px 11px;border-radius:12px;background:#fffaf0;color:#192f36;box-shadow:0 6px 20px #0006;border-left:4px solid #c0352b}
    .sd-blase::before{content:"";position:absolute;top:-7px;left:var(--pfeil,24px);width:14px;height:14px;background:#fffaf0;transform:rotate(45deg);border-radius:2px}
    .sd-blase.unten{top:auto;bottom:52px}
    .sd-blase.ohne-pfeil::before{display:none}
    .sd-quer .sd-blase{position:relative;left:auto;right:auto;top:auto;bottom:auto;margin:8px 0 0;flex:none;height:auto;align-self:stretch}
    .sd-quer .sd-blase::before{display:none}
    /* Quer: links ist Platz nach unten – Bauliste umbrechen statt seitlich scrollen, alle Karten sichtbar */
    .sd-quer .sd-bauen,.sd-quer .sd-bauen.viele{flex-wrap:wrap;overflow:visible;scroll-snap-type:none}
    .sd-quer .sd-bau,.sd-quer .sd-bauen.viele .sd-bau{flex:1 0 76px;width:auto;max-width:100px}
    .sd-blase.unten::before{top:auto;bottom:-7px}
    .sd-blase[hidden]{display:none}
    .sd-blase-zeile{display:flex;align-items:center;gap:10px}
    .sd-blase p.sd-raten{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin-top:6px;font-weight:600;font-size:calc(12.5px*var(--fs,1)*var(--sk,1))}
    .sd-blase p{flex:1;min-width:0;margin:0;font-weight:700;line-height:1.3;font-size:calc(13.5px*var(--fs,1)*var(--sk,1))}
    .sd-blase .sd-zu{position:absolute;top:4px;right:4px;width:28px;height:28px;font-size:18px}
    .sd-blase .sd-knopf{flex:none;margin:0;min-height:36px;padding:4px 10px 4px 12px;white-space:nowrap;font-size:calc(13.5px*var(--fs,1)*var(--sk,1))}
    .sd-faell-zeile > span{flex:1;min-width:0;line-height:1.25}
    .sd-faell-zeile .sd-knopf{flex:none;width:auto;margin:0;min-height:40px;padding:6px 14px}
    .sd-faell-axt{flex:none;width:30px;height:30px;overflow:visible}
    .sd-faell-axt use,.sd-leben use.sd-hack{transform-box:fill-box;transform-origin:8% 92%}
    @keyframes sd-hacken{0%{transform:rotate(0)}55%{transform:rotate(-28deg)}70%{transform:rotate(14deg)}80%{transform:rotate(0)}100%{transform:rotate(0)}}
    @media (prefers-reduced-motion:no-preference){
      .sd-faell-axt.hackt use,.sd-leben use.sd-hack{animation:sd-hacken .9s ease-in infinite}
    }
    .sd-knopf .abzeichen{font-size:calc(13px*var(--fs,1)*var(--sk,1));margin:0 0 0 4px}
    .sd-knopf:disabled .abzeichen,.sd-bau:disabled .abzeichen{background:#b0786c;box-shadow:none}
    .sd-bau:disabled{opacity:.55}
    .sd-bau.sd-zeig:disabled{opacity:1}.sd-bau.sd-zeig:disabled > *{opacity:.55}   /* Rahmen der Aufgabe bleibt kräftig, auch wenn Holz fehlt */
    .sd-meldung{position:absolute;left:4px;right:4px;top:4px;z-index:3;padding:9px 12px;border-radius:12px;
      background:#0b3648f2;color:#fff;font-weight:700;border-left:5px solid #f5b73d;box-shadow:0 4px 12px #0005;font-size:calc(14px*var(--fs,1)*var(--sk,1))}
    .sd-meldung.gut{border-left-color:#2fbe7e}
    .sd-meldung{cursor:default;pointer-events:auto}
    .sd-verlauf-knopf{margin-left:auto;pointer-events:auto;display:flex;align-items:center;gap:4px;min-height:30px;padding:0 10px 0 8px;border:0;border-radius:999px;
      background:#0b231bcc;color:#fff;font:inherit;font-weight:800;font-size:calc(12px*var(--fs,1)*var(--sk,1))}
    .sd-verlauf-knopf svg{width:15px;height:15px}
    .sd-verlauf-knopf ~ .sd-grafik{margin-left:0!important}
    .sd-verlauf{position:absolute;left:6px;right:6px;top:6px;bottom:50px;z-index:6;display:flex;flex-direction:column;border-radius:14px;background:#fffaf0;color:#192f36;box-shadow:0 6px 24px #0007;overflow:hidden}
    .sd-verlauf[hidden]{display:none}
    .sd-verlauf-kopf{display:flex;align-items:center;justify-content:space-between;padding:8px 8px 6px 12px;border-bottom:1px solid #eadfca}
    .sd-verlauf-kopf h3{margin:0;font-size:calc(16px*var(--fs,1)*var(--sk,1))}
    .sd-verlauf-kopf .sd-zu{position:static}
    .sd-verlauf ol{list-style:none;margin:0;padding:6px 10px 10px;overflow-y:auto;display:grid;gap:6px}
    .sd-verlauf li{padding:6px 9px;border-radius:9px;background:#fff;border-left:4px solid #f5b73d;font-weight:700;font-size:calc(13.5px*var(--fs,1)*var(--sk,1));line-height:1.3}
    .sd-verlauf li.gut{border-left-color:#2fbe7e}
    .sd-verlauf li.warn{border-left-color:#e2553f}
    .sd-verlauf li small{display:block;font-weight:700;color:#7a6a55;font-size:calc(11px*var(--fs,1)*var(--sk,1))}
    .sd-verlauf > p{padding:12px}
    .sd-meldung.gut{top:auto;bottom:46px;left:50%;right:auto;transform:translateX(-50%);width:max-content;max-width:calc(100% - 24px);border-left:0;border-radius:999px;
      padding:7px 14px 7px 10px;background:#fffaf0f2;color:#1d5a30;box-shadow:0 4px 14px #0004;display:flex;align-items:center;gap:6px;animation:sd-toast .35s ease-out}
    .sd-meldung.warn{background:#7d2620f2;border-left-color:#ffb4ad}
    @keyframes sd-toast{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}
    .sd-check-titel{margin:2px 0 4px!important;font-size:calc(12px*var(--fs,1)*var(--sk,1))!important;color:#5f5547}
    .sd-checks{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-bottom:6px}
    .sd-check{display:grid;justify-items:center;gap:0;padding:5px 2px 4px;border-radius:10px;background:#e3f2e6;border:1.5px solid #9fd3ab;position:relative}
    .sd-check svg{width:20px;height:20px}
    .sd-check b{position:absolute;top:-6px;right:-4px;width:17px;height:17px;border-radius:50%;background:#2fbe7e;color:#fff;font-size:11px;line-height:17px;text-align:center}
    .sd-check small{font-size:calc(10.5px*var(--fs,1)*var(--sk,1));font-weight:800;color:#1d5a30;text-align:center;line-height:1.15}
    .sd-check.nein{background:#fbe6e3;border-color:#eaa69e}
    .sd-checks.alle-ok{display:flex;flex-wrap:wrap;gap:4px}
    .sd-checks.alle-ok .sd-check{display:inline-flex;align-items:center;gap:3px;padding:2px 8px 2px 3px;border-radius:999px}
    .sd-checks.alle-ok .sd-check svg{width:14px;height:14px}
    .sd-checks.alle-ok .sd-check b{position:static;width:14px;height:14px;line-height:14px;font-size:9px}
    .sd-checks.alle-ok .sd-check small br{display:none}
    .sd-check.nein b{background:#d2483f}
    .sd-check.nein small{color:#a3322a}
    .sd-feuer-info{margin-top:4px!important}.sd-meldung.warn{border-left-color:#e0504a}
    /* Passt eine Karte nicht (grosse Schrift, kleiner Bildschirm), lässt sie sich scrollen statt abzuschneiden */
    .sd-zeitsprung{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;overflow-y:auto;overscroll-behavior:contain;padding:20px;background:#06202ef2}
    .sd-zeitsprung > .sd-zs-karte{margin:auto;flex:none}
    .sd-zr{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#fff;overflow:hidden;
      background:linear-gradient(160deg,color-mix(in srgb,var(--zr-a) calc((1 - var(--zr-t,0)) * 100%),var(--zr-b)),#06202e);animation:sdZeit .5s ease-out both}
    .sd-zr-titel{font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#f5b73d;font-size:calc(13px*var(--fs,1)*var(--sk,1))}
    .sd-zr-jahr{font:800 clamp(38px,12vw,64px)/1 "Baloo 2",sans-serif;font-variant-numeric:tabular-nums;text-shadow:0 4px 22px #0008;min-height:1.1em}
    .sd-zr-strahl{position:relative;width:min(94%,620px);height:190px;margin-top:8px}
    .sd-zr-linie,.sd-zr-fuell{position:absolute;left:13%;top:50%;height:4px;border-radius:2px;transform:translateY(-50%)}
    .sd-zr-linie{right:13%;background:#ffffff33}
    .sd-zr-alter{font-weight:800;font-size:calc(15px*var(--fs,1)*var(--sk,1));color:#e8eef0;opacity:.85;min-height:1.2em}
    .sd-zr-fuell{width:0;background:linear-gradient(90deg,#cc7a45,#f5b73d);box-shadow:0 0 12px #f5b73d99}
    .sd-zr-station{position:absolute;top:50%;width:0;display:flex;flex-direction:column;align-items:center;opacity:.35;transition:opacity .3s}
    .sd-zr-station svg{width:30px;height:30px;padding:5px;border-radius:50%;background:#0b3648;border:2px solid #ffffff55;transform:translate(0,-50%);flex:none;transition:transform .35s cubic-bezier(.3,1.6,.5,1),border-color .3s,background .3s}
    .sd-zr-station em,.sd-zr-station small{position:absolute;white-space:nowrap;font-style:normal;text-align:center;transform:translateX(0)}
    .sd-zr-station em{bottom:calc(50% + 26px);font-weight:800;font-size:calc(11.5px*var(--fs,1)*var(--sk,1));color:#f5b73d}
    .sd-zr-station small{bottom:calc(50% + 42px);font-weight:700;font-size:calc(11px*var(--fs,1)*var(--sk,1));color:#e8eef0;max-width:110px;white-space:normal;line-height:1.15}
    .sd-zr-station.unten em{bottom:auto;top:calc(50% + 24px)}
    .sd-zr-station.unten small{bottom:auto;top:calc(50% + 40px)}
    .sd-zr-station > *:not(svg){left:50%;transform:translateX(-50%)}
    .sd-zr-station svg{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)}
    .sd-zr-station.da{opacity:1}
    .sd-zr-station.da svg{transform:translate(-50%,-50%) scale(1.25);background:#fffaf0;border-color:#f5b73d}
    .sd-zr-du{position:absolute;top:50%;width:0}
    .sd-zr-du i{position:absolute;left:-11px;top:-11px;width:22px;height:22px;border-radius:50%;background:#fff6dc;box-shadow:0 0 0 5px #f5b73d88,0 0 24px 8px #f5b73daa;animation:sdZrPuls 1s ease-in-out infinite}
    .sd-zr-du small{position:absolute;top:66px;left:50%;transform:translateX(-50%);white-space:nowrap;font-weight:800;font-size:calc(11px*var(--fs,1)*var(--sk,1));background:#f5b73d;color:#3d2a00;border-radius:999px;padding:1px 8px}
    @keyframes sdZrPuls{50%{box-shadow:0 0 0 9px #f5b73d44,0 0 30px 12px #f5b73dcc}}
    .sd-zr.angekommen .sd-zr-jahr{animation:sdZrAnkunft .6s ease-out}
    @keyframes sdZrAnkunft{40%{transform:scale(1.15);color:#f5b73d}}
    .sd-zr-weiter{position:absolute;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));border:0;border-radius:999px;background:#ffffff22;color:#fff;font:inherit;font-weight:800;padding:8px 14px}
    .sd-zeitsprung[hidden]{display:none}
    .sd-kunde-marke{transition:transform .3s linear}
    /* Händler: Marke auf der Karte (läuft an, wartet mit Sprechblase und drei Geduld-Wolken), Verhandlung im Fenster */
    .sd-haendler-marke{transition:transform .3s linear}
    .sd-haendler-marke.da .sd-hd-blase{animation:sd-hd-hups 1.4s ease-in-out infinite}
    @keyframes sd-hd-hups{0%,100%{transform:translate(0px,-30px)}50%{transform:translate(0px,-34px)}}
    .sd-hd-wolke.aus{opacity:.25}
    .sd-handel-box{margin:4px 0 10px;padding:10px 12px;border-radius:14px;background:#fff7e3;border:2px solid #f5b73d;display:grid;gap:8px}
    .sd-hd-kopf{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .sd-hd-geduld{display:inline-flex;gap:3px}.sd-hd-geduld svg{width:24px;height:16px}
    .sd-hd-rede{margin:0;font-style:italic}
    .sd-hd-antwort{margin:0;font-weight:800;color:#8a3b12}
    .sd-hd-gegen{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
    .sd-hd-gegen small{flex:1 0 100%}
    .sd-hd-gegen b{min-width:96px;text-align:center}
    .sd-hd-pm{min-width:44px;min-height:44px;padding:0;font-size:1.3em}
    .sd-hd-info{color:#5b5348;line-height:1.3}
    .sd-geb-bild.sd-still{filter:grayscale(1) brightness(.85);opacity:.75}
    .sd-zs-karte{max-width:420px;background:var(--papier,#fffaf0);color:#192f36;border-radius:20px;padding:20px;text-align:center;animation:sdZeit .8s ease-out both}
    .sd-zs-karte h2{font-family:"Baloo 2",sans-serif;margin:4px 0 8px}
    .sd-zs-bild{display:block;width:calc(100% + 40px);height:auto;max-height:140px;margin:-20px -20px 12px;border-radius:20px 20px 0 0}
    .sd-zs-rauch circle{animation:sdZsRauch 3.2s ease-out infinite;animation-play-state:var(--bewegung,running);transform-box:fill-box;transform-origin:center}
    .sd-zs-rauch circle:nth-child(2){animation-delay:1s}.sd-zs-rauch circle:nth-child(3){animation-delay:2s}
    @keyframes sdZsRauch{0%{transform:translateY(6px) scale(.6);opacity:0}30%{opacity:.85}100%{transform:translateY(-12px) scale(1.3);opacity:0}}
    .sd-zs-flamme{animation:sdZsFlamme .9s ease-in-out infinite alternate;animation-play-state:var(--bewegung,running);transform-box:fill-box;transform-origin:center}
    @keyframes sdZsFlamme{from{transform:scale(.85);opacity:.8}to{transform:scale(1.12);opacity:1}}
    .sd-zs-glanz{animation:sdZsGlanz 2.4s ease-in-out infinite;animation-play-state:var(--bewegung,running)}
    @keyframes sdZsGlanz{0%,100%{filter:brightness(1)}50%{filter:brightness(1.18)}}
    .sd-zs-karte p{line-height:1.5;font-weight:600;margin:0 0 14px}
    @media (max-height:780px){.sd-zs-bild{height:120px}.sd-zs-karte h2{font-size:1.3em}}
    @media (max-height:650px){.sd-zs-bild{display:none}}
    @media (max-height:900px){.sd-zs-karte{padding:16px 18px}.sd-zs-bild{width:calc(100% + 36px);margin:-16px -18px 10px}.sd-zs-karte h2{margin:2px 0 6px}.sd-zs-karte p{line-height:1.4;margin-bottom:10px}}
    .sd-zs-karte p.sd-vergleich{text-align:left}
    .sd-zs-karte p.sd-hort{display:flex;gap:8px;align-items:center;text-align:left;background:#fff3d6;border-radius:12px;padding:8px 10px}
    .sd-zs-karte p.sd-hort svg{width:30px;height:30px;flex:none}
    .sd-frage h2{font-size:calc(19px*var(--fs,1)*var(--sk,1));line-height:1.25}
    .sd-wahl{display:grid;gap:8px;margin:12px 0 10px}
    .sd-wahl button{min-height:48px;padding:10px 12px;border-radius:14px;border:2px solid #e3d7bf;background:#fff;color:#192f36;font:inherit;font-weight:700;text-align:left;line-height:1.3}
    .sd-wahl button.falsch{border-color:#e07a5f;background:#fdece7;color:#8a3b28;text-decoration:line-through}
    .sd-wahl button.richtig{border-color:#3f9a5b;background:#e5f5e9;color:#1d5a30}
    .sd-wahl button:disabled{opacity:1}
    .sd-frage .sd-rueck{min-height:1.5em;text-align:left;margin:0 0 10px}
    .sd-frage .sd-rueck:empty{display:none}
    /* Untere Leiste auf dem Brett: Jahreszeit · Dorfname/Zeit · Schalter 2D/3D (rechts, aus dorf-3d.js) */
    .sd-leiste{position:absolute;left:8px;right:8px;bottom:8px;z-index:4;display:flex;align-items:center;gap:6px;pointer-events:none}
    .sd-leiste > *{flex:none}
    .sd-jahreszeit{display:flex;align-items:center;gap:4px;padding:3px 9px 3px 5px;border-radius:999px;background:#0b231bcc;color:#fff;font-size:calc(12px*var(--fs,1)*var(--sk,1));font-weight:700;pointer-events:none}
    .sd-jahreszeit[hidden]{display:none}
    .sd-meldung[hidden]{display:none!important}
    .sd-jahreszeit svg{width:18px;height:18px}
    .sd-jahreszeit span{opacity:.8;font-variant-numeric:tabular-nums}
    /* Kompaktes HUD: oben eine schlanke Leiste, unten eine Bauleiste – möglichst viel Karte */
    #siedlung{gap:6px}
    .sd-werte{gap:4px}
    .sd-wert{min-height:34px;border-radius:10px;gap:3px;background:#0b3648b8;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font-size:calc(14px*var(--fs,1)*var(--sk,1));box-shadow:0 2px 6px #0003}
    .sd-wert svg{width:18px;height:18px}
    .sd-einst{width:36px;height:36px;border-radius:10px;background:#0b3648b8}
    .sd-einst svg{width:19px;height:19px}
    .sd-aufgabe{position:relative;padding:6px 10px;border-radius:14px;box-shadow:0 3px 10px #0003}
    .sd-auf{display:block}
    .sd-auf-nr{flex:none;min-width:36px;height:26px;padding:0 6px;border-radius:13px;background:#f5b73d;color:#3d2a00;display:grid;place-items:center;font-family:"Baloo 2",sans-serif;font-weight:800;font-size:calc(12.5px*var(--fs,1)*var(--sk,1));font-variant-numeric:tabular-nums}
    .sd-aufgabe .sd-auf p{margin:0;font-weight:700;line-height:1.3;font-size:calc(13.5px*var(--fs,1)*var(--sk,1))}
    .sd-aufgabe .sd-tipp{display:block;margin-top:3px;color:#1f6b46;font-weight:800;font-size:calc(12.5px*var(--fs,1)*var(--sk,1))}
    /* Aufgabe: höchstens 5 Zeilen, sonst scrollen; Nummer klein unten rechts; Nebensachen als zugeklappte Knöpfe */
    .sd-aufgabe{max-height:calc(5 * 1.3 * 13.5px * var(--fs,1) * var(--sk,1) + 12px);overflow-y:auto}
    #siedlung .sd-aufgabe p .sd-auf-nr{position:static;display:inline-grid;vertical-align:1px;margin-left:2px;white-space:nowrap}
    #siedlung .sd-aufgabe .sd-auf-nr{position:absolute;right:7px;bottom:5px;min-width:0;height:18px;padding:0 6px;border-radius:9px;font-size:calc(10.5px*var(--fs,1)*var(--sk,1));line-height:18px;opacity:.9}
    #siedlung .sd-aufgabe .sd-auf-nr.sd-nr-zeile{position:static;margin-left:auto;flex:0 0 auto}
    .sd-knopf-zeile{display:flex;align-items:center;gap:8px;margin-top:6px}
    .sd-knopf-zeile .sd-knopf{margin:0;min-width:0;flex:0 1 auto}
    .sd-nr-platz{display:inline-block;width:44px;height:1px;vertical-align:baseline}
    .sd-extra{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-top:4px}
    .sd-klapp{display:inline-flex;align-items:center;gap:4px;min-height:24px;padding:1px 9px 1px 6px;border-radius:999px;border:1px solid #e4d6bb;background:#f6eedc;color:#5f5547;
      font:inherit;font-weight:800;font-size:calc(11.5px*var(--fs,1)*var(--sk,1));cursor:pointer}
    .sd-klapp::after{content:"▸";font-size:.9em;transition:transform .15s}
    .sd-klapp.offen::after{transform:rotate(90deg)}
    .sd-aufgabe .sd-fehlt{display:inline-flex;align-items:center;gap:4px;margin-right:3px;color:#a4471f;font-weight:800;font-size:calc(12px*var(--fs,1)*var(--sk,1))}
    .sd-fehlt .abzeichene{display:inline-flex;gap:4px}
    .sd-fehlt-tun{color:#7a6a55;font-weight:800}
    .sd-panel .sd-mehr{vertical-align:1px;min-height:20px;padding:0 8px 0 7px;margin-left:2px}
    .sd-panel .sd-mehr-text{color:#5f5547;font-size:calc(12.5px*var(--fs,1)*var(--sk,1));margin-top:-2px}
    .sd-klapp-tipp{color:#1f6b46;border-color:#bfe0c8;background:#e8f5ec}
    .sd-klapp .sd-neu{position:static;font-style:normal;font-weight:900;font-size:.9em;background:#e2553f;color:#fff;border-radius:8px;padding:0 5px}
    .sd-aufgabe .sd-grund{display:block;margin-top:3px;color:#a4471f;font-weight:800;font-size:calc(12.5px*var(--fs,1)*var(--sk,1))}
    .sd-aufgabe .sd-knopf{margin:6px 0 0 0;min-height:36px;padding:6px 14px;font-size:calc(13.5px*var(--fs,1)*var(--sk,1))}
    .sd-ort{flex:0 1 auto!important;min-width:0;display:block;line-height:22px;padding:2px 10px;border-radius:999px;background:#0b231bcc;color:#fff;font-size:calc(11.5px*var(--fs,1)*var(--sk,1));font-weight:700;pointer-events:none;white-space:nowrap}
    .sd-ort:empty{display:none!important}
    @media (max-width:380px){ .sd-ort-zeit{display:none} }
    .sd-plus{position:fixed;z-index:9000;display:flex;align-items:center;gap:3px;padding:3px 9px 3px 5px;border-radius:999px;background:#fffaf0;color:#1d5a30;
      font-family:"Baloo 2",sans-serif;font-weight:800;font-size:calc(15px*var(--fs,1)*var(--sk,1));box-shadow:0 3px 10px #0005;pointer-events:none;white-space:nowrap}
    .sd-plus svg{width:20px;height:20px}
    .sd-ort .sd-dorfname{color:#ffd98a}
    .sd-panel{padding:8px 10px;min-height:0;border-radius:14px;max-height:44vh;overflow-y:auto;box-shadow:0 -2px 12px #0003}
    .sd-panel h3{margin:0 34px 4px 0;font-size:calc(14.5px*var(--fs,1)*var(--sk,1))}
    .sd-panel p{font-size:calc(13.5px*var(--fs,1)*var(--sk,1));margin-bottom:5px}
    .sd-zu{top:4px;right:4px;width:30px;height:30px;font-size:19px}
    .sd-bauen,.sd-bauen.viele{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:6px 2px 2px;margin:0 -2px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}
    .sd-bauen::-webkit-scrollbar{display:none}
    .sd-bau,.sd-bauen.viele .sd-bau{flex:0 0 74px;min-height:0;padding:5px 3px 4px;gap:0;border-radius:11px;scroll-snap-align:start}
    .sd-bau svg,.sd-bauen.viele .sd-bau svg{width:30px;height:30px}
    .sd-bau b,.sd-bauen.viele .sd-bau b{font-size:calc(11.5px*var(--fs,1)*var(--sk,1));line-height:1.15;text-align:center;max-width:100%;hyphens:auto;-webkit-hyphens:auto;overflow-wrap:anywhere}   /* «Schmelz-ofen» trennt statt über den Rand */
    .sd-bau .sd-wozu{font-size:calc(10px*var(--fs,1)*var(--sk,1));text-align:center}
    .sd-bau small{font-size:calc(10.5px*var(--fs,1)*var(--sk,1))}
    .sd-bau:disabled small{color:#a3322a}
    .sd-bau .sd-neu{top:-5px;right:-2px;font-size:calc(9.5px*var(--fs,1)*var(--sk,1));padding:0 5px}
    /* Bauliste kompakt: Bild und Preis in einer Zeile, darunter Name und eine Zeile «wozu»; «Neu» als roter Punkt */
    .sd-bau,.sd-bauen.viele .sd-bau{flex:0 0 72px;width:72px;min-width:0;display:grid;grid-template-columns:24px auto;grid-template-areas:"bild preis" "name name" "wozu wozu";
      justify-content:center;align-items:center;column-gap:2px;padding:4px 2px 3px}
    .sd-bau > svg{grid-area:bild;width:24px;height:24px}
    .sd-bau > .abzeichen{grid-area:preis;margin:0;gap:1px;font-size:calc(11px*var(--fs,1)*var(--sk,1));padding:0 4px 0 1px}
    .sd-bau > .abzeichen svg{width:13px;height:13px}
    .sd-bau > b{grid-area:name;margin-top:1px}
    .sd-bau > .sd-wozu{grid-area:wozu;white-space:nowrap;font-size:calc(10px*var(--fs,1)*var(--sk,1))}
    .sd-bau > .sd-neu{top:3px;right:3px;width:9px;height:9px;padding:0;border-radius:50%;font-size:0;box-shadow:0 0 0 2px #fff}
    /* Bauliste lesbar (Matty, 6.12.2026: «verschlimmbessert»): Bild gross oben, darunter Name, was es bringt, Preis zuunterst.
       Farbe des Zeitalters als Rahmen statt als Streifen; der Pfeil der Aufgabe als gelber Ring aussen */
    .sd-bau,.sd-bauen.viele .sd-bau{flex:0 0 94px;width:94px;grid-template-columns:1fr;grid-template-areas:"bild" "name" "wozu" "preis";
      justify-items:center;row-gap:2px;padding:5px 3px 6px;border:2.5px solid var(--zf,#e3d7bf)}
    .sd-bau::before{content:none}
    .sd-bau > svg,.sd-bauen.viele .sd-bau > svg{width:36px;height:36px}
    .sd-bau > .sd-rate{max-width:calc(100% - 10px);display:flex;justify-content:center}
    .sd-bau > .sd-rate .abzeichen{font-size:calc(11px*var(--fs,1)*var(--sk,1));padding:0 5px 0 1px;white-space:nowrap}
    .sd-bau > .sd-rate .abzeichen svg{width:13px;height:13px}
    .sd-bau > .abzeichen{grid-area:preis;margin-top:2px;background:#fde4df;color:#9b2a20;box-shadow:none;border:1.5px solid #e9a79f;
      font-size:calc(12.5px*var(--fs,1)*var(--sk,1));font-weight:900;padding:1px 7px 1px 2px}
    .sd-bau > .abzeichen svg{width:15px;height:15px}
    .sd-bau.sd-zeig{border-color:var(--zf,#e3d7bf)!important;border-width:2.5px!important;box-shadow:0 0 0 3px #f5b73d}
    .sd-meldung{padding:7px 10px;border-radius:11px;font-size:calc(13.5px*var(--fs,1)*var(--sk,1))}
    /* Nie zu viel Text über der Karte: Aufgabe, Meldung und Panel haben eine Höchsthöhe und scrollen sonst */
    .sd-aufgabe{max-height:min(30vh,230px);overflow-y:auto;padding-bottom:0;border-bottom:6px solid transparent;overscroll-behavior:contain;scrollbar-width:thin}
    #siedlung.sd-gewaehlt .sd-aufgabe{max-height:min(19vh,150px)}
    .sd-meldung{line-height:1.35;box-sizing:content-box;max-height:calc(3 * 1.35em);padding-bottom:0;border-bottom:7px solid transparent;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
    .sd-panel{max-height:34vh}
    /* Quer (Schul-PC mit 1280×720 → im Browser ~600 px hoch, Handy quer, Breitbild): Spalte links mit Zählern,
       Aufgabe, Meldung und Feld-Info, rechts die Karte über die ganze Höhe – sonst bleibt für die Karte kaum Platz */
    @media (min-width:640px) and (min-aspect-ratio:5/4){
      #siedlung{display:grid;grid-template-columns:minmax(250px,min(32vw,380px)) minmax(0,1fr);grid-template-rows:auto auto auto auto minmax(0,1fr);column-gap:12px;row-gap:8px}
      #siedlung > *:not(.sd-zeitsprung){max-width:none;margin:0}
      #siedlung > .sd-kopf{grid-column:1;grid-row:1}
      #siedlung > .sd-metall{grid-column:1;grid-row:2}
      #siedlung > .sd-aufgabe{grid-column:1;grid-row:3;max-height:38vh}
      #siedlung.sd-gewaehlt > .sd-aufgabe{max-height:30vh}
      /* Meldung steht in der Spalte (nicht über der Karte); siehe meldungPlatz() */
      #siedlung > .sd-meldung{grid-column:1;grid-row:4;position:relative;left:auto;right:auto;top:auto;width:auto}
      /* Gute Meldung ist sonst eine Pille mitten über der Karte (left:50 %, translateX(-50 %)). In der Spalte rutschte
         sie damit halb aus dem Bild: hier normal breit, ohne Verschieben */
      #siedlung > .sd-meldung.gut{left:auto;bottom:auto;transform:none;width:auto;max-width:none;border-radius:12px;animation:sd-toast-spalte .35s ease-out}
      @keyframes sd-toast-spalte{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
      #siedlung > .sd-panel{grid-column:1;grid-row:5;align-self:start;max-height:100%;overflow-y:auto}
      #siedlung > .sd-brett{grid-column:2;grid-row:1 / 6;min-height:0}
    }
    /* Handy quer (wenig Höhe): alles etwas kleiner */
    @media (min-width:640px) and (min-aspect-ratio:5/4) and (max-height:500px){
      #siedlung{--sk:.9;row-gap:5px;padding-top:calc(env(safe-area-inset-top) + 5px);padding-bottom:calc(env(safe-area-inset-bottom) + 5px)}
      .sd-kopf .sd-werte{grid-template-columns:repeat(2,1fr);gap:4px}   /* schmale Spalte: Zähler 2 × 2 */
      .sd-wert{min-height:28px}
      .sd-wert svg{width:16px;height:16px}
      .sd-einst{width:34px;height:34px;align-self:start}
    }
    /* Breitbild (Full HD und mehr): Spalte breiter, Schrift grösser – die Karte ist ohnehin gross */
    @media (min-width:1600px) and (min-height:850px) and (min-aspect-ratio:5/4){
      #siedlung{--sk:1.14;grid-template-columns:minmax(380px,460px) minmax(0,1fr);column-gap:20px;padding:14px 16px}
      .sd-wert{min-height:46px}
      .sd-wert svg{width:24px;height:24px}
      .sd-einst{width:46px;height:46px}
    }
    /* Kleine Handys hochkant: etwas kleinere Schrift, damit die Aufgabe nicht 4 Zeilen braucht */
    @media (max-width:380px) and (max-aspect-ratio:5/4), (max-height:680px) and (max-aspect-ratio:5/4){
      #siedlung{--sk:.93}
    }
    /* Fensteranordnung «Kompakt» */
    body[data-fenster="kompakt"] #siedlung{--sk:.88;gap:5px;row-gap:5px;padding-top:calc(env(safe-area-inset-top) + 5px);padding-bottom:calc(env(safe-area-inset-bottom) + 5px)}
    body[data-fenster="kompakt"] .sd-wert{min-height:32px;border-radius:10px;gap:3px}
    body[data-fenster="kompakt"] .sd-wert svg{width:18px;height:18px}
    body[data-fenster="kompakt"] .sd-einst{width:34px;height:34px;border-radius:10px}
    body[data-fenster="kompakt"] .sd-einst svg{width:18px;height:18px}
    body[data-fenster="kompakt"] .sd-aufgabe{padding-top:5px;padding-right:9px;border-radius:12px}
    body[data-fenster="kompakt"] .sd-panel{padding:6px 10px;min-height:0;max-height:26vh;border-radius:12px;cursor:pointer}
    body[data-fenster="kompakt"] .sd-meldung{max-height:calc(2 * 1.35em)}
    /* Grüne Meldung: mehrzeilig als abgerundete Karte statt Pille (Pille schnitt Ecken ab, Flex-Zentrierung schob die erste Zeile nach oben weg) */
    .sd-meldung.gut{display:block;border-radius:14px;padding:7px 14px 0;text-align:center;max-height:calc(4 * 1.35em)}
    /* Ort-Chip zweizeilig: Dorfname oben, Zeitalter darunter – nichts mehr mit «…» abgeschnitten */
    .sd-ort{flex:0 0 auto!important;line-height:1.15;padding:3px 11px;border-radius:12px;text-align:center}
    .sd-ort .sd-dorfname,.sd-ort-zeit{display:block}
    .sd-ort-zeit{font-size:.86em;font-weight:600;opacity:.85}
    @media (max-width:370px){ .sd-ort-zeit{display:none} }
    body[data-fenster="kompakt"] .sd-leiste{bottom:5px}
    @media (min-width:640px) and (min-aspect-ratio:5/4){
      body[data-fenster="kompakt"] #siedlung{grid-template-columns:minmax(230px,min(26vw,310px)) minmax(0,1fr)}
      body[data-fenster="kompakt"] #siedlung > .sd-panel{max-height:100%}
    }
    @media (min-width:1600px) and (min-height:850px) and (min-aspect-ratio:5/4){
      body[data-fenster="kompakt"] #siedlung{--sk:1;grid-template-columns:minmax(320px,380px) minmax(0,1fr)}
    }
    /* Schnee auf Bäumen und Dächern im Winter (Variable wird in die <use>-Kopien vererbt) */
    .sd-schnee{fill:#f4f8fb;opacity:var(--schnee,0);transition:opacity 1.2s}
    .sd-brett.winter{--schnee:.95}
    /* Glitzern im Wasser; steht still bei «Bewegung aus» oder «Bewegung reduzieren» */
    .sd-welle{animation:sdWelle 3.4s ease-in-out infinite alternate;animation-play-state:var(--bewegung,running)}
    .sd-welle.zwei{animation-duration:4.2s;animation-delay:-1.6s}
    @keyframes sdWelle{from{opacity:.4}to{opacity:1}}
    body[data-anim="0"] .sd-brett,body[data-anim="0"] #siedlung{--bewegung:paused}
    @media (prefers-reduced-motion:reduce){.sd-brett,#siedlung{--bewegung:paused}}
    .sd-vogel{pointer-events:none}
    .sd-brett::after{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;opacity:0;transition:opacity 1.2s;
      background:radial-gradient(circle at 20% 30%,#fff 0 1.3px,transparent 2px) 0 0/46px 52px,radial-gradient(circle at 70% 60%,#fff 0 1px,transparent 1.6px) 0 0/34px 38px,linear-gradient(#e4f3ff38,#f0f8ff4a)}
    .sd-brett.winter::after{opacity:1;animation:sdSchnee 9s linear infinite}
    @keyframes sdSchnee{to{background-position:20px 104px,-12px 76px,0 0}}
    @media (prefers-reduced-motion:reduce){.sd-brett.winter::after,.sd-leute.freude{animation:none}}
    @keyframes sdZeit{from{opacity:0;transform:scale(.92);filter:blur(3px)}to{opacity:1;transform:none;filter:none}}
    .sd-startwahl{grid-column:1/-1;margin-top:4px}
    .sd-startwahl summary{cursor:pointer;font-weight:800;color:var(--grau,#6b6255);font-size:calc(13px*var(--fs,1)*var(--sk,1));padding:6px 2px;list-style-position:inside}
    .sd-code-zeile{display:flex;gap:6px;margin-top:4px}
    .sd-code-zeile input{flex:1;min-width:0;min-height:44px;border-radius:12px;border:2px solid #e3d7bf;padding:0 12px;font:800 calc(20px*var(--fs,1)*var(--sk,1))/1 "Baloo 2",monospace;letter-spacing:.3em;text-transform:uppercase;color:#192f36;background:#fff}
    .sd-code-zeile input:focus{outline:none;border-color:#f5b73d;box-shadow:0 0 0 3px #f5b73d55}
    .sd-code-zeile .sd-knopf{margin:0}
    .sd-code-info{margin:6px 2px 0;font-size:calc(12.5px*var(--fs,1)*var(--sk,1));font-weight:700;color:#5f5547}
    .sd-code-falsch{color:#a3322a}
    #d-wahlen .sd-code-einloesen{background:#f5b73d;color:#3d2a00;border:0;box-shadow:0 3px 0 #c98f2a;width:auto;flex:none}
    #d-wahlen .sd-code-zurueck{display:inline;background:none;border:0;box-shadow:none;min-height:0;width:auto;padding:4px 0;color:#7a6a55;text-decoration:underline;font-weight:700}
    .sd-code-ok{color:#1d5a30}
    .sd-code-zurueck{border:0;background:none;color:#7a6a55;text-decoration:underline;font:inherit;font-weight:700;padding:4px 0}
    .sd-code-karte{display:grid;justify-items:center;gap:2px;margin:10px 0;padding:10px;border-radius:12px;background:#fff6dc;border:2px dashed #f5b73d;color:#3d2a00}
    .sd-code-karte b{font:800 calc(28px*var(--fs,1)*var(--sk,1))/1.1 "Baloo 2",monospace;letter-spacing:.25em}
    .sd-code-karte small{font-size:calc(12px*var(--fs,1)*var(--sk,1));color:#6b5a3a;text-align:center}
    .sd-startwahl button{display:grid;grid-template-columns:auto 1fr;align-items:baseline;gap:8px;text-align:left;padding:8px 10px;min-width:0;border-radius:12px;border:2px solid #e3d7bf;background:#fff;color:#192f36;font:inherit}
    .sd-startwahl button span{font-size:calc(12px*var(--fs,1)*var(--sk,1));color:#7a6a55;font-weight:700}
    .sd-startwahl button[aria-checked="true"]{border-color:#f5b73d;background:#fff6dc;box-shadow:0 0 0 2px #f5b73d55}
  `;
  document.head.append(stil);

  // Für das 3D-Brett (dorf-3d.js): alles, was es zum Zeichnen braucht – nur lesen, die Logik bleibt hier
  function zustand3d(){
    const z = Z(), err = erreicht();
    return {err, typ:z.typ, geb:z.geb, sicht:heute ? new Set(Array.from({length:N}, (_, k) => k)) : sichtbar(err), epoche:z.epoche, axt:z.axt || 0, heute, besuch,
      wild, kunde:z.kunde, auswahl, liste:z.liste, arbeit:z.arbeit, winter:istWinter(), leute:z.leute, seed:z.seed, holz:z.holz, holzPlatz:holzPlatz(),
      sammelbar:i => sammelbar(i, err) && nussBereit(i), kann:i => faellbar(i, err) || baubar(i, err) || minebar(i, err), zeiger:zeiger().felder, nachbar:z.nachbarGefunden && z.epoche < 4 ? z.nachbar : -1, reuse:i => fischtAmWasser(i) ? reuseStand(i) / WERTE.reuseMax : -1, bohnerz:z.bohnerz || [], upg:z.upg || {}, jahr:jahrLaeuft() ? imJahr() / WERTE.sommerS : -1,
      ...(() => { const p = personal(); return {besetzt:[...p.besetzt], frei:p.frei}; })(),
      haendler:(() => { const h = z.haendler, st = h && (h.da || h.weg > 0) ? haendlerStand() : -1;   // Händler im 3D-Dorf
        return st >= 0 ? {art:h.art || haendlerArt(), da:!!h.da, stand:st, geduld:h.geduld ?? 3, neu:haendlerNeu()} : null; })()};
  }
  window.__erzweltSiedlung = {version:VERSION, pflanzUhr:() => ({...pflanzUhr}), holzfaellerZiel:i => holzfaellerZiel(i), pflanzOrt:i => pflanzOrt(i), werte:WERTE, nachbarOrt, holzNot:() => ({imWald:holzImWald(), bedarf:holzBedarf(), doppelt:waldDoppelt}), holzPruefen, tonErlaubt:() => !!ebene && !ebene.hidden && !besuch && !pausiert(), meldeLog:() => meldeLog.join(" | "), zustand3d, zeiger:() => zeiger(), bauListe:() => bauListe(), bild:i => bild(i), pfahlbau:i => istPfahlbau(i), START, SP, ZE, pruefen, starten, neu, neueKarte, erreicht:() => erreicht(), personal:() => personal(),
    name:() => (S && S.siedlung && S.siedlung.name) || "", vorratSchutz:() => vorratSchutz(), sicht:() => [...sichtbar(erreicht())], nachbarn, abstand, laeuft:() => !!(S && S.siedlung && S.siedlung.aktiv && !S.siedlung.fertig), barren:() => (S.siedlung && S.siedlung.barren) || 0,
    barrenZahlen:n => { const z = S.siedlung; if (!z || (z.barren || 0) < n) return false; z.barren -= n; aufgabeStand = ""; return true; }, upg:UPG,
    schritt:dt => schritt(dt), istWinter:() => istWinter(), stufe:() => stufe(), feuerProS:() => feuerProS(), zeitsprungKarte:art => zeitsprungKarte(art), nameZeigen:() => nameZeigen(), fragenZeigen:(ep, nr) => fragenZeigen(ep, nr), still:i => stillgelegt(i), kundeAnteil:() => kundeAnteil(), wildZeigen:(i, art) => { wild = {i, art, rest:WERTE.wildDa}; gezeichnet = ""; }, wild:() => wild, tun, feldTippen, aktuellerSchritt:() => schritte()[aktuellerSchritt()][0], fragen:FRAGEN, START, N};
})();
