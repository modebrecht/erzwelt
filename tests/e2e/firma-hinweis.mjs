// Hinweis in der Aufgabenkarte nach dem Tutorial: Läuft das Ladekabel so schnell, wie gekauft wird, kommt
// «Wachsen mit einem neuen Produkt», auch auf Einfach. «Rohstoffbestand ist hoch» nur, wenn mehr Material mehr verkauft.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({viewport:{width:1280, height:720}});
const errors = [];
page.on('pageerror', e => errors.push(e.message));
try {
  await page.goto('http://127.0.0.1:4173/index.html');
  await page.locator('#spielmenue-neu').click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  await page.locator('.sd-code input').fill('GW4XR');
  await page.locator('.sd-code-einloesen').click();
  await page.locator('#d-wahlen').getByRole('button', {name:/^Einfach/}).click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.evaluate(() => tempoSetzen(0));
  const hinweis = prodHeute => page.evaluate(n => {
    Object.assign(S, {schwierigkeit:'einfach', tag:200, kasse:900000, ruf:70});
    S.minen = {katanga:{arbeiter:40, stufe:1, zufriedenheit:60, stillBis:0, malus:1, malusBis:0, ausbau:0},
      boke:{arbeiter:13, stufe:1, zufriedenheit:60, stillBis:0, malus:1, malusBis:0, ausbau:0},
      bisie:{arbeiter:40, stufe:1, zufriedenheit:60, stillBis:0, malus:1, malusBis:0, ausbau:0}};
    S.raff = {r_pori:{arbeiter:13, ausbau:0}};
    S.fabriken = [{produkt:'kabel', land:'deutschland', arbeiter:12, restbau:0}];
    S.erz = {kupfer:5000, alu:5000, zinn:5000}; S.mat = {kupfer:100, alu:100, zinn:100};
    window.fabrikProduktion = () => n; window.nachfrage = () => 39;
    window.__erzweltEngpass.engpass = () => null;
    return window.__erzweltWissenTeile.hinweis()[0];
  }, prodHeute);
  assert.equal(await hinweis(38), 'Wachsen mit einem neuen Produkt', 'Fabrik macht so viel, wie gekauft wird');
  assert.equal(await hinweis(12), 'Rohstoffbestand ist hoch', 'Fabrik bleibt unter der Nachfrage: mehr Material hilft');
  assert.deepEqual(errors, []);
  console.log('PASS firma-hinweis');
} finally { await browser.close(); }
