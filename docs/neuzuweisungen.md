# Neuzuweisungen globaler Funktionen

Erzeugt mit `node scripts/neuzuweisungen.mjs` (Ladereihenfolge aus `patches.json`).
Textbasiert: «Hülle» = der Patch merkt sich den Vorgänger und ruft ihn auf,
«Ersetzung» = neue Fassung ohne Vorgänger, «Modul» = die eine Fassung in `module/`.
Nur Funktionen mit mindestens einer Neuzuweisung.

54 Funktionen werden nach ihrer Definition neu zugewiesen, davon 28 nur noch durch ein Modul.

| Funktion | Schichten | Reihenfolge |
|---|---:|---|
| `produktBuchen` | 3 | erzwelt-core.html:920 (Definition) → produktentdeckungen.js:17 (Hülle) → geld-sichtbar.js:21 (Hülle) |
| `ansichtAnwenden` | 2 | erzwelt-core.html:2953 (Definition) → module/karte.js:121 (Modul) |
| `anstellbar` | 2 | erzwelt-core.html:997 (Definition) → einfuehrung.js:307 (Hülle) |
| `beispielKette` | 2 | didactic-should.js:154 (Definition) → performance-pass.js:89 (Hülle) |
| `blattFab` | 2 | erzwelt-core.html:3578 (Definition) → module/blatt.js:43 (Modul) |
| `blattFuellen` | 2 | erzwelt-core.html:3624 (Definition) → module/blatt.js:58 (Modul) |
| `blattMine` | 2 | erzwelt-core.html:3525 (Definition) → module/blatt.js:28 (Modul) |
| `blattRaff` | 2 | erzwelt-core.html:3561 (Definition) → module/blatt.js:36 (Modul) |
| `blattZu` | 2 | erzwelt-core.html:3644 (Definition) → module/blatt.js:71 (Modul) |
| `dialogZeigen` | 2 | erzwelt-core.html:3830 (Definition) → module/meldungen.js:47 (Modul) |
| `didaktikMigration` | 2 | didactic-model.js:164 (Definition) → performance-pass.js:27 (Hülle) |
| `dockZeichnen` | 2 | erzwelt-core.html:3244 (Definition) → module/karte.js:110 (Modul) |
| `einstFuellen` | 2 | erzwelt-core.html:3786 (Definition) → module/meldungen.js:64 (Modul) |
| `etappeWeiter` | 2 | erzwelt-core.html:1181 (Definition) → logik-fixes.js:67 (Hülle) |
| `gesperrt` | 2 | erzwelt-core.html:3192 (Definition) → einfuehrung.js:235 (Hülle) |
| `hinweiseSetzen` | 2 | erzwelt-core.html:3448 (Definition) → module/karte.js:100 (Modul) |
| `ikonLohn` | 2 | erzwelt-core.html:451 (Definition) → didactic-model.js:68 (Ersetzung) |
| `lieferwegZeichnen` | 2 | didactic-should.js:167 (Definition) → performance-pass.js:100 (Hülle) |
| `lupeFuellen` | 2 | erzwelt-core.html:3729 (Definition) → module/wissen.js:24 (Modul) |
| `marktBewegen` | 2 | erzwelt-core.html:1174 (Definition) → didactic-model.js:185 (Ersetzung) |
| `matPreis` | 2 | erzwelt-core.html:1031 (Definition) → didactic-model.js:186 (Ersetzung) |
| `mineErlaubt` | 2 | erzwelt-core.html:3185 (Definition) → einfuehrung.js:230 (Hülle) |
| `naechsterSchritt` | 2 | erzwelt-core.html:3366 (Definition) → module/wissen.js:36 (Modul) |
| `neuerZustand` | 2 | erzwelt-core.html:869 (Definition) → einfuehrung.js:202 (Hülle) |
| `notiz` | 2 | erzwelt-core.html:928 (Definition) → module/meldungen.js:32 (Modul) |
| `perkFrei` | 2 | erzwelt-core.html:939 (Definition) → wissen-quiz.js:24 (Ersetzung) |
| `perkKosten` | 2 | erzwelt-core.html:938 (Definition) → wissen-quiz.js:25 (Ersetzung) |
| `pinFeiern` | 2 | erzwelt-core.html:3015 (Definition) → module/karte.js:92 (Modul) |
| `pinGroesse` | 2 | erzwelt-core.html:2960 (Definition) → module/karte.js:86 (Modul) |
| `pinsZeichnen` | 2 | erzwelt-core.html:3052 (Definition) → module/karte.js:70 (Modul) |
| `questZeichnen` | 2 | erzwelt-core.html:3417 (Definition) → module/quest.js:131 (Modul) |
| `rufAnpassen` | 2 | erzwelt-core.html:1165 (Definition) → didactic-model.js:189 (Ersetzung) |
| `rundeBeenden` | 2 | erzwelt-core.html:1192 (Definition) → logik-fixes.js:72 (Ersetzung) |
| `schwierigkeitZeigen` | 2 | erzwelt-core.html:3802 (Definition) → module/einfuehrung.js:24 (Modul) |
| `seiteFuellen` | 2 | erzwelt-core.html:3652 (Definition) → module/seiten.js:54 (Modul) |
| `seiteMarkt` | 2 | erzwelt-core.html:3672 (Definition) → module/seiten.js:27 (Modul) |
| `seiteTeam` | 2 | erzwelt-core.html:3674 (Definition) → module/seiten.js:32 (Modul) |
| `seiteWissen` | 2 | erzwelt-core.html:3711 (Definition) → module/seiten.js:45 (Modul) |
| `seiteZiel` | 2 | erzwelt-core.html:3698 (Definition) → module/seiten.js:39 (Modul) |
| `shouldMigration` | 2 | didactic-should.js:34 (Definition) → performance-pass.js:38 (Hülle) |
| `slotSpeichern` | 2 | erzwelt-core.html:4131 (Definition) → spielstaende.js:134 (Ersetzung) |
| `speichern` | 2 | erzwelt-core.html:4132 (Definition) → performance-pass.js:61 (Hülle) |
| `szeneFabrik` | 2 | erzwelt-core.html:608 (Definition) → transformation-animations.js:143 (Ersetzung) |
| `szeneRaff` | 2 | erzwelt-core.html:579 (Definition) → module/blatt.js:51 (Modul) |
| `tagVor` | 2 | erzwelt-core.html:1075 (Definition) → didactic-should.js:103 (Ersetzung) |
| `tempoSetzen` | 2 | erzwelt-core.html:4122 (Definition) → module/meldungen.js:56 (Modul) |
| `toastsErneuern` | 2 | erzwelt-core.html:3294 (Definition) → module/meldungen.js:38 (Modul) |
| `tutorialPruefen` | 2 | erzwelt-core.html:3201 (Definition) → module/einfuehrung.js:31 (Modul) |
| `warenPreis` | 2 | erzwelt-core.html:1060 (Definition) → produktentwicklung.js:68 (Hülle) |
| `wareVerkaufen` | 2 | erzwelt-core.html:1013 (Definition) → premium-spielgefuehl.js:221 (Hülle) |
| `wissenPraxis` | 2 | didactic-should.js:41 (Definition) → knowledge-quest-flow.js:141 (Ersetzung) |
| `zeichnen` | 2 | erzwelt-core.html:3468 (Definition) → module/karte.js:45 (Modul) |
| `zeigeAuf` | 2 | erzwelt-core.html:3107 (Definition) → nebel.js:273 (Hülle) |
| `zuruecksetzen` | 2 | erzwelt-core.html:4159 (Definition) → spielstaende.js:456 (Ersetzung) |

## Pro Datei

| Datei | neu zugewiesene Funktionen |
|---|---|
| module/karte.js | `ansichtAnwenden`, `dockZeichnen`, `hinweiseSetzen`, `pinFeiern`, `pinGroesse`, `pinsZeichnen`, `zeichnen` |
| didactic-model.js | `ikonLohn`, `marktBewegen`, `matPreis`, `rufAnpassen` |
| didactic-should.js | `tagVor` |
| performance-pass.js | `beispielKette`, `didaktikMigration`, `lieferwegZeichnen`, `shouldMigration`, `speichern` |
| transformation-animations.js | `szeneFabrik` |
| knowledge-quest-flow.js | `wissenPraxis` |
| logik-fixes.js | `etappeWeiter`, `rundeBeenden` |
| produktentwicklung.js | `warenPreis` |
| premium-spielgefuehl.js | `wareVerkaufen` |
| einfuehrung.js | `anstellbar`, `gesperrt`, `mineErlaubt`, `neuerZustand` |
| module/quest.js | `questZeichnen` |
| module/seiten.js | `seiteFuellen`, `seiteMarkt`, `seiteTeam`, `seiteWissen`, `seiteZiel` |
| produktentdeckungen.js | `produktBuchen` |
| spielstaende.js | `slotSpeichern`, `zuruecksetzen` |
| module/blatt.js | `blattFab`, `blattFuellen`, `blattMine`, `blattRaff`, `blattZu`, `szeneRaff` |
| module/einfuehrung.js | `schwierigkeitZeigen`, `tutorialPruefen` |
| module/wissen.js | `lupeFuellen`, `naechsterSchritt` |
| module/meldungen.js | `dialogZeigen`, `einstFuellen`, `notiz`, `tempoSetzen`, `toastsErneuern` |
| wissen-quiz.js | `perkFrei`, `perkKosten` |
| nebel.js | `zeigeAuf` |
| geld-sichtbar.js | `produktBuchen` |
