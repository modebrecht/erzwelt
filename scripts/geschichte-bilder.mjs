// Nimmt die drei Bilder der Geschichte (Intro) aus dem eigenen 3D-Dorf auf und schreibt
// assets/geschichte/0N.webp sowie geschichte-bilder.js (Daten-URLs fürs Spiel).
// Aufruf: python3 -m http.server 4173 im Repo, dann node scripts/geschichte-bilder.mjs
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { writeFile, readFile } from 'node:fs/promises';
const B = 1600, H = 900;
const browser = await chromium.launch({args:['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']});
async function szene(art, vorbereiten, datei){
  const page = await (await browser.newContext({viewport:{width:B / 2, height:H / 2}, deviceScaleFactor:2})).newPage();
  page.on('pageerror', e => console.log('ERR', String(e)));
  await page.goto('http://127.0.0.1:4173/index.html?dorf3d=fest');
  await page.locator('#spielmenue-neu').click();
  if (await page.locator('#bilder-intro').isVisible()) await page.keyboard.press('Escape');
  await page.locator(".sd-startwahl").evaluate(d => { d.open = true; });
  if (art !== 'steinzeit'){ await page.locator('.sd-code input').fill(art === 'bronzezeit' ? 'BZ7KQ' : 'GW4XR'); await page.locator('.sd-code-einloesen').click(); }
  await page.getByRole('button', {name:/Einfach/}).filter({visible:true}).first().click();
  await page.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
  await page.locator('[data-sd-tun="name-los"]').click();
  await page.addStyleTag({content:'#siedlung > :not(canvas){visibility:hidden!important} .sd-plus{display:none!important}'});
  await page.evaluate(vorbereiten);
  await page.waitForTimeout(9000);
  const png = `/tmp/geschichte-${datei}.png`;
  await page.screenshot({path:png});
  await page.context().close();
  execFileSync('python3', ['-c', `from PIL import Image; Image.open("${png}").convert("RGB").save("assets/geschichte/${datei}.webp", "WEBP", quality=74, method=6)`]);
}
// 1: Ein Feuer im Wald – der Anfang
await szene('steinzeit', () => { S.siedlung.jahr = 20; __erzweltDorf3d.zoom(.5); __erzweltDorf3d.schwenk(0, -.3); }, '01');
// 2: Das Dorf wächst – Hütten, Brunnen, Feld, Leute bei der Arbeit
await szene('steinzeit', () => { const A = __erzweltSiedlung, z = S.siedlung; z.gefaellt = 3; z.jahr = 40; z.holz = 140;
  const nah = [...Array(A.N).keys()].filter(i => A.abstand(i, A.START) <= 1 && 'wdg'.includes(z.typ[i])); z.typ = [...z.typ].map((c, i) => nah.includes(i) ? 'l' : c).join('');
  const frei = () => [...A.erreicht()].filter(i => z.typ[i] === 'l' && !z.geb[i]).sort((a, b) => A.abstand(a, A.START) - A.abstand(b, A.START));
  for (const g of ['huette', 'brunnen', 'feld', 'huette', 'lager', 'stall']){ const i = frei()[0]; if (i !== undefined) z.geb[i] = g; }
  z.leute = 9; const w = [...Array(A.N).keys()].find(i => 'wd'.includes(z.typ[i]) && A.nachbarn(i).some(j => A.erreicht().has(j))); z.liste = [w]; z.arbeit[w] = -400;
  __erzweltDorf3d.zoom(.62); }, '02');
// 3: Grünes Erz in den Bergen – Mine und Ofen, goldenes Licht
await szene('bronzezeit', () => { const A = __erzweltSiedlung, z = S.siedlung; z.jahr = 66; z.holz = 300;
  const frei = () => [...A.erreicht()].filter(i => z.typ[i] === 'l' && !z.geb[i]).sort((a, b) => A.abstand(a, A.START) - A.abstand(b, A.START));
  for (const g of ['ofen', 'handel']){ const i = frei()[0]; if (i !== undefined) z.geb[i] = g; }
  const e = frei()[0]; const a = [...z.typ]; a[e] = 'e'; z.typ = a.join(''); z.geb[e] = 'mine';
  __erzweltDorf3d.zoom(.58); __erzweltDorf3d.schwenk(.3, 2.6); }, '03');
await browser.close();
const daten = [];
for (const n of ['01', '02', '03']) daten.push('data:image/webp;base64,' + (await readFile(`assets/geschichte/${n}.webp`)).toString('base64'));
await writeFile('geschichte-bilder.js', `"use strict";\n/* Bilder der Geschichte (Intro), aufgenommen aus dem eigenen 3D-Dorf mit scripts/geschichte-bilder.mjs */\nwindow.GESCHICHTE_BILDER = ${JSON.stringify(daten)};\n`);
console.log('ok', daten.map(d => Math.round(d.length / 1024) + ' KB'));
