// Nimmt die Kartenbilder der Firma (gekaufte Minen, Raffinerien, Fabriken) aus den eigenen 3D-Modellen in dorf-3d.js auf
// (KARTE: tagebau, salzsee, steinbruch, untertage, raffinerie, fabrik; je Ausbaustufe 0, 1, 2), schneidet sie auf den Inhalt
// zu und schreibt assets/karte/<art>[-<stufe>].webp sowie karten-gebaeude-bilder.js (Daten-URLs fürs Spiel).
// Aufruf: python3 -m http.server 4173 im Repo, dann node scripts/karten-gebaeude.mjs
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { writeFile, readFile } from 'node:fs/promises';
const browser = await chromium.launch({args:['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']});
const page = await (await browser.newContext({viewport:{width:400, height:860}})).newPage();
page.on('pageerror', e => console.log('ERR', String(e)));
await page.goto('http://127.0.0.1:4173/index.html?dorf3d=1');
await page.locator('#spielmenue-neu').click();
if (await page.locator('#bilder-intro').isVisible()) await page.keyboard.press('Escape');
await page.getByRole('button', {name:/Einfach/}).filter({visible:true}).first().click();
await page.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
await page.locator('[data-sd-tun="name-los"]').click();
await page.waitForFunction(() => window.__erzweltDorf3d?.info().aktiv, null, {timeout:30000});
const arten = await page.evaluate(() => __erzweltDorf3d.kartenArten());
const daten = {};
for (const a of arten.flatMap(x => [x, x + '-1', x + '-2'])){
  const url = await page.evaluate(a => __erzweltDorf3d.galerie('karte:' + a.replace('-', ':'), 400), a);
  const png = `/tmp/karte-${a}.png`;
  await writeFile(png, Buffer.from(url.split(',')[1], 'base64'));
  // auf den Inhalt zuschneiden; längste Seite 112 px (55 px Anzeige bei doppelter Pixeldichte)
  execFileSync('python3', ['-c', `from PIL import Image
im = Image.open("${png}").convert("RGBA"); b = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
im = im.crop((max(0, b[0] - 3), max(0, b[1] - 3), min(im.width, b[2] + 3), min(im.height, b[3] + 3)))
f = 112 / max(im.size); im = im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)
im.save("assets/karte/${a}.webp", "WEBP", quality=86, method=6)`]);
  daten[a] = 'data:image/webp;base64,' + (await readFile(`assets/karte/${a}.webp`)).toString('base64');
}
await browser.close();
await writeFile('karten-gebaeude-bilder.js', `"use strict";\n/* Kartenbilder der Firma, aufgenommen aus den eigenen 3D-Modellen (dorf-3d.js, KARTE) mit scripts/karten-gebaeude.mjs */\nwindow.KARTEN_GEBAEUDE = ${JSON.stringify(daten, null, 0).replace(/","/g, '",\n  "')};\n`);
console.log('ok', Object.entries(daten).map(([a, d]) => a + ' ' + Math.round(d.length / 1024) + ' KB').join(', '));
