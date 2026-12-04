# Leistung: App-Start bis Epoche 1

Messung: `NODE_PATH=$(npm root -g) node tests/perf/start-messung.mjs` (Server: `python3 -m http.server 4173`).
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
| Grösse `index.html` | 1,88 MB | 1,98 MB (+ eingebettete Schriften 72 KB) |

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

## Offen

- [ ] **3D-Dorf auf echtem Gerät messen.** Die Sandbox zeichnet ohne Grafikchip (6,7 s bis zum ersten 3D-Bild, davon
      ≈ 1 s Skript, 0,26 s Shader übersetzen); echte Zahlen nur mit Chrome Remote-Debugging auf Schul-PC / Handy.
- [ ] **Verpackung:** Die App steckt gzip + Base64 in `index.html` (1,98 MB, kaum komprimierbar) und wird beim Start
      entpackt und per `document.write` neu aufgebaut. Direkt ausgeliefert wären es mit Brotli von Vercel ≈ 1,1 MB
      (Schul-WLAN 10 Mbit: ≈ 0,7 s schneller) und ohne Entpacken. Nachteil: Die Datei allein wäre grösser
      (3,9 MB statt 2 MB), wenn man sie offline weitergibt. Entscheid offen.
- [ ] Restliche Startkosten (je 50–100 ms schnell): Kern-Skript, `engpass-marken.js`, `siedlung.js`, `handy-layout.js`.
