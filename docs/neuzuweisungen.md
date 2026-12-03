# Neuzuweisungen globaler Funktionen

Erzeugt mit `node scripts/neuzuweisungen.mjs` (Ladereihenfolge aus `patches.json`).
Textbasiert: «Hülle» = der Patch merkt sich den Vorgänger und ruft ihn auf,
«Ersetzung» = neue Fassung ohne Vorgänger, «Modul» = die eine Fassung in `module/`,
«Platzhalter» = leere Definition (Kommentar «Platzhalter»), «Fassung» = die eine Datei, die ihn füllt.
Nur Funktionen mit mindestens einer Neuzuweisung.

44 Funktionen werden nach ihrer Definition neu zugewiesen, davon 33 nur noch durch ein Modul.

| Funktion | Schichten | Reihenfolge |
|---|---:|---|
| `ansichtAnwenden` | 2 | erzwelt-core.html:2826 (Definition) → module/karte.js:128 (Modul) |
| `anstellbar` | 2 | erzwelt-core.html:931 (Definition) → module/regeln.js:63 (Modul) |
| `blattFab` | 2 | erzwelt-core.html:3412 (Definition) → module/blatt.js:43 (Modul) |
| `blattFuellen` | 2 | erzwelt-core.html:3458 (Definition) → module/blatt.js:59 (Modul) |
| `blattMine` | 2 | erzwelt-core.html:3359 (Definition) → module/blatt.js:28 (Modul) |
| `blattRaff` | 2 | erzwelt-core.html:3395 (Definition) → module/blatt.js:36 (Modul) |
| `blattZu` | 2 | erzwelt-core.html:3478 (Definition) → module/blatt.js:72 (Modul) |
| `dialogZeigen` | 2 | erzwelt-core.html:3639 (Definition) → module/meldungen.js:47 (Modul) |
| `dockZeichnen` | 2 | erzwelt-core.html:3117 (Definition) → module/karte.js:117 (Modul) |
| `einstFuellen` | 2 | erzwelt-core.html:3620 (Definition) → module/meldungen.js:64 (Modul) |
| `etappeWeiter` | 2 | erzwelt-core.html:1054 (Definition) → module/regeln.js:50 (Modul) |
| `gesperrt` | 2 | erzwelt-core.html:3065 (Definition) → module/regeln.js:62 (Modul) |
| `hinweiseSetzen` | 2 | erzwelt-core.html:3282 (Definition) → module/karte.js:107 (Modul) |
| `lupeFuellen` | 2 | erzwelt-core.html:3563 (Definition) → module/wissen.js:24 (Modul) |
| `mineErlaubt` | 2 | erzwelt-core.html:3058 (Definition) → module/regeln.js:61 (Modul) |
| `naechsterSchritt` | 2 | erzwelt-core.html:3239 (Platzhalter) → module/wissen.js:36 (Modul) |
| `neuerZustand` | 2 | erzwelt-core.html:803 (Definition) → module/regeln.js:55 (Modul) |
| `notiz` | 2 | erzwelt-core.html:862 (Definition) → module/meldungen.js:32 (Modul) |
| `perkFrei` | 2 | erzwelt-core.html:873 (Platzhalter) → wissen-quiz.js:24 (Fassung) |
| `perkKosten` | 2 | erzwelt-core.html:872 (Platzhalter) → wissen-quiz.js:25 (Fassung) |
| `pinFeiern` | 2 | erzwelt-core.html:2888 (Definition) → module/karte.js:99 (Modul) |
| `pinGroesse` | 2 | erzwelt-core.html:2833 (Definition) → module/karte.js:93 (Modul) |
| `pinsZeichnen` | 2 | erzwelt-core.html:2925 (Definition) → module/karte.js:70 (Modul) |
| `produktBuchen` | 2 | erzwelt-core.html:854 (Definition) → module/regeln.js:34 (Modul) |
| `questZeichnen` | 2 | erzwelt-core.html:3251 (Definition) → module/quest.js:131 (Modul) |
| `rundeBeenden` | 2 | erzwelt-core.html:1065 (Platzhalter) → logik-fixes.js:69 (Fassung) |
| `schwierigkeitZeigen` | 2 | erzwelt-core.html:3636 (Platzhalter) → module/einfuehrung.js:24 (Modul) |
| `seiteFuellen` | 2 | erzwelt-core.html:3486 (Definition) → module/seiten.js:54 (Modul) |
| `seiteMarkt` | 2 | erzwelt-core.html:3506 (Platzhalter) → module/seiten.js:27 (Modul) |
| `seiteTeam` | 2 | erzwelt-core.html:3508 (Definition) → module/seiten.js:32 (Modul) |
| `seiteWissen` | 2 | erzwelt-core.html:3545 (Definition) → module/seiten.js:45 (Modul) |
| `seiteZiel` | 2 | erzwelt-core.html:3532 (Definition) → module/seiten.js:39 (Modul) |
| `slotSpeichern` | 2 | erzwelt-core.html:3940 (Platzhalter) → spielstaende.js:134 (Fassung) |
| `szeneFabrik` | 2 | erzwelt-core.html:578 (Platzhalter) → module/blatt.js:51 (Modul) |
| `szeneRaff` | 2 | erzwelt-core.html:576 (Platzhalter) → module/blatt.js:52 (Modul) |
| `tempoSetzen` | 2 | erzwelt-core.html:3931 (Definition) → module/meldungen.js:56 (Modul) |
| `toastsErneuern` | 2 | erzwelt-core.html:3167 (Definition) → module/meldungen.js:38 (Modul) |
| `tutorialPruefen` | 2 | erzwelt-core.html:3074 (Definition) → module/einfuehrung.js:31 (Modul) |
| `warenPreis` | 2 | erzwelt-core.html:990 (Definition) → module/regeln.js:46 (Modul) |
| `wareVerkaufen` | 2 | erzwelt-core.html:947 (Definition) → module/regeln.js:40 (Modul) |
| `wissenPraxis` | 2 | didactic-should.js:43 (Platzhalter) → knowledge-quest-flow.js:141 (Fassung) |
| `zeichnen` | 2 | erzwelt-core.html:3302 (Definition) → module/karte.js:45 (Modul) |
| `zeigeAuf` | 2 | erzwelt-core.html:2980 (Definition) → module/karte.js:87 (Modul) |
| `zuruecksetzen` | 2 | erzwelt-core.html:3991 (Platzhalter) → spielstaende.js:456 (Fassung) |

## Pro Datei

| Datei | neu zugewiesene Funktionen |
|---|---|
| module/karte.js | `ansichtAnwenden`, `dockZeichnen`, `hinweiseSetzen`, `pinFeiern`, `pinGroesse`, `pinsZeichnen`, `zeichnen`, `zeigeAuf` |
| module/regeln.js | `anstellbar`, `etappeWeiter`, `gesperrt`, `mineErlaubt`, `neuerZustand`, `produktBuchen`, `warenPreis`, `wareVerkaufen` |
| didactic-should.js | `wissenPraxis` |
| knowledge-quest-flow.js | `wissenPraxis` |
| logik-fixes.js | `rundeBeenden` |
| module/quest.js | `questZeichnen` |
| module/seiten.js | `seiteFuellen`, `seiteMarkt`, `seiteTeam`, `seiteWissen`, `seiteZiel` |
| spielstaende.js | `slotSpeichern`, `zuruecksetzen` |
| module/blatt.js | `blattFab`, `blattFuellen`, `blattMine`, `blattRaff`, `blattZu`, `szeneFabrik`, `szeneRaff` |
| module/einfuehrung.js | `schwierigkeitZeigen`, `tutorialPruefen` |
| module/wissen.js | `lupeFuellen`, `naechsterSchritt` |
| module/meldungen.js | `dialogZeigen`, `einstFuellen`, `notiz`, `tempoSetzen`, `toastsErneuern` |
| wissen-quiz.js | `perkFrei`, `perkKosten` |
