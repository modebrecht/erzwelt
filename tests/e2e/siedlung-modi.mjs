import assert from 'node:assert/strict';
import { chromium } from 'playwright';

// Spielmodi: Start in der Bronzezeit (fertiges Dorf, zweite Lektion) und Kapitel mit «Im Spiel»-Bezug
const browser = await chromium.launch();
// Winterkarte (einmalig, pausiert das Spiel) blockiert sonst Klicks, wenn die Zeit in den Tests über den Herbst läuft
const seite = async opt => { const c = await browser.newContext(opt); await c.addInitScript(() => { window.__ohneWinterkarte = true; }); return c.newPage(); };
const page = await seite({viewport:{width:360, height:780}, reducedMotion:'reduce'});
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
// Holzfäller bleibt nicht stecken: Reichweite 2, ohne Wald pflanzt er auf eine leere Lichtung daneben und fällt sie wieder
const hf = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung, snap = JSON.stringify(z);
  const i = +Object.keys(z.geb).find(k => z.geb[k] === 'holzfaeller');
  const t = z.typ.split(''); for (let j = 0; j < A.N; j++) if (A.abstand(i, j) <= 3 && 'wd'.includes(t[j])) t[j] = 'l'; z.typ = t.join('');
  z.nahrung = 200; z.wasser = 200; z.holz = 10; z.liste = []; const ort = A.pflanzOrt(i), g0 = z.gefaellt;
  for (let k = 0; k < 120; k++) A.schritt(.5);
  const r = {ohneZiel:A.holzfaellerZiel(i) === undefined || z.gefaellt > g0, ort:ort !== undefined, gefaellt:z.gefaellt > g0};
  Object.assign(z, JSON.parse(snap)); A.schritt(.01); return r; });
assert.deepEqual(hf, {ohneZiel:true, ort:true, gefaellt:true});
assert.equal(await page.locator('.sd-geb-bild[data-bild="blockhaus"], .sd-geb-bild[data-bild="pfahlbau"]').count(), 2);
assert.equal(await page.locator('.sd-metall').isVisible(), true);
// Alte Spielstände (Karte 8 × 12) ziehen in die grosse Karte um: Gebäude bleiben am gleichen Ort
const umzug = await page.evaluate(() => { const A = __erzweltSiedlung, z = JSON.parse(JSON.stringify(S.siedlung)), sp = 12, alt = i => (Math.floor(i / sp) - 4) * 8 + (i % sp - 4);
  const x = {...z, typ:[...Array(96).keys()].map(k => z.typ[(Math.floor(k / 8) + 4) * sp + k % 8 + 4]).join(''), geb:Object.fromEntries(Object.entries(z.geb).map(([k, g]) => [alt(+k), g])),
    arbeit:{}, liste:[], erkundet:[], nuss:{}, kunde:null};
  const ok = A.pruefen(x);
  // Das Heimtal (ab Spalte 4, Zeile 4) bleibt Feld für Feld gleich – bis auf den Pass im Grat (Zeile 4–5, Spalte 7–10),
  // der neu gesetzt wird. Den Rand kannte ein alter Spielstand nicht: er wird neu erzeugt, darum zählt er nicht
  // (8.12.2026: der Test schlug meist fehl, sobald die Leute ausserhalb des Heimtals Wald gefällt hatten, auch vorher)
  const imTal = i => i % 12 >= 4 && Math.floor(i / 12) >= 4;
  const pass = i => { const c = i % 12, r = Math.floor(i / 12); return r >= 4 && r <= 5 && c >= 7 && c <= 10; };
  return {ok, len:x.typ.length, gleich:JSON.stringify(x.geb) === JSON.stringify(z.geb), tal:[...x.typ].every((t, i) => !imTal(i) || pass(i) || t === z.typ[i])}; });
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
  // nie das Feld des Nachbardorfs (dort darf man nicht bauen, der Test war darum ab und zu rot)
  let i = [...err].find(i => z.typ[i] === 'l' && !z.geb[i] && i !== z.nachbar && istUfer(i));
  if (i === undefined){ i = [...err].find(k => !z.geb[k] && k !== z.nachbar && 'lg'.includes(z.typ[k]) && A.nachbarn(k).some(j => !'b'.includes(z.typ[j]))); const w = A.nachbarn(i).find(j => !err.has(j) && !z.geb[j]); const a = [...z.typ]; a[w] = 'b'; z.typ = a.join(''); }
  const binnen = [...err].find(k => z.typ[k] === 'l' && !z.geb[k] && k !== z.nachbar && !istUfer(k));
  return {i, binnen, vorher:err.size}; });
await page.evaluate(i => { S.siedlung.holz = 100; __erzweltSiedlung.feldTippen(i); }, ufer.binnen);
assert.equal(await page.locator('.sd-bau[data-wert="steg"]').count(), 0, 'Kein Steg ohne Wasser daneben');
await page.evaluate(() => __erzweltSiedlung.tun('abwaehlen'));
// Im Frühling kann auf freiem Land am Waldrand wieder Wald wachsen: Feld vor dem Antippen frei machen
await page.evaluate(i => { const z = S.siedlung, a = [...z.typ]; a[i] = 'l'; z.typ = a.join(''); z.liste = z.liste.filter(k => k !== i); __erzweltSiedlung.feldTippen(i); }, ufer.i);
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
assert.match(await page.locator('#lupe .gs-denk').textContent(), /Richtig\./);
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

// Eisenzeit mit Code EZ5HT (dritte Lektion): Bohnerz finden, Weg bauen, Erzgrube, Köhlerei, Rennofen, Eisen, Schmiede,
// Eisenaxt, Niederwald – je ein neues Element pro Aufgabe, der Pfeil zeigt immer weiter
{
  const ez = await seite({viewport:{width:360, height:780}, reducedMotion:'reduce'});
  ez.on('pageerror', e => errors.push(String(e)));
  await ez.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await ez.locator('#spielmenue-neu').click();
  if (await ez.locator('#bilder-intro').isVisible()) await ez.keyboard.press('Escape');
  await ez.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  await ez.locator('.sd-code input').fill('ez5ht');
  await ez.locator('.sd-code-einloesen').click();
  await ez.getByRole('button', {name:/Einfach/}).filter({visible:true}).first().click();
  await ez.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
  await ez.locator('[data-sd-tun="name-los"]').click();
  const start = await ez.evaluate(() => { const z = S.siedlung, A = __erzweltSiedlung;
    return {epoche:z.epoche, start:z.start, axt:z.axt, bohnerz:z.bohnerz.length >= 2, schritt:A.aktuellerSchritt(), minen:Object.values(z.geb).some(g => ['mine', 'ofen'].includes(g)),
      pruef:A.pruefen(JSON.parse(JSON.stringify(z))), chips:[...document.querySelectorAll('.sd-metall .sd-wert')].filter(e => !e.hidden).map(e => e.className.split(' ').pop()), eisenFrei:__erzweltGeschichte.erreichbar('eisen')}; });
  assert.deepEqual(start, {epoche:3, start:3, axt:3, bohnerz:true, schritt:'erkunden', minen:false, pruef:true, chips:[], eisenFrei:true});
  // Eisenzeit: Kupfermine geht weiter (Bronze für Schmuck, Barren). Kupfererz und Eisenerz sind getrennte Vorräte:
  // der Rennofen nimmt nur Eisenerz aus der Grube, der Bronze-Ofen nur Kupfererz aus der Mine
  const erze = await ez.evaluate(() => { const z = S.siedlung, A = __erzweltSiedlung, snap = JSON.stringify(z), err = A.erreicht();
    const i = [...Array(A.N).keys()].find(i => z.typ[i] !== 'b' && !z.geb[i] && A.nachbarn(i).some(j => err.has(j)) && !err.has(i));
    const t = z.typ.split(''); t[i] = 'e'; z.typ = t.join(''); z.holz = 200; A.feldTippen(i);
    const knopf = !!document.querySelector('.sd-panel [data-sd-tun="mine"]'); A.tun('abwaehlen');
    const frei = () => [...A.erreicht()].find(k => z.typ[k] === 'l' && !z.geb[k] && k !== A.START);
    z.geb[frei()] = 'rennofen'; z.erz = 10; z.eisenerz = 0; z.kohle = 20; z.eisen = 0;
    const p = A.personal(); A.schritt(4);
    const ohneEisenerz = {erz:Math.round(z.erz), eisen:Math.round(z.eisen * 10)};
    // alter Spielstand der Eisenzeit: Eisenerz lag im Erz-Vorrat
    delete z.eisenerz; z.erz = 7; A.schritt(.3);
    Object.assign(z, JSON.parse(snap)); return {knopf, ohneEisenerz}; });
  assert.deepEqual(erze, {knopf:true, ohneEisenerz:{erz:10, eisen:0}}, 'Kupfererz wird nicht zu Eisen');
  const alt = await ez.evaluate(async () => { const z = S.siedlung, snap = JSON.stringify(z); delete z.eisenerz; z.erz = 7;
    await new Promise(r => setTimeout(r, 600)); const r = {erz:z.erz, eisenerz:z.eisenerz}; Object.assign(z, JSON.parse(snap)); return r; });
  assert.deepEqual(alt, {erz:0, eisenerz:7}, 'Alter Spielstand: Eisenerz umgestellt');
  // Brücke nur, wenn sie neues Land erschliesst: Bachfeld zwischen lauter erreichtem Land bietet keine an
  const bruecke = await ez.evaluate(() => { const z = S.siedlung, A = __erzweltSiedlung, snap = JSON.stringify(z);
    const t = z.typ.split(''), i = A.nachbarn(A.START).find(j => !z.geb[j]);
    t[i] = 'b'; for (const j of A.nachbarn(i)) if (!z.geb[j] && j !== A.START) t[j] = 'l'; z.typ = t.join(''); z.holz = 200;
    const umzingelt = A.nachbarn(i).every(j => A.erreicht().has(j)); A.feldTippen(i);
    const r = {umzingelt, knopf:!!document.querySelector('.sd-panel [data-sd-tun="bruecke"]')};
    A.tun('abwaehlen'); Object.assign(z, JSON.parse(snap)); return r; });
  assert.deepEqual(bruecke, {umzingelt:true, knopf:false}, 'Keine Brücke, die nichts Neues erschliesst');
  // Eisenzeit: kein Pfahlbau mehr (Aussehen), aber die Reuse am Haus füllt sich (2 Min.) und bringt erst beim Leeren Nahrung
  const fisch = await ez.evaluate(() => { const z = S.siedlung, A = __erzweltSiedlung, snap = JSON.stringify(z);
    // Ufer sicherstellen: freie Lichtung, ein freies Nachbarfeld wird zum Bach
    const frei = j => !z.geb[j] && j !== A.START;
    const i = [...Array(A.N).keys()].find(i => frei(i) && z.typ[i] !== 'b' && A.nachbarn(i).some(frei));
    const t = z.typ.split(''); t[i] = 'l'; if (!A.nachbarn(i).some(j => t[j] === 'b')) t[A.nachbarn(i).find(frei)] = 'b'; z.typ = t.join('');
    z.geb[i] = 'huette'; z.nahrung = 100; z.verderb = 0;
    for (let k = 0; k < 130; k++){ z.nahrung = 100; A.schritt(1); }
    const vorLeeren = z.nahrung, voll = Math.floor(z.reuse[i]);
    A.feldTippen(i); A.tun('reuse-leeren');
    // passiv: der Fang der Reuse kommt nicht von selbst in den Vorrat (Felder dürfen in der letzten Sekunde etwas bringen; Einfach isst seit 4.12. weniger)
    const r = {bild:A.bild(i), voll, passiv:vorLeeren - 100 < 2, geleert:z.nahrung - vorLeeren, leer:Math.floor(z.reuse[i])};
    A.tun('abwaehlen'); const alt = JSON.parse(snap); for (const k of Object.keys(z)) if (!(k in alt)) delete z[k]; Object.assign(z, alt); A.schritt(.01); return r; });
  assert.deepEqual(fisch, {bild:'keltenhaus', voll:8, passiv:true, geleert:8, leer:0});
  const schritte = [];
  const merke = () => ez.evaluate(() => __erzweltSiedlung.aktuellerSchritt());
  // 1 Erkunden: Pfeil zeigt auf den Nebelrand Richtung Bohnerz, Kundschafter deckt es auf
  await ez.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.nahrung = 99;
    for (let k = 0; k < 60 && A.aktuellerSchritt() === 'erkunden'; k++){ if (!z.kunde){ const f = A.zeiger().felder[0]; A.tun('abwaehlen'); A.feldTippen(f); A.tun('kundschafter'); } A.schritt(1); }
    A.tun('abwaehlen'); });
  schritte.push(await merke());
  // 2 Weg: dem Pfeil folgen – Brücke über Wasser oder Wald fällen
  await ez.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.leute = 30;
    for (let k = 0; k < 40 && A.aktuellerSchritt() === 'uebersetzen'; k++){ z.holz = 100; const f = A.zeiger().felder[0]; if (f === undefined){ A.schritt(1); continue; }
      A.tun('abwaehlen'); A.feldTippen(f); if (z.typ[f] === 'b') A.tun('bruecke'); else { if (!z.liste.includes(f)) A.tun('faellen', f); z.arbeit[f] = 999; A.schritt(12); } }
    A.tun('abwaehlen'); });
  schritte.push(await merke());
  // 3 Erzgrube: nur auf Bohnerz (vorher fällen, falls Wald)
  const nurAufErz = await ez.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.holz = 100; const f = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i] && !z.bohnerz.includes(i));
    A.feldTippen(f); const r = !!document.querySelector('.sd-bau[data-wert="grube"]'); A.tun('abwaehlen'); return r; });
  assert.equal(nurAufErz, false, 'Erzgrube nur auf Bohnerz');
  // 30 Versuche: auf der zufälligen Karte kann vor dem Bohnerz mehr Wald stehen (7.12.2026: selten kein Erz)
  await ez.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung;
    for (let k = 0; k < 30 && A.aktuellerSchritt() === 'grube'; k++){ z.holz = 100; const f = A.zeiger().felder[0]; if (f === undefined){ A.schritt(1); continue; }
      A.tun('abwaehlen'); A.feldTippen(f); if ('wd'.includes(z.typ[f])){ if (!z.liste.includes(f)) A.tun('faellen', f); z.arbeit[f] = 999; A.schritt(12); } else A.tun('bauen', 'grube'); }
    A.tun('abwaehlen'); });
  schritte.push(await merke());
  // 4–5 Köhlerei, Rennofen (Bauknopf leuchtet, kommt erst mit der Aufgabe)
  for (const g of ['koehler', 'rennofen']){
    const vorher = await ez.evaluate(g => __erzweltSiedlung.bauListe().includes(g), g === 'koehler' ? 'rennofen' : 'schmiede');
    assert.equal(vorher, false, 'Kommt erst mit seiner Aufgabe');
    await ez.evaluate(g => { const A = __erzweltSiedlung, z = S.siedlung; z.holz = 150; let f = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); if (f === undefined){ f = [...Array(A.N).keys()].find(i => 'wdg'.includes(z.typ[i]) && !z.bohnerz.includes(i) && A.nachbarn(i).some(j => A.erreicht().has(j))); const t = [...z.typ]; t[f] = 'l'; z.typ = t.join(''); } A.feldTippen(f); A.tun('bauen', g); A.tun('abwaehlen'); }, g);
    schritte.push(await merke());
  }
  // 6 Eisen: Grube → Erz, Köhler → Kohle (2 Holz : 1), Rennofen → Eisen (1 Erz + 2 Kohle)
  const kette = await ez.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.leute = 30; const holz0 = z.holz;
    for (let k = 0; k < 600 && A.aktuellerSchritt() === 'eisen'; k++){ z.holz = Math.max(z.holz, 60); z.nahrung = 99; z.wasser = 99; A.schritt(1); }
    return {eisen:Math.floor(z.eisenGesamt), schritt:A.aktuellerSchritt(), werke:Object.values(z.geb).filter(g => ['grube', 'koehler', 'rennofen'].includes(g)), chips:[...document.querySelectorAll('.sd-metall .sd-wert')].filter(e => !e.hidden).map(e => e.className.split(' ').pop())}; });
  assert.ok(kette.eisen >= 12, 'Eisen entsteht aus Erz und Kohle (Ziel 12): ' + JSON.stringify(kette));
  assert.deepEqual(kette.chips, ['sd-eisenerz', 'sd-kohle', 'sd-eisen'], JSON.stringify(kette));
  schritte.push(await merke());
  // 7–10 Schmiede, Eisenaxt (5 Eisen), Pflugschar (4 Eisen, auch ohne Hakenpflug), Niederwald (Verbesserung der Köhlerei)
  await ez.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.holz = 150; let f = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); if (f === undefined){ f = [...Array(A.N).keys()].find(i => 'wdg'.includes(z.typ[i]) && !z.bohnerz.includes(i) && A.nachbarn(i).some(j => A.erreicht().has(j))); const t = [...z.typ]; t[f] = 'l'; z.typ = t.join(''); } A.feldTippen(f); A.tun('bauen', 'schmiede'); A.tun('abwaehlen'); });
  schritte.push(await merke());
  await ez.locator('.sd-aufgabe [data-sd-tun="eisenaxt"]:not([disabled])').click({timeout:5000}).catch(async e => { console.log('DBG', await ez.evaluate(() => JSON.stringify({s:__erzweltSiedlung.aktuellerSchritt(), eisen:S.siedlung.eisen, g:Object.values(S.siedlung.geb), holz:S.siedlung.holz}))); throw e; });
  schritte.push(await merke());
  assert.equal(await ez.evaluate(() => S.siedlung.axt), 4);
  const schar = await ez.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.eisen = Math.max(z.eisen || 0, 4); const f = A.zeiger().felder[0], feld = z.geb[f];
    A.feldTippen(f); const knopf = document.querySelector('#siedlung .sd-panel [data-sd-tun="upg"]')?.dataset.wert; A.tun('upg', 'schar'); A.tun('abwaehlen');
    return {feld, knopf, pflug:!!z.upg.pflug, schar:!!z.upg.schar}; });
  assert.deepEqual(schar, {feld:'feld', knopf:'schar', pflug:false, schar:true}, 'Zeiger auf ein Feld, Pflugschar ohne Hakenpflug: ' + JSON.stringify(schar));
  schritte.push(await merke());
  await ez.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.holz = 50; A.feldTippen(A.zeiger().felder[0]); A.tun('upg', 'niederwald'); A.tun('abwaehlen'); });
  schritte.push(await merke());
  assert.deepEqual(schritte, ['uebersetzen', 'grube', 'koehler', 'rennofen', 'eisen', 'schmiede', 'eisenaxt', 'schar', 'niederwald', 'wachsen3'], 'Aufgaben der Reihe nach');
  // Niederwald: im Frühling wachsen mehr Bäume nach
  const nach = await ez.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung;
    for (let k = 0; k < 30; k++){ const err = A.erreicht(); z.typ = [...z.typ].map((c, i) => 'wd'.includes(c) && A.nachbarn(i).some(j => err.has(j)) ? 'l' : c).join(''); }
    const wald = () => [...z.typ].filter(c => 'wd'.includes(c)).length, v = wald(); z.jahr = Math.ceil(z.jahr / 120) * 120 - .1; A.schritt(.2); return wald() - v; });
  assert.ok(nach >= 6, 'Niederwald: 3 + 4 Felder wachsen nach (Einfach), mindestens 6');
  await ez.close();
}

// Industrialisierung mit Code FB6RK (vierte Lektion): Wasserrad nur am Ufer, Spinnerei braucht Kraft (Winter: Bach gefroren),
// Garn verkaufen → Franken, Kontor kauft Baumwolle, Bahnhof doppelt so schnell, Dampfmaschine mit Kohle, Schule, Arbeiterhäuser
{
  const ir = await seite({viewport:{width:360, height:780}, reducedMotion:'reduce'});
  ir.on('pageerror', e => errors.push(String(e)));
  await ir.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await ir.locator('#spielmenue-neu').click();
  if (await ir.locator('#bilder-intro').isVisible()) await ir.keyboard.press('Escape');
  await ir.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  await ir.locator('.sd-code input').fill('fb6rk');
  await ir.locator('.sd-code-einloesen').click();
  await ir.getByRole('button', {name:/Einfach/}).filter({visible:true}).first().click();
  await ir.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
  await ir.locator('[data-sd-tun="name-los"]').click();
  const start = await ir.evaluate(() => { const z = S.siedlung, A = __erzweltSiedlung;
    return {epoche:z.epoche, start:z.start, schritt:A.aktuellerSchritt(), bw:z.baumwolle, fr:z.franken, alt:Object.values(z.geb).some(g => ['mine', 'ofen', 'grube', 'koehler', 'rennofen'].includes(g)),
      pruef:A.pruefen(JSON.parse(JSON.stringify(z))), chips:[...document.querySelectorAll('.sd-metall .sd-wert')].filter(e => !e.hidden).map(e => e.className.split(' ').pop()), eisenFrei:__erzweltGeschichte.erreichbar('eisen')}; });
  assert.deepEqual(start, {epoche:4, start:4, schritt:'wasserrad', bw:25, fr:20, alt:false, pruef:true, chips:['sd-baumwolle', 'sd-franken'], eisenFrei:true});
  // Alte Werke aus der Eisenzeit bleiben stehen, aber stillgelegt: keine Arbeit, grau, Erklärung im Feld
  const still = await ir.evaluate(() => { const z = S.siedlung, A = __erzweltSiedlung, snap = JSON.stringify(z);
    const i = +Object.keys(z.geb).find(k => z.geb[k] === 'feld'); z.geb[i] = 'mine'; z.leute = 99;   // ein Feld wird kurz zur alten Mine
    A.feldTippen(i); const p = document.querySelector('.sd-panel');
    const r = {arbeit:A.personal().besetzt.has(i), still:A.still(i), titel:p.querySelector('h3').textContent.includes(textVon('siedlung.still-titel')),
      abbauen:!!p.querySelector('[data-sd-halten="abbauen"]'), grau:!!document.querySelector('.sd-geb-bild.sd-still')};
    A.tun('abwaehlen'); Object.assign(z, JSON.parse(snap)); return r; });
  assert.deepEqual(still, {arbeit:false, still:true, titel:true, abbauen:true, grau:true});
  // Platz schaffen und bauen (Hilfsfunktion im Seitenkontext)
  await ir.evaluate(() => { window.__bauTest = (g, bedingung = () => true) => { const A = __erzweltSiedlung, z = S.siedlung; z.holz = 150;
    let f = [...A.erreicht()].find(i => 'lg'.includes(z.typ[i]) && !z.geb[i] && bedingung(i));
    if (f === undefined){ f = [...Array(A.N).keys()].find(i => 'wd'.includes(z.typ[i]) && A.nachbarn(i).some(j => A.erreicht().has(j)) && bedingung(i)); const t = [...z.typ]; t[f] = 'l'; z.typ = t.join(''); }
    A.tun('abwaehlen'); A.feldTippen(f); const da = !!document.querySelector(`.sd-bau[data-wert="${g}"]`); A.tun('bauen', g); A.tun('abwaehlen'); return {f, da, gebaut:z.geb[f] === g}; }; });
  const amBach = 'i => __erzweltSiedlung.nachbarn(i).some(j => S.siedlung.typ[j] === "b")';
  const weg = await ir.evaluate(b => window.__bauTest('wasserrad', i => !eval(b)(i)), amBach);
  assert.deepEqual([weg.da, weg.gebaut], [false, false], 'Wasserrad nur am Bach');
  const rad = await ir.evaluate(b => window.__bauTest('wasserrad', eval(b)), amBach);
  assert.deepEqual([rad.da, rad.gebaut], [true, true]);
  assert.equal(await ir.evaluate(() => __erzweltSiedlung.aktuellerSchritt()), 'spinnerei');
  assert.equal((await ir.evaluate(() => window.__bauTest('spinnerei'))).gebaut, true);
  // Spinnerei: Sommer → Garn; Winter → Bach gefroren, steht still
  const spinnen = await ir.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.leute = Math.max(z.leute, 30);
    const lauf = (jahr, s) => { z.jahr = jahr; z.garn = 0; z.baumwolle = 20; z.nahrung = 99; z.wasser = 99; for (let k = 0; k < s; k++) A.schritt(1); return Math.round(z.garn * 10) / 10; };
    return {sommer:lauf(0, 20), winter:lauf(95, 20)}; });
  assert.ok(spinnen.sommer >= 5, 'Spinnerei macht im Sommer Garn: ' + spinnen.sommer);
  assert.equal(spinnen.winter, 0, 'Im Winter steht das Wasserrad');
  // Garn verkaufen: Knopf mit grünem Preis, +30 Fr. pro 10 Garn
  await ir.evaluate(() => { S.siedlung.garn = 20; S.siedlung.jahr = 0; });
  await ir.locator('.sd-aufgabe [data-sd-tun="garn-verkaufen"]:not([disabled])').click();
  // Garn: 20 − 10 verkauft; bis zum Klick kann die laufende Spinnerei noch etwas dazu spinnen (weniger als 10)
  assert.deepEqual(await ir.evaluate(() => [S.siedlung.franken, S.siedlung.frankenGesamt, S.siedlung.garn >= 10 && S.siedlung.garn < 20, __erzweltSiedlung.aktuellerSchritt()]), [50, 30, true, 'kontor']);   // 10 verkauft; Spinnerei läuft in Echtzeit weiter (7.12.2026: auf langsamen Läufen mehr als 2 Garn dazu)
  // Kontor: verkauft Garn von selbst; Baumwolle bringt ein Planwagen (verhandeln), mit Bahnhof ein Zug mit doppelter Ladung
  assert.equal((await ir.evaluate(() => window.__bauTest('kontor'))).gebaut, true);
  const handel = await ir.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung;
    const warten = () => { for (let k = 0; k < 120 && !z.haendler?.da; k++){ z.baumwolle = 5; z.nahrung = 99; z.wasser = 99; z.jahr = 95; A.schritt(1); } return {...z.haendler}; };
    z.franken = 400; z.garn = 25;
    const plan = warten(); const bw = z.baumwolle, fr = z.franken; A.tun('haendler-ja');
    const gekauft = {bw:Math.round(z.baumwolle - bw), fr:Math.round(fr - z.franken)};
    window.__bauTest('bahnhof'); z.franken = 400;
    const zug = warten(); A.tun('haendler-ja');
    return {plan:[plan.art, plan.n], zug:[zug.art, zug.n], gekauft, preisOk:gekauft.fr === plan.preis, schritt:A.aktuellerSchritt()}; });
  assert.deepEqual(handel.plan, ['plan', 60]); assert.deepEqual(handel.zug, ['zug', 120]);
  assert.equal(handel.gekauft.bw, 60); assert.ok(handel.preisOk, 'Planwagen: bezahlt seinen Preis: ' + JSON.stringify(handel));
  assert.equal(handel.schritt, 'dampf');
  // Wenig Geld: Der Händler bringt weniger statt gar nichts; ohne Baumwolle verkauft das Kontor auch den Rest Garn (Testlauf 6.12.2026: 1 Fr, 7 Garn, 0 Baumwolle)
  const knapp = await ir.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung;
    z.haendler = {uhr:0, weg:0, da:false}; z.franken = 40; z.garn = 0;
    for (let k = 0; k < 300 && !z.haendler.da; k++){ z.baumwolle = 5; z.garn = 0; z.nahrung = 99; z.wasser = 99; z.holz = 99; z.kohle = 99; z.jahr = 95; A.schritt(1); }
    const h = {...z.haendler, fr:z.franken}; A.tun('haendler-nein');
    z.baumwolle = 0; z.garn = 7; z.franken = 0; z.nahrung = 99; z.holz = 99; z.kohle = 99;
    for (let k = 0; k < 12; k++) A.schritt(1);
    return {da:h.da, n:h.n, preis:h.preis, fr:h.fr, rest:{garn:Math.floor(z.garn), fr:Math.round(z.franken)}}; });
  assert.ok(knapp.da && knapp.n >= 10 && knapp.n < 120 && knapp.n % 10 === 0 && knapp.preis <= knapp.fr, 'kleinere Lieferung, bezahlbar: ' + JSON.stringify(knapp));
  assert.deepEqual(knapp.rest, {garn:0, fr:21}, 'Rest-Garn verkauft');
  // Dampfmaschine: läuft mit Kohle (Kontor + Bahn liefern), auch im Winter
  assert.equal((await ir.evaluate(() => window.__bauTest('dampf'))).gebaut, true);
  const dampf = await ir.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.jahr = 95; z.kohle = 0; z.franken = 200; z.garn = 0; z.baumwolle = 20;
    for (let k = 0; k < 20; k++){ z.nahrung = 99; z.wasser = 99; A.schritt(1); } return {kohle:z.kohle > 0, garn:z.garn > 0, schritt:A.aktuellerSchritt(), chips:[...document.querySelectorAll('.sd-metall .sd-wert')].filter(e => !e.hidden).map(e => e.className.split(' ').pop())}; });
  assert.deepEqual(dampf, {kohle:true, garn:true, schritt:'schule', chips:['sd-baumwolle', 'sd-garn', 'sd-franken', 'sd-kohle']});
  // Schule → Wachsen bis 80 (Arbeiterhaus: 15 Plätze)
  assert.equal((await ir.evaluate(() => window.__bauTest('schule'))).gebaut, true);
  const ende = await ir.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; const vor = +document.querySelector('[data-sd="leute"]').textContent.split('/')[1];
    window.__bauTest('huette'); return {schritt:A.aktuellerSchritt(), plus:+document.querySelector('[data-sd="leute"]').textContent.split('/')[1] - vor, bild:!!document.querySelector('.sd-geb-bild[data-bild="arbeiterhaus"]')}; });
  assert.deepEqual(ende, {schritt:'wachsen4', plus:15, bild:true});
  await ir.close();
}

// Zeitsprung: Auf leeren Lichtungen (ab 3 Feldern vom Feuer) wächst wieder Wald; kein Gebäude wird abgeschnitten;
// bei einer Bauaufgabe zeigt die Aufgabe «Fehlt: [Holz-Abzeichen]»
{
  const wz = await seite({viewport:{width:360, height:780}, reducedMotion:'reduce'});
  wz.on('pageerror', e => errors.push(String(e)));
  await wz.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await wz.locator('#spielmenue-neu').click();
  if (await wz.locator('#bilder-intro').isVisible()) await wz.keyboard.press('Escape');
  await wz.getByRole('button', {name:/Einfach/}).filter({visible:true}).first().click();
  await wz.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
  await wz.locator('[data-sd-tun="name-los"]').click();
  const r = await wz.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung;
    for (let k = 0; k < 6; k++){ const e = A.erreicht(); z.typ = [...z.typ].map((c, i) => 'wd'.includes(c) && A.nachbarn(i).some(j => e.has(j)) ? 'l' : c).join(''); }
    const weit = [...A.erreicht()].filter(i => z.typ[i] === 'l').sort((a, b) => A.abstand(b, A.START) - A.abstand(a, A.START))[0]; z.geb[weit] = 'huette';
    const wald = () => [...z.typ].filter(c => 'wd'.includes(c)).length, vorher = wald();
    A.tun('bronzezeit-los'); z.leute = 9; z.holz = 10;
    return {mehr:wald() - vorher, nahFrei:[...Array(A.N).keys()].filter(i => A.abstand(i, A.START) <= 2 && 'wd'.includes(z.typ[i])).length, huette:A.erreicht().has(weit), log:JSON.stringify(A.meldeLog())}; });
  assert.ok(r.mehr >= 10, 'Wald wächst nach: ' + r.mehr);
  assert.equal(r.huette, true, 'Weg zur Hütte bleibt frei');
  assert.match(r.log, /wieder Wald gewachsen/);
  // Feld-Info: Geschichte hinter «Mehr» (Blockhaus → Savognin)
  await wz.evaluate(() => { const z = S.siedlung; __erzweltSiedlung.feldTippen(+Object.keys(z.geb).find(k => z.geb[k] === 'huette')); });
  assert.equal(await wz.locator('.sd-panel .sd-mehr-text').count(), 0);
  await wz.locator('.sd-panel [data-sd-klapp="mehr"]').click();
  assert.match(await wz.locator('.sd-panel .sd-mehr-text').textContent(), /Savognin|UNESCO/);   // Blockhaus oder Pfahlbau (am Wasser)
  await wz.evaluate(() => __erzweltSiedlung.tun('abwaehlen'));
  await wz.waitForFunction(() => document.querySelector('.sd-aufgabe .sd-fehlt') || __erzweltSiedlung.aktuellerSchritt() !== 'mine', null, {timeout:5000});
  const auf = await wz.locator('.sd-aufgabe').textContent();
  if (await wz.evaluate(() => __erzweltSiedlung.aktuellerSchritt()) === 'mine') assert.match(await wz.locator('.sd-aufgabe .sd-fehlt').textContent(), /Fehlt:\s*\d+/);
  await wz.close();
}

// Schul-PC mit 1280×720 (im Browser ~600 px hoch): Spalte links, Karte rechts über die ganze Höhe
{
  const bp = await seite({viewport:{width:1280, height:600}, reducedMotion:'reduce'});
  bp.on('pageerror', e => errors.push(String(e)));
  await bp.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await bp.locator('#spielmenue-neu').click();
  if (await bp.locator('#bilder-intro').isVisible()) await bp.keyboard.press('Escape');
  await bp.getByRole('button', {name:/Einfach/}).filter({visible:true}).first().click();
  await bp.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
  await bp.locator('[data-sd-tun="name-los"]').click();
  const lage = await bp.evaluate(() => { const r = q => document.querySelector('#siedlung ' + q).getBoundingClientRect(); const a = r('.sd-aufgabe'), b = r('.sd-brett');
    return {nebeneinander:b.left >= a.right, kartenHoehe:Math.round(b.height), breit:Math.round(b.width)}; });
  assert.equal(lage.nebeneinander, true, JSON.stringify(lage));
  assert.ok(lage.kartenHoehe >= 540 && lage.breit >= 800, JSON.stringify(lage));
  // Einstellung «Fensteranordnung»: Kompakt → kleiner, Tipp zugeklappt; bleibt nach dem Neuladen
  await bp.locator('#siedlung .sd-einst').click();
  await bp.locator('#r-fenster').fill('1');
  await bp.keyboard.press('Escape');
  const hoch = () => bp.evaluate(() => Math.round(document.querySelector('#siedlung .sd-wert').getBoundingClientRect().height));
  assert.deepEqual([await bp.evaluate(() => document.body.dataset.fenster), await hoch()], ['kompakt', 32]);
  await bp.reload();
  await bp.waitForFunction(() => window.__erzweltSiedlung);
  assert.equal(await bp.evaluate(() => [document.body.dataset.fenster, JSON.parse(localStorage.getItem('erzwelt_opt')).fenster].join()), 'kompakt,1');
  await bp.close();
}

// Holz-Notbremse: Tal kahl, kein Holz → nach der Prüfung (1× pro Minute) wächst im Frühling doppelt so viel Wald
{
  const hn = await seite({viewport:{width:360, height:780}, reducedMotion:'reduce'});
  hn.on('pageerror', e => errors.push(String(e)));
  await hn.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await hn.locator('#spielmenue-neu').click();
  if (await hn.locator('#bilder-intro').isVisible()) await hn.keyboard.press('Escape');
  await hn.locator('.sd-startwahl').evaluate(d => { d.open = true; }); await hn.locator('.sd-code input').fill('BZ7KQ'); await hn.locator('.sd-code-einloesen').click();
  await hn.getByRole('button', {name:/Einfach/}).filter({visible:true}).first().click();
  await hn.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
  await hn.locator('[data-sd-tun="name-los"]').click();
  const r = await hn.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung;
    const genug = A.holzNot(); A.holzPruefen(61); const vorher = A.holzNot().doppelt;
    for (let k = 0; k < 8; k++){ const e = A.erreicht(); z.typ = [...z.typ].map((c, i) => 'wd'.includes(c) && A.nachbarn(i).some(j => e.has(j)) ? 'l' : c).join(''); }
    z.holz = 0; A.holzPruefen(61); const not = A.holzNot();
    const wald = () => [...z.typ].filter(c => 'wd'.includes(c)).length, w0 = wald(), jahr = A.werte.sommerS + A.werte.winterS;
    z.jahr = Math.ceil((z.jahr || 0) / jahr) * jahr + jahr - .5; z.nahrung = 99; z.wasser = 99; A.schritt(1);
    return {genug:genug.imWald > 100, vorher, doppelt:not.doppelt, mehr:wald() - w0, danach:A.holzNot().doppelt, log:A.meldeLog()}; });
  assert.deepEqual([r.genug, r.vorher, r.doppelt, r.danach], [true, false, true, false], JSON.stringify(r).slice(0, 300));
  assert.ok(r.mehr >= 6, 'doppelt so viel Wald (Einfach: 2 × 3): ' + r.mehr);
  assert.match(r.log, /doppelt so viele junge Bäume/);
  await hn.close();
}

// Nachbardorf (Westtal): unter dem Nebel, wird entdeckt, tauscht Rind (braucht Stall), Brennholz (mit Wartezeit),
// in der Eisenzeit Wissen «Drehmühle» (Felder +25 %); im Stall gibt es das Rind nicht mehr zu kaufen
{
  const nd = await seite({viewport:{width:360, height:780}, reducedMotion:'reduce'});
  nd.on('pageerror', e => errors.push(String(e)));
  await nd.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await nd.locator('#spielmenue-neu').click();
  if (await nd.locator('#bilder-intro').isVisible()) await nd.keyboard.press('Escape');
  await nd.locator('.sd-startwahl').evaluate(d => { d.open = true; }); await nd.locator('.sd-code input').fill('EZ5HT'); await nd.locator('.sd-code-einloesen').click();
  await nd.getByRole('button', {name:/Einfach/}).filter({visible:true}).first().click();
  await nd.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
  await nd.locator('[data-sd-tun="name-los"]').click();
  const vorher = await nd.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung, n = A.nachbarOrt();
    let i = [...A.erreicht()].find(i => 'lg'.includes(z.typ[i]) && !z.geb[i] && i !== n);
    if (i === undefined){ i = [...Array(A.N).keys()].find(j => 'wd'.includes(z.typ[j]) && A.nachbarn(j).some(k => A.erreicht().has(k))); const t = [...z.typ]; t[i] = 'l'; z.typ = t.join(''); }
    z.geb[i] = 'stall';
    A.feldTippen(i); const stallKnopf = !!document.querySelector('.sd-panel [data-sd-tun="upg"][data-wert="rind"]'); A.tun('abwaehlen');
    return {n, west:n % 12 < 4, sicht:A.sicht().includes(n), baubar:A.bauListe && true, stallKnopf, gefunden:!!z.nachbarGefunden}; });
  assert.deepEqual([vorher.west, vorher.sicht, vorher.stallKnopf, vorher.gefunden], [true, false, false, false], JSON.stringify(vorher));
  await nd.evaluate(n => { const A = __erzweltSiedlung, z = S.siedlung; z.erkundet = [...new Set([...(z.erkundet || []), n, ...A.nachbarn(n)])]; }, vorher.n);
  await nd.waitForFunction(() => S.siedlung.nachbarGefunden, null, {timeout:5000});
  const r = await nd.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.nahrung = 99; z.holz = 20; z.eisen = 10;
    A.feldTippen(z.nachbar); const titel = document.querySelector('.sd-panel h3').textContent;   // 20 Holz − 15 (Rind) + 20 (Brennholz) = 25, zweites Brennholz wartet
    A.tun('tauschen', 'rind'); A.tun('tauschen', 'brennholz'); const holz1 = Math.round(z.holz); A.tun('tauschen', 'brennholz'); const holz2 = Math.round(z.holz);
    A.tun('tauschen', 'muehle');
    return {titel, rind:!!z.upg.rind, muehle:!!z.upg.muehle, holz1, holz2, wartet:/noch \d+ s/.test(document.querySelector('.sd-panel').textContent), log:A.meldeLog(), pruef:A.pruefen(JSON.parse(JSON.stringify(z))), stoert:Object.keys(z).filter(k => { const c = JSON.parse(JSON.stringify(z)); c[k] = undefined; delete c[k]; return A.pruefen(c); }).join()}; });
  assert.deepEqual([r.titel, r.rind, r.muehle, r.wartet, r.pruef], ['Nachbardorf', true, true, true, true], JSON.stringify({...r, log:''}).slice(0, 600));
  assert.ok(r.holz1 >= 23 && r.holz1 <= 25 && r.holz2 <= r.holz1, 'Brennholz einmal, dann Wartezeit (das Feuer brennt weiter): ' + r.holz1 + '/' + r.holz2);
  assert.match(r.log, /Nachbardorf\./);
  await nd.close();
}

// Hände fürs Holz: 3 Leute, 3 Arbeitsstellen (Brunnen, Feld, Jäger), kaum Holz, Baum markiert → eine Person fällt,
// der Jäger (zuhinterst) wartet; Meldung; danach kommt Holz herein
{
  const hh = await seite({viewport:{width:360, height:780}, reducedMotion:'reduce'});
  hh.on('pageerror', e => errors.push(String(e)));
  await hh.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await hh.locator('#spielmenue-neu').click();
  if (await hh.locator('#bilder-intro').isVisible()) await hh.keyboard.press('Escape');
  await hh.getByRole('button', {name:/Einfach/}).filter({visible:true}).first().click();
  await hh.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
  await hh.locator('[data-sd-tun="name-los"]').click();
  const r = await hh.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung;
    for (const g of ['brunnen', 'feld', 'jaeger']){ const i = [...A.erreicht()].find(i => 'lg'.includes(z.typ[i]) && !z.geb[i]); z.geb[i] = g; }
    z.gefaellt = 1; z.leute = 3; z.holz = 5; z.nahrung = 60; z.wasser = 60;
    const ohneListe = (A.holzPruefen(1.1), A.personal().frei);
    const baum = [...Array(A.N).keys()].find(i => 'wd'.includes(z.typ[i]) && A.nachbarn(i).some(j => A.erreicht().has(j)));
    A.tun('faellen', baum); A.holzPruefen(1.1);
    const p = A.personal(), jaeger = +Object.keys(z.geb).find(k => z.geb[k] === 'jaeger');
    const h0 = z.holz; for (let k = 0; k < 40; k++){ z.nahrung = 60; z.wasser = 60; A.schritt(1); }
    return {ohneListe, frei:p.frei, fuersHolz:p.fuersHolz, jaegerWartet:!p.besetzt.has(jaeger), mehrHolz:z.holz > h0 || z.gefaellt > 1, log:A.meldeLog()}; });
  assert.deepEqual([r.ohneListe, r.frei, r.fuersHolz, r.jaegerWartet, r.mehrHolz], [0, 1, 1, true, true], JSON.stringify(r).slice(0, 300));
  assert.match(r.log, /Eine Person fällt jetzt Bäume/);
  await hh.close();
}

// Neu laden: Dorf ist gespeichert, «Weiter» erscheint (die Prüfung des Dorfs lädt nach spielstaende.js) und führt zurück ins Dorf
{
  const nl = await seite({viewport:{width:360, height:780}, reducedMotion:'reduce'});
  nl.on('pageerror', e => errors.push(String(e)));
  await nl.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await nl.locator('#spielmenue-neu').click();
  if (await nl.locator('#bilder-intro').isVisible()) await nl.keyboard.press('Escape');
  await nl.getByRole('button', {name:/Einfach/}).filter({visible:true}).first().click();
  await nl.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
  await nl.locator('[data-sd-tun="name-los"]').click();
  const name = await nl.evaluate(() => { const A = __erzweltSiedlung; for (let k = 0; k < 30; k++) A.schritt(.5); speichern(); return S.siedlung.name; });
  await nl.reload();
  await nl.locator('#spielmenue-weiter').click({timeout:5000});
  await nl.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
  assert.equal(await nl.evaluate(() => S.siedlung.name), name, 'Nach dem Neuladen geht es im gleichen Dorf weiter');
  await nl.close();
}

assert.deepEqual(errors, []);
await browser.close();
console.log('PASS Spielmodi: Start-Wahl mit 3 Modi, Eisenzeit (Bohnerz, Köhlerei, Rennofen, Schmiede, Niederwald), Industrialisierung (Wasserrad, Spinnerei, Kontor, Bahn, Dampf, Schule), Bronzezeit-Start (Dorf, Blockhäuser, Bronze ohne Ötzi), Kapitel «Im Spiel» (Dorf, Kolwezi, Expedition), Denkfragen');
