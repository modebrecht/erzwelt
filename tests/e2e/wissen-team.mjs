import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({viewport:{width:360,height:800}, reducedMotion:'reduce'});
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const guide = page.getByRole('button', {name:'Aktuelles Ziel anzeigen'});
const team = page.locator('#team-einsaetze');

try {
  await page.goto('http://127.0.0.1:4173/index.html');
  await page.locator('#spielmenue-neu').click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  await page.locator('.sd-code input').fill('GW4XR');   // Code statt direkter Wahl
  await page.locator('.sd-code-einloesen').click();
  await page.locator('#d-wahlen').getByRole('button', {name:/^Mittel/}).click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());   // Rohstoff-Intro beim Start in der Gegenwart
  await page.evaluate(() => { delete S.nebel; window.__erzweltNebel?.zeichnen(); });   // ohne Nebel: dieser Test prüft etwas anderes (Code-Start hat seit 6.12.2026 Nebel)

  await page.evaluate(() => {
    tempoSetzen(0);
    S.tutorial = TUTORIAL.length;
    S.wissenQuestFlow.collected.basis = true;
    zeichnen();
  });
  assert.match(await page.locator('#q-text').innerText(), /Eröffne zuerst eine eigene Rohstoffquelle/);
  assert.equal(await guide.count(), 0);

  const erwartet = await page.evaluate(() => {
    S.minen.boke = {arbeiter:0,stufe:1,zufriedenheit:55,stillBis:0,malus:1,malusBis:0,ausbau:0,sicherheit:true,nachweis:true};
    S.minen.katanga = {...S.minen.boke, arbeiter:3, stufe:2};
    S.raff.r_china = {arbeiter:2,ausbau:0};
    S.fabriken = [{produkt:'kabel',land:'mexiko',arbeiter:4,restbau:0}];
    S.verkaeufer = 2;
    S.arbeiterGesamt = 14;
    S.perks.mod1 = S.perks.mod2 = true;
    ebenen.mine = false;
    zeichnen();
    const rohstoff = 3 * LAND[MINEN.find(m => m.id === 'katanga').land].lohn * LOHNSTUFE[2].faktor;
    const personal = (rohstoff + 2*LAND.china.lohn + 4*LAND.mexiko.lohn + 2*VERKAUF_LOHN + 3*200) * .94;
    const betrieb = (9000 + 14000) * .85 * (S.schwierigkeit === 'einfach' ? .5 : 1);
    return {
      rohstoff:chf(rohstoff * .94), frei:chf(3*200*.94), personal:chf(personal),
      betrieb:chf(betrieb), gesamt:chf(personal+betrieb), wert:personal+betrieb
    };
  });
  if (await page.locator('#quest.kompakt').count()) await page.locator('#quest #q-titel').click();
  await guide.click();
  await page.waitForFunction(() => offenesBlatt?.id === 'katanga' && ebenen.mine &&
    document.activeElement.dataset.tun === 'lohn');
  await page.locator('#blatt #zu').click();
  await page.locator('#dock button[data-seite="team"]').click();
  assert.match(await team.innerText(), /Lohn CHF\s[\d']+ pro Monat/);   // Stellenbrett (team-brett.js, 8.12.2026)
  assert.match(await team.innerText(), /alle 30 Spieltage/);   // «Laufende Kosten zählen jeden Tag. Abgerechnet wird alle 30 Spieltage.»
  assert.equal(await team.locator('#team-personalkosten').innerText(), erwartet.personal);
  assert.equal(await team.locator('#team-betriebskosten').innerText(), erwartet.betrieb);
  assert.equal(await team.locator('#team-gesamtausgaben').innerText(), erwartet.gesamt);
  assert.match(await team.locator('.brett-zeile').filter({hasText:'Katanga'}).innerText(), new RegExp('Lohn ' + erwartet.rohstoff + ' pro Monat'));
  assert.ok((await team.locator('.brett-zeile.ohne').innerText()).includes(erwartet.frei), 'Ohne Aufgabe: Lohn ' + erwartet.frei);
  assert.ok(await team.evaluate(el => el.scrollWidth <= el.clientWidth));

  const belastung = await page.evaluate(() => {
    S.tag = 29;
    // Löhne laufen täglich auf: die Tage 2 bis 29 (28 Tage) sind schon gezählt
    S.lohnLauf = lohnsumme() * 28 / 30; S.betriebLauf = betriebskostenMonat() * 28 / 30;
    const ausgaben = S.ausgegeben;
    tagVor();
    const tag30 = S.ausgegeben - ausgaben;
    tagVor();
    return [tag30, S.ausgegeben - ausgaben];
  });
  assert.equal(belastung[0], 0);
  assert.ok(Math.abs(belastung[1] - erwartet.wert) <= 1, `Abrechnung ${belastung[1]} statt ${erwartet.wert}`);   // auf ganze Franken gerundet
  assert.deepEqual(errors, []);
  console.log('PASS knowledge targets and team costs: owned mine, wage control, monthly wages and actual debit');
} finally {
  await browser.close();
}
