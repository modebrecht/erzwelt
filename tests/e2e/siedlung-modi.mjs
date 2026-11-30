import assert from 'node:assert/strict';
import { chromium } from 'playwright';

// Spielmodi: Start in der Bronzezeit (fertiges Dorf, zweite Lektion) und Kapitel mit «Im Spiel»-Bezug
const browser = await chromium.launch();
const page = await (await browser.newContext({viewport:{width:360, height:780}, reducedMotion:'reduce'})).newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
await page.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
await page.locator('#spielmenue-neu').click();
if (await page.locator('#bilder-intro').isVisible()) await page.keyboard.press('Escape');
assert.equal(await page.locator('[data-sd-start]').count(), 0, 'Später einsteigen nur mit Code');
await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
await page.locator('.sd-code input').fill('BZ7KQ');   // Code statt direkter Wahl
await page.locator('.sd-code-einloesen').click();
await page.getByRole('button', {name:/Mittel/}).filter({visible:true}).first().click();
await page.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
await page.locator('[data-sd-tun="name-los"]').click();
const dorf = await page.evaluate(() => { const z = S.siedlung, A = __erzweltSiedlung;
  return {epoche:z.epoche, start:z.start, leute:z.leute, axt:z.axt, huetten:Object.values(z.geb).filter(g => g === 'huette').length,
    schritt:A.aktuellerSchritt(), pruef:A.pruefen(JSON.parse(JSON.stringify(z))), meta:META.codes?.bronzezeit,
    bronze:__erzweltGeschichte.erreichbar('bronze'), eisen:__erzweltGeschichte.erreichbar('eisen'),
    verdirbt:z.nahrung > A.vorratSchutz()}; });
assert.deepEqual(dorf, {epoche:2, start:2, leute:14, axt:2, huetten:2, schritt:'weg', pruef:true, meta:true, bronze:true, eisen:false, verdirbt:false});
assert.equal(await page.locator('.sd-geb-bild[data-bild="blockhaus"], .sd-geb-bild[data-bild="pfahlbau"]').count(), 2);
assert.equal(await page.locator('.sd-metall').isVisible(), true);
// Alte Spielstände (Karte 8 × 12) ziehen in die grosse Karte um: Gebäude bleiben am gleichen Ort
const umzug = await page.evaluate(() => { const A = __erzweltSiedlung, z = JSON.parse(JSON.stringify(S.siedlung)), sp = 12, alt = i => (Math.floor(i / sp) - 4) * 8 + (i % sp - 4);
  const x = {...z, typ:[...Array(96).keys()].map(k => z.typ[(Math.floor(k / 8) + 4) * sp + k % 8 + 4]).join(''), geb:Object.fromEntries(Object.entries(z.geb).map(([k, g]) => [alt(+k), g])),
    arbeit:{}, liste:[], erkundet:[], nuss:{}, kunde:null};
  const ok = A.pruefen(x);
  return {ok, len:x.typ.length, gleich:JSON.stringify(x.geb) === JSON.stringify(z.geb), tal:x.typ === z.typ}; });
assert.deepEqual(umzug, {ok:true, len:192, gleich:true, tal:true});
// Metall-Zähler kommen nacheinander: bei «Weg zum Erz» nur Erz, Kupfer/Zinn/Bronze/Barren erst mit ihrer Aufgabe
assert.deepEqual(await page.evaluate(() => ['erz', 'kupfer', 'zinn', 'bronze', 'barren'].map(k => !document.querySelector('.sd-metall .sd-' + k).hidden)), [true, false, false, false, false]);
// Wald wächst im Frühling nicht auf dem Weg zum Erz nach (sonst sprang die Aufgabe zurück auf «Weg fällen»)
const weg = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung, N = A.N, err = A.erreicht();
  const zielNah = i => A.nachbarn(i).some(j => z.typ[j] === 'e');
  const von = new Map(), q = [...err]; err.forEach(i => von.set(i, -1));
  let ziel = -1;
  while (q.length && ziel < 0){ const i = q.shift(); for (const j of A.nachbarn(i)){ if (von.has(j) || 'be'.includes(z.typ[j])) continue; von.set(j, i); if (zielNah(j)){ ziel = j; break; } q.push(j); } }
  const t = [...z.typ]; let n = 0; for (let i = ziel; i >= 0 && !err.has(i); i = von.get(i)){ t[i] = 'l'; n++; } z.typ = t.join('');
  const vorher = A.aktuellerSchritt();
  for (let k = 1; k <= 4; k++){ z.jahr = k * 120 - .1; A.schritt(.2); }
  return {n, vorher, nachher:A.aktuellerSchritt()}; });
assert.ok(weg.n >= 1, 'Weg gefällt');
assert.deepEqual([weg.vorher, weg.nachher], ['mine', 'mine'], 'Nach vier Frühlingen ist der Weg zum Erz noch offen');
// Keine Sackgasse: Ist rundum alles abgeholzt, bringen Samen im Frühling trotzdem neuen Wald (auch ohne Wald daneben)
const samen = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung, typ = z.typ, jahr = z.jahr;
  for (let k = 0; k < 30; k++){ const err = A.erreicht(); z.typ = [...z.typ].map((c, i) => 'wd'.includes(c) && A.nachbarn(i).some(j => err.has(j)) ? 'l' : c).join(''); }
  const kann = () => [...Array(A.N).keys()].filter(i => 'wd'.includes(z.typ[i]) && A.nachbarn(i).some(j => A.erreicht().has(j))).length;
  const vorher = kann(); z.jahr = 119.9; A.schritt(.2); const nachher = kann(); z.typ = typ; z.jahr = jahr; return {vorher, nachher}; });
assert.equal(samen.vorher, 0);
assert.ok(samen.nachher >= 1, 'Im Frühling wächst wieder Wald');

// Code-Start Bronzezeit: Stall, Räucherhaus, Steg werden erst ab «Bronze sammeln» einzeln vorgestellt
assert.equal(await page.evaluate(() => __erzweltSiedlung.bauListe().includes('steg')), false, 'Steg noch nicht vorgestellt');
// Bootssteg mit Einbaum: nur am Ufer; Wasser bis 3 Felder vom Steg wird befahrbar; eine Person fischt
const ufer = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung, err = A.erreicht(); z.neu = ['stall', 'raeucher', 'steg'];
  const istUfer = i => A.nachbarn(i).some(j => z.typ[j] === 'b');
  let i = [...err].find(i => z.typ[i] === 'l' && !z.geb[i] && istUfer(i));
  if (i === undefined){ i = [...err].find(k => !z.geb[k] && 'lg'.includes(z.typ[k]) && A.nachbarn(k).some(j => !'b'.includes(z.typ[j]))); const w = A.nachbarn(i).find(j => !err.has(j) && !z.geb[j]); const a = [...z.typ]; a[w] = 'b'; z.typ = a.join(''); }
  const binnen = [...err].find(k => z.typ[k] === 'l' && !z.geb[k] && !istUfer(k));
  return {i, binnen, vorher:err.size}; });
await page.evaluate(i => { S.siedlung.holz = 100; __erzweltSiedlung.feldTippen(i); }, ufer.binnen);
assert.equal(await page.locator('.sd-bau[data-wert="steg"]').count(), 0, 'Kein Steg ohne Wasser daneben');
await page.evaluate(() => __erzweltSiedlung.tun('abwaehlen'));
await page.evaluate(i => __erzweltSiedlung.feldTippen(i), ufer.i);
await page.locator('.sd-bau[data-wert="steg"]').click();
const steg = await page.evaluate(i => { const A = __erzweltSiedlung, z = S.siedlung, err = A.erreicht();
  return {geb:z.geb[i], wasser:[...err].some(k => z.typ[k] === 'b' && !z.geb[k]), mehr:err.size, pruef:A.pruefen(JSON.parse(JSON.stringify(z))), bild:!!document.querySelector('.sd-feldkarte use[href="#sd-steg"]')}; }, ufer.i);
assert.equal(steg.geb, 'steg'); assert.ok(steg.wasser && steg.mehr > ufer.vorher, 'Einbaum: Wasser befahrbar, mehr erreichbar');
assert.equal(steg.pruef, true); assert.equal(steg.bild, true);

// Handelsplatz: nach dem Karren die Verbesserung «Händler mit Boot» (Uluburun) – Zinn kommt schneller
const handel = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.holz = 100; z.bronze = 20; z.upg = {...(z.upg || {}), wagen:true};
  const i = [...A.erreicht()].find(k => z.typ[k] === 'l' && !z.geb[k]); z.geb[i] = 'handel'; A.tun('abwaehlen'); A.feldTippen(i); return i; });
assert.match(await page.locator('.sd-panel .sd-upg').first().textContent(), /Händler mit Boot.*Uluburun/s);
await page.locator('.sd-panel [data-sd-tun="upg"][data-wert="boot"]').click();
assert.deepEqual(await page.evaluate(() => [S.siedlung.upg.boot, Math.round(S.siedlung.holz), S.siedlung.bronze]), [true, 60, 15]);
assert.match(await page.evaluate(() => textVon('geschichte.bronze.t2')), /Uluburun.*10 Tonnen Kupfer und 1 Tonne Zinn/);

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

// «Denk weiter»: zweite Frage nach der ersten; falsch → Hinweis, richtig → CHF 5000 beim ersten Versuch (nicht beim zweiten)
await page.evaluate(() => { S.geschichte = {oetzi:1, bronze:1, eisen:1, gold:1, goldkueste:1, potosi:1, kongo:1}; delete S.geschichte2; __erzweltGeschichte.kapitelZeigen('kongo'); });
assert.equal(await page.locator('#lupe .gs-denk [data-gs-denk]').count(), 3);
await page.locator('#lupe [data-gs-denk="kongo"][data-wahl="b"]').click();
assert.match(await page.locator('#lupe .gs-denk .quiz-rueckmeldung').textContent(), /Nicht ganz/);
const kasse2 = await page.evaluate(() => S.kasse);
await page.locator('#lupe [data-gs-denk="kongo"][data-wahl="a"]').click();
assert.deepEqual(await page.evaluate(k => [S.geschichte2.kongo, S.kasse - k], kasse2), [2, 0], 'Später richtig: kein Bonus');
assert.match(await page.locator('#lupe .gs-denk').textContent(), /Richtig!/);
await page.locator('#lupe .xzu').click();
await page.evaluate(() => __erzweltGeschichte.kapitelZeigen('potosi'));
const kasse3 = await page.evaluate(() => S.kasse);
await page.locator('#lupe [data-gs-denk="potosi"][data-wahl="a"]').click();
assert.deepEqual(await page.evaluate(k => [S.geschichte2.potosi, S.kasse - k], kasse3), [1, 5000]);
await page.locator('#lupe .xzu').click();
// Ohne gelöste erste Frage keine Denkfrage
await page.evaluate(() => { S.geschichte.selten = 0; __erzweltGeschichte.kapitelZeigen('selten'); });
assert.equal(await page.locator('#lupe .gs-denk').count(), 0);
await page.locator('#lupe .xzu').click();
assert.deepEqual(await page.evaluate(() => [__erzweltGeschichte.fortschritt().denk, __erzweltCertificate.report().kapitel.denk]), [2, 2]);

assert.deepEqual(errors, []);
await browser.close();
console.log('PASS Spielmodi: Start-Wahl mit 3 Modi, Bronzezeit-Start (Dorf, Blockhäuser, Bronze ohne Ötzi), Kapitel «Im Spiel» (Dorf, Kolwezi, Expedition), Denkfragen');
