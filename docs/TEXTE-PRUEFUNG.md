# Texte-Prüfung (Dez. 2026)

## 1. Liegen alle Texte in `texte.de.js`?

**Erledigt (Didaktik-Durchgang 1):** Alle Anzeigetexte liegen jetzt in `texte.de.js`; der Build bricht bei neuen Texten im Code ab. Ursprünglicher Befund: 55 Sätze in 12 Dateien (die genauere Suche fand danach rund 140). Teils sind es Fallbacks oder Suchtexte für `ersetze()` (müssen dann mit dem Originaltext übereinstimmen), teils echte Anzeigetexte.

Ziel: alle Anzeigetexte nach `texte.de.js`, Fallbacks entfernen, und `build-standalone.mjs` meldet neue Texte im Code (wie die «…»-Sperre).

### `erzwelt-core.html` (15)
- [ ] Der Cerro Rico wird seit 1545 abgebaut. Er gilt als der Berg, der die halbe Welt mit Silber versorgte.
- [ ] Für     hast du bereits eine Mine. Im Tutorial genügt eine pro Material.
- [ ] Im Tutorial eröffnest du zuerst die Minen für  Kupfer, Aluminium und Zinn  – die drei Rohstoffe deines Ladekabels. Danach werden alle Stando
- [ ] Im Tutorial baust du zuerst nur  eine  Raffinerie.
- [ ] Im Tutorial baust du zuerst nur  eine  Fabrik. Danach stehen alle Produkte offen.
- [ ] Im Tutorial genügen
- [ ] Noch nichts gefördert.
- [ ] Noch keine Verbesserung finanziert. Im Reiter Wissen siehst du, welche Voraussetzungen noch fehlen.
- [ ] Verschiebt die Grösse aller Texte. Die kleinste Schrift im Spiel wächst mit.
- [ ] Bei 1× und 100 % dauert ein Spieltag 3 Sekunden, bei 4× eine Dreiviertelsekunde.
- [ ] Lesezeit für kurze und lange Meldungen – in der Firma und im Dorf.
- [ ] Dauer für Schrittfeedback
- [ ] Lesezeit für «Schritt abgeschlossen» und «Tutorial abgeschlossen».
- [ ] Dein Fortschritt wird automatisch in diesem Speicherplatz gesichert.
- [ ] Der Browserspeicher ist nicht verfügbar. Sichere deinen Spielstand als Datei.

### `sek-b-klarheit.js` (9) – heute aufgeteilt (schwierigkeit.js, engpass.js usw.)
- [ ] Der Rest ist Abraum: Gestein und Abfall.
- [ ] Spielmodell:  Die Lohnwerte sind vereinfacht und keine aktuelle Lohnstatistik.
- [ ] Rohstoffpreise am Weltmarkt werden nicht berechnet. Die Rohstoffe stammen im Spiel aus eigenen Quellen und werden anschliessend raffiniert.
- [ ] Die Quelle liefert Rohstoff, die Raffinerie macht Material daraus.
- [ ] Es liegt viel Rohstoff bereit, aber die Raffinerie   schafft zu wenig. Setze dort mehr Personal ein (jetzt   von  ).
- [ ] Setze in   mehr Personal ein (jetzt   von  ).
- [ ] Mehr Personal und zufriedenere Leute holen mehr Rohstoff aus der Quelle.
- [ ] Ein volles Lager senkt den Preis. Der Dollarkurs kann ihn heben oder senken.
- [ ] Wähle die Schwierigkeit

### `firma-intro-bilder.js` (6)
- [ ] Weltkarte mit Rohstoffen aus vielen Ländern, die zu einem Smartphone führen
- [ ] Kette von der Mine über die Raffinerie und die Fabrik zum Smartphone
- [ ] Ein Schiff verlässt den Hafen Hamburg, ferne Küsten liegen noch im Nebel
- [ ] Weltkarte mit Rohstoffen aus vielen Ländern, die zu einem Smartphone führen
- [ ] Kette von der Mine über die Raffinerie und die Fabrik zum Smartphone
- [ ] Ein Schiff verlässt den Hafen Hamburg, ferne Küsten liegen noch im Nebel

### `didactic-model.js` (5)
- [ ] Lohn und Sicherheit sind zwei verschiedene Entscheidungen.
- [ ] Im Spiel beeinflusst der  Lohn  vor allem die Zufriedenheit. Sinkt sie stark, kann es zum Streik kommen.
- [ ] Dein  Ruf  zeigt, wie Kundinnen und Kunden deine Firma wahrnehmen. Ein niedriger Ruf senkt die Nachfrage nach deinen Produkten.
- [ ] Die Werte sind gerundet und vereinfacht. Reale Lieferketten umfassen weitere Einflussfaktoren.
- [ ] Nicht nur der Abbau, auch die Raffination kann zum Engpass einer Lieferkette werden.

### `didactic-should.js` (5)
- [ ] Eine Lieferkette verbindet mehrere Orte. Auf der Karte siehst du nach dem Tutorial einen  Beispielweg  zwischen einer eigenen Rohstoffquelle
- [ ] Die Entfernung ist geografische Orientierung.  Transportkosten und Lieferzeiten werden in Erzwelt nicht berechnet.  So bleibt klar, was das 
- [ ] ✓ Voraussetzung erfüllt. Die Verbesserung kann jetzt finanziert werden.
- [ ] Voraussetzung noch nicht erfüllt.
- [ ] In deiner Lieferkette fehlt die Verarbeitung zwischen Rohstoffquelle und Fabrik.

### `tutorial-enhance.js` (3)
- [ ] Noch ist keine fertige Kabelfabrik vorhanden. Lass den Bau zuerst abschliessen.
- [ ] Noch entstehen keine Ladekabel. Der Fabrik ist noch kein Personal zugewiesen.
- [ ] Im Lager liegen   Ladekabel. Verkaufe einmal selbst im Markt und beobachte, wie aus Ware Geld wird.

### `abschluss-zertifikat.js` (3)
- [ ] . Frühere Produktzahlen fehlen.
- [ ] Zurück zum Abschluss
- [ ] Das PDF konnte nicht erstellt werden. Bitte versuche es erneut.

### `produktentdeckungen.js` (2)
- [ ] Das Mainboard verbindet die elektronischen Bauteile miteinander.
- [ ] Der Akku speichert Energie und versorgt den E-Bike-Motor mit Strom.

### `kurztexte.js` (2)
- [ ] Die Zeit steht, solange du hier liest.
- [ ] Noch keine Verbesserung finanziert. Im Reiter Wissen siehst du, welche Voraussetzungen noch fehlen.

### `didactic-complexity.js` (2)
- [ ] Eine Spielkonsole braucht unter anderem Kupfer, Silizium und Magnete.
- [ ] Ein E-Bike-Akku braucht unter anderem Lithium, Nickel, Kobalt, Kupfer und Aluminium.

### `ziel-positiv.js` (2)
- [ ] Bis zum Ziel fehlen noch    . Nach dem ersten Monat siehst du hier, ob dein Tempo reicht.
- [ ] Bei diesem Tempo fehlen am Ende rund    . Mehr Gewinn bringt ein Ausbau der Kette oder ein zweites Produkt.

### `logik-fixes.js` (1)
- [ ] Herkunft prüfen lassen ·

## 2. Wörter, die in einer Sek-Klasse heikel sind

Geprüft: alle Texte (inkl. der 55 im Code) auf doppeldeutige, gewaltbezogene, Drogen- und diskriminierende Wörter.

Geändert:
- [x] «Sie kommen sofort.» → «Neue Leute ziehen gleich ein.»
- [x] «Reisst ein Glied, steht die Kette.» → «Fehlt ein Teil der Kette, steht alles still.»
- [x] «warum jedes Glied zählt» → «warum jeder Schritt zählt»
- [x] «Nüsse sammeln» → «Haselnüsse sammeln», «trägt wieder Nüsse» → «trägt wieder Haselnüsse»

Bewusst gelassen (sachlich, Lehrplan): Sklaverei, Zwangsarbeit, Kinderarbeit, giftiges Quecksilber, Kriege/Waffen in Geschichte und Lieferketten (Potosí, Kongo, Goldküste, Konfliktmineralien). «Gras» im Kohlenmeiler (Pflanze). «Einführung», «Kolben», «Stollen», «hart/härter» (Metall).

Bei neuen Texten mitprüfen: «kommen», «Nüsse», «Glied», «Rohr», «Stange», «Latte», «blasen», «spritzen», «steif», «Sack», «Eier», «Höhepunkt», «Verkehr» – im Zweifel umformulieren.
