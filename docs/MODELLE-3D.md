# 3D-Modelle: Liste und Bewertung

Stand 1.12.2026. Alle Modelle sind eigene, aus einfachen Formen gebaute Three.js-Gruppen (`dorf-3d.js`, `BAU`).
Galerie zum Vergleichen: im 3D-Dorf (`?dorf3d=1`) in der Konsole `__erzweltDorf3d.galerie("schmiede")`
liefert ein Bild (PNG-Adresse) des Modells allein auf einem Feld; `__erzweltDorf3d.arten()` listet alle.
Verbesserungen mit «+»: `galerie("stall+rind")`, Tiere mit «tier:»: `galerie("tier:steinbock")`.

Bewertung 1 (schwach) bis 5 (stark): Wie gut erkennt ein Kind auf dem Handy, was das Gebäude ist?

| Modell | Epoche | Note | Bemerkung |
|---|---|---|---|
| feuer | Steinzeit | 5 | Steinring, Spiess, Holzbeige |
| huette | Steinzeit | 5 | Strohdach, Pfosten, Vorplatz |
| feld | Steinzeit | 5 | Ähren, Zaun |
| brunnen | Steinzeit | 4 | Holzkasten mit Wasser |
| stall | Steinzeit | 5 | Gatter, Tiere |
| lager | Steinzeit | 4 | |
| speicher | Steinzeit | 4 | auf Stelzen, Leiter |
| holzfaeller | Steinzeit | 4 | |
| raeucher | Steinzeit | 3 → 4 | ergänzt: Fischkorb, Hackklotz mit Beil |
| jaeger | Steinzeit | 3 → 4 | ergänzt: Fellstapel, Köcher mit Pfeilen |
| steg | Steinzeit | 4 | Einbaum; ergänzt: Reuse, Schwimmer am Netz, Seilrolle, Bank |
| hasel | Steinzeit | 2 → 4 | **neu:** Strauch aus vielen Ruten, Blattbüschel, Nüsse in Hüllen |
| mine | Bronzezeit | 3 → 4 | ergänzt: Scheidehütte, Kienspan, Leiter; «+feuer» mit grossem Feuer, Glut und Rauch |
| ofen | Bronzezeit | 2 → 4 | **neu:** Schutzdach über Gussplatz, Werkbank mit Gussformen und Bronzebeilen |
| handel | Bronzezeit | 3 → 4 | ergänzt: Gestell mit Ringbarren, Matte mit Krügen, Markierpfahl mit Banner |
| keltenhaus | Eisenzeit | 5 | |
| grube | Eisenzeit | 2 → 4 | **neu:** Gruben mit rotem Aushub, Haspel, Leiter, Erzkörbe |
| koehler | Eisenzeit | 4 | Meiler |
| rennofen | Eisenzeit | 3 → 4 | **neu:** Lehmhügel am Fuss, Schutzdach über den Bälgen, Hammer, Kohlehaufen, Holz |
| schmiede | Eisenzeit | 4 | |
| wasserrad | Industrialisierung | 5 | dreht sich |
| spinnerei | Industrialisierung | 4 → 5 | **neu:** drei Fensterreihen, Treppenturm mit Uhr, Gauben, Firmenschild, Kamin mit Kranz, Handkarren |
| kontor | Industrialisierung | 2 → 5 | **neu:** Handelshaus: Steinsockel, Büro oben, Walmdach mit Lukarne und Aufzug, Rampe mit Vordach, Leiterwagen, Fässer, Laterne |
| bahnhof | Industrialisierung | 3 → 5 | **neu:** Stationsgebäude mit Vordach, Schild, Uhr, grüne Dampflok, Güterwagen, Wasserkran, Signal |
| dampf | Industrialisierung | 2 → 5 | **neu:** Backstein-Maschinenhaus, hoher Kamin, Kessel mit Feuerloch, drehendes Schwungrad |
| schule | Industrialisierung | 3 → 5 | **neu:** zweistöckig, Dachreiter mit Glocke und Uhr, Linde mit Rundbank, Reck, Schweizer Fahne |
| arbeiterhaus | Industrialisierung | 4 → 5 | **neu:** Doppelhaus mit zwei Türen, Holzschopf, Garten mit Zaun, Wäscheleine |
| haus, scheune | heute | 4 | |
| kirche | heute | 3 → 5 | ergänzt: Eckquader, Uhr auf zwei Seiten, Vordach, Friedhofsmauer, Grabkreuze, Linde |
| dorfbrunnen | heute | 2 → 4 | **neu:** Schweizer Brunnen: Steintrog, Brunnenstock mit Kugel, Röhren, Blumen |
| museum | heute | 2 → 4 | **neu:** Stollen mit Holzverbau, Lore auf Schienen, Fördergerüst mit drehendem Seilrad, Museumsbau mit Glasfront |
| unesco | heute | 3 → 4 | **neu:** Seeufer, zwei Pfahlhütten auf Plattform, Steg, Pfahlstümpfe im Wasser, Einbaum, Schilf, Tafel |
| nachbar | alle | 4 | zwei Hütten, Zaun, Fahne |
| bruecke | alle | 4 | |

## Nächste Runde

Alle Gebäude, Verbesserungen und Tiere haben jetzt mindestens Note 4 (Jagdhund grösser).
Leute: Kleidung je Epoche (Steinzeit, Bronze/Eisen, um 1870, heute); Galerie `galerie("leute:3")`, Winter `"leute:3w"`.

## Kartenbilder der Firma (Gegenwart)

Gekaufte Orte auf der Weltkarte stehen als kleine Gebäude da (`karten-gebaeude.js`). Die Modelle stehen in `dorf-3d.js` unter `KARTE`
(tagebau, salzsee, steinbruch, untertage, raffinerie, fabrik), je in drei Ausbaustufen (`galerie("karte:fabrik:2")`); nach einer Änderung neu aufnehmen:
`python3 -m http.server 4173` im Repo, dann `node scripts/karten-gebaeude.mjs` (schreibt assets/karte/*.webp und karten-gebaeude-bilder.js),
danach `node scripts/build-standalone.mjs`.

## Verbesserungen im Dorf (sichtbar am Gebäude)

Alle Verbesserungen aus siedlung.js (UPG) sind im 3D sichtbar (`UPG3D` in dorf-3d.js): Eimer (Brunnen), Pflug, Eisenschar mit Sech,
Drehmühle (Feld), Rind (Stall), Bogen mit Köcher und Jagdhund (Jäger; ohne Bogen kein Bogen), Feuersetzen (Mine), Blasebalg (Ofen),
Wagen und Boot (Handel), Salz mit Sack und Fass (Räucherhütte), Niederwald mit ausschlagenden Stöcken (Köhlerei).
Werkzeug der Leute folgt dem gekauften Beil: Steinbeil, geschliffenes Steinbeil, Kupferbeil, Bronzeaxt, Eisenaxt.
