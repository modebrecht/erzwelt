// Firma-Karte: Zoomen und Verschieben am Schul-PC (CPU 4× gedrosselt). Aufruf: NODE_PATH=$(npm root -g) node tests/perf/karte-zoom.mjs  (Server: node tests/perf/server.mjs 4174)
import { createRequire } from "node:module"; const require = createRequire("/home/claude/erzwelt/tests/perf/x.mjs"); const { chromium } = require("playwright");
const b = await chromium.launch(); const ctx = await b.newContext({viewport:{width:1280, height:720}}); const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
await p.goto("http://127.0.0.1:4174/index.html"); await p.locator("#spielmenue-neu").click(); await p.waitForTimeout(400);
if (await p.locator("#bilder-intro").isVisible()) await p.keyboard.press("Escape");
await p.waitForFunction(() => [...document.querySelectorAll("#d-wahlen button")].some(b => /Einfach/.test(b.textContent) && b.offsetParent));
await p.evaluate(() => [...document.querySelectorAll("#d-wahlen button")].find(b => /Einfach/.test(b.textContent) && b.offsetParent).click());
await p.waitForFunction(() => !document.getElementById("siedlung")?.hidden); await p.evaluate(() => document.querySelector('[data-sd-tun="name-los"]').click());
for (const [t, e] of [["bronzezeit-los", 2], ["eisenzeit-los", 3], ["industrie-los", 4]]){ await p.evaluate(t => __erzweltSiedlung.tun(t), t); await p.waitForFunction(e => S.siedlung.epoche === e, e); await p.waitForTimeout(300); }
await p.evaluate(() => __erzweltSiedlung.tun("gegenwart")); await p.waitForFunction(() => document.getElementById("siedlung")?.hidden && !window.__erzweltKarteTeile?.ersterBlick?.length, null, {timeout:60000});
await p.waitForTimeout(3000);
if (process.env.OFFEN) await p.evaluate(() => { S.nebel.offen = ["europa","afrika","asien","nordamerika","suedamerika","australien"]; });
await p.evaluate(() => document.querySelectorAll(".nebel-frage, #nebel-frage").forEach(e => e.remove()));
await cdp.send("Emulation.setCPUThrottlingRate", {rate:4});
await p.evaluate(() => { window.__b = []; window.__l = []; let t = performance.now(); const f = n => { __b.push(n - t); t = n; requestAnimationFrame(f); }; requestAnimationFrame(f);
  new PerformanceObserver(l => l.getEntries().forEach(e => __l.push(e.duration))).observe({type:"longtask"}); });
const messen = async (name, fn) => { await p.evaluate(() => { __b.length = 0; __l.length = 0; }); const t = Date.now(); await fn(); await p.waitForTimeout(300);
  const r = await p.evaluate(() => { const s = [...__b].sort((a, b) => a - b); const q = x => Math.round(s[Math.floor(s.length * x)] || 0); return {bilder:s.length, p50:q(.5), p95:q(.95), max:Math.round(s.at(-1) || 0), pausen:Math.round(__l.reduce((a, b) => a + b, 0))}; });
  console.log(name.padEnd(22), JSON.stringify(r), (Date.now() - t) + " ms"); };
const W = await p.evaluate(() => { const r = document.getElementById("sicht").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
await messen("Zoom rein (Rad)", async () => { await p.mouse.move(...W); for (let k = 0; k < 10; k++){ await p.mouse.wheel(0, -200); await p.waitForTimeout(60); } });
await messen("Verschieben (Ziehen)", async () => { await p.mouse.move(...W); await p.mouse.down(); for (let k = 0; k < 40; k++){ await p.mouse.move(W[0] - k * 12, W[1] - k * 5); } await p.mouse.up(); });
await messen("Zoom raus (Rad)", async () => { for (let k = 0; k < 10; k++){ await p.mouse.wheel(0, 200); await p.waitForTimeout(60); } });
await messen("Stehen 3 s", async () => { await p.waitForTimeout(3000); });
await b.close();
