// Engpass in der Firma (Matty, 7.12.2026):
// - Der allererste Engpass öffnet eine grosse Karte (was fehlt, wo es in der Kette hängt, wie lösen, «Ziel zeigen»).
// - Danach nur ein kleines Symbol über den Karten-Knöpfen; Symbol oder Marke öffnet die Karte wieder.
// - Neuer Engpass bei 4× → Spiel auf 1× (derselbe Engpass nicht gleich nochmals).
// - 4× geht erst, wenn das erste Produkt fertig ist.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

const url = process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html';
const browser = await chromium.launch({ headless:true });
try {
  /* ---------- 4× vor dem ersten Produkt ---------- */
  {
    const page = await browser.newPage({ viewport:{ width:1280, height:720 } });
    const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
    await page.goto(url);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.locator('#spielmenue-neu').click();
    await page.waitForTimeout(600);
    if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
    await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
    await page.locator('.sd-code input').fill('GW4XR');
    await page.locator('.sd-code-einloesen').click();
    await page.locator('#d-wahlen').getByRole('button', { name:/^Einfach/ }).click();
    if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
    const vor = await page.evaluate(() => { tempoSetzen(4); zeichnen(); const b = document.querySelector('#h-tempo [data-tempo="4"]');
      return { tempo, gesperrt:b.classList.contains('gesperrt'), aria:b.getAttribute('aria-disabled'), lauf:tutorialLaeuft() }; });
    assert.deepEqual(vor, { tempo:1, gesperrt:true, aria:'true', lauf:true }, '4× in der Einführung gesperrt: ' + JSON.stringify(vor));
    await page.locator('#h-tempo [data-tempo="4"]').click({ force:true });   // aria-disabled: Playwright tippt sonst nicht
    assert.equal(await page.evaluate(() => tempo), 1);
    assert.match(await page.evaluate(() => S.log[0]?.text || ''), /4× geht erst/);
    const nach = await page.evaluate(() => { S.produktEntdeckungen = {kabel:{status:'gesehen'}}; zeichnen(); tempoSetzen(4);
      return { tempo, gesperrt:document.querySelector('#h-tempo [data-tempo="4"]').classList.contains('gesperrt') }; });
    assert.deepEqual(nach, { tempo:4, gesperrt:false }, 'nach dem ersten Produkt geht 4×');
    assert.deepEqual(fehler, []);
    await page.close();
  }

  /* ---------- Karte, Symbol, Bremse ---------- */
  const page = await browser.newPage({ viewport:{ width:1280, height:720 } });
  const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
  await page.goto(url);
  const ls = JSON.parse(await readFile(new URL('../zustaende/firma-engpass.json', import.meta.url), 'utf8'));
  await page.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
  await page.reload();
  await page.locator('#spielmenue-weiter').click();
  // Sobald das Spiel nach dem Laden läuft, öffnet sich die Karte
  await page.waitForSelector('#schleier:not([hidden]) .eng-karte', { timeout:5000 });
  assert.equal(await page.locator('.eng-k-was').count(), 1, 'erste Karte erklärt, was ein Engpass ist');
  assert.equal(await page.locator('.eng-k-tempo').count(), 0, 'ohne Bremse kein Satz zum Tempo');
  await page.locator('#d-wahlen .wahl', { hasText:'Später' }).click();
  // Nochmals als «erstes Mal», diesmal auf 4×: Bremse und Satz dazu
  await page.evaluate(() => { tempoSetzen(4); S.engpassKarte = false; zeichnen(); });
  await page.waitForSelector('#schleier:not([hidden]) .eng-karte', { timeout:5000 });
  const karte = await page.evaluate(() => ({
    art:document.querySelector('#d-art').textContent, titel:document.querySelector('#d-titel').textContent,
    hier:document.querySelector('.eng-kette li.hier')?.textContent.trim(), was:!!document.querySelector('.eng-k-was'),
    tempoText:!!document.querySelector('.eng-k-tempo'), knoepfe:[...document.querySelectorAll('#d-wahlen .wahl b')].map(b => b.textContent),
    tempo, gesehen:S.engpassKarte }));
  assert.equal(karte.art, 'Engpass');
  assert.match(karte.titel, /Zinn fehlt für Ladekabel/);
  assert.match(karte.hier, /Quelle.*Bisie.*Hier hängt es/s, 'Kette zeigt die Quelle als Stelle, die bremst: ' + karte.hier);
  assert.ok(karte.was && karte.tempoText, 'erste Karte erklärt, was ein Engpass ist, und warum 1×');
  assert.deepEqual(karte.knoepfe, ['Ziel zeigen', 'Später'], 'nur zwei Knöpfe, kein Speichern/Export');
  assert.equal(await page.locator('#d-wahlen [data-spielstand]').count(), 0);
  assert.equal(karte.tempo, 0, 'Spiel steht, solange die Karte offen ist');
  assert.equal(karte.gesehen, true);
  // «Ziel zeigen»: Karte zu, Blatt der Quelle offen (Fenster offen = Pause); nach dem Schliessen läuft das Spiel auf 1×
  await page.locator('#d-wahlen .wahl', { hasText:'Ziel zeigen' }).click();
  await page.waitForFunction(() => typeof offenesBlatt !== 'undefined' && offenesBlatt?.id === 'bisie', null, { timeout:5000 });
  await page.evaluate(() => { blattZu(); zeichnen(); });
  assert.equal(await page.evaluate(() => tempo), 1, 'nach der Karte auf 1× (vorher 4×)');
  // Danach: kein zweites Mal von selbst, aber Symbol über den Karten-Knöpfen
  assert.equal(await page.locator('#schleier').isHidden(), true);
  assert.equal(await page.locator('#zoom .eng-symbol').isVisible(), true);
  // Symbol antippen → grosse Karte wieder, diesmal ohne Grund-Erklärung; «Später» → Tempo wie vorher
  await page.evaluate(() => tempoSetzen(1));
  await page.locator('#zoom .eng-symbol').click();
  await page.waitForSelector('#schleier:not([hidden]) .eng-karte');
  assert.equal(await page.locator('.eng-k-was').count(), 0, 'zweite Karte ohne Grund-Erklärung');
  await page.locator('#d-wahlen .wahl', { hasText:'Später' }).click();
  assert.equal(await page.evaluate(() => tempo), 1);
  // Marke am Ort öffnet ebenfalls die Karte
  await page.locator('.pin .eng-marke').first().evaluate(m => m.click());
  await page.waitForSelector('#schleier:not([hidden]) .eng-karte');
  await page.locator('#d-wahlen .wahl', { hasText:'Später' }).click();
  // Neuer Engpass bei 4×: Bremse auf 1×, keine Karte, Symbol pulsiert
  const bremse = await page.evaluate(() => {
    tempoSetzen(4);
    S.mat.zinn = 500; S.mat.alu = 500; S.mat.kupfer = 0; S.fabriken.forEach(f => { f.knapp = 'kupfer'; });
    zeichnen();
    return { tempo, titel:window.__erzweltEngpass.engpass()?.titel, karte:!document.getElementById('schleier').hidden,
      neu:document.querySelector('#zoom .eng-symbol').classList.contains('neu') };
  });
  assert.match(bremse.titel, /Kupfer fehlt/);
  assert.deepEqual({ tempo:bremse.tempo, karte:bremse.karte, neu:bremse.neu }, { tempo:1, karte:false, neu:true }, JSON.stringify(bremse));
  // Derselbe Engpass bremst nicht gleich nochmals
  assert.equal(await page.evaluate(() => { tempoSetzen(4); zeichnen(); zeichnen(); return tempo; }), 4);
  // Spielstand: das neue Feld übersteht Prüfung beim Import
  assert.equal(await page.evaluate(() => spielstandZustand(JSON.parse(JSON.stringify(S))).engpassKarte), true);
  assert.deepEqual(fehler, []);
  console.log('PASS Engpass: grosse Karte beim ersten Mal, danach Symbol; Ziel zeigen; neuer Engpass bremst auf 1×; 4× erst nach dem ersten Produkt');
} finally { await browser.close(); }
