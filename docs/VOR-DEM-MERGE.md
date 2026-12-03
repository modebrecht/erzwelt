# Vor dem Merge `dorf-3d` → `main`

Stand 30.11.2026, 15:30. Branch `dorf-3d` enthält alles von `main` und `gamification`
(54 Commits mehr als `main`, nichts fehlt). Der Merge geht also ohne Konflikte (fast-forward).
Wichtig: Vercel baut nur `main` – nach dem Merge ist alles sofort live auf erzwelt.vercel.app.

## Kurz: Was ist schon drin?

- Steinzeit und Bronzezeit als 3D-Dorf (Rückfall auf 2D bei schwachen Geräten, Schalter 2D/3D)
- Alle Modelle überarbeitet: Leute, Tiere, Gebäude, Wald, Boden, Winter, Bronzezeit-Gebäude
- Aufgabenketten didaktisch geprüft: ein neues Element pro Aufgabe, Fehler «Aufgabe springt zurück» behoben
- Codes statt Startwahl (BZ7KQ Bronzezeit, GW4XR Gegenwart), Lehrer-Info mit LP21-Bezügen
- Gegenwart mit Nebel, Schiff statt unsichtbarer Expedition (Hochseefrachter am 3.12. wieder gestrichen: Reise kostet nur nach Entfernung)
- Tests lokal grün: gameplay, spielstaende, siedlung, siedlung-modi, dorf-3d, audio, lernfeedback,
  wissen-team, transport-spieltempo, geldhelfer, produktentwicklung (+ Simulation), intro-entdeckungen

## Fragen von Matty

### Haben wir schon ein neues Intro?
**Ja, für den Spielstart.** Bei «Geschichte starten» kommt seit 29.11. die **Dorfgeschichte**:
drei Bilder aus dem eigenen 3D-Dorf (Feuer im Wald → Dorf wächst → Bronzezeit mit Mine).
Sie werden mit `scripts/geschichte-bilder.mjs` aus dem Spiel aufgenommen und passen darum
immer zum aktuellen Aussehen (heute mehrmals neu aufgenommen).

**Nein, für die Gegenwart.** Dort läuft noch das **alte Rohstoff-Intro** (4 gemalte Bilder mit
zwei Kindern, Text im Bild).

### Wie ist der Übergang Bronzezeit → Gegenwart gelöst?
Heute auf dem Handy, nacheinander (geprüft 390 px):

1. **3 Fragen** «Kurz nachgedacht» (Handel/Zinn, Schmelzofen, Smartphone wie Bronze)
2. **Zeitreise**: Zeitstrahl zählt von der Bronzezeit bis heute (Römer, Buchdruck, Dampfmaschine …), antippen überspringt
3. **Zeitsprung-Karte** «Rund 2800 Jahre später …»: Bild Dorf → Stadt → Smartphone, Vergleich, Hortfund (übrige Barren → CHF), Code GW4XR
4. **Altes Rohstoff-Intro**, 4 Bilder (nur einmal pro Gerät)
5. **Europa-Karte** mit der Frage «Wohin schickst du dein Schiff?»

Probleme dabei:
- **Fünf Bildschirme**, bevor man wieder spielt. Karte 3 und Intro 4 sagen fast dasselbe («Rohstoffe aus vielen Ländern, du leitest eine Firma»).
- **Stilbruch**: Dorf und Zeitsprung sind Lowpoly/flach gezeichnet, das alte Intro ist gemalt mit zwei Kinderfiguren, die sonst nie vorkommen.
- Text **im Bild** eingebrannt: auf dem Handy klein, nicht änderbar, nicht übersetzbar.
- Zeitsprung-Karte: 122 Wörter, der Knopf «Los geht’s» liegt **unter dem Bildrand** (scrollen nötig).
- Herkunft/Lizenz der 4 Intro-Bilder steht nicht in `SOURCES.md`.

**Umgesetzt (30.11., 16 Uhr):** Nach dem Zeitsprung kommt kein Intro mehr – nur noch Fragen → Zeitreise → gekürzte
Zeitsprung-Karte → Europa. Das alte KI-Intro ist ganz entfernt. Beim Direktstart in der Gegenwart (Code) und bei
«Intro erneut ansehen» zeigt das Spiel drei eigene SVG-Bilder: Rohstoffe aus aller Welt → Mine, Raffinerie,
Fabrik, Produkt → Schiff ab Hamburg.

### Neues Intro für die Gegenwart oder das alte übernehmen?
| Variante | Aufwand | Wirkung |
|---|---|---|
| **A** Altes Intro behalten wie es ist | 0 | 5 Bildschirme, Stilbruch bleibt |
| **B** Altes Intro nach dem Zeitsprung **weglassen**, Zeitsprung-Karte kürzen (≈ 60 Wörter, Knopf sichtbar); altes Intro nur noch beim Direktstart mit Code GW4XR | klein (≈ 1 h) | 3 Bildschirme statt 5, kein Stilbruch im Durchlauf |
| **C** **Neues Gegenwart-Intro** (3 Bilder) aus dem eigenen Spiel aufnehmen wie die Dorfgeschichte: (1) Weltkarte im Nebel mit Schiff ab Hamburg, (2) Kette Mine → Raffinerie → Fabrik aus den Spielszenen, (3) eigenes Ladekabel/Markt. Text unter dem Bild, nicht darin. Ersetzt das alte Intro auch beim Direktstart | mittel (≈ 2–3 h) | ein Stil von der Steinzeit bis heute, Bilder zeigen genau, was man danach spielt |

**Empfehlung: B jetzt vor dem Merge, C danach als eigener Pass.** B macht den Übergang sofort
kürzer und ruhiger; C ist schöner, aber kein Blocker. Das alte Intro bleibt bis dahin für den Direktstart.

## Checkliste vor dem Merge

### Muss
- [x] **Entscheid Intro** (30.11., Matty): altes KI-Intro ganz weg; nach dem Zeitsprung kein Intro; Direktstart Gegenwart und «Intro erneut ansehen» mit 3 eigenen SVG-Bildern (`firma-intro-bilder.js`)
- [x] **Zeitsprung-Karte gekürzt** (122 → 92 Wörter, Bild bei kleinen Höhen niedriger): Knopf ohne Scrollen sichtbar auf 360×740 und 390×844
- [ ] **Test auf einem echten Schulgerät** (älteres Tablet/Chromebook/Handy): 3D flüssig oder sauberer Wechsel auf 2D? Bisher nur Galaxy S23 (120 fps) und Software-Grafik gemessen
- [x] **Alter Spielstand von `main`** geprüft (30.11.): Spielstand aus dem main-Build (Tag 16, Kasse) im neuen Build fortgesetzt – gleicher Tag und gleiche Kasse, ohne Dorf und ohne Nebel, läuft weiter, keine Fehler
- [x] **Pull Request** #48 `dorf-3d` → `main` offen, CI läuft dort mit. Merge erst bei grünem Haken
- [x] **README** nachgeführt (Dorfgeschichte, Übergang, Firma-Intro als SVG, keine KI-Bilder)
- [ ] **Zeitpunkt**: nicht während einer laufenden Unterrichtsreihe mergen (neue Aufgaben, andere Abläufe; alte Spielstände bleiben gültig)

### Soll
- [x] Alte Intro-Bilder entfernt (Lizenzfrage erledigt), Bündel-Skript und Build-Einbettung weg
- [ ] Bronzezeit einmal ganz von Hand durchspielen (Code BZ7KQ, Einfach) mit den neuen Hinweisen bei Stillstand
- [ ] Lehrer-Info (`docs/LEHRPERSONEN.md`): Ablauf mit den neuen Aufgaben (Holzlager, Speicher, Verbessern) und Übergang ergänzen
- [x] Dorfbesuch «heute» jetzt in 3D (kein Wechsel auf 2D mehr)
- [ ] Branch `gamification` nach dem Merge löschen (steckt vollständig in `dorf-3d`)

### Kann (nach dem Merge)
- [x] Variante C umgesetzt als SVG (statt Aufnahme)
- [x] Schilf am Ufer: Halme und Rohrkolben statt Kegel
- [x] Dorfbesuch «heute» in 3D (Kirche, Häuser mit Ziegeldach, Scheune, Brunnen, Museum, UNESCO-Tafel)
- [ ] Klassen-Code (gleiche Karte für alle, Vergleich an der Wandtafel)
- [ ] Musik/Geräusche im Dorf (Feuer, Hacken, Tiere)

## Merge-Ablauf (Vorschlag)
1. Entscheid Intro, «Muss»-Punkte erledigen, auf `dorf-3d` committen
2. PR `dorf-3d` → `main`, CI abwarten
3. Matty: kurzer Rundgang lokal (`index.html` aus dem Branch) – Vercel baut keine Vorschau für Branches, nur `main`
4. «Merge» → Vercel baut `main` → erzwelt.vercel.app
5. Danach: `gamification` löschen, PREMIUM.md «Ship»-Zeile anpassen (Epochen-Arbeit wieder direkt auf `main`)

## Nachgebessert (30.11., Abend)

- **Intro auf dem Handy klein**: Die SVG-Bilder waren 16:9 – im Hochformat bleibt dann nur ein schmaler Streifen.
  Jetzt gibt es eigene Hochformat-Bilder (Kette senkrecht, Karte grösser), das Spiel wählt sie im Hochformat.
- **Meldungen** überschreiben sich nicht mehr: Warteschlange (max. 3), jede steht mindestens 2,4 s (Einfach 3,4 s), Warnungen zuerst.
- **Leerlauf**: In den Aufgaben «Dorf wachsen» und «Bronze» steht, *warum* gerade niemand zuzieht, und ein Tipp für die Wartezeit
  (Wild jagen, Haselnüsse, bezahlbare Verbesserung, Kundschafter).
- **Pfahlbau** in der Bronzezeit: Die Meldung beim Zeitsprung sagt, dass Pfahlbauten bleiben.
- **Leute**: Knie (Sitzen sieht richtig aus), laufen um Gebäude und Feuer herum statt hindurch.
- **Geräusche im Dorf** (3D): Feuer knistert, Beil, Vögel im Sommer, Schafe beim Stall – leise, folgen «Ton» und Regler «Effekte».
- **2D-Ansicht**: Lichtung farblich wie in 3D (grünlicher statt sandig).
- **Tests**: Besuch «heute» in 3D, Meldungs-Log statt Momentaufnahme.

### Bleibt bei Matty
- [ ] Echtes Schulgerät (älteres Tablet/Chromebook)
- [ ] Zeit messen mit einer Klasse (Steinzeit geschätzt 10–12 min)
