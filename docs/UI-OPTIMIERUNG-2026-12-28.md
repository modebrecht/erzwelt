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
