# UI-Optimierung Siedlung (und danach Hauptspiel)

Start mit einem Satz: «Arbeite docs/UI-OPTIMIERUNG.md ab, Punkt X.»
Grundsatz: Karte zuerst. Infos auf Antippen statt Meldung. Kein «…». Kosten/Ertrag nur als Abzeichen (siehe docs/EINHEITLICH.md).

## A. Grösster Gewinn (zuerst)

- [x] **1a. Zuzug:** kleines Schild «Name ist eingezogen» unter dem Leute-Zähler statt Meldung (Rest von Punkt 1 offen)
- [x] **1. Meldungen ausdünnen.** (Zuzug, gebaut, verbessert, Reuse → nur Verlauf) «Ortwin ist nach Eibenau gezogen! 🎉» kommt bei jeder Person. Ersetzen durch kurzes Aufleuchten am Leute-Zähler (+1) – Namen nur im Verlauf. Gleiches für «Brunnen gebaut.», «Verbessert: …!»: Bau-Animation reicht. Meldungen nur noch für echte Ereignisse (neue Epoche, neues Gebäude frei, Kapitel).
- [x] **2. Bauliste kompakter.** Karten zeigen Bild, Name, 2–3 Zeilen «wozu», Preis. Hochkant passen nur 3½ Karten. Ziel: «wozu» höchstens eine Zeile (kurze Texte), Karten schmaler, mindestens 4 sichtbar. «Neu» als Punkt statt Schild.
- [x] **3. Gebäude-Karte noch kürzer.** Info-Satz («Gibt Wasser. Braucht 1 Person. …») ist für Wiederkehrer Ballast. Nach dem ersten Öffnen eines Gebäudetyps nur noch Titel + Ertrag + Verbesserung, Info hinter «Mehr».
- [x] **4. Feuer-/Dorf-Karte.** (Name im Titel antippbar statt in den Einstellungen) Überblick, Familie einladen, Dorfname ändern, Verbrauchszeile – zu lang. «Dorfname ändern» in die Einstellungen, Verbrauch als ein Abzeichen im Titel.
- [x] **5. Querformat (Schul-PC, 720p/1080p).** Blase und Meldung links unter der Aufgabe, Bauliste bricht um (alle Karten sichtbar). Linke Spalte hat unter der Aufgabe viel leeren Platz, die Karte ist rechts eingeklemmt. Panel und Blase in die linke Spalte, Karte breiter.

## B. Verständlichkeit

- [x] **6. Leute-Zähler eindeutig.** (Platz klein und blass «14/19», Aufgabe «20 von 43») «14/19» = Leute / Platz, die Aufgabe will aber «43». Zwei verschiedene Zahlen mit Schrägstrich verwirren. Vorschlag: Zähler «14» + kleine Platz-Anzeige «von 19», Ziel nur in der Aufgabe.
- [x] **7. Metall-Symbole unterscheidbar.** (Kupfer: Ochsenhaut-Barren, Zinn: zwei Stangen, Bronze: runder Gusskuchen) Kupfer, Zinn, Bronze sind fast gleiche Barren in drei Farben. Eigene Formen (Kupfer: Platte, Zinn: Stange, Bronze: Glocke/Beil) oder Anfangsbuchstabe im Symbol.
- [x] **8. Verlauf-Knopf.** (Zahl nur für Neues seit dem letzten Öffnen) «⟲ 40» zählt alle Meldungen – wirkt wie eine Pflicht. Zahl nur für ungelesene, sonst nur Symbol.
- [x] **9. Abbauen.** (gedrückt halten 0,7 s mit Füllbalken; kurz tippen zeigt «Gedrückt halten»; Tastatur weiter mit Nachfrage) «Wirklich abbauen?» per zweitem Tippen ist leicht zu übersehen. Besser: gedrückt halten (Füll-Ring), dann kein Nachfragen.
- [x] **10. Aufgabennummer «1/10».** (fliesst als Wort am Textende mit) Steht über dem Textende und überdeckt bei langen Zeilen Wörter. In die Kopfzeile der Karte oder als kleiner Ring links.

## C. Bedienung

- [x] **11. Tippflächen.** (unsichtbar um 5 px erweitert: Zähler, Jahreszeit, Verlauf, 2D/3D, Zahnrad) Zähler oben 34 px hoch, Knöpfe in der Leiste 36 px – unter den empfohlenen 44 px. Höhe lassen, aber Tippfläche unsichtbar vergrössern.
- [x] **12. Panel schliessen.** (daneben tippen in 2D/3D, Karte nach unten wischen) Nur «×». Zusätzlich: Antippen der leeren Karte oder nach unten wischen schliesst.
- [x] **13. Fäll-Ring in 3D.** Bewusst gelassen: Der Ring gehört zum Feld; liegt das Feld halb ausserhalb, ist es der Ring auch. Nach innen ziehen würde ihn vom Feld lösen. Ring mit Beil sitzt manchmal am Bildrand halb ausserhalb (Screenshot Holzfäller). Am Rand nach innen ziehen.

## D. Hauptspiel / Firma (nach der Siedlung)

- [x] **14.** CHF als Abzeichen statt Text in Knöpfen (Liste in docs/EINHEITLICH.md).
- [x] **15.** Engpass-Marken wie in der Siedlung (Geld knapp, Lager voll, Lieferung steckt).
- [x] **16.** Sprache: KI-Stil raus. Alle 212 Texte ohne « – », «!» nur noch bei echten Erfolgen, «Los geht’s» und «Wirklich …?» ersetzt. Rest: Knopf-Texte `*-knopf`/`*-weiter` prüfen (docs/EINHEITLICH.md).

## Prüfen nach jedem Punkt

- Screenshot hochkant 412×915 und 360×780, quer 1280×600
- `node scripts/build-standalone.mjs` (Build-Sperre gegen «…»)
- `tests/e2e/siedlung.mjs`, `siedlung-modi.mjs`, `dorf-3d.mjs`
