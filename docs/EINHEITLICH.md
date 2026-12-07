# Einheitlich: Kosten, Ertrag, Sprache

Arbeitsliste. Start mit einem Satz: «Arbeite docs/EINHEITLICH.md ab.»
Nach jedem Punkt Haken setzen und Test laufen lassen.

## Regel für Zahlen mit Material oder Geld

| Was | Aussehen | Helfer (siedlung.js) |
|---|---|---|
| Kosten | rotes Abzeichen, Symbol + Zahl («🪵 15») | `preis()`, `kostenText()` |
| Ertrag | grünes Abzeichen mit Plus («🪵 +8») | `gewinn()` |
| pro Minute | gleiches Abzeichen mit «/min» | `gewinn(k, "/min")`, `verbrauch()` |
| Tausch | rot → grün («🥉 5 → ▬ +1») | `tausch(gibt, kriegt)` |
| Knopf mit Kosten | Verb + Abzeichen («Brücke bauen 🪵 15») | `knopfPreis("… · 15 Holz")`, auch «· +4 Nahrung» → grün |

Nie: Zahl + Material als Fliesstext in Titeln oder Knöpfen («Wald · 8 Holz», «Abbauen: +12 Holz zurück»).

## Siedlung (erledigt)

- [x] Wald / Dichter Wald: Titel mit grünem Holz-Abzeichen, eine Zeile Beil + Status + «Abbrechen»
- [x] Beil hackt (2D-Karte, 3D-Ring, Feld-Karte), aus bei «Animationen aus»
- [x] Gebäude: «Bringt +50/min», Verbesserung «+50/min → +74/min»
- [x] Abbauen: «Abbauen 🪵 +12»
- [x] Feuer: «Verbrennt 🪵 3/min, im Winter 🪵 5/min»
- [x] Barren giessen, Barren tauschen, Garn verkaufen: Tausch-Abzeichen
- [x] Nüsse sammeln: grünes Abzeichen (über `knopfPreis`)
- [x] Bau-Karten, Verbessern, Familie einladen, Kundschafter, Brücke, Mine, Axt: waren schon Abzeichen
- [x] Gebäude-Karte kompakt: Ertrag als Abzeichen im Titel, Info klein, Fusszeile «✓ Verbesserungen» + «Abbauen 🪵 +12»
- [x] Lager voll: kein roter Kasten mehr, sondern Marke am Holz-Zähler → antippen → «Holzlager bauen» springt zur freien Lichtung, Holzlager leuchtet

## Gleiches Muster für andere Engpässe (offen)

Marke am Zähler + Blase mit Knopf, der direkt hinführt – statt roter Meldung:
- [x] Holz leer, Lager voll, Wasser leer/knapp, Nahrung leer/knapp/verdirbt, kein Platz, Winter kommt (`engpaesse()` in siedlung.js)
- [x] Gleiches Muster im Hauptspiel: Marke an der Kasse (gelb knapp nur Einfach, rot im Minus), rote Marke am Ort bei fehlendem Material oder am Reiter Markt bei vollem Lager (`engpass-marken.js`). Die Kästen in der Aufgabenkarte sind weg.

## Siedlung (offen)

- [x] (7.12.2026: Ertrag als grünes Abzeichen hinter dem Satz, auch im Verlauf – Nüsse, Jagd, Jagdhund, Abbauen, Barren, Garn, Reuse) Meldungen (grüne Pille) zeigen Ertrag als Text («Haselnüsse gesammelt: +4 Nahrung»). Meldung wird mit `textContent` gesetzt – für Abzeichen auf HTML umstellen (Text vorher escapen).
- [ ] Info-Texte der Gebäude (`geb.*-info`) nennen Mengen im Fliesstext («etwa 3 Holz pro Minute»). Dort ok, weil erklärend – nur prüfen, dass die Zahl gleich ist wie im Abzeichen.

## Hauptspiel / Firma (offen)

Erledigt: `geldMarke(n, art, nach)` in `erzwelt-core.html` (Münze «Fr», rot = kostet, grün mit «+» = gibt, optional «/Monat»). Erklärende Fliesstexte und Meldungen im Verlauf bleiben als Text «CHF …».

- [x] Fabrik ausbauen: `kern.fab-ausbau-knopf`, `kern.fab-ausbau-geld`, `kern.naechste-verbesserung`
- [x] Geschichte: `geschichte.oeffnen-fuer`, `geschichte.kaufen-knopf`, `geschichte.offen` (Belohnung)
- [x] Expedition: `nebel.starten`, `nebel.starten-hochsee`, `nebel.ziel-reise`, `nebel.ziel-reise-hochsee`
- [x] Ereignis-Entscheide: `kern.einmalig-chf-*`, `kern.chf-*`, `didacticevents.chf-*`, `logikfixes.chf-*` (Kosten als Abzeichen, Folgen als Text dahinter)
- [x] Belohnungen in Karten: `knowledgequest.belohnung`, `geschichte.offen/einleitung/sofort/kaufen-chf` (grün). Meldungen im Verlauf (`geschichte.belohnung`, `tiere.gefunden`, `knowledgequest.belohnung-erhalten`) bleiben Text.
- [x] Personal: `geldhelfer.frei` (rot «/Monat»). `kurztexte.nicht-eingeteilte-leute-kosten` ist eine Laufzeit-Ersetzung, kommt mit DIDAKTIK (kurztexte.js auflösen).
- [x] Gemeinsamer Helfer `abzeichen(bild, text, art, aria)` und CSS-Klasse `.abzeichen` in `erzwelt-core.html`. Siedlung (`preis/gewinn/verbrauch`) und Firma (`geldMarke`, schwebendes Geld über der Fabrik) nutzen ihn.

## Sprache (offen)

Viele Texte klingen nach KI: Gedankenstrich-Anhängsel («Brücke gebaut! Jetzt kommst du über den Bach.», «X – Y»), Ausrufezeichen, «Los geht’s», «doch nicht …».
Stand 3.12.2026: 2198 Texte, davon 0 mit « – », 5 mit «!» (nur echte Erfolge: «Geschafft!», «Dein erstes …!»).

Regeln:
- Knöpfe: ein Verb, höchstens zwei Wörter («Fällen», «Abbrechen», «Bauen», «Weiter»).
- Status: kurz, ohne Satzzeichen-Deko («2 Leute fällen», «Wartet auf freie Leute»).
- Kein « – » als Verbindung. Zwei kurze Sätze oder ein Komma.
- Ausrufezeichen nur bei echten Ereignissen (neue Epoche, Ziel erreicht), nicht bei jeder Meldung.
- Kein «Wirklich …?», «doch nicht …», «Los geht’s», «Schau mal».
- Sek-B-Niveau: kurze Hauptsätze, bekannte Wörter.

- [x] Knopf-Texte `*-los` («Starten», «Zur Eisenzeit»), `abbauen-frage` («Abbauen bestätigen»), «!» und «Los geht’s» raus
- [x] Restliche Knopf-Texte: «Zur Eisenzeit →» usw., «Dorf besuchen». Knöpfe mit Abzeichen bleiben «Verb · Abzeichen».
- [x] Siedlungs-Meldungen und Status (`siedlung.*`) ohne Gedankenstrich (84 Texte)
- [x] Hauptspiel-Meldungen (`kern.*`, `kurztexte.*`, `geldhelfer.*`, Ereignisse, Orte, Geschichte, Expedition): 128 Texte ohne « – », Ereignisse als «<b>Titel</b>: Satz.»
- [ ] Wissens- und Fragetexte nur dort, wo es holpert (sachlich ok lassen)
