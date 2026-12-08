# Code-Analyse, 6.12.2026

Gesamtnote Code: **6 von 10**. Das Fundament ist solide: ein Build, eine Textdatei, Prüfungen und Tests. Was bremst, ist die Schichtung. Viele Dateien verändern dieselben Teile nacheinander.

## Zahlen

| | |
|---|---|
| Kern | `erzwelt-core.html` (388 KB) |
| Patch-Dateien | 73 im Hauptordner + 8 in `module/`, Reihenfolge in `patches.json` (12 Gruppen) |
| Grösste Dateien | `siedlung.js` 3'600 Zeilen, `dorf-3d.js` 3'100, `texte.de.js` 3'150 Schlüssel |
| Gebaute Datei `index.html` | 4.3 MB roh, 1.6 MB gzip, wird bei jedem Commit mitgeschrieben (129 Mal) |
| Eigene CSS-Blöcke | 55 Dateien mit eigenem `<style>` |
| `!important` | 222 (am meisten: handy-layout 30, stop-safety-visual 28, notification-history 21) |
| Aufgabenkarte `#quest` | wird in **15 Dateien** gestylt |
| Handy-Media-Query (≤819 px) | 8 Mal verteilt |
| Globale Andockstellen `window.__erzwelt…` | 73 |
| Funktionen nach Definition neu zugewiesen | 44, davon 33 sauber über ein Modul (`docs/neuzuweisungen.md`) |
| Texte mit HTML-Gerüst | 61 Vorlagen in `texte.de.js`, 48 Inline-Styles |
| Tests | 21 E2E (Playwright), 7 Leistungsmessungen, CI auf `main` |
| Audio | 19 Stücke × 2 Formate, werden einzeln geladen (nicht beim Start) |

## Was gut ist
- **Ein Build mit Wächtern:** Syntaxprüfung, keine deutschen Texte im Code, Bericht über Neuzuweisungen, Schriften eingebettet, eine Datei offline.
- **Alle Texte an einem Ort:** `textVon`, 3'150 Schlüssel. Sprache und Inhalt lassen sich prüfen, ohne den Code zu lesen.
- **Sicherheit:** Der Dorfname wird bereinigt und beim Anzeigen maskiert. Importierte Spielstände werden Feld für Feld geprüft.
- **Leistung ist gemessen:** Schul-PC-Profil, Start bis Dorf 5.1 s (vorher 10.4 s).
- **Umbau zu Modulen läuft:** Drei Viertel der Neuzuweisungen gehen schon über `module/` mit «Teile»-Andockstellen.

## Was bremst (wichtigste zuerst)

### 1. CSS-Kaskade (Ursache der wackelnden UI)
Die Aufgabenkarte wird in 15 Dateien gestylt. Jede neue Regel muss die vorherigen mit höherer Spezifität (`#spiel #quest…:not(#_)`) oder `!important` schlagen. Heute gab es dadurch mehrere Folgefehler: Knopf verdeckt, Titel auf zwei Zeilen, Hinweis über der Karte.
**Vorschlag:** pro Bauteil eine CSS-Datei (Aufgabenkarte, Blatt, Regler, Kopfleiste). Dazu `@layer` (Basis → Bauteil → Handy), Farben und Abstände als Variablen. Danach `!important` abbauen.

### 2. Patch auf Patch
Namen wie `interaction-focus-final-fix.js`, `premium-animation-treatment-v2.js` und `reduced-motion-final.js` zeigen, dass Korrekturen auf Korrekturen liegen. Die Reihenfolge in `patches.json` entscheidet, was gilt.
**Vorschlag:** Patches eines Bereichs in das passende Modul zurückführen, dann die alte Datei löschen. 11 Funktionen werden noch ausserhalb von Modulen überschrieben.

### 3. Texte enthalten Layout
61 Textvorlagen enthalten `<div class="karte">…` und Inline-Styles. Wer das Layout ändert, muss die Textdatei ändern, und wer Texte kürzt, kann das Layout brechen.
**Vorschlag:** Texte nur als Sätze mit Platzhaltern, das HTML-Gerüst im Code.

### 4. Grosse Dateien mit allem drin
`siedlung.js` enthält Regeln, Zeichnen, CSS, SVG und Händler in einer Datei. Fehler wie heute beim «eigenen Ufer» (Fels zählte als Ufer) sind schwer zu sehen.
**Vorschlag:** Regeln (`WERTE`, `ertrag`, Brücken) von der Darstellung trennen.

### 5. Tests
Es gibt nur langsame E2E-Tests (Minuten). Zwei laufen ab und zu nicht durch (Dorf: Brücken, Dorf 3D). Für die Rechnung gibt es keine schnellen Tests, z. B. für Ertrag, Lohn, Rabatt und Etappenziel. Die Autopilot-Läufe für die Balance liegen nur in `/tmp` und gehen verloren.
**Vorschlag:** Autopilot ins Repo (`tools/autopilot/`), schnelle Rechentests mit Node ohne Browser, die zwei unzuverlässigen Tests stabil machen.

### 6. Gebaute Datei im Repo
`index.html` (4.3 MB) wird bei jedem Commit mitgeschrieben. Das Repo wächst stark (`.git` 400 MB). Für Vercel nötig, solange dort nicht gebaut wird.

## Reihenfolge, die ich empfehle
1. Aufgabenkarte: alle `#quest`-Regeln in eine Datei mit `@layer` (behebt die meisten UI-Wackler).
2. Autopilot ins Repo und schnelle Rechentests.
3. HTML aus `texte.de.js` in den Code (zuerst die Reiter Team, Markt, Ziel).
4. `siedlung.js` aufteilen: Regeln / Zeichnen / Stil.
5. Restliche Patches in Module, alte Dateien löschen.

## Stand der Umsetzung
- 6.12.2026: Build-Sperre `!important` (Grenze in `scripts/css-grenze.json`, sinkt automatisch). 222 → **194**.
- 6.12.2026: Aufgabenkarte: alle `#quest`-Regeln aus 8 Dateien in `aufgabe-stil.js` (Reihenfolge wie vorher), dort 31 von 32 `!important` entfernt. Prüfung: `node tests/ui-vergleich.mjs <ordner>` (10 Zustände × 360/412/1280 px, Spielstände in `tests/zustaende/`) und `python3 tests/ui-vergleich.py <vorher> <nachher>`: alle 30 Bilder pixelgleich. Nur noch Regeln, die die Karte für andere Bereiche ausblenden (Dorf, Expedition, Zertifikat), stehen bei diesen Bereichen.
- Aufgefallen: Auf 1280×720 ist die Aufgabenkarte nur etwa 150 px breit (zwischen Pause und Einstellungen) und dadurch sehr hoch.
- 6.12.2026: Autopilot im Repo: `node tools/autopilot/lauf.mjs --teil firma --stufe mittel --wissen voll` (Optionen im Dateikopf; auch `--teil dorf`). Schreibt Auswertung als JSON und ein Schlussbild.
- 6.12.2026: Schneller Rechentest `tests/e2e/rechnung.mjs` (7 s, auch in CI): Brunnen-Ertrag in der Bauliste, Quiz-Rabatt 70/50/30 %, Lohnsumme und Kachel «Lohnkosten», Etappenziel im Reiter Ziel, Preisfaktor der Produktentwicklung.
- 6.12.2026: siedlung.mjs «drei Brücken» rechnet jetzt auf einem festen Spielstand (vorher auf dem zufälligen Dorf). dorf-3d.mjs «über die Brücke»: 6 von 6 Läufen ohne Fehler; die Fehler vorher kamen unter Last (parallele Autopilot-Läufe).
- 6.12.2026: Reiter Team, Markt, Ziel und Wissen-Kopf: HTML-Gerüst im Code, in `texte.de.js` nur noch Sätze. Vorlagen mit HTML: 61 → **57**, Inline-Styles in Texten 48 → **27**. Jeweils pixelgleich geprüft (`tests/ui-vergleich.mjs` hat jetzt auch die vier Reiter, 42 Bilder).
- 6.12.2026: Fenster Rohstoffquelle, Raffinerie und Fabrikstandort (vor und nach dem Kauf, im Bau, Produktlinie, Katalog): HTML im Code, neue Hilfe `wertKachel()`. Vorlagen mit HTML: **49**, Inline-Styles in Texten: **17**. Vergleichsbilder jetzt 60 (mit 6 Fenstern), alle pixelgleich.
- 6.12.2026: Ablauf-Szenen Raffinerie/Fabrik, Karten Ausbau, Sicherheit, Herkunftsnachweis: HTML im Code (dabei zwei deutsche Knopftexte aus dem Code in texte.de.js). Vorlagen mit HTML: **44**, Inline-Styles in Texten: **12**. Build prüft jetzt doppelte Textschlüssel (einer war beim Umbau entstanden und hätte still einen anderen Text überschrieben).
- 6.12.2026: Wissensfeld (Lupe), Einstellungen, Meldungsverlauf, Ziel-Karten (Prognose, Investitionen, Nachweise): HTML im Code. Vorlagen mit HTML: **23**, Inline-Styles in Texten: **6**. Vergleichsbilder: 78 (mit Überlagen und Ziel auf Mittel), alle pixelgleich.
- 6.12.2026: Zertifikat-Karte, Fensterköpfe (neue Hilfe `ortKopf()`), Spezialisierung, Wissen-Kopf, Team-Tabelle: HTML im Code. Vorlagen mit HTML: **16** (von 61), Inline-Styles in Texten: **6** (von 48). Rest: kleine Hüllen um einen Satz (z. B. `<div class="notiz">…</div>`) und Knöpfe der Leiste unten.
- 6.12.2026: `siedlung.js` aufgeteilt (Schritt 4, Anfang): Stil → `siedlung-stil.js` (543 Zeilen), X Vergleichsbilder jetzt mit Dorf (Bauliste, Gebäude, Kopfleiste; Spielstand `tests/zustaende/dorf-bronze.json`), 87 Bilder, alle pixelgleich. Dorf-Tests grün; dorf-3d «über die Brücke» schlug 1 von 3 Mal fehl (Zufallskarte, wie vorher).
- 6.12.2026: Bilder der Zeitsprung-Karten ebenfalls nach `siedlung-bilder.js` (jetzt 488 Zeilen). `siedlung.js`: **2'608** Zeilen (vorher 3'614). Vergleichsbilder mit zwei Zeitsprung-Karten: 93, alle pixelgleich.
- 6.12.2026: Händler → `siedlung-haendler.js` (173 Zeilen) als Fabrik `__erzweltSiedlungHaendler(k)`: siedlung.js gibt Zustand, Texte und Meldungen mit, der Händler meldet über `k.frisch()`, was neu zu zeichnen ist. `siedlung.js`: **2'452** Zeilen. Händler-, Dorf- und 3D-Tests grün, Vergleichsbilder gleich.
- 6.12.2026: Zeitreise (Zeitstrahl) → `siedlung-zeitreise.js`, Import-Prüfung → `siedlung-pruefen.js` (beide als Fabrik mit Kontext). `siedlung.js`: **2340** Zeilen. Dorf jetzt in 7 Dateien: Regeln/Zeichnen (`siedlung.js`), Stil, Bilder, Händler, Zeitreise, Prüfen, 3D. Tests Dorf, Modi, Spielstände, Händler, 3D grün.
- 6.12.2026: Meldungen (Toasts): 6 Zeilen in `notification-history.js` ohne `!important`, Aussehen gleich (Vergleichsbilder mit zwei Toasts, jetzt 99). Hintergrund, Schrift und Rand der Toasts brauchen ihr `!important` noch, weil `premium-animation-treatment.js` sie ebenfalls mit Vorrang setzt. Grenze 194 → **186**.
- 6.12.2026: Toasts: Grundregel als `#toasts .toast` (schlägt die Kern-Regeln ohne Vorrang). Grenze 186 → **178**. Gelernt: Ein `!important` gegen eine laufende Animation (fill «both») ist nötig, sonst blendet der Toast nicht aus. Die Vergleichsbilder sehen keine Animationen; neuer schneller Test `tests/e2e/meldungen.mjs` (auch in CI) prüft Ein- und Ausblenden.
- 6.12.2026: Toten Code entfernt: Lieferweg-Knopf (seit heute aus) samt Stil in 3 Dateien und 2 Texten; tote Toast-Lage/-Breiten in `notification-history.js` (handy-layout.js bestimmt sie). Grenze **173**. `meldungen.mjs` prüft jetzt auch Lage und Breite der Meldungen (Vergleichsbilder sehen nur den Inhalt, nicht die Lage).
- 6.12.2026: Filter der Karte (#ebenen) in `handy-layout.js`: 16 `!important` weg (gleiche Spezifität wie die Grundform im Kern, später geladen → gewinnt ohne Vorrang). Vergleichsbilder mit Filter (102). Grenze **157** (Start heute: 222).
- 6.12.2026: Dorf-Stil: 9 `!important` weg, zwei davon durch gezielt höhere Spezifität ersetzt (`#siedlung …`), tote Regel `.sd-feuer-info` gelöscht. Werte vorher/nachher per Skript verglichen (Abstände, Schrift, Anzeige), Vergleichsbilder gleich. Grenze **148** (Start heute 222, −33 %).
- 6.12.2026: `stop-safety-visual.js` (Streik/Unfall an Rohstoffquellen): alle 28 `!important` weg. Geprüft: Vergleichsbilder mit Streik- und Unfall-Markierung auf der Karte und Stillstand im Fenster (111 Bilder, gleich); für die Animationen per Spezifität nachgerechnet (`.pin.mine-stop .knopf>svg` 0,3,1 = `.pin.foerdert .knopf > svg` im Kern, später geladen → gewinnt). Grenze **120**.
- 6.12.2026: `feinschliff.js`: 11 von 12 `!important` weg (gleich oder höher spezifisch und später geladen); damit konnte auch die letzte Vorrang-Markierung in `aufgabe-stil.js` (inset der Erledigt-Zeile) weg. Lage der Erledigt-Zeile in 8 Lagen (PC/Handy × mit/ohne Toast × in Karte/schwebend) vorher/nachher gleich. Bleibt: `.produktkarton{width:auto!important}` (schlägt `.produktkarton.mit-bild`). Grenze **108** (heute 222 → 108, −51 %).
- 6.12.2026: `performance-pass.js`: alle 9 `!important` weg; Regel für die Transport-Legende gelöscht (die Legende ist per `display:none!important` immer aus). Grenze **99** (heute 222 → 99).
- 6.12.2026: Tote Legende «Beispiel-Lieferweg» (seit 4.12. immer ausgeblendet) samt Code und Text gelöscht. Grenze **98**.
- 6.12.2026: `construction-visibility.js` (Ring und Werkzeug beim Bau: `.pin` davor statt Vorrang) und `karten-gebaeude.js` (Schrift der Rohstoff-Kugel): 6 `!important` weg. Versuch an `#welt .pin.geb .knopf` (Hintergrund/Rand/Schatten) zurückgenommen: ohne Vorrang änderte sich die Markierung bei Streik/Unfall (Vergleichsbilder). Neu: Pin im Bau (114 Bilder). Grenze **92** (heute 222 → 92, −59 %).
- 6.12.2026: Neues Werkzeug `tests/stil-vergleich.mjs`: liest berechnete Stilwerte aller Orte auf der Karte (auch ::before/::after) in Zuständen Bau, neu, ohne Personal, Streik, aktiv × Animationen aus/ruhig/verspielt × «weniger Bewegung» ein/aus (≈ 4'200 Werte, auch Animationsname und -dauer). Damit nachträglich bestätigt: Streik-Markierung ohne `!important` ändert nichts. `premium-animation-treatment.js`: 12 von 17 `!important` weg; die 5 am Hammer der Baustelle bleiben (sonst gewinnt der Hammer aus `construction-animation-enhance.js`). Grenze **80** (heute 222 → 80, −64 %).
- 6.12.2026: **30 tote CSS-Blöcke entfernt.** `bewegung-immer.js` löscht beim Start jede Regel mit `prefers-reduced-motion` (Animationen sollen auf Schul-PCs immer laufen, nur die Einstellung «Animationen» entscheidet). Alle `@media (prefers-reduced-motion …)`-Blöcke in 22 Dateien wirkten also nie – zur Laufzeit geprüft: 0 Regeln übrig. Gelöscht, dabei 30 `!important` weg: Grenze **50** (heute 222 → 50, −77 %). Neue Bau-Prüfung lehnt solche Blöcke ab. Nebenbei: Playwright-Tests mit `reducedMotion:'reduce'` testen deshalb nichts anderes als ohne – Bewegung in Tests über `body[data-anim]` steuern. `map-focus-navigation.js`: 3 `!important` weg (Messung Übergang/Ring vorher = nachher).
- 6.12.2026: Bau-Hammer auf der Karte: die 7 `!important` in `construction-animation-enhance.js` und `premium-animation-treatment.js` waren unnötig – gleiche Spezifität, die spätere Datei gewinnt ohnehin. Alte Hammer-Animation `pinHammer` in `construction-visibility.js` gelöscht (wurde überall überschrieben). Stil-Vergleich (Hammer, Funken, Staub × Animationen aus/ruhig/verspielt) und 114 Bilder gleich. Grenze **43**.
- 6.12.2026: Toter «Beispielweg auf der Karte» (`didactic-should.js`) gelöscht: wurde bei jedem Zeichnen neu berechnet und dann per `display:none!important` versteckt. Dock-Knopf-Symbol: `#dock .orbring svg` statt `!important` gegen `#dock button svg` (Messung 46×46 vorher = nachher). Grenze **39**.
- 6.12.2026: `stil.js` Beschriftungen (lädt nach den Grossbuchstaben-Regeln, gleiche Spezifität), `handy-layout.js` Kasse-Plus und Filterknöpfe ohne `!important`. Gemessen: 54 Beschriftungen auf allen Dock-Seiten, Kasse-Plus-Lage in HUD-Zeile, Deckkraft abgewählter Filter – vorher = nachher; 114 Bilder gleich. Grenze **35** (heute 222 → 35, −84 %).
- 6.12.2026: `nebel.js`: `.nb-ziel > b` hinter `.nb-ziel b` gestellt statt `!important`; `.pin.im-nebel` braucht keins. Gemessen: 33 Orte im Nebel versteckt, Schrift der Reiseziele 14.31 px, vorher = nachher. Grenze **33**.
- 6.12.2026: `bilder-intro.js`: 3 `!important` weg (Überspringen-Knopf und Zurück-Knopf; die Kern-Regel hat tiefere Spezifität). Gemessen im offenen Intro mit und ohne `hidden`: gleich. Grenze **30** (heute 222 → 30, −86 %).
- 6.12.2026: `siedlung-stil.js`: 3 `!important` weg. Versteckte Meldung: höhere Spezifität (`.sd-meldung.gut[hidden]`), weil eine spätere Regel `.sd-meldung.gut` sichtbar macht. Gemessen im Dorf (3 Grössen): Aufgaben-Rahmen, versteckte Meldung, leere Ortsanzeige – gleich. Grenze **26** (heute 222 → 26, −88 %).
- 6.12.2026: Doppelte «Animationen aus»-Regel im Kern gelöscht (`reduced-motion-final.js` deckt sie ab, inkl. ::before/::after); `premium-animation-polish.js` und `kabel-querschnitt.js` ohne `!important`. Neuer CI-Test `tests/e2e/animationen-aus.mjs`: bei «Animationen: aus» darf sich in Firma und Dorf nichts bewegen (≈ 13'000 Elemente samt Pseudo-Elementen); Gegenprobe ohne Vorrang-Regel → rot. Grenze **22** (heute 222 → 22, −90 %).
- 6.12.2026: `premium-animation-treatment-v2.js`: Abschluss-Animation per `body[data-anim] …` statt `!important` (gemessen: 40 Orte × 4 Zustände × Animationen aus/ruhig/verspielt gleich). Veralteten Kommentar in `reduced-motion-final.js` ersetzt. Grenze **20** (heute 222 → 20, −91 %).
  Die restlichen 20 sind begründet: «Animationen aus» (4) und Pausen bei offenem Menü/Dorf (3) müssen jede Animation schlagen; Ausblenden einer Meldung gegen fill «both» (2); `[hidden]` gegen spätere display-Regeln (1); Karten-Gebäude (5, sonst andere Pixel); Zertifikat-Formular (1); Produktkarton (3); ruhige Animation (1). Weitere Senkung nur noch einzeln mit Messung.
- 7.12.2026: Weitere 25 HTML-Vorlagen aus `texte.de.js` in den Code: Bau-Marken, Verlauf-Knopf, «Ziel zeigen», Stillstand- und Sicherheitskarte, Dock-Knöpfe Karte/Team, Ziel-Anzeige, Team-Kacheln, Ziel-Marke am Regler, Monatsabrechnung, Einführung «Eingestellt wird an der Station», Kern-Notizen, Anstellen-Knopf, «Aktuelle Einflüsse». Sätze bleiben Sätze (Beträge als Platzhalter). Inline-Stil `color:var(--grau)` → Klasse `.leise`. Neues Werkzeug `tests/html-vergleich.mjs`: 24 Seiten/Blätter, 454'000 Zeichen HTML vorher = nachher; Monatsabrechnung in 3 Fällen zeichengleich; 114 Bilder gleich.
- 7.12.2026: Letzte 13 Vorlagen umgezogen; in `texte.de.js` stehen jetzt **0** Texte mit Bauteilen (div/span/button/Tabellen/Klassen/Stile) – nur noch Sätze, teils mit `<b>`/`<br>`. Schritt 3 der Analyse ist damit abgeschlossen. Monatsbilanz erkannte die Meldung an `startsWith("Monatsabschluss:")` (fester deutscher Text im Code, bricht beim Umformulieren still) – jetzt über `textMuster(…)`; Ausgabe in 3 Fällen zeichengleich.
- 7.12.2026: Neue Bau-Prüfung: Texte in `texte.de.js` dürfen keine Bauteile enthalten (div, span, button, Tabellen, details, `class=`, `style=`); erlaubt sind `<b>`, `<br>`, `<em>`, `<strong>` im Satz. Dabei noch «Alle Materialien anzeigen» (details/summary) umgezogen. Bestand: 0.
- 7.12.2026: `siedlung-werte.js` neu: alle Werte und festen Listen des Dorfs (WERTE, Gebäude, Arbeitsplätze, Verbesserungen, Tausch, Schwierigkeit, Namen) samt Kommentaren aus `siedlung.js` verschoben, Inhalt zeichengleich. Wer an der Balance dreht, findet alles in einer Datei mit 105 Zeilen. `siedlung.js` 2340 → 2246 Zeilen (ursprünglich 3614). Dorf-Tests, 114 Bilder und Autopilot-Lauf ok.
  Punkt 2 (Patch auf Patch): die verbleibenden überschriebenen Funktionen (`rundeBeenden`, `slotSpeichern`, `zuruecksetzen`, `perkFrei`, `perkKosten`, `wissenPraxis`) sind im Kern als Platzhalter mit Verweis auf ihre Datei markiert – bewusst so, kein Handlungsbedarf.
- 8.12.2026: Zusammengeführt (direkt nacheinander geladen, Inhalt und Reihenfolge gleich): `premium-animation-treatment.js` + `premium-animation-polish.js` + `premium-animation-treatment-v2.js` → `premium-animation.js`; `notification-reload-fix.js` → Ende von `notification-history.js`; `aufgabe-kompakt.js` (nur noch Kopf und Marke) → `aufgabe-stil.js`. 93 → 89 Zusatzdateien. Prüfung: Code im gebauten Spiel Anweisung für Anweisung verglichen (ohne Kommentare): einziger Unterschied ist die verschobene Versionsmarke.
