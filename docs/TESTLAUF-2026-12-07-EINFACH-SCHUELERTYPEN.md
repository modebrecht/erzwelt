# Testlauf 7.12.2026: Einfach, langsamer und effizienter Schüler

Matty: «Konzentriere dich auf Einfach, das spielen die meisten. Spiel wie ein nicht so schneller Schüler und wie ein
effizienter Schüler, damit wir vergleichen können.»

## So gemessen
- Autopilot neu mit `--schueler langsam|effizient` und `--teil alles` (Steinzeit bis Ende der ersten Firma-Etappe).
  Er spielt in **echter Zeit**: nach jeder Handlung eine Denkpause, für jeden neuen Text eine Lesezeit.
- Annahmen (nicht gemessen, vor einer Testlektion prüfen):

| | langsam | effizient |
|---|---|---|
| Lesen | 90 Wörter/Min., höchstens 30 s pro Text | 180 Wörter/Min., höchstens 15 s |
| Pro Handlung | ~8 s | ~3 s |
| Notlage im Dorf (Wasser, Nahrung) | merkt es nach ~50 s | nach ~20 s |
| Holz fällen | erst wenn das Lager fast leer ist | vorausschauend |
| Fragen vor dem Zeitsprung | 35 % zuerst falsch | 10 % zuerst falsch |
| Wissen in der Firma | öffnet es nicht | löst alle Quiz und Kapitel |
| Engpass-Hinweis in der Firma | schaut alle ~25 s hin | alle ~8 s |
| Tempo in der Firma | Einführung 1×, danach 4× | gleich |

- Je **ein** Lauf pro Typ. Firma-Teil getrennt gemessen (Start wie nach dem Dorf: Einfach, CHF 1.295 Mio, Nebel),
  weil der erste Durchgang die Einführung auf 4× spielte (siehe unten).

## Dorf (Ziel pro Epoche 12–16 Minuten)

| Epoche | langsam | effizient |
|---|---|---|
| Steinzeit | 16.7 Min. | 10.4 Min. |
| Bronzezeit | 14.6 Min. | 10.3 Min. |
| Eisenzeit | 15.2 Min. | **5.9 Min.** |
| Industrialisierung | **19.2 Min.** | 12.2 Min. |
| **Dorf gesamt** | **65.7 Min.** | **38.8 Min.** |

- Langsam liegt fast überall im Zielband, nur die Industrialisierung ist zu lang. Effizient ist überall darunter,
  die **Eisenzeit ist mit 6 Minuten zu kurz**.
- **Hunger beim langsamen Kind:** Nahrung auf 0 in 25 % (Steinzeit), 33 % (Eisenzeit) und 28 % (Industrie) der
  Zeit, Wasser knapp in 15–17 % (Eisen, Industrie). Beim effizienten Kind höchstens 8 %.
  Darum dauern die Wachstums-Aufgaben am längsten: «auf 13 Leute wachsen» 4 Min., «auf 75 Leute wachsen» 7 Min.
- **Zeitsprünge kosten viel Zeit:** Abschluss + 3 Fragen + Zeitsprung-Karte dauern beim langsamen Kind
  5–6 Min. pro Epoche (zusammen rund 21 Min.), beim effizienten 2–2½ Min. Das Spiel steht dabei still.

## Firma (Einfach, Ziel: laufendes Geschäft 3 Mio)

| | langsam | effizient |
|---|---|---|
| Ergebnis | **CHF 0.06 Mio – verfehlt** | **CHF 3.88 Mio – erreicht** |
| Dauer (echte Zeit) | 17 Min. | 26 Min. (davon ~10 Min. Wissen) |
| erstes Ladekabel | Tag 127 | Tag 70 |
| Motorfabrik (2. Produkt) | Tag 322 | Tag 255 |
| Einnahmen / Löhne + Betrieb | 3.7 / 2.8 Mio | 8.5 / 3.7 Mio |
| Verbesserungen | 0 | 8 |

- **Langsam scheitert an 4×:** Wer nur alle ~25 s auf den Engpass-Hinweis schaut, verliert bei 4× jedes Mal
  rund 30 Spieltage. Quellen und Raffinerie werden zu langsam besetzt, die Kasse geht ins Minus, und dann darf man
  niemanden einstellen (Minus-Falle wie auf Mittel).
- **4× in der Einführung kostet ein Drittel der Etappe:** Im ersten Durchgang lief die Einführung auf 4×. Das
  effiziente Kind war erst an Tag 291 fertig (auf 1×: Tag 84), erstes Produkt an Tag 236. Ergebnis nur 2.06 Mio.
- Das Ziel von 3 Mio (heute von 1.5 Mio angehoben) stammt aus einem Autopiloten ohne Denkpausen (6.0 Mio).
  Mit Menschen-Tempo schafft es nur das effiziente Kind.

## Ganzes Spiel
- Effizient: Dorf 39 + Firma 26 = **rund 65 Minuten**. Langsam: Dorf 66 + Firma 17 = **rund 83 Minuten**.

## Offene Entscheide (Matty)
1. Firma auf Einfach für langsame Kinder: Spiel bei einem neuen Engpass automatisch auf 1× bremsen? Ziel senken?
2. 4× während der Einführung sperren oder bremsen?
3. Eisenzeit für schnelle Kinder zu kurz (6 Min.), Industrialisierung für langsame zu lang (19 Min.)?
4. Hunger beim langsamen Kind: früher warnen oder mehr Vorrat?

Rohdaten: `/tmp/ap/einfach-*.json` (nicht im Repo). Neu messen:
`node tools/autopilot/lauf.mjs --teil alles --stufe einfach --schueler langsam --minuten 112`.

## Umgesetzt (Matty, 7.12.2026 abends)
- **Erster Engpass:** grosse Karte (Dialog, Spiel steht). Sie erklärt, was ein Engpass ist, und zeigt das fehlende
  Material mit seinem Zeichen auf der Karte (z. B. Sn). Die Kette Quelle → Raffinerie → Fabrik → Markt markiert die
  Stelle, die bremst, mit Ort und «Hier hängt es». Darunter steht, wie man es löst. Knöpfe: «Ziel zeigen» (fährt hin
  und öffnet den Ort) und «Später».
- **Ab dem zweiten Engpass:** nur ein rotes «!» über den Karten-Knöpfen rechts (pulsiert, wenn neu). Antippen öffnet
  die grosse Karte wieder (ohne Grund-Erklärung). Die rote Marke am Ort öffnet sie ebenfalls.
- **Neuer Engpass bei 4×:** Spiel schaltet auf 1× (derselbe Engpass höchstens alle 60 Tage).
- **4× erst nach dem ersten Produkt:** Knopf grau, Antippen erklärt warum.
- Neues Feld im Spielstand: `engpassKarte`. Test `tests/e2e/engpass-karte.mjs` (CI).
  Angepasst: `geldhelfer`, `gameplay`, `intro-entdeckungen`, `transport-spieltempo`.
- Autopilot mit Schülertyp drückt nach einer Bremse erst wieder 4×, wenn er auf den Engpass reagiert hat.

### Nachmessung Firma (je ein Lauf, gleiche Annahmen wie oben)
| | vorher | nachher |
|---|---|---|
| langsam | 0.06 Mio, 17 Min. | **3.84 Mio – erreicht**, 22 Min. |
| effizient | 3.88 Mio, 26 Min. | **7.11 Mio**, 28 Min. |
- Langsam: kein Minus mehr, Einnahmen 8.1 statt 3.7 Mio. Die Bremse kostet ~5 Minuten echte Zeit.
- Effizient fast doppelt so viel wie das Ziel. Ob das Ziel auf Einfach so bleibt: erst nach weiteren Läufen entscheiden.

## Dorf umgesetzt (Matty: A, B, C, 7.12.2026 abends)
- **A:** Neue Aufgabe «Pflugschar aus Eisen» (4 Eisen) nach der Eisenaxt; Eisen-Ziel 12 statt 8. Die Pflugschar geht
  auch ohne Hakenpflug (der braucht das Rind vom Nachbardorf): `naechstesUpg` zeigt zuerst eine Verbesserung, die geht.
- **B:** Eisenzeit-Ziel 45 statt 35 Leute (es braucht 2 statt 1 neues Pfostenhaus). Damit es in der Industrie stimmt:
  Ziel 80 statt 75 (aus 5 Pfostenhäusern werden 78 Plätze, also wie vorher genau ein neues Arbeiterhaus).
  Code-Start Industrie (FB6RK) mit einem Haus mehr, Aufwand dort wie vorher (2 neue Häuser).
- **C:** Gelb bei Nahrung und Wasser, sobald der Vorrat beim jetzigen Verbrauch in weniger als 45 s leer wäre
  (`WERTE.warnS`), nicht erst unter 10. Vorher warnte Gelb bei 75 Leuten nur noch 2–3 s vorher.
- Autopilot (Dorf) reagiert jetzt auf die gelbe Marke (vorher erst bei fast leer). Test `tests/e2e/dorf-warnung.mjs` (CI).

### Nachmessung ganzes Spiel (je ein Lauf)
| Epoche | langsam vorher → nachher | effizient vorher → nachher |
|---|---|---|
| Steinzeit | 16.7 → 15.7 Min. | 10.4 → 8.7 Min. |
| Bronzezeit | 14.6 → 13.5 Min. | 10.3 → 9.8 Min. |
| Eisenzeit | 15.2 → 14.8 Min. | **5.9 → 9.6 Min.** |
| Industrialisierung | **19.2 → 12.3 Min.** | 12.2 → 9.9 Min. |
| Dorf gesamt | 65.7 → 56.3 Min. | 38.8 → 38.0 Min. |
| Hunger (Nahrung 0) | viele Minuten → 0.5 Min. | fast nie → nie |
| Firma Einfach | 1.76 Mio – verfehlt (Einzellauf vorher 3.84) | 5.37 Mio (Einzellauf vorher 7.11) |
- Langsam: alle Epochen jetzt im Zielband 12–16 Min. Effizient: alle Epochen gleichmässig 9–10 Min.
- Firma langsam schwankt stark (3.84 / 1.76 Mio). Im zweiten Lauf: erstes Produkt Tag 127, Motor Tag 290, ab Tag 450
  verkauft der Markt nicht mehr alles (mehr als 39 Kabel pro Tag kauft niemand). Vor einem Entscheid zum Ziel mehr Läufe.

### Firma langsam, Streuung (8.12.2026, 6 Läufe, Start wie nach dem Dorf)
| Lauf | Ergebnis | erstes Kabel | Hinweis 2. Produkt | Motorfabrik | Einnahmen |
|---|---|---|---|---|---|
| 1 | 1.76 Mio | Tag 127 | Tag 247 | Tag 290 | 5.9 Mio |
| 2 | 2.58 Mio | Tag 125 | Tag 250 | Tag 272 | 6.2 Mio |
| 3 | 2.87 Mio | Tag 128 | Tag 262 | Tag 288 | 7.0 Mio |
| 4 | 3.59 Mio | Tag 124 | Tag 286 | Tag 318 | 7.6 Mio |
| 5 | 3.84 Mio | Tag 122 | Tag 244 | Tag 280 | 8.1 Mio |
| 6 | 4.02 Mio | Tag 123 | Tag 281 | Tag 304 | 8.1 Mio |
- Median ≈ 3.2 Mio; 3 von 6 erreichen das Ziel 3 Mio, alle über 1.5 Mio. Effizient: 5.37 / 7.11 Mio.
- Der Ablauf ist in allen Läufen fast gleich (erstes Produkt Tag ~125, Motor Tag 270–320). Die Streuung kommt vom
  Ausbau gegen Ende (Raffinerie und Katanga voll) und von Zufallsereignissen.
- Idee Matty (8.12.): Medaillen statt eines Ziels. Vorschlag nach diesen Daten auf Einfach: Bronze ab 1.5 Mio,
  Silber ab 3 Mio, Gold ab 5 Mio (langsam: Bronze/Silber, effizient: Gold). Entscheid offen.

## Medaillen (Matty, 8.12.2026)
Bronze = Etappenziel erreicht, dazu Silber und Gold. Jede Medaille braucht auch Ruf 60. Schwellen: `MEDAILLEN` im Kern.
Anzeige: Zielseite (Leiste bis Gold mit Strichen, drei Medaillen, «Bis Silber fehlen noch …»), Abschluss-Fenster
(grosse Medaille, Schwellen, «Bis Gold fehlten dir noch …»), PDF-Zertifikat (Medaille gross im Kopf, Name der
Medaille, «Etappenziel erreicht», darunter die Schwellen).
Spielstand: `S.ende.medaille` (optional). Test `tests/e2e/medaillen.mjs` (CI).

- **Einfach** (laufendes Geschäft, Matty): Bronze 1.5, Silber 3, Gold 5 Mio.
- **Mittel und Schwer** (Etappengewinn mit Investitionen; Matty: «schau, was zahlenmässig Sinn macht»):
  Bronze 1, Silber 2, Gold 3 Mio. Gold ist das bisherige Ziel. Messung je Firma-Etappe, Start wie nach dem Dorf:

| | langsam | effizient |
|---|---|---|
| Mittel | 0.15 / 0.38 Mio → keine | 2.61 / 2.86 Mio → Silber |
| Schwer | 0.24 / 0.49 Mio → keine | 1.51 / 1.44 Mio → Bronze |

- Das bisherige Ziel 3 Mio auf Mittel schaffte auch das effiziente Kind nie. Damit war Schwer (frei erst nach Mittel)
  praktisch gesperrt. Jetzt reicht Bronze auf Mittel (1 Mio) zum Freischalten.
- Langsame Kinder holen auf Mittel und Schwer keine Medaille: Für sie ist Einfach gedacht (dort sicher Bronze).
- Laufendes Geschäft zum Vergleich (ohne Investitionen): Mittel langsam 2.1–2.3, effizient 5.0–5.2 Mio.
