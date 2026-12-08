// Firma-Seiten und Kartenknöpfe (Matty, 8.12.2026):
// - Handy: rechts nur noch «!» und «Ansicht» (Zoomen mit zwei Fingern), Kartennamen im Fenster «Ansicht»,
//   «Ziel zeigen» rückt den Ort links neben die Knöpfe.
// - PC 1280×720: Markt, Team, Ziel zweispaltig, Wissen im Raster, Tipp neben dem Titel.
// - Markt als Stand (Kisten = Lager / 10, Figuren, Münzen fliegen zur Kasse), Ziel als Medaillen-Weg.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

const url = process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html';
const ls = JSON.parse(await readFile(new URL('../zustaende/firma-engpass.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ headless:true });
const laden = async page => {
  await page.goto(url);
  await page.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
  await page.reload();
  await page.locator('#spielmenue-weiter').click();
  await page.evaluate(() => { tempoSetzen(0); S.engpassKarte = true; seiteWechseln('karte'); zeichnen(); });
};
try {
  // ---------- Handy ----------
  const handy = await browser.newPage({ viewport:{ width:360, height:780 }, isMobile:true, hasTouch:true });
  const fehlerH = []; handy.on('pageerror', e => fehlerH.push(String(e)));
  await laden(handy);
  const knoepfe = await handy.evaluate(() => [...document.querySelectorAll('#zoom > button')].filter(b => b.offsetParent).map(b => b.id || b.className || b.dataset.zoom));
  assert.equal(knoepfe.length, 2, 'Handy: nur «!» und «Ansicht» – ' + knoepfe);
  assert.ok(knoepfe.includes('filterknopf') && !knoepfe.includes('kartennamen-knopf'), String(knoepfe));
  await handy.locator('#filterknopf').click();
  const namen = handy.locator('#ebenen #kartennamen-knopf');
  assert.equal(await namen.isVisible(), true, 'Kartennamen im Fenster «Ansicht»');
  await namen.click();
  assert.equal(await namen.getAttribute('aria-pressed'), 'true');
  assert.equal(await handy.evaluate(() => document.body.classList.contains('filter-offen')), true, 'Fenster bleibt offen');
  const fokus = await handy.evaluate(() => { zeigeAuf('katanga', 1.6); const [mx] = px('katanga');
    return { x:ansicht.x + mx * ansicht.z, knoepfe:document.getElementById('zoom').getBoundingClientRect().left }; });
  assert.ok(fokus.x < fokus.knoepfe - 100, 'Ziel zeigen: Ort links der Knöpfe ' + JSON.stringify(fokus));
  assert.deepEqual(fehlerH, []);
  await handy.close();

  // ---------- PC ----------
  const pc = await browser.newPage({ viewport:{ width:1280, height:720 } });
  const fehler = []; pc.on('pageerror', e => fehler.push(String(e)));
  await laden(pc);
  assert.equal(await pc.evaluate(() => [...document.querySelectorAll('#zoom [data-zoom]')].filter(b => b.offsetParent).length), 2, 'PC: +/− bleiben');
  for (const s of ['markt', 'team', 'ziel']){
    const r = await pc.evaluate(s => { seiteWechseln(s); const sp = [...document.querySelectorAll('#seite > .seiten-spalten > .spalte')];
      return { zwei:document.getElementById('seite').classList.contains('zweispaltig'), spalten:sp.map(x => x.children.length) }; }, s);
    assert.equal(r.zwei, true, s);
    assert.equal(r.spalten.length, 2, s + ': zwei Spalten');
    assert.ok(r.spalten.every(n => n > 0), s + ': beide Spalten gefüllt ' + r.spalten);
  }
  // Tipp neben dem Titel, nicht darüber
  const kopf = await pc.evaluate(() => { seiteWechseln('ziel'); const q = document.getElementById('quest').getBoundingClientRect(), h = document.querySelector('#seite h1').getBoundingClientRect();
    return { qLinks:q.left, hRechts:h.right, qOben:q.top, hOben:h.top }; });
  assert.ok(kopf.qLinks >= kopf.hRechts - 1 && Math.abs(kopf.qOben - kopf.hOben) < 40, 'Tipp neben dem Titel ' + JSON.stringify(kopf));
  // Wissen: Felder im Raster
  assert.equal(await pc.evaluate(() => { seiteWechseln('wissen'); const k = [...document.querySelectorAll('#seite .segkarte')]; return k.length > 1 && k[0].getBoundingClientRect().top === k[1].getBoundingClientRect().top; }), true, 'Wissen: zwei Felder nebeneinander');
  // Markt als Stand: 85 Stück = 9 Kisten; Münzen fliegen beim Verkauf
  const stand = await pc.evaluate(() => { S.ware[Object.keys(PRODUKT)[0]] = 0; for (const p in S.ware) S.ware[p] = 0; S.ware[Object.keys(PRODUKT)[0]] = 85; seitenStand = ''; seiteWechseln('markt');
    return { kisten:document.querySelectorAll('.markt-stand .ms-kisten i').length, figuren:document.querySelectorAll('.markt-stand .ms-leute svg').length, v:S.verkaeufer }; });
  assert.equal(stand.kisten, 9);
  assert.equal(stand.figuren, Math.min(6, stand.v));
  assert.ok(await pc.evaluate(() => { window.__erzweltMarktStand.muenzen(50000); return document.querySelectorAll('.ms-flug').length > 0; }), 'Münzen fliegen');
  // Ziel als Medaillen-Weg mit blasser Figur fürs Tempo
  const weg = await pc.evaluate(() => { seiteWechseln('ziel'); return { stationen:document.querySelectorAll('.medaillen-weg .station').length, du:!!document.querySelector('.medaillen-weg .weg-figur.du'), geist:!!document.querySelector('.medaillen-weg .weg-figur.geist') }; });
  assert.deepEqual(weg, { stationen:3, du:true, geist:true });
  // Schmales Fenster: wieder eine Spalte
  await pc.setViewportSize({ width:1000, height:720 });
  await pc.waitForTimeout(300);
  assert.equal(await pc.evaluate(() => document.querySelectorAll('#seite .seiten-spalten').length), 0, '1000 px: eine Spalte');
  assert.deepEqual(fehler, []);
  console.log('PASS firma-seiten: Handy 2 Knöpfe, Namen im Fenster, Fokus frei; PC zwei Spalten, Tipp im Kopf, Stand, Medaillen-Weg');
} finally {
  await browser.close();
}
