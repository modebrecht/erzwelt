# Didaktik-Prüfung

Start: «continue didactic». Nach jedem Durchgang Haken + Log.
Weitere Listen: [EINHEITLICH.md](EINHEITLICH.md) (Abzeichen, Sprache), [UI-OPTIMIERUNG.md](UI-OPTIMIERUNG.md), [TEXTE-PRUEFUNG.md](TEXTE-PRUEFUNG.md).

## A. Heikle Wörter
- [x] Alle Texte in texte.de.js (Details und Begründungen: TEXTE-PRUEFUNG.md)
- [x] Texte im Code, Namen, Fehlermeldungen (nach dem Verschieben erneut geprüft)

## B. Texte
- [x] Siedlung: Sinn und Fakten (5.12.2026, siehe Log)
- [x] Siedlung: KI-Sprache, Sek-B-Niveau (5.12.2026)
- [x] Hauptspiel: Sinn und Fakten (5.12.2026)
- [x] Hauptspiel: KI-Sprache, Sek-B-Niveau (5.12.2026)
- [x] Texte aus dem Code in die Textdatei (Build-Sperre in scripts/build-standalone.mjs)
- [x] Laufzeit-Ersetzungen aufgelöst (3.12.2026): Die kurzen Fassungen stehen direkt in den Vorlagen in texte.de.js. kurztexte.js fasst nur noch die Markt-Tabelle zusammen, sek-b-klarheit.js setzt nur noch den Engpass-Tipp im Fabrik-Blatt ein. 48 tote Schlüssel gelöscht. Dabei gefunden: 5 Ersetzungen griffen nicht mehr, weil der Ausgangstext schon geändert war.

## C. UI
- [x] Siedlung hochkant/quer (UI-OPTIMIERUNG.md: alle 16 Punkte erledigt)
- [x] Hauptspiel hochkant/quer (5.12.2026, siehe Log)

## D. Systeme und Berechnungen
- [x] Zahlen in Texten = Werte im Code (Siedlung und Firma, 5.12.2026)
- [ ] Sackgassen, Brüche beim Zeitalterwechsel, Ausnutzbares (behoben: Holzfäller ohne Wald, Fisch nach Bronzezeit)
- [ ] Regeln einheitlich (Arbeit braucht Person usw.; Reuse ohne Person, aber nur durch Leeren)

## E. Aktionen
| Aktion | Lernziel | Feedback | rückgängig/Bestätigung | Fehlbedienung | ausnutzbar | ok? |
|---|---|---|---|---|---|---|
| Dorf: Bäume fällen (faellen) | Holz ist Rohstoff Nummer 1, Wald ist begrenzt | Feld markiert, Leute laufen hin, +Holz | ja (nochmals tippen) | gering | nein (Wald wächst nur nach, Wege bleiben frei) | ok |
| Dorf: Bauen (bauen, platz, mine, bruecke) | Jedes Gebäude braucht Rohstoffe und Platz | Bau-Animation, Zähler | Abreissen gibt die Hälfte zurück | gering | nein | ok |
| Dorf: Abreissen (abbauen) | Fehlplanung korrigieren | Meldung mit Holz | zwei Tipps (Frage) | gering | nein (50 % zurück) | ok |
| Dorf: Verbessern (upg) | Werkzeuge und Technik erhöhen den Ertrag | Meldung, Zähler | nein, Kosten sichtbar | gering | nein | ok |
| Dorf: Tauschen mit Nachbardorf (tauschen, barren-tauschen) | Handel gleicht Mangel aus | Meldung | nein | gering | nein (nur Einweg, 30 s Wartezeit) | ok |
| Dorf: Kundschafter, Nüsse, Reuse leeren, Garn verkaufen | Erkunden, Sammeln, Verkaufen | Meldung, Zahl am Feld | nein | gering | nein (Nahrungskosten, Wartezeit, Vorrat) | ok |
| Dorf: Werkzeug herstellen (axt, bronzeaxt, eisenaxt) | Werkzeuge der Zeitalter | Meldung «n× so schnell» | nein | gering | nein | ok |
| Dorf: Fragen und Zeitsprung | Wissen prüfen vor dem nächsten Zeitalter | richtig/falsch mit Erklärung | Wiederholen möglich | gering | nein | ok |
| Firma: Rohstoffquelle eröffnen (mine-auf) | Rohstoffe liegen ungleich verteilt, Erschliessung kostet | Meldung, Funken, Pin wird Gebäude | nein, Kosten gross auf dem Knopf | gering (Knopf unten, Betrag sichtbar) | nein | ok |
| Firma: Personal Mine/Raffinerie/Fabrik/Verkauf (crew, rcrew, fcrew, vcrew) | Ohne Personal keine Arbeit, Lohn je Land | Zahl, Regler, Monatslohn-Kachel | ja (Regler zurück) | gering | nein (Löhne laufen seit 5.12. täglich auf) | ok |
| Firma: Lohnstufe (lohn) | Lohn wirkt auf Zufriedenheit und Streik | Meldung beim Erhöhen, Zufriedenheit | ja | gering | behoben 5.12.: Hin- und Herschalten gab Gratis-Zufriedenheit | ok |
| Firma: Raffinerie bauen (raff-bau) | Raffination als eigener Schritt der Lieferkette | Meldung, Funken | nein, Kosten sichtbar | gering | nein | ok |
| Firma: Fabrik bauen / ausbauen (fab-bau, fab-ausbau) | Aus Materialien werden Produkte, knappstes Material begrenzt | Meldung mit Bauzeit | nein, Kosten sichtbar | gering | nein | ok |
| Firma: Mine/Raffinerie ausbauen (ausbau) | Investition, jede 10. Stufe verdoppelt | Meldung, Kästchen | nein, Kosten steigen sichtbar | gering | nein | ok |
| Firma: Personen anstellen / entlassen | Lohn läuft jeden Tag, freie Leute kosten 200 | Meldung | Entlassen nur freie Leute | gering | nein | ok |
| Firma: Selbst verkaufen (handverkauf) | Ohne Verkauf kein Geld | Meldung mit Erlös | einmal pro Tag | nein | nein | ok |
| Firma: Verbesserung finanzieren (perk) | Gezielte Investition nach Wissensfrage | Meldung mit Wirkung | nein, nur nach richtiger Antwort | gering | nein (Wirkungen = Code, 5.12. geprüft) | ok |
| Firma: Sicherheit / Herkunftsnachweis | Arbeitsschutz und Lieferketten-Sorgfalt | Meldung | nein | gering | nein | ok |
| Firma: Ereignis-Antworten (Streik, Unfall, Recherche) | Entscheidungen mit Folgen für Ruf und Kosten | Meldung, Werte | nein; Speichern/Export jetzt klar abgesetzt | gering | nein (Texte = Code, 5.12. geprüft) | ok |
| Firma: Tier antippen | Erdkunde nebenbei | Bonus 1'000–3'000, Album | – | nein | klein (etwa 60'000 pro Stunde) | ok |

## F. Gesamtablauf
- [x] Erste 5 Minuten (5.12.2026, 360 px)
- [x] Jeder Zeitalterwechsel (5.12.2026)

## Log

### 2026-12-03 · Durchgang 1 · A und B (Texte im Code)
- A: «Sie kommen sofort», «Glied» (2× in texte.de.js, 1× im Code gefunden), «Nüsse» umformuliert. Sachliche Lehrplaninhalte (Sklaverei, Kinderarbeit, Quecksilber, Kriege) bewusst gelassen.
- B: 141 Texte aus 18 Dateien nach texte.de.js verschoben (scripts/texte_migration.py, erkennt jetzt auch Sätze mit Punkt ohne Umlaut; verschachtelte Texte von Hand). Bild-Beschreibungen der Firma-Intro einzeln, SVG-Code bleibt im Code.
- Build bricht ab, wenn ein deutscher Satz direkt im Code steht. Seit 3.12.2026 ohne Ausnahme: Ländernamen (`karte.*`) und Tiere (`tiere.name.*`, `tiere.ort.*`, `tiere.gruppe.*`) stehen auch in texte.de.js, die Daten-Dateien enthalten nur IDs.
- Vergleiche auf Anzeigetexte holen den Text jetzt über textVon («Wähle die Schwierigkeit», «Wissen freigeschaltet», «Tutorial geschafft –»).
- Alle 13 E2E-Tests grün (gameplay: nur externe Schrift nicht ladbar, Umgebung).
- Offen: B Siedlung: Sinn und Fakten.

### 3.12.2026 · Abzeichen, Engpass-Marken, Sprache, Laufzeit-Ersetzungen
- Geld als Abzeichen im Hauptspiel; ein gemeinsamer Helfer `abzeichen()` für Siedlung und Firma.
- Engpass-Marken im Hauptspiel (Kasse, Ort, Reiter Markt) statt Kästen in der Aufgabenkarte.
- 225 Texte ohne « – » (auch mehrzeilige Vorlagen), «!» nur bei echten Erfolgen.
- Laufzeit-Ersetzungen aufgelöst (siehe oben).
- Offen: B Siedlung: Sinn und Fakten.

- 2026-12-03 · C/E: Meldungen reagieren nicht mehr auf Tippen (Firma: kein Sprung zur Karte, Siedlung: öffnet nicht den Verlauf). Dafür gibt es den Verlauf-Knopf.
- 2026-12-03 · C/D: Wildtier ohne Meldung, dafür Symbol über dem Tier (3D), Text nur im Verlauf. Eisenzeit/Industrie: keine neue Kupfermine mehr (Kupfererz wurde sonst im Rennofen zu Eisen), Erzfels erklärt «Alte Kupfermine». Brücke nur, wenn sie neues Land erschliesst. Bauliste rollt zum Gebäude der Aufgabe, Goldrahmen auch ohne genug Holz, Ring pocht wenn baubar. Test siedlung-modi: Frühlingswald machte den Steg-Test zufällig rot.
- 2026-12-03 · C: Kapitelkarten (Zeitsprung, Name, Fragen) auf 412×915, 360×780, 1280×600, 1366×768 gemessen. Gegenwart-Karte gekürzt, Bild höchstens 140 px, unter 650 px Höhe ohne Bild; passt eine Karte trotzdem nicht (grosse Schrift), lässt sie sich scrollen.
- 2026-12-03 · D: Zeitsprünge nehmen nichts mehr weg. Eisenzeit: Kupfermine, Bronze-Ofen und Handel arbeiten weiter (Barren: Nahrung beim Händler, Kapitel, Hortfund für die Firma). Eisenerz hat einen eigenen Vorrat (vorher teilte es sich den Erz-Vorrat mit Kupfererz; alte Spielstände werden umgestellt). Oben nur Bronze und Barren, Kupfererz/Kupfer/Zinn stehen im Gebäude. Industrialisierung: alte Werke bleiben als «stillgelegt» stehen (grau, ohne Arbeit, Erklärung, abbaubar).
- 2026-12-03 · C: Farbstreifen pro Zeitalter auf den Baukarten (Steinzeit Lehmbraun, Bronze Orange, Eisen Blaugrau, Industrie Violett), gleiche Farbe am Ortschip (quer). Lange Namen trennen statt über den Rand. Eisenzeit: Ofen und Handel baubar, sobald eine Kupfermine steht.
- 2026-12-03 · C/D: Firma: Nebel auf der Weltkarte als weiche Wand wie im Dorf (keine Sechseck-Ränder, Wolken vereinzelt). Ankunftsmeldung der Expedition gekürzt («Dein Schiff ist in Afrika: 6 neue Lagerstätten auf der Karte.»), Orte stehen als Pins da, Bewilligung erklärt das Expeditionsfenster. Siedlung: Kundschafter läuft sichtbar vom Feuer zum Ziel (3/5/8 s + 1,2 s pro Feld), statt am Ziel aufzutauchen.
- 2026-12-03 · B/D: Widerspruch behoben: «Personal kostet zweimal» (Einführung) und «Investiert: … Anstellen» (Monatsübersicht) passten nicht zur Regel LOHN_PRO_KOPF = 0. Jetzt überall: Anstellen kostet nichts extra, nur Monatslohn. Weltkarte: Nebel als weisse Wolkendecke wie über dem 3D-Dorf (ein Canvas-Bild, kein Weichzeichner).
- 2026-12-03 · B: Bewilligungstext war nie sichtbar (nebel.bewilligung unbenutzt). Jetzt als kurze Zeile im Minenblatt über «Rohstoffquelle eröffnen» (kern.bewilligung).
- 2026-12-03 · C: Expeditions-Karte: Afrika als empfohlenes erstes Ziel (Goldrahmen, «am nächsten», Ring pocht, auch der Knopf auf der Weltkarte), andere Ziele schlicht. Text kürzer. Geld-Abzeichen: Zahl war grün auf Rot (Regel .nb-ziel span), jetzt zentral geschützt (.abzeichen > span). Bewilligung nur noch im Minenblatt.
- 2026-12-03 · E: Fabrik-Katalog: Produkt mit Rohstoff aus unerkundetem Gebiet zeigt Hinweis und Knopf «… erkunden» (öffnet das Expeditionsfenster) direkt über «Hier bauen», statt erst nach dem Kauf der Fabrik. Fester Platz {expedition} in der Vorlage statt DOM-Einschub.
- 2026-12-03 · D: Hochseefrachter gestrichen (Zusatzkauf 100'000 verwirrte: «220'000»). Reise kostet nur nach Entfernung. In die Wolken tippen bietet die Reise zu diesem Kontinent an (wie der Knopf). Schiff sieht unterwegs weiter an die Küste (56 statt 42). Alte Spielstände mit hochsee=true laufen weiter.
- 2026-12-03 · D: Expeditionspreise nach Seeweg ab Hamburg (≈ 4.8 CHF und 1/2100 Tag pro km): Nordamerika 35'000/3 T, Afrika und Südamerika 50'000/5, Asien 80'000/8, Australien 90'000/9. Empfehlung: Kontinent mit den meisten fehlenden Rohstoffen (Afrika), Schild «empfohlen». Offen: siedlung-modi «Eisen entsteht» ist ab und zu rot (2 von 5 Läufen), vermutlich Wald wächst im Frühling auf das Testfeld wie beim Steg-Test.
- 2026-12-03 · Premium: Schiff auf der Weltkarte neu: Containerschiff schräg von oben (Schatten, Kielwasser, Bugwelle, Container mit Seitenfläche, Brücke), dreht sich in Fahrtrichtung, schaukelt leicht; ruhig bei reduzierter Bewegung.
- 2026-12-04 · Leistung ab Epoche 1: Dorf läuft am Schul-PC flüssig (Pausen pro 20 s ≈ 12 s → 0,7 s), erster Blick auf die Firma-Karte 11 s → 1,5 s. Bewegte Teile auf eigener Ebene, Pins vorberechnet, Wolken als Stempelbild, Landschaft ohne SVG-Zuschnitt. Aussehen gleich (66/66 Vergleichsbilder). Details: docs/PERFORMANCE.md.
- 2026-12-04 · Leistung Firma-Karte: Zoomen am Schul-PC ohne Stocken (Pausen 0,9 s → 0 s beim Herauszoomen). Knopf-Massstab vererbt sich nicht mehr über die ganze Karte, Namen entwirren erst nach dem Zoomen, Länder nicht mehr antippbar (nichts hörte darauf).
- 2026-12-04 · Leistung Firma (25 Minen): Hacke der Pin-Arbeiter und Schein am Gebäude so umgebaut, dass sie auf dem Grafikchip laufen. Aussehen gleich (Vergleichsbild), Test für den Schein angepasst.
- 2026-12-04 · Leistung Firma: Lieferpunkte fahren auf dem Grafikchip (Web Animation statt SMIL), gleicher Weg und gleiches Aussehen. Spar-Modus geprüft und verworfen (nur ≈ 15 %, Ursache waren die Lieferpunkte). Test transport-spieltempo auf die neuen Marken umgestellt.
- 2026-12-04 · Leistung Firma: Fehler behoben, durch den in Spielen ohne Nebel bei jedem Spieltag alle Pins neu berechnet wurden. Ortsnamen schalten nur noch geänderte Pins um, die 3D-Warteschleife fordert keine Bilder mehr an. Browser-Arbeit auf der Firma-Karte (25 Minen) insgesamt ≈ 3,1 s → 1,0 s pro 6 s.
- 2026-12-04 · Leistung Handy: Startmenü 4,6 → 2,5–3 s (Spielfeld beim Laden und im Menü übersprungen, Animationen darunter angehalten). Wellen im Dorf auf der kleinen Ebene (gleiches Aussehen), Dorf am Handy 17 ms pro Bild.
- 2026-12-04 · Leistung gemessen: Fenster (Markt, Team, Ziel, Wissen, Ort, Einstellungen, Verlauf), Spielstand fortsetzen, Zertifikat, Dorfbesuch «heute»/«damals» alle unter 0,5 s (Zertifikat und erster Kartenblick ausgenommen). Lange Spielzeit ohne Speicherleck. Messskripte tests/perf/fenster-messung.mjs und langzeit.mjs.
- 2026-12-04 · D/C: Brücke über bis zu drei Wasserfelder (Feld für Feld, Holz pro Feld; vier und mehr: keine Brücke, sonst quer über jeden See). Reicht die Brücke noch nicht ans Ufer: Meldung «Bis zum Ufer fehlt noch ein Stück» und das nächste Wasserfeld ist gleich gewählt. Vorher hiess es schon nach dem ersten Feld «Jetzt kommst du über den Bach». Dazu behoben: Gute Meldungen im Dorf rutschten quer (PC) halb aus dem Bild. Test in siedlung.mjs.
- 2026-12-04 · F: Ganzes Spiel auf Einfach durchgespielt (Dorf Ep1–4, Firma Etappe 1+2, PDF-Abschluss). Dorf ≈ 60–70 Min., Firma-Etappe bei 4× ≈ 15 Min. Firma-Ziel 1 Mio zweimal verfehlt (−61k, +640k). Offen, nach Gewicht:
  - D Firma: Nach dem Tutorial bleibt die Fabrik auf 5 Leuten (16 Stück/Tag bei Nachfrage 39). Nirgends steht «Produktion X / Nachfrage Y». Engpässe (Zinn, später Aluminium) laufen monatelang, Monatsbilanz im Minus ohne Eskalation. Vorschlag: Schritt «Fabrik voll besetzen» nach dem Tutorial, Produktion neben Nachfrage, Monatsmeldung mit Grund («Aluminium fehlt»).
  - D Dorf: Nahrung klebt in jeder Epoche bei 0, Industrie braucht 8 Brunnen + 12 Felder für 75 Leute. Engpass-Blase ohne Raten (Ertrag/min vs. Verbrauch/min).
  - C Dorf: Aufgabenkarte klappt von selbst zu und verschiebt die Bauliste (Fehlklick). Engpass-Blase quer volle Spaltenhöhe.
  - B: Erstes-Ladekabel-Karte nennt Zinn «Bangka» statt der eigenen Mine (kabel-querschnitt.js nimmt die billigste Mine). Eisen-Kapitel «härter als Bronze» fachlich heikel. Fragen vor Industrie: Niederwald doppelt. Richtige Antwort oft die längste. Firma-Wissensquiz: Antwort steht wortgleich darüber.
  - C Firma: Meldungen hängen stark nach («Kabelfabrik gebaut» an Tag 270). «Schritt abgeschlossen» überdeckt Ereignis links. Legende «Beispiel-Lieferweg» über dem «−»-Knopf. Zeit läuft hinter der Start-Karte.
  - B Zertifikat: «Steinzeit-Siedlung» trotz Industrie, «1 von 12 Kapiteln» trotz gelesener Kapitel, rote Zeile −780k widerspricht «Investitionen zählen nicht».
- 2026-12-04 · D/C/B: Die fünf «unbedingt»-Punkte aus dem Durchspielen behoben:
  - Firma: Neuer Einführungsschritt «Fabrik voll besetzen» (5 → 12 Leute, 16 → 38 Stück, Nachfrage 39), danach Verkauf 8 statt 4. Fabrikblatt zeigt «Produktion heute» rot neben «Gekauft pro Tag». Markt: Spalte «Prod.» neben «Nachfr.» und Zeile «Deine Fabriken stellen her». Engpass erkennt jetzt auch ein Material, das täglich nachkommt, aber bremst (f.knapp aus der Tagesrechnung), dazu «zu wenig Personal in der Fabrik» und «zu viele Leute im Verkauf». Monat im Minus: Grund steht in der Monatsmeldung, die Engpass-Blase öffnet sich.
  - Dorf: Engpass-Blase für Wasser und Nahrung zeigt Ertrag und Verbrauch pro Minute und wie viele Felder/Brunnen etwa fehlen. Einfach: Leute essen und trinken 25 % weniger (STUFEN.einfach.essen).
  - Aufgabenkarte im Dorf klappt quer nie, hochkant nur ohne gewähltes Feld zu (vorher Fehlklick in der Bauliste).
  - Ladekabel-Karte nennt die eigene Mine. Zertifikat: «Dorf …, zuletzt in der Industrialisierung» statt «Steinzeit-Siedlung»; auf Einfach steht «Laufendes Geschäft» hervorgehoben, Investitionen getrennt. Die Zeile «1 von 12 Kapiteln» war richtig (nur das Eisen-Kapitel beantwortet).
  - Meldungen: höchstens zwei warten, ältere als 10 Spieltage nur im Verlauf; ein Alarm geht vor.
  - Nebenbei: Pin Katanga lag nach dem Runden auf 0,01 genau auf einer Kante (Test gameplay rot). Pins werden zum Schluss mit Form und Länderbild geprüft, gerundet wie gespeichert.
  - Offen aus dem Bericht: Nahrung/Holz-Balance Mittel/Schwer, «Schritt abgeschlossen» überdeckt Ereignis, Legende über «−», Eisen-Fakt, doppelte Niederwald-Frage, Quiz-Antwort steht darüber.
- 2026-12-04 · B/C/D: Restliche Punkte aus dem Durchspielen:
  - Fragen schwerer gemacht (Matty: «richtige Antwort weniger deutlich»): In allen 12 Dorf-Fragen, 12 Kapiteln und 8 Firma-Quizzes sind die falschen Antworten jetzt typische Fehlvorstellungen statt Witzantworten (z. B. Kupfer + Zink = Messing statt Bronze, «Belgien als Kolonie» statt Leopold privat, «Mehrheit der Stimmenden sagte Nein» bei der KVI). Die richtige Antwort ist nirgends mehr die längste. Firma-Quizzes als kurze Fälle aus dem eigenen Spiel («In Bisie arbeitet niemand mehr …»), nicht mehr wortgleich mit «Zum Merken».
  - Eisen-Kapitel: «härter als Bronze» korrigiert (Rennofen-Eisen zuerst weich, erst Stahl härter). Frage 3.3 (zweimal Niederwald) ersetzt durch den Schmied (Luppe hämmern statt giessen).
  - Dorf: Aufgabe «Hütte» nennt den Pfahlbau; «Verbessern» zeigt auf den Jäger (Bogen), wenn Nahrung fehlt und Wasser reicht; «Fehlt: Holz» rechnet mit dem billigsten passenden Gebäude (Jäger 24 statt Feld 30); Händler tauscht erst über 15 Nahrung und hört ab der Eisenzeit bei 10 Zinn auf; Eisenzeit-Startmeldung gekürzt.
  - Firma: Zeit steht, solange die Expeditions-Karte auf die erste Wahl wartet. Legende «Beispiel-Lieferweg» überall aus (Knopf «Lieferweg» oben links zeigt dasselbe, lag über «−»). Rückmeldung «Schritt abgeschlossen» weicht einer Meldung links unten aus (breit rechts daneben, schmal oben).
  - Tests: siedlung-modi Steg-Test war zufällig rot, wenn das Testfeld das Nachbardorf war (dort darf man nicht bauen). Reusen-Test an Einfach-Verbrauch angepasst.
  - Offen: Balance Mittel/Schwer (Nahrung, Holz) nicht angefasst.
- 2026-12-04 · D: Balance Mittel/Schwer entschieden (Matty: schon Einfach ist anspruchsvoll, Mittel/Schwer nicht viel schwerer): Leute essen und trinken auf Mittel und Schwer 20 % weniger (STUFEN.essen .8, Einfach .75). Anteil der Leute, die nur für Essen und Wasser arbeiten (Ep1–4, mit Winter und Eimer): Mittel 46/41/29/25 %, Schwer 46/44/34/31 %. Schwer bleibt schwerer über Winter ×3, Vorrat 20, Verderb, Wald, Startvorrat. Holz-Kosten unverändert: Warten aufs Holz ist der Kern der Siedlung, und Holzfäller und Lager lösen es.
- 2026-12-04 · C/D («nur okay» aus dem Durchspielen): Holz-Blase zeigt Ertrag der letzten Minute und Verbrauch (Feuer, Räucherhaus, Köhlerei, Ofen), bei Minus «Lass mehr Bäume fällen oder baue einen Holzfäller». Firma: Läuft alles und macht jede Fabrik so viel, wie gekauft wird, nennt die Aufgabenkarte das nächste Ziel «Wachsen mit einem neuen Produkt» statt leer zu bleiben. Engpass-Blase quer nachgemessen (1280×720/600, 1366×768): normale Höhe.
- 2026-12-04 · C: Kapitel bei 1280×720: Bild kleiner, Fenster breiter, Antworten 2×2. Frage und alle vier Antworten ohne Scrollen sichtbar (vorher lag die erste Antwort unter dem Rand). Kundschafter ohne genug Nahrung: Grund («braucht Proviant, es fehlen n Nahrung») und Knopf zu Feld/Jäger statt nur grauer Knopf. Aufgabe Steinbeil zeigt «Fehlt: n Holz».
- 2026-12-04 · C: Ötzi-Bild im Kapitel: Das Kupferbeil sah aus wie ein Quadrat am Stiel. Neu wie das Original: Schaft mit Knie, trapezförmige Kupferklinge mit gebogener Schneide, mit Riemen festgebunden.
- 2026-12-04 · C: Ötzi-Bild: Die «eckige Klammer» links ist jetzt ein Langbogen (Ötzi trug einen), dazu ein richtiger linker Arm mit Hand am Bogen, Augen, Mund, Bart und Fellmütze.
- 2026-12-04 · B: Schwierigkeitswahl: «Zum Start: Einfach.» → «Für das erste Spiel passt Einfach.» Damit ist die Liste aus dem Durchspielen abgearbeitet; offen nur noch die Bestätigung des Firma-Ziels durch erneutes Spielen.
- 2026-12-05 · F: Zweites Durchspielen auf Einfach mit allen Fixes (Autopilot, der Aufgaben, Zeigern, roten Marken und Hinweisen folgt). Dorf Ep1–4 ohne Hänger; 75 Leute mit 5 Brunnen, 6 Feldern, 2 Jägern (vorher 8/11). Firma: Etappenziel erreicht, laufendes Geschäft +2,5 Mio (vorher −61k). Unterwegs gefunden und behoben:
  - Dorf: «Fehlt: Platz/Wasser/Nahrung» in den Wachsen-Aufgaben hatte keine Zeiger → zeigt jetzt auf Bauplatz/Brunnen/Feld. Bronze-Ofen lief in der Eisenzeit weiter (Bronze 225, Holz leer) → ruht ab 50 Bronze.
  - Firma: Die Raffinerie teilte ihre Kapazität nach Erz-Menge auf; ein Berg Kupfer- und Bauxit-Erz liess kaum Zinnerz durch, die Hinweise schickten in Ausbau und Schulden (−392k). Neu: Material ab 1500 (MAT_LAGER_VOLL) wird nicht weiter raffiniert; Hinweis «Kupfer-Lager voll: weniger Leute in …». Raffinerie voll besetzt → Hinweis «ausbauen oder zweite Raffinerie» statt «mehr Personal (13 von 13)». Stau vor der Raffinerie zählt als Raffinerie-Engpass. Kasse im Minus → Hinweis «Nimm Leute aus … weg» statt «stelle ein» (ging nicht).
  - Wissens-Quest «Markt selbst ausprobieren» war unlösbar (Verkaufsteam verkauft täglich alles) → Markt öffnen und Prod./Nachfr. vergleichen.
  - Test siedlung-modi: Garn-Zählung toleriert die laufende Spinnerei.
- 2026-12-05 · F: Kontrolllauf Mittel (Autopilot). Dorf Ep1–4 ≈ 40 Min., ohne Hänger; 75 Leute mit 8 Brunnen, 13 Feldern, 1 Jäger (Einfach 5/6/2), Nahrung/Wasser öfter bei 0. Firma mit Expedition: Tutorial glatt; mit dem Ladekabel allein nur +15–40k pro Monat, Ziel 3 Mio (mit Investitionen) so nicht erreichbar → zweites Produkt nötig (so gedacht, logik-fixes.js). Gefunden und behoben:
  - Hinweis «Wachsen mit einem neuen Produkt» stand hinter «Verbesserung möglich» und erschien darum nie → auf Mittel/Schwer zuerst. Er kommt erst, wenn der letzte Monat im Plus war und die Kasse ≥ 400k hat (sonst Bau an Tag 15 und Schulden).
  - «Nimm Leute weg» (Kasse im Minus) nahm immer die grösste Quelle, Leute pendelten zwischen Katanga und Bangka → zuerst Quellen mit vollem Materiallager.
  - Mit E-Bike-Motor ab Tag 82: Etappengewinn 3,74 Mio, Ziel erreicht. Einfach zum Vergleich: +2,5 Mio laufend nur mit Ladekabel.

### 2026-12-05 – Kontrollrunde Schwer (Dorf + Firma mit Expedition)
- Dorf Ep2: Sackgasse, wenn der erreichbare Wald abgeholzt ist und der Rest hinter dem Bach liegt (Brücke 40 Holz). Jetzt: Notfall-Nachwachsen (mind. 3 Felder nahe am Dorf, wenn weniger als 3 erreichbar), Holzfäller pflanzt auch im Umkreis 2, Holz-Blase erklärt «kein Wald in Reichweite», Jäger wird ohne Wald nicht mehr vorgeschlagen. Gepflanzte Bäume schneiden weder Gebäude noch Erz vom Dorf ab.
- Ofen ruht in allen Zeitaltern ab {bronzeSpaet} Bronze (vorher nur Ep2); Info-Text ergänzt.
- Firma: Hinweis «zweites Produkt» kommt nicht mehr, solange ein Engpass offen ist.
- Balance (Entscheid User): Schwer-Firma verfehlte das Etappenziel deutlich (379k statt 3 Mio). Schwer-Ziel jetzt CHF 2 Mio, Verkaufserlös bleibt bei 70 %.

### 2026-12-05 · B Siedlung: Sinn und Fakten
- Alle 61 Siedlungstexte mit Zahlen gegen WERTE geprüft: stimmen. Feste Zahlen in Köhlerei, Rennofen und Bronze-Aufgabe jetzt als Platzhalter aus WERTE (veralten nicht mehr bei Balance-Änderungen).
- Widerspruch behoben: Schmiede-Knopf «Eisen ist härter als Bronze» widersprach dem Eisen-Kapitel («zuerst eher weich») und der Quizantwort. Jetzt: «Der Schmied macht die Schneide in der Glut zu Stahl. Stahl ist härter als Bronze.»
- Niederwald: «statt sie auszureissen» war schief. Jetzt Stockausschlag und Wiederfällen nach 10 bis 30 Jahren (Quelle: waldwissen.net, Historische Waldnutzungsformen).
- Fakten geprüft und gelassen: Ötzi (Kupfer aus der Toskana, Bogen 1,82 m Eibe, Steinbock/Hirsch/Einkorn), Uluburun (spätes 14. Jh. v. Chr., 10 t Kupfer, 1 t Zinn), Holzrad Ljubljana-Moor ~5200 Jahre, Holzbrunnen >7000 Jahre, Pfahlbauten 111/56, Einbaum Bodensee 24.–23. Jh. v. Chr. (Landesdenkmalpflege BW), Hallstatt, Mitterberg, Hard 1802, Bahn 1847, Schulpflicht 1874, Fabrikgesetz 1877, Zeitangaben der Epochen.
- Dabei gefunden (D, Sackgassen), behoben:
  - Zeiger zum Bohnerz konnte auf eine Wiese zeigen, die man nicht betreten kann (Wiese braucht freies Land daneben). Jetzt zeigt er auf den Wald daneben.
  - Im Frühling wuchs der frisch gefällte Weg zum Bohnerz wieder zu (Schutzregel kannte nur das Kupfererz). Bohnerz zählt jetzt mit; neuer Wald (Frühling, Notfall, Holzfäller) darf keine Felder abschneiden und nicht auf die Spitze eines Wegs wachsen.
  - Test siedlung-modi: Kundschafter hatte zu wenig Zeit (25 → 60 s). Der Test war dadurch etwa jedes 4. Mal rot; jetzt 15 von 15 grün.
- Offen: dorf-3d wackelt selten («Brücke»), war schon vorher so. Nächster Durchgang: B Siedlung: KI-Sprache, Sek-B-Niveau.

### 2026-12-05 · B Siedlung: KI-Sprache, Sek-B-Niveau
- 636 Siedlungstexte geprüft. KI-Floskeln: nur «Geschafft!» am Ende jedes Zeitalters, gelassen (echtes Ereignis, 4×).
- Sätze ab 16 Wörtern geteilt: Blockhaus, Winter, Pfahlbau, Kontor, Bahnhof, Händler (Zinn).
- Schwere Wörter ersetzt: «Netzschwimmer» → «Schwimmer aus Rinde für die Netze», «Pfahlbausiedlungen/-Fundstellen» → «Pfahlbauten/Pfahlbau-Orte», «bronzezeitliche Siedlung» → «Siedlung aus der Bronzezeit», «Fensteranordnung» → «Grösse der Fenster».
- Einheitlich «Zeitalter» statt «Epoche» (Axt-Info, Fenster-Hilfe, Zertifikat).
- Knopf «Zurück in die Gegenwart» → «Zur Gegenwart». Knöpfe mit Kosten («Brücke bauen · 40 Holz») bleiben so, das Muster ist einheitlich.
- Gelassen: «Industrialisierung» (Name des Zeitalters, wird im Kapitel erklärt), «nachhaltige Forstwirtschaft» (Lernziel, im Satz davor erklärt).
- Nächster Durchgang: B Hauptspiel: Sinn und Fakten.

### 2026-12-05 · B Hauptspiel: Sinn und Fakten
- Geprüft: 12 Geschichtskapitel, 26 Minen-Orte, 5 Fabrik-Orte, 47 Tiere mit Orten, Quiz (8 Fragen), Wissensfelder, 112 längere Infotexte in kern. Quellen in SOURCES.md (Abschnitt «Prüfung 5.12.2026»).
- Fakten korrigiert:
  - Kongo-Kapitel und Bild: Katanga-Kupfer «ab 1906» → «ab 1911» (1906 wurde die Firma gegründet, 1911 floss das erste Kupfer).
  - Goldküste: «1872 ... wurde britische Kolonie» → «1872 übernahm Grossbritannien Elmina. Ab 1874 war die Goldküste eine britische Kolonie.»
  - Gold-Kapitel: Zeitangabe «ab 600 v. Chr.» → «ab 630 v. Chr.» (passt zu «7. Jahrhundert» im Text).
- Widersprüche zwischen Texten behoben:
  - China fördert Seltene Erden: «rund 60 %» (2 Texte) gegen «rund 70 %» (Ort Bayan Obo). Jetzt überall 70 % (USGS).
  - China Silizium: «etwa 70 %» gegen «fast 80 %». Jetzt überall fast 80 %.
  - Spruce Pine: «fast ausschliesslich» gegen «ein grosser Teil». Jetzt «zum grössten Teil».
- Spielzahl korrigiert: «Zufriedene fördern bis zu 60 % mehr» stimmte nicht mit dem Code (Faktor 0,55 bis 1,15). Jetzt: «etwa doppelt so viel wie sehr unzufriedene».
- Gegen den Code geprüft und stimmen: Lohn Kongo 130, Ladekabel-Rezept, Ausbeute Kupfer 35 % / Gold 8 % / Silizium 70 %, Lager drückt Preis bis 35 %, Streik unter 32 %, Ruf 20 kostet rund ein Drittel Nachfrage (gegenüber Start 70), Ausbau verdoppelt jede 10. Stufe, Spieltag 3 s, Ereignisse (18 Tage, 30 Tage 55 %, 80 Tage ×3, 28 Tage 65 %, 45 Tage −40 %, Busse 180'000), Saison Konsole/TV ×1,8.
- Gelassen: Weltanteile Kobalt (73 %), Tantal (52 %), Nickel (67 %), Bauxit (34 %), Silber Mexiko (23 %, «rund ein Fünftel»), Ghana grösster Goldförderer Afrikas, Escondida, Mountain Pass, Bisie 2025, alle Tiere passen zu ihren Orten.
- Nächster Durchgang: B Hauptspiel: KI-Sprache, Sek-B-Niveau.

### 2026-12-05 · B Hauptspiel: KI-Sprache, Sek-B-Niveau
- Rund 1700 Texte ausserhalb von Siedlung und Ländernamen geprüft. KI-Floskeln: praktisch keine. Entfernt: ✨ im Status «Bonus aktiv». Gelassen: «Dein erstes {Produkt}!» (echtes Ereignis, einmal).
- Sätze ab 17 Wörtern geteilt: Eisen t2/t3, Kongo t3, Konfliktmineralien t1/t3, E-Bike-Motor, Modell-Hinweis, Beispielweg. Grammatik: «Fast drei Viertel … kommen» (Plural).
- Fachwörter vereinfacht: Kathodenmaterial → «Pluspol im Akku (Kathode)», Permanentmagnete → «Magnete», korrosionsbeständig → «die nicht rosten», Fertigwarenpreise, Raffineriedurchsatz, Einflussfaktoren, Kassenbewegungen.
- Gelassen (Lernziel oder Eigenname): Lieferkettengesetz, Herkunftsnachweis, Konfliktmineralien, Transparenzbericht, Konzernverantwortungsinitiative.
- Knöpfe: alle höchstens 2 Wörter oder Verb + Kosten.
- Bereich B ist damit fertig. Nächster Durchgang: C UI (Siedlung hochkant/quer).

### 2026-12-05 · C Hauptspiel hochkant/quer (begonnen)
- Screenshots mit einem Spielstand an Tag 93 (Einfach) in 412×915, 360×780, 1280×600 und 1280×720. Kein waagrechtes Überlaufen, keine Texte mit «…» abgeschnitten.
- Behoben: Unter einem Ereignis standen «Speichern & zum Hauptmenü» und «Spielstand exportieren» im gleichen Stil wie die Antworten und wirkten wie zusätzliche Antworten. Jetzt mit Trennlinie, kleiner und ohne Füllung (spielstaende.js).
- Gesehen, noch offen: Auf 360 px liegen die Pins im Kongo (Co, Ta, Ta, Sn, Cu) dicht übereinander. Prüfen, ob sie sich beim Antippen gegenseitig verdecken.
- Nächster Durchgang: C Hauptspiel weiter (Mine, Team, Wissen, Markt in allen Grössen; Pins im Kongo).

### 2026-12-05 · C Hauptspiel fertig, D Zahlen, F erste 5 Minuten (1 h am Stück)
- C, Karte: Tipp auf Katanga öffnete Rubaya (auf allen Grössen). Ursache: Das ausgeblendete Namensschild eines Pins gehörte weiter zum Knopf und lag über dem Nachbar-Pin. Jetzt ist bei ausgeblendetem Namen nur der runde Knopf tippbar (pins-im-land.js). Zweite Ursache: Die vergrösserte Tippfläche der Warnmarke «!» deckte auf verkleinerten Pins die Mitte ab (Tipp auf die Mine öffnete die Erklärung). Auf Pins wächst sie nur noch nach oben und rechts (engpass-marken.js). Neuer Test tests/e2e/pins-tippbar.mjs.
- C, 720p und quer: Szene im Minenfenster auf niedrigen Bildschirmen flacher, volle Breite, Ausschnitt um die Arbeiter (blatt-kauf.js). Raffinerie: Belegschaft vor der Spezialisierung, damit der Regler ohne Scrollen sichtbar ist.
- C, Seiten (Markt, Team, Ziel, Wissen): ⚙ und ✕ schwebten beim Scrollen über Zahlen («40 Stück/Tag» verdeckt). Jetzt liegt die Leiste beim Scrollen auf Papier über die ganze Breite.
- C, Kleinigkeiten: «Mehr»-Knopf der Hinweiskarte mit 44 px Tippfläche (Aussehen gleich). «Laufendes Geschäft (zählt fürs Ziel)» hiess gleich wie die Monatszahl darüber → «Bisher in dieser Etappe (zählt fürs Ziel)». «Mehr = neu einstellen» → «Mehr: neue Leute anstellen». «65 % · 14 T.» → «65 % · noch 14 Tage», «US-Dollar / Fertigwaren» aus dem Code in texte.de.js.
- D, Zahlen geprüft und stimmen: 16 Verbesserungen, Streik (2/5/20 Tage), Unfall (10/25 Tage), Recherche (−20 % Smartphone, 60 Tage), Lieferkettengesetz (+30 %, 90 Tage, Busse 180'000), Erdbeben, Dollar, Schwierigkeit (+20 %/halbe Betriebskosten, −30 %), Quiz-Rabatt 20 %, Spielende bei −800'000, Lohnspanne 130 bis 5'600, Team-Summen.
- D, korrigiert: Streik «Löhne um 20 % erhöhen» stimmte nicht (Code: eine Lohnstufe = +43 % bzw. +45 %) → «Löhne eine Stufe erhöhen». «800’000» mit falschem Apostroph.
- D, nicht mehr angezeigt: alte Tutorial-Texte im Kern («+10», «40 Leute»); einfuehrung.js ersetzt die Schritte.
- F, erste 5 Minuten (360 px, Einfach, dem Zeiger folgend): Intro 3 Seiten, Wahl klar, 10 von 12 Aufgaben in 5 Minuten, nur 2 kurze Meldungen. Zweimal etwa 75 s Warten auf Holz (Hütte, Steinbeil); das rote «Fehlt»-Abzeichen erklärt «Lass mehr Bäume fällen». Gelassen.
- ERLEDIGT (Entscheid User 5.12.): Löhne und Betrieb werden am Monatsende nach dem Stand an diesem Tag abgerechnet. Wer am Tag 30 alle Leute in den Pool zieht, zahlt für sie 200 statt bis 5'600 pro Person; wer am Tag 29 anstellt, zahlt den vollen Monat. Empfehlung: Kosten täglich auflaufen lassen und am Monatsende abrechnen (gleiche Summe bei normalem Spiel, neues Feld im Spielstand nötig).
- Nächster Durchgang: D Sackgassen/Ausnutzbares Firma (nach dem Entscheid), dann E Aktionen.

### 2026-12-05 · E Aktionen Firma
- Alle data-tun-Aktionen der Firma geprüft, Tabelle oben. Käufe haben keine Bestätigung, zeigen aber den Betrag gross auf dem Knopf. «Zurücksetzen» speichert und geht ins Menü, es geht nichts verloren.
- Behoben: Lohnstufe senken kostete unter 70 % Zufriedenheit nichts, erhöhen gab immer +6. 4× hin und her: 50 → 74. Jetzt kostet Senken immer (6, über 70 wie bisher 12). Test tests/e2e/lohn-umschalten.mjs.
- Texte aus dem Code: «Raffinerie … gebaut.», «… : Sicherheit verbessert.», «… erstmals hergestellt» nach texte.de.js. Build-Sperre ignoriert jetzt führende Satzzeichen («<b>Ort</b>: …»).

### 2026-12-05 · F Zeitalterwechsel
- Jungsteinzeit → Bronzezeit: Hütten werden Blockhäuser (Meldung mit Platz), Pfahlbau-Hinweis, Wald wächst nach (Meldung).
- Bronzezeit → Eisenzeit: Pfostenhäuser, «Kupfermine und Bronze-Ofen arbeiten weiter» (Ofen ruht ab dem Bronze-Ziel, steht im Ofen-Text), Bohnerz neu, Wald wächst nach.
- Eisenzeit → Industrialisierung: Arbeiterhäuser, «Erz und Kohle gräbt hier niemand mehr», alte Werke stillgelegt und so angezeigt. Eisen-, Erz- und Kohlevorrat verfallen ohne Meldung; die Zähler sind ab dann ausgeblendet, darum gelassen.
- Alle 16 e2e-Tests grün.
- D, Pleite (Firma): Der Dialog sagte nur «Kasse unter −800'000». Jetzt mit Ursache aus dem Monatsbuch der letzten 3 Monate (Einnahmen, Löhne und Betrieb, Bauen) und einem Satz, was half: weniger Personal/mehr verkaufen oder weniger auf einmal bauen (logik-fixes.js).
- C: «CHF» und Betrag brechen nicht mehr auseinander (geschütztes Leerzeichen in chf(); Meldungsverlauf im Spielstand behält es).

### 2026-12-05 · D Lohnabrechnung (Entscheid User)
- Löhne und Betrieb laufen jeden Tag auf (1/30 der Monatskosten, S.lohnLauf/S.betriebLauf, im Spielstand gespeichert) und werden wie bisher am Monatsende abgerechnet. Bei normalem Spiel gleiche Summe.
- Vorher: 29 Tage 40 Leute, an Tag 30 alle abziehen → Abrechnung 8'000 statt 224'000. Jetzt 216'800. Wer erst an Tag 59 einteilt, zahlt nur die Tage, an denen gearbeitet wurde (22'400).
- Text im Team: «Laufende Kosten zählen jeden Tag. Abgerechnet wird alle 30 Spieltage.» Neuer Test tests/e2e/lohn-abrechnung.mjs; wissen-team.mjs angepasst (setzt die bereits aufgelaufenen Tage).
- Alte Spielstände: Mitten im Monat geladen, zählt die Abrechnung erst ab dem Laden (einmalig etwas tiefer).

### 2026-12-05 · 3D-Dorf: Leute über Wasser, Test «Brücke» wackelte
- Ursache 1 (Test): Liegt die Brücke weit vom Dorf, ist die Figur nach 12 s noch nicht dort (die Arbeit läuft schon). Test wartet jetzt bis 30 s und hört auf, sobald 40 Schritte auf der Brücke gemessen sind.
- Ursache 2 (echter Darstellungsfehler): Beim Ausweichen (andere Leute, Seitwärtsschritt beim Hängen, Sprung nach langem Hängen) liefen Leute neben der Brücke übers Wasserfeld. dorf-3d.js: Ein Schritt auf ein Wasserfeld ohne Brücke ist nur erlaubt, wenn das Ziel dort liegt (Boot am Steg); sonst geht die Person ohne Ausweichen direkt zum Wegpunkt oder bleibt kurz stehen.
- Ergebnis: vorher etwa jeder 2. bis 4. Lauf rot, jetzt 14 von 15 grün. Der Test schreibt im Fehlerfall den Verlauf der ersten Person im Wasser (Rolle, Phase, Feld) mit, damit der seltene Rest gefunden werden kann. leutePos() liefert dafür zusätzlich Rolle und Phase.

### 2026-12-05 · Händler zum Verhandeln (Wunsch Matty)
- Vorher: Handelsplatz gab alle 6 s 1 Zinn für 2 Nahrung, mit Meldung jedes Mal; man sah keinen Händler. Kontor kaufte Baumwolle automatisch.
- Jetzt: Ein Händler kommt sichtbar an (2D: läuft vom Rand zum Stand; 3D: Figur/Gespann läuft über die Felder) und wartet am besetzten Handelsplatz (Bronze-, Eisenzeit) bzw. Kontor (Industrialisierung), bis man ihn antippt. Sprechblase «…» und drei Geduld-Wolken.
- Verhandeln im Fenster des Stands: Annehmen, Ablehnen oder Gegenangebot (−/+, «Bieten»). Unter seinem verdeckten Mindestpreis (65–85 % des Angebots): eine Wolke weniger, er sagt «Das ist viel zu wenig.» oder «Fast.» und kommt 30 % entgegen; nach drei Wolken zieht er weiter. Preis schwankt (×0,8–1,4, im Winter teurer, weil Nahrung knapp ist).
- Aussehen je Zeitalter (zeitgerecht): Bronzezeit zu Fuss mit Rückentrage, mit «Karren» Ochsenkarren mit Scheibenrädern (5 statt 3 Zinn), mit «Boot» Einbaum (kommt öfter); Eisenzeit Pferdewagen mit Speichenrädern; Industrialisierung Planwagen mit zwei Pferden (60 Baumwolle), mit Bahnhof Güterzug (120). Planwagen mit Pferden erst um 1850, nicht in der Bronzezeit.
- Lernziel: Preise entstehen beim Handeln (Weg, Jahreszeit, Verhandlung); Feilschen hat ein Risiko; der Transport ändert sich über 3000 Jahre.
- Zeiger zeigt auf den Stand, wenn ein Händler wartet und Zinn (Bronze-Aufgabe) bzw. Baumwolle fehlt. Erste Ankunft mit Meldung, danach nur kurze Meldung.
- Garn verkaufen sowie Nahrung, Holz und Kohle kaufen bleiben beim Kontor automatisch.
- Tests: neuer tests/e2e/haendler.mjs; Kontor-Test in siedlung-modi.mjs auf Planwagen und Zug umgestellt.


### 2026-12-05 · Händler gut sichtbar
- Wartet ein Händler, zeigt in jedem Schritt ein gelber Pfeil mit Rand auf den Handelsplatz (2D und 3D), zusätzlich zu den Pfeilen der Aufgabe. Bisher nur bei «Bronze sammeln» oder wenig Baumwolle.
- Der Pfeil sitzt beim Händler über Sprechblase und Wolken, sonst wäre er verdeckt. Ist der Händler weg, verschwindet der Pfeil.
- Test haendler.mjs prüft Pfeil da/weg.
- Ankunft: Die ersten 6 Sekunden nach der Ankunft ist der Pfeil grösser, hüpft schneller und der Rand blinkt rascher (2D und 3D). Danach normaler Pfeil, bis man mit ihm handelt.

### 2026-12-06 · Testlauf Einfach (Nacht) · Brücke, Händler, Wissen
- Ganzer Lauf Dorf → Firma auf Einfach, danach Firma mehrmals mit Wissen ignorieren/halb/voll. Bericht: [TESTLAUF-2026-12-06.md](TESTLAUF-2026-12-06.md).
- Behoben: Brücke führte den Bach entlang zu Wald am eigenen Ufer (2 Stellen: «neues Land» und «am Ufer»), Händler-Knöpfe verrutschten nach seiner Antwort, Firma-Hinweise «Rohstoffbestand hoch», «Neues Produkt» (jetzt auch Einfach) und «Warenbestand hoch» (weniger Fabrik statt mehr Verkauf).
- Offen (Entscheid): Baumwoll-Sackgasse in der Industrie; Wissen-Verbesserungen lohnen sich nicht und lösen Überproduktion aus; verschwundene Bronze-Brücken nicht nachgestellt.

### 2026-12-06 · Entscheide nach dem Testlauf
- Industrie (Matty: «kleinere Mengen»): Reicht das Geld nicht, bringt der Händler weniger Baumwolle (Zehner, mind. 10). Ohne Baumwolle verkauft das Kontor auch den Rest Garn (unter 10). Bei wenig Baumwolle hält das Kontor beim Kauf von Kohle und Holz den Preis von 10 Baumwolle zurück; Nahrung geht vor. Test in siedlung-modi.mjs.
- Wissen-Quiz (Matty): Richtig beim ersten Versuch gibt Rabatt auf die Verbesserungen im Feld: Einfach 70 %, Mittel 50 %, Schwer 30 % (vorher 20 %). Test in firma-hinweis.mjs.
- Noch offen: Produktions-Verbesserungen lösen Überproduktion aus, wenn die Nachfrage begrenzt (Hinweis erklärt es jetzt). Vorschlag bleibt: Wirkung «jetzt» am Knopf zeigen.
- Wissen (Matty «Yyy»): Jede Verbesserung zeigt über dem Knopf, was sie jetzt bringt: «Bringt dir jetzt etwa +CHF X pro Monat. Nach etwa N Monaten hast du das Geld wieder.» (mit Quiz-Rabatt gerechnet) oder warum nicht («Die Leute kaufen schon alles», «Deinen Fabriken fehlt kein Material», «Dein Verkauf schafft schon alles»). Mehr Produktion über die Nachfrage: Zusatz «Achtung … weniger Leute in die Fabrik, sonst sinkt der Preis». Modul perk-jetzt.js, Test in firma-hinweis.mjs.

### 2026-12-06 · Rückmeldungen Matty am Handy (früh)
- Kapitel in der Firma gratis (Belohnung bleibt). Quiz-Rabatt Einfach 70 / Mittel 50 / Schwer 30 %. Verbesserungen zeigen, was sie jetzt bringen (perk-jetzt.js).
- Aufgabenkarte: «Aufgabe 3/13» und Titel in einer Zeile; «Erledigt» als grüne Zeile in der Karte statt Kasten darüber, keine zweite Meldung unten (auch «Tutorial geschafft»); Belohnung als Klartext (vorher roher HTML-Code); Texte gekürzt (Hinweise, Engpass, Tutorial, Wissens-Quests).
- Mine/Raffinerie/Fabrik: Änderungen als Zahlen («Förderung +65 pro Tag», «Lohn +CHF 1'300 pro Monat») statt Prozent. Fabrik im Bau: Hammer und Text am Balken. Fehlendes Material im Rezept pulsiert, Antippen führt zur bremsenden Stelle.
- Karte: Lieferweg-Knopf entfernt; nach Zwei-Finger-Zoom kein Sprung mehr an den Rand; Pins wachsen beim Hineinzoomen mit; Madagaskar gehört zu Afrika (Nebel). Kabelbild: Aluminium nicht mehr abgeschnitten.
- Arbeiter standen still: Einstellung «Animationen: aus» (gewollt).
- 3D-Lauf Einfach + Firma ohne/halb/alle Quiz: [TESTLAUF-2026-12-06-3D.md](TESTLAUF-2026-12-06-3D.md). Brücken-Hänger in der Eisenzeit (Fels als eigenes Ufer) behoben. Mit den neuen Wissen-Regeln: ohne Quiz 2,15 Mio, halb 3,37 Mio, alles 3,43 Mio laufendes Geschäft.

### 2026-12-06 – C/D: Bauliste im Dorf
- Karte neu: Bild 36 px oben, Name, Ertrag als grüne Rate («+50/min Wasser» statt «mehr Wasser»), Preis zuunterst als hellrote Pille mit dunkler Zahl.
- Farbe des Zeitalters als Rahmen statt Streifen oben; Aufgaben-Hinweis als gelber Ring aussen.
- Rate kommt aus `ertrag()` für genau dieses Feld (Bach, Wald, Werkzeug zählen mit). Gebäude ohne Ertrag (Wohnplatz, Lager) behalten ihr Wort.
- Test: siedlung.mjs prüft «+n/min» auf der Brunnen-Karte.

### 2026-12-06 – C: Knöpfe der Aufgabenkarte rechts oben
- «Ziel zeigen» steht auf dem Handy in der Zeile von «Aufgabe 9/13» und Titel, ganz rechts. Keine eigene Zeile mehr; der Fortschritt ist nur noch der dünne Balken.
- Tipp: gleicher Knopf mit Text statt nur Pfeil. «Wissen ansehen» ebenfalls oben rechts, Titel der Wissens-Quest darunter.
- Unter 380 px Breite nur der Pfeil, damit der Titel nicht umbricht (gameplay.mjs prüft 320 px).
- Bauliste: Karten 94 px breit, die grüne Rate hat links und rechts Abstand zum Rand.

### 2026-12-06 – C: «Erledigt» verdeckt die Karte nicht mehr
- Die grüne Zeile «Erledigt: …» kommt jetzt auch in die eingeklappte Aufgabenkarte (Karte und Menüs), statt als Kasten darüber zu liegen. Die Seite rückt nach, solange die Zeile steht.
- Ist der Klapp-Knopf da, zeigt er nur den Pfeil; «Ziel zeigen» und «Wissen ansehen» stehen links davon.

### 2026-12-06 – C/B: UI-Durchgang «alles stauchen»
- Start-Karte (Expedition): ein Ziel pro Zeile (Name · Rohstoffe · Tage und Preis), «empfohlen» als Fähnchen am Rand. Text kürzer.
- Gesperrter Ort im Tutorial: «Zu Dresden» rechts neben dem Satz; der graue Knopf «Noch nicht dran» fällt weg (sagte dasselbe).
- Personal-Regler: Lohn als eine Zeile statt Kasten mit drei Zeilen (Rohstoffquelle, Raffinerie, Fabrik, Verkauf).
- Team: Bild kleiner, Lohntext in einem Satz, «−5 entlassen» nur wenn es freie Leute gibt.
- Wissen: Einleitung stimmte nicht mehr («20 % billiger»), jetzt ohne Zahl, weil der Rabatt je nach Schwierigkeit 70/50/30 % ist.
- Kürzer: Fabrik produziert, Lager selbst verkaufen, Fabrik voll besetzen, Erfolg Ruf-Quest.
- Offen: Markt hat Lohn doppelt (Zeile «Jeden Monat» und «Lohnkosten»); grosser grauer Knopf «Nichts zu verkaufen».

### 2026-12-06 – C: Markt und Aufgabenkarte
- Markt: Lohn nur noch als «Lohnkosten» (Kasten «Jeden Monat» weg, erscheint nur beim Ziehen als Änderung). «Nichts zu verkaufen» / «Heute schon verkauft» als schmale graue Zeile.
- Aufgabenkarte auf dem Handy immer «Aufgabe 9/13 Titel» in einer Zeile, auch bei offenem Fenster; das Karten-Symbol steht rechts in dieser Zeile statt über dem Text.

### 2026-12-06 – D/F: Zwei Durchläufe Mittel
- Siehe TESTLAUF-2026-12-06-MITTEL.md. Ohne Wissen CHF 2.87 Mio (Ziel 3 Mio verfehlt), mit allem CHF 4.58 Mio (erreicht).
- Offen: Start per Code GW4XR hat keinen Nebel (keine Expeditionen).

### 2026-12-06 – D: Start per Code mit Nebel
- Code GW4XR (Gegenwart) startet jetzt wie nach dem Dorf: Europa offen, Rest unter Nebel, zuerst die Expedition. Vorher war die ganze Karte offen.
- Tests, die etwas anderes prüfen, nehmen den Nebel nach dem Start weg; gameplay.mjs prüft, dass er da ist.
- karten-gebaeude.mjs: Grössen ohne das Mitwachsen beim Zoomen gemessen (Pins wachsen seit heute beim Hineinzoomen).

### 2026-12-06 – Code: Aufgabenkarte an einem Ort
- `aufgabe-stil.js` enthält alle Stilregeln der Aufgabenkarte (vorher 8 Dateien). 31 Vorrang-Markierungen weg, Aussehen pixelgleich (tests/ui-vergleich.mjs).
- Build lässt keine neuen `!important` mehr zu (222 → 194).

### 2026-12-06 – C: Aufgabenkarte auf dem PC
- 1280×720: Karte mindestens 380 px breit (vorher ≈ 180 px, sehr hoch), gleiches Raster wie auf dem Handy: «Aufgabe 9/13», Titel und «Ziel zeigen» in einer Zeile.
- Eingeklappt mit «Wissen ansehen»: Knopf rechts in der Zeile, kein «Mehr» mehr darüber (Handy und PC).
- Erledigt-Zeile in der eingeklappten Karte: «Mehr» rutscht nach unten statt darüber.

### 2026-12-06 – Werkzeuge: Autopilot und Rechentest
- `tools/autopilot/lauf.mjs` (Firma und Dorf), `tests/e2e/rechnung.mjs` (7 s, in CI), Brückentest auf festem Spielstand.
- Einfach ohne Wissen: CHF 2.6 Mio bei Ziel 1 Mio. Offen: Ziel Einfach anheben? Schwer-Ziel (2 Mio) tiefer als Mittel (3 Mio)?

### 2026-12-06 – D: Etappenziel Einfach 1.5 Mio
- Entscheid Matty: Einfach CHF 1.5 Mio statt 1 Mio (ohne Wissen erreichte der Autopilot 2.6 Mio). Mittel 3 Mio, Schwer 2 Mio bleiben (Schwer: Entscheid 5.12., weniger Verkaufserlös).

### 2026-12-06 – Code: Reiter-Vorlagen
- Team, Markt, Ziel, Wissen-Kopf: Sätze in texte.de.js, HTML im Code. Wer Texte kürzt, kann das Layout nicht mehr brechen. Aussehen unverändert (Vergleichsbilder).

### 2026-12-06 – Code: Fenster der Orte
- Rohstoffquelle, Raffinerie, Fabrikstandort: Sätze in texte.de.js (kern.mine.*, kern.raff.*, kern.ort.*, kern.fab.*), HTML im Code. Aussehen unverändert.

### 2026-12-06 – Code: weitere Vorlagen
- Wissensfeld, Einstellungen, Meldungsverlauf, Ziel-Karten, Zertifikat-Karte, Fensterköpfe: Sätze in texte.de.js, HTML im Code. Aussehen unverändert (78 Vergleichsbilder).

### 2026-12-06 – Code: siedlung.js aufgeteilt (Anfang)
- Stil → siedlung-stil.js, Bilder (Felder, Symbole, Zeitsprung-Karten) → siedlung-bilder.js. siedlung.js 3'614 → 2'608 Zeilen. Aussehen unverändert (93 Vergleichsbilder, jetzt auch Dorf).
- dorf-3d.mjs: Brückentest nimmt den nächsten Bach (3 von 3 grün).

### 2026-12-06 – Code: siedlung.js weiter aufgeteilt
- Händler, Zeitreise und Import-Prüfung in eigene Dateien (siedlung-haendler.js, siedlung-zeitreise.js, siedlung-pruefen.js). Verhalten und Aussehen unverändert (Tests, Vergleichsbilder).

### 2026-12-06 – Code: Meldungen und toter Code
- Toasts ohne überflüssige Vorrang-Markierungen; Lieferweg-Knopf-Code und -Stil gelöscht (Knopf war schon aus). !important 194 → 173. Neuer Test meldungen.mjs (Ein-/Ausblenden, Lage).

### 2026-12-06 – Code: Vorrang-Markierungen
- Kartenfilter und Dorf-Stil aufgeräumt: !important 173 → 148 (heute insgesamt 222 → 148). Aussehen unverändert.

### 2026-12-06 – Code: Vorrang-Markierungen, toter Code
- Streik/Unfall-Markierung, Feinschliff, Leistung, Bau-Ring: !important 148 → 92. Tote Transport-Legende gelöscht. Aussehen unverändert (114 Vergleichsbilder, Lage-Prüfung der Erledigt-Zeile).
- 6.12.2026 (D/C, Dorf): Zwei Dorf-Animationen liefen nie: das hackende Beil beim Holzfällen und das Pulsieren der vollen Reuse. Ihre Regeln standen in `@media (prefers-reduced-motion:no-preference)`, und `bewegung-immer.js` löscht solche Regeln. Jetzt ohne Bedingung; «Animationen: aus» stoppt sie weiterhin. Zur Laufzeit geprüft: Regeln vorher fehlend, jetzt aktiv.

### 2026-12-07 – C: Orte auf der Karte tippbar
- Gemessen, wie viel Fläche jedes Orts antippbar ist (Aufgabe 9, ohne Nebel). Auf dem PC waren Fresnillo, Jiangxi und die Raffinerie USA zu 0 % tippbar, Potosí zu 20 %. Grund: Ein Ort ist ein Knopf so breit wie sein Name; die leere Fläche daneben und Namen über fremden Orten fingen den Tipp ab (z. B. «Corpus Christi» über Fresnillo).
- Jetzt tippbar: nur der runde Knopf und der Name. Ein Name über einem fremden Knopf bleibt sichtbar, nimmt aber keinen Tipp an. Raffinerie USA 0 → 51 %, Potosí 20 → 78 %, Distomo 51 → 100 %. Bild unverändert (114 Vergleichsbilder gleich).
- Test `pins-tippbar.mjs` prüft das jetzt auch auf dem PC (Gegenprobe ohne Fix: rot).
- Offen: Wo Orte selbst übereinander liegen (Fresnillo unter Fabrik Mexiko, Jiangxi unter Raffinerie/Fabrik China, Gatumba unter Bisie: 7–44 % frei), hilft nur mehr Abstand in `pins-im-land.js` (Regel 34 Kartenpixel, Orte sind aber 45 px gross). Ändert die Lage vieler Orte – siehe nächster Eintrag.

### 2026-12-07 – C: Dorf-Meldungen mit Ertrags-Abzeichen
- «Getauscht: +15 Nahrung.» → «Barren getauscht» + grünes Abzeichen (Ähre +15). Gleich bei Nüssen, Jagd, Jagdhund, Abbauen (Holz zurück), Garn (Franken), Reuse (nur Verlauf). Auch im Verlauf. Sätze ohne Zahl in texte.de.js.
- Beobachtet: `siedlung-modi.mjs` scheitert selten bei «Eisen entsteht aus Erz und Kohle» (1 von 4 Läufen, auch ohne Änderung). Offen: Test robuster machen.
- Entscheid offen: Orte, die selbst übereinander liegen (Fresnillo/Fabrik Mexiko, Jiangxi/China, Gatumba/Bisie). Probe mit Mindestabstand 44 statt 34: Paare unter 30 px 14 → 1, aber 26 von 38 Orten verschoben, einige weit (Fabrik Vietnam, Jiangxi, Gatumba aus Ruanda hinaus). Nicht übernommen.

### 2026-12-07 – D: Sackgasse «Weg zum Bohnerz» (Eisenzeit)
- Gefunden über den unzuverlässigen Test: 15 Starts mit Code EZ5HT (Zufallskarte). Einmal zeigte der Pfeil auf einen Bach ohne Brücken-Knopf – Spielende wären dort hängen geblieben. Grund: Der Wegweiser rechnete jedes Wasserfeld als «Brücke möglich», die Brücke ist aber nur erlaubt, wenn drüben neues Land liegt.
- Behoben in `wegZumErz`: erster Schritt ins Wasser nur, wo eine Brücke baubar ist. Danach 25 neue Zufallskarten: alle kommen bis zur Erzgrube.
- Test `siedlung-modi.mjs`: mehr Versuche beim Grubenbau, Fehlermeldung nennt jetzt Schritt und Werke.
- Einmal blieb der Pfeil auf einem Wald, der nicht fertig gefällt wurde. Wahrscheinlich waren keine Leute frei (gefällt wird nur von freien Leuten). Im Spiel steht dann «Wartet auf freie Leute» – keine Sackgasse, nur im Test aufgefallen.

### 2026-12-07 – D/E: Wissens-Quiz ohne freies Raten (Matty: «Fix 1»)
- Vorher: Nach einer falschen Antwort durfte man weitertippen, bis es stimmte. Nur der Rabatt ging verloren.
- Jetzt: Falsch → Antworten wackeln, dann **Erklärung zur verpassten Frage** und eine **andere Frage** zum gleichen Feld. Die zwei Fragen wechseln sich ab. Freigeschaltet wird nur mit einer richtigen Antwort; Rabatt nur beim ersten Versuch (wie bisher).
- 8 neue Fragen mit je einer Erklärung, Antworten stehen im Theorie-Teil des Felds. Geprüft, dass die Erklärung zur ersten Frage die zweite nicht verrät (Geologie, Markt, Modell angepasst).
- Gewählte Frage wird mit dem Spielstand gespeichert (`wissenQuizFrage`, Import-Prüfung 1–2). Autopilot beantwortet die jeweils gültige Frage.
- Test `tests/e2e/quiz.mjs` (CI): falsch → Erklärung + Frage 2 → falsch → Frage 1 → richtig → frei ohne Rabatt; sofort richtig → Rabatt; Spielstand.

### 2026-12-07 – C/F: Hinweis-Kanal (Matty: «Fix 2»)
- **Gemessen** (Autopilot, Neustart Mittel, Handy, 10 Min., neue Option `--hinweise`): Toasts kommen schon einzeln und nie über einem Dialog (Warteschlange im Kern: Alarm zuerst, höchstens 2 neueste, max. 10 Tage alt). Der Tipp steht in der Aufgabenkarte, keine eigene Einblendung. Überlappung verschiedener Hinweis-Arten: keine. Das Problem war die **Menge**: 50 Toasts in 10 Min., 19 davon Monatsabschlüsse.
- **Regel neu: «leise»** – ein Eintrag mit dieser Art steht nur im Verlauf, ohne Toast. Monatsabschluss ist ab Tag 100 leise, wenn er nichts Neues sagt (Gewinn wie im Vormonat). Verlust, Kippen von minus zu plus und der erste Monat einer Etappe melden sich weiter. Die Monatsübersicht (Tippen auf «Tag») zeigt alles.
- Nachher gemessen: Monats-Toasts 19 → 10 (der Rest sind Verlustmonate), Toast sichtbar 72 % → 61 % der Zeit.
- Spielstand-Prüfung erlaubt jetzt mehrere Arten («gut leise»). Test `tests/e2e/hinweis-kanal.mjs` (CI).
- Beobachtet: Der Autopilot spielt auf Handygrösse viel schlechter (−1.4 Mio statt +4.6 Mio auf 1280). Vermutlich findet er Knöpfe nicht – prüfen, bevor Handy-Läufe für die Balance zählen.
- Offen, für später: wiederholte Ereignisse (Containerstau, Regenzeit je 3–4×) beim zweiten Mal kürzer.

### 2026-12-19 – Analyse Epoche für Epoche, dann «Fix all» (E1–E6)
- **Analyse** (vormittags, `docs/ANALYSE-2026-12-19.md`): zwei ganze Autopilot-Läufe (Einfach Handy, Mittel PC), alle 44 Dorf-Aufgaben, Fragen und Kapitel gelesen.
- **E1 – Aufgabentexte:** Auf dem Handy klappt die Karte nach 8 s auf den ersten Satz zu. Bei 16 von 44 Aufgaben war das nur der Grund («Es ist um 1850.»). Jetzt steht die Handlung vorne. Die Build-Prüfung verlangt, dass jede Dorf-Aufgabe mit einem Handlungsverb beginnt.
- **E2 – Mittel kürzer:** `essen` 0.8 → 0.7. Gemessen: Das Dorf dauert 55 statt 62 Minuten, die Eisenzeit 13 statt 20 Minuten.
- **E3 – Firma:**
  - Sachfehler Europa (Polen und Schweden bauen Kupfer ab) umformuliert.
  - «Bis Bronze fehlen noch» nennt denselben Betrag wie «Bis zum Ziel».
  - Lohn-Kachel zeigt die Münze «Fr» statt $ und bricht die Zahl nicht mehr um.
  - Die Meldung «eingestellt · ab jetzt Lohn» kommt nur beim ersten Mal.
  - Auf dem Handy bleibt der Tipp-Titel bei offener Seite sichtbar.
- **E4:** Beim Kundschafter steht «Fehlt: Nahrung» auf der Aufgabenkarte.
- **E5:** LEHRPERSONEN.md nachgeführt (Medaillen, Rabatt, Leute-Ziele, Zeiten).
- **E6:**
  - Trefferflächen mindestens 44 px hoch; sichtbar bleibt alles gleich gross.
  - Schrift unter 11 px auf 11 px gehoben.
  - Auf 360 px bleiben Tempo und Zahnrad 35 px breit.
  - Breitbild, Einstellungen und Dorf am PC bleiben offen (am 9.12. verworfen).
- Test `tests/e2e/analyse-1912.mjs` (CI). Er fällt auf dem alten Stand durch.
- **Offen:** Die Industrialisierung auf Mittel dauert 17 Minuten. Nächster Hebel wäre Winter × 1.75. Entscheid Matty.
- **22.12.:** Winter auf Mittel × 2 → × 1.75 (Matty: «solange schwieriger als Einfach»; Einfach × 1.5). Messung: Industrialisierung 17.1 → 15.5 Min., Dorf gesamt 57.6 Min. (Streuung bis 4 Min. pro Epoche). Tests siedlung, siedlung-modi, dorf-schwer, dorf-warnung, analyse-1912 grün.
- **23.12.:** Mittel nachgemessen (2 weitere Läufe, zusammen 3 mit gleicher Einstellung): Dorf Ø 59 Min.; Steinzeit 14.8, Bronze 10.9, Eisen 16.7, Industrie 16.8 (Ø, Ziel 12–16). Eisen/Industrie knapp über dem Band; hängt am Wachsen auf 45 (Platz, Holz) und an Holz für Rennofen/Spinnerei/Bahnhof. Empfehlung: so lassen, sonst Holz-Hebel (Premium-Liste 4). Produktentwicklung als Labor umgestaltet (Premium-Liste 9).
