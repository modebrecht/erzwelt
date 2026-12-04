// Ladezeit-Messung: App-Start bis spielbare Epoche 1 (Steinzeit-Dorf).
// Zählt Anfragen (eigene und fremde), misst Zeitpunkte und lange Rechenpausen (Long Tasks > 50 ms).
// Zwei Profile: «schnell» (ungedrosselt) und «schulpc» (CPU 4× langsamer, Netz 10 Mbit/s, 40 ms Latenz).
// Aufruf: NODE_PATH=$(npm root -g) node tests/perf/start-messung.mjs [url]   (Server: python3 -m http.server 4173)
import { createRequire } from "node:module";
import zlib from "node:zlib";
import fs from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
// HANDY=1: Handy hochkant (412 × 915, Pixeldichte 2.625, Touch), Profil «handy» = CPU 6× langsamer, Netz 4G (9 Mbit/s, 80 ms)
const HANDY = !!process.env.HANDY;
const GERAET = HANDY ? {viewport:{width:412, height:915}, deviceScaleFactor:2.625, isMobile:true, hasTouch:true} : {viewport:{width:1280, height:720}};
const url = process.argv[2] || "http://127.0.0.1:4173/index.html";
const PROFILE = HANDY ? {
  handy:{cpu:6, netz:{offline:false, latency:80, downloadThroughput:9e6 / 8, uploadThroughput:3e6 / 8}}
} : {
  schnell:{cpu:1, netz:null},
  schulpc:{cpu:4, netz:{offline:false, latency:40, downloadThroughput:10e6 / 8, uploadThroughput:5e6 / 8}}
};
const ms = n => Math.round(n);

async function messen(name, prof){
  const browser = await chromium.launch({args:["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]});
  const ctx = await browser.newContext(GERAET);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", {cacheDisabled:true});
  if (prof.netz) await cdp.send("Network.emulateNetworkConditions", prof.netz);
  if (prof.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", {rate:prof.cpu});
  const anfragen = [];
  page.on("requestfinished", async r => { const s = await r.sizes().catch(() => null); anfragen.push({url:r.url(), typ:r.resourceType(), bytes:s ? s.responseBodySize + s.responseHeadersSize : 0, ok:true}); });
  page.on("requestfailed", r => anfragen.push({url:r.url(), typ:r.resourceType(), bytes:0, ok:false, fehler:r.failure()?.errorText}));
  await page.addInitScript(() => {
    window.__lang = []; window.__marke = {};
    try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lang.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({type:"longtask", buffered:true}); } catch {}
  });
  const t0 = Date.now();
  await page.goto(url, {waitUntil:"load", timeout:120000});
  const nav = await page.evaluate(() => { const n = performance.getEntriesByType("navigation")[0], p = performance.getEntriesByType("paint");
    return {dcl:n.domContentLoadedEventEnd, load:n.loadEventEnd, fcp:p.find(x => x.name === "first-contentful-paint")?.startTime}; });
  await page.locator("#spielmenue-neu").waitFor({state:"visible", timeout:120000});
  const menue = await page.evaluate(() => performance.now());
  await page.locator("#spielmenue-neu").click();
  await page.waitForTimeout(300);
  if (await page.locator("#bilder-intro").isVisible()) await page.keyboard.press("Escape");
  const wahl = await page.evaluate(() => performance.now());
  // Knöpfe direkt auslösen, sobald sie da sind: Playwright wartet sonst, bis Einblend-Animationen fertig sind –
  // ein Mensch kann früher tippen, das wäre keine Ladezeit
  const tippen = async sel => { await page.waitForFunction(s => [...document.querySelectorAll(s)].some(b => b.offsetParent), sel, {timeout:120000});
    await page.evaluate(s => [...document.querySelectorAll(s)].find(b => b.offsetParent).click(), sel); };
  await page.waitForFunction(() => [...document.querySelectorAll("#d-wahlen button")].some(b => /Einfach/.test(b.textContent) && b.offsetParent), null, {timeout:120000});
  await page.evaluate(() => [...document.querySelectorAll("#d-wahlen button")].find(b => /Einfach/.test(b.textContent) && b.offsetParent).click());
  await page.waitForFunction(() => !document.getElementById("siedlung")?.hidden, null, {timeout:120000});
  await tippen('[data-sd-tun="name-los"]');
  // spielbar: Dorf sichtbar und zwei Bilder gezeichnet (3D: Canvas da)
  await page.waitForFunction(() => document.querySelector(".sd-kopf") && !document.querySelector(".sd-zeitsprung:not([hidden])"), null, {timeout:120000});
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const dorf = await page.evaluate(() => performance.now());
  const dreiD = await page.evaluate(() => !!document.querySelector("#siedlung canvas"));
  await page.waitForTimeout(3000);   // 3 s spielen: Rechenpausen im laufenden Dorf
  const spiel = await page.evaluate(() => performance.now());
  const lang = await page.evaluate(() => window.__lang);
  const speicher = await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null);
  await browser.close();
  const eigen = anfragen.filter(a => /127\.0\.0\.1|localhost|vercel\.app/.test(a.url)), fremd = anfragen.filter(a => !eigen.includes(a) && !a.url.startsWith("data:") && !a.url.startsWith("blob:"));
  const summe = (l, a, b) => l.filter(e => e[0] >= a && e[0] < b).reduce((s, e) => s + e[1], 0);
  return {name, wand:Date.now() - t0, fcp:ms(nav.fcp), dcl:ms(nav.dcl), load:ms(nav.load), menue:ms(menue), dorf:ms(dorf - wahl), dreiD,
    anfragen:anfragen.length, eigene:eigen.length, eigeneKB:Math.round(eigen.reduce((s, a) => s + a.bytes, 0) / 1024),
    fremde:fremd.map(a => `${a.ok ? "ok" : "FEHLER " + a.fehler} ${a.url.slice(0, 90)}`),
    typen:Object.fromEntries(Object.entries(anfragen.reduce((m, a) => (m[a.typ] = (m[a.typ] || 0) + 1, m), {}))),
    langeTasks:{start:summe(lang, 0, menue), startMax:Math.max(0, ...lang.filter(e => e[0] < menue).map(e => e[1])),
      dorf:summe(lang, wahl, dorf), dorfMax:Math.max(0, ...lang.filter(e => e[0] >= wahl && e[0] < dorf).map(e => e[1])),
      spiel3s:summe(lang, dorf, spiel), anzahlSpiel:lang.filter(e => e[0] >= dorf).length},
    speicherMB:speicher};
}

const datei = new URL(url).pathname === "/index.html" ? "index.html" : null;   // ?dorf3d=1: Dorf in 3D wie auf echten Geräten (im Test sonst 2D)
if (datei && fs.existsSync(datei)){
  const roh = fs.readFileSync(datei);
  console.log(`index.html: ${(roh.length / 1024).toFixed(0)} KB roh, gzip ${(zlib.gzipSync(roh, {level:9}).length / 1024).toFixed(0)} KB, brotli ${(zlib.brotliCompressSync(roh).length / 1024).toFixed(0)} KB`);
}
for (const [name, prof] of Object.entries(PROFILE)) console.log(JSON.stringify(await messen(name, prof), null, 1));
