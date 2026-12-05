// Händler im Dorf (5.12.2026): kommt sichtbar an, wartet am Handelsplatz, bis man verhandelt.
// Annehmen, Gegenangebot (zu tief → eine Geduld-Wolke weniger, er kommt entgegen), nach drei Wolken zieht er weiter.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const bilder = process.env.BILDER;   // Ordner für Bilder (optional)
const browser = await chromium.launch();
const page = await (await browser.newContext({viewport:{width:360, height:780}})).newPage();
const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
try {
  await page.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await page.locator('#spielmenue-neu').click();
  if (await page.locator('#bilder-intro').isVisible()) await page.keyboard.press('Escape');
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  await page.locator('.sd-code input').fill('BZ7KQ');
  await page.locator('.sd-code-einloesen').click();
  await page.getByRole('button', {name:/Mittel/}).filter({visible:true}).first().click();
  await page.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
  await page.locator('[data-sd-tun="name-los"]').click();
  // Handelsplatz nahe am Feuer, genug Leute und Nahrung
  const stand = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung;
    z.leute = 30; z.nahrung = 99; z.wasser = 99; z.holz = 99; z.zinn = 0;
    const i = [...A.erreicht()].filter(k => z.typ[k] === 'l' && !z.geb[k]).sort((a, b) => A.abstand(a, A.START) - A.abstand(b, A.START))[0];
    z.geb[i] = 'handel'; A.tun('abwaehlen'); return i; });
  // Er kommt bald (der erste nach etwa 6 s), läuft an und wartet dann
  const lauf = () => page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung;
    for (let k = 0; k < 120 && !(z.haendler?.da); k++){ z.nahrung = Math.max(z.nahrung, 60); z.wasser = 99; A.schritt(1); }
    return z.haendler; });
  let h = await lauf();
  assert.ok(h?.da, 'Händler ist angekommen: ' + JSON.stringify(h));
  assert.equal(h.geduld, 3);
  assert.ok(h.preis >= h.min && h.n === 3, 'Angebot: ' + JSON.stringify(h));
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.sd-haendler-marke.da').count(), 1, 'Marke mit Sprechblase auf der Karte');
  assert.ok(await page.evaluate(i => __erzweltSiedlung.zeiger().felder.includes(i), stand), 'Pfeil zeigt auf den wartenden Händler');
  assert.equal(await page.locator('.sd-zeiger.neu').count(), 1, 'gerade angekommen: Pfeil hüpft stärker');
  await page.waitForFunction(() => !document.querySelector('.sd-zeiger.neu'), null, {timeout:9000});   // nach ein paar Sekunden wieder normal
  // Er wartet, auch wenn man ihn nicht antippt
  assert.ok(await page.evaluate(() => { for (let k = 0; k < 60; k++) __erzweltSiedlung.schritt(1); return S.siedlung.haendler.da; }), 'wartet, bis man tippt');
  if (bilder) await page.screenshot({path:`${bilder}/haendler-karte.png`});
  // Antippen öffnet die Verhandlung
  await page.evaluate(i => __erzweltSiedlung.feldTippen(i), stand);
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.sd-panel .sd-handel-box').count(), 1, 'Verhandlung im Fenster des Handelsplatzes');
  if (bilder) await page.screenshot({path:`${bilder}/haendler-fenster.png`});
  // Zu tief bieten: Wolke weg, Antwort, er kommt entgegen
  const zuTief = await page.evaluate(() => { const h = S.siedlung.haendler, vorher = h.preis; h.gebot = 1; __erzweltSiedlung.tun('haendler-bieten'); return {geduld:h.geduld, rede:h.rede, preis:h.preis, vorher}; });
  assert.equal(zuTief.geduld, 2); assert.equal(zuTief.rede, 'haendler.zu-wenig'); assert.ok(zuTief.preis < zuTief.vorher, 'kommt entgegen');
  await page.waitForTimeout(200);
  assert.match(await page.locator('.sd-panel .sd-hd-antwort').textContent(), /zu wenig/);
  if (bilder) await page.screenshot({path:`${bilder}/haendler-zu-tief.png`});
  // Zweimal noch zu tief: er zieht weiter, kein Zinn
  const weg = await page.evaluate(() => { const A = __erzweltSiedlung, h = S.siedlung.haendler;
    for (let k = 0; k < 2; k++){ h.gebot = 1; A.tun('haendler-bieten'); } return {da:h.da, zinn:S.siedlung.zinn}; });
  assert.deepEqual(weg, {da:false, zinn:0});
  assert.ok(!(await page.evaluate(i => __erzweltSiedlung.zeiger().felder.includes(i), stand)), 'kein Pfeil mehr, wenn er weg ist');
  // Nächster Händler: Gegenangebot über seinem Mindestpreis → Handel zum gebotenen Preis
  h = await lauf();
  const gegen = await page.evaluate(() => { const z = S.siedlung, h = z.haendler, n = z.nahrung; h.gebot = Math.min(h.preis - 1, h.min); if (h.gebot < h.min) h.gebot = h.min;
    const gebot = h.gebot, preis = h.preis; __erzweltSiedlung.tun('haendler-bieten'); return {zinn:z.zinn, bezahlt:Math.round(n - z.nahrung), gebot, preis, da:h.da}; });
  assert.equal(gegen.zinn, 3); assert.equal(gegen.da, false);
  assert.equal(gegen.bezahlt, gegen.gebot >= gegen.preis ? gegen.preis : gegen.gebot, 'bezahlt das Gebot: ' + JSON.stringify(gegen));
  // Annehmen
  h = await lauf();
  const ja = await page.evaluate(() => { const z = S.siedlung, h = z.haendler, n = z.nahrung, zi = z.zinn, preis = h.preis; __erzweltSiedlung.tun('haendler-ja'); return {zinn:z.zinn - zi, bezahlt:Math.round(n - z.nahrung), preis}; });
  assert.equal(ja.zinn, 3); assert.equal(ja.bezahlt, ja.preis);
  // Mit Karren: Ochsenkarren, 5 Zinn
  h = await page.evaluate(() => { S.siedlung.upg = {...(S.siedlung.upg || {}), wagen:true}; return null; });
  h = await lauf();
  assert.equal(h.n, 5); assert.equal(h.art, 'ochsen');
  // Spielstand mit wartendem Händler ist gültig
  assert.ok(await page.evaluate(() => __erzweltSiedlung.pruefen(JSON.parse(JSON.stringify(S.siedlung)))), 'Spielstand gültig');
  assert.deepEqual(fehler, []);
  console.log('PASS Händler: kommt an, wartet, Gegenangebot (Geduld), zieht weiter, Handel zum Gebot, Annehmen, Ochsenkarren mit 5 Zinn');
} finally { await browser.close(); }
