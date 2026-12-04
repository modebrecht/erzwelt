// Vorher/Nachher-Vergleich für Umbauten: dieselben Spielsituationen in zwei Fassungen
// von index.html aufnehmen und vergleichen. Gleich = Umbau ohne sichtbare Änderung.
//
//   node tests/vergleich/vorher-nachher.mjs                 (letzter Commit gegen Arbeitsstand)
//   node tests/vergleich/vorher-nachher.mjs alt.html neu.html
//
// Aufgenommen wird Text, nicht Pixel: Aufgabe, nächster Schritt, Pins, Kasse, alle
// Reiter und Blätter (Einführung und danach, Einfach und Mittel), alle Wissensfelder,
// Regeln (Sperren, Preise, Buchung, Verkauf, Etappe, Kamera, Speichern) und 40 Spieltage.
// Fester Zufall. Playwright: import über NODE_PATH oder lokal installiert.
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = process.cwd();
let [altDatei, neuDatei] = process.argv.slice(2);
const temp = [];
if (!altDatei) {
  altDatei = path.join(root, ".vergleich-vorher.html");
  fs.writeFileSync(altDatei, execSync("git show HEAD:index.html", { cwd: root, maxBuffer: 64 << 20 }));
  temp.push(altDatei);
}
neuDatei ||= path.join(root, "index.html");

const ZUFALL = () => {
  let a = 0x2f6b1d3;
  Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.__ohneWinterkarte = true;
};
const norm = s => String(s ?? "").replace(/[ \t]+/g, " ").replace(/\n+/g, "\n");

async function firma(browser, datei, stufe) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, reducedMotion: "reduce" });
  await ctx.addInitScript(ZUFALL);
  const p = await ctx.newPage();
  const fehler = [];
  p.on("pageerror", e => fehler.push(String(e)));
  await p.goto("file://" + path.resolve(datei));
  await p.locator("#spielmenue-neu").click();
  if (await p.locator("#bilder-intro").isVisible()) await p.locator("#bilder-intro .intro-sprung").evaluate(b => b.click());
  await p.locator(".sd-startwahl").evaluate(d => { d.open = true; });
  await p.locator(".sd-code input").fill("GW4XR");
  await p.locator(".sd-code-einloesen").click();
  await p.locator("#d-wahlen").getByRole("button", { name: new RegExp("^" + stufe) }).click();
  if (await p.locator("#bilder-intro").isVisible()) await p.locator("#bilder-intro .intro-sprung").evaluate(b => b.click());
  await p.evaluate(() => tempoSetzen(0));
  return { p, ctx, fehler };
}

async function aufnehmen(datei) {
  const browser = await chromium.launch();
  const out = {}, fehler = [];
  for (const stufe of ["Einfach", "Mittel"]) {
    const { p, ctx, fehler: f } = await firma(browser, datei, stufe);
    const nimm = async (tag, fn, arg) => { out[stufe + ":" + tag] = norm(await p.evaluate(fn, arg)); };
    const seite = s => { seitenStand = ""; seiteWechseln(s); return document.getElementById("seite").innerText + "|" + document.querySelectorAll("#seite .besetzung").length; };
    const blatt = ([a, i]) => { blattStand = ""; blattFuellen(a, i || RAFF_ORTE[0].id); const el = document.getElementById("blattinhalt");
      return el.innerText + "|" + [".besetzung", ".blatt-geb", ".einfuehrung-sperre", ".nachweiskarte"].map(s => el.querySelectorAll(s).length).join(",")
        + "|" + [...el.querySelectorAll("button[data-tun]")].map(b => b.dataset.tun + (b.disabled ? "-" : "+")).join(","); };
    const karte = () => [document.getElementById("quest").innerText, JSON.stringify(naechsterSchritt()),
      [...document.querySelectorAll("#welt .pin")].map(p => [...p.classList].filter(k => k !== "bez-weg").join(" ") + "|" + p.innerText.replace(/\s+/g, " ") + "|" + p.querySelectorAll(".eng-marke").length).join("\n"),
      document.querySelector("#hud .pille.kasse").innerText].join("\n#\n");
    const orte = [["mine", "katanga"], ["mine", "greenbushes"], ["raff", null], ["fab", "mexiko"], ["fab", "china"]];

    // Einführung
    // Karte erst beim ersten Blick ausgerichtet (module/karte.js, ersterBlick): hier sofort, verglichen wird der Zustand
    await p.evaluate(() => { window.__erzweltKarteTeile?.ersterBlickJetzt?.(); zeichnen(); }); await p.waitForTimeout(100);
    await nimm("tut-karte", karte);
    for (const s of ["team", "markt", "ziel"]) await nimm("tut-" + s, seite, s);
    for (const o of orte) await nimm("tut-blatt-" + o.join("-"), blatt, o);
    await p.evaluate(() => blattZu());
    await nimm("tut-regeln", () => JSON.stringify({mine:MINEN.slice(0, 8).map(m => mineErlaubt(m.id)), gesp:[gesperrt("mine", MINEN[5].id), gesperrt("raff", RAFF_ORTE[0].id), gesperrt("fab", "mexiko")], anst:anstellbar(), neu:[neuerZustand().arbeiterGesamt]}));

    // Nach der Einführung: Quelle, Raffinerie, Fabrik ohne Material, Kasse knapp
    await p.evaluate(() => { S.tutorial = TUTORIAL.length; S.kasse = 15000;
      S.minen.katanga = {arbeiter:30, stufe:1, zufriedenheit:60, stillBis:0, malus:1, malusBis:0, ausbau:3, sicherheit:false, nachweis:false};
      S.raff = {[RAFF_ORTE[0].id]:{arbeiter:5, ausbau:0}}; S.fabriken = [{produkt:"kabel", land:"mexiko", arbeiter:12, restbau:0}]; S.mat = {}; zeichnen(); });
    // Karte erst beim ersten Blick ausgerichtet (module/karte.js, ersterBlick): hier sofort, verglichen wird der Zustand
    await p.evaluate(() => { window.__erzweltKarteTeile?.ersterBlickJetzt?.(); zeichnen(); }); await p.waitForTimeout(100);
    await nimm("karte", karte);
    for (const s of ["team", "markt", "ziel"]) await nimm(s, seite, s);
    for (const o of orte) await nimm("blatt-" + o.join("-"), blatt, o);
    await p.evaluate(() => blattZu());
    for (const r of ["wissen", "geschichte", "tiere", "forschung"])
      await nimm("wissen-" + r, r => { seitenStand = ""; seiteWechseln("wissen"); document.querySelector(`[data-pe-reiter="${r}"]`)?.click(); return document.getElementById("seite").innerText; }, r);
    for (const seg of await p.evaluate(() => WISSEN.map(w => w.id)))
      await nimm("lupe-" + seg, s => { lupeFuellen(s); return document.getElementById("lupeinhalt").innerText; }, seg);
    await nimm("regeln", () => { S.kasse = 2e6; const o = {};
      o.preis = Object.keys(PRODUKT).map(k => warenPreis(k)); o.ikon = ikonLohn(2, true).length; o.mat = matPreis("kupfer");
      S.produktEntdeckungen = {}; produktBuchen("kabel", 5, 2, 1000); o.ent = JSON.stringify(S.produktEntdeckungen);
      S.ware.kabel = 50; o.verk = JSON.stringify(wareVerkaufen(10)); etappeWeiter(1); o.etappe = [S.etappe, S.investStartWert];
      S.nebel = {offen:["europa"], unterwegs:null}; zeigeAuf("greenbushes"); o.ansicht = [Math.round(ansicht.x), Math.round(ansicht.y), ansicht.z];
      o.szenen = [szeneFabrik(S.fabriken[0], PRODUKT.kabel).length, szeneRaff(RAFF_ORTE[0], null).length];
      return JSON.stringify(o); });
    await nimm("tage", () => { S.nebel = null; S.ende = null; for (let i = 0; i < 40; i++) tagVor();
      const k = JSON.parse(JSON.stringify(S)); delete k.log; return JSON.stringify(k).length + ":" + S.tag + ":" + Math.round(S.kasse) + ":" + JSON.stringify(S.ware) + "\n" + S.log.slice(0, 6).map(l => l.text.replace(/<[^>]+>/g, "")).join("\n"); });
    fehler.push(...f);
    await ctx.close();
  }
  await browser.close();
  return { out, fehler };
}

const [a, b] = [await aufnehmen(altDatei), await aufnehmen(neuDatei)];
for (const t of temp) fs.rmSync(t, { force: true });
let unterschiede = 0;
for (const k of Object.keys(a.out)) {
  if (a.out[k] === b.out[k]) continue;
  unterschiede++;
  const x = a.out[k].split("\n"), y = (b.out[k] || "").split("\n");
  console.log(`\n≠ ${k}`);
  for (let i = 0, n = 0; i < Math.max(x.length, y.length) && n < 8; i++) if (x[i] !== y[i]) { n++; console.log(`  - ${x[i] ?? ""}\n  + ${y[i] ?? ""}`); }
}
console.log(`\n${Object.keys(a.out).length - unterschiede} von ${Object.keys(a.out).length} Situationen gleich.` +
  (a.fehler.length || b.fehler.length ? `\nFehler vorher: ${a.fehler.length}, nachher: ${b.fehler.length}\n${b.fehler.join("\n")}` : ""));
process.exit(unterschiede || b.fehler.length ? 1 : 0);
