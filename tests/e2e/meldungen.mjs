// Meldungen (Toasts): kommen mit Animation, gehen mit «toast-aus» wirklich weg.
// Die Vergleichsbilder sehen keine Animationen; dieser Test schon (6.12.2026: ohne Vorrang blieb ein Toast stehen).
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

const ls = JSON.parse(await readFile(new URL('../zustaende/firma-tipp.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ headless:true });
try {
  for (const [breite, hoehe] of [[1280, 720], [412, 915]]){
    const page = await browser.newPage({ viewport:{ width:breite, height:hoehe } });
    await page.goto('http://127.0.0.1:4173/index.html');
    await page.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
    await page.reload();
    await page.locator('#spielmenue-weiter').click();
    await page.waitForFunction(() => typeof toastsErneuern === 'function');
    await page.evaluate(() => { tempoSetzen(0); notiz('Testmeldung', 'gut'); toastsErneuern(); });
    await page.waitForTimeout(700);
    const ein = await page.evaluate(() => { const c = getComputedStyle(document.querySelector('#toasts .toast')); return {anim:c.animationName, opacity:+c.opacity, rand:c.borderLeftWidth}; });
    assert.equal(ein.anim, 'toastPremiumIn', `${breite}: Einblend-Animation`);
    assert.ok(ein.opacity > .9, `${breite}: sichtbar nach dem Einblenden`);
    assert.equal(ein.rand, '4px', `${breite}: Rand links`);
    // Lage: links unten über der Leiste, so breit wie Platz bis zum Zoom (handy-layout.js)
    const lage = await page.evaluate(() => { const r = document.getElementById('toasts').getBoundingClientRect(); return {links:Math.round(r.left), breite:Math.round(r.width), soll:Math.min(innerWidth - 66, 430), unten:innerHeight - r.bottom}; });
    assert.equal(lage.links, 0, `${breite}: Meldungen am linken Rand`);
    assert.ok(Math.abs(lage.breite - lage.soll) <= 1, `${breite}: Breite ${lage.breite} statt ${lage.soll}`);
    assert.ok(lage.unten > 40, `${breite}: über der Leiste unten (${lage.unten} px Abstand)`);
    await page.evaluate(() => document.querySelector('#toasts .toast').classList.add('toast-aus'));
    await page.waitForTimeout(900);
    const aus = await page.evaluate(() => +getComputedStyle(document.querySelector('#toasts .toast')).opacity);
    assert.ok(aus < .05, `${breite}: «toast-aus» blendet aus (Deckkraft ${aus})`);
    await page.close();
  }
  console.log('meldungen: Toasts blenden ein und aus');
} finally {
  await browser.close();
}
