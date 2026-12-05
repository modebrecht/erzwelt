// Löhne laufen jeden Tag auf. Wer kurz vor der Monatsabrechnung alle Leute abzieht, spart nichts mehr,
// und wer kurz davor anstellt, zahlt nur die Tage, an denen die Leute arbeiten.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch();
const page = await (await browser.newContext({viewport:{width:1280, height:720}})).newPage();
const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
try {
  await page.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await page.locator('#spielmenue-neu').click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  await page.locator('.sd-code input').fill('GW4XR');
  await page.locator('.sd-code-einloesen').click();
  await page.locator('#d-wahlen').getByRole('button', {name:/^Mittel/}).click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  const r = await page.evaluate(() => {
    tempoSetzen(0); Math.random = () => 0.99;   // keine Ereignisse
    S.tutorial = TUTORIAL.length; S.kasse = 5e6;
    const id = MINEN.slice().sort((a, b) => LAND[b.land].lohn - LAND[a.land].lohn)[0].id;   // teuerstes Land
    S.minen[id] = {arbeiter:0,stufe:1,zufriedenheit:60,stillBis:0,malus:1,malusBis:0,ausbau:0};
    S.arbeiterGesamt = 40; S.lohnLauf = 0; S.betriebLauf = 0;
    const abrechnung = () => { const s = S.kasse; tagVor(); return s - S.kasse; };
    // Fall 1: 29 Tage mit 40 Leuten, an Tag 30 alle abziehen
    S.minen[id].arbeiter = 40;
    const voll = lohnsumme() + betriebskostenMonat();
    while (S.tag < 30) tagVor();
    S.minen[id].arbeiter = 0;
    const trick = abrechnung();   // Tag 31: Abrechnung
    // Fall 2: Leute erst an Tag 59 wieder einteilen, Abrechnung an Tag 61
    while (S.tag < 59) tagVor();
    S.minen[id].arbeiter = 40;
    tagVor();
    const spaet = abrechnung();
    return {voll, trick, spaet};
  });
  assert.ok(r.trick > r.voll * 0.85, `Abziehen vor der Abrechnung spart zu viel: ${Math.round(r.trick)} statt etwa ${Math.round(r.voll)}`);
  assert.ok(r.spaet < r.voll * 0.4, `Spät einteilen kostet den ganzen Monat: ${Math.round(r.spaet)} von ${Math.round(r.voll)}`);
  assert.deepEqual(fehler, []);
  console.log(`PASS Lohnabrechnung: Monat ${Math.round(r.voll)}, mit Abzug an Tag 30 trotzdem ${Math.round(r.trick)}, erst an Tag 59 eingeteilt ${Math.round(r.spaet)}`);
} finally { await browser.close(); }
