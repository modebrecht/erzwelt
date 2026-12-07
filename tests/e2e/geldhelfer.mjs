// Geldhelfer und Engpass-Marken: Marke an der Kasse (knapp nur auf Einfach, Minus immer),
// Antippen öffnet Blase mit Grund aus dem Spielstand; Engpass als Marke am Ort.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const errors = [];
const page = await (await browser.newContext({ viewport:{width:360, height:800}, reducedMotion:'reduce' })).newPage();
page.on('pageerror', error => errors.push(error.message));

async function spiel(stufe){
  await page.goto('http://127.0.0.1:4173/index.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('#spielmenue-neu').click();
  await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  await page.locator('.sd-code input').fill('GW4XR');   // Code statt direkter Wahl
  await page.locator('.sd-code-einloesen').click();
  await page.getByRole('button', { name: new RegExp(stufe) }).filter({ visible: true }).first().click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());   // Rohstoff-Intro beim Start in der Gegenwart
  return page.evaluate(() => {
    tempoSetzen(0); ereignisPruefen = () => {};
    S.tutorial = TUTORIAL.length;
    S.fabriken.push({produkt:'kabel', land:'china', arbeiter:0, restbau:0});
    S.produktEntdeckungen = {kabel:{status:'gesehen'}};
    S.arbeiterGesamt += 40; S.ware.kabel = 300;
    for (let i = 0; i < 12; i++) tagVor();
    S.kasse = 30000; zeichnen();
    return document.querySelector('#hud .pille.kasse .eng-marke')?.className || null;
  });
}const mittel = await spiel('Mittel');
assert.equal(mittel, null, 'auf Mittel keine Marke bei knapper Kasse');
// im Minus: auf jeder Stufe rot
assert.match(await page.evaluate(() => { S.kasse = -5000; zeichnen(); return document.querySelector('#hud .pille.kasse .eng-marke')?.className; }), /rot/);

const marke = await spiel('Einfach');
assert.match(marke || '', /gelb/, 'auf Einfach gelbe Marke an der Kasse');
assert.equal(await page.locator('#quest .geld-helfer').count(), 0, 'kein Kasten mehr in der Aufgabenkarte');
await page.locator('#hud .pille.kasse .eng-marke').click();
const text = await page.locator('.eng-blase').textContent();
assert.match(text, /Kasse wird knapp/);
assert.match(text, /Personen ohne Aufgabe/);
assert.match(text, /Kosten/);
// Antippen daneben schliesst
await page.mouse.click(200, 500);
assert.equal(await page.locator('.eng-blase').isHidden(), true);
// Kasse selbst öffnet auch
await page.locator('#hud .pille.kasse').click();
assert.equal(await page.locator('.eng-blase').isVisible(), true);
// «Zum Team» öffnet den Team-Reiter
await page.locator('.eng-blase [data-eng-seite="team"]').click();
assert.equal(await page.evaluate(() => aktiveSeite), 'team');
await page.evaluate(() => seiteWechseln('karte'));
// im Minus: rot, Blase öffnet einmal von selbst
await page.evaluate(() => { S.kasse = -5000; zeichnen(); });
assert.match(await page.locator('#hud .pille.kasse .eng-marke').getAttribute('class'), /rot/);
assert.match(await page.locator('.eng-blase').textContent(), /Kasse im Minus/);
// genug Geld: Marke weg
await page.evaluate(() => { S.kasse = 2e6; zeichnen(); });
assert.equal(await page.locator('#hud .pille.kasse .eng-marke').count(), 0);
assert.equal(await page.locator('.eng-blase').isHidden(), true);

// Engpass: Fabrik ohne Material → Marke an der Rohstoffquelle; Antippen öffnet die Engpass-Karte (engpass-karte.mjs),
// «Ziel zeigen» öffnet die Quelle. Erste Karte schon gesehen: sonst öffnet sie sich von selbst.
await page.evaluate(() => {
  S.engpassKarte = true;
  if (S.nebel && !S.nebel.offen.includes('afrika')){ S.nebel.offen.push('afrika'); window.__erzweltNebel?.zeichnen?.(); }   // Katanga liegt sonst im Nebel
  S.minen.katanga = {arbeiter:3,stufe:1,zufriedenheit:60,stillBis:0,malus:1,malusBis:0,ausbau:0,sicherheit:false,nachweis:false};
  S.fabriken = [{produkt:'kabel', land:'mexiko', arbeiter:12, restbau:0}]; S.mat = {}; zeichnen();
});
await page.locator('.pin[data-pin="mine"][data-id="katanga"] .eng-marke').evaluate(m => m.click());   // Pin wippt beim Fördern
assert.match(await page.locator('#d-titel').textContent(), /fehlt für/);
await page.locator('#d-wahlen .wahl', { hasText:'Ziel zeigen' }).click();
await page.waitForFunction(() => typeof offenesBlatt !== 'undefined' && offenesBlatt?.id === 'katanga', null, { timeout:5000 });

assert.deepEqual(errors, []);
await browser.close();
console.log('PASS Geldhelfer und Engpass-Marken: Marke an Kasse (gelb nur Einfach, rot immer), Blase mit Grund, Zum Team, Marke am Ort, Engpass-Karte, Ziel zeigen');
