# Testlauf 8.12.2026 – Dorf auf Mittel und Schwer, Firma mit klügerem Autopiloten

Autopilot `tools/autopilot/lauf.mjs`, je **ein** Lauf, Zeitgrenze 45 Minuten. Schülertypen wie am 7.12.
(`--schueler langsam|effizient`, Annahmen, nicht gemessen). Die Schwer-Läufe liefen zum Teil gleichzeitig mit
Firma-Läufen auf derselben Maschine (2 Kerne), ihre Minuten können darum etwas zu hoch sein.
Vergleich Einfach: `docs/TESTLAUF-2026-12-07-EINFACH-SCHUELERTYPEN.md` (Nachmessung nach A/B/C).

## Dorf: Minuten pro Epoche (Ziel 12–16)

| Epoche | Einfach langsam | Mittel langsam | Schwer langsam | Einfach effizient | Mittel effizient | Schwer effizient |
|---|---|---|---|---|---|---|
| Steinzeit | 15.7 | 18.7 | 19.0 | 8.7 | 14.3 | 13.1 |
| Bronzezeit | 13.5 | 14.5 | > 26 (nach 45 Min. nicht fertig) | 9.8 | 10.7 | 10.9 |
| Eisenzeit | 14.8 | > 11.8 (nicht fertig) | – | 9.6 | 15.0 | 13.4 |
| Industrialisierung | 12.3 | – | – | 9.9 | > 5 (nicht fertig) | > 7.6 (nicht fertig) |
| Nahrung 0 (Anteil der Messpunkte) | fast nie | 6 % | 18 % | nie | 10 % | 4 % |

- **Schwer effizient ist nicht langsamer als Mittel effizient** (13 / 11 / 13 Min.) – ein einzelner Lauf, die
  Schwankung zwischen Läufen ist grösser als der Unterschied (Hütten kosten auf Schwer nur 10 % mehr Holz).
- **Mittel ist im Dorf nur wenig länger als Einfach**, die Zeit geht in denselben Schritten verloren:
  Wachsen («auf 13 / 27 / 45 Leute», 2½–4½ Min.), Rennofen (Holz fehlt, 5 Min.) und die Zeitsprünge
  («Geschafft! …» mit Fragen, 4½–5 Min. beim langsamen Kind).
- Ein ganzes Dorf dauert auf Mittel rund 60–70 Minuten (langsam) bzw. 50 Minuten (effizient) – zwei Lektionen
  reichen nicht. Die 45-Minuten-Grenze hat alle Läufe vor dem Ende gestoppt.
- **Schwer langsam bleibt in der Bronzezeit hängen:** «Ein Händler erzählt dir die Geschichte der Bronze für
  1 Barren» dauerte 14 Minuten – das Kind hatte keinen Barren und musste erst wieder giessen. Dazu öfter Hunger
  (Nahrung 0 in 18 % der Messpunkte).
- Entscheid für Matty: Soll Mittel/Schwer im Dorf kürzer werden (z. B. Leute-Ziele wie Einfach), oder ist «länger»
  gewollt? Und: Händler-Kapitel auf Schwer ohne Barren-Preis, damit niemand dort feststeckt?

## Firma mit klügerem Autopiloten (Start per Code GW4XR)

Neu im Autopiloten (`tools/autopilot/wissen.js`, `firma.js`): keine Verbesserungen kaufen, solange der letzte
Monat im Minus war; Produktentwicklung (Experte) auch bei `--wissen voll`, sobald der letzte Monat im Plus und
CHF 500'000 in der Kasse sind; in der Minus-Falle genau so viele Leute umsetzen, wie der Hinweis sagt; den Markt
erst öffnen, wenn Ware im Lager liegt (sonst blieb die Firma seit der 4×-Sperre an Tag 22 stehen).

| Stufe, Wissen | vorher (7.12.) | jetzt | Medaille | tiefste Kasse |
|---|---|---|---|---|
| Mittel, voll | 4.41 Mio | **5.34 Mio** | Gold (ab 3 Mio) | CHF 265'000 |
| Schwer, voll | 2.84 Mio (ein früherer Lauf: pleite an Tag 271) | **2.76 Mio** | Silber (ab 2 Mio) | CHF 188'000 |
| Schwer, max (jede Verbesserung) | – | 1.22 Mio | Bronze (ab 1 Mio) | – |

- Kein Lauf mehr im Minus. Mit Produktentwicklung erreichen beide Produkte Stufe 5.
- **«Alles kaufen» lohnt sich nicht:** Schwer mit allen 16 Verbesserungen (CHF 3.45 Mio investiert) endet bei
  1.22 Mio, mit 8 ausgewählten (CHF 2.86 Mio) bei 2.76 Mio. Das passt zu Punkt 5 der Übergabe («Verbesserungen
  bringen wenig»): Mit diesen Läufen kann man jetzt pro Verbesserung zeigen, welche sich in einer Etappe lohnen.

## Nachmessung 9.12.: Mittel kürzer (wachsenS 18 → 15, wald 2 → 3)

Matty: «Y» zu «Dorf auf Mittel/Schwer kürzer». Geändert in `siedlung-werte.js` (Schwer erbt von Mittel):
Leute wachsen schneller nach, im Frühling wächst mehr Wald nach. Zwei Läufe gleichzeitig, Grenze 65 Min.

| Epoche | Mittel langsam vorher | nachher | Mittel effizient vorher | nachher |
|---|---|---|---|---|
| Steinzeit | 18.7 | 18.5 | 14.3 | 14.5 |
| Bronzezeit | 14.5 | 13.9 | 10.7 | 10.1 |
| Eisenzeit | > 11.8 (nicht fertig) | 19.6 | 15.0 | 18.5 |
| Industrialisierung | – | > 3.3 (Lauf abgebrochen*) | > 5 | 16.7 → **ganzes Dorf 59.8 Min.** |

\* Die Arbeitsumgebung startete neu; der langsame Lauf endete nach 55 Minuten in der Industrialisierung.

- **Kein messbarer Unterschied:** Die Änderung zeigt in die richtige Richtung, ist aber kleiner als die Schwankung
  zwischen zwei Läufen (Eisenzeit effizient einmal 15.0, einmal 18.5 Min.).
- Die Zeit verteilt sich auf viele Aufgaben mit «Fehlt: … Holz» (Holzfäller, Hütte, Brücke, Spinnerei je 2–3 Min.)
  und aufs Wachsen (2–4 Min.). Die Zeitsprung-Fragen dauern auf allen Stufen gleich lang (2–5 Min.).
- Stärkere Hebel (Entscheid offen): Bauen auf Mittel/Schwer so billig wie auf Einfach (dann bleiben nur Essen,
  Winter und Verderben schwerer) oder Verbrauch 1 → 0.85.

## Händler-Kapitel (Matty, 9.12.: «Gratis, wenn keine Barren»)

`geschichte.js`: Hat man zu wenig Barren, erzählt der Händler die Geschichte gratis. Aufgabentext ergänzt:
«… für 1 Barren. Hast du keinen, erzählt er sie gratis.»

## Nachmessung 9.12. (2): Bauen und Feuerholz wie Einfach («A», Commit 6ae846d)

Mittel, Build d24a879, je ein Lauf, 34 Minuten (danach abgebrochen), sonst nichts auf dem Rechner:

| Schülertyp | Steinzeit | Bronzezeit | vorher (wachsenS/wald) | Einfach zum Vergleich |
|---|---|---|---|---|
| langsam | 18.9 Min. | 14.0 Min. | 19 / 14 | 16 / 14 |
| effizient | **10.9 Min.** | 10.2 Min. | 15 / 10 | 9 / 10 |

- Effizient: Steinzeit 4 Minuten kürzer, jetzt fast wie Einfach. Langsam: kein messbarer Unterschied (das langsame
  Kind verliert die Zeit beim Lesen und Suchen, nicht beim Holz).
- Ein Lauf pro Typ, ±2–3 Minuten sind Zufall. Eisenzeit und Industrie nicht mehr gemessen.
