// Einführung mit Nebel (7.12.2026): Vor der Raffinerie zeigt die Aufgabe nach Asien (günstigste Raffinerie in China),
// nicht zur teuren Raffinerie in Europa. Danach wird die Raffinerie in China vorgeschlagen.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless:true });
try {
  const page = await browser.newPage({ viewport:{ width:412, height:915 } });
  const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
  await page.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('#spielmenue-neu').click();
  await page.waitForTimeout(600);
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  await page.locator('.sd-code input').fill('GW4XR');
  await page.locator('.sd-code-einloesen').click();
  await page.locator('#d-wahlen').getByRole('button', { name:/^Mittel/ }).click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  // Autopilot spielt die Einführung bis zum neuen Schritt (Quellen, Expedition Afrika)
  const skript = n => readFile(new URL(`../../tools/autopilot/${n}`, import.meta.url), 'utf8');
  await page.evaluate(([a, b]) => { new Function(a)(); new Function(b)(); }, [await skript('hilfe.js'), await skript('firma.js')]);
  for (let i = 0; i < 400; i++){
    const id = await page.evaluate(() => tutorialSchritt()?.id);
    if (id === 'raff-suchen') break;
    await page.evaluate(() => window.__fa.schritt());
    await page.waitForTimeout(150);
  }
  const s = await page.evaluate(() => { tempoSetzen(0); const t = tutorialSchritt(); return { id:t?.id, ziel:t?.ziel(), text:t?.text, offen:S.nebel.offen.slice() }; });
  assert.equal(s.id, 'raff-suchen', 'Einführung soll vor der Raffinerie nach Asien zeigen: ' + JSON.stringify(s));
  assert.equal(s.ziel, 'expedition:asien');
  assert.ok(!s.offen.includes('asien'));
  assert.ok(s.text.includes('Guangzhou') && s.text.includes('Pori'), 'Text vergleicht China und Europa: ' + s.text);
  // Asien-Chip blinkt, «Ziel zeigen» öffnet die Expedition, nichts anderes ist kaufbar
  await page.evaluate(() => { seiteWechseln('karte'); zeichnen(); window.__erzweltNebel.zeichnen(); });
  assert.ok(await page.locator('.expedition-chip[data-region="asien"].empfohlen').count() === 1, 'Asien-Chip markiert');
  await page.locator('#quest').click({ position:{ x:20, y:20 } });
  await page.waitForSelector('.expedition-fenster:not([hidden]) [data-nb="los"][data-region="asien"]');
  await page.locator('.expedition-fenster [data-nb="los"]').click();
  const unterwegs = await page.evaluate(() => ({ u:S.nebel.unterwegs?.region, text:tutorialSchritt().text }));
  assert.equal(unterwegs.u, 'asien'); assert.ok(/unterwegs/i.test(unterwegs.text), unterwegs.text);
  // Ankunft → Raffinerie in China wird vorgeschlagen
  await page.evaluate(() => { const N = window.__erzweltNebel; N.ankommen ? N.ankommen() : (S.nebel.offen.push('asien'), S.nebel.unterwegs = null); tutorialPruefen?.(); zeichnen(); });
  const danach = await page.evaluate(() => ({ id:tutorialSchritt()?.id, kauf:tutorialSchritt()?.kauf?.() }));
  assert.deepEqual(danach, { id:'raff', kauf:{ art:'raff', id:'r_china' } });
  assert.deepEqual(fehler, []);
  console.log('PASS Einführung: erst Asien erkunden, dann Raffinerie in China');
} finally { await browser.close(); }
