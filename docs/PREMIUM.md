# Premium pass – quality backlog
Goal: lift the weakest content, performance, graphic readability and language coverage, one ~1 h pass at a time.
Für Erzwelt zusätzlich als eigener Track: **Didaktik** – stimmt, was das Spiel erklärt, mit dem überein, was es rechnet?

## Project facts (read by the continue-premium skill)
- Repo / local path: `modebrecht/erzwelt` (GitHub), lokal `/home/claude/erzwelt`
- Stack: ein HTML-Kern (`erzwelt-core.html`) + Patch-Dateien (`*.js`, `module/*.js`) in der Reihenfolge von `patches.json`; `scripts/build-standalone.mjs` packt alles gzip-komprimiert in `index.html`. Kein Framework, kein Bundler.
- Where assets live: `assets/` (Intro-Bilder, WebP-Bündel), `audio/` (Musik OGG/MP3 mit Prüfwert im Namen), Soundeffekte per Web Audio in `erfolg-feier.js`, Karte/Landschaft als SVG im Code.
- Where texts live: `texte.de.js` (Schlüssel → Text, `textVon`), Ortsinfos in `karteninfo-daten.js`; offene Punkte in `docs/texte-offen.md`. Zielgruppe: Sek B, 8./9. Klasse, Schweiz. Sprache vorerst nur Deutsch (Schweizer Schreibweise, kein ß). Weitere Sprachen nur auf Wunsch.
- Build: `node scripts/build-standalone.mjs` (nach jeder Änderung an Kern, Patches oder Texten; `index.html` wird mitcommittet)
- Tests: `python3 -m http.server 4173 --bind 127.0.0.1` im Repo, dann `node tests/e2e/<name>.mjs` (gameplay, audio, spielstaende, transport-spieltempo, wissen-team, lernfeedback, geldhelfer, produktentwicklung, probe), `node tests/unit/certificate.mjs`, `node tests/sim/produktentwicklung.mjs` und **zuletzt** `node scripts/build-standalone.mjs --offline && node tests/e2e/intro-entdeckungen.mjs` (wie in `.github/workflows/dev-e2e-audit.yml`). Den `node_modules`-Link nie committen. Playwright aus `~/.npm-global/lib/node_modules` (Symlink `node_modules`, danach wieder löschen). In der Cloud-Sitzung scheitert `gameplay.mjs` nur an gesperrten Google Fonts (Konsolenfehler) – sonst grün. Debug: globale Funktionen (`tagVor`, `zeichnen`, `blattFuellen`, `seiteWechseln`, `S`) per `page.evaluate`.
- Ship: direkt auf `main`, keine Feature-Branches (Matty will keinen Branch-Wildwuchs). Vercel deployt nur `main` → erzwelt.vercel.app. Push nur mit Mattys Okay.
- Publish: erzwelt.vercel.app
- Never: keine Store-Builds; keine Änderung an Spielständen, die alte Saves bricht (neue Felder in `spielstaende-daten.js` validieren); keine bezahlten oder urheberrechtlich geschützten Assets.
- Report language / style: Deutsch (Schweiz), kurz, direkt, fürs Handy.

## Current rating (1–10)
| Area | Rating | Notes |
|---|---|---|
| Didaktik (Erklärung = Rechnung) | 8 | Raffinerie-Engpass echt; Formeln vollständig; Packs; Wissen-Reiter: Begriffe vor Gebrauch erklärt, Quiz-Stand sichtbar |
| UI | 7 | Zeit steht bei offenen Fenstern; Kopfleiste einzeilig bei Platz; Aufgabe minimiert |
| Texte (DE) | 8 | KI-Floskeln, Jargon, «Tier» → «Stufe»; Ortsinfos 28.11. faktengeprüft; Wissen + Quests in texte.de.js |
| Balance Einfach | 7 | Ziel CHF 1 Mio laufendes Geschäft: Tutorial-Kette allein ≈ 16 von 24 Monaten |
| GFX readability | 7 | 29.11. Handy 360 px geprüft: volle Karte, Monatsübersicht, Etappenabschluss |
| Performance | 8 | spätes Spiel (alle Standorte), 4× Drossel: Karte mit laufendem Spiel/Ziehen Median 33 ms statt 83 ms (Lieferpunkte auf eigener Ebene, Pass 3e) |
| Sound / Musik | 6 | 3 Titel, SFX; Musik startet erst nach Wahl |
| Language | 3 | nur Deutsch (bewusst) |

## Asset ratings (worst first – a pass replaces from the top)
| Asset | Kind | Rating | Why |
|---|---|---|---|
| Karten-Pins (Rohstoff-Kreis mit Symbol) | UI | 7 | klar, aber nur Kürzel (Cu, Li …) |
| Raffinerie-Ablauf | Szene | 7 | Erz → Anlage → Barren + Abraum |
| Rohstoffquelle (szeneMine) | Szene | 7 | Erzschichten in Rohstofffarbe |
| Geschichte · alle 12 | SVG | 7–8 | Pass 2o/3/3b: Ötzi, Bronze, Eisen (Rennofen, Amboss, Werkzeuge), Gold (Lydische Löwenmünze, Waage), Goldküste, Potosí, Kongo (Zeitachse Kautschuk → Kupfer → Kobalt), Seltene Erden, Chile, Konflikt, Lithium (Becken, Flamingo), Schweiz (8: echtes Resultat) |
| Produktbilder (7) | SVG | 7 | eigene Motive mit Pack-Marke |
| Fabrik-Ablauf: Maschine (fabrikSvg) | SVG | 7–8 | Pass 3c: Montagestrasse – Förderband mit Platine, Roboterarm (schwenkt bei Produktion), Zahnrad, Kontrolllicht |

## Backlog (highest impact per hour first)
- [x] Didaktik: Produktpreise – als Packs verkauft (Mainboard 5er, Konsole 3er, TV/Akku 2er), Preis pro Gerät realistisch, Balance gleich
- [x] Didaktik: `marktBewegen()` – war schon in didactic-model.js abgeschaltet (keine wirkungslosen Preisänderungen)
- [x] Balance Einfach: Ziel CHF 1 Mio laufendes Geschäft
- [x] Texte: Ortsinfos (22 Minen, 7 Raffinerien) gegen USGS MCS 2026 geprüft, je eine konkrete gerundete Angabe, alle in texte.de.js (`ort.*`)
- [x] Geschichte: 3 weitere Kapitel (Goldküste/Ghana ab 1482, Chile 1971, Lithium-Dreieck) – jetzt 12, zeitlich sortiert
- [x] Didaktik: Kilometerangaben entfernt (Beispielweg im Wissen, Lieferweg-Knopf) – Transport wird nicht berechnet
- [x] Didaktik Wissen-Reiter: Ausbeute erklärt, Quarz-Zeile, Chemie mit Abraum/Engpass, Rezept-Legende, Quiz-Marken + Rabattpreis, klare Aufträge (Geologie, Ruf)
- [x] Texte: Wissens-Quest-Texte in texte.de.js; Ruf-Erfolgsmeldung erklärt jetzt den Unterschied
- [x] UI: Markt zeigt nur Produkte mit Fabrik (Rest unter «Alle Produkte ›»)
- [x] UI: lange Wissensfelder (Geologie 3,3 / Löhne 2,9 / Fabrik 2,6 Bildschirme) – Tabellen zuklappbar
- [x] UI: Feldkarten (Marke rutscht in eigene Zeile, Balken unbeschriftet) und Wissens-Quest-Karte (Titel abgeschnitten)
- [x] Test: gameplay.mjs «HUD controls do not fit» – wartet jetzt per waitForFunction; audio.mjs wartet auf geladene Musiklänge
- [x] UI: Blätter vermessen (öffnen per Pin-Tipp): Quelle neu 0,9 / eigen 2,7; Raffinerie neu 1,1 / eigen 1,7; Fabrik neu 3,2 / mit Linien 5,1 → 2,2 (Katalog zugeklappt)
- [x] GFX: Handy-Screenshots der vollsten Momente (360 px): Monatsübersicht abgeschnitten → behoben; grüner Punkt verdeckte Nachbar-Pins → entfernt; Statushinweis 9 px → 12 px
- [x] Performance: Ursache gefunden – nicht die Pin-Animationen, sondern die Lieferpunkte in der Weltkarte (Pass 3e)
- [ ] Performance: Bestätigung auf einem echten älteren Handy (Chrome Remote-Debugging)
- [x] Performance: Messung Karte mit allen Pins (29.11., siehe Done 3c)
- [ ] Performance: Karte ziehen auf einem echten älteren Handy messen (Chrome Remote-Debugging, Performance-Tab) – die Sandbox zeichnet ohne Grafikchip, ihre Zeichen-Zahlen sind nicht übertragbar. Verdacht: zwei kartengrosse Wellen-Ebenen (`.karten-wellen .welle`, 1150×644 × Zoom × Pixeldichte). Gegenmittel bereit: beim Ziehen pausieren (`#sicht.zieht`). Achtung: Messungen vor 29.11. 11 Uhr hatten einen kaputten Test-Spielstand (Tick brach ab) – nur die Zahlen ab Pass 3d gelten.

## Done
- Pass 1 (27.11.2026, Didaktik): Raffinerie-Kapazität halbiert, damit «Nicht der Abbau ist der Engpass, sondern die Raffination» im Spiel stimmt (Containerstau, Raffinerie-Ausbau und Ladungsplanung wirken jetzt); Formeln in Wissen um Ausbau und Schwierigkeit ergänzt; Containerstau-Text erklärt die Ursache. Vorher am selben Tag: Ziel Einfach = laufendes Geschäft, Ladekabel 10er-Pack, Anstellen ohne Einmalkosten, Zeit steht bei offenen Fenstern, Texte ohne KI-Floskeln, Monatsübersicht.
- Pass 1b (27.11.2026): Packs statt Fantasiepreise (Mainboard 5er, Konsole 3er, Smart-TV/E-Bike-Akku 2er); Ziel Einfach CHF 1 Mio laufendes Geschäft.
- Wissens-Quiz (27.11.2026): pro Wissensfeld eine Frage mit 4 Antworten; Verbesserungen erst nach richtiger Antwort, 20 % Rabatt bei richtig im ersten Versuch; falsch = alle vier wackeln rot.
- Geschichte (27.11.2026): 5 Kapitel im Reiter Wissen (Potosí, Kongo, Seltene Erden, Konfliktmineralien, Konzernverantwortung CH) mit Frage; richtig im 1. Versuch CHF 15'000. Fakten per Websuche geprüft.
- Geschichte erweitert (27.11.2026): Kapitel 1–4 vor 1500 (Ötzi, Bronze, Eisen, Gold/Silber), alle 9 nummeriert; eigenes SVG-Bild pro Kapitel (gross im Kapitel, klein in der Liste), Beschriftungen in texte.de.js.
- Pass 2 (28.11.2026, Didaktik Wissen-Reiter): Übersicht zeigt pro Feld «Frage offen» / «✓ −20 %» / «✓ Frage» und den echten (rabattierten) Preis; Einleitung erklärt das Quiz. Geologie: Ausbeute in der Tabellennotiz erklärt, Quarz-Zeile entwirrt, Auftrag «Tippe zwei Rohstoffquellen an». Chemie: Abraum, Ausbeute mit Kupfer/Gold-Beispiel, Raffination als Engpass (China ≈ 90 % Seltene Erden); Spielregel aus «Zum Merken» durch Erkennungsregel ersetzt. Fabrik: Legende der Abkürzungen, Mengen pro Verkaufseinheit/Pack. Ruf: Auftrag nennt den Reiter «Ziel». Alle Wissensfeld-Texte in texte.de.js.
- Pass 2b (28.11.2026): Ortsinfos neu – vorher oft inhaltsleer («wichtiger Standort»), jetzt pro Ort eine belegte Angabe (z. B. Kongo fast ¾ des Kobalts, Indonesien ⅔ des Nickels, Guinea ⅓ des Bauxits); zwei veraltete Kernwerte korrigiert (Lithium Australien «Hälfte» → «ein Drittel»). Wissens-Quest-Texte nach texte.de.js, Ruf-Erfolgsmeldung erklärt den Unterschied. SOURCES.md nachgeführt.
- Pass 2c (28.11.2026): Standorte konkret statt Land/Region – Fabriken Suzhou, Bắc Ninh, Ciudad Juárez, Dresden, Phoenix (+ Braga) mit Ortsinfo; Raffinerien Guangzhou, Hamburg (Aurubis, Europas grösste Kupferhütte; passt zu Kupfer/Zinn/Edelmetallen), Corpus Christi (Tesla-Lithium-Raffinerie seit 2026; passt zu Lithium/Nickel/Kobalt/SE). Pins auf echte Koordinaten, Überlappung geprüft. Meldung «Fabrik … nimmt die Produktion auf» und Tutorial nennen die Stadt.
- Pass 2d (28.11.2026): Pins im richtigen Land – die Entzerrung (64 px Mindestabstand) hatte 32 von 37 Pins ins Meer oder Nachbarland geschoben (Hamburg in der Nordsee, Kolwezi in Angola). Neu `pins-im-land.js`: Entzerrung mit Landesgrenzen aus KARTENINFO_DATEN, Pins weichen innerhalb des Landes aus; überlappende Ortsnamen werden ausgeblendet (Aufgabenziel und eigene Standorte zuerst), beim Zoomen erscheinen sie. Test in gameplay.mjs.
- Pass 2e (28.11.2026): Pins tippbar und an Land – feste Regel «nie im Meer», weich «eigenes Land», max. 30 Kartenpixel vom echten Ort; Mindestabstand 34 (≈ 39 px auf dem Handy bei Startzoom). Gemessen: kein Pin im Meer, 35/37 im eigenen Land (Gatumba: Ruanda ist auf der Karte winzig; Salar de Atacama: Grenzlage), engste Paare bei Startzoom 27–29 px, ab Zoom 1,6 alle ≥ 34 px; Tipp-Test (elementFromPoint) alle 37 Pins ok.
- Pass 2f (28.11.2026, Übersicht): Messung aller Seiten (Wissen 5,6 / Ziel 2,7 / Markt 2,1 / Team 1,9 Bildschirme). Wissen hat 4 Reiter (Wissen · Geschichte n/9 · Tiere n/38 · Produktentwicklung) → Wissen 2,0, Geschichte 1,8, Tiere 2,0. Ziel: «Nächste Abrechnung Tag … · noch … Tage» in einer Zeile, doppeltes Lager entfernt (steht im Markt als «Lager und Rohstoffquellen») → 2,3. Test in produktentwicklung.mjs.
- Pass 2g (28.11.2026, Übersicht): Markt zeigt nur eigene Produkte, Rest aufklappbar «Weitere Produkte (n)»; lange Karten in Wissensfeldern zugeklappt (Geologie 3,3 → ~1,5, Löhne 2,9 → ~1,3, Fabrik 2,6 → ~1,4 Bildschirme), Fragen ohne Tabelle beantwortbar; Feldkarten: Marke immer eigene Zeile, Balken «0/2 Verbesserungen»; Quest-Karte: Überschrift bricht um statt «Wissens-Que…».
- Pass 2h (28.11.2026): Aufgabenkarte in Markt/Team/Ziel/Wissen auf dem Handy als schmale Zeile («Aufgabe 3/12», «Wissens-Quest 2/6»), Antippen klappt auf bzw. führt zum Ziel. Volle Karte nur, wenn die Aufgabe genau in diesem Menü spielt (Tutorial «dock:…», Wissens-Quest mit Ziel-Reiter) oder «Neues Wissen» bereitliegt.
- Pass 2i (28.11.2026): Aufgabe auf dem Handy über die ganze Breite (vorher ~170 px schmal, 4–5 Zeilen): Tutorial-Text 2 statt 4–5 Zeilen, «Ziel zeigen» neben dem Fortschritt; Wissens-Quest minimiert 1 Zeile (56 px). «Lieferweg»-Knopf rutscht automatisch darunter (--aufgabeh). Ab 820 px Breite unverändert. gameplay.mjs prüft das neue Layout.
- Pass 2j (28.11.2026): Aufgabe auf-/zuklappbar mit sichtbarem Knopf «Mehr ▾» / «Weniger ▴» oben rechts (statt nur Pfeil ohne Rückweg); aufgeklappte Karte lässt sich wieder zuklappen. Achtung CSS: Ausnahmen in `#quest.kompakt > :not(…)` als Liste `:not(a, b)` schreiben, sonst steigt die Spezifität und «Wissen ansehen» verschwindet.
- Pass 2k (28.11.2026): Fabrik-Blatt – läuft schon eine Linie, ist «Neue Produktlinie (7 Produkte)» zugeklappt (Zustand pro Standort gemerkt); Fabrik mit 2 Linien 5,1 → 2,2 Bildschirme. Quelle/Raffinerie unverändert (jeder Abschnitt nötig, Reihenfolge Alltag → Investitionen).
- Pass 2l (28.11.2026, Mechanik): Fabrik – jedes Produkt nur einmal pro Standort; mehr Leistung über «Ausbauen: +Grundplätze» (Kosten = früher eine zweite Linie, ohne Bauzeit, max. 9 Stufen, Betriebskosten pro Stufe wie pro Linie). Alte Spielstände: gleiche Linien beim Laden zusammengelegt (Personal addiert, jede weitere Linie = 1 Stufe). Katalog zeigt nur Produkte, die am Standort noch fehlen. Meldung nennt die Stadt. Test in produktentwicklung.mjs.
- Pass 2m (28.11.2026, Geschichte): Kapitel Goldküste (Elmina 1482, Sklavenhandel, Unabhängigkeit 1957, heute grösster Goldproduzent Afrikas, Galamsey), Chile 1971 (einstimmige Verstaatlichung 11.7.1971, «Lohn Chiles», Codelco 1976), Lithium-Dreieck (≈ Hälfte der bekannten Ressourcen, Verdunstung, Wasser/indigene Gemeinschaften). Fakten per Websuche geprüft (Britannica, US State Dept., Codelco, BGS, Ghana Chamber of Mines). Eigene SVG-Bilder.
- Pass 2n (28.11.2026, Content): 7 eigene Produkt-SVGs (`produkt-bilder.js`, produktBild(id, klasse)) mit Pack-Marke ×10/×5/×3/×2 – im Fabrik-Ablauf statt Karton, im Katalog «Neue Produktlinie», als Symbol in der Markt-Tabelle.
- Pass 2o (28.11.2026, GFX): SVG-Audit (Noten im Asset-Table). Neu: Bronze (Barren → Tiegel), Ötzi (Figur mit Beil), Chile (Tagebau), Potosí (Silber im Fels), Kongo (Grube), Rohstoffquelle mit Erzschichten in Rohstofffarbe (Clip auf Bergform, damit nichts «davor schwebt»). Nächster Kandidat: Raffinerie-Ablauf.
- Pass 3 (28.11.2026, «SVG improve»): Raffinerie-Ablauf neu (Erz = Gestein mit Körnern, Anlage mit glühendem Metall, Barren, Abraum-Haufen; Farbe = Material schon beim ersten Zeichnen); Geschichte Seltene Erden, Konflikt, Schweiz neu (Schweiz mit Abstimmungsresultat, geprüft: SRF/Swissvotes). Nächste: Fabrik-Szene oben, Eisen/Gold/Lithium/Kongo.
- Pass 3b (28.11.2026): Geschichte Eisen, Gold, Kongo, Lithium neu (alle 12 Bilder jetzt 7–8); Kongo-Text auf «fast drei Viertel» (USGS 2026) angeglichen. Eintrag «Fabrik-Szene oben» gestrichen – existiert nicht mehr (Fabrik-Ablauf ersetzt sie).
- Pass 3c (29.11.2026): Fabrik-Maschine neu als Montagestrasse (Förderband, Platine, Roboterarm schwenkt nur bei laufender Produktion, reduced-motion aus). Performance gemessen (390 px, 4× CPU-Drossel, spätes Spiel mit allen Standorten): Karte still 16,7 ms/Bild; Spiel läuft max. 50 ms Median; Ziehen + Spiel 67 ms, davon JS nur ~1 % (Rest Zeichnen in der Sandbox-Software). Pan ist schon gebündelt (1 Transform pro Bild, Pins nur bei Zoom). Testflakes HUD und Audio auf Warten-auf-Bedingung umgestellt.
- Pass 3d (29.11.2026, GFX + Performance): Monatsübersicht auf 360 px – Spalte «Ergebnis» war abgeschnitten (seitlich scrollbar, unsichtbar); jetzt engere Tabelle, «bisher» als zweite Zeile, und bei grosser Schrift jeder Monat als Karte (Spaltenname links, Betrag rechts); Test in produktentwicklung.mjs. `kurz(999999)` zeigte «1000k» → «1.00 Mio». Karte: grüner «aktiv»-Punkt entfernt (Ring + Personalzahl zeigen das schon; verdeckte bei engen Pins das Nachbarsymbol, pulsierte auf jedem Pin), Statushinweis «Material fehlt» 9 → 12 px. Performance: Lieferweg-Helfer erzwang bei jeder Klassenänderung ein Layout und stylte die ganze Seite neu – jetzt ResizeObserver, schreibt nur bei Änderung; Sparmodus ab 9 fördernden Pins (1 Arbeiter schwingt, Symbol steht, 1 Staubwölkchen, kein Schattenfilter): Animationen ~100 → ~50, Bilder +16 % (5 Runden A/B).
- Pass 3e (29.11.2026, Performance): Ursache der ruckelnden Karte im späten Spiel gefunden (Trace mit Invalidation-Tracking): die ~66 animierten Lieferpunkte (SMIL `animateMotion`) lagen in der Weltkarten-SVG – jeder Schritt erklärte die ganze Karte (Natural-Earth-Küsten, Landschaft mit Clip-Pfaden) für ungültig, der Browser rasterte sie bei jedem Bild neu. Jetzt eigene dünne SVG-Ebene `svg.lieferebene` über der Karte. A/B (4× Drossel, alle Standorte): 28–32 → 75–85 Bilder pro 3 s; Median Spiel läuft 83 → 33 ms, Ziehen 83 → 33 ms. Sparmodus aus 3d wieder entfernt (danach kein messbarer Unterschied mehr), Hacken-Umbau verworfen (nicht messbar). Statushinweise («Material fehlt», 12 px) nehmen jetzt an der Namensentwirrung teil (keine Überlappung mit Ortsnamen; Abzeichen am Pin bleibt). Test: transport-spieltempo.mjs prüft, dass keine Lieferpunkte in der Weltkarte liegen.
