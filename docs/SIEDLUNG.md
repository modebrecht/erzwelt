# Epochen – Siedlung vor der Rohstoff-Firma (Branch `gamification`)

Idee Matty 29.11.2026: mehr Gamification wie «Forest Nothing». Das Spiel erzählt die
Geschichte der Rohstoffe als Epochen; jede Epoche wird über ein Geschichtskapitel freigeschaltet.

| Epoche | Stand | Inhalt | Freischaltung |
|---|---|---|---|
| 1 Siedlung (Steinzeit, Alpen) | **gebaut** (`siedlung.js`) | Sechseck-Karte mit Wald und Nebel; Lagerfeuer, Brunnen, Feld, Hütte, Holzfäller; Steinbeil → geschliffenes Steinbeil → Kupferbeil | 10 Leute + Kapitel «Ötzi» richtig |
| 2 Metall (Bronzezeit) | offen | erste Mine: Kupfer + Zinn = Bronze, Bronzeaxt, Eisenaxt | Kapitel «Bronze», «Eisen» |
| 3 Welt (heute) | bestehendes Spiel | Start Europa, Nebel über anderen Kontinenten, neue Zinnmine Bisie (DR Kongo), Ladekabel aus Europa + Afrika | – |

## Regeln Epoche 1
- Sanftes Überleben: ohne Wasser/Nahrung/Holz wächst das Dorf nicht, Durst halbiert die Arbeit. Niemand stirbt.
- Gebäude mit Arbeit (Brunnen, Feld, Holzfäller) brauchen je 1 Person; freie Leute fällen angetippte Bäume.
- Brunnen neben dem Bach ×1,5. Neue Familie alle 25 s, wenn Wasser, Nahrung, Holz und Platz reichen.
- Hauptspiel-Zeit steht still; Siedlung pausiert bei offenem Fenster.
- Dauer (Simulation, schneller Spieler): ≈ 4 Minuten bis 10 Leute; Klasse geschätzt 8–10 Minuten + Ötzi-Kapitel.
- Start: Wahl «Steinzeit-Siedlung / Gegenwart» im Schwierigkeits-Dialog. **Standard noch «Gegenwart»**, bis Epoche 2/3 fertig sind
  (dann Standard umstellen und die Tests, die direkt «Mittel» wählen, auf «Gegenwart» setzen).
- Zustand `S.siedlung`, geprüft beim Import (`__erzweltSiedlung.pruefen`). Test: `tests/e2e/siedlung.mjs`.

## Nächste Schritte
- Epoche 2 (Bronze) auf derselben Karte: Fels-Felder mit Erz, erste Mine.
- Epoche 3: Nebel in Sechsecken über der Weltkarte, Start in Europa, Expeditionen; Zinnmine Bisie ergänzen.
- Danach: «+CHF» über Fabriken, Auftragsbrett, sichtbar wachsende Standorte.
