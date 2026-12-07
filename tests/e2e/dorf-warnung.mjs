// Dorf: Warnung «Nahrung/Wasser wird knapp» nach Zeit statt nach Menge (Matty, 7.12.2026).
// Vorher kam Gelb erst unter 10 – bei 75 Leuten reichte das noch 2 Sekunden. Jetzt: Gelb, sobald mehr verbraucht als
// gemacht wird und der Vorrat in weniger als WERTE.warnS Sekunden leer wäre. Dazu: Pflugschar ohne Hakenpflug.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless:true });
try {
  const page = await browser.newPage({ viewport:{ width:1280, height:720 } });
  const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
  await page.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('#spielmenue-neu').click();
  await page.waitForTimeout(600);
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  // Dorf in der Industriezeit (Code FB6RK), Einfach: grosses Dorf
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  await page.locator('.sd-code input').fill('FB6RK');
  await page.locator('.sd-code-einloesen').click();
  await page.locator('#d-wahlen').getByRole('button', { name:/^Einfach/ }).click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.locator('[data-sd-tun="name-los"]').click();
  const r = await page.evaluate(() => {
    const A = __erzweltSiedlung, z = S.siedlung, W = A.werte, out = {warnS:W.warnS, ziel3:W.ziel3, ziel4:W.ziel4, eisenZiel:W.eisenZiel};
    // 70 Leute, 30 Nahrung: vorher keine Warnung (30 ≥ 10), jetzt Gelb (reicht nur wenige Sekunden)
    z.leute = 70; z.nahrung = 30; z.wasser = 500;
    out.gross = A.engpaesse().nahrung?.stufe || null;
    // 3 Leute, 30 Nahrung: reicht lange → keine Warnung
    z.leute = 3;
    out.klein = A.engpaesse().nahrung?.stufe || null;
    // unter 1: rot wie bisher
    z.leute = 70; z.nahrung = 0;
    out.leer = A.engpaesse().nahrung?.stufe || null;
    // Wasser genauso
    z.nahrung = 500; z.wasser = 30;
    out.wasser = A.engpaesse().wasser?.stufe || null;
    return out;
  });
  assert.deepEqual(r, { warnS:45, ziel3:45, ziel4:80, eisenZiel:12, gross:'gelb', klein:null, leer:'rot', wasser:'gelb' }, JSON.stringify(r));
  assert.deepEqual(fehler, []);
  console.log('PASS Dorf-Warnung: Gelb nach Zeit (45 s) statt unter 10; Eisenzeit-Ziele 12 Eisen und 45 Leute, Industrie 80');
} finally { await browser.close(); }
