import assert from 'node:assert/strict';
import { chromium } from 'playwright';

// Dorf in 3D (dorf-3d.js): Antippen über die 3D-Fläche, Schalter 2D/3D, Winter, Rückfall 2D im automatischen Test
const browser = await chromium.launch({args:['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']});
const basis = process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html';
const errors = [];
async function starten(url, art = 'steinzeit'){
  const page = await (await browser.newContext({viewport:{width:390, height:844}})).newPage();
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url);
  await page.locator('#spielmenue-neu').click();
  if (await page.locator('#bilder-intro').isVisible()) await page.keyboard.press('Escape');
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  if (art !== 'steinzeit'){ await page.locator('.sd-code input').fill(art === 'bronzezeit' ? 'BZ7KQ' : 'GW4XR'); await page.locator('.sd-code-einloesen').click(); }
  await page.getByRole('button', {name:/Einfach/}).filter({visible:true}).first().click();
  await page.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
  await page.locator('[data-sd-tun="name-los"]').click();
  return page;
}

// Ohne ?dorf3d=1 bleibt der automatische Test beim 2D-Brett (alle anderen Tests laufen so)
const flach = await starten(basis);
await flach.waitForTimeout(900);
assert.equal(await flach.evaluate(() => __erzweltDorf3d.info().aktiv), false);
assert.equal(await flach.locator('#siedlung canvas.sd-3d').count(), 0);
await flach.context().close();

// Mit ?dorf3d=1: 3D-Brett aktiv, 2D-Brett unsichtbar
const page = await starten(basis + '?dorf3d=1');
await page.waitForFunction(() => __erzweltDorf3d.info().aktiv && document.querySelector('#siedlung canvas.sd-3d:not([hidden])'), null, {timeout:15000});
assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#siedlung .sd-feldkarte')).visibility), 'hidden');
assert.equal(await page.evaluate(() => __erzweltDorf3d.info().gelaende), await page.evaluate(() => __erzweltSiedlung.N));
// Anleitung: Zeiger (Rand + Pfeil) auch in 3D
await page.waitForFunction(() => __erzweltDorf3d.info().zeiger >= 1 && __erzweltDorf3d.info().zeiger === __erzweltSiedlung.zeiger().felder.length);
// Wolkendecke über dem Nebel; Leute bekommen Rollen (am Feuer, beim Fällen)
assert.ok(await page.evaluate(() => __erzweltDorf3d.info().wolken > 20), 'Wolken über dem Nebel');
assert.ok(await page.evaluate(() => __erzweltDorf3d.info().rollen.every(r => r.startsWith('feuer'))), 'Am Anfang alle am Feuer');
// Ein Tipp auf ein Waldfeld in der 3D-Fläche setzt es auf die Fäll-Liste und öffnet das Panel
const wald = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung, sicht = new Set(A.sicht());
  return [...sicht].filter(j => 'wd'.includes(z.typ[j]) && A.nachbarn(j).some(k => A.erreicht().has(k))).sort((a, b) => A.abstand(a, A.START) - A.abstand(b, A.START))[0]; });
await page.waitForTimeout(800);   // Kamera ist eingeschwenkt
const [x, y] = await page.evaluate(i => __erzweltDorf3d.bildschirmVon(i), wald);
assert.equal(await page.evaluate(([x, y]) => __erzweltDorf3d.feldBei(x, y), [x, y]), wald, 'Raycast trifft das Feld');
await page.mouse.click(x, y);
await page.waitForFunction(i => S.siedlung.liste.includes(i), wald);
await page.waitForFunction(() => __erzweltDorf3d.info().rollen.some(r => r.startsWith('fall')), null, {timeout:5000});
assert.match(await page.locator('.sd-panel h3').textContent(), /Wald/);
// Neues Gebäude wächst hoch (Effekt), gefällter Wald: «+Holz» fliegt zum Zähler
await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.holz = 50; const i = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); A.tun('abwaehlen'); A.feldTippen(i); A.tun('bauen', 'brunnen'); });
await page.waitForFunction(() => __erzweltDorf3d.info().effekte >= 1, null, {timeout:5000});
// (gefällt wird erst, wenn jemand am Baum steht – sonst nach doppelter Wegzeit; darum ein grosser Schritt)
await page.evaluate(i => { const z = S.siedlung; if (!z.liste.includes(i)) z.liste.push(i); z.arbeit[i] = 999; __erzweltSiedlung.schritt(12); }, wald);
assert.equal(await page.locator('body > .sd-plus').count(), 1, '+Holz fliegt');
await page.waitForFunction(() => !document.querySelector('.sd-plus'), null, {timeout:8000});
// Wischen wählt nichts aus
const vorher = await page.evaluate(() => S.siedlung.liste.length);
await page.mouse.move(200, 400); await page.mouse.down(); await page.mouse.move(260, 460, {steps:6}); await page.mouse.up();
assert.equal(await page.evaluate(() => S.siedlung.liste.length), vorher);
// Winter: Schnee auf den Bäumen
await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.gefaellt = 1;
  for (const g of ['brunnen', 'feld', 'huette', 'holzfaeller']){ const i = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); z.geb[i] = g; }
  z.axt = Math.max(z.axt, 1); z.jahr = 95; A.schritt(.1); });
await page.waitForFunction(() => __erzweltDorf3d.info().winter && __erzweltDorf3d.info().schnee, null, {timeout:5000});
assert.equal(await page.evaluate(() => __erzweltDorf3d.info().aehren), 0, 'Im Winter keine Ähren auf dem Feld, nur Stoppeln');
// Holzvorrat sichtbar: Beige am Feuer füllt sich zuerst, dann das Holzlager
await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; const i = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); z.geb[i] = 'lager'; z.holz = 30; A.schritt(.01); });
await page.waitForFunction(() => { const n = __erzweltDorf3d.info().scheite; return n.feuer > 0 && n.lager === 0; }, null, {timeout:5000});
await page.evaluate(() => { S.siedlung.holz = 150; });
await page.waitForFunction(() => { const n = __erzweltDorf3d.info().scheite; return n.lager > 50; }, null, {timeout:5000});
// Schalter 2D/3D: zurück aufs flache Brett und wieder 3D, Wahl wird gemerkt
await page.locator('#siedlung .sd-grafik').click();
await page.waitForFunction(() => !__erzweltDorf3d.info().aktiv && META.dorfGrafik === '2d');
assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#siedlung .sd-feldkarte')).visibility), 'visible');
await page.locator('#siedlung .sd-grafik').click();
await page.waitForFunction(() => __erzweltDorf3d.info().aktiv && META.dorfGrafik === '3d');

// Bronzezeit-Start: fertiges Dorf mit Gebäuden in 3D
const bronze = await starten(basis + '?dorf3d=1', 'bronzezeit');
await bronze.waitForFunction(() => __erzweltDorf3d.info().aktiv && __erzweltDorf3d.info().gebaeude >= 9, null, {timeout:15000});
// Wege: niemand läuft länger als ~5 s auf der Stelle (Ausweichen/Überspringen statt Hängen)
{ const spur = {}; let haenger = 0;
  for (let k = 0; k < 14; k++){
    await bronze.waitForTimeout(600);
    (await bronze.evaluate(() => __erzweltDorf3d.info().figuren)).forEach(([rolle, phase, x, z], n) => {
      const v = (spur[n] ||= []); v.push({rolle, phase, x, z});
      const lauf = v.slice(-9);
      if (lauf.length === 9 && lauf.every(e => e.phase === 'geht' && e.rolle === rolle) && Math.hypot(lauf[0].x - x, lauf[0].z - z) < .03) haenger++;
    });
  }
  assert.equal(haenger, 0, 'Leute hängen nicht beim Laufen fest'); }
// Über den Bach nur über die Brücke: Feld hinter dem Bach freimachen, Brücke bauen → Weg führt über die Brücke, nicht durchs Wasser
{ const r = await bronze.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung, err = A.erreicht();
    for (const w of [...Array(A.N).keys()].filter(i => z.typ[i] === 'b' && !z.geb[i] && A.nachbarn(i).some(j => err.has(j)))){
      const da = A.nachbarn(w).find(j => err.has(j)), dort = A.nachbarn(w).find(j => !err.has(j) && 'wdgl'.includes(z.typ[j]) && A.abstand(j, da) === 2 && !A.nachbarn(j).some(k => err.has(k)));
      if (dort === undefined) continue;
      const t = [...z.typ]; t[dort] = 'l'; z.typ = t.join(''); z.geb[w] = 'bruecke'; z.geb[dort] = 'feld';
      const weg = __erzweltDorf3d.weg(da, dort);
      return {weg, wasser:(weg || []).filter(i => z.typ[i] === 'b' && z.geb[i] !== 'bruecke').length, ueberBruecke:(weg || []).some(i => z.geb[i] === 'bruecke') || weg === null}; }
    return null; });
  assert.ok(r, 'Bach mit Land dahinter gefunden');
  assert.equal(r.wasser, 0, 'Weg über die Brücke oder ganz über Land, nie durchs Wasser: ' + JSON.stringify(r)); }
// Leute gehen wirklich über die Brücke: Holz jenseits des Bachs fällen → auf den Brettern (Höhe, Mitte), nie durchs Wasser
await bronze.evaluate(() => __erzweltDorf3d.messenAus());
{ const f = await bronze.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung, err = A.erreicht();
    // nächster Bach zuerst: liegt die Brücke weit weg, war die Figur in 30 s manchmal noch nicht dort (Test schlug ab und zu fehl)
    for (const w of [...Array(A.N).keys()].filter(i => z.typ[i] === 'b' && !z.geb[i]).sort((a, b) => A.abstand(a, A.START) - A.abstand(b, A.START))){
      const da = A.nachbarn(w).find(j => err.has(j)); if (da === undefined) continue;
      const dort = A.nachbarn(w).find(j => !err.has(j) && z.typ[j] !== 'b' && !z.geb[j] && !A.nachbarn(j).some(k => err.has(k) && k !== w));
      if (dort === undefined) continue;
      const t = [...z.typ]; t[dort] = 'w'; z.typ = t.join('');   // Wald hinter dem Bach (Karte ist zufällig)
      z.geb[w] = 'bruecke'; z.liste = [dort]; z.arbeit = {}; return {w}; }
    return null; });
  assert.ok(f, 'Bach mit Wald dahinter gefunden');
  const [bx, bz, bh] = await bronze.evaluate(w => __erzweltDorf3d.feldPos(w), f.w);
  let auf = 0, nass = 0, tief = 0; const verlauf = []; let erster = null;
  // bis zu 30 s: liegt die Brücke weit vom Dorf, braucht die Figur länger (die Arbeit läuft schon, die Figur ist noch unterwegs)
  for (let k = 0; k < 300 && auf < 40; k++){
    await bronze.waitForTimeout(100);
    const lp = await bronze.evaluate(() => __erzweltDorf3d.leutePos().map(p => [...p.slice(0, 3), S.siedlung.typ[p[3]], S.siedlung.geb[p[3]] || '', p[4] + '/' + p[5] + '@' + p[3]]));
    lp.forEach((q, n) => { (verlauf[n] ||= []).push([k, +q[0].toFixed(2), +q[2].toFixed(2), q[3], q[5]]); if (verlauf[n].length > 30) verlauf[n].shift(); if (q[3] === 'b' && q[4] !== 'bruecke' && q[1] > .3 && !erster) erster = verlauf[n].slice(); });
    for (const [x, y, z, typ, geb] of lp){
      if (geb === 'bruecke'){ auf++; if (Math.hypot(x - bx, z - bz) < .6 && y - bh < .25) tief++; }   // am Ufer weicher Übergang
      else if (typ === 'b' && y > .3) nass++; } }
  assert.ok(auf > 0, 'jemand geht über die Brücke');
  assert.deepEqual([nass, tief], [0, 0], 'nie übers Wasser, auf der Brücke auf den Brettern. Verlauf der ersten Person im Wasser [Schritt, x, z, Feldtyp, Rolle/Phase@Feld]: ' + JSON.stringify(erster)); }
// Kleidung je Epoche: Bronzezeit-Leute tragen Wolle; Wechsel der Epoche kleidet alle neu ein
await bronze.waitForFunction(() => __erzweltDorf3d.info().leuteEp === 2, null, {timeout:8000});
await bronze.evaluate(() => { S.siedlung.epoche = 4; });
await bronze.waitForFunction(() => __erzweltDorf3d.info().leuteEp === 4, null, {timeout:8000});
await bronze.evaluate(() => { S.siedlung.epoche = 2; });
await bronze.waitForFunction(() => __erzweltDorf3d.info().leuteEp === 2, null, {timeout:8000});
// Händler in 3D: läuft vom Rand zum Stand; die Meldung kommt erst, wenn er dort steht (Matty, 6.12.2026)
const hd = await bronze.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.leute = Math.max(z.leute, 20);
  const i = [...A.erreicht()].filter(k => z.typ[k] === 'l' && !z.geb[k]).sort((a, b) => A.abstand(a, A.START) - A.abstand(b, A.START))[0];
  z.geb[i] = 'handel'; A.tun('abwaehlen');
  for (let k = 0; k < 400 && !z.haendler?.da; k++){ z.nahrung = 99; z.wasser = 99; A.schritt(1); }
  return {da:!!z.haendler?.da, amStand:__erzweltDorf3d.haendlerAmStand(), letzte:A.meldeLog().split(' | ').pop()}; });
assert.ok(hd.da && !hd.amStand && !/angekommen/i.test(hd.letzte), 'unterwegs noch keine Meldung: ' + JSON.stringify(hd));
await bronze.waitForFunction(() => __erzweltDorf3d.haendlerAmStand() || __erzweltSiedlung.meldeLog().includes('angekommen'), null, {timeout:40000});
await bronze.waitForFunction(() => /angekommen/i.test(__erzweltSiedlung.meldeLog().split(' | ').pop()), null, {timeout:3000});
// Gekauftes Werkzeug: die Leute tragen das neue Beil (siedlung.axt)
await bronze.evaluate(() => { S.siedlung.axt = 3; });
await bronze.waitForFunction(() => __erzweltDorf3d.info().leuteAxt === 3, null, {timeout:8000});
// Dorfbesuch «heute» läuft jetzt auch in 3D (Häuser, Kirche, Scheune …), Leute ausgeblendet; zurück zu «damals»
await bronze.evaluate(() => { const z = S.siedlung; z.fertig = true; z.aktiv = false; const b = document.createElement('button'); b.dataset.sdBesuch = '1'; document.body.append(b); b.click(); b.remove(); });
await bronze.waitForFunction(() => document.querySelector('[data-sd-tun="heute"]'), null, {timeout:5000});
await bronze.evaluate(() => __erzweltSiedlung.tun('heute'));
await bronze.waitForFunction(() => __erzweltDorf3d.info().aktiv && __erzweltDorf3d.info().gebaeude >= 9 && __erzweltSiedlung.zustand3d().heute, null, {timeout:8000});
await bronze.evaluate(() => __erzweltSiedlung.tun('damals'));
await bronze.waitForFunction(() => __erzweltDorf3d.info().aktiv && !__erzweltSiedlung.zustand3d().heute, null, {timeout:8000});

assert.deepEqual(errors, []);
await browser.close();
console.log('PASS Dorf 3D: Kleidung je Epoche, Beil nach Werkzeug, Leute über die Brücke (auch mit Knick), 2D im Test ohne Parameter, 3D mit ?dorf3d=1, Antippen per Raycast, Wischen wählt nichts, Winter-Schnee, Holzbeigen füllen sich, Schalter 2D/3D, Bronzezeit-Dorf, Besuch «heute» in 3D, Wege ohne Hänger');
