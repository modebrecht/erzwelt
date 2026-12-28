"use strict";
/* ============================================================
   Siedlung: Werte und feste Listen (Spielbalance, Gebäude, Verbesserungen, Tausch, Schwierigkeit, Namen).
   Nur Daten, keine Logik und kein Zeichnen. siedlung.js holt sie über window.__erzweltSiedlungWerte.
   Lädt vor siedlung.js (patches.json).
   ============================================================ */
(function(){
  const TYPEN = "wdglbfeh";                     // Wald, dicht, Wiese (grass), Lichtung, Bach, Fels, Erz im Fels, Haselstrauch
  const GEBAEUDE = ["feuer", "huette", "brunnen", "feld", "jaeger", "holzfaeller", "lager", "mine", "ofen", "handel", "stall", "speicher", "raeucher", "bruecke", "steg", "grube", "koehler", "rennofen", "schmiede", "wasserrad", "spinnerei", "kontor", "bahnhof", "dampf", "schule"];
  const MIT_PERSON = ["brunnen", "feld", "jaeger", "stall", "holzfaeller", "grube", "koehler", "rennofen", "schmiede", "spinnerei", "kontor", "dampf", "schule", "mine", "ofen", "handel", "steg"];
  // Eisenzeit: der Händler wartet nur noch auf Barren (kein Zinn mehr nötig) – braucht keine Person
  // Ab der Industrialisierung (um 1850) kommen Erz, Kohle, Eisen und Metalle mit der Bahn: die alten Werke
  // bleiben stehen, aber stillgelegt (keine Arbeit, kein Ertrag, grau)
  const ALTE_WERKE = ["grube", "koehler", "rennofen", "handel", "mine", "ofen"];
  const WERTE = {
    start:{holz:15, wasser:15, nahrung:15, leute:3},
    // Baukosten in Holz (30.11.: verdoppelt – eine Epoche darf 20–30 Minuten dauern, Holz soll knapp sein)
    kosten:{huette:30, brunnen:24, feld:30, jaeger:24, stall:50, holzfaeller:40, lager:30, speicher:40, raeucher:50, mine:60, ofen:50, handel:40, steg:36, grube:30, koehler:40, rennofen:50, schmiede:40, wasserrad:40, spinnerei:60, kontor:50, bahnhof:70, dampf:60, schule:50},
    lagerBasis:60, lagerPlus:100,
    arbeit:{w:14, d:22}, ertrag:{w:8, d:13}, proBaum:2,
    brunnen:.55, brunnenBach:1.5, feld:.45, holzfaellerArbeit:.6, holzfaellerReichweite:4, holzfaellerReichweitePlus:1, pflanzS:25,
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
    garnPreis:3, garnVerkauf:10, verkaufZiel:25, platzArbeiter:15, ziel4:80, startBaumwolle:25, startFranken:20,
    grube:.25, koehler:.3, koehlerHolz:2, koehlerReserve:25, kohleMax:30, eisenMax:20, rennofen:.15, warnS:45, rennErz:1, rennKohle:2, eisenZiel:12, eisenAxt:5, platzKelten:10, ziel3:45, niederwaldPlus:4
  };
  // Dorfnamen (Vorschlag beim Start) und Namen für neue Leute (erfunden; echte Namen aus der Steinzeit kennt man nicht)
  const DORFNAMEN = ["Bachwil", "Eibenau", "Birkenhof", "Steinach", "Erlenbach", "Seewil", "Haselberg", "Moosrain"];
  // 100 alt klingende Namen, je 50 weiblich und 50 männlich (Matty, 29.11.2026); Wiborada, Verena, Regula, Gallus, Otmar,
  // Notker, Fridolin und Meinrad sind alte Schweizer Heiligennamen. Neue Leute bekommen zufällig einen freien Namen.
  const NAMEN_W = ["Annelore", "Hildegard", "Gertrud", "Adelheid", "Mechthild", "Kunigunde", "Walburga", "Irmgard", "Hedwig", "Ottilie", "Brunhilde", "Gisela", "Roswitha", "Liselotte", "Erna", "Frieda", "Hermine", "Elfriede", "Waltraud", "Gunhild", "Ida", "Berta", "Klothilde", "Rosalinde", "Wilhelmine", "Theresia", "Notburga", "Reinhild", "Sieglinde", "Ursula", "Margarete", "Agathe", "Ludmilla", "Mathilde", "Edeltraud", "Hiltrud", "Irmtraud", "Kreszentia", "Leokadia", "Philomena", "Wiborada", "Verena", "Regula", "Odilia", "Hulda", "Gundula", "Amalie", "Josefa", "Kunhild", "Elsbeth"];
  const NAMEN_M = ["Adalbert", "Bertold", "Eberhard", "Gottfried", "Hildebrand", "Kunibert", "Leopold", "Meinrad", "Notker", "Ortwin", "Rupert", "Siegfried", "Theobald", "Ulrich", "Wolfram", "Arnold", "Burkhard", "Dietrich", "Engelbert", "Fridolin", "Gebhard", "Hartmut", "Ingolf", "Konrad", "Lambert", "Gerold", "Oswald", "Pankraz", "Reinhold", "Sebald", "Traugott", "Volkmar", "Walther", "Wendelin", "Wigbert", "Alois", "Benedikt", "Eusebius", "Gallus", "Hermann", "Isidor", "Jodok", "Kasimir", "Ludwig", "Magnus", "Otmar", "Rochus", "Severin", "Vinzenz", "Xaver"];
  // Verbesserungen je Gebäudeart (gelten für alle Gebäude dieser Art). Kosten in Holz, Nahrung oder Bronze.
  const UPG = [
    {id:"holztransport", geb:"holzfaeller", ep:1, kosten:{holz:25}},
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
    // Matty: Schon Einfach ist anspruchsvoll, Mittel/Schwer nicht viel schwerer.
    einfach:{start:25, verbrauch:.7, essen:.75, wachsenS:14, winter:1.5, vorrat:40, verderb:.5, einladen:15, kunde:{n:5, s:3, felder:4}, bruecke:20, wald:3},
    // Mittel kürzer (Matty, 9.12.2026: ganzes Dorf dauerte 60–70 Min.): wachsenS 18 → 15 und wald 2 → 3 – Wachsen und
    // Holz für den Rennofen waren die langen Wartezeiten. Das allein brachte nichts Messbares, darum (Matty «A»):
    // Bauen wie auf Einfach – Brücke 30 → 20 Holz, Feuerholz wie Einfach (feuer .7; vorher verbrauch 1 auch fürs Feuer:
    // 43 % mehr Holz verbrannt). Essen (verbrauch × essen), Winter (× 1.75 statt × 1.5, bis 22.12. × 2) und Verderb bleiben schwerer.
    // 19.12.2026 (Matty, E2 aus docs/ANALYSE-2026-12-19.md): essen .8 → .7 – auch nach «A» dauerte das Dorf 62 Min.,
    // Nahrung 0 in 20 % der Eisenzeit, Kundschafter wartete 4 Min. auf Proviant. Weniger Leute fürs Essen = mehr fürs Holz.
    // 22.12.2026 (Matty): winter 2 → 1.75 – Industrialisierung auf Mittel 17 Min. (Spinnerei, Dampfmaschine im Winter
    // warten auf Holz); bleibt kälter als Einfach (1.5), «Kalte Winter» stimmt weiter.
    mittel:{start:15, verbrauch:1, feuer:.7, essen:.7, wachsenS:15, winter:1.75, vorrat:30, verderb:1, einladen:20, kunde:{n:10, s:5, felder:3}, bruecke:20, wald:3},
    // Schwer = Mittel (Matty, 7.12.2026: einfacher zu pflegen). Bis 9.12. kosteten Bauwerke auf Schwer 10 % mehr Holz
    // (bauHolz 1.1); mit «A» kostet Bauen auf Mittel und Schwer wie auf Einfach. Schwer ist im Dorf jetzt gleich wie
    // Mittel, in der Firma bleibt es schwerer.
    schwer:null
  };
  STUFEN.schwer = {...STUFEN.mittel, kunde:{...STUFEN.mittel.kunde}};

  window.__erzweltSiedlungWerte = {TYPEN, GEBAEUDE, MIT_PERSON, ALTE_WERKE, WERTE, DORFNAMEN, NAMEN_W, NAMEN_M, UPG, TAUSCH, STUFEN};
})();
