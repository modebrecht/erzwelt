# Verbesserungen: Was bringt jede bis zum Etappenende? (Simulation 9.12.2026)

Erzeugt mit `tools/autopilot/verbesserungen.mjs` (Methode im Kopf der Datei). Ausgangslage: vier echte
Spielstände aus Autopilot-Läufen ohne Verbesserungen (Code-Start GW4XR, Ladekabel und E-Bike-Motor),
an Tag 120 (Geschäft läuft an, Material knapp, Lager voll Motoren) und Tag 360 (Geschäft läuft, Lager leer,
Material liegt herum). Pro Verbesserung zwei Läufe mit demselben Zufall bis Tag 720, Ereignisse aus.
«Netto» = Kasse an Tag 720 mit minus ohne Verbesserung, der Preis ist schon abgezogen.

## Jetzt: Variante B – fester Betrag pro Monat (9.12.2026, Matty: «deine Empfehlung mit B ist okay»)

Die Prozente unten (Verkaufspreis +x %) wuchsen mit der Firma: Autopilot «max» Einfach 33.7 Mio, Mittel 13.0 Mio.
Jetzt bringt jede Verbesserung auf Einfach/Mittel jeden Monat **Normalpreis / 6** bzw. **/ 12** (`perkSicherMonat`,
täglich 1/30 in die Kasse, zählt als Einnahme). Ohne Quiz-Rabatt nach 6 bzw. 12 Monaten bezahlt, mit Rabatt
(Einfach −70 %, Mittel −50 %) schneller. Fabrik 1/2 behalten Kundschaft +12 %. Schwer unverändert.
Anzeige: Wirkung «+CHF 16'700 pro Monat», darunter «Nach etwa 2 Monaten bezahlt.»

Simulation (Spielerin «verkauf», ohne Quiz-Rabatt, Netto bis Tag 720 in Mio, erste / zweite Stufe):

| Verbesserung | Einfach T120 | Einfach T360 | Mittel T120 | Mittel T360 |
|---|---|---|---|---|
| Lieferkette | +0.16 / +0.58 | +0.07 / +0.26 | +0.05 / +0.23 | +0.01 / +0.04 |
| Geologie | +0.84 / +1.67 | +0.09 / +0.28 | +0.77 / +1.35 | +0.05 / +0.04 |
| Leute | +0.19 / +0.88 | +0.08 / +0.23 | +0.05 / +0.55 | +0.00 / +0.03 |
| Chemie | +0.88 / +1.76 | +0.11 / +0.31 | +0.78 / +1.37 | +0.05 / +0.03 |
| Fabrik | +0.18 / +0.72 | +0.84 / +0.26 | +0.23 / +0.23 | +0.04 / −0.07 |
| Markt | +0.37 / +1.06 | +0.09 / +0.86 | +0.22 / +0.93 | −0.00 / +0.49 |
| Ruf | +0.29 / +0.78 | +0.14 / +0.34 | +0.11 / +0.24 | +0.02 / +0.01 |
| Geschäftsmodell | +0.25 / +0.85 | +0.11 / +0.40 | +0.16 / +0.41 | +0.06 / +0.13 |

- Einfach: alle 32 im Plus. Mittel ab Tag 120: alle im Plus. Mittel erst an Tag 360 und ohne Rabatt gekauft: etwa
  ±0 (so gewollt: 12 Monate bis bezahlt, es bleiben genau 12), Fabrik 2 −0.07 Mio.
- Ganze Etappe, Autopilot «max» (kauft alle 16 früh, mit Quiz-Rabatt), je ein Lauf:

  | | Einfach | Mittel |
  |---|---|---|
  | vorher (Fehler «Zu viele im Verkauf» noch drin) | 3.90 Mio | 5.77 Mio |
  | nur Fehler behoben, ohne sichere Wirkung | 10.57 Mio | 4.29 Mio |
  | Prozente (morgens) | 33.66 Mio | 12.97 Mio |
  | **B: fester Betrag (jetzt)** | **23.03 Mio** | **11.64 Mio** |

  Wer alle 16 kauft, bekommt auf Einfach bis zu 522'000, auf Mittel 261'000 pro Monat dazu – fest, unabhängig von
  der Grösse der Firma. Gold bleibt für so eine Spielerin leicht. Stellschraube: `PERK_SICHER_MONATE` im Kern
  (z. B. 12 / 24) oder die Medaillen-Schwellen.

## Davor: Prozente auf den Verkaufspreis (9.12.2026 morgens, ersetzt durch B)

Matty: «jede bringt sicher Geld» (wie in Idle-Spielen, z. B. Eatventure) – Einfach in etwa 6, Mittel in etwa 12
Monaten zurück, Schwer bleibt. Umsetzung im Kern (`perkSicherPreis`, `perkKundschaft`, `perkWirkung`):
- Jede Verbesserung: **Verkaufspreis +x %**, im Verhältnis zu ihrem Preis (Einfach Preis / 24'000, Mittel Preis / 48'000,
  aufgerundet; z. B. Fliessband 100'000 → +5 % bzw. +3 %, Zertifizierte Lieferkette 330'000 → +14 % bzw. +7 %).
  Die Prozente zählen zusammen (alle 16: Einfach +129 %, Mittel +68 %). Damit passt jeder Preis zu seiner Wirkung.
- Fabrik 1 und 2 (mehr Stück pro Tag) bringen dort zusätzlich gleich viel **Kundschaft** (Nachfrage und Absatz, +12 %):
  volle Lager drücken den Preis nicht mehr (das war die Fabrik-Falle bis −1 Mio).
  Zuerst galt das auch für Lieferkette, Geologie und Chemie. Dann wüchse die Nachfrage mit allen auf das 2.5-Fache und
  eine Fabrik käme nie nach (der Hinweis «Wachsen mit einem neuen Produkt» braucht 85 % der Nachfrage). Darum nur die Fabrik.
- Dabei gefunden und behoben: Die Karte «Zu viele Leute im Verkauf» rechnete, wie viele weg sollen, ohne die
  Markt-Verbesserungen (+30 %/+20 % pro Person). Sie blieb darum stehen und verdeckte «Wachsen mit einem neuen
  Produkt» – der Autopilot baute auf Mittel kein zweites Produkt (4.89 und 5.49 statt 5.77 Mio). Jetzt zählt pro Person,
  was sie mit den Verbesserungen schafft (`engpass.js`, Autopilot ebenso); Kurzlauf Mittel bis Tag 330: zweites
  Produkt an Tag ~150 wie vorher.
- Anzeige im Wissensfeld (z. B. «Fabriken +12 % Stück pro Tag · Kundschaft +12 % · Verkaufspreis +5 %») und in
  «Bringt dir jetzt …» (`perk-jetzt.js`): vorher stand bei den meisten «Bringt dir jetzt kaum etwas», jetzt ein Betrag
  und die Monate. Schwer: unverändert.

Simulation wie unten, Spielerin «verkauf», Netto bis Tag 720 in Mio (erste / zweite Stufe):

| Verbesserung | Einfach T120 | Einfach T360 | Mittel T120 | Mittel T360 | Schwer T120 (Kontrolle) |
|---|---|---|---|---|---|
| Lieferkette | +0.10 / +0.35 | +0.16 / +0.54 | +0.08 / +0.21 | +0.06 / +0.11 | −0.08 / −0.17 |
| Geologie | +0.79 / +1.66 | +0.21 / +0.63 | +0.79 / +1.49 | +0.08 / +0.13 | +0.37 / +0.49 |
| Leute (Zufriedenheit) | +0.15 / +0.73 | +0.22 / +0.54 | +0.07 / +0.57 | +0.04 / +0.11 | −0.08 / +0.02 |
| Chemie | +0.83 / +1.74 | +0.27 / +0.68 | +0.84 / +1.56 | +0.12 / +0.16 | +0.34 / +0.46 |
| Fabrik | +0.12 / +0.48 | +1.06 / +0.77 | +0.29 / +0.28 | +0.12 / +0.07 | −0.11 / −0.42 |
| Markt | +0.29 / +0.90 | +0.21 / +1.28 | +0.21 / +1.01 | +0.03 / +0.64 | −0.10 / +0.10 |
| Ruf | +0.18 / +0.49 | +0.28 / +0.76 | +0.14 / +0.23 | +0.08 / +0.12 | −0.11 / −0.32 |
| Geschäftsmodell | +0.20 / +0.63 | +0.25 / +0.77 | +0.17 / +0.42 | +0.10 / +0.23 | +0.02 / −0.05 |

- Einfach und Mittel: **alle 64 Messungen im Plus** (vorher lohnten 5 von 16). Auf Mittel, an Tag 360 gekauft, knapp
  darüber (Markt 1: +0.03 Mio) – so gewollt: etwa 12 Monate, bis das Geld zurück ist.
- Schwer: wie vorher (Kontrolle), dort lohnt nur, was den Engpass löst.
- Ganze Etappe mit dem Autopiloten, «max» (kauft jede Verbesserung, sobald das Geschäft im Plus ist), je ein Lauf:


  | Lauf (je einer, «max») | Einfach | Mittel |
  |---|---|---|
  | vorher | 3.90 Mio (1 Produkt) | 5.77 Mio (2 Produkte) |
  | nur Fehler «Zu viele im Verkauf» behoben | 10.57 Mio (2 Produkte) | 4.29 Mio (2 Produkte) |
  | behoben + sichere Wirkung (jetzt im Spiel) | **33.66 Mio** | **12.97 Mio** |

  Die sichere Wirkung verdreifacht das Ergebnis einer starken Firma: Die Prozente wirken auf einen Umsatz, der viel
  grösser ist als die 400'000 pro Monat, mit denen gerechnet wurde. Dort ist eine Verbesserung schon nach 2–3 Monaten
  bezahlt, Gold (Einfach 5 Mio, Mittel 3 Mio) wird leicht. **Offen für Matty:** so lassen, fester Betrag pro Monat
  statt Prozent (Preis/6 bzw. Preis/12 pro Monat, egal wie gross die Firma), Prozente halbieren oder Medaillen höher.
  Wer keine Verbesserungen kauft (Schülertyp «langsam»), merkt nichts davon.
  Rohdaten nachher: ganz unten.

Ebenfalls 9.12.: Hilfe-Runde auf Einfach (nach verfehltem Ziel) nimmt die Verbesserungen und gelösten Wissensfragen
mit; sie zählen dort nicht als neue Investition (`investStartWert`). Test: `tests/e2e/nachspiel.mjs`.

# Vorher (Messung vom Morgen des 9.12.2026)

## Kurz

Mit Spielerin «verkauf» (stellt Verkäufer an, wenn das Lager vollläuft – das tut jede vernünftige Spielerin):

| Verbesserung | Tag 120 Mittel | Tag 120 Schwer | Tag 360 Mittel | Tag 360 Schwer | Urteil |
|---|---|---|---|---|---|
| Geologie 1+2 (mehr Erz) | +0.62 / +0.88 Mio | +0.37 / +0.49 Mio | −0.04 / −0.24 Mio | −0.09 / −0.28 Mio | lohnt früh, wenn Material fehlt |
| Chemie 1+2 (mehr Metall) | +0.59 / +0.85 Mio | +0.34 / +0.46 Mio | −0.06 / −0.28 Mio | −0.11 / −0.31 Mio | lohnt früh, wenn Material fehlt |
| Markt 2 | +0.50 Mio | +0.10 Mio | +0.23 Mio | +0.20 Mio | lohnt immer |
| Markt 1 | +0.06 Mio | −0.10 Mio | −0.10 Mio | −0.10 Mio | nur bei vollem Lager |
| Fabrik 1+2 (mehr Ausstoss) | −0.11 / −0.29 Mio | −0.11 / −0.42 Mio | **−1.01 / −0.66 Mio** | **−0.68 / −0.62 Mio** | Falle: mehr Ware, als die Leute kaufen, der Preis fällt |
| Lieferkette 1+2 | −0.07 / −0.17 Mio | −0.08 / −0.17 Mio | −0.06 / −0.20 Mio | −0.07 / −0.20 Mio | bringt in einer Etappe nie den Preis zurück |
| Ruf 1+2 | −0.09 / −0.31 Mio | −0.11 / −0.32 Mio | −0.10 / −0.32 Mio | −0.11 / −0.32 Mio | dito |
| Löhne 1 | −0.08 Mio | −0.08 Mio | −0.08 Mio | −0.08 Mio | bringt kein Geld (nur Zufriedenheit) |
| Löhne 2 | +0.16 Mio | +0.02 Mio | −0.20 Mio | −0.23 Mio | knapp |
| Geschäftsmodell 1+2 | +0.02 / −0.04 Mio | +0.02 / −0.05 Mio | −0.02 / −0.14 Mio | −0.02 / −0.14 Mio | etwa der Preis |

- Von 16 Verbesserungen lohnen sich in einer Etappe höchstens 5 (Geologie, Chemie früh; Markt 2 immer).
- **Fabrik 1 und 2 schaden**, sobald die Leute nicht mehr kaufen: 12 % mehr Ausstoss drücken den Preis, das kostet
  bis zu 1 Mio – zehnmal so viel wie die Verbesserung selbst.
- Lieferkette, Ruf, Geschäftsmodell und Löhne holen ihren Preis in einer Etappe nicht zurück.
- Mit Spielerin «passiv» (niemand stellt Verkäufer an) sehen Geologie und Chemie früh ebenfalls schlecht aus
  (bis −0.5 Mio): mehr Material, aber das volle Lager verkauft niemand – dort lohnt nur Markt 1 (+3 Mio an Tag 120).
- Vorbehalte: ein Zufall, vier Spielstände, eine Strategie; Verbesserungen, die Zufriedenheit oder Ereignisse
  betreffen, zählen hier nicht.

Entscheid für Matty (nicht umgesetzt): Fabrik 1/2 entschärfen (z. B. Ausstoss nur, wenn Nachfrage da ist, oder
gleichzeitig Nachfrage +), und Preise von Lieferkette, Ruf, Geschäftsmodell, Löhne 1 deutlich senken oder ihre
Wirkung erhöhen.

# Rohdaten Spielerin «verkauf»

## mittel, ab Tag 121, Spieler «verkauf» (Kasse CHF 266'154, Fabriken: kabel, motor)

| Verbesserung | Preis | Netto bis Tag 720 | wieder vorn ab Tag |
|---|---|---|---|
| Ladungsplanung (kette1) | CHF 70'000 | −CHF 69'316 | nie |
| Eigene Reederei (kette2) – nach kette1 | CHF 240'000 | −CHF 168'709 | nie |
| Erzader-Kartierung (geo1) | CHF 90'000 | CHF 624'319 | 213 |
| Tiefenbohrung (geo2) – nach geo1 | CHF 280'000 | CHF 882'147 | 305 |
| Sicherheitsprogramm (leute1) | CHF 80'000 | −CHF 80'000 | nie |
| Betriebliche Mitbestimmung (leute2) – nach leute1 | CHF 230'000 | CHF 162'307 | 468 |
| Prozesschemie (chem1) | CHF 110'000 | CHF 593'100 | 228 |
| Rückgewinnung aus Abraum (chem2) – nach chem1 | CHF 310'000 | CHF 851'005 | 322 |
| Fliessband-Feintuning (fab1) | CHF 100'000 | −CHF 106'744 | nie |
| Vorfertigung in Modulen (fab2) – nach fab1 | CHF 290'000 | −CHF 292'311 | nie |
| Verkaufsschulung (markt1) | CHF 95'000 | CHF 60'247 | 451 |
| Direktvertrieb (markt2) – nach markt1 | CHF 260'000 | CHF 500'143 | 318 |
| Transparenzbericht (ruf1) | CHF 120'000 | −CHF 93'145 | nie |
| Zertifizierte Lieferkette (ruf2) – nach ruf1 | CHF 330'000 | −CHF 306'610 | nie |
| Controlling (mod1) | CHF 85'000 | CHF 20'450 | 601 |
| Personalplanung (mod2) – nach mod1 | CHF 270'000 | −CHF 43'684 | nie |

## mittel, ab Tag 360, Spieler «verkauf» (Kasse CHF 2'029'882, Fabriken: kabel, motor)

| Verbesserung | Preis | Netto bis Tag 720 | wieder vorn ab Tag |
|---|---|---|---|
| Ladungsplanung (kette1) | CHF 70'000 | −CHF 63'561 | nie |
| Eigene Reederei (kette2) – nach kette1 | CHF 240'000 | −CHF 198'540 | nie |
| Erzader-Kartierung (geo1) | CHF 90'000 | −CHF 43'895 | nie |
| Tiefenbohrung (geo2) – nach geo1 | CHF 280'000 | −CHF 240'296 | nie |
| Sicherheitsprogramm (leute1) | CHF 80'000 | −CHF 80'000 | nie |
| Betriebliche Mitbestimmung (leute2) – nach leute1 | CHF 230'000 | −CHF 203'406 | nie |
| Prozesschemie (chem1) | CHF 110'000 | −CHF 63'384 | nie |
| Rückgewinnung aus Abraum (chem2) – nach chem1 | CHF 310'000 | −CHF 275'502 | nie |
| Fliessband-Feintuning (fab1) | CHF 100'000 | −CHF 1'009'123 | nie |
| Vorfertigung in Modulen (fab2) – nach fab1 | CHF 290'000 | −CHF 659'179 | nie |
| Verkaufsschulung (markt1) | CHF 95'000 | −CHF 95'000 | nie |
| Direktvertrieb (markt2) – nach markt1 | CHF 260'000 | CHF 231'234 | 557 |
| Transparenzbericht (ruf1) | CHF 120'000 | −CHF 104'624 | nie |
| Zertifizierte Lieferkette (ruf2) – nach ruf1 | CHF 330'000 | −CHF 315'563 | nie |
| Controlling (mod1) | CHF 85'000 | −CHF 23'765 | nie |
| Personalplanung (mod2) – nach mod1 | CHF 270'000 | −CHF 139'421 | nie |

## schwer, ab Tag 120, Spieler «verkauf» (Kasse CHF 372'938, Fabriken: kabel, motor)

| Verbesserung | Preis | Netto bis Tag 720 | wieder vorn ab Tag |
|---|---|---|---|
| Ladungsplanung (kette1) | CHF 70'000 | −CHF 75'691 | nie |
| Eigene Reederei (kette2) – nach kette1 | CHF 240'000 | −CHF 167'212 | nie |
| Erzader-Kartierung (geo1) | CHF 90'000 | CHF 369'173 | 244 |
| Tiefenbohrung (geo2) – nach geo1 | CHF 280'000 | CHF 493'148 | 339 |
| Sicherheitsprogramm (leute1) | CHF 80'000 | −CHF 80'000 | nie |
| Betriebliche Mitbestimmung (leute2) – nach leute1 | CHF 230'000 | CHF 18'001 | 664 |
| Prozesschemie (chem1) | CHF 110'000 | CHF 336'443 | 265 |
| Rückgewinnung aus Abraum (chem2) – nach chem1 | CHF 310'000 | CHF 459'167 | 363 |
| Fliessband-Feintuning (fab1) | CHF 100'000 | −CHF 114'101 | nie |
| Vorfertigung in Modulen (fab2) – nach fab1 | CHF 290'000 | −CHF 421'838 | nie |
| Verkaufsschulung (markt1) | CHF 95'000 | −CHF 95'000 | nie |
| Direktvertrieb (markt2) – nach markt1 | CHF 260'000 | CHF 97'357 | 550 |
| Transparenzbericht (ruf1) | CHF 120'000 | −CHF 106'726 | nie |
| Zertifizierte Lieferkette (ruf2) – nach ruf1 | CHF 330'000 | −CHF 317'537 | nie |
| Controlling (mod1) | CHF 85'000 | CHF 20'635 | 601 |
| Personalplanung (mod2) – nach mod1 | CHF 270'000 | −CHF 51'269 | nie |

## schwer, ab Tag 361, Spieler «verkauf» (Kasse CHF 542'298, Fabriken: kabel, motor)

| Verbesserung | Preis | Netto bis Tag 720 | wieder vorn ab Tag |
|---|---|---|---|
| Ladungsplanung (kette1) | CHF 70'000 | −CHF 70'000 | nie |
| Eigene Reederei (kette2) – nach kette1 | CHF 240'000 | −CHF 199'300 | nie |
| Erzader-Kartierung (geo1) | CHF 90'000 | −CHF 90'000 | nie |
| Tiefenbohrung (geo2) – nach geo1 | CHF 280'000 | −CHF 280'000 | nie |
| Sicherheitsprogramm (leute1) | CHF 80'000 | −CHF 80'000 | nie |
| Betriebliche Mitbestimmung (leute2) – nach leute1 | CHF 230'000 | −CHF 225'358 | nie |
| Prozesschemie (chem1) | CHF 110'000 | −CHF 110'000 | nie |
| Rückgewinnung aus Abraum (chem2) – nach chem1 | CHF 310'000 | −CHF 310'000 | nie |
| Fliessband-Feintuning (fab1) | CHF 100'000 | −CHF 679'634 | nie |
| Vorfertigung in Modulen (fab2) – nach fab1 | CHF 290'000 | −CHF 621'274 | nie |
| Verkaufsschulung (markt1) | CHF 95'000 | −CHF 95'000 | nie |
| Direktvertrieb (markt2) – nach markt1 | CHF 260'000 | CHF 197'450 | 566 |
| Transparenzbericht (ruf1) | CHF 120'000 | −CHF 105'631 | nie |
| Zertifizierte Lieferkette (ruf2) – nach ruf1 | CHF 330'000 | −CHF 316'508 | nie |
| Controlling (mod1) | CHF 85'000 | −CHF 23'950 | nie |
| Personalplanung (mod2) – nach mod1 | CHF 270'000 | −CHF 139'815 | nie |

# Rohdaten Spielerin «passiv»

## mittel, ab Tag 121 (Kasse CHF 266'154, Fabriken: kabel, motor)

| Verbesserung | Preis | Netto bis Tag 720 | wieder vorn ab Tag |
|---|---|---|---|
| Ladungsplanung (kette1) | CHF 70'000 | −CHF 59'921 | nie |
| Eigene Reederei (kette2) – nach kette1 | CHF 240'000 | −CHF 155'749 | nie |
| Erzader-Kartierung (geo1) | CHF 90'000 | −CHF 450'571 | nie |
| Tiefenbohrung (geo2) – nach geo1 | CHF 280'000 | −CHF 544'116 | nie |
| Sicherheitsprogramm (leute1) | CHF 80'000 | −CHF 80'000 | nie |
| Betriebliche Mitbestimmung (leute2) – nach leute1 | CHF 230'000 | −CHF 411'490 | nie |
| Prozesschemie (chem1) | CHF 110'000 | −CHF 461'342 | nie |
| Rückgewinnung aus Abraum (chem2) – nach chem1 | CHF 310'000 | −CHF 609'526 | nie |
| Fliessband-Feintuning (fab1) | CHF 100'000 | −CHF 102'981 | nie |
| Vorfertigung in Modulen (fab2) – nach fab1 | CHF 290'000 | −CHF 291'516 | nie |
| Verkaufsschulung (markt1) | CHF 95'000 | CHF 3'040'880 | 142 |
| Direktvertrieb (markt2) – nach markt1 | CHF 260'000 | CHF 444'346 | 308 |
| Transparenzbericht (ruf1) | CHF 120'000 | −CHF 87'866 | nie |
| Zertifizierte Lieferkette (ruf2) – nach ruf1 | CHF 330'000 | −CHF 298'542 | nie |
| Controlling (mod1) | CHF 85'000 | CHF 20'450 | 601 |
| Personalplanung (mod2) – nach mod1 | CHF 270'000 | −CHF 59'252 | nie |

## mittel, ab Tag 360 (Kasse CHF 2'029'882, Fabriken: kabel, motor)

| Verbesserung | Preis | Netto bis Tag 720 | wieder vorn ab Tag |
|---|---|---|---|
| Ladungsplanung (kette1) | CHF 70'000 | −CHF 63'561 | nie |
| Eigene Reederei (kette2) – nach kette1 | CHF 240'000 | −CHF 198'540 | nie |
| Erzader-Kartierung (geo1) | CHF 90'000 | −CHF 43'895 | nie |
| Tiefenbohrung (geo2) – nach geo1 | CHF 280'000 | −CHF 240'296 | nie |
| Sicherheitsprogramm (leute1) | CHF 80'000 | −CHF 80'000 | nie |
| Betriebliche Mitbestimmung (leute2) – nach leute1 | CHF 230'000 | −CHF 203'406 | nie |
| Prozesschemie (chem1) | CHF 110'000 | −CHF 63'384 | nie |
| Rückgewinnung aus Abraum (chem2) – nach chem1 | CHF 310'000 | −CHF 275'502 | nie |
| Fliessband-Feintuning (fab1) | CHF 100'000 | −CHF 757'729 | nie |
| Vorfertigung in Modulen (fab2) – nach fab1 | CHF 290'000 | −CHF 583'281 | nie |
| Verkaufsschulung (markt1) | CHF 95'000 | −CHF 95'000 | nie |
| Direktvertrieb (markt2) – nach markt1 | CHF 260'000 | CHF 231'234 | 557 |
| Transparenzbericht (ruf1) | CHF 120'000 | −CHF 104'624 | nie |
| Zertifizierte Lieferkette (ruf2) – nach ruf1 | CHF 330'000 | −CHF 315'563 | nie |
| Controlling (mod1) | CHF 85'000 | −CHF 23'765 | nie |
| Personalplanung (mod2) – nach mod1 | CHF 270'000 | −CHF 139'421 | nie |

## schwer, ab Tag 120 (Kasse CHF 372'938, Fabriken: kabel, motor)

| Verbesserung | Preis | Netto bis Tag 720 | wieder vorn ab Tag |
|---|---|---|---|
| Ladungsplanung (kette1) | CHF 70'000 | −CHF 127'255 | nie |
| Eigene Reederei (kette2) – nach kette1 | CHF 240'000 | −CHF 107'169 | nie |
| Erzader-Kartierung (geo1) | CHF 90'000 | −CHF 458'150 | nie |
| Tiefenbohrung (geo2) – nach geo1 | CHF 280'000 | −CHF 160'834 | nie |
| Sicherheitsprogramm (leute1) | CHF 80'000 | −CHF 80'000 | nie |
| Betriebliche Mitbestimmung (leute2) – nach leute1 | CHF 230'000 | −CHF 496'480 | nie |
| Prozesschemie (chem1) | CHF 110'000 | −CHF 516'125 | nie |
| Rückgewinnung aus Abraum (chem2) – nach chem1 | CHF 310'000 | −CHF 271'481 | nie |
| Fliessband-Feintuning (fab1) | CHF 100'000 | −CHF 146'502 | nie |
| Vorfertigung in Modulen (fab2) – nach fab1 | CHF 290'000 | −CHF 298'813 | nie |
| Verkaufsschulung (markt1) | CHF 95'000 | CHF 176'397 | 141 |
| Direktvertrieb (markt2) – nach markt1 | CHF 260'000 | CHF 112'105 | 519 |
| Transparenzbericht (ruf1) | CHF 120'000 | −CHF 12'835 | 394 |
| Zertifizierte Lieferkette (ruf2) – nach ruf1 | CHF 330'000 | −CHF 275'575 | nie |
| Controlling (mod1) | CHF 85'000 | CHF 20'635 | 601 |
| Personalplanung (mod2) – nach mod1 | CHF 270'000 | −CHF 59'263 | nie |

## schwer, ab Tag 361 (Kasse CHF 542'298, Fabriken: kabel, motor)

| Verbesserung | Preis | Netto bis Tag 720 | wieder vorn ab Tag |
|---|---|---|---|
| Ladungsplanung (kette1) | CHF 70'000 | −CHF 70'000 | nie |
| Eigene Reederei (kette2) – nach kette1 | CHF 240'000 | −CHF 199'300 | nie |
| Erzader-Kartierung (geo1) | CHF 90'000 | −CHF 90'000 | nie |
| Tiefenbohrung (geo2) – nach geo1 | CHF 280'000 | −CHF 280'000 | nie |
| Sicherheitsprogramm (leute1) | CHF 80'000 | −CHF 80'000 | nie |
| Betriebliche Mitbestimmung (leute2) – nach leute1 | CHF 230'000 | −CHF 225'358 | nie |
| Prozesschemie (chem1) | CHF 110'000 | −CHF 110'000 | nie |
| Rückgewinnung aus Abraum (chem2) – nach chem1 | CHF 310'000 | −CHF 310'000 | nie |
| Fliessband-Feintuning (fab1) | CHF 100'000 | −CHF 382'507 | nie |
| Vorfertigung in Modulen (fab2) – nach fab1 | CHF 290'000 | −CHF 575'787 | nie |
| Verkaufsschulung (markt1) | CHF 95'000 | −CHF 95'000 | nie |
| Direktvertrieb (markt2) – nach markt1 | CHF 260'000 | CHF 197'450 | 566 |
| Transparenzbericht (ruf1) | CHF 120'000 | −CHF 105'631 | nie |
| Zertifizierte Lieferkette (ruf2) – nach ruf1 | CHF 330'000 | −CHF 316'508 | nie |
| Controlling (mod1) | CHF 85'000 | −CHF 23'950 | nie |
| Personalplanung (mod2) – nach mod1 | CHF 270'000 | −CHF 139'815 | nie |

# Rohdaten nachher (9.12.2026, sichere Wirkung, Spielerin «verkauf»)

### einfach, ab Tag 120, Spieler «verkauf» (Kasse CHF 320'161, Fabriken: kabel, motor)

| Verbesserung | Preis | Netto bis Tag 720 | wieder vorn ab Tag |
|---|---|---|---|
| Ladungsplanung (kette1) | CHF 70'000 | CHF 97'556 | 348 |
| Eigene Reederei (kette2) – nach kette1 | CHF 240'000 | CHF 347'156 | 355 |
| Erzader-Kartierung (geo1) | CHF 90'000 | CHF 789'784 | 146 |
| Tiefenbohrung (geo2) – nach geo1 | CHF 280'000 | CHF 1'657'440 | 209 |
| Sicherheitsprogramm (leute1) | CHF 80'000 | CHF 149'201 | 328 |
| Betriebliche Mitbestimmung (leute2) – nach leute1 | CHF 230'000 | CHF 730'086 | 271 |
| Prozesschemie (chem1) | CHF 110'000 | CHF 833'807 | 147 |
| Rückgewinnung aus Abraum (chem2) – nach chem1 | CHF 310'000 | CHF 1'737'353 | 201 |
| Fliessband-Feintuning (fab1) | CHF 100'000 | CHF 124'810 | 373 |
| Vorfertigung in Modulen (fab2) – nach fab1 | CHF 290'000 | CHF 479'642 | 339 |
| Verkaufsschulung (markt1) | CHF 95'000 | CHF 287'949 | 142 |
| Direktvertrieb (markt2) – nach markt1 | CHF 260'000 | CHF 898'461 | 250 |
| Transparenzbericht (ruf1) | CHF 120'000 | CHF 180'178 | 357 |
| Zertifizierte Lieferkette (ruf2) – nach ruf1 | CHF 330'000 | CHF 487'698 | 361 |
| Controlling (mod1) | CHF 85'000 | CHF 197'019 | 301 |
| Personalplanung (mod2) – nach mod1 | CHF 270'000 | CHF 634'733 | 301 |

### einfach, ab Tag 362, Spieler «verkauf» (Kasse CHF 2'259'409, Fabriken: kabel, motor)

| Verbesserung | Preis | Netto bis Tag 720 | wieder vorn ab Tag |
|---|---|---|---|
| Ladungsplanung (kette1) | CHF 70'000 | CHF 158'088 | 472 |
| Eigene Reederei (kette2) – nach kette1 | CHF 240'000 | CHF 540'582 | 473 |
| Erzader-Kartierung (geo1) | CHF 90'000 | CHF 214'117 | 468 |
| Tiefenbohrung (geo2) – nach geo1 | CHF 280'000 | CHF 632'352 | 472 |
| Sicherheitsprogramm (leute1) | CHF 80'000 | CHF 224'117 | 457 |
| Betriebliche Mitbestimmung (leute2) – nach leute1 | CHF 230'000 | CHF 537'329 | 470 |
| Prozesschemie (chem1) | CHF 110'000 | CHF 270'147 | 466 |
| Rückgewinnung aus Abraum (chem2) – nach chem1 | CHF 310'000 | CHF 678'382 | 475 |
| Fliessband-Feintuning (fab1) | CHF 100'000 | CHF 1'057'570 | 393 |
| Vorfertigung in Modulen (fab2) – nach fab1 | CHF 290'000 | CHF 765'768 | 404 |
| Verkaufsschulung (markt1) | CHF 95'000 | CHF 209'117 | 474 |
| Direktvertrieb (markt2) – nach markt1 | CHF 260'000 | CHF 1'275'793 | 423 |
| Transparenzbericht (ruf1) | CHF 120'000 | CHF 280'208 | 470 |
| Zertifizierte Lieferkette (ruf2) – nach ruf1 | CHF 330'000 | CHF 757'139 | 471 |
| Controlling (mod1) | CHF 85'000 | CHF 249'550 | 453 |
| Personalplanung (mod2) – nach mod1 | CHF 270'000 | CHF 771'462 | 455 |

### mittel, ab Tag 121, Spieler «verkauf» (Kasse CHF 266'154, Fabriken: kabel, motor)

| Verbesserung | Preis | Netto bis Tag 720 | wieder vorn ab Tag |
|---|---|---|---|
| Ladungsplanung (kette1) | CHF 70'000 | CHF 83'727 | 354 |
| Eigene Reederei (kette2) – nach kette1 | CHF 240'000 | CHF 213'968 | 427 |
| Erzader-Kartierung (geo1) | CHF 90'000 | CHF 791'635 | 194 |
| Tiefenbohrung (geo2) – nach geo1 | CHF 280'000 | CHF 1'487'165 | 248 |
| Sicherheitsprogramm (leute1) | CHF 80'000 | CHF 73'029 | 433 |
| Betriebliche Mitbestimmung (leute2) – nach leute1 | CHF 230'000 | CHF 572'342 | 303 |
| Prozesschemie (chem1) | CHF 110'000 | CHF 843'737 | 200 |
| Rückgewinnung aus Abraum (chem2) – nach chem1 | CHF 310'000 | CHF 1'564'549 | 249 |
| Fliessband-Feintuning (fab1) | CHF 100'000 | CHF 294'012 | 258 |
| Vorfertigung in Modulen (fab2) – nach fab1 | CHF 290'000 | CHF 284'940 | 410 |
| Verkaufsschulung (markt1) | CHF 95'000 | CHF 213'810 | 271 |
| Direktvertrieb (markt2) – nach markt1 | CHF 260'000 | CHF 1'011'171 | 237 |
| Transparenzbericht (ruf1) | CHF 120'000 | CHF 137'205 | 383 |
| Zertifizierte Lieferkette (ruf2) – nach ruf1 | CHF 330'000 | CHF 232'399 | 467 |
| Controlling (mod1) | CHF 85'000 | CHF 173'479 | 322 |
| Personalplanung (mod2) – nach mod1 | CHF 270'000 | CHF 415'404 | 361 |

### mittel, ab Tag 360, Spieler «verkauf» (Kasse CHF 2'029'882, Fabriken: kabel, motor)

| Verbesserung | Preis | Netto bis Tag 720 | wieder vorn ab Tag |
|---|---|---|---|
| Ladungsplanung (kette1) | CHF 70'000 | CHF 59'376 | 553 |
| Eigene Reederei (kette2) – nach kette1 | CHF 240'000 | CHF 108'848 | 610 |
| Erzader-Kartierung (geo1) | CHF 90'000 | CHF 79'835 | 495 |
| Tiefenbohrung (geo2) – nach geo1 | CHF 280'000 | CHF 134'072 | 594 |
| Sicherheitsprogramm (leute1) | CHF 80'000 | CHF 42'809 | 600 |
| Betriebliche Mitbestimmung (leute2) – nach leute1 | CHF 230'000 | CHF 105'477 | 603 |
| Prozesschemie (chem1) | CHF 110'000 | CHF 122'228 | 490 |
| Rückgewinnung aus Abraum (chem2) – nach chem1 | CHF 310'000 | CHF 161'042 | 591 |
| Fliessband-Feintuning (fab1) | CHF 100'000 | CHF 121'206 | 533 |
| Vorfertigung in Modulen (fab2) – nach fab1 | CHF 290'000 | CHF 68'374 | 639 |
| Verkaufsschulung (markt1) | CHF 95'000 | CHF 27'809 | 642 |
| Direktvertrieb (markt2) – nach markt1 | CHF 260'000 | CHF 638'959 | 474 |
| Transparenzbericht (ruf1) | CHF 120'000 | CHF 80'050 | 582 |
| Zertifizierte Lieferkette (ruf2) – nach ruf1 | CHF 330'000 | CHF 116'267 | 630 |
| Controlling (mod1) | CHF 85'000 | CHF 99'044 | 535 |
| Personalplanung (mod2) – nach mod1 | CHF 270'000 | CHF 229'005 | 561 |
