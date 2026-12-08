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
