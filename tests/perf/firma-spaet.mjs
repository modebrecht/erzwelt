// Firma im späteren Spiel: alle Minen, Raffinerien und zwei Fabriken in Betrieb, Tempo 4×, Schul-PC (CPU 4× gedrosselt).
// Aufruf: NODE_PATH=$(npm root -g) node tests/perf/firma-spaet.mjs [URL]   (Server: node tests/perf/server.mjs 4174)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const URL = process.argv[2] || "http://127.0.0.1:4174/index.html";
const b = await chromium.launch(); const ctx = await b.newContext({viewport:{width:1280, height:720}}); const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
await page.goto(URL); await page.locator("#spielmenue-neu").click();
if (await page.locator("#bilder-intro").isVisible()) await page.locator("#bilder-intro .intro-sprung").evaluate(b => b.click());
await page.locator(".sd-startwahl").evaluate(d => { d.open = true; });
await page.locator(".sd-code input").fill("GW4XR"); await page.locator(".sd-code-einloesen").click();
await page.locator("#d-wahlen").getByRole("button", {name:/^Mittel/}).click();
if (await page.locator("#bilder-intro").isVisible()) await page.locator("#bilder-intro .intro-sprung").evaluate(b => b.click());
await page.evaluate(() => {
  if (S.nebel) S.nebel.offen = ["europa", "afrika", "asien", "nordamerika", "suedamerika", "australien"];
  for (const m of MINEN) S.minen[m.id] = {arbeiter:8, stufe:2, zufriedenheit:70, stillBis:0, malus:1, malusBis:0, ausbau:1, sicherheit:true, nachweis:true};
  for (const r of RAFF_ORTE) S.raff[r.id] = {arbeiter:4, ausbau:1};
  S.fabriken = [{produkt:"kabel", land:"deutschland", arbeiter:4, restbau:0}, {produkt:"kabel", land:"china", arbeiter:4, restbau:0}];
  S.geld = 5e7; zeichnen();
});
// offene Fenster (Einstieg) schliessen, bis das Spiel läuft
for (let k = 0; k < 8 && await page.evaluate(() => modalOffen); k++){ await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  if (await page.evaluate(() => modalOffen)) await page.evaluate(() => document.querySelector("#modal button:last-of-type, .modal button.primaer, .modal button")?.click()); await page.waitForTimeout(300); }
await page.evaluate(() => { window.__erzweltKarteTeile?.ersterBlickJetzt?.(); tempoSetzen(4); });
console.log("Fenster offen:", await page.evaluate(() => modalOffen), "Tag", await page.evaluate(() => S.tag));
await page.waitForTimeout(4000);
await cdp.send("Emulation.setCPUThrottlingRate", {rate:4});
await page.evaluate(() => { window.__b = []; window.__l = []; let t = performance.now(); const f = n => { __b.push(n - t); t = n; requestAnimationFrame(f); }; requestAnimationFrame(f);
  new PerformanceObserver(l => l.getEntries().forEach(e => __l.push(e.duration))).observe({type:"longtask"}); });
await page.waitForTimeout(15000);
const r = await page.evaluate(() => { const s = [...__b].sort((a, b) => a - b); const q = x => Math.round(s[Math.floor(s.length * x)] || 0);
  return {bilder:s.length, p50:q(.5), p95:q(.95), pausen15s:Math.round(__l.reduce((a, b) => a + b, 0)), laengste:Math.round(Math.max(0, ...__l)), pins:document.querySelectorAll("#welt .pin").length, knoten:document.querySelectorAll("#welt *").length}; });
console.log("Firma spät, Schul-PC:", JSON.stringify(r));
await b.close();
