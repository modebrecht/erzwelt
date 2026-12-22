# Übergabe an den nächsten Agenten (Stand 9.12.2026; Grundtext 7.12.)

Erzwelt ist ein Lernspiel für Sek-B-Klassen (8.–9. Klasse, LP21, Kanton Solothurn) von Matty (Informatiklehrer).
Live: erzwelt.vercel.app · Repo: modebrecht/erzwelt · Arbeit direkt auf `main`.

**19.12.: Analyse Epoche für Epoche → `docs/ANALYSE-2026-12-19.md`; E1–E6 am selben Tag umgesetzt (Matty: «Fix all»),
Abschnitt «Umsetzung» dort.**
**22.12.: Premium-Liste nach Priorität in `docs/PREMIUM.md` («Noch nicht Premium»), Pass 9 erledigt. Hörprobe: `?hoerprobe=1`.** Neu: Build-Prüfung «Dorf-Aufgabe beginnt mit der Handlung», `einstellNotiz()` im Kern,
Test `tests/e2e/analyse-1912.mjs` (CI). Mittel/Schwer im Dorf: `essen` 0.7, 22.12. `winter` 1.75 (Einfach 1.5).

## So arbeitet Matty

- Schreibt kurz vom Handy, will **kurze deutsche Antworten**: was geändert, was offen, wo weiter.
- **Direkt auf main pushen:** `git -c push.negotiate=true push -q origin HEAD:main`. Kurze deutsche Commit-Nachricht.
- **Spielregeln/Balance nie selbst entscheiden:** Daten zeigen, Empfehlung geben, dann fragen. Kleine Fehler direkt beheben.
- **UI-Änderungen:** Vorher-Nachher-Bild (Playwright) schicken. Schul-PCs haben 720p; Handy 360/412 px hochkant.
- **Texte:** nur in `texte.de.js`, nur Sätze. Sek-B-Sprache, keine KI-Floskeln, keine Gedankenstrich-Anhängsel.
- **Log:** Didaktik/Balance-Erkenntnisse in `docs/DIDAKTIK.md` bzw. `docs/TESTLAUF-2026-12-06-MITTEL.md`, Code-Umbau in `docs/CODE-ANALYSE.md`.
- Skills im Repo: `.claude/skills/continue-didactic/SKILL.md` («continue didactic», Fortschritt in `docs/DIDAKTIK.md`)
  und `.claude/skills/continue-premium/SKILL.md` («continue premium», Fortschritt in `docs/PREMIUM.md`).
  Claude Code lädt sie aus diesem Ordner automatisch; sonst die Datei lesen und den Ablauf befolgen.

## Bauen und prüfen

```bash
node scripts/build-standalone.mjs          # Kern + Patches (patches.json) → index.html; bricht ab bei Fehlern
python3 -m http.server 4173 --bind 127.0.0.1 &
NODE_PATH=$(npm root -g) node tests/e2e/<name>.mjs
```
Frische Umgebung: Tests und Autopilot importieren Playwright als ES-Modul, dort wirkt `NODE_PATH` nicht.
Einmal `ln -sfn $(npm root -g) ../node_modules` (Ordner über dem Repo), dann einfach `node …`.

Der Build prüft: deutsche Texte im Code, doppelte Textschlüssel, HTML-Bauteile in `texte.de.js`,
`@media (prefers-reduced-motion)` (wirkt nie, `bewegung-immer.js` löscht es), Anzahl `!important` (Grenze in
`scripts/css-grenze.json`, sinkt automatisch – bei Proben zurücksetzen).

- **Unsichtbare Umbauten:** `tools/pruefen/vergleich.sh basis` vor der Änderung, danach `tools/pruefen/vergleich.sh`
  → 114 Bilder + Stilwerte aller Orte (inkl. Animationen) müssen «gleich» sein.
  HTML-Vergleich aller Seiten: `tests/html-vergleich.mjs` (vorher/nachher in Dateien, dann diff).
- **CI** (`.github/workflows/dev-e2e-audit.yml`): rechnung, meldungen, animationen-aus, quiz, hinweis-kanal,
  einfuehrung-asien, dorf-schwer, dorf-firma-asien.
- Weitere wichtige Tests: gameplay, pins-tippbar, karten-gebaeude, siedlung, siedlung-modi, haendler, dorf-3d,
  spielstaende, firma-hinweis, lernfeedback, intro-entdeckungen, transport-spieltempo, wissen-team, medaillen,
  firma-seiten, nachspiel.
- **Autopilot (Balance):** `node tools/autopilot/lauf.mjs --teil firma --stufe mittel --wissen ignore|voll|max --minuten 27 --aus x.json`
  Optionen: `--startgeld`, `--offen asien`, `--hinweise datei.json`, `ROH=1` (jede Rückgabe), `--teil dorf`.
  Ein Lauf = 720 Spieltage ≈ 15–25 Min. Zwei parallel gehen. Am Ende: Etappenergebnis + Geld-Bilanz (`geld`).

## Was heute (6./7.12.) passiert ist – Kurzfassung

- Code-Analyse (6/10) umgesetzt: `!important` 222 → 20, HTML aus Texten raus (0), `siedlung.js` geteilt
  (Werte in `siedlung-werte.js`), Prüfwerkzeuge, Tests stabil. Details `docs/CODE-ANALYSE.md`.
- **Quiz:** falsche Antwort → Erklärung + andere Frage (2 Fragen pro Feld), kein freies Raten.
- **Hinweis-Kanal:** Meldungen kommen schon einzeln; ruhige Monatsabschlüsse sind jetzt «leise» (nur Verlauf).
- **Balance-Fehler gefunden und behoben:** Mit Nebel schickte die Einführung zur teuren Raffinerie Pori.
  Neu: Schritt «Raffinerie in Asien suchen» (Einführung Version 5) → Raffinerie und Kabelfabrik in China.
- **Stufen neu:** Einfach Ziel 3 Mio (Verkauf +20 %). Mittel Ziel 3 Mio. Schwer = Mittel mit Verkauf 90 %.
  Start in der Gegenwart (per Code GW4XR oder nach dem Dorf) Mittel/Schwer +CHF 300'000. Dorf Schwer = Mittel, nur Bauwerke +10 % Holz.
- Autopilot Firma (nur Code-Start gemessen): Einfach 6.0 Mio · Mittel 2.1 / **4.4** Mio · Schwer 1.9 / 2.8 Mio
  (ohne Wissen / volles Wissen).

## Offen – in dieser Reihenfolge

1. ~~Dorf → Firma auf Mittel~~ erledigt: Matty hat entschieden, die 300'000 gibt es jetzt auch nach dem Dorf (Hort obendrauf).
   Messung vorher: Ohne Wissen fallen 3 von 4
   Dorf-Läufen in eine Minus-Falle (−1.2 bis −1.9 Mio), mit vollem Wissen 3.6–3.8 Mio. Mit den 300'000 vom
   Code-Start nie im Minus. Details: `docs/TESTLAUF-2026-12-06-MITTEL.md`, Abschnitt «Dorf → Firma auf Mittel».
2. ~~Asien-Schritt nach dem Dorf prüfen~~ erledigt: kommt auch nach dem Dorf (`tests/e2e/dorf-firma-asien.mjs`, CI).
3. **Einfach mit Schülertypen** (7.12. abends, Matty: Einfach zuerst): `docs/TESTLAUF-2026-12-07-EINFACH-SCHUELERTYPEN.md`.
   Langsames Kind verfehlte die Firma (0.06 Mio). Umgesetzt: Engpass-Karte, Symbol, Bremse auf 1×, 4× erst nach dem
   ersten Produkt → langsam 3.84 Mio, effizient 7.11 Mio (je ein Lauf). Dorf: Pflugschar-Aufgabe, 12 Eisen, 45/80 Leute,
   Warnung nach Zeit → Epochen langsam 12–16 Min., effizient 9–10 Min.
   Medaillen (8.12., angepasst 9.12.): Bronze = Ziel. Einfach 1.5 / 5 / 15 Mio, Mittel 1 / 3 / 6 Mio, Schwer 1 / 2 / 3 Mio
   (`MEDAILLEN` im Kern).
   Autopilot: `--schueler langsam|effizient`, `--teil alles`. Mittel/Schwer im Dorf noch nie gemessen.
4. ~~Autopilot klüger machen~~ (8.12.): keine Verbesserungen im Minus, Produktentwicklung auch bei «voll», setzt in
   der Minus-Falle genau um, Markt erst bei Ware (Firma blieb seit der 4×-Sperre an Tag 22 stehen). Hinweis nennt
   jetzt die Anzahl («Nimm 4 Leute aus Katanga weg …»). Ergebnis: `docs/TESTLAUF-2026-12-08-MITTEL-SCHWER.md`
   (Mittel voll 5.34 Mio Gold, Schwer voll 2.76 Mio Silber, Schwer «alles kaufen» 1.22 Mio Bronze).
   Dorf Mittel/Schwer gemessen (gleiche Datei): Epochen 11–19 Min., ganzes Dorf auf Mittel rund 60–70 Min.;
   Schwer langsam hing 14 Min. am Händler-Kapitel (kein Barren) → 9.12.: gratis ohne Barren (Matty).
   9.12.: Mittel/Schwer kürzer (wachsenS 15, wald 3), Nachmessung ohne messbaren Unterschied – stärkere Hebel offen.
   9.12.: Verbesserungen simuliert (`tools/autopilot/verbesserungen.mjs`, `docs/verbesserungen-simulation.md`):
   nur Geologie/Chemie früh und Markt 2 lohnen; Fabrik 1/2 schaden bis −1 Mio; Entscheid offen.
   Früherer Text: **Autopilot klüger machen:** kauft Verbesserungen auch bei Verlust (Schwer ging so einmal pleite), nutzt
   Produktentwicklung nur mit `--wissen max`. Für Balance-Aussagen sollte «voll» wie ein guter Spieler spielen.
   Dazu die **Minus-Falle**: Bei Kasse ≤ 0 lässt sich niemand einstellen; der Hinweis «Nimm Leute aus X weg»
   sagt nicht, wie viele, und der Autopilot halbiert dann die ganze Quelle. Auch für Kinder prüfen (Vorschlag an Matty).
5. ~~Verbesserungen bringen wenig~~ (9.12., Matty: «jede bringt sicher Geld», danach Variante B): auf Einfach/Mittel
   jeden Monat Normalpreis / 6 bzw. / 12 (`perkSicherMonat`, täglich 1/30 in die Kasse) und bei Fabrik 1/2
   Kundschaft +12 %; Schwer unverändert. Autopilot «max»: Einfach 23.0 Mio, Mittel 11.6 Mio (Gold leicht für alle,
   die alles kaufen). Die Prozent-Variante vom Morgen (33.7 / 13.0 Mio) ist ersetzt.
   Schülertypen (9.12., `docs/TESTLAUF-2026-12-09-SCHUELERTYPEN.md`): Einfach langsam 3.9 / effizient 19.6 Mio,
   Mittel langsam 0.6–1.3 / effizient 8.5 Mio. Medaillen darum neu (Matty «Y»): Einfach 1.5/5/15 (Gold zuerst 12, nach Profil «normal» 15),
   Mittel 1/3/6 Mio, Schwer bleibt 1/2/3.
   Dabei behoben: «Zu viele Leute im Verkauf» zählte ohne Markt-Verbesserungen und verdeckte «Wachsen mit einem
   neuen Produkt». Simulation: alle 16 im Plus (`docs/verbesserungen-simulation.md`, oben). Etappe 2 nach verfehltem Ziel ist weg
   (Matty verstand den Unterschied zu «Weiterspielen» nicht); «Weiterspielen bis zum Ziel» ist golden. Dazu: «Fabrik +12 % Ausstoss» heisst jetzt «Stück pro Tag».
   **Weiterspielen bis zum Ziel** (9.12.): Ziel an Tag 720 verfehlt → erste Wahl «Weiterspielen bis zum Ziel»
   (`S.nachspiel`); tagVor prüft täglich, erreicht → Feier (Konfetti, `premium-animation.js` Teil 4), Medaille nach
   Summe, «Ziel erreicht an Tag X» im Dialog und im PDF (`S.ende.tag`). Nächste Etappe ab dann 720 Tage
   (`S.etappeEndeTag`). Hilfe-Runde auf Einfach nimmt die Verbesserungen mit. Test: `tests/e2e/nachspiel.mjs`.
6. ~~Wiederholte Ereignisse~~ (8.12.): beim 2. Mal «Wieder …» mit nur der Wirkung, ab dem 3. Mal nur im Verlauf
   (`ereignisKurz` im Kern, Zähler `S.erledigt.mal_<id>`). Früher: **Wiederholte Ereignisse** (Containerstau, Regenzeit je 3–4× pro Etappe): beim zweiten Mal kürzer oder «leise».
7. **Übersicht für Lehrpersonen** (wer wie weit, welche Quizfragen falsch) – fehlt ganz. Erst Matty fragen,
   was er im Unterricht braucht.
8. ~~Baumwoll-Sackgasse in der Industriezeit~~: am 6.12. gelöst (Matty «kleinere Mengen», im 3D-Lauf bestätigt).
   **Bronze-Brücken weg in der Eisenzeit:** einmal im Nachtlauf 6.12. gesehen, nicht nachstellbar (Zeitsprung und
   Neuladen behalten Brücken). Kein Entscheid nötig, nur beobachten.
9. **Code:** (8.12.: 5 kleine Dateien zusammengeführt, 93 → 89, Code im gebauten Spiel gleich – siehe
   `docs/CODE-ANALYSE.md`) 82 Zusatzdateien hängen noch nacheinander am Kern (`patches.json`). Nur schrittweise in die
   8 Module überführen, jeweils mit `tools/pruefen/vergleich.sh`.
10. Nur mit Matty möglich: ~~Test auf echtem Schul-PC~~ (9.12.: 3D-Version läuft dort, Matty), altes Handy,
    Testlektion mit einer Klasse.
11. **Stand eingefroren** (Matty, 9.12.2026 nachmittags; 19.12. für E1–E6 aufgehoben): keine Änderungen ohne neuen Auftrag. Offen, aber nicht
    dringend: Schwer nach dem Fix «Zu viele im Verkauf» nicht nachgemessen (Medaillen 1/2/3 ungeprüft); nicht jede
    Seite am Handy (360 px) so geprüft wie Abschluss und Verbesserungs-Karte am 9.12.

## Was Kopfschmerzen macht

- **Balance hängt am Nebel.** Kleine Änderungen an Nebel, Einführung oder Startgeld kippen Mittel um Millionen
  (heute −1.4 → +4.4 Mio). Nach jeder solchen Änderung alle Stufen mit dem Autopiloten messen.
- **Einführung ist ein Index** (`S.tutorial`) mit Versionsnummer (`einfuehrung.js`, `VERSION`, `LAENGE_FRUEHER`).
  Neuer Schritt = Version hochzählen und alte Länge eintragen, sonst springen laufende Spielstände falsch.
- **Spielstand-Import verwirft unbekannte Felder** (`spielstaende-daten.js`). Jedes neue Feld in `S` dort
  eintragen, sonst ist es nach dem Laden weg (heute: `wissenQuizFrage`, `startkapital`, Art «gut leise»).
- **`WERTE.kosten` im Dorf ist ein Proxy** (liefert den Preis der Stufe). Rohwerte stehen in `WERTE.kostenBasis`.
- **`siedlung-modi.mjs`** schlug selten bei «Eisen entsteht» fehl (Rennofen nicht gebaut). Heute 3/3 grün nach
  einer Korrektur am Garn-Teil, aber nicht sicher behoben.
- **Autopilot-Läufe sind zufällig** (Ereignisse, Unfälle): ±0.5 Mio zwischen zwei Läufen sind normal.
  Vor einer Balance-Empfehlung mindestens zwei Läufe.
