// Lange Spielzeit: Speicher, Seitenelemente, Ereignis-Listener, laufende Animationen über mehrere Minuten.
// Dorf (Steinzeit, Tempo hoch) und Firma (25 Minen, Tempo 4). Ungedrosselt, damit viele Spieltage vergehen.
// Aufruf: NODE_PATH=$(npm root -g) node tests/perf/langzeit.mjs [URL] [Sekunden je Teil, Standard 120]
import { createRequire } from "node:module";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const URL = process.argv[2] || "http://127.0.0.1:4174/index.html", DAUER = +(process.argv[3] || 120) * 1000;
const b = await chromium.launch({args:["--js-flags=--expose-gc"]}); const ctx = await b.newContext({viewport:{width:1280, height:720}});
const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); await cdp.send("Performance.enable");
const fehler = []; page.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
const probe = async name => {
  await page.evaluate(() => window.gc?.());
  const m = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(x => [x.name, x.value]));
  const extra = await page.evaluate(() => ({anim:document.getAnimations().length, tag:S?.tag, ls:JSON.stringify(localStorage).length}));
  return {name, heapMB:+(m.JSHeapUsedSize / 1e6).toFixed(1), knoten:m.Nodes, listener:m.JSEventListeners, layout:m.LayoutObjects, dokumente:m.Documents, ...extra};
};
const zeilen = [];
const laufen = async (teil, schritte) => { for (let k = 0; k <= schritte; k++){ zeilen.push({teil, ...(await probe(teil + " " + Math.round(k * DAUER / schritte / 1000) + " s"))}); if (k < schritte) await page.waitForTimeout(DAUER / schritte); } };
// Dorf
await page.goto(URL); await page.locator("#spielmenue-neu").click(); await page.waitForTimeout(400);
if (await page.locator("#bilder-intro").isVisible()) await page.keyboard.press("Escape");
await page.waitForFunction(() => [...document.querySelectorAll("#d-wahlen button")].some(b => /Einfach/.test(b.textContent) && b.offsetParent));
await page.evaluate(() => [...document.querySelectorAll("#d-wahlen button")].find(b => /Einfach/.test(b.textContent) && b.offsetParent).click());
await page.waitForFunction(() => !document.getElementById("siedlung")?.hidden); await page.evaluate(() => document.querySelector('[data-sd-tun="name-los"]').click());
await page.evaluate(() => { const t = document.querySelector('[data-sd-tun="tempo"], .sd-tempo'); for (let k = 0; k < 3; k++) t?.click(); });
await page.waitForTimeout(2000);
await laufen("Dorf", 4);
// Firma
await page.evaluate(() => { for (const [t] of [["bronzezeit-los"], ["eisenzeit-los"], ["industrie-los"]]) __erzweltSiedlung.tun(t); });
await page.waitForTimeout(1500);
await page.evaluate(() => __erzweltSiedlung.tun("gegenwart")); await page.waitForFunction(() => document.getElementById("siedlung")?.hidden, null, {timeout:30000}).catch(() => {});
await page.waitForTimeout(2000);
await page.evaluate(() => {
  if (S.nebel) S.nebel.offen = ["europa", "afrika", "asien", "nordamerika", "suedamerika", "australien"];
  for (const m of MINEN) S.minen[m.id] = {arbeiter:8, stufe:2, zufriedenheit:70, stillBis:0, malus:1, malusBis:0, ausbau:1, sicherheit:true, nachweis:true};
  for (const r of RAFF_ORTE) S.raff[r.id] = {arbeiter:4, ausbau:1};
  S.fabriken = [{produkt:"kabel", land:"deutschland", arbeiter:4, restbau:0}, {produkt:"kabel", land:"china", arbeiter:4, restbau:0}];
  S.geld = 5e7; zeichnen();
  setInterval(() => { if (modalOffen) document.querySelector("#d-wahlen .wahl")?.click(); if (typeof tempo !== "undefined" && tempo !== 4 && !modalOffen) tempoSetzen(4); }, 400);
  window.__erzweltKarteTeile?.ersterBlickJetzt?.();
});
await page.waitForTimeout(3000);
await laufen("Firma", 4);
await b.close();
console.log(fehler.length ? "FEHLER: " + fehler.join(" | ") : "keine Fehler");
console.log("Zeitpunkt".padEnd(14), "Tag  Heap MB  Knoten  Listener  Layout  Animationen  Speicher KB");
for (const z of zeilen) console.log(z.name.padEnd(14), String(z.tag).padStart(4), String(z.heapMB).padStart(7), String(z.knoten).padStart(7), String(z.listener).padStart(9), String(z.layout).padStart(7), String(z.anim).padStart(12), String(Math.round(z.ls / 1024)).padStart(11));
