# Testlauf 9.12.2026: Firma mit Schülertypen (nach Variante B)

Matty: «Ich habe die Zahlen überhaupt nicht im Griff.» Darum eine saubere Messung der heutigen Version
(Commit 61d6132): Regeln eingefroren, je zwei Läufe pro Stufe und Schülertyp, nur zwei Läufe gleichzeitig.

- Start per Code (GW4XR), wie eine Klasse ohne Dorf. Mittel mit Startzuschlag 300'000.
- `langsam`: liest langsam, öffnet Wissen nie, **kauft keine Verbesserungen**.
- `effizient`: liest schnell, löst alle Quizfragen (Rabatt), kauft jede Verbesserung, die sich laut «Bringt jetzt …»
  in höchstens 12 Monaten auszahlt – mit B also **alle 16**.
- Befehl: `node tools/autopilot/lauf.mjs --teil firma --stufe einfach|mittel --schueler langsam|effizient --minuten 45`

## Ergebnis

| | langsames Kind | gutes Kind | Ziel (Bronze) | Silber | Gold |
|---|---|---|---|---|---|
| Einfach | 3.96 / 3.74 Mio (Silber) | 19.12 / 20.15 Mio (Gold) | 1.5 Mio | 3 Mio | 5 Mio |
| Mittel | 1.31 Mio (Bronze) / 0.56 Mio (verfehlt) | 7.98 / 9.05 Mio (Gold) | 1 Mio | 2 Mio | 3 Mio |

Echte Spielzeit: langsam 21–23 Minuten, effizient 30–34 Minuten (davon viel Lesen und Quiz).
Beide Typen bauen ein zweites Produkt (E-Bike-Motor), das langsame Kind nach etwa 12 Minuten.

## So entstehen die Zahlen (Merksätze)

- **Einfach ohne Verbesserungen:** etwa 4 Mio pro Etappe (Ziel 1.5 Mio). Das schafft auch ein langsames Kind.
- **Jede Verbesserung** bringt jeden Monat ihren Normalpreis / 6 (Einfach) bzw. / 12 (Mittel). Alle 16 zusammen:
  Einfach 493'300, Mittel 246'700 pro Monat. Wer sie früh kauft, hat sie rund 18 Monate: Einfach etwa +9 Mio,
  Mittel etwa +4.5 Mio. Dazu kommt, was die Verbesserungen selbst bewirken (mehr Material, mehr Verkauf).
- **Mittel ohne Verbesserungen:** etwa 0.5–1.3 Mio, also genau am Ziel. Wer es verfehlt, kann weiterspielen.
- Unterschied zwischen zwei Läufen desselben Typs: bis ±0.4 Mio (langsam) bzw. ±0.5 Mio (effizient).

## Bewertung

- Die Medaillen von gestern (Einfach 1.5/3/5, Mittel 1/2/3 Mio) passen nicht mehr: Das gute Kind liegt beim
  Vierfachen von Gold, das langsame Kind auf Einfach schon bei Silber.
- Bronze = Ziel passt: Einfach schafft es jedes Kind, Mittel ist für ein langsames Kind knapp (mit Weiterspielen).
- Umgesetzt (Matty: «Y», 9.12.2026): Einfach Bronze 1.5 / Silber 5 / Gold 12 Mio, Mittel Bronze 1 / Silber 3 / Gold 6 Mio,
  Schwer unverändert 1 / 2 / 3 Mio. Damit: langsames Kind Bronze, gutes Kind Gold, wer einige Verbesserungen kauft Silber.

## Drittes Profil «normal» (Matty: drei Kinderprofile, 9.12.2026 nachmittags)

`--schueler normal`: 130 Wörter/Min., ~5 s pro Handlung, 20 % Fehler, Wissen «halb». Über die Wissens-Quests
kommt es trotzdem in die meisten Felder und kauft 8–14 der 16 Verbesserungen. Medaillen schon neu (1.5/5/12, 1/3/6).

| | langsam | normal | effizient |
|---|---|---|---|
| Einfach | 3.96 / 3.74 Mio (Bronze) | 13.15 Mio (Gold) / 11.39 Mio (Silber) | 19.12 / 20.15 Mio (Gold) |
| Mittel | 1.31 Mio (Bronze) / 0.56 Mio (verfehlt) | 3.07 / 3.65 Mio (Silber) | 7.98 / 9.05 Mio (Gold) |

Verbesserungen gekauft: normal Einfach 14 / 12, Mittel 8 / 9; effizient immer 16. Spielzeit normal 34–38 Minuten
(im Wissen steht die Zeit still).

- Mittel trennt die drei Kinder sauber: Bronze (knapp), Silber, Gold.
- Einfach: Das normale Kind lag genau an der Gold-Grenze (12 Mio). Umgesetzt (Matty «Y»): Gold auf Einfach 15 Mio,
  damit normal Silber, effizient Gold.
- Autopilot-Fehler gefunden und behoben (`tools/autopilot/wissen.js`): Mit Wissen «halb» öffnete er das Feld
  Geologie immer wieder, obwohl die Voraussetzung fehlte und der Knopf gesperrt war. Im Wissen steht die Zeit still,
  die Wissens-Quest «Lohn» kam nie dran: zwei Läufe blieben an Tag 186 und 458 stehen (verworfen).
