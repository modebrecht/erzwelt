# Umbau Patch-Schichten → Module: Bericht

Branch `umbau`, Auftrag in `docs/UMBAU-AUFTRAG.md`. Stand vor dem Umbau: Branch
`vor-umbau` (der Tag `vor-umbau` liess sich aus der Arbeitsumgebung nicht pushen).

## Was sich geändert hat

Verhalten, Texte und Aussehen sind gleich geblieben. Geändert hat sich, wo die
Abläufe festgelegt sind: Statt dass bis zu fünfzehn Dateien dieselbe globale
Funktion nacheinander umhüllen, gibt es pro Bereich ein Modul in `module/`, das die
Funktion einmal festlegt und die früheren Schritte in derselben Reihenfolge aufruft.

| Modul | Funktionen | früher Schichten |
|---|---|---:|
| `module/karte.js` | `zeichnen`, `pinsZeichnen`, `dockZeichnen`, `ansichtAnwenden`, `hinweiseSetzen`, `pinFeiern` | bis 15 |
| `module/quest.js` | `questZeichnen` | 12 |
| `module/blatt.js` | `blattMine`, `blattRaff`, `blattFab`, `blattFuellen`, `blattZu`, `szeneRaff` | bis 7 |
| `module/seiten.js` | `seiteMarkt`, `seiteTeam`, `seiteZiel`, `seiteWissen`, `seiteFuellen` | bis 5 |
| `module/einfuehrung.js` | `schwierigkeitZeigen`, `tutorialPruefen` | 4 |
| `module/wissen.js` | `lupeFuellen`, `naechsterSchritt` | 4 |
| `module/meldungen.js` | `notiz`, `toastsErneuern`, `dialogZeigen`, `tempoSetzen`, `einstFuellen` | 3–4 |

Die einzelnen Schritte (Hilfsfunktionen, Stile) bleiben in ihren Dateien und melden
sich in `window.__erzwelt…Teile` an; der Kopf jedes Moduls sagt, was woher kommt.
`docs/neuzuweisungen.md` (aus `scripts/neuzuweisungen.mjs`) zeigt die verbliebenen
Neuzuweisungen.

`module/karte.js` lädt als erstes nach dem Kern: Beim Laden wird schon gezeichnet,
und nur so laufen dabei genau die Schritte, die vorher als Hüllen schon da waren.
Mit dem Modul am Ende fehlten vor dem Spielstart Rohstoff-Marken an den Pins.

## Prüfung

- `tests/vergleich/`: Prüfstand mit rund 490 Zuständen (Hauptmenü, Intro,
  Einführung, alle Blätter und Reiter, Wissen, Karte, Neuladen, 360/390/820/1280 px).
  Jeder Modul-Commit: **0 Unterschiede** zur Aufnahme von `vor-umbau`
  (Text, Spielstand, Markup, Screenshot). Was schon zwischen zwei Aufnahmen desselben
  Stands schwankt (kurze Effekte), zählt nicht.
- `tests/unit/certificate.mjs` grün. Die Formular-Sperre wird jetzt über
  `__erzweltSeitenTeile.formularOffen` geprüft.
- E2E lokal mit den echten Schriften (Baloo 2, Nunito über `@fontsource`): alle Tests
  der Pipeline grün. `gameplay` schlug vorher auf main wie im Umbau fehl, weil der Titel
  der ersten Aufgabe bei 320 px umbrach; behoben mit dem kürzeren Titel
  «Kupfer abbauen» (einzige sichtbare Änderung, eigener Commit).

## Offen

- **Texte (Schritt 6):** erledigt bis auf rund 20 feste HTML-Texte im Kern und die
  Inhaltsdateien, siehe `docs/texte-offen.md`.
- **Stile** stehen weiter als eigene `<style>`-Blöcke in den Dateien. Zusammenlegen
  ändert die Reihenfolge der Regeln (spätere Blöcke überschreiben frühere) und damit
  möglicherweise das Aussehen; bewusst nicht gemacht.
- **Zwischenspeicher in `performance-pass.js`** (`beispielKette`, `lieferwegZeichnen`,
  `didaktikMigration`, `shouldMigration`, `speichern`) sind weiter je eine Hülle.
- **Toter Code:** entfernt. Die überschriebenen Fassungen von `rundeBeenden` und
  `seiteMarkt` im Kern und `wissenPraxis` in `didactic-should.js` sind nur noch leere
  Platzhalter mit Verweis auf die geltende Datei; der alte Bonus-Zweig von
  `etappeWeiter` und 12 unbenutzte Texte sind weg. Vergleich: 491 Zustände, 0
  Unterschiede. `dockZeichnen` im Kern bleibt (kurz, Grundfassung für `module/karte.js`).
- **«Tutorial abgeschlossen» doppelt:** behoben. Die Meldung am Ende der Einführung
  nennt nur noch, was neu frei ist; die grüne Rückmeldung bleibt.
- Draft-PR und Merge auf main: nicht gemacht (kein GitHub-Login in der
  Arbeitsumgebung; Merge auf Wunsch des Auftraggebers nicht automatisch, weil main
  direkt auf Vercel geht).

## Nachtrag 3.12.2026: Aufräumen nach den neuen Funktionen

- Seit dem Umbau waren wieder 11 Hüllen um Modul-Funktionen dazugekommen (nebel.js,
  engpass-marken.js, pins-im-land.js, geschichte.js, monatsuebersicht.js,
  wissen-quiz.js, siedlung.js). Sie melden sich jetzt als Teile an. `pinGroesse`
  gehört neu zu `module/karte.js`.
- Der Build bricht ab, wenn eine Datei eine Modul-Funktion umhüllt oder ersetzt
  (`node scripts/neuzuweisungen.mjs --pruefen`).
- `sek-b-klarheit.js` ist aufgeteilt: `schwierigkeit.js`, `karte-hilfen.js`,
  `engpass.js`, `aufgabe-klappen.js`, `modell-regeln.js`, `blatt-kauf.js` (gleiche
  Stelle in `patches.json`, Stile in derselben Reihenfolge).
- Prüfung: Text der Aufgabe, nächster Schritt, Pins, Kasse, Blätter, alle
  Wissensfelder vorher/nachher gleich; Startbildschirm, Kaufblatt und Lupe
  pixelgleich; alle E2E-Tests grün.
- Danach auch die übrigen 15 Hüllen aufgelöst:
  - neues Modul `module/regeln.js`: produktBuchen, wareVerkaufen, warenPreis,
    etappeWeiter, neuerZustand und die Wächter mineErlaubt, gesperrt, anstellbar
    (Teile aus geld-sichtbar, produktentdeckungen, premium-spielgefuehl,
    produktentwicklung, logik-fixes, einfuehrung).
  - `zeigeAuf` gehört zu `module/karte.js` (Teil `zeigeAufVor` aus nebel.js).
  - Was performance-pass.js umhüllt hat, steht jetzt in der Funktion selbst:
    Speichern sammelt im Kern, Migrationen und Lieferweg-Beispiel prüfen ihren
    Stand in didactic-model.js und didactic-should.js.
  - Geprüft mit denselben Aufrufen in alter und neuer Fassung (Einführungs-Sperren,
    Preise, Buchung, Verkauf, Etappe, Kamera unter Nebel, Speichern): gleich.
- Auch die 12 Ersetzungen aufgelöst (3.12.2026, abends):
  - in den Kern verschoben, alte Fassung gelöscht: `tagVor` (Spieltag, aus
    didactic-should.js), `ikonLohn`, `matPreis`. `marktBewegen` und `rufAnpassen`
    waren nur noch leer und sind ganz weg.
  - `szeneFabrik` gehört wie `szeneRaff` zu `module/blatt.js`.
  - Die übrigen sind «Platzhalter» im Kern (Kommentar in der Zeile), die genau eine
    Datei füllt: perkFrei, perkKosten (wissen-quiz.js), rundeBeenden (logik-fixes.js),
    slotSpeichern, zuruecksetzen (spielstaende.js), wissenPraxis (knowledge-quest-flow.js).
  - Tote Kern-Fassungen von naechsterSchritt, schwierigkeitZeigen und szeneRaff durch
    Platzhalter ersetzt (die Module rufen sie nie auf), 30 nur dort benutzte Texte gelöscht.
- Build-Wächter: weder Hüllen noch Ersetzungen erlaubt; ein Platzhalter darf genau
  einmal gefüllt werden.
- Prüfung: 150 Spieltage mit Fabrik und Mine, Sperren, Preise, Buchung, Verkauf,
  Etappe, Kamera, Speichern, Szenen, nächster Schritt: alte und neue Fassung gleich.
  Alle E2E-Tests und der Unit-Test grün (der Unit-Test schnitt Code an alten Stellen
  aus und ist angepasst).
## Nachtrag 3.12.2026: Deutsch nur in texte.de.js

- Eine strengere Suche fand noch rund 45 deutsche Stellen im Code, die der alte
  Wächter übersah: kurze Wörter («Tag», «Tage», «fehlt», «Personen»),
  aria-Beschriftungen, Feldnamen in Spielstand-Fehlern, feste Texte im HTML des
  Kerns, Muster über Text (z. B. «Löhne (.+?), Betrieb» oder Stichwörter in
  map-focus-navigation.js und stop-safety-visual.js).
- Alle stehen jetzt in texte.de.js. Neue Hilfen dort: `textMuster(schluessel)`
  findet einen Text im fertigen HTML wieder (Platzhalter `{n}` = Zahl),
  `textWoerter(schluessel)` macht aus einer Stichwortliste ein Muster.
- Build-Wächter Nr. 2 (`assertKeineDeutschenWoerter`): Umlaute oder typische
  deutsche Wörter in Zeichenketten, Template-Texten und Regex-Literalen brechen
  den Build ab.
- Build-Fehler gefunden und behoben: Der Build setzte Code mit
  `String.replace(…, text)` ein. Enthielt der Code «$&», wurde es ersetzt
  (betraf map-focus-navigation.js). Jetzt mit Funktion als Ersatz.
- Bekannt: `tests/e2e/dorf-3d.mjs` («über die Brücke») schlägt unter Last
  gelegentlich fehl, alte und neue Fassung gleich; einzeln wiederholt grün.

## Nachtrag 3.12.2026, abends: HTML nicht mehr nachträglich umbauen

- Rund 20 Stellen bauten fertiges HTML mit Mustern um. Jetzt hat die Vorlage einen
  festen Platz, und die Datei liefert nur ihren Inhalt:
  - Ziel: `{held}`, `{nachweis}`, `{zertifikat}`; die Zielrechnung (Ziel pro
    Schwierigkeit, Investitionen) steht im Kern statt in logik-fixes.js.
  - Team: `{titel}`, `{anstellen}` (Einführung), Monatslohn unter dem Knopf.
  - Personal-Regler: `{crew}` in Quelle, Raffinerie, Fabrik und Verkauf; der Kern ruft
    `besetzung()` (Platzhalter, gefüllt von belegschaft-regler.js).
  - Blätter: `{geb}` (Bild neben dem Titel), `{nachweis}`, Sperr-Hinweis der Einführung.
  - Wissen: Kopf und Felder getrennt, Reiter (Wissen, Geschichte, Tiere, Forschung)
    bekommen ihre Bereiche statt das HTML zu zerschneiden; Marke am Feld als Teil.
  - Knopftexte direkt richtig geschrieben statt GROSS und später umgeschrieben.
  - Siedlung: Dorf-Besuch als erster Eintrag der Geschichte über einen Teil statt einer
    Hülle um einen Teil.
- Build-Wächter Nr. 3: `.replace(/<…/)`, `.replace("<…")` usw. in Patches brechen den Build ab.
- Neuer Prüfstand `tests/vergleich/vorher-nachher.mjs` (66 Situationen, 15 s) ersetzt den
  alten, der seit dem neuen Spielstart nicht mehr lief. Ergebnis für diesen Schritt:
  66 von 66 gleich; erkennt Änderungen (gegen einen älteren Stand getestet).
