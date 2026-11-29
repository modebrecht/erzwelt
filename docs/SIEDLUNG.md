# Epochen – Siedlung vor der Rohstoff-Firma (Branch `gamification`)

Idee Matty 29.11.2026: mehr Gamification wie «Forest Nothing». Das Spiel erzählt die
Geschichte der Rohstoffe als Epochen; jede Epoche wird über ein Geschichtskapitel freigeschaltet.

| Epoche | Stand | Inhalt | Freischaltung |
|---|---|---|---|
| 1 Siedlung (Steinzeit, Alpen) | **gebaut** (`siedlung.js`) | Sechseck-Karte mit Wald und Nebel; Lagerfeuer, Brunnen, Feld, Hütte, Holzfäller; Steinbeil → geschliffenes Steinbeil → Kupferbeil | 10 Leute + Kapitel «Ötzi» richtig |
| 2 Metall (Bronzezeit) | **gebaut** | gleiche Karte, Berge mit grünem Kupfererz sichtbar; Weg freifällen, Mine, Schmelzofen (Erz + Holz → Kupfer), Handelsplatz (2 Nahrung → 1 Zinn von weit her), Bronze 9 Kupfer + 1 Zinn → 10, Bronzeaxt (30 Bronze, ×2,5) | Kapitel «Bronze» und «Eisen» (Eisenaxt ×3) |
| 3 Welt (heute) | bestehendes Spiel | Start Europa, Nebel über anderen Kontinenten, neue Zinnmine Bisie (DR Kongo), Ladekabel aus Europa + Afrika | – |

## Regeln Epoche 1
- Sanftes Überleben: ohne Wasser/Nahrung/Holz wächst das Dorf nicht, Durst halbiert die Arbeit. Niemand stirbt.
- Gebäude mit Arbeit (Brunnen, Feld, Holzfäller) brauchen je 1 Person; freie Leute fällen angetippte Bäume.
- Brunnen neben dem Bach ×1,5. Neue Familie alle 25 s, wenn Wasser, Nahrung, Holz und Platz reichen.
- Hauptspiel-Zeit steht still; Siedlung pausiert bei offenem Fenster.
- Dauer (Simulation, schneller Spieler): ≈ 4 Minuten bis 10 Leute; Klasse geschätzt 8–10 Minuten + Ötzi-Kapitel.
- Start: Wahl «Steinzeit-Siedlung / Gegenwart» im Schwierigkeits-Dialog, **Standard «Steinzeit»** (Matty 29.11.2026).
  Tests, die direkt ins Hauptspiel wollen, tippen vorher «Gegenwart» (`[data-sd-start="gegenwart"]`).
- Zustand `S.siedlung`, geprüft beim Import (`__erzweltSiedlung.pruefen`). Test: `tests/e2e/siedlung.mjs`.

## Dauer (Simulation, schneller Spieler)
- Epoche 1 ≈ 3,5–4 min, Epoche 2 ≈ 2,5 min; Klasse geschätzt zusammen 15–20 min inkl. drei Kapitel.

## Nächste Schritte
- Epoche 3: Nebel in Sechsecken über der Weltkarte, Start in Europa, Expeditionen; Zinnmine Bisie ergänzen.
- Danach: «+CHF» über Fabriken, Auftragsbrett, sichtbar wachsende Standorte.
