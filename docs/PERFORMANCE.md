# Leistung: App-Start, Epochen, Firma

Messung: `NODE_PATH=$(npm root -g) node tests/perf/start-messung.mjs http://127.0.0.1:4174/index.html` mit
`node tests/perf/server.mjs` (komprimiert wie Vercel; `python3 -m http.server` sendet unkomprimiert).
Mit `"http://127.0.0.1:4173/index.html?dorf3d=1"` läuft das Dorf in 3D (im Test sonst 2D).
Zwei Profile: **schnell** (ungedrosselt) und **Schul-PC** (CPU 4× langsamer, Netz 10 Mbit/s, 40 ms Latenz), 1280 × 720.

Gemessen: Seite öffnen → Startmenü sichtbar → «Neues Spiel» → Einfach → Dorfname → Dorf spielbar.
«Pause» = Summe der Rechenpausen über 50 ms (Seite reagiert nicht).

## Ergebnis Pass 4.12.2026

Je zwei Läufe, gerundet. Knöpfe werden ausgelöst, sobald sie da sind (ohne auf Einblend-Animationen zu warten).

| | vorher | nachher |
|---|---|---|
| Anfragen bis Epoche 1 | 3 (davon Google Fonts) | **1** (nur die Seite) |
| Menü sichtbar, schnell | 1,7 s | **0,6 s** |
| Menü sichtbar, Schul-PC | 8,3 s | **4,3 s** |
| längste Pause bis Menü, Schul-PC | 4,9 s | **1,5 s** |
| Dorf spielbar ab Klick, schnell | 0,7 s | **0,35 s** |
| Dorf spielbar ab Klick, Schul-PC | 2,1 s | **0,8 s** |
| **Start bis Dorf, schnell** | **2,4 s** | **1,0 s** |
| **Start bis Dorf, Schul-PC** | **10,4 s** | **5,1 s** |
| Grösse `index.html` | 1,88 MB | 1,98 MB (+ eingebettete Schriften 72 KB); seit «Verpackung» 4,1 MB roh, 1,2–1,3 MB übertragen |

Die übrigen 4,3 s bis zum Menü auf dem Schul-PC: ≈ 1,6 s Herunterladen (2 MB bei 10 Mbit/s), Rest Entpacken und
Skripte lesen (siehe «Offen: Verpackung»).

## Was geändert wurde

1. **`pins-im-land.js` (0,8 s beim Start, Schul-PC > 3 s):** Pins ins Land rücken prüfte zehntausendfach mit
   `isPointInPath`. Jetzt: Länderkarte als Bild (jedes Land eine Farbe), genaue Prüfung nur auf Kanten –
   Positionen bit-genau gleich. Ergebnis wird pro Gerät gespeichert (Prüfsumme über Orte und Länder).
   Gespeichert → sofort übernommen. Sonst erst beim **ersten Blick auf die Weltkarte** (`module/karte.js`, Liste
   `ersterBlick`: Karte 1 s am Stück sichtbar, also nicht beim kurzen Übergang Menü → Intro), nie in Epoche 1.
2. **`karten-landschaft.js`:** Landschaft der Weltkarte ebenfalls erst beim ersten Blick auf die Karte.
3. **Schriften:** Baloo 2 und Nunito (SIL OFL) aus `vendor/fonts/`, beim Build eingebettet statt Google Fonts.
   Keine fremde Anfrage, kein Warten aufs erste Bild, keine IP-Adressen an Google (Datenschutz Schule), offline.
4. **`pdf-lib` (513 KB):** steckt weiter in der Datei, läuft aber erst beim Zertifikat (`patches.json` → `spaet`,
   `erzweltSpaet(datei)`).

## Pass ab Epoche 1 (4.12.2026)

Messung: `NODE_PATH=$(npm root -g) node tests/perf/epochen-messung.mjs http://127.0.0.1:4174/index.html`
(spielt jede Epoche 20 s, löst die Zeitsprünge aus, misst Bilder und Pausen über 50 ms). Schul-PC-Profil wie oben.

| Schul-PC | vorher | nachher |
|---|---|---|
| Pausen beim Spielen, Bronzezeit (je 20 s) | ≈ 12 s | **0,7 s** |
| Pausen beim Spielen, Eisenzeit | ≈ 12 s | **0,7 s** |
| Pausen beim Spielen, Industrialisierung | ≈ 8 s | **0,3 s** |
| Bildzeit Dorf (Median) | 67–83 ms | **33 ms** |
| Erster Blick Firma-Karte bis fertig | 11,3 s | **1,5 s** |
| längste Pause dabei | 3,0 s | **0,36 s** |

Ursachen und Abhilfe:

1. **Bewegung im grossen Dorf-SVG.** Eine CSS-Bewegung (transform) eines einzigen Elements im Brett (≈ 1700 Formen)
   liess den Browser jedes Bild alle Formen neu vermessen und malen. Flamme, Axt, Wildtier, Zeiger und Kundschafter
   liegen jetzt auf der kleinen Ebene `.sd-leben`; bewegte Symbole stehen in deren `<defs>` (ein bewegtes Symbol im
   Brett hätte wieder das ganze Brett betroffen). Wellen und Glut nur mit Deckkraft (kostet kaum).
2. **Leere 3D-Schleife.** `dorf-3d.js` bat ohne 3D 60× pro Sekunde um ein Bild; jetzt nur alle 250 ms.
3. **Zeitleiste der Meldung** (`element.animate`) lief unter dem Dorf weiter und erzwang jedes Bild. Jetzt
   CSS-Animation, im Dorf angehalten.
4. **Firma-Karte unter dem Dorf** unsichtbar und angehalten; Jahreszeit und 2D/3D-Knopf schreiben nur bei Änderung.
5. **Pins:** vorberechnet in `pins-positionen.js` (`node scripts/pins-berechnen.mjs`, Prüfung in
   `tests/e2e/karten-gebaeude.mjs`). Ändern sich Orte oder Karte, rechnet das Spiel wie früher selbst.
6. **Wolken über unerkundeten Kontinenten:** Ballen als Stempelbild statt Hunderter Farbverläufe, Bild mit
   1 Pixel pro Karteneinheit (2,5 s → 0,35 s, Aussehen gleich).
7. **Landschaft:** Bodenfarben direkt im Bild aufs Land zugeschnitten statt SVG-`clip-path` mit allen Ländern
   (≈ 0,8 s beim ersten Bild), PNG im Hintergrund (`toBlob`). Flüsse ohne Zuschnitt (enden an der Küste).

### Firma-Karte zoomen und verschieben (4.12.2026)

`tests/perf/karte-zoom.mjs`: 10 Radschritte rein und raus, Ziehen, Stehen. Schul-PC, Pausen über 50 ms:

| | vorher | nachher |
|---|---|---|
| Zoom raus | 0,92 s | **0 s** |
| Zoom rein | 0,82 s | **0,2 s** (einmalig: Bäume als Pfade beim ersten Hineinzoomen) |

1. `--nb-s` (Massstab der Expeditionsknöpfe) stand vererbbar auf `#welt`: jeder Zoomschritt liess den Browser alle
   Formen der Karte neu durchgehen. Jetzt `@property … inherits:false`, nur die Knöpfe, das Schiff und die
   Geld-Anzeige holen den Wert (`--nb-s:inherit`).
2. Pin-Namen entwirren nur bei geändertem Zoom und erst nach 120 ms Ruhe (Verschieben ändert die Abstände nicht).
3. Ländermasse `pointer-events:none`: der Treffertest gegen den Umriss aller Länder kostete bei jeder Mausbewegung
   ≈ 25 ms. Nichts hört auf Klicks auf die Länder.

### Firma im späteren Spiel (4.12.2026)

`tests/perf/firma-spaet.mjs`: alle 25 Minen fördern, Raffinerien und zwei Fabriken laufen.

- **Behoben:** Unter einem offenen Fenster prüfte `ersterBlick` alle 400 ms per `elementFromPoint`, ob die Karte
  sichtbar ist (Treffertest über die ganze Karte, Schul-PC ≈ 130 ms pro Prüfung, rund ein Drittel der Rechenzeit).
  Jetzt zuerst `modalOffen`, dann erst `elementFromPoint`.
- **Umgebaut (gleiches Aussehen):** Die Hacke der Arbeiter am Pin ist ein eigenes kleines Bild, das als Ganzes
  gedreht wird (vorher Drehung im SVG, Haupt-Thread). Der Schein am Gebäude (Ziel gold, Warnung/Streik rot) ist eine
  Kopie mit starkem Schein, deren Deckkraft pulsiert (vorher pulsierte der `filter`). Schul-PC, Karte unter Fenster:
  Stil 869 → 362 ms, Layout 441 → 101 ms pro 6 s. Mit laufendem Spiel (4×): Pausen ≈ 3,3 → 2,6 s pro 15 s.
- **Lieferpunkte (4.12.2026):** fahren jetzt als kleine HTML-Marken per Web Animation (`transform`, `opacity`, auf dem
  Grafikchip) statt per SVG-SMIL (`animateMotion`, Haupt-Thread). Weg gleichmässig entlang der Kurve, Richtung wie
  `rotate:auto`, Ein- und Ausblenden bei 8 % / 88 %, Pause bei Tempo 0. Aussehen gleich (Vergleichsbild).
  Schul-PC, 25 Minen, pro 6 s: Bilder auf dem Haupt-Thread 80 → 35, Layout 297 → 120 ms, Malen 264 → 73 ms,
  Layerize 657 → 338 ms. Messung mit Spiel ist stark gestreut (Ereignisse), darum Browser-Arbeit verglichen.
- **Neuzeichnen pro Spieltag (4.12.2026):**
  - `pinsPruefen` (nebel.js) schaltete in Spielen ohne Nebel bei jedem Zeichnen an allen Pins die Klasse `im-nebel` um
    (`aktiv()` lieferte `undefined`, Vergleich mit `false` schlug fehl): alle Pins jedes Mal neu berechnet. Behoben (`!!`).
  - `namenEntwirren` entfernt nicht mehr zuerst alle Klassen, sondern schaltet nur geänderte um (Ausblenden per
    `visibility` ändert die Masse nicht).
  - `dorf-3d.js` wartet ohne 3D per `setTimeout` statt `requestAnimationFrame`: jede Bild-Anfrage löste ein ganzes Bild
    aus (Firma: 4 zusätzliche Bilder pro Sekunde mit Neuberechnung aller Bewegungen).
  - Zusammen mit den Lieferpunkten, Schul-PC, 25 Minen, Tempo 4, pro 6 s: Bilder auf dem Haupt-Thread 80 → 21,
    Browser-Arbeit (Stil, Layout, Malen, Layerize, Commit, Treffertest) ≈ 3,1 s → ≈ 1,0 s.
- **Geprüft, nicht gebaut:** Spar-Modus (Staub, Wippen, Wellen anhalten) brächte nur ≈ 15 %; die Ursache waren die
  Lieferpunkte. Was bleibt, ist vor allem das Neuzeichnen bei jedem Spieltag (Tempo 4: alle 0,75 s).

### Stand am Ende des Passes (4.12.2026, Schul-PC-Profil)

`tests/perf/epochen-messung.mjs`, Pausen über 50 ms je 20 s Spiel, Bildzeit-Median:

| | Pausen | Median |
|---|---|---|
| Steinzeit | 0 s | 33 ms |
| Bronzezeit | 0,45 s | 17 ms |
| Eisenzeit | 0,66 s | 33 ms |
| Industrialisierung | 0,06 s | 33 ms |
| Firma | 0 s | 17 ms |
| Erster Blick Firma-Karte | 1,4 s in 1,9 s, längste 0,34 s | |

Zuletzt: Firma-Leiste unter dem Dorf unsichtbar und angehalten (ihr Team-Knopf hackte weiter). Im 2D-Dorf bleibt pro Bild
≈ 10 ms (gedrosselt) für das Zusammensetzen des grossen Bretts (viele verschobene SVG-Gruppen). Abhilfe wäre, das
unveränderliche Brett als fertiges Bild zu zeichnen (grosser Umbau, Tippen auf Felder müsste neu gelöst werden) –
nicht gemacht. 2D läuft nur, wo 3D zu langsam ist oder ausgeschaltet wurde.

## Handy (4.12.2026)

Profil `HANDY=1` in `start-messung.mjs` und `epochen-messung.mjs`: 412 × 915 hochkant, Pixeldichte 2.625, Touch,
CPU 6× langsamer, Netz 4G (9 Mbit/s, 80 ms).

| Handy | vorher | nachher |
|---|---|---|
| Startmenü sichtbar | 4,6 s | **2,5–3,0 s** |
| Rechenpausen bis Menü | 2,5 s | **0,9–1,4 s** |
| Dorf spielbar ab Klick | 1,07 s | **0,7 s** |
| Dorf, Bildzeit-Median | 33 ms | **17 ms** |
| Pausen Bronzezeit / Industrie (20 s) | 0,84 / 1,44 s | **0,32 / 0,13 s** |
| Firma spielen | 0 s | 0,15 s |

1. **Spielfeld beim Laden und im Startmenü übersprungen** (`content-visibility:hidden` auf `#spiel`). Jedes Skript fügt
   beim Laden eigene Stile ein; der Browser berechnete dabei jedes Mal Karte, Kopf und Leiste neu. Messungen per
   JavaScript, solange das Spielfeld verdeckt ist, entfallen (`spielVerdeckt()`: `masseMessen`, `zeigeAuf`,
   `aufgabeAusrichten`, `syncTutorialToastLayout`, `namenEntwirren`); beim Schliessen des Menüs wird neu gemessen.
   Stil 1045 → 156 ms, Layout 361 → 57 ms beim Laden (Handy-Profil).
2. **Animationen unter dem Startmenü angehalten** (Ziel-Pin, Team-Knopf): sie liefen unsichtbar weiter.
3. **Wellen im Dorf auf der kleinen Ebene:** zwei Kämme pro Wasserfeld als eigene Bilder, deren Deckkraft pulsiert. Im
   Brett liessen sie jedes Bild alle Wasserfelder neu rechnen (Industrie: ≈ 7500 Neuberechnungen in 4 s).
4. Test `transport-spieltempo`: speichert die Einstellungen nach «Animationen an» sofort (die Musik speichert alle 5 s;
   fiel das in den Moment mit «aus», blieb «aus» gespeichert).

## Fenster, Spielstände, Zertifikat, lange Spielzeit (4.12.2026)

`tests/perf/fenster-messung.mjs` (Schul-PC 4× / `HANDY=1` 6×): Aufruf und Pausen in den 1,5 s danach.

| Ablauf | Schul-PC | Handy |
|---|---|---|
| Seite Markt / Team / Ziel / Wissen | 0,1–0,2 s | 0,1–0,3 s |
| Ort-Fenster (Pin) | 0,15 s | 0,25 s |
| Einstellungen auf / zu | 0,08 / 0,06 s | 0,23 / 0,23 s |
| Verlauf | 0 s | 0 s |
| Zertifikat-PDF (einmalig) | 0,46 s | 0,58 s |
| Spielstand fortsetzen (Firma) | 0,25 s + erster Blick Karte ≈ 1,2 s, in Schritten | 0,41 s + ≈ 2,4 s |
| Dorf besuchen / «heute» / «damals» / zurück | ≤ 0,35 s | ≤ 0,25 s |

Kein Handlungsbedarf: alles unter einer halben Sekunde ausser dem ersten Blick auf die Firma-Karte (Landschaft,
Wolken; bereits auf mehrere kurze Schritte verteilt) und dem Zertifikat (pdf-lib, einmal).

`tests/perf/langzeit.mjs`: Dorf 2 min, Firma 150 Spieltage (25 Minen, Tempo 4), 3D-Dorf über drei Zeitsprünge.
Speicher 7–11 MB, Seitenelemente, Ereignis-Listener und Animationen bleiben gleich (kein Leck). Mehr Elemente nach dem
Zeitsprung = grössere erkundete Karte (76 → 165 Felder). Spielstand wächst ≈ 30 Byte pro Firma-Tag.

## Offen

- [ ] **3D-Dorf auf echtem Gerät messen.** Die Sandbox zeichnet ohne Grafikchip (6,7 s bis zum ersten 3D-Bild, davon
      ≈ 1 s Skript, 0,26 s Shader übersetzen); echte Zahlen nur mit Chrome Remote-Debugging auf Schul-PC / Handy.
- [x] **Verpackung (4.12.2026):** `index.html` enthält das Dokument jetzt direkt; Vercel liefert es mit Brotli aus.
      Vorher: gzip + Base64 in der Seite, beim Start entpackt und per `document.write` neu aufgebaut. Die Offline-Datei
      (`--offline`) bleibt gepackt (2 MB). Gemessen mit `tests/perf/server.mjs` (komprimiert wie Vercel):

      | | gepackt | direkt |
      |---|---|---|
      | Menü, Schul-PC | 3,3 s | **2,0 s** |
      | Start bis Dorf, Schul-PC | 4,2 s | **2,7 s** |
      | längste Pause, Schul-PC | 1,1 s | **0,2 s** |
      | Start bis Dorf, schnell | 0,96 s | **0,73 s** |
      | Übertragung (Brotli Stufe 5) | 1,49 MB | 1,34 MB |

- [x] `masseMessen` (4.12.2026): erst messen, dann nur bei Änderung schreiben. Menü Schul-PC 2,1 → 1,8 s, Rechenpausen bis
      zum Menü 1,0 → 0,66 s, längste 0,24 → 0,15 s.
- [x] Handy gemessen (oben). Offen: echtes Handy, vor allem 3D.
- [ ] Restliche Startkosten (je 50–100 ms schnell): Kern-Skript, `engpass-marken.js`, `siedlung.js`, `handy-layout.js`.
- [ ] Firma, erster Blick: Landschaft aufbauen (≈ 0,4 s am Schul-PC) und Baumbild (≈ 0,3 s) könnten ebenfalls
      vorberechnet werden (Bild würde die Datei aber um mehrere 100 KB vergrössern).
- [x] Zeitsprung Bronze/Industrie: nach den Änderungen oben höchstens 0,18 s am Stück (Schul-PC), kein Handlungsbedarf.
- [ ] Erstes Hineinzoomen: Bäume als Pfade (≈ 0,3 s einmalig, Schul-PC). Liesse sich in Ruhezeiten vorbereiten.
- [ ] `tests/e2e/dorf-3d.mjs` schlägt zufällig fehl (Brücke, zufällige Karte), auch mit dem Stand vor diesem Pass.
