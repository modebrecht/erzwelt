// Fenster und seltene Abläufe messen: Markt, Team, Ziel, Wissen, Ort-Fenster, Einstellungen, Verlauf, Spielstand laden,
// Zertifikat (PDF), Dorf «heute». Pro Ablauf: Dauer des Aufrufs, Pausen über 50 ms in den 1,5 s danach.
// Aufruf: NODE_PATH=$(npm root -g) node tests/perf/fenster-messung.mjs [URL]   (HANDY=1: Handy-Profil)
// Server: node tests/perf/server.mjs 4174
import { createRequire } from "node:module";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const URL = process.argv[2] || "http://127.0.0.1:4174/index.html";
const HANDY = !!process.env.HANDY, CPU = HANDY ? 6 : 4;
const b = await chromium.launch();
const ctx = await b.newContext(HANDY ? {viewport:{width:412, height:915}, deviceScaleFactor:2.625, isMobile:true, hasTouch:true} : {viewport:{width:1280, height:720}});
const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
const fehler = []; page.on("pageerror", e => fehler.push(String(e).slice(0, 160)));
await page.addInitScript(() => { window.__lang = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lang.push([e.startTime, e.duration]))).observe({type:"longtask", buffered:true}); } catch {} });
await page.goto(URL); await page.locator("#spielmenue-neu").click();
if (await page.locator("#bilder-intro").isVisible()) await page.locator("#bilder-intro .intro-sprung").evaluate(b => b.click());
await page.locator(".sd-startwahl").evaluate(d => { d.open = true; });
await page.locator(".sd-code input").fill("GW4XR"); await page.locator(".sd-code-einloesen").click();
await page.locator("#d-wahlen").getByRole("button", {name:/^Mittel/}).click();
if (await page.locator("#bilder-intro").isVisible()) await page.locator("#bilder-intro .intro-sprung").evaluate(b => b.click());
await page.evaluate(() => { tempoSetzen(0); S.tutorial = TUTORIAL.length;
  for (const m of MINEN.slice(0, 12)) S.minen[m.id] = {arbeiter:8, stufe:1, zufriedenheit:70, stillBis:0, malus:1, malusBis:0, ausbau:0, sicherheit:true, nachweis:true};
  S.raff[RAFF_ORTE[0].id] = {arbeiter:4, ausbau:0}; S.fabriken = [{produkt:"kabel", land:"deutschland", arbeiter:4, restbau:0}];
  for (let k = 0; k < 120; k++) S.log?.push?.({tag:k, text:"Meldung " + k});
  zeichnen(); window.__erzweltKarteTeile?.ersterBlickJetzt?.(); });
await page.waitForTimeout(2500);
await cdp.send("Emulation.setCPUThrottlingRate", {rate:CPU});
const zeilen = [];
const messen = async (name, tun, warten) => {
  const a = await page.evaluate(() => performance.now());
  let ms = null;
  try { ms = await page.evaluate(tun); } catch (e) { zeilen.push({name, fehler:String(e.message).slice(0, 90)}); return; }
  if (warten) await page.waitForFunction(warten, null, {timeout:30000}).catch(() => zeilen.push({name:name + " (Warten abgebrochen)"}));
  const fertig = await page.evaluate(() => performance.now());
  await page.waitForTimeout(1500);
  const r = await page.evaluate(a => { const l = window.__lang.filter(([t]) => t >= a); return {pausen:Math.round(l.reduce((s, x) => s + x[1], 0)), laengste:Math.round(Math.max(0, ...l.map(x => x[1])))}; }, a);
  zeilen.push({name, aufruf:typeof ms === "number" ? Math.round(ms) : "", fertig:Math.round(fertig - a), ...r});
};
const klick = sel => `(() => { const s = performance.now(); const el = [...document.querySelectorAll(${JSON.stringify(sel)})].find(e => e.offsetParent || e.getClientRects().length); if (!el) throw new Error("fehlt: " + ${JSON.stringify(sel)}); el.click(); return performance.now() - s; })()`;
for (const seite of ["markt", "team", "ziel", "wissen", "karte"]) await messen("Seite " + seite, klick(`#dock [data-seite="${seite}"]`));
await messen("Ort-Fenster (Pin)", klick("#welt .pin[data-pin]"), () => !!document.querySelector("#blatt:not([hidden])") || !!document.querySelector(".blatt-offen, body.fensterauf"));
await messen("Ort-Fenster zu", `(() => { const s = performance.now(); (document.querySelector("#blatt [data-schliessen], #blatt .schliessen, [data-blatt-zu]") || {click(){ typeof blattZu === "function" && blattZu(); }}).click(); return performance.now() - s; })()`);
await messen("Einstellungen", klick("#einstauf"));
await messen("Einstellungen zu", klick('[data-schliessen="einst"]'));
await messen("Verlauf", klick("#toast-history-control"));
await page.keyboard.press("Escape").catch(() => {});
await messen("Zertifikat-PDF", `(async () => { const s = performance.now(); const c = window.__erzweltCertificate; S.zertifikatProfil = {vorname:"Test"}; await c.pdf(c.report()); return performance.now() - s; })()`);
await messen("Speichern", `(() => { const s = performance.now(); speichern(true); return performance.now() - s; })()`);
// Teil 2: normales Spiel bis in die Gegenwart, speichern, neu laden, fortsetzen; dann Dorf besuchen und «heute»
await cdp.send("Emulation.setCPUThrottlingRate", {rate:1});
await page.evaluate(() => localStorage.clear()); await page.reload();
await page.locator("#spielmenue-neu").click(); await page.waitForTimeout(400);
if (await page.locator("#bilder-intro").isVisible()) await page.keyboard.press("Escape");
await page.waitForFunction(() => [...document.querySelectorAll("#d-wahlen button")].some(b => /Einfach/.test(b.textContent) && b.offsetParent));
await page.evaluate(() => [...document.querySelectorAll("#d-wahlen button")].find(b => /Einfach/.test(b.textContent) && b.offsetParent).click());
await page.waitForFunction(() => !document.getElementById("siedlung")?.hidden); await page.evaluate(() => document.querySelector('[data-sd-tun="name-los"]').click());
for (const [t, e] of [["bronzezeit-los", 2], ["eisenzeit-los", 3], ["industrie-los", 4]]){ await page.evaluate(t => __erzweltSiedlung.tun(t), t); await page.waitForFunction(e => S.siedlung.epoche === e, e); await page.waitForTimeout(300); }
await page.evaluate(() => __erzweltSiedlung.tun("gegenwart")); await page.waitForFunction(() => document.getElementById("siedlung")?.hidden); await page.waitForTimeout(1500);
await page.evaluate(() => { for (let k = 0; k < 6 && modalOffen; k++) document.querySelector("#d-wahlen .wahl")?.click(); speichern(true); });
await page.reload(); await page.waitForFunction(() => document.querySelector("#spielmenue-weiter")?.offsetParent);
await page.evaluate(() => { window.__lang = []; new PerformanceObserver(l => l.getEntries().forEach(e => window.__lang.push([e.startTime, e.duration]))).observe({type:"longtask"}); });
await cdp.send("Emulation.setCPUThrottlingRate", {rate:CPU});
await messen("Spielstand fortsetzen", klick("#spielmenue-weiter"), () => !document.getElementById("spiel")?.classList.contains("spielmenue-offen"));
await page.evaluate(() => { for (let k = 0; k < 6 && modalOffen; k++) document.querySelector("#d-wahlen .wahl")?.click(); });
await messen("Dorf besuchen", `(() => { const s = performance.now(); const b = document.createElement("button"); b.dataset.sdBesuch = ""; document.body.append(b); b.click(); b.remove(); return performance.now() - s; })()`,
  () => !document.getElementById("siedlung")?.hidden);
await messen("Dorf «heute»", `(() => { const s = performance.now(); window.__erzweltSiedlung.tun("heute"); return performance.now() - s; })()`);
await messen("Dorf «damals»", `(() => { const s = performance.now(); window.__erzweltSiedlung.tun("damals"); return performance.now() - s; })()`);
await messen("Besuch beenden", `(() => { const s = performance.now(); window.__erzweltSiedlung.tun("besuch-ende"); return performance.now() - s; })()`, () => document.getElementById("siedlung")?.hidden);
await b.close();
console.log(`== ${HANDY ? "handy" : "schulpc"} (CPU ${CPU}×)${fehler.length ? "  FEHLER: " + fehler.join(" | ") : ""}`);
console.log("Ablauf".padEnd(26), "Aufruf  fertig | Pausen längste");
for (const z of zeilen) console.log(z.name.padEnd(26), String(z.aufruf ?? "").padStart(6), String(z.fertig ?? "").padStart(7), "|", String(z.pausen ?? "").padStart(6), String(z.laengste ?? "").padStart(7), z.fehler || "");
