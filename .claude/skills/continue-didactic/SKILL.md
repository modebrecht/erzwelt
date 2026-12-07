---
name: "continue-didactic"
description: "Use when the user says \"continue didactic\" in a learning game (e.g. Erzwelt): a time-boxed didactic pass over words, texts, UI, systems, calculations and every user action, tracked in docs/DIDAKTIK.md."
---

# continue-didactic

Ein Durchgang von etwa einer Stunde, der ein Lernspiel für eine Sek-Klasse (Sek B, 8.–9. Klasse, LP21) didaktisch prüft und kleine Mängel direkt behebt. Der Fortschritt steht in `docs/DIDAKTIK.md`, damit jeder neue Durchgang dort weitermacht, wo der letzte aufgehört hat.

## Start

1. Repo holen (bei Erzwelt `modebrecht/erzwelt`), `git pull`. Direkt auf `main` arbeiten, keine Zusatz-Branches.
2. `docs/DIDAKTIK.md` lesen. Falls es fehlt: aus der Vorlage unten anlegen.
3. Auch die anderen Listen in `docs/` lesen (z. B. `EINHEITLICH.md`, `UI-OPTIMIERUNG.md`, `TEXTE-PRUEFUNG.md`). Nichts doppelt erfassen, sondern verlinken.
4. Den nächsten offenen Bereich wählen, in der Reihenfolge A bis F. Pro Durchgang lieber einen Bereich gründlich prüfen als alle oberflächlich.

## Die sechs Prüfbereiche

### A. Heikle Wörter
Alle Anzeigetexte prüfen, auch Texte direkt im Code, Namen von Personen und Orten sowie Fehlermeldungen.
- Doppeldeutig oder sexuell lesbar, mit dem Blick eines 14-Jährigen: «kommen (sofort/gleich)», «Nüsse», «Glied», «Rohr», «Stange», «Latte», «blasen», «spritzen», «steif», «Sack», «Eier», «Höhepunkt», «Verkehr», «befriedigen», «Lust», «Stellung». Jeden Treffer von Hand im Zusammenhang lesen.
- Gewalt, Tod, Drogen, Alkohol, Beleidigungen, veraltete oder diskriminierende Begriffe.
- Sachliche Lehrplan-Inhalte bleiben, solange sie nüchtern formuliert sind, z. B. Sklaverei, Kinderarbeit, Konfliktmineralien, giftiges Quecksilber.
- Was du gelassen hast, notierst du in der Datei mit Begründung.

### B. Texte: Sinn, Fakten, Niveau, keine KI-Sprache
- **Sinn:** Stimmt der Text mit dem überein, was im Spiel passiert? Widerspricht er einer Zahl, einer Regel oder einem anderen Text?
- **Fakten:** Jahreszahlen, Mengen und Orte prüfen, im Zweifel per Websuche, mit Quelle im Log.
- **Niveau Sek B:** kurze Hauptsätze, bekannte Wörter. Fachwörter nur, wenn sie das Lernziel sind und erklärt werden.
- **KI-Sprache:** Gedankenstrich-Anhängsel (« – »), viele «!», Floskeln wie «Los geht's», «Wirklich …?», «doch nicht …», «Schau mal», übertriebene Begeisterung, Emojis in Meldungen.
- **Knöpfe:** ein Verb, höchstens zwei Wörter («Fällen», «Abbrechen», «Leeren»).
- **Status:** knapp, ohne Deko («2 Leute fällen»).
- **Texte im Code:** Alle Anzeigetexte gehören in die Textdatei (bei Erzwelt `texte.de.js`).

### C. UI: Ergibt es Sinn, wie es ist?
- **Hochkant 412×915 und 360×780, quer 1280×600:** Wie viel Karte bleibt sichtbar? Was ist doppelt angezeigt?
- **Nichts mit «…» abschneiden:** Texte brechen um.
- **Einheitlich:** Kosten rot, Ertrag grün mit «+», Raten mit «/min», Tausch rot → grün.
- **Weniger Meldungen:** Ein Engpass zeigt sich als Marke am Zähler, Antippen öffnet die Erklärung. Grosse Meldungen nur bei echten Ereignissen.
- **Kein Versprechen ohne Wirkung:** Was man sieht, muss auch zählen, und umgekehrt. Beispiel: Eine sichtbare Person ohne Arbeitsplatz verwirrt.
- **Tippflächen** etwa 44 px, und jedes Panel lässt sich schliessen.

### D. Systeme und Berechnungen
- **Jede Zahl in einem Text oder Abzeichen gegen den Code prüfen:** Stimmt «+5/min» mit dem Wert in `WERTE` überein? Gilt der Wert in jedem Zeitalter und Schwierigkeitsgrad?
- **Sackgassen:** Gebäude oder Systeme, die stehen bleiben und nichts mehr tun. Beispiel: ein Holzfäller ohne Wald.
- **Brüche beim Zeitalterwechsel:** Fällt etwas plötzlich weg, zum Beispiel Nahrung? Wird es erklärt?
- **Regeln einheitlich:** Gilt «Arbeit braucht eine Person» überall? Ausnahmen müssen sichtbar und begründet sein.
- **Ausnutzbares:** Unendlich Ressourcen, Abbauen mit Gewinn, Kosten unter null.
- **Didaktisch:** Lernt man das Richtige? Bildet die Mechanik das Sachwissen ab, zum Beispiel Lieferkette, Engpass, Nachhaltigkeit oder Zeitalter?

### E. Alle Aktionen eines Users
- Alle Aktionen auflisten: Bei Erzwelt sind das alle `data-sd-tun`- und `tun()`-Fälle in `siedlung.js` sowie die Klick-Handler im Hauptspiel.
- Für jede Aktion prüfen und in einer Tabelle in `docs/DIDAKTIK.md` festhalten:
  - Was lernt man dabei?
  - Gibt es sofort sichtbares Feedback?
  - Ist die Aktion rückgängig zu machen, oder gibt es eine Bestätigung?
  - Kann man sie aus Versehen auslösen?
  - Kann man sie ausnutzen?
  - Lässt sie sich mit 44 px gut treffen?
- Fehlt bei einer Aktion ein Sinn, eine Erklärung oder eine Grenze, behebst du es oder setzt es auf die Liste.

### F. Gesamtablauf
- Die ersten 5 Minuten als neue Spielerin durchspielen: Sind es zu viele Meldungen? Gibt es unklare Ziele oder eine Stelle, an der man nicht weiterkommt?
- Jeden Zeitalterwechsel durchspielen: Wird erklärt, was neu ist und was wegfällt?

## Arbeitsweise

- **Kleine Mängel direkt beheben:** Wort, Satz, Zahl im Text, CSS oder eine kleine Regel. Dann bauen (`node scripts/build-standalone.mjs`), betroffene Tests laufen lassen (z. B. `tests/e2e/siedlung.mjs`, `siedlung-modi.mjs`, `dorf-3d.mjs`) und wo nötig einen Test ergänzen.
- **Grössere Änderungen an Spielregeln oder Balance nicht selbst entscheiden:** Vorteile und Nachteile kurz aufschreiben, eine Empfehlung geben, den User fragen. Bis zur Antwort als offenen Punkt in die Datei.
- **Bei UI-Änderungen Vorher-Nachher-Screenshots machen** (Playwright) und dem User schicken.
- **Committen und auf `main` pushen**, mit kurzer deutscher Commit-Nachricht.
- **Am Ende in `docs/DIDAKTIK.md`:** Haken setzen und Log-Eintrag schreiben (Datum, Bereich, was geändert wurde, was offen ist).
- **Antwort an den User:** kurz, auf Deutsch, was geändert wurde, was offen ist und wo der nächste Durchgang ansetzt.

## Hilfsskripte (Beispiele)

Wortsuche über alle Texte:
```python
import re
s = open('texte.de.js', encoding='utf-8').read()
werte = re.findall(r'^\s*"([a-z0-9.-]+)":\s*[`"](.*)[`"],?\s*$', s, re.M)
rx = r"\b(komm(?:t|en)\s+(?:sofort|gleich)|nüsse\b|glied\w*|rohr\w*|stange\w*|latte\b|blas(?:en|t)\b|spritz\w*|steif\w*|\bsack\b|eier\b|höhepunkt\w*|verkehr\b|befriedig\w*|\blust\w*)"
for k, v in werte:
    if re.search(rx, v, re.I): print(k, v[:120])
```

KI-Stil zählen: Texte mit « – », mit «!» und mit «Los geht».

Texte im Code finden: Zeichenketten aus drei oder mehr Wörtern mit Umlaut oder typischen Funktionswörtern in allen `*.js` ausser der Textdatei, ohne Kommentare und ohne Schlüssel der Form `bereich.name-mit-strich`.

## Vorlage `docs/DIDAKTIK.md`

```markdown
# Didaktik-Prüfung

Start: «continue didactic». Nach jedem Durchgang Haken + Log.

## A. Heikle Wörter
- [ ] Alle Texte in texte.de.js
- [ ] Texte im Code, Namen, Fehlermeldungen

## B. Texte
- [ ] Siedlung: Sinn und Fakten
- [ ] Siedlung: KI-Sprache, Sek-B-Niveau
- [ ] Hauptspiel: Sinn und Fakten
- [ ] Hauptspiel: KI-Sprache, Sek-B-Niveau
- [ ] Texte aus dem Code in die Textdatei

## C. UI
- [ ] Siedlung hochkant/quer
- [ ] Hauptspiel hochkant/quer

## D. Systeme und Berechnungen
- [ ] Zahlen in Texten = Werte im Code
- [ ] Sackgassen, Brüche beim Zeitalterwechsel, Ausnutzbares
- [ ] Regeln einheitlich (Arbeit braucht Person usw.)

## E. Aktionen
| Aktion | Lernziel | Feedback | rückgängig/Bestätigung | Fehlbedienung | ausnutzbar | ok? |
|---|---|---|---|---|---|---|

## F. Gesamtablauf
- [ ] Erste 5 Minuten
- [ ] Jeder Zeitalterwechsel

## Log
```