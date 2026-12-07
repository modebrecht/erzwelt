# Testlauf Mittel, 6.12.2026

Zwei Durchläufe auf **Mittel**, Start per Code GW4XR (Gegenwart), je eine Etappe (720 Tage), Autopilot.
Ziel Mittel: Etappengewinn CHF 3'000'000, Ruf 60.

| | A: ohne Wissen (Handy 412×915) | B: alles (PC 1280×720) |
|---|---|---|
| Wissen | nichts gelesen, kein Quiz, keine Verbesserung | 8 Quizfragen richtig, 12 Kapitel, 16 Verbesserungen, Produktentwicklung (Experte) Kabel und Motor bis Stufe 5 |
| 2. Produkt (E-Bike-Motor) | ab Tag 64 | erst ab Tag 329 (Geld ging zuerst in Wissen) |
| Etappengewinn | **CHF 2'868'677** – verfehlt (knapp) | **CHF 4'583'289** – erreicht |
| Kasse Ende | CHF 4.12 Mio | CHF 6.19 Mio |
| Ruf | 70 | 83 |
| Unfälle | 3 (Katanga, Boké, Bangka) | 2 |

Erster Versuch (Autopilot baute wegen eines Fehlers kein 2. Produkt, nur Ladekabel):
A CHF 776'954, B CHF 1'719'973 – beide weit unter dem Ziel.

## Beobachtungen
- **Wissen lohnt sich deutlich:** +1.7 Mio trotz 265 Tagen späterem Motor. Ohne Wissen reicht es auf Mittel knapp nicht. Das passt zu Mittel.
- **Ein Produkt reicht auf Mittel nie.** Der Hinweis «Wachsen mit einem neuen Produkt» ist darum wichtig.
- **Start per Code ohne Nebel:** Mit GW4XR gibt es kein `S.nebel`, die ganze Karte ist offen, keine Expeditionen. Nach dem Dorf gibt es Nebel. Offen: Absicht?
- Produktentwicklung: Experte kostete CHF 376'800 Lohn, Kabel und Motor je +20 % Preis.
- Viele Verbesserungen zeigen «Bringt dir jetzt kaum etwas» (Geologie, Chemie, Fabrik, Leute) – wer alles kauft, zahlt dafür, gewinnt aber trotzdem.
- Hinweis «Zu viele Leute im Verkauf» stand im Lauf B von Tag 110 bis über Tag 250 (Autopilot reagiert nicht darauf).
- UI: Eingeklappte Karte zeigte «Wissen ansehen» als breiten Balken → behoben (rechts in der Zeile).

## Nachtrag: Einfach ohne Wissen (tools/autopilot, mit Nebel und Expeditionen)
- Laufendes Geschäft CHF 2'598'154 bei Ziel CHF 1'000'000 – Ziel 2.6-fach erreicht, ohne eine Verbesserung.
- Offen: Ziel Einfach höher (z. B. 1.5 Mio)? Und: Schwer hat ein tieferes Ziel (2 Mio) als Mittel (3 Mio) – Absicht?

## Nachtrag 7.12.2026: Mittel mit Nebel beim Code-Start
- Autopilot (Mittel, volles Wissen, PC und Handy): Etappengewinn **−1.3 bis −1.4 Mio**, Ziel 3 Mio klar verfehlt. Der Stand vom 6.12. nachmittags zeigt dasselbe (−1.30 Mio) – keine Verschlechterung durch die Arbeiten vom 6./7.12. Die +4.6 Mio oben stammen von vor dem Nebel beim Code-Start.
- Geld-Bilanz eines Laufs (neu im Autopiloten): Einnahmen 3.71 Mio, Löhne + Betrieb 3.53 Mio → laufendes Geschäft nur +0.18 Mio in 24 Monaten; dazu 1.58 Mio Investitionen (Quellen, Raffinerie, Fabrik, 4 Verbesserungen, Expeditionen).
- Grund: Mit nur dem Ladekabel trägt sich die Firma knapp. Das 2. Produkt (E-Bike-Motor) braucht Nordamerika (35'000), Mountain Pass (380'000) und die Motorfabrik (90'000). So viel Geld sammelt sich mit dem Kabel nie an.
- Autopilot-Fehler behoben: Er erkundete Nordamerika erst ab CHF 700'000 Kasse (Summe aller drei Schritte) → kam mit Nebel nie zum 2. Produkt. Jetzt ab Reisekosten + 60'000. Das allein reicht aber nicht (Mountain Pass bleibt unerreichbar).
- Einfach ohne Wissen heute: 2.0 Mio laufendes Geschäft (Ziel 1.5 Mio) – erreicht.
- **Entscheid offen (Balance):** Mittel mit Nebel ist für den Autopiloten nicht zu schaffen. Ob eine Klasse das schafft, ist unklar – siehe Antwort an Matty.

### Ursache gefunden (7.12.2026, Autopilot mit `--startgeld` und `--offen`)
| Lauf (Mittel) | Raffinerie | Etappengewinn |
|---|---|---|
| wie heute, ohne Wissen | Pori (Finnland) | −1.08 Mio |
| +1 Mio Startgeld, ohne Wissen | Pori | +0.68 Mio |
| +500'000, volles Wissen | Pori | +1.66 Mio |
| **Asien schon erkundet, kein Zusatzgeld, ohne Wissen** | **China** | **+2.65 Mio** |
| Asien schon erkundet, volles Wissen | China | +1.68 Mio |
- Die Einführung schlägt die **günstigste sichtbare** Raffinerie vor. Mit Nebel ist China verdeckt → Pori: Bau 390'000 statt 180'000, Lohn 3'900 statt 950, Kapazität 725 statt 1'200. Wer der Einführung folgt, zahlt jeden Monat viel mehr Lohn – das frisst den Gewinn.
- Startgeld allein hilft wenig. Mit Asien offen stimmt die Balance wieder (2.65 Mio ≈ 2.87 Mio vor dem Nebel).
- Nebenbefund: «volles Wissen» liegt unter «ohne Wissen» – Verbesserungen kosten auf Mittel mehr, als sie in einer Etappe bringen (vgl. «Bringt dir jetzt kaum etwas»). Die 4.58 Mio vor dem Nebel kamen mit Produktentwicklung (Modus `max`).
- Entscheid offen: Wie kommt man mit Nebel zur Raffinerie in China? (Vorschlag an Matty)

### Umgesetzt (Matty: «Einführung: Asien erkunden»)
- Neuer Schritt in der Einführung vor der Raffinerie: «Raffinerie in Asien suchen». Steht die günstigste Raffinerie unter Nebel, zeigt die Aufgabe dorthin, vergleicht Bau und Lohn mit Europa (Guangzhou CHF 180'000 / 950 vs. Pori 390'000 / 3'900) und schickt ein Schiff los. «Ziel zeigen» öffnet die Expedition, der Asien-Chip blinkt. Danach schlägt sie die Raffinerie in China vor; die Kabelfabrik folgt dorthin.
- Ohne Nebel (oder wenn schon eine Raffinerie steht) wird der Schritt übersprungen. Einführung Version 5; alte Spielstände (13 Schritte) werden übernommen.
- Autopilot nach der Änderung, Mittel, ohne Zusatzgeld: **ohne Wissen +1.68 Mio** (vorher −1.08), **volles Wissen +2.16 Mio** (vorher −1.40). Ziel 3 Mio noch nicht erreicht.
- Test `tests/e2e/einfuehrung-asien.mjs` (CI).

### Startzuschlag beim Code-Start (Matty: «Y», 7.12.2026)
- Start per Code GW4XR: Mittel und Schwer +CHF 300'000 Startkapital (`CODE_STARTZUSCHLAG`), Einfach ohne Zuschlag. Grund: Wer per Code startet, bekommt keinen Bronze-Hort aus dem Dorf und muss trotzdem Expeditionen bezahlen. Das Zertifikat zeigt das tatsächliche Startkapital (`S.startkapital`).
- Autopilot danach (Raffinerie in China durch die Einführung):
  | Lauf | Etappenergebnis | Ziel |
  |---|---|---|
  | Mittel ohne Wissen | 2.12 Mio – verfehlt | 3 Mio |
  | Mittel volles Wissen | **4.41 Mio – erreicht** | 3 Mio |
  | Einfach ohne Wissen | 6.03 Mio (laufendes Geschäft) | 1.5 Mio |
- Mittel passt wieder (ohne Wissen knapp verfehlt, mit Wissen erreicht – wie vor dem Nebel: 2.87 / 4.58 Mio).
- **Einfach ist mit der Raffinerie in China viel zu leicht** (6 Mio bei Ziel 1.5 Mio, vorher mit Pori 2.0 Mio). Entscheid offen: Ziel Einfach anheben. Schwer noch nicht gemessen.

### Einfach-Ziel und Schwer (7.12.2026)
- Etappenziel Einfach jetzt **CHF 3 Mio** (vorher 1.5 Mio; Autopilot ohne Wissen 6.03 Mio).
- Schwer (Verkauf 70 %, Ziel 2 Mio, +300'000 beim Code-Start), Autopilot mit Raffinerie in China:
  | Lauf | Ergebnis |
  |---|---|
  | ohne Wissen | −0.51 Mio (Einnahmen 6.88 Mio, Löhne + Betrieb 4.96 Mio, Investitionen 2.43 Mio) |
  | volles Wissen | Kasse −0.9 Mio an Tag 271 – pleite (Verbesserungen gekauft, obwohl die Firma Verlust machte) |
- Schwer ist erst nach geschafftem Mittel frei. Der Autopilot spielt nicht optimal (kauft Wissen trotz Verlust, besetzt Quellen voll). Entscheid offen.

### Schwer = Mittel mit 10 % weniger Erlös (Matty, 7.12.2026)
- Firma: Verkauf 90 % (vorher 70 %), Ziel 3 Mio (vorher 2 Mio), Quiz-Rabatt 50 % (vorher 30 %), Startzuschlag wie Mittel.
- Dorf: alle Werte wie Mittel, nur Bauwerke kosten 10 % mehr Holz (Hütte 33 statt 30, Brücke 33). Eine Stelle in `siedlung.js` (WERTE.kosten je Stufe), Test `tests/e2e/dorf-schwer.mjs`.
- Autopilot Firma, alle Stufen nach den Änderungen vom 7.12.:
  | Stufe | ohne Wissen | volles Wissen | Ziel |
  |---|---|---|---|
  | Einfach | 6.03 Mio (laufendes Geschäft) | – | 3 Mio |
  | Mittel | 2.12 Mio | **4.41 Mio** | 3 Mio |
  | Schwer | 1.88 Mio | 2.84 Mio | 3 Mio |
- Schwer verfehlt mit vollem Wissen knapp – wer dort Produktentwicklung und Verbesserungen gezielt nutzt, sollte es schaffen. Mittel und Schwer bleiben unterscheidbar.

### Dorf → Firma auf Mittel (7.12.2026, abends)
Wer übers Dorf kommt, startet mit CHF 1.25 Mio + Hortfund (0–100'000), per Code mit 1.55 Mio. Nachgestellt mit
`--startgeld -250000` (Hort 50'000) und `-300000` (kein Hort), Mittel, Raffinerie in China durch die Einführung.

| Start | ohne Wissen | volles Wissen |
|---|---|---|
| Code (1.55 Mio) | 2.09 / 2.80 Mio, nie im Minus | 4.41 Mio (Lauf von früher) |
| Dorf mit Hort 50'000 (1.30 Mio) | **3.95 / −1.88 Mio** | 3.80 Mio |
| Dorf ohne Hort (1.25 Mio) | **−1.24 / −1.59 Mio** | 3.63 Mio |

- Ohne Wissen fallen 3 von 4 Dorf-Läufen in eine **Minus-Falle**: Nach dem Bau von Mountain Pass und Motorfabrik
  (Tag 76–98) rutscht die Kasse unter null. Mit Kasse ≤ 0 lässt sich niemand neu einstellen (Regler, Verkauf).
  Quellen und Verkauf bleiben zu schwach besetzt, das Lager läuft voll, Einnahmen nur ~4 Mio statt ~10 Mio.
- Der Engpass-Hinweis «Nimm Leute aus X weg» sagt nicht, wie viele. Der Autopilot halbiert die Quelle (zu viel);
  ein Kind weiss es auch nicht. Das verstärkt die Falle (vgl. Punkt 4, Autopilot klüger machen).
- Mit vollem Wissen kein Minus (Quiz-Rabatte geben Luft): beide Dorf-Läufe erreichen das Ziel.
- Mit den 300'000 vom Code-Start kam der Autopilot in beiden Läufen nie ins Minus.
- Fazit: Dorf-Kinder starten 200'000–300'000 schlechter als Code-Kinder, obwohl sie mehr gespielt haben.
  Ohne Wissen landen sie oft in der Minus-Falle. **Entscheid offen (Matty).**
- Übergang Dorf → Firma geprüft: Nebel wie beim Code-Start, Einführung schickt zuerst nach Asien
  (`tests/e2e/dorf-firma-asien.mjs`, CI).

### Umgesetzt (Matty: «Y», 7.12.2026)
- Startzuschlag jetzt auch nach dem Dorf: Mittel und Schwer +CHF 300'000 beim Zeitsprung in die Gegenwart
  (`siedlung.js` → `beenden()`), der Hortfund kommt obendrauf. Einfach ohne Zuschlag. Startkapital im Zertifikat
  1.55 Mio. Damit starten Dorf-Kinder gleich gut oder besser als Code-Kinder (Code-Start: 2.1 / 2.8 Mio ohne Wissen,
  nie im Minus).
- Test `tests/e2e/dorf-firma-asien.mjs` prüft Hort + Zuschlag.
- Offen: Minus-Falle selbst (Hinweis «Nimm Leute aus X weg» ohne Anzahl), siehe Übergabe Punkt 4.
