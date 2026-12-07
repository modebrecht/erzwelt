// Übergang Dorf → Firma (7.12.2026): Nach dem Zeitsprung in die Gegenwart liegt ebenfalls Nebel über der Welt.
// Die Einführung soll auch hier zuerst nach Asien schicken (Raffinerie in China), nicht nach Pori.
// Dazu: Hortfund und Startzuschlag (Mittel +300'000, wie beim Code-Start) kommen in die Kasse (Matty, 7.12.2026).
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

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
  // Dorf in der Industriezeit (Code FB6RK), Mittel
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  await page.locator('.sd-code input').fill('FB6RK');
  await page.locator('.sd-code-einloesen').click();
  await page.locator('#d-wahlen').getByRole('button', { name:/^Mittel/ }).click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.locator('[data-sd-tun="name-los"]').click();
  const vorher = await page.evaluate(() => ({ kasse:S.kasse, epoche:S.siedlung.epoche, aktiv:S.siedlung.aktiv !== false }));
  assert.equal(vorher.epoche, 4, 'Dorf in der Industriezeit: ' + JSON.stringify(vorher));
  // Zeitsprung in die Gegenwart mit 10 übrigen Barren (Hortfund 10 × 5'000)
  const nach = await page.evaluate(() => {
    S.siedlung.barren = 10;
    const b = document.createElement('button'); b.type = 'button'; b.dataset.sdTun = 'gegenwart';
    document.getElementById('siedlung').append(b); b.click(); b.remove();
    return { fertig:S.siedlung.fertig, hort:S.siedlung.hort, kasse:S.kasse, startkapital:S.startkapital ?? null,
      nebel:S.nebel?.offen?.slice(), tutorial:S.tutorial, version:S.einfuehrung, schritt:tutorialSchritt()?.id };
  });
  assert.equal(nach.fertig, true);
  assert.equal(nach.hort, 10);
  assert.equal(nach.kasse - vorher.kasse, 50000 + 300000, 'Hort 10 Barren (50\'000) + Zuschlag 300\'000: ' + JSON.stringify(nach));
  assert.equal(nach.startkapital, 1550000, 'Startkapital mit Zuschlag (ohne Hort)');
  assert.deepEqual(nach.nebel, ['europa']);
  assert.equal(nach.version, 5);
  // Autopilot spielt die Einführung bis zur Raffinerie
  const skript = n => readFile(new URL(`../../tools/autopilot/${n}`, import.meta.url), 'utf8');
  await page.evaluate(([a, b]) => { new Function(a)(); new Function(b)(); }, [await skript('hilfe.js'), await skript('firma.js')]);
  const gesehen = [];
  for (let i = 0; i < 400; i++){
    const id = await page.evaluate(() => tutorialSchritt()?.id);
    if (gesehen.at(-1) !== id) gesehen.push(id);
    if (id === 'raff-suchen' || id === 'raff') break;
    await page.evaluate(() => window.__fa.schritt());
    await page.waitForTimeout(150);
  }
  const s = await page.evaluate(() => { tempoSetzen(0); const t = tutorialSchritt(); return { id:t?.id, ziel:t?.ziel(), text:t?.text, offen:S.nebel.offen.slice(), raff:Object.keys(S.raff) }; });
  assert.equal(s.id, 'raff-suchen', 'Nach dem Dorf soll die Einführung vor der Raffinerie nach Asien zeigen: ' + JSON.stringify({ s, gesehen }));
  assert.equal(s.ziel, 'expedition:asien');
  assert.deepEqual(s.raff, [], 'noch keine Raffinerie gebaut');
  assert.ok(s.text.includes('Guangzhou') && s.text.includes('Pori'), 'Text vergleicht China und Europa: ' + s.text);
  // Schiff nach Asien, Ankunft → Raffinerie in China
  await page.evaluate(() => { const N = window.__erzweltNebel; N.starten('asien'); N.ankommen(); tutorialPruefen?.(); zeichnen(); });
  const danach = await page.evaluate(() => ({ id:tutorialSchritt()?.id, kauf:tutorialSchritt()?.kauf?.() }));
  assert.deepEqual(danach, { id:'raff', kauf:{ art:'raff', id:'r_china' } });
  assert.deepEqual(fehler, []);
  console.log('PASS Dorf → Firma: Hort + Startzuschlag 300\'000, Einführung schickt zuerst nach Asien, dann Raffinerie in China');
} finally { await browser.close(); }
