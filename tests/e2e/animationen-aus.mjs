// «Animationen: aus» stoppt wirklich alles: keine Animation, kein Übergang – in der Firma und im Dorf,
// auch an ::before/::after. Schützt die Vorrang-Regel in reduced-motion-final.js (6.12.2026).
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless:true });
try {
  for (const datei of ['firma-aufgabe9', 'dorf-bronze']){
    const ls = JSON.parse(await readFile(new URL(`../zustaende/${datei}.json`, import.meta.url), 'utf8'));
    const page = await browser.newPage({ viewport:{ width:412, height:915 } });
    await page.goto('http://127.0.0.1:4173/index.html');
    await page.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
    await page.reload();
    await page.locator('#spielmenue-weiter').click();
    await page.waitForTimeout(2000);
    const { bewegt, alle } = await page.evaluate(() => {
      document.body.dataset.anim = '0';
      const bewegt = []; let alle = 0;
      for (const e of document.querySelectorAll('*')) for (const ps of [null, '::before', '::after']){
        const c = getComputedStyle(e, ps); alle++;
        if (c.animationName !== 'none' || (c.transitionDuration && c.transitionDuration !== '0s'))
          bewegt.push(`${e.tagName.toLowerCase()}.${[...e.classList].join('.')}${ps || ''}: ${c.animationName} ${c.transitionDuration}`);
      }
      return { bewegt: bewegt.slice(0, 10), alle };
    });
    assert.ok(alle > 1000, `${datei}: zu wenige Elemente geprüft (${alle})`);
    assert.deepEqual(bewegt, [], `${datei}: bewegt sich trotz «Animationen: aus»`);
    console.log(`ok ${datei}: ${alle} Elemente ruhig`);
    await page.close();
  }
} finally { await browser.close(); }
