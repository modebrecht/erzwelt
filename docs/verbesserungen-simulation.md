# Verbesserungen: Was bringt jede bis zum Etappenende? (Simulation 9.12.2026)

Erzeugt mit `tools/autopilot/verbesserungen.mjs` (Methode im Kopf der Datei). Ausgangslage: vier echte
Spielstände aus Autopilot-Läufen ohne Verbesserungen (Code-Start GW4XR, Ladekabel und E-Bike-Motor),
an Tag 120 (Geschäft läuft an, Material knapp, Lager voll Motoren) und Tag 360 (Geschäft läuft, Lager leer,
Material liegt herum). Pro Verbesserung zwei Läufe mit demselben Zufall bis Tag 720, Ereignisse aus.
«Netto» = Kasse an Tag 720 mit minus ohne Verbesserung, der Preis ist schon abgezogen.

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
