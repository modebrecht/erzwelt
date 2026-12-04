// Leistung ab Epoche 1: jede Epoche spielen (Bildrate, Ruckler), Zeitsprünge und erster Wechsel in die Firma.
// Profile: «schnell» und «schulpc» (CPU 4× langsamer). Server: node tests/perf/server.mjs (Port 4174).
// Aufruf: NODE_PATH=$(npm root -g) node tests/perf/epochen-messung.mjs [url] [sekunden pro Epoche = 20]
// Kennzahlen je Abschnitt: Bild p50/p95 (ms zwischen zwei Bildern), Ruckler = Bilder über 50 ms,
// Pausen = Summe/längste Rechenpause über 50 ms, Speicher (JS-Heap) am Ende.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
// HANDY=1: Handy hochkant (412 × 915, Pixeldichte 2.625, Touch), Profil «handy» = CPU 6× langsamer, Netz 4G (9 Mbit/s, 80 ms)
const HANDY = !!process.env.HANDY;
const GERAET = HANDY ? {viewport:{width:412, height:915}, deviceScaleFactor:2.625, isMobile:true, hasTouch:true} : {viewport:{width:1280, height:720}};
const url = process.argv[2] || "http://127.0.0.1:4174/index.html";
const SPIEL = +(process.argv[3] || 20) * 1000;

async function lauf(name, cpu){
  const browser = await chromium.launch({args:["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]});
  const ctx = await browser.newContext(GERAET);
  const page = await ctx.newPage();
  const fehler = []; page.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
  const cdp = await ctx.newCDPSession(page);
  await page.addInitScript(() => {
    window.__lang = []; window.__bilder = [];
    try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lang.push([e.startTime, e.duration]))).observe({type:"longtask", buffered:true}); } catch {}
    let vor = 0; const f = t => { if (vor) window.__bilder.push([t, t - vor]); vor = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
  });
  await page.goto(url, {waitUntil:"load"});
  if (cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", {rate:cpu});
  await page.locator("#spielmenue-neu").click(); await page.waitForTimeout(400);
  if (await page.locator("#bilder-intro").isVisible()) await page.keyboard.press("Escape");
  await page.waitForFunction(() => [...document.querySelectorAll("#d-wahlen button")].some(b => /Einfach/.test(b.textContent) && b.offsetParent));
  await page.evaluate(() => [...document.querySelectorAll("#d-wahlen button")].find(b => /Einfach/.test(b.textContent) && b.offsetParent).click());
  await page.waitForFunction(() => !document.getElementById("siedlung")?.hidden);
  await page.evaluate(() => document.querySelector('[data-sd-tun="name-los"]').click());
  const jetzt = () => page.evaluate(() => performance.now());
  const zeilen = [];
  const auswerten = async (abschnitt, a, b, extra = {}) => {
    const r = await page.evaluate(([a, b]) => {
      const bild = window.__bilder.filter(([t]) => t >= a && t < b).map(x => x[1]).sort((x, y) => x - y);
      const lang = window.__lang.filter(([t]) => t >= a && t < b);
      const q = p => bild.length ? Math.round(bild[Math.min(bild.length - 1, Math.floor(bild.length * p))]) : null;
      return {bilder:bild.length, p50:q(.5), p95:q(.95), ruckler:bild.filter(x => x > 50).length,
        pausen:Math.round(lang.reduce((s, x) => s + x[1], 0)), laengste:Math.round(Math.max(0, ...lang.map(x => x[1]))),
        mb:performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null};
    }, [a, b]);
    zeilen.push({abschnitt, ...extra, ...r});
  };
  const spielen = async abschnitt => { const a = await jetzt(); await page.waitForTimeout(SPIEL); await auswerten(abschnitt, a, await jetzt()); };
  // Zeitsprung: Dauer des Aufrufs (synchron) und Pausen in den 3 s danach
  const sprung = async (abschnitt, tun, warten) => {
    const a = await jetzt();
    const ms = await page.evaluate(t => { const s = performance.now(); __erzweltSiedlung.tun(t); return Math.round(performance.now() - s); }, tun);
    if (warten) await page.waitForFunction(warten, null, {timeout:60000});
    const fertig = await jetzt();
    await page.waitForTimeout(3000);
    await auswerten(abschnitt, a, await jetzt(), {aufruf:ms, bisFertig:Math.round(fertig - a)});
  };
  await page.waitForFunction(() => document.querySelector(".sd-kopf"));
  await spielen("Steinzeit spielen");
  await sprung("→ Bronzezeit", "bronzezeit-los", () => S.siedlung.epoche === 2);
  await spielen("Bronzezeit spielen");
  await sprung("→ Eisenzeit", "eisenzeit-los", () => S.siedlung.epoche === 3);
  await spielen("Eisenzeit spielen");
  await sprung("→ Industrialisierung", "industrie-los", () => S.siedlung.epoche === 4);
  await spielen("Industrie spielen");
  // Gegenwart: Dorf weg, Weltkarte erstmals sichtbar (Pins ins Land, Landschaft: module/karte.js ersterBlick)
  await sprung("→ Firma (erster Blick Karte)", "gegenwart", () => document.getElementById("siedlung")?.hidden && !window.__erzweltKarteTeile?.ersterBlick?.length);
  await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close?.()); if (typeof tempoSetzen === "function") tempoSetzen(1); });
  await spielen("Firma spielen");
  const dreiD = await page.evaluate(() => !!document.querySelector("#siedlung canvas"));
  await browser.close();
  return {name, zeilen, fehler, dreiD};
}

for (const [name, cpu] of HANDY ? [["handy", 6]] : [["schnell", 1], ["schulpc", 4]]){
  const r = await lauf(name, cpu);
  console.log(`\n== ${name}${r.fehler.length ? "  FEHLER: " + r.fehler.join(" | ") : ""}`);
  console.log("Abschnitt".padEnd(30), "Aufruf  fertig | Bilder p50 p95 Ruckler | Pausen längste | MB");
  for (const z of r.zeilen) console.log(z.abschnitt.padEnd(30), String(z.aufruf ?? "").padStart(6), String(z.bisFertig ?? "").padStart(7), "|",
    String(z.bilder).padStart(6), String(z.p50).padStart(3), String(z.p95).padStart(4), String(z.ruckler).padStart(7), "|", String(z.pausen).padStart(6), String(z.laengste).padStart(7), "|", z.mb);
}
