import assert from 'node:assert/strict';
import { chromium } from 'playwright';

// Epoche 1 (Steinzeit-Siedlung): Start-Wahl, Fällen, Bauen, Spielstand-Prüfung, Ötzi-Kapitel, Zeitsprung in die Gegenwart
const browser = await chromium.launch();
const page = await (await browser.newContext({viewport:{width:360, height:780}, reducedMotion:'reduce'})).newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
await page.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
await page.locator('#spielmenue-neu').click();
await page.getByRole('button', {name:/^Hier starten/}).first().click();
if (await page.locator('#bilder-intro').isVisible()) await page.keyboard.press('Escape');
assert.equal(await page.locator('[data-sd-start="steinzeit"]').getAttribute('aria-checked'), 'true', 'Steinzeit ist Standard');
await page.getByRole('button', {name:/Einfach/}).filter({visible:true}).first().click();
await page.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
assert.equal(await page.evaluate(() => tempo), 0, 'Hauptspiel steht während der Siedlung');
assert.equal(await page.evaluate(() => __erzweltSiedlung.aktuellerSchritt()), 'baum');
// Einfach: Startvorrat 25, Verbrauch −30 %; vor der ersten Hütte noch kein Winter
assert.deepEqual(await page.evaluate(() => [S.siedlung.holz >= 24, S.siedlung.wasser >= 24, __erzweltSiedlung.stufe().verbrauch, S.siedlung.jahr]), [true, true, .7, 0]);

// Wald neben dem Feuer antippen → wird gefällt
const wald = await page.evaluate(() => [...document.querySelectorAll('.sd-feld.kann')].map(e => +e.dataset.i).find(i => 'wd'.includes(S.siedlung.typ[i])));
await page.locator(`.sd-feld[data-i="${wald}"]`).dispatchEvent('click');
await page.waitForFunction(() => S.siedlung.gefaellt > 0, null, {timeout:20000});
assert.equal(await page.evaluate(() => __erzweltSiedlung.aktuellerSchritt()), 'brunnen');

// Lichtung antippen → Brunnen bauen
const lichtung = await page.evaluate(() => [...__erzweltSiedlung.erreicht()].find(i => S.siedlung.typ[i] === 'l' && !S.siedlung.geb[i]));
await page.locator(`.sd-feld[data-i="${lichtung}"]`).dispatchEvent('click');
await page.locator('.sd-bau[data-wert="brunnen"]').click();
assert.equal(await page.evaluate(i => S.siedlung.geb[i], lichtung), 'brunnen');

// Jäger statt Feld: auf einer Lichtung neben dem Wald; Wild antippen gibt Nahrung
const jagd = await page.evaluate(() => { S.siedlung.holz = 100; return 0; }) || await page.evaluate(() => [...__erzweltSiedlung.erreicht()].find(i => S.siedlung.typ[i] === 'l' && !S.siedlung.geb[i]));
await page.locator(`.sd-feld[data-i="${jagd}"]`).dispatchEvent('click');
await page.locator('.sd-bau[data-wert="jaeger"]').click();
assert.equal(await page.evaluate(i => S.siedlung.geb[i], jagd), 'jaeger');
const wildFeld = await page.evaluate(() => [...document.querySelectorAll('.sd-feld')].map(e => +e.dataset.i).find(i => 'wd'.includes(S.siedlung.typ[i]) && !S.siedlung.liste.includes(i)));
const nahrungVor = await page.evaluate(i => { __erzweltSiedlung.wildZeigen(i, 'reh'); return S.siedlung.nahrung; }, wildFeld);
await page.waitForTimeout(400);
await page.locator(`.sd-feld[data-i="${wildFeld}"]`).dispatchEvent('click');
assert.ok(await page.evaluate(n => S.siedlung.nahrung >= n + 7.9, nahrungVor), 'Wild gibt Nahrung');

// Holzlager: am Feuer 60 Platz, jedes Lager +100; mehr Holz verfällt
const lager = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.holz = 100;
  const i = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); A.feldTippen(i); A.tun('bauen', 'lager');
  return {holz:z.holz, anzeige:document.querySelector('[data-sd="holz"]').textContent}; });
assert.equal(lager.holz, 85);
await page.waitForFunction(() => document.querySelector('[data-sd="holz"]').textContent.endsWith('/160'));

// Spielstand-Prüfung: gültig, und kaputte Werte werden abgelehnt
assert.equal(await page.evaluate(() => __erzweltSiedlung.pruefen(JSON.parse(JSON.stringify(S.siedlung)))), true);
assert.equal(await page.evaluate(() => __erzweltSiedlung.pruefen({...S.siedlung, holz:-5})), false);
assert.equal(await page.evaluate(() => __erzweltSiedlung.pruefen({...S.siedlung, typ:'x'.repeat(96)})), false);

// Winter (ab der ersten Hütte): Feuer braucht auf Einfach 1,5× Holz, das Feld gibt nichts, Anzeige + Schnee
const winter = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung;
  const i = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); z.geb[i] = 'huette';
  const j = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); z.geb[j] = 'feld';
  z.jahr = 89.9; A.schritt(.2);
  const huetten = Object.values(z.geb).filter(g => g === 'huette').length;
  return {winter:A.istWinter(), feuer:+A.feuerProS().toFixed(4), erwartet:+(.063 * (1 + .5 * huetten)).toFixed(4), huetten, anzeige:document.querySelector('.sd-meldung').textContent}; });
assert.equal(winter.winter, true);
assert.equal(winter.feuer, winter.erwartet, 'Einfach: Feuer 1,5× und jede Hütte heizt halb so viel mit');
assert.ok(winter.huetten >= 1);
assert.match(winter.anzeige, /Winter!.*Holz pro Minute/);
await page.waitForFunction(() => document.querySelector('.sd-brett').classList.contains('winter') && !document.querySelector('.sd-jahreszeit').hidden);
const feldWinter = await page.evaluate(() => { const z = S.siedlung; z.leute = 30; z.nahrung = 50; const n = z.nahrung; __erzweltSiedlung.schritt(1); const winterNahrung = z.nahrung - n;
  z.jahr = 0; const m = z.nahrung; __erzweltSiedlung.schritt(1); z.leute = 3; return [winterNahrung, z.nahrung - m]; });
// Frühling: bis 2 leere Lichtungen am Rand (≥ 3 vom Feuer, neben Wald) wachsen wieder zu Wald
const fruehling = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung, t = [...z.typ];
  const kandidaten = [...Array(A.N).keys()].filter(i => t[i] === 'w').slice(0, 3);
  for (const i of kandidaten) t[i] = 'l'; z.typ = t.join('');
  const wald = () => [...z.typ].filter(c => c === 'w').length, vorher = wald();
  z.jahr = 119.9; A.schritt(.2);
  return {neu:wald() - vorher, winter:A.istWinter(), text:document.querySelector('.sd-meldung').textContent}; });
assert.deepEqual([fruehling.neu, fruehling.winter], [2, false]);
assert.match(fruehling.text, /junge Bäume/);
await page.evaluate(() => { const z = S.siedlung; for (const [i, g] of Object.entries(z.geb)) if (['huette', 'feld'].includes(g)) delete z.geb[i]; z.jahr = 0; });
assert.ok(feldWinter[1] > feldWinter[0], 'Im Sommer liefert das Feld, im Winter nicht');

// Dorf bis 10 Leute (Zeit vorspulen), dann Ötzi-Kapitel aus der Aufgabe öffnen und richtig beantworten
await page.evaluate(() => { const z = S.siedlung; z.maxLeute = 10; z.axt = 1;
  for (const g of ['feld', 'huette', 'holzfaeller']){ const i = [...__erzweltSiedlung.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); z.geb[i] = g; } });
await page.waitForFunction(() => __erzweltSiedlung.aktuellerSchritt() === 'oetzi');
await page.locator('.sd-aufgabe [data-geschichte="oetzi"]').click();
await page.locator('[data-gs-antwort="oetzi"][data-nr="2"]').click();
await page.locator('#lupe .xzu').click();
await page.waitForFunction(() => S.siedlung.axt === 2, null, {timeout:3000});

// Epoche 2: «rund 1000 Jahre später» → Bronzezeit auf derselben Karte
// Vorher kurze Fragen zum Dorf: falsch → Hinweis, nochmals; richtig → Erklärung, weiter
await page.locator('.sd-aufgabe [data-sd-tun="bronzezeit"]').click();
await page.locator('.sd-frage [data-wert="b"]').click();
assert.equal(await page.locator('.sd-frage [data-wert="b"]').isDisabled(), true);
assert.match(await page.locator('.sd-rueck').textContent(), /Nicht ganz/);
assert.equal(await page.locator('[data-sd-tun="frage-weiter"]').count(), 0, 'Weiter erst nach richtiger Antwort');
const fragen = async n => { for (let k = 0; k < n; k++){
  await page.locator('.sd-frage [data-wert="a"]').click();
  assert.match(await page.locator('.sd-rueck').textContent(), /Richtig/);
  await page.locator('[data-sd-tun="frage-weiter"]').click();
} };
await fragen(2);
await page.locator('[data-sd-tun="bronzezeit-los"]').click();
assert.equal(await page.evaluate(() => S.siedlung.epoche), 2);
assert.equal(await page.locator('.sd-metall').isVisible(), true);
// Weg zum Erz freilegen, Mine bauen (über die Oberfläche), Ofen und Handelsplatz
const erz = await page.evaluate(() => {
  const z = S.siedlung, e = [...z.typ].map((c, i) => c === 'e' ? i : -1).filter(i => i >= 0)[0];
  // Weg: alles unter dem Erz bis zum Dorf zu Lichtung machen (wie nach vielem Fällen)
  z.typ = [...z.typ].map((c, i) => 'wd'.includes(c) ? 'l' : c).join('');
  z.holz = 300; return e; });
await page.waitForFunction(() => __erzweltSiedlung.aktuellerSchritt() === 'mine');
await page.locator(`.sd-feld[data-i="${erz}"]`).dispatchEvent('click');
await page.locator('.sd-panel [data-sd-tun="mine"]').click();
for (const g of ['ofen', 'handel']){
  const i = await page.evaluate(() => [...__erzweltSiedlung.erreicht()].find(i => S.siedlung.typ[i] === 'l' && !S.siedlung.geb[i]));
  await page.locator(`.sd-feld[data-i="${i}"]`).dispatchEvent('click');
  await page.locator(`.sd-bau[data-wert="${g}"]`).click();
}
// Bronze: 9 Kupfer + 1 Zinn → 10 Bronze (Ofen mischt selbst)
const bronze = await page.evaluate(() => { const z = S.siedlung; z.leute = 30; z.kupfer = 9; z.zinn = 1; const vorher = z.bronze; __erzweltSiedlung.schritt(.01); return [z.bronze - vorher, z.kupfer, z.zinn]; });
assert.equal(bronze[0], 10, 'Bronze aus 9 Kupfer + 1 Zinn');
await page.evaluate(() => { S.siedlung.bronze = 30; S.siedlung.bronzeGesamt = 30; });
await page.locator('.sd-aufgabe [data-sd-tun="bronzeaxt"]').click();
assert.equal(await page.evaluate(() => S.siedlung.axt), 3);
await page.locator('.sd-aufgabe [data-geschichte="bronze"]').click();
await page.locator('[data-gs-antwort="bronze"][data-nr="3"]').click();
await page.locator('#lupe .xzu').click();
await page.locator('.sd-aufgabe [data-geschichte="eisen"]').click();
await page.locator('[data-gs-antwort="eisen"][data-nr="1"]').click();
await page.locator('#lupe .xzu').click();
await page.waitForFunction(() => S.siedlung.axt === 4, null, {timeout:3000});
assert.equal(await page.evaluate(() => __erzweltSiedlung.pruefen(JSON.parse(JSON.stringify(S.siedlung)))), true);

// Zeitsprung → Gegenwart: Siedlung weg, Hauptspiel läuft, Tutorial bei Schritt 1
await page.locator('.sd-aufgabe [data-sd-tun="zeitsprung"]').click();
assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.sd-frage')).display !== 'none'), true, 'Lernkontrolle vor dem Zeitsprung');
await fragen(3);
assert.deepEqual(await page.evaluate(() => S.siedlung.fragen), {1:[false, true], 2:[true, true, true]});
await page.locator('[data-sd-tun="gegenwart"]').click();
await page.waitForFunction(() => document.getElementById('siedlung').hidden && tempo > 0);
assert.equal(await page.evaluate(() => S.siedlung.fertig), true);
assert.equal(await page.evaluate(() => S.tutorial), 0);

// Epoche 3: Start in Europa, Rest unter Nebel; Expedition nach Afrika vor dem Tutorial
assert.deepEqual(await page.evaluate(() => S.nebel), {offen:['europa'], unterwegs:null});
await page.waitForFunction(() => !document.querySelector('.expedition-karte').hidden);
assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('quest')).visibility), 'hidden', 'Tutorial-Karte wartet');
const sichtbar = () => page.evaluate(() => [...document.querySelectorAll('#welt .pin')].filter(p => !p.classList.contains('im-nebel')).map(p => p.dataset.id).sort());
assert.deepEqual(await sichtbar(), ['deutschland', 'distomo', 'portugal', 'r_de', 'r_pori']);
const kasse = await page.evaluate(() => S.kasse);
await page.locator('.expedition-karte [data-nb-mission]').click();
assert.equal(await page.evaluate(() => S.nebel.unterwegs.region), 'afrika');
assert.equal(await page.evaluate(() => S.kasse), kasse - 50000);
for (let i = 0; i < 5; i++) await page.evaluate(() => window.__erzweltTagTeile.nebel());
assert.deepEqual(await page.evaluate(() => S.nebel), {offen:['europa', 'afrika'], unterwegs:null});
await page.waitForFunction(() => document.querySelector('.expedition-karte').hidden);
assert.ok((await sichtbar()).includes('bisie') && (await sichtbar()).includes('katanga'));
// Einführung schlägt nur Erkundetes vor: Ladekabel aus Europa + Afrika
assert.deepEqual(await page.evaluate(() => TUTORIAL.filter(t => t.kauf).map(t => t.kauf().id)), ['katanga', 'boke', 'bisie', 'r_pori', 'deutschland']);
assert.equal(await page.evaluate(() => __erzweltNebel.pruefen(S.nebel)), true);
assert.equal(await page.evaluate(() => __erzweltNebel.pruefen({offen:['mars']})), false);

// Nach dem Tutorial: Fabrik für ein Produkt mit Material aus unerkundetem Gebiet → Hinweis auf Expedition, Katalog-Notiz
const hinweis = await page.evaluate(() => { S.tutorial = TUTORIAL.length;
  S.fabriken = [{produkt:'motor', land:'deutschland', arbeiter:5, restbau:0, ausbau:0}]; return naechsterSchritt(); });
assert.match(hinweis[0], /Expedition nötig: Seltene Erden/);
await page.evaluate(() => { S.fabriken = []; blattFuellen('fab', 'portugal'); document.getElementById('blatt').classList.add('auf'); });
assert.match(await page.locator('#blattinhalt .nb-braucht').first().innerText(), /Braucht eine Expedition/);
await page.evaluate(() => blattZu());

// «+CHF» über der Fabrik beim Verkauf
await page.evaluate(() => { S.fabriken = [{produkt:'kabel', land:'deutschland', arbeiter:5, restbau:0, ausbau:0}]; S.ware = {kabel:50};
  zeichnen(); seiteWechseln('karte'); wareVerkaufen(10); });
await page.waitForSelector('.geld-plus', {state:'attached', timeout:4000});

// Dorf besuchen (Wissen → Geschichte): Siedlung sichtbar, nichts läuft, zurück in die Gegenwart
await page.evaluate(() => { seiteWechseln('wissen'); });
await page.locator('[data-pe-reiter="geschichte"]').click();
await page.locator('[data-sd-besuch]').click();
await page.waitForFunction(() => !document.getElementById('siedlung').hidden);
const holzBesuch = await page.evaluate(() => S.siedlung.holz);
await page.waitForTimeout(1200);
assert.equal(await page.evaluate(() => S.siedlung.holz), holzBesuch, 'Im Besuch läuft nichts');
await page.locator('.sd-aufgabe [data-sd-tun="besuch-ende"]').click();
await page.waitForFunction(() => document.getElementById('siedlung').hidden);

// Zertifikat: Abschnitt Geschichte und Erkundung
const zert = await page.evaluate(() => __erzweltCertificate.report());
assert.equal(zert.siedlung.leute >= 3, true);
assert.deepEqual(zert.erkundet, ['Europa', 'Afrika']);
assert.equal(zert.kapitel.n, 3);
assert.deepEqual(zert.siedlung.fragen, [false, true, true, true, true]);

assert.deepEqual(errors, []);
await browser.close();
console.log('PASS Siedlung: Start-Wahl, Fällen, Bauen, Prüfung, Schwierigkeit, Winter (Hütten heizen), Frühling (Wald wächst nach), Ötzi, Fragen vor den Zeitsprüngen, Bronzezeit (Mine, Ofen, Handel, Bronze 9:1), Bronze-/Eisen-Kapitel, Zeitsprung, Nebel + Expedition Afrika, Jäger/Wild, Expeditions-Hinweis, +CHF, Holzlager, Dorf besuchen, Zertifikat');
