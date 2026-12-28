# Erzwelt

**Erzwelt — Rohstoffe & Lieferketten** ist eine mobile Lernsimulation zu Rohstoffen, Verarbeitung, Produktion, Verkauf und Lieferkettenentscheidungen.

## Aufbau

Die Entwicklungsquellen bleiben bewusst getrennt:

- `erzwelt-core.html` — ursprünglicher Spielkern. Nicht durch generierte Dateien ersetzen.
- `patches.json` — einzige verbindliche Reihenfolge aller Patch-Dateien.
- `*.js` im Repo — Didaktik-, UI-, Performance- und Präsentations-Patches.
- `texte.de.js` — sichtbare Texte als Schlüssel → Text, abgerufen mit
  `textVon(schluessel, werte)`. Wird beim Bauen vor dem Spielskript eingebettet.
  Stand und Rest: `docs/texte-offen.md`.
- `karten-landschaft.js` — Landschaft auf der Karte: dichte Wälder nach Klimazonen
  (verschneite Taiga in Skandinavien, Russland und Kanada, Mischwald, Regenwald am
  Amazonas, Kongo und in Südostasien), Savanne, Wüsten mit Dünen, Tundra, Eis,
  Gebirgsketten, grosse Flüsse, heller Küstensaum und wenige Wellenkämme, die langsam
  kommen und gehen. Gleiche Farben stehen in einem Pfad, so bleiben es wenige
  Elemente. Einstellungen «Landschaft» (aus/leicht/voll) und «Meereswellen» (an/aus).
- `karten-tiere.js` — Tiere auf der Karte: etwa alle 3 Minuten laufender Spielzeit
  (nach der Einführung) taucht im sichtbaren Kartenteil ein Tier auf, 3–5 pro Kontinent
  plus Arktis (Eisbär …), Pinguine und Meerestiere; Antippen bringt CHF 1’000–3’000,
  nach 30 Sekunden zieht es weiter. Gefangene Tiere landen im **Tieralbum** unter
  «Wissen» (38 Tiere, pro Speicherplatz gespeichert).
- `module/` — zusammengeführte Bereiche: Hier wird eine Funktion genau einmal
  festgelegt statt in vielen Hüllen übereinander (siehe «Module» unten).
- `scripts/build-standalone.mjs` — erzeugt die eigenständige Enddatei.
- `index.html` — generierter Einstieg mit eingebettetem Spielcode. Nicht von Hand bearbeiten.
- `IDEA.md` — Ideensammlung; Einträge dort gelten nicht automatisch als implementiert.

## Standalone bauen

### Windows

`build-standalone.bat` doppelklicken.

### Plattformunabhängig

```bash
node scripts/build-standalone.mjs
```

Der Build erzeugt `index.html` aus `erzwelt-core.html` und allen Einträgen aus `patches.json`.
`index.html` enthält das Dokument direkt (Vercel liefert es mit Brotli aus, ≈ 1,2 MB). Für die Weitergabe ohne Server: `node scripts/build-standalone.mjs --offline` → `artifacts/erzwelt-offline.html` (gzip + Base64 in einer Datei, ≈ 2 MB, wird beim Öffnen entpackt).
Zum Spielen `index.html` öffnen. Alle Bilder stecken im Paket (keine externen Bilddateien):
die Dorfgeschichte als Aufnahmen aus dem eigenen 3D-Dorf (`geschichte-bilder.js`, neu mit
`node scripts/geschichte-bilder.mjs`), das Firma-Intro als eigene SVG-Bilder (`firma-intro-bilder.js`).
Ein direkter Aufruf von `erzwelt-core.html` leitet zu `index.html` weiter.
Für eine einzelne Offline-Datei `node scripts/build-standalone.mjs --offline` ausführen. Die Ausgabe liegt in
`artifacts/erzwelt-offline.html`.

Der Builder prüft dabei automatisch:

- Core- und Patch-JavaScript auf Syntaxfehler;
- jede Patch-Datei genau einmal;
- exakt die Reihenfolge aus `patches.json`;
- sichere Einbettung von `</script>`;
- kein `text-overflow:ellipsis` / `line-clamp` (Texte brechen um statt mit «…» abgeschnitten zu werden);
- keine sichtbaren deutschen Sätze im Code: alle Texte in `texte.de.js` (`textVon`), sonst `python3 scripts/texte_migration.py <datei>`;
- jeder feste Textschlüssel im Code (`textVon("…")`, `textMuster`, `textWoerter`, `t("…")` mit Bereich) steht in `texte.de.js` – sonst bricht der Build mit Datei und Zeile ab statt erst im Spiel mit «Text fehlt»;
- keine Abhängigkeit vom alten Runtime-Loader;
- keine lokalen externen JavaScript-Dateien in der Standalone-Ausgabe;
- dass die geschriebene Datei dem erzeugten Inhalt entspricht.

> Änderungen immer in den Quelldateien vornehmen und danach neu bauen. `index.html` nicht direkt pflegen.

## Etappenziel und Nachweise (`logik-fixes.js`)

- **Etappenziel nach Schwierigkeit:** Einfach CHF 1 Mio (nur laufendes Geschäft, ohne Investitionen), Mittel und Schwer
  CHF 3'000'000 (Ruf jeweils mindestens 60). Durchgerechnet mit dem Spielcode
  (zufällige Ereignisse, mehrere Durchläufe): Einfach schafft, wer die
  Ladekabel-Kette ausbaut. Mit Ladekabeln allein sind höchstens rund 1.6 Mio
  (Etappe 1) bzw. 2.5 Mio (Etappe 2) möglich – Mittel und Schwer verlangen
  also ein zweites Produkt (z. B. Mainboard), aber kein perfektes Timing.
- **Investitionen getrennt ausgewiesen:** Der Reiter **Ziel** zeigt unter dem
  Etappengewinn, wie viel davon Investitionen sind (Standorte, Ausbau,
  Einstellungen, Verbesserungen) und wie das laufende Geschäft dasteht.
- **Herkunftsnachweise:** Jede Rohstoffquelle hat nach dem Tutorial die Karte
  «Herkunftsnachweis» (Prüfung CHF 30'000). Das Lieferkettengesetz verlangt
  Nachweise für alle Quellen; der Transparenzbericht deckt alle Quellen ab und
  sagt das jetzt auch.
- **Ereignisse:** Das Taiwan-Ereignis verändert nur die Nachfrage (Rohstoffpreise
  werden nicht simuliert). Die Recherche wirkt über den Ruf statt über die
  Smartphone-Nachfrage.

## Verständlichkeit für Sek B

Dateien: `schwierigkeit.js`, `aufgabe-klappen.js`, `karte-hilfen.js`, `engpass.js` +
`engpass-marken.js`, `blatt-kauf.js`, `modell-regeln.js` (bis 3.12.2026 zusammen in
`sek-b-klarheit.js`). Einheiten stehen direkt in den Texten (`texte.de.js`).

- Schwierigkeitsdialog ohne Fachjargon; **Einfach** ist vorausgewählt und als
  «Empfohlen» markiert, jede Stufe nennt ihr Ziel.
- Tutorial-Karte ohne doppelte Punkte-Leiste; «Schritt abgeschlossen» liegt bei
  offenem Blatt über der Kopfzeile statt über dem Blatt.
- «Ziel zeigen» setzt den Ziel-Pin mittig unter die Aufgabenkarte und blendet
  Meldungen kurz ab.
- Einheiten in Blättern: pro Person, pro Tag, pro Monat, pro Stück; HUD «Team frei».
- Tutorial-Raffinerie zeigt Kupfer statt Seltener Erden, ohne Spezialisierungskarte.
- Konkrete Engpass-Hinweise nach dem Tutorial (nur wenn ein Material die Produktion
  wirklich gebremst hat, nicht schon bei knappem Lager), z. B. «Zinn fehlt für Ladekabel –
  setze in San Rafael mehr Personal ein (jetzt 5 von 45)». Der Engpass zeigt sich als
  rote Marke am Ort; Antippen öffnet die Erklärung.
- «Spielmodell»-Vorbehalte nur noch im Reiter Wissen, nicht mehr in jedem Blatt.
- Kauf-Entscheide in Ruhe: Solange das Blatt eines noch nicht gekauften
  Standorts offen ist, steht die Zeit; nach Kauf oder Schliessen läuft sie weiter.
  Im Kaufblatt klebt der Kaufknopf unten und ist ohne Scrollen sichtbar; das
  Bild ist flacher. Auf dem Handy reicht jedes Blatt über die Leiste unten bis
  an den Rand; oben bleiben Kasse, Team und Tag sichtbar.
- Aufgabe/Hinweis auf Markt, Team, Ziel und Wissen nur als schmale Zeile
  (Antippen führt zum Ziel). Ganz sichtbar bleibt sie auf der Karte und auf
  der Seite, auf der die Aufgabe erledigt wird (Tutorial: Team, Markt;
  Wissensauftrag: Wissen), und wenn ein Wissen zum Ansehen bereit ist.
- «Das Spielmodell» (vorher «Das Modell im Code») erklärt die Zusammenhänge in
  Worten statt mit Formeln. Tutorial-Schritt 2 prüft wie im Text 10 Personen.

## Handy-Layout (`handy-layout.js`)

Oben eine kompakte Bedienleiste über der Karte:

- Kasse, Tag, Verlauf, Tempo und Einstellungen stehen nebeneinander. Auf
  schmalen Displays zeigt der Verlauf ein Uhrsymbol mit Meldungszähler.
- Meldungen docken links unten am Bildschirmrand über der Leiste an.
- Die Kartenebenen (Rohstoffquellen, Werke, Fabriken) stecken im Filter-Knopf
  über + und − (gleiche Abstände). Ein Punkt am Knopf zeigt, wenn nicht alle Orte sichtbar sind.
- Die Aufgabe steht auf allen Seiten rechts oben. Auf der Karte sitzt sie
  direkt unter der Bedienleiste.
- Aufgabenkasten kürzer: Phase als schmale Leiste mit «Phase 1/4 · …» in einer
  Zeile, Zusammenhang ohne Kasten, nur «Ziel zeigen» als Weg zum Ziel.

Nur Darstellung, keine Änderung an Spielstand oder Wirtschaft.

## Erfolg feiern (`erfolg-feier.js`)

Ist ein Tutorial-Schritt oder eine Wissens-Quest erledigt, gibt es einen kurzen,
leisen Erfolgston (Web Audio, keine Datei) und Funken; beim Abschluss des
Tutorials etwas grösser. Kaufen und selbst verkaufen haben je einen eigenen
kurzen Ton (der tägliche Verkauf durch das Team bleibt still). Auf Android
vibriert das Handy kurz bei Kauf, eigenem Verkauf und Erfolg. In den
Einstellungen unter «Audio»: «Soundeffekte» (mit Lautstärke) und «Vibration»
abschaltbar, Funken über «Animationen: aus».

## Audio (`audio.js`, Ordner `audio/`)

Bereich «Audio» im Hauptmenü und in den Einstellungen im Spiel (derselbe Bereich):

- **Hintergrundmusik:** an/aus (zu Beginn aus), eigene Lautstärke, Auswahl
  **Musik 1–3** (Musik 1 vorausgewählt). Jede Fassung enthält Original → Premium →
  Ruhig mit je 2 Sekunden Pause und wiederholt sich am Ende. Wechsel bei laufender
  Musik beginnt die neue Fassung von vorne; die Lautstärke wirkt sofort.
- **Soundeffekte (SFX):** an/aus und Lautstärke für die Töne aus `erfolg-feier.js`,
  dazu Vibration, wo das Gerät es kann.
- Alles steht in `erzwelt_opt` im Browser. Ist die Musik gespeichert an, setzt sie
  beim nächsten Tippen auf einen Knopf ein (Browser erlauben Ton erst danach).

Datenverkehr:

- Beim Laden wird keine Musik angefordert; der Player bekommt die Adresse erst
  beim Abspielen, und nur die der gewählten Fassung. Im Hintergrund pausiert sie.
- Die OGG-Dateien sind die unveränderten Originale (byte-gleich). Die Namen tragen
  einen Prüfwert (`musik-1-aad43401.ogg`); `vercel.json` lässt Browser sie ein Jahr
  behalten (`immutable`), ein zweiter Besuch lädt nichts neu.
- Browser ohne OGG/Vorbis (Safari vor 18.4, ältere iPads) bekommen eine
  MP3-Ersatzdatei (LAME VBR `-V2`, rund 190 kbit/s). Nur diese Geräte laden sie.
- iPads lassen die Lautstärke eines Audio-Elements nicht setzen; dort läuft die
  Musik über Web Audio mit eigenem Lautstärkeregler.
- Neue oder geänderte Musik: Datei unter neuem Prüfwert-Namen ablegen
  (`sha256sum datei | cut -c1-8`) und in `MUSIK` in `audio.js` eintragen; alte
  Datei löschen. Nie eine Datei unter gleichem Namen ersetzen (Browser-Cache).
- Die Offline-Fassung (`--offline`) enthält keine Musik; der Bereich meldet dann,
  dass Musik eine Internetverbindung braucht.

Test: `tests/e2e/audio.mjs` (keine Musik beim Laden, nur gewählte Fassung, Wechsel,
unabhängige Lautstärken, Schleife, Neuladen).

## Produktentwicklung (`produktentwicklung.js`)

Freiwillige Forschung im Wissen-Reiter (Reiter «Produktentwicklung»), nur auf Mittel und Schwer nach
der Einführung. Eine Forschungsstelle: Junior, Spezialistin oder Experte anstellen, kündigen oder
offen lassen; Lohn jeden Spieltag, solange jemand angestellt ist. Forschungsziel = ein Produkt; jedes
fertige Tier (bis Tier 5, je +5 % Verkaufspreis) wird gemeldet, danach geht es automatisch mit
dem nächsten Tier weiter. Zustand in `S.produktForschung`, beim Laden/Import geprüft.
Bericht und Messungen: [`docs/produktentwicklung.md`](docs/produktentwicklung.md).
Tests: `tests/e2e/produktentwicklung.mjs`, Simulation `tests/sim/produktentwicklung.mjs`.

## Geldhelfer (`geldhelfer.js`)

Nur auf Einfach: Wird die Kasse knapp (unter null, unter zwei Monaten Löhne und Betrieb oder bei
Verlust unter drei Monaten Verlust), zeigt die Aufgabenkarte unten «Kasse wird knapp»: wie lange
das Geld noch reicht und den wichtigsten Grund aus dem Spielstand (Personen ohne Aufgabe, Ware ohne
Verkauf, Fabrik ohne Personal oder Material, noch keine Fabrik …) mit Knopf «Zum Team» bzw. «Zum
Markt». «Mehr dazu» zeigt Kosten, Einnahmen und weitere Gründe; «Verstanden» blendet aus, bis die
Kasse um die Hälfte weiter sinkt oder 30 Tage vergehen. Test: `tests/e2e/geldhelfer.mjs`.

## Premium-Spielgefühl (`premium-spielgefuehl.js`)

- Rohstoff auf einen Blick: Auch nicht eröffnete Rohstoffquellen zeigen
  Kürzel und Farbe (Cu, Al, Sn …); im Aufgabentext steht «Kupfer (Cu)».
- Lieferwege zeigen jeweils ein Symbol von der Quelle zur Raffinerie und
  weiter zur Fabrik. Unter **Einstellungen → Liefersymbole** lassen sich Punkte,
  Schiffe oder Flugzeuge wählen. Bei Pause steht das Symbol still.
  «Animationen: aus» zeigt die Wege statisch.
- Beim Verkauf erscheint der Erlös grün im Kassen-Feld.
- Monatsabschluss als kleine Bilanz: laufendes Geschäft (Einnahmen minus
  Löhne und Betrieb) mit Trendpfeil, dazu was investiert wurde.
- Beispiel-Lieferweg als kleiner Knopf unter «Verlauf» statt Textkasten.

## Kurztexte (`kurztexte.js`)

Lange Erklärsätze auf Markt, Team, Ziel, Wissen und in den Blättern kürzer;
Rohstoffe ohne Quelle im Markt in einer Zeile; keine doppelte Meldungsliste
im Ziel (dafür gibt es «Verlauf»). Lerninhalte in der Wissens-Lupe bleiben.

## Einführung Schritt für Schritt (`einfuehrung.js`)

Die Einführung nimmt an der Hand: **eine Aufgabe = eine Handlung an einem Ort**.
Nur dieser Ort leuchtet auf der Karte, «Ziel zeigen» führt genau dorthin.

1./2. Kupfer-Quelle (Katanga) eröffnen und mit 15 Personen besetzen ·
3./4. Aluminium (Boké) eröffnen und mit 5 besetzen · 5./6. Zinn (Bangka) eröffnen
und mit 10 besetzen · 7./8. Raffinerie (Guangdong) bauen und mit 5 besetzen ·
9./10. Kabelfabrik (China) bauen und nach dem Bau mit 5 besetzen ·
11. einmal selbst verkaufen · 12. Verkaufsteam mit 4 Personen.

- **Neue Runde mit 0 Personen.** Eingestellt wird direkt an der Station mit dem
  Regler (siehe unten). Schon die erste Aufgabe zeigt: Personal kostet einmalig
  beim Einstellen und danach jeden Monat Lohn. Im Team-Reiter wird während der
  Einführung nicht eingestellt; er zeigt den Stand pro Station.
- **Nur so viel Personal wie nötig:** Jede Station lässt sich nur bis zum Bedarf
  besetzen (Kupfer 15, Aluminium 5, Zinn 10, Raffinerie 5, Fabrik 5, Verkauf 4 –
  zusammen 44, Lohn rund CHF 21'000 pro Monat). Am Ende sitzt niemand untätig.
- **Die Kette läuft danach von selbst.** Die Zahlen sind durchgerechnet (Simulation
  ohne Ereignisse, 120 Tage): Die Fabrik macht 16 Ladekabel pro Tag, Kupfer,
  Aluminium und Zinn reichen dafür, das Verkaufsteam schafft 20 pro Tag. Kein
  Engpass, das Lager bleibt leer, rund CHF 41'000 laufender Gewinn pro Monat
  (Einfach). Vorher (10/5/5, Verkauf 2) fehlten sofort Zinn und Verkäufer.
- Vorgeschlagen werden die günstigsten Orte. Hat ein Spielstand schon eine
  passende Quelle oder Raffinerie, arbeitet die Einführung mit dieser weiter.
- Kaufen geht nur am Zielort des aktuellen Schritts; andere Orte zeigen
  «Noch nicht dran» und einen Knopf zum richtigen Ort. Verbesserungen im Wissen
  gibt es erst nach der Einführung. So kann niemand alles Geld ausgeben und
  dann feststecken (am Ende der Einführung bleiben rund CHF 0.67 Mio).
- Sitzen anderswo zu viele Leute (alter Spielstand), schickt die Aufgabe zuerst
  dorthin zum Umverteilen, statt neu einstellen zu lassen.
- Ältere Spielstände werden übernommen (Marke `S.einfuehrung`): Fertige bleiben
  fertig, laufende springen zum ersten offenen Schritt. Sie behalten ihre
  10 Startleute (`S.startTeam`, zählt nicht als Investition).

## Belegschaft per Regler (`belegschaft-regler.js`)

Rohstoffquelle, Raffinerie, Fabrik und Verkaufsteam: statt −10/−/+/+10 eine Zeile
**− · Zahl · +** für einzelne Personen und darunter ein Regler 0 … Plätze.

- Blau: arbeitet hier. Hell: kommt aus dem freien Team. Gelb: wird beim Loslassen
  **neu eingestellt**, soweit das Geld reicht. Schraffiert: geht nicht.
- Zwei Kacheln zeigen live beim Ziehen, was das kostet: **Einmalig** (CHF 1'800
  pro neue Person) und **Jeden Monat** (Lohn am Standort, je nach Land und gewähltem Lohn).
- In der Einführung zeigt eine Marke («Ziel 10») die verlangte Zahl.
- Im Team-Reiter heisst der Knopf «Stelle … Personen ein · CHF … einmalig»;
  darunter steht der monatliche Lohn (je nach Land, Verkauf, ohne Aufgabe).

## Aufgabe kompakt (Stil in `aufgabe-stil.js`, Kopfzeile in `module/quest.js`; früher `aufgabe-kompakt.js`)

Auf dem Handy mehr Platz für die Karte (nur Darstellung):

- Tutorial-Aufgabe ohne «Zusammenhang» (kommt als Rückmeldung nach dem Schritt),
  Phase nur als Balken, «Ziel zeigen» niedriger – rund 30 % kleiner.
- «Neues Wissen» (vorher «Wissen freigeschaltet») mit höchstens zwei Zeilen Text;
  ein Engpass erscheint als einzeiliger Hinweis, Antippen führt hin.
- Auf Markt, Team und Ziel ist «Neues Wissen» eine schmale Zeile mit «Ansehen».
- Meldungen erscheinen einzeln, damit jede lesbar bleibt. Kurze Meldungen
  stehen standardmässig 6,7 Sekunden, lange 10,7 Sekunden. Unter
  **Einstellungen → Meldungsdauer** lässt sich die Lesezeit anpassen.
- Bei 1× und 100 % dauert ein Tag 3 Sekunden, bei 4× 0,75 Sekunden.
  **Tempo bei Meldungen** verdoppelt standardmässig die Dauer ab dem
  zweiten Meldungstag in Folge. Alternativ lassen sich alle Meldungstage
  bremsen oder das Spieltempo gleich lassen.

## Ziel positiv (`ziel-positiv.js`)

Der Ziel-Reiter beginnt mit dem **laufenden Geschäft pro Monat** (Einnahmen minus
Löhne und Betrieb) als grosser Zahl, mit Trend und Balken der letzten Monate
(`S.monatsVerlauf`). Darunter eine Prognose: «Bei diesem Tempo erreichst du das
Ziel in etwa 17 Monaten – du hast noch 20» oder was noch fehlt und was hilft.
Investitionen sind als Aufbau erklärt, nicht als Verlust.

## Feinschliff (`feinschliff.js`)

- Verkaufsbetrag ersetzt kurz das Wort «Kasse» («+2'845») statt darüberzuliegen.
- «Schritt abgeschlossen» erscheint auf der Karte unten über der Leiste statt über
  Kopfzeile und Aufgabe.
- Fabrik-Szene: ganzer Produktname im Karton, Materialnamen nicht abgeschnitten.
- Fehlendes Material im Rezept rot mit «· fehlt» statt grau durchgestrichen.

## Ein Stil (`stil.js`)

Erzwelt behält seine Identität (Tiefsee-Karte, Papier-Blätter, Baloo 2 und Nunito),
aber jede Farbe hat eine feste Rolle:

- **Gold** = tun: kaufen, bauen, einstellen, verkaufen, ausbauen (vorher teils grün).
- **Weiss mit Rand** = zweitrangig: Ziel zeigen, Zum Team, − / +, Neue Runde, Entlassen.
- **Grün** = Wissen und Erfolg (Ansehen, Gewinn), nie für Käufe.
- **Rot** = Schliessen und Warnungen.

Knöpfe mit drei Radien (12 / 14 / 18) und gleicher Kante. Keine gesperrten
Grossbuchstaben mehr (vorher 34 Stellen); Knopftexte als Verb
(«22 Personen einstellen», «Selbst verkaufen»). Keine Emojis mehr: Schwierigkeit als
1–3 Erzbrocken, Warnung, Pause, Schloss und Lieferweg als Linien-Symbole.

**«Al» statt «AI»:** In Baloo 2 sehen grosses I und kleines l gleich aus. Das l in
«Al» wird darum als eigenes Zeichen gezeichnet: senkrecht nach unten, unten ein
runder Bogen nach rechts oben wie in der Schulschrift. Es steht auf der Grundlinie,
unabhängig von der Schrift. Das Symbol bleibt chemisch korrekt «Al»; Screenreader
lesen weiterhin «Al».

## Intro und Produktentdeckungen

Bei «Geschichte starten» zeigt Erzwelt die **Dorfgeschichte**: drei Bilder aus dem eigenen
3D-Dorf vor der Schwierigkeitswahl. Nach der Bronzezeit führen drei Fragen, die Zeitreise und
die Zeitsprung-Karte in die Gegenwart – ohne weiteres Intro. Wer mit dem Code direkt in der
Gegenwart beginnt, sieht das **Firma-Intro**: drei eigene SVG-Bilder (Rohstoffe aus aller Welt,
Mine → Raffinerie → Fabrik → Produkt, Schiff ab Hamburg). Die Bilder sind auch mit Pfeiltasten
und horizontalen Wischgesten bedienbar. **Intro erneut ansehen** in den Einstellungen zeigt im
Dorf die Dorfgeschichte, sonst das Firma-Intro, und pausiert das Spiel für die Dauer der Wiederholung.
Keine KI-Bilder: neue Bilder entstehen als SVG oder als Aufnahme aus dem Spiel.

Beim ersten tatsächlich hergestellten Stück erscheint eine Entdeckungskarte.
Das Ladekabel zeigt Claudes Querschnitt mit Kupfer, Aluminium und Zinn. Die
anderen Karten lesen ihre Materialien aus dem Produktkatalog. Entdeckungen
warten auf das Ende des Spieltags und auf Entscheidungen, die gerade offen sind.
Offene und bereits gesehene Karten werden pro Speicherplatz und im JSON-Export
gesichert. Ältere Spielstände übernehmen bekannte Produkte aus Buchungen und
Lagerbeständen, bei lückenhaften Buchungen auch aus bestehenden besetzten Fabriken.
Nach einer Karte läuft das bisherige Tempo weiter. Beim Laden eines Spielstands
gilt die Fortsetzungsregel mit 1×.

## Karte in der Mitte (`karte-mitte.js`)

Der grosse runde Knopf unten führt zur Weltkarte; Team ist ein normaler Reiter
mit einer kleinen Zahl für Leute ohne Aufgabe.
An fördernden Rohstoffquellen arbeiten 1–3 kleine Figuren mit Spitzhacke
(ab 10 bzw. 30 Personen mehr Figuren); bei Streik oder Stillstand stehen sie
still. «Animationen: aus» stoppt sie.

## Animationen immer an (`bewegung-immer.js`)

Viele Schulgeräte melden «Bewegung reduzieren» (Windows-Einstellung,
Remote-Desktop). Früher stand dann im Spiel alles still. Jetzt entscheidet nur
die Einstellung «Animationen» im Spiel: Die Browser-Abfrage
`prefers-reduced-motion` meldet immer «nein», und CSS-Regeln nur für
«Bewegung reduzieren» werden entfernt. Lädt als erster Patch.

## Blatt-Ordnung (`blatt-ordnung.js`)

Im Blatt einer eigenen Rohstoffquelle steht der Lohnregler direkt unter der
Belegschaft, danach die Zufriedenheit. Der Lohn kann von 70 bis 180 % des
landesüblichen Spielmodell-Lohnes (5-Prozentpunkt-Schritte) eingestellt werden.
Beim Ziehen erscheinen der CHF-Lohn pro Person, die monatlichen Lohnkosten,
erwartete Zufriedenheit und Förderung pro Tag. Erst beim Loslassen wird die
Wahl übernommen; Zufriedenheit entwickelt sich über die Spieltage. Die drei
alten Lohnstufen bleiben bei 70/100/145 % exakt kompatibel. Bei jeder Änderung
von Lohn, Belegschaft oder Ausbau zeigen kurze Chips die Auswirkung (6 s).

## PDF-Leistungsnachweis

Im Reiter **Ziel** können Lernende ihren Vornamen eintragen und einen
PDF-Zwischenstand herunterladen. Nach Etappenende oder Insolvenz führt
**PDF-Abschluss erstellen** direkt zum Abschlusszertifikat.

Das PDF enthält pro Produkt hergestellte und verkaufte Stück, den aktuellen
Lagerbestand und den tatsächlich erzielten Gesamterlös. Hinzu kommen Einnahmen,
Ausgaben, Gewinn/Verlust, Schlusskasse inklusive Startkapital, Schwierigkeit,
Hilfsbonus, Ruf, Betriebe, Team und Wissensfortschritt. Alle Geldwerte sind CHF
mit zwei Nachkommastellen. Die Finanzbilanz umfasst den gesamten Spielverlauf;
ab der zweiten Etappe wird auch der aktuelle Etappengewinn ausgewiesen.

Produktbuchungen werden im Spielstand gespeichert und über Etappen hinweg
fortgeführt. Bei älteren Spielständen beginnt die Erfassung am Tag des ersten
Ladens mit dieser Version. Fehlende historische Produktzahlen werden im PDF
gekennzeichnet; sie werden nicht aus Lagerbestand oder heutigen Preisen geschätzt.

Der Export funktioniert ohne Netzwerk mit der eingebetteten MIT-Bibliothek
`vendor/pdf-lib-1.17.1.min.js` (Lizenz daneben).

```bash
node tests/unit/certificate.mjs
```

Prüft echte Tagesschritte, manuelle und automatische Verkäufe, Erlöse,
Save/Reload, Etappenwechsel, Neustart, Altdatenmigration sowie die PDF-Erzeugung.
Test-PDFs entstehen unter `artifacts/certificate/`.

## Hauptmenü und Spielstände

Erzwelt startet im Hauptmenü. Unter **Spielstände** lassen sich drei Firmen
unabhängig voneinander fortsetzen, umbenennen, exportieren oder löschen.
**Speichern & zum Hauptmenü** sichert den Fortschritt und stoppt die Uhr.
Laufende Spielstände werden bei 1× fortgesetzt. Offene Entscheidungen und
Etappenabschlüsse werden beim Laden erneut angezeigt. Im Hauptmenü und bei
ausgeblendetem Browser-Tab vergeht kein Spieltag.

Die JSON-Datei enthält den Spielstand mitsamt Wissensfortschritt und
Produktbuchungen. Auf einem anderen Gerät zuerst **JSON importieren** wählen,
die Vorschau prüfen und dann den Speicherplatz wählen. Ein importierter
Schwer-Spielstand lässt sich direkt fortsetzen. Neue Schwer-Runden werden
weiterhin über eine erfolgreich abgeschlossene Mittel-Etappe freigeschaltet.
Frühere Browser-Spielstände werden einmalig übernommen und als Sicherung
behalten. Bei blockiertem Browserspeicher bleiben Spielstände in der laufenden
Sitzung verfügbar. Für die nächste Sitzung die JSON-Datei exportieren.

## Module

Die Patches sind zu Modulen zusammengeführt, ohne Verhalten, Text oder Aussehen zu
ändern (Bericht: `docs/UMBAU-BERICHT.md`). `docs/neuzuweisungen.md` (erzeugt mit
`node scripts/neuzuweisungen.mjs`) zeigt, welche globalen Funktionen noch von
mehreren Dateien überschrieben werden.

Jedes Modul legt seine Funktionen genau einmal fest und ruft die Schritte der
früheren Hüllen in derselben Reihenfolge auf. Die Teile bleiben mit ihren Stilen in
ihren Dateien und melden sich in `window.__erzwelt…Teile` an; der Kopf jedes Moduls
listet, welcher Teil woher kommt.

- `module/karte.js` — **Karte und Pins**: `zeichnen`, `pinsZeichnen`, `dockZeichnen`,
  `ansichtAnwenden`, `hinweiseSetzen`, `pinFeiern` (früher bis zu 15 Hüllen). Lädt als
  erstes nach dem Kern; ein Schritt läuft, sobald seine Datei ihn angemeldet hat. So
  verhält sich auch das Zeichnen während des Ladens wie vorher.
- `module/quest.js` — **Aufgabenkarte**: `questZeichnen` (früher 11 Hüllen).
- `module/seiten.js` — **Reiter** Markt, Team, Ziel, Wissen: `seiteMarkt`, `seiteTeam`,
  `seiteZiel`, `seiteWissen`, `seiteFuellen`.
- `module/blatt.js` — **Blätter** Rohstoffquelle, Raffinerie, Fabrik: `blattMine`,
  `blattRaff`, `blattFab`, `blattFuellen`, `blattZu`, `szeneRaff`.
- `module/einfuehrung.js` — **Einführung**: `schwierigkeitZeigen`, `tutorialPruefen`.
  Schritte, Sperren und Zielort bleiben in `einfuehrung.js`.
- `module/wissen.js` — **Wissen**: `lupeFuellen`, `naechsterSchritt`.
- `module/meldungen.js` — **Meldungen, Dialoge, Tempo, Töne**: `notiz`,
  `toastsErneuern`, `dialogZeigen`, `tempoSetzen`, `einstFuellen`.

Regeln, die der Build prüft (`scripts/build-standalone.mjs`):
- keine Hülle und keine Ersetzung einer Funktion (`node scripts/neuzuweisungen.mjs --pruefen`);
  neue Schritte melden sich als Teil in einem Modul an, leere Kern-Funktionen sind als
  «Platzhalter» markiert und werden von genau einer Datei gefüllt;
- kein nachträgliches Umbauen von fertigem HTML mit Mustern: Platz in der Vorlage (`{name}`)
  anlegen und den Inhalt als Teil liefern;
- deutsche Texte nur in `texte.de.js`;
- jeder verwendete Textschlüssel existiert in `texte.de.js` (zusammengesetzte wie `"start-" + art` prüft er nicht).


Ladezeit messen (App-Start bis Epoche 1, schnell und «Schul-PC»): `NODE_PATH=$(npm root -g) node tests/perf/start-messung.mjs` – Ergebnisse und offene Punkte in `docs/PERFORMANCE.md`.

Prüfung bei Umbauten: `tests/vergleich/vorher-nachher.mjs` nimmt 66 Spielsituationen
(Karte, alle Reiter und Blätter in und nach der Einführung, alle Wissensfelder, Regeln,
40 Spieltage; Einfach und Mittel) in zwei Fassungen auf und zeigt jede Abweichung.
Ohne Angaben: letzter Commit gegen den Arbeitsstand.

```bash
node scripts/build-standalone.mjs && node tests/vergleich/vorher-nachher.mjs
```

## Release-Gates

Vor einer finalen Freigabe:

- [ ] Standalone-Build erfolgreich ausführen.
- [ ] Generierte `index.html` direkt öffnen.
- [ ] Mobile Zielgrösse 360×800 prüfen.
- [ ] Einführung Schritte 1–12 vollständig durchspielen.
- [ ] Rohstoffquelle → Raffinerie → Fabrik → Verkauf prüfen.
- [ ] Fabrikbau, Fortschrittsring und Abschlusszustand prüfen.
- [ ] Streik, Stillstand und Sicherheitsstopp prüfen.
- [ ] Notifications, Meldungsverlauf und Kartenfokus prüfen.
- [ ] Tutorial/Quest-Kartenfokus prüfen.
- [ ] Ereignisdialog prüfen, während der Meldungsverlauf geöffnet ist.
- [ ] 1× und 4× Geschwindigkeit prüfen.
- [ ] Save/Reload während Tutorial prüfen.
- [ ] Save/Reload während Fabrikbau prüfen.
- [ ] Reduced Motion prüfen.
- [ ] Browser-Konsole auf Fehler prüfen.
- [ ] Längere Session auf sichtbare Performance- oder DOM-Probleme prüfen.

## Aktueller Hinweis

Für die Freigabe zählt immer ein frisch erzeugter und geprüfter `index.html`-Standalone-Build. Die Entwicklungsquelle bleibt `erzwelt-core.html` zusammen mit der in `patches.json` definierten Patch-Reihenfolge.
