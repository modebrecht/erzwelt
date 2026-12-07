// Dorf auf Schwer (Matty, 7.12.2026): alles wie Mittel, nur Bauwerke kosten 10 % mehr Holz (aufgerundet).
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
    const { bauHolz, bruecke, ...schwer } = STUFEN.schwer, { bruecke:b2, ...mittel } = STUFEN.mittel;
    return { out, gleich:JSON.stringify(schwer) === JSON.stringify(mittel), bauHolz, bruecke, basis:WERTE.kostenBasis.huette };
  });
  assert.deepEqual(r.out.mittel, { huette:30, mine:60, brunnen:24 });
  assert.deepEqual(r.out.einfach, r.out.mittel, 'Einfach: gleiche Baukosten wie Mittel');
  assert.deepEqual(r.out.schwer, { huette:33, mine:66, brunnen:27 }, 'Schwer: +10 %, aufgerundet');
  assert.equal(r.gleich, true, 'Schwer hat sonst dieselben Werte wie Mittel');
  assert.equal(r.bauHolz, 1.1); assert.equal(r.bruecke, 33); assert.equal(r.basis, 30);
  console.log('PASS Dorf Schwer: wie Mittel, Bauwerke +10 % Holz (Hütte 33, Brücke 33)');
} finally { await browser.close(); }
