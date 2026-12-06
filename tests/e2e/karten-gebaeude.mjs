// Gekaufte Orte der Firma stehen als 3D-Gebäude auf der Karte (höchstens 55 px), offene bleiben runde Pins
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch();
const page = await (await browser.newContext({viewport:{width:1280, height:720}})).newPage();
const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
try {
  await page.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  // Pin-Positionen vorberechnet (pins-positionen.js); sonst rechnet der Browser beim ersten Blick auf die Karte
  assert.ok(await page.evaluate(() => window.__erzweltKarteTeile?.pinsVorberechnet), 'pins-positionen.js veraltet: node scripts/pins-berechnen.mjs');
  await page.locator('#spielmenue-neu').click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  await page.locator('.sd-code input').fill('GW4XR');
  await page.locator('.sd-code-einloesen').click();
  await page.locator('#d-wahlen').getByRole('button', {name:/^Mittel/}).click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.evaluate(() => { delete S.nebel; window.__erzweltNebel?.zeichnen(); });   // ohne Nebel: dieser Test prüft etwas anderes (Code-Start hat seit 6.12.2026 Nebel)
  await page.evaluate(() => tempoSetzen(0));
  // vorher: keine Gebäude
  assert.equal(await page.locator('#welt .pin.geb').count(), 0);
  const ids = await page.evaluate(() => {
    const nach = mat => MINEN.find(m => m.mat === mat).id;
    const ids = {li:nach('lithium'), si:nach('silizium'), au:nach('gold'), cu:nach('kupfer')};
    for (const id of Object.values(ids)) S.minen[id] = {arbeiter:8,stufe:1,zufriedenheit:60,stillBis:0,malus:1,malusBis:0,ausbau:0,sicherheit:true,nachweis:true};
    S.minen[ids.cu].stillBis = S.tag + 20;
    S.raff[RAFF_ORTE[0].id] = {arbeiter:3,ausbau:0};
    S.fabriken = [{produkt:'kabel',land:'deutschland',arbeiter:4,restbau:0}];
    zeichnen(); return ids;
  });
  const art = id => page.locator(`#welt .pin[data-id="${id}"] img.geb3d`).getAttribute('data-art');
  assert.equal(await art(ids.li), 'salzsee');
  assert.equal(await art(ids.si), 'steinbruch');
  assert.equal(await art(ids.au), 'untertage');
  assert.equal(await art(ids.cu), 'tagebau');
  assert.equal(await page.locator('#welt .pin[data-pin="raff"].geb img.geb3d').getAttribute('data-art'), 'raffinerie');
  assert.equal(await page.locator('#welt .pin[data-pin="fab"][data-id="deutschland"] img.geb3d').getAttribute('data-art'), 'fabrik');
  // Streik bleibt sichtbar, Rohstoff-Kürzel bleibt am Gebäude
  assert.ok(await page.locator(`#welt .pin.geb.alarm[data-id="${ids.cu}"]`).count());
  assert.equal((await page.locator(`#welt .pin[data-id="${ids.cu}"] .sym`).textContent()).trim(), 'Cu');
  // nah herangezoomt: Gebäude wachsen mit, höchstens doppelt so gross (seit 6.12.2026); offene Orte ohne Gebäude
  await page.evaluate(id => { zeigeAuf(id, 3); ansichtAnwenden(); }, ids.au);
  await page.waitForTimeout(700);
  const groesse = await page.evaluate(() => Math.max(...[...document.querySelectorAll('#welt .pin.geb img.geb3d')].flatMap(i => { const r = i.getBoundingClientRect(); return [r.width, r.height]; })));
  assert.ok(groesse > 80 && groesse <= 111, 'Gebäude ' + groesse + ' px');
  assert.ok(await page.locator('#welt .pin.zu').count() > 0);
  // Ziel-Wink am Gebäude: Schein statt Vergrössern
  await page.evaluate(() => document.querySelector('#welt .pin.geb[data-pin="fab"]').classList.add('wink'));
  assert.equal(await page.locator('#welt .pin.geb[data-pin="fab"] .knopf').evaluate(k => getComputedStyle(k).transform), 'none');
  // Schein: Kopie mit starkem Schein pulsiert (Deckkraft, läuft auf dem Grafikchip), gleiches Bild und gleiche Grösse
  const schein = await page.locator('#welt .pin.geb[data-pin="fab"]').evaluate(p => { const i = p.querySelector('img.geb3d'), s = p.querySelector('img.geb-schein'), a = i.getBoundingClientRect(), b = s.getBoundingClientRect();
    return {anim:getComputedStyle(s).animationName, gleich:s.getAttribute('src') === i.getAttribute('src'), lage:Math.max(Math.abs(a.left - b.left), Math.abs(a.top - b.top), Math.abs(a.width - b.width), Math.abs(a.height - b.height))}; });
  assert.equal(schein.anim, 'gebSchein'); assert.ok(schein.gleich, 'Schein: gleiches Bild'); assert.ok(schein.lage < 0.5, 'Schein deckt das Gebäude: ' + schein.lage);
  assert.equal(await page.locator('#welt .pin.zu img.geb3d').count(), 0);
  // Ausbau sichtbar: Stufe 0 klein (46 px), ab Ausbau 10 Stufe 1, Fabrik mit 10 Grundplätzen Stufe 2 (55 px)
  // Grösse ohne das Mitwachsen beim Zoomen (pinGroesse im Kern: Faktor 0.45 + 0.55·Zoom, 0.62 bis 2)
  const masse = sel => page.locator(sel).evaluate(i => { const k = Math.max(0.62, Math.min(2, 0.45 + ansicht.z * 0.55));
    return {st:i.dataset.stufe, max:Math.max(i.getBoundingClientRect().width, i.getBoundingClientRect().height) / k, src:i.src.length}; });
  const vorher = await masse(`#welt .pin[data-id="${ids.au}"] img.geb3d`);
  assert.equal(vorher.st, '0'); assert.ok(vorher.max <= 46.5, 'Stufe 0 ' + vorher.max);
  await page.evaluate(([au]) => { S.minen[au].ausbau = 12; S.fabriken[0].ausbau = 9; zeichnen(); }, [ids.au]);
  await page.waitForTimeout(1100);
  const nachher = await masse(`#welt .pin[data-id="${ids.au}"] img.geb3d`), fab = await masse('#welt .pin[data-pin="fab"][data-id="deutschland"] img.geb3d');
  assert.equal(nachher.st, '1'); assert.ok(nachher.max > vorher.max && nachher.max <= 51.5, 'Stufe 1 ' + nachher.max);
  assert.notEqual(nachher.src, vorher.src);
  assert.equal(fab.st, '2'); assert.ok(fab.max > 51 && fab.max <= 55.5, 'Stufe 2 ' + fab.max);
  // Fenster des Orts: dasselbe Bild neben dem Titel; vor dem Kauf blass als Vorschau
  await page.evaluate(id => blattFuellen('mine', id), ids.au);
  await page.waitForTimeout(400);
  assert.deepEqual(await page.locator('#blatt .titelzeile .blatt-geb').evaluate(e => [e.dataset.art, e.dataset.stufe, e.classList.contains('vorschau'), e.textContent.trim()]), ['untertage', '1', false, 'ausgebaut']);
  const offen = await page.evaluate(() => MINEN.find(m => !S.minen[m.id]).id);
  await page.evaluate(id => blattFuellen('mine', id), offen);
  await page.waitForTimeout(400);
  assert.ok(await page.locator('#blatt .titelzeile .blatt-geb.vorschau img').count());
  await page.evaluate(() => blattZu());
  // Verkauf/Verlust: Gebäude verschwindet wieder
  await page.evaluate(id => { delete S.minen[id]; zeichnen(); }, ids.li);
  assert.equal(await page.locator(`#welt .pin[data-id="${ids.li}"] img.geb3d`).count(), 0);
  assert.deepEqual(fehler, []);
  console.log('PASS Kartengebäude: Abbauart je Rohstoff, Raffinerie, Fabrik, Streik, Ausbau in 3 Stufen (46/51/55 px), Bild im Fenster (Vorschau vor dem Kauf), offene Orte ohne Gebäude');
} finally { await browser.close(); }
