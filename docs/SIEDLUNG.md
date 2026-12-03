# Epochen – Siedlung vor der Rohstoff-Firma (Branch `gamification`)

Idee Matty 29.11.2026: mehr Gamification wie «Forest Nothing». Das Spiel erzählt die
Geschichte der Rohstoffe als Epochen; jede Epoche wird über ein Geschichtskapitel freigeschaltet.

| Epoche | Stand | Inhalt | Freischaltung |
|---|---|---|---|
| 1 Siedlung (Steinzeit, Alpen) | **gebaut** (`siedlung.js`) | Sechseck-Karte mit Wald und Nebel; Lagerfeuer, Brunnen, Feld, Hütte, Holzfäller; Steinbeil → geschliffenes Steinbeil → Kupferbeil | 10 Leute + Kapitel «Ötzi» richtig |
| 2 Metall (Bronzezeit) | **gebaut** | gleiche Karte, Berge mit grünem Kupfererz sichtbar; Weg freifällen, Mine, Schmelzofen (Erz + Holz → Kupfer), Handelsplatz (2 Nahrung → 1 Zinn von weit her), Bronze 9 Kupfer + 1 Zinn → 10, Bronzeaxt (30 Bronze, ×2,5) | Kapitel «Bronze» und «Eisen» (Eisenaxt ×3) |
| 3 Welt (heute) | **gebaut** (`nebel.js`) | Start Europa, Wolkendecke über den anderen Kontinenten (in die Wolken tippen startet die Reise), Expeditionen nach Seeweg (Nordamerika 35'000 / 3 Tage, Afrika und Südamerika 50'000 / 5, Asien 80'000 / 8, Australien 90'000 / 9), Expeditions-Aufgabe vor dem Tutorial, neue Zinnmine Bisie (DR Kongo); Einführung schlägt nur Erkundetes vor → Ladekabel: Katanga, Boké, Bisie (Afrika) + Raffinerie Pori, Fabrik Dresden (Europa) | – |

## Regeln Epoche 1
- Sanftes Überleben: ohne Wasser/Nahrung/Holz wächst das Dorf nicht, Durst halbiert die Arbeit. Niemand stirbt.
- Gebäude mit Arbeit (Brunnen, Feld, Holzfäller) brauchen je 1 Person; freie Leute fällen angetippte Bäume.
- Brunnen neben dem Bach ×1,5. Neue Familie alle 25 s, wenn Wasser, Nahrung, Holz und Platz reichen.
- Hauptspiel-Zeit steht still; Siedlung pausiert bei offenem Fenster.
- Dauer (Simulation, schneller Spieler): ≈ 4 Minuten bis 10 Leute; Klasse geschätzt 8–10 Minuten + Ötzi-Kapitel.
- Start: Wahl «Steinzeit-Siedlung / Gegenwart» im Schwierigkeits-Dialog, **Standard «Steinzeit»** (Matty 29.11.2026); das Gerät merkt sich danach die letzte Wahl (META.startWahl).
  Tests, die direkt ins Hauptspiel wollen, tippen vorher «Gegenwart» (`[data-sd-start="gegenwart"]`).
- Zustand `S.siedlung`, geprüft beim Import (`__erzweltSiedlung.pruefen`). Test: `tests/e2e/siedlung.mjs`.

## Dauer (Simulation, schneller Spieler)
- Epoche 1 ≈ 3,5–4 min, Epoche 2 ≈ 2,5 min; Klasse geschätzt zusammen 15–20 min inkl. drei Kapitel.

## Epoche 3 – Regeln
- Nur Spiele über die Siedlung haben Nebel (`S.nebel`); «Gegenwart» direkt = klassisches Spiel ohne Nebel (alle Tests).
- Pins unter Nebel sind ausgeblendet; Kamera fährt nie in den Nebel (Ziel-Fokus und zeigeAuf zeigen dann Europa + Afrika-Knopf).
- Expeditions-Karte unten über der Leiste (oben lässt sich die Karte nicht weiter herunterziehen – Europa liegt am oberen Rand).
- Erste Kette kostet ≈ CHF 770'000 statt 505'000 (Expedition + Raffinerie Pori teurer als Guangzhou); Startkapital 1,25 Mio reicht.
- Bisie: Erschliessung 115'000 (> Bangka 110'000), damit das klassische Tutorial weiter Bangka vorschlägt.

## Ergänzt (29.11.2026, Nachmittag)
- Jäger (Siedlung): Fleisch je nach Wald im Umkreis 2 (6+ Waldfelder = volle Beute) – Wald fällen senkt die Jagd, darum Felder. Wild (Reh, Wildschwein, Steinbock am Fels) erscheint alle ~35 s für 12 s; Antippen +8 Nahrung.
- «+CHF» über der Fabrik beim Verkauf (`geld-sichtbar.js`), gebündelt alle 2,5 s, Kasse leuchtet.
- Weitere Kontinente: Hinweis «Expedition nötig: …» sobald eine Fabrik ein Material ohne sichtbare Quelle braucht; «Ziel zeigen» fährt zum Expeditions-Knopf; Fabrik-Katalog zeigt «Braucht eine Expedition: …».
- Zertifikat: Abschnitt «Geschichte und Erkundung» (Siedlung, Bronze, erkundete Kontinente, Kapitel, Tieralbum).

- Leben im Dorf: Bewohner-Figuren (bis 14) am Feuer, bei Hütten und Gebäuden, neue Leute «ploppen» auf; Holzträger laufen nach jedem Fällen zum Feuer; Rauch über den Hütten. Eigene SVG-Ebene über dem Brett (wird beim Neuzeichnen des Bretts nicht gelöscht).

- Holzlager: Platz am Feuer 60 Holz, jedes Holzlager +100 (Kosten 15 Holz, ohne Person); Anzeige «Holz x/y»; Träger laufen zum nächsten Lager; zu viel Holz verfällt mit Meldung. Feuer verbrennt 0,06 Holz/s (≈ 3,6/min), Info im Panel.
- Dorf besuchen: Wissen → Geschichte «Dein Dorf besuchen» (nach dem Zeitsprung). Nur anschauen: Siedlung läuft nicht, Gegenwart steht still, nichts wird gespeichert; «Zurück in die Gegenwart».

## Didaktische Prüfung (29.11.2026)
Korrigiert: Zeitsprung nach der Eisenzeit «rund 2800 Jahre» (vorher fälschlich 5000); Jäger-Text ohne falsche Ursache («darum wurden sie Bauern») – stattdessen Ötzis letzte Mahlzeit (Steinbock, Hirsch, Einkorn); Kupferbeil «eines der ersten» statt «das erste» Metallwerkzeug; «Jungsteinzeit»; Holzkohle im Schmelzofen; «Erz = Gestein mit Metall»; Brücke Mine → Ofen (wie Raffinerie) → Metall; Europa «fördert wenig» statt «fast nichts»; China «verarbeitet bei vielen Elektronik-Rohstoffen den grössten Teil»; Bewilligung: Rohstoffe gehören den Ländern; Zeitsprung-Karte vergleicht Dorf · Bronze · Smartphone.

## Schwierigkeit und Winter (29.11.2026, Abend)
| | Einfach | Mittel | Schwer |
|---|---|---|---|
| Startvorrat Holz/Wasser/Nahrung | 25 | 15 | 10 |
| Verbrauch (Feuer, Wasser, Nahrung) | ×0,7 | ×1 | ×1,25 |
| Neue Person alle | 20 s | 25 s | 30 s |
| Feuerholz im Winter | +50 % | +100 % | +200 % |
| Sicher gelagerte Nahrung ohne Speicher | 40 | 30 | 20 |
| Verderben (Faktor) | ×0,5 | ×1 | ×1,5 |
| Erste Einladung (Nahrung) | 15 | 20 | 25 |
| Neues Kapitel in der Gegenwart | CHF 5'000 | CHF 10'000 | CHF 15'000 |
- Jahreszeiten ab der Aufgabe «Holzlager» (seit 30.11., vorher ab der ersten Hütte), in der Bronzezeit von Anfang an: 90 s Sommer, 30 s Winter. 10 s vorher Warnung «Leg Holz und Nahrung auf Vorrat», im Winter gibt das Feld nichts (Jagd geht weiter). Anzeige unten links auf dem Brett, Schnee (ohne Bewegung bei «Bewegung reduzieren»).
- Feuer-Info im Panel rechnet mit der Stufe (z. B. Mittel: etwa 4 Holz/min, im Winter etwa 7).
- Hütten heizen im Winter mit, je halb so viel wie das Feuer. Holz pro Winter (30 s) bei Feuer + 3 Hütten: Einfach ≈ 5, Mittel ≈ 9, Schwer ≈ 17. Meldung nennt den Gesamtverbrauch pro Minute.
- Wald ist endlich (20 Karten: 550–670 Holz; Bedarf Epoche 1+2 ≈ 320 / 360 / 440). Darum wachsen im Frühling bis 2 leere Lichtungen am Rand (≥ 3 Felder vom Feuer, neben Wald) wieder zu Wald – kein Steckenbleiben, und Lerninhalt «Wald wächst langsamer nach, als man ihn fällt».

## Verbesserungen, Stall, Barren, Kapitel der Reihe nach (29.11.2026, Abend)
- Verbesserungen je Gebäudeart, je +50 %, im Gebäude-Panel mit Vorschau «vorher → nachher pro Minute» und einem echten Fakt:
  Brunnen → Eimer und Seil (15 Holz) · Feld → Hakenpflug (25 Holz) · Jäger → Pfeil und Bogen (20 Holz), danach Jagdhund (15 Holz + 15 Nahrung, stellt Wild von allein) ·
  Mine → Feuersetzen (30 Holz) · Ofen → Blasebalg (10 Bronze) · Handel → Karren mit Rädern (10 Bronze). Verbesserte Gebäude tragen eine goldene Marke.
- Jedes Produktionsgebäude zeigt «Bringt etwa x … pro Minute».
- Neues Gebäude Stall (Ziegen und Schafe, 25 Holz, 1 Person): 0,35 Nahrung/s, auch im Winter.
- Barren: im Schmelzofen 5 Bronze → 1 Barren (frühes Geld). Händler: 1 Barren → 15 Nahrung. Übrige Barren beim Zeitsprung = Hortfund, je CHF 5000 (max. 20).
- Neuer Schritt «Barren» vor dem Kapitel Bronze. Kapitel Bronze kostet 1 Barren, Eisen 2 Barren (Händler erzählen die Geschichte).
- Kapitel im Wissen: eines nach dem anderen (erst nach richtiger Antwort im vorherigen). In der Gegenwart kostet jedes neue Kapitel CHF 10'000, richtig beim ersten Versuch gibt weiterhin CHF 15'000. Ötzi ist gratis. Alte Spielstände: angefangene Kapitel bleiben offen.
- Zertifikat: «Dorf verbessert: x von 7 · y Barren gegossen».
- Dorfname beim Start (8 Vorschläge als Knöpfe oder «Eigener Name …», nur Buchstaben/Zahlen, max. 20 Zeichen), änderbar am Lagerfeuer; steht in Aufgabe, Besuch und Zertifikat.
- Wachsen sichtbar: Balken am Leute-Zähler, im Panel «Nächste Person in x s» oder der Grund (ab Aufgabe 4). Neue Leute bekommen einen Namen aus 100 alt klingenden Namen (50 w, 50 m) – Meldung mit Funken und Ton.
- Familie einladen am Lagerfeuer: 20 Nahrung (+5 je Einladung, max. 60) + 10 Wasser → sofort 1 Person, wenn Platz frei ist.
- Abbauen (alle Gebäude ausser Feuer): zweimal tippen, halbes Holz zurück, die Person wird frei. Hütten nur, wenn danach alle Leute noch Platz haben.

## Schritt 1 «Dorf» (29.11.2026, Abend)
- Vorräte: bis 30 Nahrung sicher gelagert; Speicher (20 Holz) +50, Räucherhaus (25 Holz, 1,2 Holz/min) +50. Darüber verdirbt Nahrung: 0,8 %/s im Sommer, 0,2 %/s im Winter. Anzeige: gelber Rand am Nahrungs-Zähler, Hinweis im Panel, Meldung (wartet, bis andere Meldungen weg sind).
- Salz zum Pökeln (Bronzezeit, Verbesserung am Räucherhaus, 1 Barren): Räucherhäuser lagern doppelt so viel (Hallstatt).
- Pfahlbau: Hütte neben dem Bach wird zum Pfahlbau (eigenes Bild), fischt 5 Nahrung/min ohne Person; UNESCO-Fakt (56 von 111 Fundstellen in der Schweiz).
- Bootssteg mit Einbaum (30.11.2026): baubar am Ufer ab Aufgabe 7 (18 Holz), eine Person fischt 18 Nahrung/min (Winter halb). Mit dem Einbaum ist Wasser bis 3 Felder vom Steg befahrbar – Ufer und Haselsträucher dahinter werden ohne Brücke erreichbar. Fakt: über 4000 Jahre alter Einbaum aus dem Bodensee.
- Rind (Verbesserung am Stall, 15 Holz + 20 Nahrung): Stall +50 %; der Hakenpflug braucht jetzt zuerst ein Rind.
- Frage 1.3 vor der Bronzezeit: «Was gab es zu Ötzis Zeit noch nicht?» – Hühner (erst um 800 v. Chr.) und Kartoffeln (nach 1500 aus Südamerika).
- Fehler behoben: Seit der Jahreszeit-Anzeige wurde das Spielfeld ins kleine Jahreszeit-Symbol gezeichnet (Selektor `svg:not(.sd-leben)`), das Brett blieb stehen. Jetzt eigene Klasse `sd-feldkarte`; Test prüft es.

## Schritt 2 «Erkunden» (29.11.2026, Abend)
| | Einfach | Mittel | Schwer |
|---|---|---|---|
| Kundschafter: Kosten / unterwegs / deckt auf | 5 Nahrung / 3 s / 4 Felder | 10 / 5 s / 3 | 15 / 8 s / 3 |
| Brücke | 10 Holz | 15 | 20 |
| Wald wächst im Frühling nach | 3 Felder | 2 | 1 |
| Jäger deckt auf | 2 Felder rundum (alle Stufen) | | |
- Nebel als eine weiche Wand: alle Nebelfelder in einer weichgezeichneten Gruppe (`.sd-nebelwand`, SVG-Filter), darüber treibende Wolken; gewähltes Nebelfeld golden umrandet.
- Kundschafter: Nebelfeld am Rand antippen → schicken; bei Ankunft werden Ziel und Nachbarn sichtbar (gespeichert in `erkundet`), Meldung nennt Funde (Haselsträucher, Berg, Wasser). Immer nur einer unterwegs.
- Karte: Der Bach ist jetzt durchgehend (Lücken geschlossen), mit kleinem See in der Mitte (Pfahlbauten). Hinter dem Bach stehen 2 Haselsträucher (auf 50 geprüften Karten immer 2), erreichbar nur mit Brücke. Nüsse sammeln: +15 Nahrung, dann 60 s nachwachsen. Wald gesamt 490–620 Holz.
- Kapitel der Gegenwart hängen zusätzlich an Expeditionen: Goldküste, Kongo, Konfliktmineralien nach Afrika; Potosí, Chile, Lithium nach Südamerika; Seltene Erden nach Asien. Sperrkarte mit Knopf «Expedition … zeigen». Ohne Nebel (Start in der Gegenwart) keine Sperre.

## Das Dorf verwandelt sich (29.11.2026, Abend)
- Jungsteinzeit: Hütte aus Pfosten, Lehm und Flechtwerk; am Wasser Pfahlbau.
- Bronzezeit: Beim Zeitsprung werden alle Hütten zu Blockhäusern aus Rundholz auf Steinsockel (Platz 4 statt 3), kurze Wachs-Animation (nicht bei «Bewegung reduzieren»), Meldung. Vorbild Savognin-Padnal (GR): Blockbau, Kupferverhüttung, Rinder für Milch und Arbeit (Archäologischer Dienst GR, HLS). Steinhäuser bewusst nicht: gemauert wurde in der Schweiz erst mit den Römern.
- Gegenwart: Dorfbesuch mit Schalter «Damals / Heute». Heute: Lichtungen werden Wiesen, Hütten Häuser mit Ziegeldach, Feuer → Kirche, Brunnen → Dorfbrunnen, Stall → Scheune, Mine → Bergbau-Museum, Pfahlbau → UNESCO-Tafel; ganzes Tal sichtbar, gleicher Ausschnitt.

## Dorf in 3D (Branch `dorf-3d`, Schritt 1, 29.11.2026)
- `dorf-3d.js` zeichnet die Siedlung mit Three.js r128 (`vendor/three.min.js`, MIT) in die Brett-Fläche; Logik bleibt in `siedlung.js` (`zustand3d()`, `feldTippen`). Das SVG-Brett läuft unsichtbar weiter (Rückfall, Tests).
- Antippen per Raycast → `feldTippen(i)`; Wischen verschiebt, zwei Finger zoomen; Kamera rahmt das Erreichte plus zwei Felder.
- Grafikstufen hoch (Schatten 1024, bis 2× Pixel) / mittel (512, 1,25×) / tief (ohne Schatten, 1×), nach 1,2 s für 3 s gemessen (> 26 ms pro Bild → tiefer, auf «tief» → 2D). Höchstens 60 Bilder/s; steht, wenn das Dorf nicht sichtbar ist.
- 2D statt 3D: ohne WebGL, im automatischen Test (navigator.webdriver, ausser `?dorf3d=1`), Ansicht «heute», oder Schalter «2D» unten rechts (META.dorfGrafik).
- Noch 2D-Niveau oder einfach: Gebäude der Bronzezeit (Mine, Ofen, Handel einfach), Ansicht «heute», Holzträger, Upgrade-Marke. Schritt 2/3: alle Gebäude fein, Licht-Stimmung, Messung auf älterem Gerät.

## Fragen vor den Zeitsprüngen (Lernkontrolle)
- Vor «rund 1000 Jahre später» 2 Fragen, vor «rund 2800 Jahre später» 3 Fragen – zu dem, was das Kind im Dorf selbst erlebt hat (Vorräte, Kupferbeil, Handel/Zinn, Schmelzofen, Kette Mine → Verarbeitung → Produkt).
- Falsch: Antwort durchgestrichen, Hinweis ohne Lösung, nochmals wählen (kein Abzug). Richtig: kurze Erklärung, «Weiter».
- Gespeichert wird nur, ob die erste Wahl stimmte (`S.siedlung.fragen`); das Zertifikat zeigt «x von 5 beim ersten Versuch richtig».
- Für die Lehrperson: Die drei Geschichts-Kapitel (Ötzi, Bronze, Eisen) sind Pflicht für den Fortschritt. Für schwache Leser lohnt es sich, sie gemeinsam zu lesen oder vorzulesen; die Fragen eignen sich danach als Klassengespräch.

## Nächste Schritte
- Danach: «+CHF» über Fabriken, Auftragsbrett, sichtbar wachsende Standorte.

## Didaktische Prüfung Aufgabenkette (30.11.2026)
Geprüft mit einem automatischen Durchlauf auf dem Handy (390 px, Einfach): Text je Aufgabe, neue Bauknöpfe, Meldungen.

Steinzeit (jetzt 12 Aufgaben, je ein neues Element):
| Nr | Aufgabe | neu im Spiel |
|---|---|---|
| 1 | Baum fällen | Wald antippen |
| 2 | Brunnen | Wasser |
| 3 | Feld oder Jäger | Nahrung |
| 4 | Hütte | Platz für Leute |
| 5 | Geschliffenes Steinbeil (30 Holz) | Werkzeug; Zeiger auf Wald, solange Holz fehlt |
| 6 | Holzfäller | Gebäude arbeitet allein |
| 7 | Holzlager | Jahreszeiten beginnen hier; Holzvorrat |
| 8 | Speicher | Nahrungsvorrat, Verderben |
| 9 | Brunnen verbessern (Eimer, 15 Holz) | Verbesserungen |
| 10 | 13 Leute (30.11.: Hütte für 5, Ziel je Epoche 12–16 min) | Stall, Räucherhaus, Bootssteg kommen einzeln dazu (je mit Meldung «Neu: …») |
| 11 | Kapitel Ötzi | – |

Vorher: Aufgabe «10 Leute» schaltete 5 Gebäude auf einmal frei und erklärte Wachsen, Verbessern und den Feuer-Überblick in einem Text; der Winter kam schon ab der ersten Hütte, mitten in «Steinbeil», ohne dass Vorräte ein Thema waren; Verbessern wurde nie geübt.

Bronzezeit (10 Aufgaben, war schon je ein Element): neu
- **Fehler behoben:** Im Frühling wuchs Wald auf den äussersten Lichtungen nach – genau auf dem gefällten Weg zum Erz. Die Mine war abgeschnitten, die Aufgabe sprang auf «1/10 Fälle dir einen Weg» zurück. Jetzt wächst kein Wald, der ein Gebäude oder den Weg zum Erz abschneidet (Test in siedlung-modi.mjs, schlägt mit altem Code fehl).
- Metall-Zähler erscheinen nacheinander (Erz ab Start, Kupfer mit dem Ofen, Zinn mit dem Handel, Bronze, Barren mit ihrer Aufgabe) statt fünf Nullen auf einmal.
- «Sammle 30 Bronze» nennt den Grund, wenn nichts entsteht (niemand arbeitet in Mine/Ofen/Handel, Holz für Holzkohle fehlt, Nahrung für den Händler fehlt).
- Start mit Code: Namensdialog passt zum fertigen Dorf (vorher «haben ein Feuer gemacht»).

Meldungen: Winter-Warnung und Frühlings-Erklärung nur im ersten Jahr lang, danach kurz; «so überlebten die Menschen damals» statt «in der Steinzeit» (kam auch in der Bronzezeit); volles Holz mit Lager: «Baue ein weiteres Holzlager».
