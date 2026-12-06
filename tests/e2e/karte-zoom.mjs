// Karte auf dem Handy: Zoomen mit zwei Fingern, dann mit einem Finger weiterziehen springt nicht an den Rand.
// Pins wachsen beim Hineinzoomen mit (Matty, 6.12.2026).
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch(), page = await browser.newPage({viewport:{width:412, height:915}, hasTouch:true, isMobile:true});
const errors = []; page.on('pageerror', e => errors.push(e.message));
try {
  await page.goto('http://127.0.0.1:4173/index.html');
  await page.locator('#spielmenue-neu').click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  await page.locator('.sd-code input').fill('GW4XR');
  await page.locator('.sd-code-einloesen').click();
  await page.locator('#d-wahlen').getByRole('button', {name:/^Einfach/}).click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.evaluate(() => { delete S.nebel; window.__erzweltNebel?.zeichnen(); });   // ohne Nebel: dieser Test prüft etwas anderes (Code-Start hat seit 6.12.2026 Nebel)
  const r = await page.evaluate(async () => { const bild = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); tempoSetzen(0); document.querySelector('.expedition-karte')?.setAttribute('hidden', ''); document.body.classList.remove('expedition-auf');
    const sicht = document.getElementById('sicht'), ev = (typ, id, x, y) => sicht.dispatchEvent(new PointerEvent(typ, {pointerId:id, clientX:x, clientY:y, bubbles:true, pointerType:'touch', isPrimary:id === 1}));
    ansicht.z = 1.5; ansichtAnwenden();
    const pin = document.querySelector('#welt .pin'), breite = () => pin.getBoundingClientRect().width;
    await bild(); const b1 = breite();
    ev('pointerdown', 1, 150, 400); ev('pointerdown', 2, 250, 400);
    for (let k = 1; k <= 10; k++){ ev('pointermove', 2, 250 + k * 10, 400); }
    await bild(); const z = ansicht.z, b2 = breite();
    ev('pointerup', 2, 350, 400);
    const x0 = ansicht.x;
    ev('pointermove', 1, 160, 400); ev('pointermove', 1, 170, 400);
    const dx = ansicht.x - x0;
    ev('pointerup', 1, 170, 400);
    return {z, b1, b2, dx}; });
  assert.ok(r.z > 1.9, 'zwei Finger zoomen: ' + JSON.stringify(r));
  assert.ok(Math.abs(r.dx - 20) < 3, 'ein Finger zieht danach 20 px weiter, kein Sprung: ' + JSON.stringify(r));
  assert.ok(r.b2 > r.b1 * 1.1, 'Pin wächst beim Hineinzoomen mit: ' + JSON.stringify(r));
  assert.deepEqual(errors, []);
  console.log('PASS karte-zoom');
} finally { await browser.close(); }
