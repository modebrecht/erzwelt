import assert from 'node:assert/strict';
import { chromium } from 'playwright';

// Spielmodi: Start in der Bronzezeit (fertiges Dorf, zweite Lektion) und Kapitel mit «Im Spiel»-Bezug
const browser = await chromium.launch();
const page = await (await browser.newContext({viewport:{width:360, height:780}, reducedMotion:'reduce'})).newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
await page.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
await page.locator('#spielmenue-neu').click();
await page.getByRole('button', {name:/^Hier starten/}).first().click();
if (await page.locator('#bilder-intro').isVisible()) await page.keyboard.press('Escape');
assert.equal(await page.locator('[data-sd-start]').count(), 3, 'Steinzeit, Bronzezeit, Gegenwart');
await page.locator('[data-sd-start="bronzezeit"]').click();
await page.getByRole('button', {name:/Mittel/}).filter({visible:true}).first().click();
await page.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
await page.locator('[data-sd-tun="name-los"]').click();
const dorf = await page.evaluate(() => { const z = S.siedlung, A = __erzweltSiedlung;
  return {epoche:z.epoche, start:z.start, leute:z.leute, axt:z.axt, huetten:Object.values(z.geb).filter(g => g === 'huette').length,
    schritt:A.aktuellerSchritt(), pruef:A.pruefen(JSON.parse(JSON.stringify(z))), meta:META.startWahl,
    bronze:__erzweltGeschichte.erreichbar('bronze'), eisen:__erzweltGeschichte.erreichbar('eisen'),
    verdirbt:z.nahrung > A.vorratSchutz()}; });
assert.deepEqual(dorf, {epoche:2, start:2, leute:10, axt:2, huetten:3, schritt:'weg', pruef:true, meta:'bronzezeit', bronze:true, eisen:false, verdirbt:false});
assert.equal(await page.locator('.sd-geb-bild[data-bild="blockhaus"], .sd-geb-bild[data-bild="pfahlbau"]').count(), 3);
assert.equal(await page.locator('.sd-metall').isVisible(), true);

// Kapitel «Bronze» kostet auch hier 1 Barren; nach dem Zeitsprung zeigt «Im Spiel» das eigene Dorf
await page.evaluate(() => { S.siedlung.barren = 1; __erzweltGeschichte.kapitelZeigen('bronze'); });
await page.locator('[data-gs-kaufen="bronze"]').click();
assert.equal(await page.locator('#lupe .gs-spiel').count(), 0, 'In der laufenden Siedlung kein Besuchs-Knopf');
await page.locator('#lupe .xzu').click();
await page.evaluate(() => { S.geschichte = {oetzi:1, bronze:1, eisen:1}; S.siedlung.fertig = true; S.siedlung.aktiv = false; S.nebel = {offen:['europa', 'afrika'], unterwegs:null}; });
await page.waitForFunction(() => document.getElementById('siedlung').hidden);
await page.evaluate(() => __erzweltGeschichte.kapitelZeigen('bronze'));
assert.match(await page.locator('#lupe .gs-spiel').textContent(), /selbst erlebt/);
assert.equal(await page.locator('#lupe .gs-spiel [data-sd-besuch]').count(), 1);
await page.locator('#lupe .xzu').click();
// Gegenwart: Kongo zeigt Kolwezi auf der Karte (Afrika erkundet), Lithium führt zur Expedition Südamerika
await page.evaluate(() => { S.geschichte.kongo = 1; __erzweltGeschichte.kapitelZeigen('kongo'); });
assert.match(await page.locator('#lupe .gs-spiel').textContent(), /Kolwezi/);
await page.locator('#lupe [data-gs-zeige="kolwezi"]').click();
await page.waitForFunction(() => document.getElementById('lupe').hidden);
await page.evaluate(() => { S.geschichte.lithium = 1; __erzweltGeschichte.kapitelZeigen('lithium'); });
assert.equal(await page.locator('#lupe .gs-spiel [data-gs-region="suedamerika"]').count(), 1);
await page.locator('#lupe .xzu').click();

assert.deepEqual(errors, []);
await browser.close();
console.log('PASS Spielmodi: Start-Wahl mit 3 Modi, Bronzezeit-Start (Dorf, Blockhäuser, Bronze ohne Ötzi), Kapitel «Im Spiel» (Dorf, Kolwezi, Expedition)');
