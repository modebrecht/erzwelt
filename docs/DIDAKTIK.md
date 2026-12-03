# Didaktik-Prüfung

Start: «continue didactic». Nach jedem Durchgang Haken + Log.
Weitere Listen: [EINHEITLICH.md](EINHEITLICH.md) (Abzeichen, Sprache), [UI-OPTIMIERUNG.md](UI-OPTIMIERUNG.md), [TEXTE-PRUEFUNG.md](TEXTE-PRUEFUNG.md).

## A. Heikle Wörter
- [x] Alle Texte in texte.de.js (Details und Begründungen: TEXTE-PRUEFUNG.md)
- [x] Texte im Code, Namen, Fehlermeldungen (nach dem Verschieben erneut geprüft)

## B. Texte
- [ ] Siedlung: Sinn und Fakten
- [ ] Siedlung: KI-Sprache, Sek-B-Niveau
- [ ] Hauptspiel: Sinn und Fakten
- [ ] Hauptspiel: KI-Sprache, Sek-B-Niveau
- [x] Texte aus dem Code in die Textdatei (Build-Sperre in scripts/build-standalone.mjs)
- [ ] Laufzeit-Ersetzungen auflösen: kurztexte.js und sek-b-klarheit.js tauschen Texte erst im Browser aus. Besser die Originaltexte in texte.de.js direkt kürzen und die Ersetzungen löschen, dann steht in der Textdatei, was man wirklich sieht.

## C. UI
- [ ] Siedlung hochkant/quer (Stand: UI-OPTIMIERUNG.md, Punkte 5–13 offen)
- [ ] Hauptspiel hochkant/quer

## D. Systeme und Berechnungen
- [ ] Zahlen in Texten = Werte im Code
- [ ] Sackgassen, Brüche beim Zeitalterwechsel, Ausnutzbares (behoben: Holzfäller ohne Wald, Fisch nach Bronzezeit)
- [ ] Regeln einheitlich (Arbeit braucht Person usw.; Reuse ohne Person, aber nur durch Leeren)

## E. Aktionen
| Aktion | Lernziel | Feedback | rückgängig/Bestätigung | Fehlbedienung | ausnutzbar | ok? |
|---|---|---|---|---|---|---|

## F. Gesamtablauf
- [ ] Erste 5 Minuten
- [ ] Jeder Zeitalterwechsel

## Log

### 2026-12-03 · Durchgang 1 · A und B (Texte im Code)
- A: «Sie kommen sofort», «Glied» (2× in texte.de.js, 1× im Code gefunden), «Nüsse» umformuliert. Sachliche Lehrplaninhalte (Sklaverei, Kinderarbeit, Quecksilber, Kriege) bewusst gelassen.
- B: 141 Texte aus 18 Dateien nach texte.de.js verschoben (scripts/texte_migration.py, erkennt jetzt auch Sätze mit Punkt ohne Umlaut; verschachtelte Texte von Hand). Bild-Beschreibungen der Firma-Intro einzeln, SVG-Code bleibt im Code.
- Build bricht ab, wenn ein deutscher Satz direkt im Code steht. Ausnahmen: karteninfo-daten.js, karten-tiere.js (Daten) und Vergleiche (===, startsWith, includes).
- Vergleiche auf Anzeigetexte holen den Text jetzt über textVon («Wähle die Schwierigkeit», «Wissen freigeschaltet», «Tutorial geschafft –»).
- Alle 13 E2E-Tests grün (gameplay: nur externe Schrift nicht ladbar, Umgebung).
- Offen: Laufzeit-Ersetzungen (kurztexte.js, sek-b-klarheit.js), danach B Siedlung: Sinn und Fakten.
