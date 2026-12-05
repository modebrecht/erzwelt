// Lohn senken und wieder erhöhen bringt keine Gratis-Zufriedenheit mehr.
// Früher: Senken unter 70 % Zufriedenheit kostete nichts, Erhöhen gab immer +6.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch();
const page = await (await browser.newContext({viewport:{width:1280, height:720}})).newPage();
const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
try {
  await page.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await page.locator('#spielmenue-neu').click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  await page.locator('.sd-code input').fill('GW4XR');
  await page.locator('.sd-code-einloesen').click();
  await page.locator('#d-wahlen').getByRole('button', {name:/^Mittel/}).click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  const id = await page.evaluate(() => {
    tempoSetzen(0);
    const id = MINEN.find(m => m.mat === 'kupfer').id;
    S.minen[id] = {arbeiter:10,stufe:1,zufriedenheit:50,stillBis:0,malus:1,malusBis:0,ausbau:0};
    blattFuellen('mine', id); return id;
  });
  const klick = stufe => page.evaluate(([id, stufe]) => {
    document.querySelector(`#blatt [data-tun="lohn"][data-id="${id}"][data-stufe="${stufe}"]`).click();
    return S.minen[id].zufriedenheit;
  }, [id, stufe]);
  let z = 50;
  for (let i = 0; i < 4; i++){ await klick(0); z = await klick(1); }
  assert.ok(z <= 50, `Hin- und Herschalten erhöht die Zufriedenheit auf ${z}`);
  assert.deepEqual(fehler, []);
  console.log('PASS Lohn umschalten: 4× senken und erhöhen bringt keine Gratis-Zufriedenheit (' + z + ')');
} finally { await browser.close(); }
