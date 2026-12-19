// Umsetzung der Analyse vom 19.12.2026 (docs/ANALYSE-2026-12-19.md, E3, E4, E6):
// - Kundschafter-Schritt zeigt «Fehlt: Nahrung» auf der Aufgabenkarte
// - Ziel-Seite: «Bis zum Ziel fehlen noch» und «Bis Bronze fehlen noch» nennen denselben Betrag
// - «… eingestellt · ab jetzt Lohn» nur beim ersten Mal als Meldung, danach nur im Verlauf
// - Handy: Aufgabenleiste zeigt auch mit offener Seite den Titel des Tipps
// - Team am PC: Lohn-Kachel bricht die Zahl nicht um
// - Handy: Tempo, Zahnrad, Verlauf, «Ziel zeigen», Dorf-Knöpfe treffen auf mindestens 44 px Höhe
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

const url = process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html';
const zustand = n => readFile(new URL(`../zustaende/${n}.json`, import.meta.url), 'utf8').then(JSON.parse);
const browser = await chromium.launch({ headless:true });
const fehler = [];
const seite = async (w, h) => { const handy = w < 820; const p = await browser.newPage({ viewport:{ width:w, height:h }, isMobile:handy, hasTouch:handy }); p.on('pageerror', e => fehler.push(String(e))); return p; };
const laden = async (p, n) => {
  const ls = await zustand(n);
  await p.goto(url);
  await p.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
  await p.reload();
  await p.locator('#spielmenue-weiter').click();
  await p.evaluate(() => tempoSetzen(0));
};
// Trefferhöhe: Element oder absolutes ::before/::after
const trefferHoehe = (p, sel) => p.locator(sel).first().evaluate(b => {
  const k = b.getBoundingClientRect(); let h = k.height;
  for (const ps of ['::before', '::after']){ const v = getComputedStyle(b, ps); if (v.content === 'none' || v.position !== 'absolute') continue;
    h = Math.max(h, k.height - (parseFloat(v.top) || 0) - (parseFloat(v.bottom) || 0)); }
  return Math.round(h);
});

try {
  // ---------- Dorf: Kundschafter ohne Proviant ----------
  const d = await seite(412, 915);
  await d.goto(url); await d.evaluate(() => localStorage.clear()); await d.reload();
  await d.locator('#spielmenue-neu').click();
  if (await d.locator('#bilder-intro').isVisible()) await d.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await d.locator('.sd-startwahl').evaluate(x => { x.open = true; });
  await d.locator('.sd-code input').fill('EZ5HT'); await d.locator('.sd-code-einloesen').click();
  await d.locator('#d-wahlen').getByRole('button', { name:/^Mittel/ }).click();
  if (await d.locator('#bilder-intro').isVisible()) await d.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await d.locator('[data-sd-tun="name-los"]').click();
  assert.equal(await d.evaluate(() => window.__erzweltSiedlung.aktuellerSchritt()), 'erkunden');
  const erster = await d.locator('#siedlung .sd-aufgabe p').first().innerText();
  assert.match(erster, /^Tippe auf den Nebel/, 'Handlung zuerst: ' + erster);
  await d.evaluate(() => { S.siedlung.nahrung = 0; });
  await d.waitForFunction(() => /Fehlt/.test(document.querySelector('#siedlung .sd-aufgabe .sd-fehlt')?.textContent || ''), null, { timeout:5000 });
  // Zugeklappt (nach 8 s) bleibt die Handlung sichtbar
  await d.waitForTimeout(8600);
  const kurz = await d.locator('#siedlung .sd-aufgabe p').first().innerText();
  assert.match(kurz, /Tippe auf den Nebel/, 'zugeklappt: ' + kurz);
  for (const sel of ['#siedlung .sd-verlauf-knopf', '#siedlung .sd-grafik', '#siedlung .sd-auf-mehr'])
    assert.ok(await trefferHoehe(d, sel) >= 44, `${sel}: Trefferfläche ${await trefferHoehe(d, sel)} px`);
  await d.close();

  // ---------- Firma Handy: Titel in der Aufgabenleiste, Knöpfe ----------
  const h = await seite(360, 780);
  await laden(h, 'firma-tipp');
  await h.evaluate(() => { seiteWechseln('wissen'); zeichnen(); });
  await h.waitForTimeout(300);
  assert.equal(await h.locator('#quest').evaluate(q => q.classList.contains('mini')), true);
  assert.equal(await h.locator('#quest #q-titel').isVisible(), true, 'Titel des Tipps sichtbar');
  await h.evaluate(() => { seiteWechseln('karte'); zeichnen(); });
  await h.waitForTimeout(300);
  for (const sel of ['#h-tempo button[data-tempo="1"]', '#einstauf', '#toast-history-control', '#quest .objective-guide-action'])
    assert.ok(await trefferHoehe(h, sel) >= 44, `${sel}: Trefferfläche ${await trefferHoehe(h, sel)} px`);
  // Einstellen: erstes Mal Meldung, zweites Mal leise
  await h.evaluate(() => { S.log = []; S.erledigt.mal_einstellen = 0; einstellNotiz('a'); einstellNotiz('b'); });
  assert.deepEqual(await h.evaluate(() => S.log.map(e => e.art)), ['geld leise', 'geld']);
  await h.close();

  // ---------- Firma PC: Ziel-Beträge gleich, Lohn-Kachel ----------
  const pc = await seite(1280, 720);
  await laden(pc, 'firma-aufgabe9');
  await pc.evaluate(() => { seiteWechseln('ziel'); zeichnen(); });
  await pc.waitForTimeout(300);
  const text = await pc.locator('body').innerText();
  const ziel = /Bis zum Ziel fehlen noch\s+CHF\s*([\d'’]+)/.exec(text), bronze = /Bis Bronze fehlen noch\s+CHF\s*([\d'’]+)/.exec(text);
  assert.ok(ziel && bronze, 'beide Sätze da');
  assert.equal(bronze[1], ziel[1], `gleicher Betrag: ${ziel[1]} / ${bronze[1]}`);
  await pc.evaluate(() => { seiteWechseln('team'); zeichnen(); });
  await pc.waitForTimeout(300);
  const zeilen = await pc.evaluate(() => [...document.querySelectorAll('.werte > .wert b')].filter(b => b.offsetParent).map(b => [b.textContent, Math.round(b.getBoundingClientRect().height / parseFloat(getComputedStyle(b).lineHeight))]));
  for (const [t, n] of zeilen) assert.equal(n, 1, `Kachel «${t}» einzeilig`);
  await pc.close();

  assert.deepEqual(fehler, []);
  console.log('analyse-1912: ok');
} finally {
  await browser.close();
}
