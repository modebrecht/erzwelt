// Auf dem Handy (360 × 780) trifft ein Tipp in die Mitte eines Pins genau diesen Pin.
// Früher fing das ausgeblendete Namensschild von Rubaya den Tipp auf Katanga ab, und die Tippfläche der Warnmarke «!»
// deckte die Mitte des verkleinerten Pins ab (Tipp auf die Mine öffnete die Erklärung).
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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
  // PC (7.12.2026): Name oder leere Fläche eines breiten Knopfs darf keinen fremden Pin verdecken
  // (vorher lag das Feld von «Corpus Christi» über der Mine Fresnillo, Raffinerie USA war zu 0 % tippbar).
  const pc = await (await browser.newContext({viewport:{width:1280, height:720}})).newPage();
  const ls = JSON.parse(await readFile(new URL('../zustaende/firma-aufgabe9.json', import.meta.url), 'utf8'));
  await pc.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await pc.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
  await pc.reload();
  await pc.locator('#spielmenue-weiter').click();
  await pc.waitForTimeout(1200);
  await pc.evaluate(() => { tempoSetzen(0); delete S.nebel; zeichnen(); document.getElementById('quest')?.style.setProperty('display', 'none'); });
  // Warten, bis die Karte gezeichnet ist (Transform und Pin-Grössen kommen im nächsten Bild, module/karte.js) – unter
  // Last reichten 500 ms nicht (8.12.2026)
  await pc.waitForFunction(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
  await pc.waitForFunction(() => document.getElementById('welt').style.transform.includes(`scale(${ansicht.z})`));
  const fremd = await pc.evaluate(() => {
    const aus = [];
    for (const pin of document.querySelectorAll('#welt .pin[data-id]')){
      if (getComputedStyle(pin).display === 'none') continue;
      const k = pin.querySelector('.knopf').getBoundingClientRect();
      if (k.right < 0 || k.bottom < 0 || k.x > innerWidth || k.y > innerHeight) continue;
      const el = document.elementFromPoint(k.x + k.width / 2, k.y + k.height / 2), oben = el?.closest('.pin');
      if (oben && oben !== pin && !el.closest('.knopf')) aus.push(`${pin.dataset.id} unter ${oben.dataset.id} (${el.className?.baseVal ?? el.className})`);
    }
    return aus;
  });
  assert.deepEqual(fremd, [], 'Name oder leere Fläche verdeckt einen Pin');
  assert.deepEqual(fehler, []);
  console.log('PASS Pins tippbar: Kongo-Pins auf 360 px treffen sich selbst, auch mit Warnmarke');
} finally { await browser.close(); }
