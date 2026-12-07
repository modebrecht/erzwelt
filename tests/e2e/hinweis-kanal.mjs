// Hinweis-Kanal (7.12.2026): Monatsabschluss ohne Neuigkeit ist «leise» – nur im Verlauf, kein Toast.
// Verlust oder Kippen ins Plus meldet sich weiter. Spielstand mit «gut leise» lässt sich laden.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless:true });
try {
  const page = await browser.newPage({ viewport:{ width:412, height:915 } });
  const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
  await page.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  const ls = JSON.parse(await readFile(new URL('../zustaende/firma-tipp.json', import.meta.url), 'utf8'));
  await page.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
  await page.reload();
  await page.locator('#spielmenue-weiter').click();
  await page.waitForTimeout(800);
  const r = await page.evaluate(() => {
    tempoSetzen(0);
    const monat = () => notiz(textVon('didacticshould.monatsabschluss-loehne-betrieb', {p1:chf(1000), p2:chf(500)}));
    const fall = (tag, letzt, ein) => { S.tag = tag; S.monatsBilanz = {ein:0, aus:0, letzt}; S.eingenommen = ein; S.ausgegeben = 0; monat(); return S.log[0].art; };
    return {
      frueh:fall(60, 5000, 9000),          // Lernphase: immer zeigen
      ruhig:fall(300, 5000, 9000),         // Gewinn wie vorher → leise
      verlust:fall(330, 5000, 1000),       // Verlust → zeigen
      gekippt:fall(360, -2000, 9000),      // von minus zu plus → zeigen
      erster:fall(390, null, 9000),        // erster Monat der Etappe → zeigen
    };
  });
  const leise = a => /\bleise\b/.test(a || '');
  assert.deepEqual(Object.fromEntries(Object.entries(r).map(([k, a]) => [k, leise(a)])), {frueh:false, ruhig:true, verlust:false, gekippt:false, erster:false}, JSON.stringify(r));

  // Kein Toast für den leisen Eintrag, aber im Verlauf
  const toast = await page.evaluate(async () => {
    document.getElementById('toasts').replaceChildren(); S.log = []; S.tag = 400;
    S.monatsBilanz = {ein:0, aus:0, letzt:5000}; S.eingenommen = 9000; S.ausgegeben = 0;
    notiz(textVon('didacticshould.monatsabschluss-loehne-betrieb', {p1:chf(1000), p2:chf(500)}));
    toastsErneuern(); await new Promise(r => setTimeout(r, 100));
    return { toasts:document.querySelectorAll('#toasts .toast').length, log:S.log.length, art:S.log[0].art };
  });
  assert.equal(toast.toasts, 0, 'leiser Monat darf nicht aufpoppen');
  assert.equal(toast.log, 1);

  // Spielstand mit «gut leise» besteht die Import-Prüfung
  const gelesen = await page.evaluate(() => { try { return spielstandZustand(JSON.parse(JSON.stringify(S))).log[0].art; } catch (e) { return 'FEHLER ' + e.message; } });
  assert.ok(leise(gelesen), 'Import: ' + gelesen);
  assert.deepEqual(fehler, []);
  console.log('PASS Hinweis-Kanal: ruhiger Monat leise, Verlust/Kippen/Lernphase sichtbar, Import ok');
} finally { await browser.close(); }
