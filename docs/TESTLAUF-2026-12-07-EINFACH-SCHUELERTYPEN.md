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
