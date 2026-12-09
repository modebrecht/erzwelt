// Dorf auf Schwer (Matty, 7.12.2026): alles wie Mittel. Bis 9.12. kosteten Bauwerke 10 % mehr Holz; seit Matty «A»
// (9.12.2026) kostet Bauen auf Mittel und Schwer wie auf Einfach (Brücke 20), Feuerholz wie Einfach (feuer .7).
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless:true });
try {
  const page = await browser.newPage();
  await page.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await page.waitForFunction(() => window.__erzweltSiedlungWerte && typeof S !== 'undefined');
  const r = await page.evaluate(() => {
    const { WERTE, STUFEN } = window.__erzweltSiedlungWerte, alt = S.schwierigkeit, out = {};
    for (const st of ['einfach', 'mittel', 'schwer']){ S.schwierigkeit = st; out[st] = { huette:WERTE.kosten.huette, mine:WERTE.kosten.mine, brunnen:WERTE.kosten.brunnen }; }
    S.schwierigkeit = alt;
    return { out, gleich:JSON.stringify(STUFEN.schwer) === JSON.stringify(STUFEN.mittel), bauHolz:STUFEN.schwer.bauHolz,
      bruecke:[STUFEN.einfach.bruecke, STUFEN.mittel.bruecke, STUFEN.schwer.bruecke], feuer:[STUFEN.einfach.verbrauch, STUFEN.mittel.feuer], basis:WERTE.kostenBasis.huette };
  });
  assert.deepEqual(r.out.mittel, { huette:30, mine:60, brunnen:24 });
  assert.deepEqual(r.out.einfach, r.out.mittel, 'Einfach: gleiche Baukosten wie Mittel');
  assert.deepEqual(r.out.schwer, r.out.mittel, 'Schwer: gleiche Baukosten wie Mittel und Einfach');
  assert.equal(r.gleich, true, 'Schwer hat im Dorf dieselben Werte wie Mittel');
  assert.equal(r.bauHolz, undefined); assert.deepEqual(r.bruecke, [20, 20, 20]); assert.deepEqual(r.feuer, [.7, .7]); assert.equal(r.basis, 30);
  console.log('PASS Dorf Schwer: wie Mittel; Bauen und Feuerholz wie Einfach (Hütte 30, Brücke 20)');
} finally { await browser.close(); }
