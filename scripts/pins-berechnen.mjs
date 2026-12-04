#!/usr/bin/env node
/* Pin-Positionen der Weltkarte vorberechnen (pins-im-land.js).
   Die Rechnung hängt nur von festen Daten ab (Orte, Länderformen, Regeln). Im Browser kostete sie beim ersten Blick
   auf die Firma-Karte am Schul-PC fast 2 s am Stück. Darum rechnet dieses Skript sie einmal und schreibt
   pins-positionen.js. Stimmt die Prüfsumme im Spiel nicht mehr (Orte oder Karte geändert), rechnet das Spiel wie
   früher selbst; tests/e2e/karten-gebaeude.mjs meldet das.

   Aufruf:  node scripts/pins-berechnen.mjs            (baut index.html, rechnet, schreibt, baut neu)
            node scripts/pins-berechnen.mjs --pruefen  (nur prüfen, ob pins-positionen.js passt) */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(root, "tests/perf/x.mjs"));
const { chromium } = require("playwright");
const pruefen = process.argv.includes("--pruefen");
const bauen = () => execFileSync(process.execPath, [path.join(root, "scripts/build-standalone.mjs")], {cwd:root, stdio:"ignore"});

if (!pruefen) bauen();
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(path.join(root, "index.html")).href);
await page.waitForFunction(() => window.__erzweltKarteTeile?.pinsAusrichten);
const daten = await page.evaluate(neu => {
  const T = window.__erzweltKarteTeile;
  if (neu) T.pinsAusrichten(true);
  const ids = Object.keys(ORT);   // eslint-disable-line no-undef
  return {pruefsumme:T.pinsPruefsumme, vorberechnet:T.pinsVorberechnet,
    pos:Object.fromEntries(ids.map(id => [id, POS[id].map(v => Math.round(v * 100) / 100)]))};   // eslint-disable-line no-undef
}, !pruefen);
await browser.close();

if (pruefen){
  if (!daten.vorberechnet){ console.error("pins-positionen.js passt nicht mehr: node scripts/pins-berechnen.mjs"); process.exit(1); }
  console.log("pins-positionen.js passt (" + Object.keys(daten.pos).length + " Pins)");
} else {
  const zeilen = Object.entries(daten.pos).map(([id, [x, y]]) => `    ${JSON.stringify(id)}:[${x},${y}]`).join(",\n");
  writeFileSync(path.join(root, "pins-positionen.js"), `"use strict";
/* Vorberechnete Pin-Positionen der Weltkarte. Erzeugt von scripts/pins-berechnen.mjs, nicht von Hand ändern. */
window.ERZWELT_PINS = {
  pruefsumme:${JSON.stringify(daten.pruefsumme)},
  pos:{
${zeilen}
  }
};
`);
  bauen();
  console.log(`pins-positionen.js geschrieben: ${Object.keys(daten.pos).length} Pins, Prüfsumme ${daten.pruefsumme}`);
}
