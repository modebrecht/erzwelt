// Auf dem Handy (360 × 780) trifft ein Tipp in die Mitte eines Pins genau diesen Pin.
// Früher fing das ausgeblendete Namensschild von Rubaya den Tipp auf Katanga ab, und die Tippfläche der Warnmarke «!»
// deckte die Mitte des verkleinerten Pins ab (Tipp auf die Mine öffnete die Erklärung).
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch();
const page = await (await browser.newContext({viewport:{width:360, height:780}})).newPage();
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
  await page.evaluate(() => { delete S.nebel; window.__erzweltNebel?.zeichnen(); });   // ohne Nebel: dieser Test prüft etwas anderes (Code-Start hat seit 6.12.2026 Nebel)
  await page.evaluate(() => {
    tempoSetzen(0);
    S.minen.katanga = {arbeiter:31,stufe:1,zufriedenheit:60,stillBis:0,malus:1,malusBis:0,ausbau:0,sicherheit:false,nachweis:false};
    zeichnen();
  });
  await page.waitForTimeout(500);
  const pruefen = () => page.evaluate(() => ['katanga', 'kolwezi', 'rubaya', 'kigali', 'bisie'].map(id => {
    const pin = document.querySelector(`#welt .pin[data-id="${id}"]`);
    const k = (pin.querySelector('.knopf') || pin).getBoundingClientRect();
    const t = document.elementFromPoint(k.x + k.width / 2, k.y + k.height / 2);
    return [id, t?.closest('.pin')?.dataset.id || t?.className?.toString() || '?'];
  }));
  for (const [id, trifft] of await pruefen()) assert.equal(trifft, id, `Tipp auf ${id} trifft ${trifft}`);
  // Mit Warnmarke am eigenen Pin: Die Mitte gehört weiter dem Pin, die Marke bleibt selbst tippbar.
  await page.evaluate(() => document.querySelector('#welt .pin[data-id="katanga"]').insertAdjacentHTML('beforeend', '<span class="eng-marke rot"><b>!</b></span>'));
  for (const [id, trifft] of await pruefen()) assert.equal(trifft, id, `mit Marke: Tipp auf ${id} trifft ${trifft}`);
  const marke = await page.evaluate(() => { const m = document.querySelector('#welt .pin[data-id="katanga"] .eng-marke').getBoundingClientRect();
    return document.elementFromPoint(m.x + m.width / 2, m.y + m.height / 2)?.closest('.eng-marke') !== null; });
  assert.ok(marke, 'Warnmarke selbst nicht mehr tippbar');
  assert.deepEqual(fehler, []);
  console.log('PASS Pins tippbar: Kongo-Pins auf 360 px treffen sich selbst, auch mit Warnmarke');
} finally { await browser.close(); }
