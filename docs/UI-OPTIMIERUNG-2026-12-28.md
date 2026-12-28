# Premium-Oberflächenprüfung – 28.12.2026

## Ergebnis

106 verschiedene gerenderte Menü-, Untermenü- und Fensterzustände × 4 Bildschirmkonfigurationen = **424 Prüfungen**, ohne horizontales Überlaufen der geprüften Bedienelemente und ohne aktive HTML-Tabellen. Alle Prüfungen verwenden die tatsächliche Standalone-Oberfläche; die umfangreichen Spielzustände stammen aus isolierten Test-Spielständen, nicht aus einem echten Spielstand.

| Bildschirm | Schrift | geprüfte Ansichten | horizontale Überläufe |
|---|---:|---:|---:|
| 320 × 700 | 106 % | 106 | 0 |
| 390 × 844 | 106 % | 106 | 0 |
| 1280 × 800 | 106 % | 106 | 0 |
| 360 × 800 | 175 % | 106 | 0 |

## Bereiche

- Einstieg, Spielstandverwaltung, Audio, Einstellungen, Schwierigkeitswahl und Dorfname.
- Markt mit weiteren Produkten, Team, Ziel, Monatsübersicht, Karte/Ansicht, Meldungsverlauf; Rohstoffquellen, Raffinerien, Fabriken jeweils bestehend und noch nicht gebaut; Produktlinien-Katalog, drei Entscheidungsereignisse.
- Acht Wissensfelder mit aufklappbaren Details, vier Reiter (Wissen, Geschichte, Tiere, Produktentwicklung), alle zwölf Geschichtskapitel.
- Vier Dorfe­pochen, Bauauswahl, Aufgabenfenster, 25 Gebäudetypen, Ressourcenhinweise und Verlauf, zwölf Epochenfragen und vier Zeitwechsel-Fenster.

## Korrekturen

- Marktprodukte und Rohstofflager erscheinen als einheitliche Karten mit lesbaren Kennzahlen (Produktion/Tag, Nachfrage/Tag, Lager, Preis/Stück; Material, Quelle, Bestand). Werte und Markierung eines Produktionsengpasses bleiben unverändert. Leere Rohstoffe werden weiterhin zusammengefasst.
- Wissensdetails zu Förderländern, Monatslöhnen, Regeln und Formeln nutzen Karten bzw. kompakte Zeilen statt Tabellen. Lange Detailblöcke bleiben aufklappbar.
- Neue Produktlinien, weitere Marktprodukte und Forschungslisten behalten ihren Zustand beim automatischen Neuzeichnen.
- Drei Wissensreiter sind gleich breit; Audioauswahl reagiert auf verfügbare Breite und eingestellte Schriftgrösse.
- Wissens-, Geschichts-, Einstellungs- und Monatsfenster haben einen festen Kopf mit Titel und Schliesskreuz; nur der Inhalt scrollt. Dorf- und Firmenverlauf verwenden ein gleichartig rotes Schliesskreuz.
- Zu lange Wörter, Geldwerte, Dialog- und Baukarten passen sich an kleine Bildschirme und grosse Schrift an. Die horizontale Bauauswahl bleibt als bewusstes Kartenkarussell erhalten; Inhalte einzelner Karten werden nicht abgeschnitten.

Spielbalance, Buchungen, Datenmodell, Inhalte der Lernaufgaben und bestehende Spielstände bleiben unverändert. Das separate PDF-Layout ist nicht Bestandteil dieser UI-Umstellung.

## Reproduktion

`PREMIUM_WIDE=1 PREMIUM_SCREENSHOT_DIR=artifacts/premium-ui node tests/e2e/premium-ui-audit.mjs`

Der Test prüft die sichtbaren Oberflächen auf Überläufe, aktive HTML-Tabellen, JavaScript-Fehler, gleich breite Wissensreiter, erhaltene Aufklappzustände und ein beim Scrollen feststehendes Schliesskreuz. Für Chromium aus einer lokalen Installation kann `CHROMIUM_PATH` gesetzt werden; `ERZWELT_URL` erlaubt einen alternativen Standalone-Pfad.

## Zweiter Durchgang

Der erste GitHub-CI-Lauf auf Chromium aus Playwright 1.55 fand trotz lokal grüner 424 Prüfungen zwei Überläufe in der Lohnstufen-Karte auf 320 px (Katanga und Bisie; 16 bzw. 7 px). Die alte feste 10,5-px-Schrift und das Verbot von Zeilenumbrüchen waren dafür verantwortlich. Auf schmalen Karten stehen die Lohnstufen jetzt untereinander mit Symbol und Name links sowie Kosten und Förderung rechts. Auf breiten Karten bleiben sie gleich breit nebeneinander. Die Schriftgrösse folgt der Benutzereinstellung.

Die erweiterte Prüfung ergänzt Tablet-Hochformat und einen 320-px-Bildschirm mit 175 % Schriftgrösse. Bei diesem Extremtest wurden sieben weitere Überläufe gefunden (Markt normal/aufgeklappt, Meldungsverlauf/Eintrag, Dorfname, Lagerfeuer, Wechsel zur Industrialisierung). Markt-Kennzahlen und Figuren passen sich an; Verlaufsüberschrift, Meldungen, Dorfnamen, Lagerfeuer-Checkliste und Epochenkarte dürfen bei Bedarf umbrechen. Die Kartenbreiten sind begrenzt, ohne Text auszublenden.

Zusätzlich werden 17 weitere Unterelement-Typen auf Überlauf geprüft, darunter Buttons, Lohnvorschauen, Kennzahlenraster und Reiter. Der teuerste verfügbare Rohstoffstandort wird mit voller Belegschaft und allen drei Lohnstufen geprüft; der Klick muss tatsächlich die jeweilige Lohnstufe wählen. Die Prüfung setzt die Schriftgrösse nun schon auf dem Startmenü. Keine Spielregeln wurden geändert.

**Lokales Ergebnis des zweiten Durchgangs:** 110 Ansichten × 6 Bildschirmkonfigurationen = 660/660 bestanden, keine horizontalen Überläufe und keine aktiven HTML-Tabellen. Zudem vollständiger Gameplay-E2E, kompakte Produktionskarten, Einnahmen-E2E, Zertifikat/Abrechnungs-Unit und Standalone-Build bestanden. GitHub-CI bestätigt die Änderungen separat.

## Freier Lohnregler

Die drei Lohnknöpfe wurden durch einen Regler mit 23 Werten (70–180 %, Schrittweite 5 Prozentpunkte) ersetzt. Bestehende Lohnstufen 0/1/2 werden unverändert als 70/100/145 % interpretiert; neue Spielstände halten den gewählten Prozentwert fest. Die Lohnkosten im Standortfenster, Personalregler, Team und Abrechnung werden aus derselben Berechnung ermittelt. Zufriedenheit nähert sich dem Ziel pro Tag; die bisherigen Anker 22/56/86 bleiben erhalten, 180 % hat Ziel 95. Höhere Löhne bringen ab 145 % zunehmend weniger zusätzliche Zufriedenheit. Beim Ziehen ist die Vorschau unverbindlich; beim Loslassen wird übernommen. Die Wissensaufgabe wird nur bei einer wirklichen Änderung angerechnet. Bei bereits 180 % wird eine weitere Lohnerhöhung als Streik-Option nicht angeboten.

Die Bronze-CI-Prüfung hatte unabhängig davon einen Timing-Fehler: Zwischen dem Setzen vollständiger Zutaten und dem Lesen der Anzeige konnte ein Produktionsframe die Zutaten bereits aufbrauchen. Der Test prüft das unmittelbar gerenderte Ergebnis im selben Browser-Aufruf, ohne Spielregeln anzupassen.

**Lokal geprüft:** 23/23 Lohnwerte, tatsächliches Ziehen mit der Maus ohne Neuzeichnen, Tastatur, Vorschau und Übernahme, Kostenberechnung pro Tag, alte Spielstände und Importvalidierung, Streikgrenze, Wissensaufgabe und vier Layouts. Komplettes Gameplay, Wechseltest ohne Gratis-Zufriedenheit, Bronze-Fortschritt in 2D/3D, PDF-Unit und Build grün. Erweiterte Premium-Matrix: 111 Ansichten × 6 = 666/666 ohne horizontale Überläufe oder Tabellen.

## Bronzezeit: Übersicht und Planung

- Die Aufgabe zeigt die noch offenen Pflichtausgaben für Axt und ersten Barren, den vorhandenen Vorrat sowie die Anzahl Güsse und fehlende Mengen. 35 Bronze Bedarf bedeutet ohne Vorrat vier Güsse (40 Bronze, 36 Kupfer, vier Zinn). Anzahl Lieferungen berücksichtigt Zinnvorrat, bereits angekommenen Händler und Wagen-Upgrade; nach der Axt bleibt die Planung bis zum Barren sichtbar.
- Der Handelsdialog zeigt bei Annahme und Gegenangebot den verbleibenden Vorrat (bzw. Franken in der Industrie). Unter der bisherigen 15er-Nahrungsreserve erscheint eine Warnung, jedoch keine zusätzliche Sperre. Der Restwert aktualisiert sich ohne Ersetzen der Handelsbuttons.
- Falls ein Arbeitsplatz in der Bronzekette unbesetzt ist, zeigen kompakte Chips die tatsächlichen Beschäftigten je Gebäudetyp. Antippen eines roten Chips wählt das konkrete unbesetzte Gebäude. Ein Hinweis unterscheidet freigehaltene Holzarbeiter, freie Wohnplätze und fehlende Häuser.
- Keine Änderung an Baukosten, Produktionsraten, Händlerpreisen oder Aufgabenbedingungen.

Tests: `tests/e2e/dorf-bronze-plan.mjs` prüft Ziele und Lieferungen, tatsächliche Annahme/Gegenangebot und Restvorrat, fehlenden Vorrat, Warnung ohne Sperre, stabil bleibende Buttons, Personalauswahl und 320/390/1280 px inklusive 175 % Schrift. Bestehende kompakte Produktionskarten und Bronze-Fortschritt (2D/3D) zusätzlich geprüft. Standalone-Build und PDF-Unit bestanden.

### Eisenzeit – Produktionsübersicht, Holzreserve und Personal
- Der Hinweis zeigt die noch erforderliche Eisenmenge aus kumulativem Sammelziel und aktuellem Werkzeugbedarf. 12 Eisen (12 Bohnerz, 24 Holzkohle, 48 Holz) enthalten die fünf für die Eisenaxt und vier für die Pflugschar; vorhandene Bestände und erledigte Aufgaben werden berücksichtigt. Keine doppelte Addition der Kosten.
- Bei fehlendem Brennstoff wird die bestehende Reserve von 25 Holz erklärt; Anzeige des fehlenden Holzes für eine ganze Holzkohle. Unbesetzte Erzgruben, Köhlereien, Rennöfen und Schmieden sind antippbar (direkte Gebäudeauswahl), ohne doppelte Warnzeile.
- Keine Änderung an Rezepten, Produktion, Personalverteilung oder Spielbalance.
- `dorf-eisen-plan.mjs`: echte Aufgaben, Rohstoffbestände, Werkzeugkauf, Reserve, Personalnavigation sowie 320/390/1280 px und 175 % Schriftgrösse; Vorher-/Nachher-Bilder mit identischen Testzuständen.

### Industrialisierung – Kraft, Kontor und Firmenstart
- Kraftanzeige erklärt, für wie viele gebaute Spinnereien Wasser und Dampf ausreichen (unabhängig von Rohstoff- und Personalengpässen).
- Kontor: kompakte Übersicht der echten automatischen Verkaufs-/Kaufregeln, Personalstatus sowie Baumwollreserve. Baumwolle bleibt ein manueller Händlerkauf; kein geändertes Kaufverhalten. Kopfzeile verhindert Überschneidung mit Schliessen-Knopf.
- Übergang zur Firma: nachvollziehbare Aufschlüsselung von Grundkapital, Schwierigkeitszuschlag und gedeckeltem Hortfund. Vorschau und tatsächliche Gutschrift nutzen dieselben Beträge; Dorf-Franken bleiben zurück.
- `dorf-industrie-kontor.mjs`: Kraft im Sommer/Winter, tatsächlicher Kontor-Handel sowie Firmenübergang, vier Bildschirmgrössen (inkl. 175 % Schrift); echte Vorher-/Nachher-Bilder. Bestehende 2D-/3D-Industrie- und Kompaktprüfungen bestanden.

## Firmenstart: Kaufentscheidungen und Expedition

- Rohstoffquelle, Raffinerie, Fabrik und Expedition zeigen vor dem Kauf die verbleibende Kasse oder den fehlenden Betrag. Fehlbeträge werden bei Frankenbruchteilen aufgerundet.
- Raffinerien zeigen die tatsächlich verrechneten Fixkosten (Einfach: CHF 4'500 statt bisher angezeigten CHF 9'000). Fabrikangebote zeigen die monatlichen Fixkosten ohne Personal ab Baubeginn. Beide verwenden dieselben Schwierigkeits- und Verbesserungsfaktoren wie die Monatsabrechnung.
- Die Asien-Aufgabe vergleicht Reise plus Bau mit dem günstigsten bereits sichtbaren Raffineriestandort und die Lohnsumme für die fünf vorgesehenen Personen. Guangzhou: CHF 260'000 inkl. Reise, CHF 4'750 Löhne/Monat; Pori: CHF 390'000, CHF 19'500. Bei bereits erkundetem Südamerika kann der Vergleich stattdessen Antofagasta anzeigen.
- Die Expedition nutzt den einheitlichen Fenstertitel samt separatem X und scrollbarem Inhalt. Lernfeedback verdeckt das Fenster nicht mehr.
- Lokal geprüft: vier Bildschirmkonfigurationen (320 px mit 175 % Schrift eingeschlossen), echte Käufe und Abzüge, fehlendes Geld, alle drei Schwierigkeitsgrade und Kostenrabatte, Asien-Tutorial sowie Dorf-Firmen-Übergang. Keine Änderungen an Preisen, Produktion, Handel oder Spielregeln.
