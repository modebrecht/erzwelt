import assert from 'node:assert/strict';
import { chromium } from 'playwright';

// Epoche 1 (Steinzeit-Siedlung): Start-Wahl, Nebel-Wand + Kundschafter, Fällen, Bauen, Spielstand-Prüfung, Ötzi-Kapitel, Zeitsprung in die Gegenwart
const browser = await chromium.launch();
const page = await (await browser.newContext({viewport:{width:360, height:780}, reducedMotion:'reduce'})).newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
await page.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
await page.locator('#spielmenue-neu').click();
if (await page.locator('#bilder-intro').isVisible()) await page.keyboard.press('Escape');
// Kein direkter Start in späteren Zeiten: nur ein Code-Feld (zugeklappt)
assert.equal(await page.locator('[data-sd-start]').count(), 0, 'Keine Startzeit-Knöpfe');
assert.equal(await page.locator('.sd-code input').count(), 1);
await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
await page.locator('.sd-code input').fill('ABCDE'); await page.locator('.sd-code-einloesen').click();
assert.match(await page.locator('.sd-code-info').textContent(), /stimmt nicht/);
await page.getByRole('button', {name:/Einfach/}).filter({visible:true}).first().click();
await page.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
assert.equal(await page.evaluate(() => tempo), 0, 'Hauptspiel steht während der Siedlung');
assert.equal(await page.evaluate(() => __erzweltSiedlung.aktuellerSchritt()), 'baum');
// Dorfname: Vorschlag steht im Feld, Sonderzeichen werden entfernt, Name erscheint in der Aufgabe
assert.equal(await page.locator('.sd-namen [data-sd-name]').count(), 9, '8 Vorschläge + «Eigener Name»');
assert.equal(await page.locator('.sd-namen [aria-checked="true"]').count(), 1);
assert.equal(await page.locator('.sd-name input').isVisible(), false);
await page.locator('.sd-namen [data-sd-name="Eibenau"]').click();
await page.locator('.sd-namen .sd-eigen').click();
await page.locator('.sd-name input').fill('<b>Ötziwil</b>');
await page.locator('[data-sd-tun="name-los"]').click();
assert.equal(await page.evaluate(() => S.siedlung.name), 'bÖtziwilb');
await page.evaluate(() => { S.siedlung.name = 'Ötziwil'; });
await page.waitForFunction(() => document.querySelector('.sd-ort .sd-dorfname')?.textContent === 'Ötziwil');
// Nebel ist eine weiche Wand; Kundschafter (Einfach: 5 Nahrung, 3 s + 1,2 s pro Feld Weg) läuft vom Feuer hin und deckt ein Randfeld und Nachbarn auf
assert.equal(await page.locator('.sd-nebelwand').count(), 1);
const kunde = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung, sicht = new Set(A.sicht());
  const ziel = [...Array(A.N).keys()].find(i => !sicht.has(i) && A.nachbarn(i).some(j => sicht.has(j)));
  A.feldTippen(ziel); const knopf = !!document.querySelector('.sd-panel [data-sd-tun="kundschafter"]');
  const vor = {holz:z.holz, wasser:z.wasser}, n = z.nahrung; A.tun('kundschafter'); const kosten = Math.round(n - z.nahrung), unterwegs = !!z.kunde, dauer = z.kunde.dauer;
  A.schritt(dauer / 2); const halb = Math.round(A.kundeAnteil() * 10) / 10, nochDa = !!z.kunde;
  A.schritt(dauer / 2 + .1); A.tun('abwaehlen'); Object.assign(z, vor);   // der Weg kostet im Test sonst Startvorrat
  return {knopf, kosten, unterwegs, halb, nochDa, dauer:dauer === 3 + 1.2 * A.abstand(A.START, ziel), zurueck:!z.kunde, sieht:A.sicht().includes(ziel), felder:z.erkundet.length}; });
assert.deepEqual([kunde.knopf, kunde.kosten, kunde.unterwegs, kunde.halb, kunde.nochDa, kunde.dauer, kunde.zurueck, kunde.sieht], [true, 5, true, .5, true, true, true, true]);
assert.ok(kunde.felder >= 1 && kunde.felder <= 4);
// Einfach: Startvorrat 25, Verbrauch −30 %; vor der ersten Hütte noch kein Winter
assert.deepEqual(await page.evaluate(() => [S.siedlung.holz >= 24, S.siedlung.wasser >= 24, __erzweltSiedlung.stufe().verbrauch, S.siedlung.jahr]), [true, true, .7, 0]);

// Anleitung: Zeiger auf Wald neben dem Feuer, unten kein zweites Feld, solange nichts gewählt ist
const anfang = await page.evaluate(() => ({zeiger:__erzweltSiedlung.zeiger().felder.length, pfeile:document.querySelectorAll('.sd-leben .sd-zeiger').length,
  panel:getComputedStyle(document.querySelector('.sd-panel')).display}));
assert.ok(anfang.zeiger >= 1 && anfang.pfeile === anfang.zeiger, 'Zeiger zeigt auf Wald');
assert.equal(anfang.panel, 'none', 'Ohne Auswahl kein Feld unten');
// Wald neben dem Feuer antippen → wird gefällt
const wald = await page.evaluate(() => [...document.querySelectorAll('.sd-feld.kann')].map(e => +e.dataset.i).find(i => 'wd'.includes(S.siedlung.typ[i])));
await page.locator(`.sd-feld[data-i="${wald}"]`).dispatchEvent('click');
assert.match(await page.locator('.sd-panel').textContent(), /(Leute fällen|Person fällt|Wartet auf freie Leute).*Abbrechen/s);
assert.equal(await page.evaluate(() => __erzweltSiedlung.zeiger().felder.length), 0, 'Zeiger weg, sobald gefällt wird');
await page.waitForFunction(() => S.siedlung.gefaellt > 0, null, {timeout:20000});
assert.equal(await page.evaluate(() => __erzweltSiedlung.aktuellerSchritt()), 'brunnen');

// Lichtung antippen → Brunnen bauen
const lichtung = await page.evaluate(() => [...__erzweltSiedlung.erreicht()].find(i => S.siedlung.typ[i] === 'l' && !S.siedlung.geb[i]));
await page.locator(`.sd-feld[data-i="${lichtung}"]`).dispatchEvent('click');
// Am Anfang nur, was die Aufgabe braucht – und der Knopf dafür leuchtet
assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.sd-bau')].map(b => b.dataset.wert)), ['brunnen']);
assert.equal(await page.locator('.sd-bau.sd-zeig[data-wert="brunnen"]').count(), 1);
// Kosten als rotes Abzeichen mit Holz-Symbol; Geräusche: Bauen klopft (dorfTon wird gerufen)
assert.equal(await page.locator('.sd-bau[data-wert="brunnen"] > .abzeichen svg').count(), 1);
// Was der Brunnen bringt, als Zahl pro Minute (nicht «mehr Wasser»)
assert.match(await page.locator('.sd-bau[data-wert="brunnen"] .sd-rate').innerText(), /\+\d+\/min/);
await page.evaluate(() => { const F = __erzweltErfolgFeier, o = F.dorfTon; window.__tonLog = []; F.dorfTon = (a, l) => { __tonLog.push(a); return o(a, l); }; });
await page.locator('.sd-bau[data-wert="brunnen"]').click();
assert.ok(await page.evaluate(() => __tonLog.includes('bauen')), 'Bauen hat einen Ton');
assert.deepEqual(await page.evaluate(() => __erzweltSiedlung.bauListe()), ['brunnen', 'feld', 'jaeger']);
assert.equal(await page.evaluate(i => S.siedlung.geb[i], lichtung), 'brunnen');

// Jäger statt Feld: auf einer Lichtung neben dem Wald; Wild antippen gibt Nahrung
const jagd = await page.evaluate(() => { S.siedlung.holz = 100; return 0; }) || await page.evaluate(() => [...__erzweltSiedlung.erreicht()].find(i => S.siedlung.typ[i] === 'l' && !S.siedlung.geb[i]));
await page.locator(`.sd-feld[data-i="${jagd}"]`).dispatchEvent('click');
await page.locator('.sd-bau[data-wert="jaeger"]').click();
assert.equal(await page.evaluate(i => S.siedlung.geb[i], jagd), 'jaeger');
assert.equal(await page.evaluate(i => { const A = __erzweltSiedlung, sicht = new Set(A.sicht());
  return [...Array(A.N).keys()].filter(k => A.abstand(k, i) <= 2).every(k => sicht.has(k)); }, jagd), true, 'Jäger deckt 2 Felder rundum auf');
const wildFeld = await page.evaluate(() => [...document.querySelectorAll('.sd-feld')].map(e => +e.dataset.i).find(i => 'wd'.includes(S.siedlung.typ[i]) && !S.siedlung.liste.includes(i)));
const nahrungVor = await page.evaluate(i => { __erzweltSiedlung.wildZeigen(i, 'reh'); return S.siedlung.nahrung; }, wildFeld);
await page.waitForTimeout(400);
await page.locator(`.sd-feld[data-i="${wildFeld}"]`).dispatchEvent('click');
assert.ok(await page.evaluate(n => S.siedlung.nahrung >= n + 7.9, nahrungVor), 'Wild gibt Nahrung');

// Fällen: erst hinlaufen (Wegzeit nach Abstand), dann höchstens 2 Leute pro Baum
const faell = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung;
  const w = [...Array(A.N).keys()].find(i => 'wd'.includes(z.typ[i]) && A.nachbarn(i).some(j => A.erreicht().has(j)) && !z.liste.includes(i));
  const leute = z.leute, vorrat = [z.holz, z.wasser, z.nahrung], liste = z.liste; z.leute = 9; z.liste = []; delete z.arbeit[w];
  A.tun('faellen', w); A.schritt(.5); const nachHalb = z.arbeit[w] || 0;
  A.schritt(1.5 + 1.6 * A.abstand(w, A.START) - .5 + .2); const nachWeg = z.arbeit[w] || 0;   // .2 s nach der Ankunft
  z.arbeit[w] = 0; A.schritt(1); const proS = z.arbeit[w] || 0;
  const frei = A.zustand3d().frei; if (z.liste.includes(w)) A.tun('faellen', w); z.liste = liste; z.leute = leute; [z.holz, z.wasser, z.nahrung] = vorrat;
  return {nachHalb, nachWeg, proS, frei}; });
assert.equal(faell.nachHalb, 0, 'Am Anfang laufen die Leute noch zum Baum');
assert.ok(faell.nachWeg > 0 && faell.nachWeg <= 2 * 1.5 * .2 + 1e-9, 'Dann wird gehackt – nur die Zeit nach der Ankunft zählt');
assert.ok(faell.frei >= 3 && faell.proS > 0 && faell.proS <= 2 * 1.5 + 1e-9, 'Höchstens 2 Leute pro Baum');
// Holzlager: am Feuer 60 Platz, jedes Lager +100; mehr Holz verfällt
const lager = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.holz = 100;
  const i = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); A.feldTippen(i); A.tun('bauen', 'lager');
  return {holz:z.holz, anzeige:document.querySelector('[data-sd="holz"]').textContent}; });
assert.equal(lager.holz, 100 - 30);   // Holzlager kostet 30 Holz
await page.waitForFunction(() => document.querySelector('[data-sd="holz"]').textContent.endsWith('/160'));

// Spielstand-Prüfung: gültig, und kaputte Werte werden abgelehnt
assert.equal(await page.evaluate(() => __erzweltSiedlung.pruefen(JSON.parse(JSON.stringify(S.siedlung)))), true);
assert.equal(await page.evaluate(() => __erzweltSiedlung.pruefen({...S.siedlung, holz:-5})), false);
assert.equal(await page.evaluate(() => __erzweltSiedlung.pruefen({...S.siedlung, typ:'x'.repeat(96)})), false);

// Wachsen sichtbar: Balken am Leute-Zähler, Grund im Panel; Einladen am Feuer bringt sofort eine Person mit Namen
const zuzug = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung;
  const i = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); z.geb[i] = 'huette';
  z.nahrung = 80; z.wasser = 80; const vorher = z.leute;
  A.feldTippen(A.START); A.tun('einladen'); const r = {plus:z.leute - vorher, name:z.namen[0], meldung:__erzweltSiedlung.meldeLog(), nahrung:z.nahrung, eingeladen:z.eingeladen};
  delete z.geb[i]; A.tun('abwaehlen'); return r; });
assert.equal(zuzug.plus, 1);
assert.match(zuzug.meldung, new RegExp(zuzug.name + ' ist eingezogen'));   // Meldungen stehen in einer Warteschlange → Log
assert.deepEqual([zuzug.nahrung, zuzug.eingeladen], [65, 1]);
assert.equal(await page.locator('.sd-leute .sd-wachs').count(), 1);
await page.evaluate(() => document.querySelector('[data-sd-chip="leute"]').click());   // Leute antippen → Überblick am Feuer
await page.waitForFunction(() => /Niemand zieht zu|Nächste Person/.test(document.querySelector('.sd-panel').textContent));
await page.evaluate(() => __erzweltSiedlung.tun('abwaehlen'));
// Engpass: Wasser leer → rote Marke am Wasser-Zähler, Blase mit «Brunnen bauen» führt zur Bauliste (Brunnen leuchtet)
const eng = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung, w = z.wasser; z.wasser = 0; A.schritt(.05);
  const m = document.querySelector('.sd-werte .sd-wasser .sd-marke'); document.querySelector('[data-sd-chip="wasser"]').click();
  const knopf = document.querySelector('.sd-blase [data-sd-tun="bau-zeigen"]'); knopf?.click();
  const r = {rot:!m.hidden && m.classList.contains('rot'), knopf:!!knopf, zeig:!!document.querySelector('.sd-bau.sd-zeig[data-wert="brunnen"]')};
  z.wasser = w; A.tun('abwaehlen'); A.schritt(.05); return {...r, weg:m.hidden}; });
assert.deepEqual(eng, {rot:true, knopf:true, zeig:true, weg:true});

// Winter (ab der Aufgabe «Holzlager», vorher kein Jahreslauf): Feuer braucht auf Einfach 1,5× Holz, das Feld gibt nichts, Anzeige + Schnee
const winter = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung;
  const i = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); z.geb[i] = 'huette';
  const j = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); z.geb[j] = 'feld';
  z.axt = Math.max(z.axt, 1); z.jahr = 0; A.schritt(.1); const vorLager = A.istWinter() || z.jahr > 0;
  for (const g of ['brunnen', 'holzfaeller']) if (!Object.values(z.geb).includes(g)){ const h = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); if (h !== undefined) z.geb[h] = g; }
  z.gefaellt = Math.max(z.gefaellt, 1);
  z.jahr = 89.9; A.schritt(.2);
  const huetten = Object.values(z.geb).filter(g => g === 'huette').length;
  return {vorLager, winter:A.istWinter(), feuer:+A.feuerProS().toFixed(4), erwartet:+(.063 * (1 + .5 * huetten)).toFixed(4), huetten, anzeige:__erzweltSiedlung.meldeLog()}; });
assert.equal(winter.vorLager, false, 'Vor der Aufgabe «Holzlager» läuft noch kein Jahr');
assert.equal(winter.winter, true);
assert.equal(winter.feuer, winter.erwartet, 'Einfach: Feuer 1,5× und jede Hütte heizt halb so viel mit');
assert.ok(winter.huetten >= 1);
assert.match(winter.anzeige, /Winter\. .*Holz pro Minute/);
// Winterkarte: einmal vor dem ersten Winter, Spiel steht, «Weiter» erst nach «Verstanden»
const wk = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung, j = z.jahr; delete z.winterOk; z.jahr = 79.9; A.schritt(.2);
  const k = document.querySelector('.sd-winterkarte'), r = {da:!k.hidden, aus:k.querySelector('button').disabled};
  const cb = k.querySelector('input'); cb.checked = true; cb.dispatchEvent(new Event('change')); k.querySelector('button').click();
  const r2 = {...r, zu:k.hidden, ok:z.winterOk}; z.jahr = 79.9; A.schritt(.2); r2.nochmal = !k.hidden; z.jahr = j; return r2; });
assert.deepEqual(wk, {da:true, aus:true, zu:true, ok:true, nochmal:false});
await page.waitForFunction(() => document.querySelector('.sd-brett').classList.contains('winter') && !document.querySelector('.sd-jahreszeit').hidden);
const feldWinter = await page.evaluate(() => { const z = S.siedlung; z.leute = 30; z.nahrung = 50; const n = z.nahrung; __erzweltSiedlung.schritt(1); const winterNahrung = z.nahrung - n;
  z.jahr = 0; const m = z.nahrung; __erzweltSiedlung.schritt(1); z.leute = 3; return [winterNahrung, z.nahrung - m]; });
// Frühling (Einfach: 3) leere Lichtungen am Rand (≥ 3 vom Feuer, neben Wald) wachsen wieder zu Wald
const fruehling = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung, t = [...z.typ];
  const kandidaten = [];
  for (let i = 16; i < 48 && kandidaten.length < 3; i++) if (i % 8 < 7 && 'wd'.includes(t[i]) && 'wd'.includes(t[i + 1]) && !kandidaten.includes(i - 1)){ kandidaten.push(i); i++; }
  for (const i of kandidaten) t[i] = 'l'; z.typ = t.join('');
  const wald = () => [...z.typ].filter(c => c === 'w').length, vorher = wald();
  z.jahr = 119.9; A.schritt(.2);
  return {neu:wald() - vorher, winter:A.istWinter(), text:__erzweltSiedlung.meldeLog()}; });
assert.deepEqual([fruehling.neu, fruehling.winter], [3, false]);
assert.match(fruehling.text, /junge Bäume/);
await page.evaluate(() => { const z = S.siedlung; for (const [i, g] of Object.entries(z.geb)) if (['huette', 'feld'].includes(g)) delete z.geb[i]; z.jahr = 0; });
assert.ok(feldWinter[1] > feldWinter[0], 'Im Sommer liefert das Feld, im Winter nicht');

// Dorf bis zum Ziel (13 Leute; Zeit vorspulen), dann Ötzi-Kapitel aus der Aufgabe öffnen und richtig beantworten
// (dazwischen die Aufgaben Holzlager, Speicher, Brunnen verbessern – je ein neues Element)
await page.evaluate(() => { const z = S.siedlung; z.maxLeute = 20; z.axt = 1; z.upg = Object.assign(z.upg || {}, {eimer:true});
  for (const g of ['feld', 'huette', 'holzfaeller', 'lager', 'speicher']){ const A = __erzweltSiedlung;
    let i = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]);
    if (i === undefined){ i = [...Array(A.N).keys()].find(j => 'wdg'.includes(z.typ[j]) && A.nachbarn(j).some(k => A.erreicht().has(k))); const t = [...z.typ]; t[i] = 'l'; z.typ = t.join(''); }
    z.geb[i] = g; } });
await page.waitForFunction(() => __erzweltSiedlung.aktuellerSchritt() === 'oetzi');
// Bauten ohne eigene Aufgabe kommen einzeln: zuerst der Stall (Meldung + NEU in der Aufgabe), das Räucherhaus noch nicht
await page.waitForFunction(() => /Neu: Stall/.test(__erzweltSiedlung.meldeLog()), null, {timeout:5000});
assert.deepEqual(await page.evaluate(() => ['stall', 'raeucher', 'steg'].map(g => __erzweltSiedlung.bauListe().includes(g))), [true, false, false]);
// «Neu» ist zugeklappt (kleiner Knopf), antippen zeigt die Beschreibung
assert.match(await page.locator('.sd-aufgabe [data-sd-klapp="neu"]').textContent(), /Stall/);
assert.equal(await page.locator('.sd-aufgabe .sd-neu-info').count(), 0);
await page.locator('.sd-aufgabe [data-sd-klapp="neu"]').click();
assert.ok((await page.locator('.sd-aufgabe .sd-neu-info').textContent()).length > 10);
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
await fragen(3);
// Zeitreise (Zeitstrahl mit Jahreszahl) vor der Karte; Antippen überspringt
await page.locator('.sd-zr').waitFor({timeout:5000});
assert.match(await page.locator('.sd-zr-jahr').textContent(), /v\. Chr\./);
assert.equal(await page.locator('.sd-zr-station').count(), 3);
await page.locator('.sd-zr-weiter').click();
// Abschluss Steinzeit: Code für die Bronzezeit auf der Karte und auf dem Gerät gemerkt
assert.match(await page.locator('.sd-zeitsprung .sd-code-karte').textContent(), /BZ7KQ/);
assert.equal(await page.evaluate(() => META.codes?.bronzezeit), true);
await page.locator('[data-sd-tun="bronzezeit-los"]').click();
assert.equal(await page.evaluate(() => S.siedlung.epoche), 2);
// Bronzezeit: aus Hütten werden Blockhäuser mit Platz für 8
const block = await page.evaluate(() => { const z = S.siedlung, huetten = Object.values(z.geb).filter(g => g === 'huette').length;
  return {huetten, bilder:document.querySelectorAll('.sd-geb-bild[data-bild="blockhaus"], .sd-geb-bild[data-bild="pfahlbau"]').length,
    platz:+document.querySelector('[data-sd="leute"]').textContent.split('/')[1], meldung:__erzweltSiedlung.meldeLog()}; });
assert.ok(block.huetten >= 1);
assert.equal(block.bilder, block.huetten);
assert.equal(block.platz, 3 + 8 * block.huetten);
assert.match(block.meldung, /Blockhäuser/);
assert.equal(await page.locator('.sd-metall').isVisible(), true);
// Weg zum Erz freilegen, Mine bauen (über die Oberfläche), Ofen und Handelsplatz
const erz = await page.evaluate(() => {
  const z = S.siedlung, e = [...z.typ].map((c, i) => c === 'e' ? i : -1).filter(i => i >= 0)[0];
  // Weg: alles unter dem Erz bis zum Dorf zu Lichtung machen (wie nach vielem Fällen)
  z.typ = [...z.typ].map((c, i) => 'wd'.includes(c) && i % 12 >= 4 && i >= 48 ? 'l' : c).join('');   // nur im Heimtal (sonst wäre das Westtal übers Hochtal offen)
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
// Jede Brücke im echten Tal führt ans andere Ufer, nie den Bach entlang zu Wald am eigenen Ufer
const quer = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung, snap = JSON.stringify(z), fehler = [];
  const ufer = err => { const ok = new Set([...err].filter(i => z.typ[i] !== 'b')), weg = [...ok];
    while (weg.length){ const i = weg.pop(); for (const j of A.nachbarn(i)) if (!ok.has(j) && 'wdglh'.includes(z.typ[j])){ ok.add(j); weg.push(j); } } return ok; };
  const start = [...A.erreicht()].flatMap(i => A.nachbarn(i)).filter((w, k, a) => a.indexOf(w) === k && z.typ[w] === 'b' && !z.geb[w] && !A.erreicht().has(w));
  let gebaut = 0;
  for (const w of start){
    Object.assign(z, JSON.parse(snap)); z.holz = 900;
    const vorher = ufer(A.erreicht());
    A.tun('abwaehlen'); A.feldTippen(w);
    if (!document.querySelector('#siedlung [data-sd-tun="bruecke"]')) continue;
    for (let k = 0; k < 4; k++){ A.tun('bruecke'); if (A.zustand3d().auswahl < 0) break; }
    gebaut++;
    const neu = [...A.erreicht()].flatMap(i => [i, ...A.nachbarn(i)]).filter(i => z.typ[i] !== 'b' && !vorher.has(i));
    if (!neu.length) fehler.push(w);
  }
  Object.assign(z, JSON.parse(snap)); A.tun('abwaehlen');
  return {gebaut, fehler}; });
assert.ok(quer.gebaut >= 1, 'mindestens eine Brücke möglich');
assert.deepEqual(quer.fehler, [], 'Brücke führt ans andere Ufer');
// Bach ist eine Grenze: Haselsträucher dahinter erst mit Brücke (Einfach: 20 Holz); Nüsse +15, dann wächst es nach
const hasel = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; z.holz = 300;
  const h = [...z.typ].map((c, i) => c === 'h' ? i : -1).filter(i => i >= 0);
  const nah = () => h.filter(i => A.nachbarn(i).some(j => A.erreicht().has(j)));
  const vorher = nah().length; let bruecken = 0, holz = z.holz;
  for (let k = 0; k < 30 && !nah().length; k++){
    const err = A.erreicht(), b = [...Array(A.N).keys()].find(i => z.typ[i] === 'b' && !z.geb[i] && A.nachbarn(i).some(j => err.has(j))
      && A.nachbarn(i).some(j => !err.has(j) && 'lwdg'.includes(z.typ[j])));
    if (b === undefined) break;
    A.tun('abwaehlen'); A.feldTippen(b); A.tun('bruecke'); bruecken++;
    // Weg hinter der Brücke freilegen (wie nach dem Fällen)
    z.typ = [...z.typ].map(c => 'wd'.includes(c) ? 'l' : c).join('');
  }
  const ziel = nah()[0]; A.tun('abwaehlen'); A.feldTippen(ziel);
  const n = z.nahrung; A.tun('nuesse'); const plus = Math.round(z.nahrung - n);
  const nochmal = document.querySelector('.sd-panel [data-sd-tun="nuesse"]').disabled; A.tun('abwaehlen');
  return {h:h.length, vorher, bruecken, kostenProBruecke:(holz - z.holz) / Math.max(1, bruecken), plus, nochmal}; });
assert.equal(hasel.h, 4);   // 2 hinter dem Bach im Heimtal, 2 im Westtal
assert.equal(hasel.vorher, 0, 'Ohne Brücke kommt man nicht an die Haselsträucher');
assert.ok(hasel.bruecken >= 1);
assert.equal(hasel.kostenProBruecke, 20);
assert.deepEqual([hasel.plus, hasel.nochmal], [15, true]);
// Brücke über bis zu drei Wasserfelder: Feld für Feld, das nächste ist gleich gewählt, Meldung erst am Ufer «gebaut».
// Vier Felder Wasser: keine Brücke (sonst quer über jeden See)
const BIRKENHOF = {"v": 1, "aktiv": true, "fertig": false, "epoche": 2, "seed": 849674413, "typ": "fffffffffffffffffdffffflwwggwbbllllgdwwwwblllwwwddfffbffflffgwdwfbffwleegwwwdwbwwlwwwddwwdbwlwwwhwdwhbbdgdwwddwwdbbblwdwdbbwwhbblwddbbddwwbblwwwddwdwwblllwdwdhgdbllllwwwwwddblllldwdwwdwbwlgdwd", "geb": {"70": "mine", "140": "speicher", "151": "brunnen", "152": "jaeger", "153": "huette", "162": "huette", "163": "feuer", "164": "lager", "165": "ofen", "174": "handel", "175": "holzfaeller", "176": "feld", "177": "feld"}, "arbeit": {"186": 6.15}, "liste": [], "holz": 121.62144780000071, "wasser": 0, "nahrung": 59.675866499999984, "leute": 19, "jahr": 918.5070000000002, "wachsen": 0, "axt": 2, "zeit": 1141.5069999999998, "gefaellt": 86, "maxLeute": 19, "erz": 0, "eisenerz": 0, "kupfer": 93.74977999999962, "zinn": 0, "bronze": 30, "bronzeGesamt": 30, "handel": 0, "upg": {"bogen": true}, "barren": 0, "barrenGesamt": 0, "eingeladen": 0, "name": "Birkenhof", "erkundet": [], "kunde": null, "nuss": {}, "haendler": {"uhr": 0, "weg": 0, "da": false, "erst": true}, "nachbar": 159, "reuse": {"162": 8}, "namen": ["Arnold", "Kreszentia", "Gundula", "Kunibert", "Alois", "Kunigunde", "Ludmilla", "Bertold", "Walther", "Fridolin", "Isidor", "Siegfried", "Elfriede", "Hedwig", "Annelore", "Eusebius"], "winterOk": true, "infoGesehen": ["jaeger", "handel"], "neu": ["stall", "raeucher", "steg"], "neuZeit": 539.0069000000008, "fragen": {"1": [true, true, true]}, "neuLetzt": "steg"};
// Fester Spielstand statt des gerade gespielten Dorfs: die Lage hing sonst vom Zufall ab (Test schlug ab und zu fehl)
const see = await page.evaluate(f => { const A = __erzweltSiedlung, z = S.siedlung, snap = JSON.stringify(z), basis = JSON.stringify(f), r = {};
  for (const breite of [3, 4]){
    Object.assign(z, JSON.parse(basis)); z.holz = 900;
    const err = A.erreicht();
    // Weg durch Unerreichtes (Breitensuche); gesucht: Randfeld a, Wasserfeld w daneben, Ufer c genau «breite» Felder weiter
    const weg = (von, bis) => { const d = new Map([[von, 0]]), q = [von]; while (q.length){ const i = q.shift(); if (i === bis) return d.get(i); for (const j of A.nachbarn(i)) if (!err.has(j) && !d.has(j)){ d.set(j, d.get(i) + 1); q.push(j); } } return Infinity; };
    let lage = null;
    suche: for (const a of err) for (const w of A.nachbarn(a)){ if (err.has(w)) continue;
      for (let c = 0; c < A.N; c++) if (!err.has(c) && !A.nachbarn(c).some(j => err.has(j)) && A.abstand(c, a) === breite + 1 && weg(w, c) === breite){ lage = {w, c}; break suche; } }
    if (!lage){ r[breite] = 'keine Lage'; continue; }
    // Alles Unerreichte wird See, nur c ist Land (Ufer)
    const t = [...z.typ];
    for (let i = 0; i < A.N; i++){ if (err.has(i)) continue; t[i] = i === lage.c ? 'l' : 'b'; delete z.geb[i]; }
    z.typ = t.join('');
    A.tun('abwaehlen'); A.feldTippen(lage.w);
    const knoepfe = [];
    for (let k = 0; k < 5; k++){
      const knopf = !!document.querySelector('#siedlung [data-sd-tun="bruecke"]'); knoepfe.push(knopf);
      if (!knopf) break;
      A.tun('bruecke');
      if (A.zustand3d().auswahl < 0) break;
    }
    r[breite] = {knoepfe, ufer:A.erreicht().has(lage.c), log:A.meldeLog()};
  }
  Object.assign(z, JSON.parse(snap)); A.tun('abwaehlen');
  return r; }, BIRKENHOF);
assert.deepEqual(see[3].knoepfe, [true, true, true], 'drei Wasserfelder: drei Brücken nacheinander');
assert.ok(see[3].ufer, 'nach der dritten Brücke ist das Ufer erreicht');
assert.match(see[3].log, /fehlt noch ein Stück.*fehlt noch ein Stück.*Jetzt kommst du über den Bach/, 'Meldung «weiter» bis zum Ufer');
assert.deepEqual([see[4].knoepfe, see[4].ufer], [[false], false], 'vier Wasserfelder: keine Brücke');
// Lage aus einem Testlauf (Birkenhof, Bronzezeit): früher führte die Doppelbrücke ab Feld 127 schräg den Bach hinauf zu Wald am eigenen Ufer
const schraeg = await page.evaluate(f => { const A = __erzweltSiedlung, z = S.siedlung, snap = JSON.stringify(z);
  Object.assign(z, JSON.parse(JSON.stringify(f))); z.holz = 900;
  const ufer = err => { const ok = new Set([...err].filter(i => z.typ[i] !== 'b')), weg = [...ok];
    while (weg.length){ const i = weg.pop(); for (const j of A.nachbarn(i)) if (!ok.has(j) && 'wdglh'.includes(z.typ[j])){ ok.add(j); weg.push(j); } } return ok; };
  const vorher = ufer(A.erreicht()); A.tun('abwaehlen'); A.feldTippen(127);
  let n = 0; for (; n < 4 && document.querySelector('#siedlung [data-sd-tun="bruecke"]'); n++){ A.tun('bruecke'); if (A.zustand3d().auswahl < 0){ n++; break; } }
  const neu = Object.keys(z.geb).filter(i => z.geb[i] === 'bruecke' && +i !== 127).map(Number);
  const drueben = neu.some(b => A.nachbarn(b).some(j => z.typ[j] !== 'b' && !vorher.has(j)));   // eine Brücke grenzt an Land drüben
  const bruecken = neu.length + 1;
  Object.assign(z, JSON.parse(snap)); A.tun('abwaehlen');
  return {drueben, bruecken}; }, BIRKENHOF);
assert.ok(schraeg.drueben, 'Brücke ab Feld 127 erreicht das andere Ufer');
// Zweite Lage (Birkenhof, Eisenzeit): Bach drei Felder breit ab Feld 115, Wald am eigenen Ufer daneben. Früher hiess es nach der ersten Brücke «Jetzt kommst du über den Bach»
const EISENZEIT = {"v": 1, "aktiv": true, "fertig": false, "epoche": 3, "seed": 849674413, "typ": "fffffffffffffffffdfffffwwwggwbbwwwwgdwwwwbwwwwwwddfffbfffwffgwdwfbfflleegwwwdwbwllwwwddwwdbwlwwwhwdwhbbdgdwwddwwdbbblwdwdbbwwhbblwddbbddwwbblwwwddwdwwblllwdwdhgdbllllwwwwwddblllldwdwwdwbllldwd", "geb": {"70": "mine", "140": "speicher", "151": "brunnen", "152": "jaeger", "153": "huette", "162": "huette", "163": "feuer", "164": "lager", "165": "ofen", "174": "handel", "175": "holzfaeller", "176": "feld", "177": "feld", "186": "huette", "187": "brunnen", "188": "brunnen"}, "arbeit": {}, "liste": [], "holz": 79.59642000000089, "wasser": 48.94154479999976, "nahrung": 18.394404687840318, "leute": 33, "jahr": 1793.2525000000007, "wachsen": 0, "axt": 3, "zeit": 2016.2525000000016, "gefaellt": 111, "maxLeute": 33, "erz": 25.38327999999995, "eisenerz": 0, "kupfer": 180.315600000001, "zinn": 4, "bronze": 50, "bronzeGesamt": 100, "handel": 0, "upg": {"bogen": true, "wagen": true, "boot": true}, "barren": 0, "barrenGesamt": 1, "eingeladen": 0, "name": "Birkenhof", "erkundet": [], "kunde": null, "nuss": {}, "haendler": {"uhr": 0, "weg": 0, "da": false, "erst": true}, "nachbar": 159, "reuse": {"162": 8, "186": 8}, "namen": ["Arnold", "Kreszentia", "Gundula", "Kunibert", "Alois", "Kunigunde", "Ludmilla", "Bertold", "Walther", "Fridolin", "Isidor", "Siegfried", "Elfriede", "Hedwig", "Annelore", "Eusebius", "Hildebrand", "Rochus", "Elsbeth", "Kunhild", "Hermine", "Gisela", "Kasimir", "Volkmar", "Ottilie", "Waltraud", "Margarete", "Gertrud", "Agathe", "Rosalinde"], "winterOk": true, "infoGesehen": ["jaeger", "handel"], "neu": ["stall", "raeucher", "steg"], "neuZeit": 539.0069000000008, "fragen": {"1": [true, true, true], "2": [true, true, true]}, "kohle": 0, "eisen": 0, "eisenGesamt": 0, "bohnerz": [169, 74, 145]};
const drei = await page.evaluate(f => { const A = __erzweltSiedlung, z = S.siedlung, snap = JSON.stringify(z);
  Object.assign(z, JSON.parse(JSON.stringify(f))); z.holz = 900;
  A.tun('abwaehlen'); A.feldTippen(115); let n = 0;
  for (; n < 5 && document.querySelector('#siedlung [data-sd-tun="bruecke"]'); n++){ A.tun('bruecke'); if (A.zustand3d().auswahl < 0){ n++; break; } }
  const log = A.meldeLog(); Object.assign(z, JSON.parse(snap)); A.tun('abwaehlen');
  return {n, log}; }, EISENZEIT);
assert.equal(drei.n, 3, 'drei Brücken nacheinander bis ans andere Ufer');
assert.match(drei.log, /fehlt noch ein Stück.*fehlt noch ein Stück.*Jetzt kommst du über den Bach/);
// Dritte Lage (Testlauf 3D, Eisenzeit): Der Pfeil «Weg zum Bohnerz» zeigt auf Feld 101; dort muss eine Brücke gehen
const BOHNERZ = {"v": 1, "aktiv": true, "fertig": false, "epoche": 3, "seed": 100812094, "typ": "ffffffffffffdffdfwwwwfffwdwwgwbbwwwwwwgdwwbglwwdddffffbfflffwwwwfbfeellfhwwwwbllllwwwgwgdbwlgddwwwgdwbllwwddwddwdbbggwwwwbbwhbbwwlgwbbwwwbbbllwwwdgwwbblllldwwhgwblllllwwwwdhdbllllwdwgdddbllllw", "geb": {"67": "mine", "129": "huette", "140": "huette", "141": "brunnen", "151": "brunnen", "152": "jaeger", "153": "handel", "154": "feld", "162": "huette", "163": "feuer", "164": "holzfaeller", "165": "ofen", "166": "feld", "175": "lager", "176": "speicher", "177": "feld", "178": "feld", "187": "feld", "188": "feld", "189": "feld", "190": "brunnen"}, "arbeit": {}, "liste": [], "holz": 103.21009219999985, "wasser": 260.0499114999996, "nahrung": 310.59749600906093, "leute": 33, "jahr": 1247.5447999999994, "wachsen": 0, "axt": 3, "zeit": 1503.2315000000012, "gefaellt": 111, "maxLeute": 33, "erz": 108.14034000000001, "eisenerz": 0, "kupfer": 0.01652000000002296, "zinn": 26, "bronze": 50, "bronzeGesamt": 100, "handel": 0, "upg": {"eimer": true, "wagen": true, "boot": true}, "barren": 0, "barrenGesamt": 1, "eingeladen": 0, "name": "Birkenhof", "erkundet": [99, 86, 87, 98, 97, 84, 85, 96], "kunde": null, "nuss": {}, "haendler": {"uhr": 0, "weg": 0, "da": false, "erst": true}, "nachbar": 159, "reuse": {"140": 8, "162": 8}, "namen": ["Theresia", "Kunhild", "Magnus", "Ida", "Walburga", "Elfriede", "Adalbert", "Leokadia", "Siegfried", "Traugott", "Wolfram", "Kunigunde", "Konrad", "Volkmar", "Wigbert", "Notker", "Ludmilla", "Bertold", "Irmtraud", "Rupert", "Philomena", "Mathilde", "Burkhard", "Berta", "Wilhelmine", "Engelbert", "Severin", "Theobald", "Vinzenz", "Roswitha"], "winterOk": true, "infoGesehen": ["brunnen", "handel"], "neu": ["stall", "raeucher", "steg"], "neuZeit": 562.0495999999999, "fragen": {"1": [true, true, true], "2": [true, true, true]}, "kohle": 0, "eisen": 0, "eisenGesamt": 0, "bohnerz": [97, 60, 120]};
const erzWeg = await page.evaluate(f => { const A = __erzweltSiedlung, z = S.siedlung, snap = JSON.stringify(z);
  Object.assign(z, JSON.parse(JSON.stringify(f))); z.holz = 900;
  const ziel = A.zeiger().felder[0]; A.tun('abwaehlen'); A.feldTippen(ziel);
  const knopf = !!document.querySelector('#siedlung [data-sd-tun="bruecke"]');
  Object.assign(z, JSON.parse(snap)); A.tun('abwaehlen');
  return {ziel, knopf}; }, BOHNERZ);
assert.deepEqual(erzWeg, {ziel:101, knopf:true}, 'Brücke auf dem Weg zum Bohnerz');
// Verbesserungen: Jäger → Pfeil und Bogen (+50 %, Vorschau vorher → nachher), dann Jagdhund stellt Wild von allein
await page.evaluate(() => { const z = S.siedlung; z.holz = 300; z.nahrung = 100;
  __erzweltSiedlung.feldTippen(+Object.keys(z.geb).find(i => z.geb[i] === 'jaeger')); });
assert.match(await page.locator('.sd-panel .sd-upg').first().textContent(), /Pfeil und Bogen.*\+50 %/s);
await page.locator('.sd-panel [data-sd-tun="upg"][data-wert="bogen"]').click();
assert.equal(await page.evaluate(() => S.siedlung.upg.bogen), true);
await page.locator('.sd-panel [data-sd-tun="upg"][data-wert="hund"]').click();
assert.equal(await page.evaluate(() => S.siedlung.upg.hund), true);
const vorHund = await page.evaluate(() => { const z = S.siedlung, w = [...Array(__erzweltSiedlung.N).keys()].find(i => 'wd'.includes(z.typ[i]));
  __erzweltSiedlung.wildZeigen(w, 'reh'); return z.nahrung; });
await page.waitForFunction(() => !__erzweltSiedlung.wild(), null, {timeout:8000});
assert.ok(await page.evaluate(n => S.siedlung.nahrung > n + 5, vorHund), 'Jagdhund bringt das Wild');
// Stall: Ziegen und Schafe, Ertrag pro Minute im Panel
await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; const i = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); A.feldTippen(i); A.tun('bauen', 'stall'); A.feldTippen(i); });
assert.match(await page.locator('.sd-panel').textContent(), /Stall.*\+21\/min/s);
// Rind im Stall, erst dann der Hakenpflug fürs Feld
await page.evaluate(() => { const z = S.siedlung; z.holz = 200; z.nahrung = 100; __erzweltSiedlung.tun('abwaehlen');
  __erzweltSiedlung.feldTippen(+Object.keys(z.geb).find(i => z.geb[i] === 'feld')); });
assert.equal(await page.locator('.sd-panel [data-wert="pflug"]').isDisabled(), true);
assert.match(await page.locator('.sd-panel .sd-upg').textContent(), /Rind/);
// Das Rind gibt es nicht im Stall zu kaufen, sondern beim Nachbardorf im Westtal (erst entdecken)
await page.evaluate(() => { const z = S.siedlung; __erzweltSiedlung.feldTippen(+Object.keys(z.geb).find(i => z.geb[i] === 'stall')); });
assert.equal(await page.locator('.sd-panel [data-sd-tun="upg"][data-wert="rind"]').count(), 0);
assert.match(await page.locator('.sd-panel').textContent(), /Nachbardorf/);
await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung, n = A.nachbarOrt(); z.erkundet = [...new Set([...(z.erkundet || []), n, ...A.nachbarn(n)])]; });
await page.waitForFunction(() => S.siedlung.nachbarGefunden, null, {timeout:5000});
await page.evaluate(() => __erzweltSiedlung.feldTippen(S.siedlung.nachbar));
await page.locator('.sd-panel [data-sd-tun="tauschen"][data-wert="rind"]').click();
await page.evaluate(() => { const z = S.siedlung; __erzweltSiedlung.feldTippen(+Object.keys(z.geb).find(i => z.geb[i] === 'feld')); });
await page.locator('.sd-panel [data-sd-tun="upg"][data-wert="pflug"]').click();
assert.deepEqual(await page.evaluate(() => [S.siedlung.upg.rind, S.siedlung.upg.pflug]), [true, true]);
// Vorräte: 30 sicher, Speicher +50; was darüber liegt, verdirbt (im Sommer)
const vorrat = await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung; A.tun('abwaehlen');
  const vorher = A.vorratSchutz();
  const i = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); A.feldTippen(i); A.tun('bauen', 'speicher');
  z.jahr = 0; z.nahrung = 300; const leute = z.leute; z.leute = 0; A.schritt(1); const verlust = 300 - z.nahrung; z.leute = leute;
  const speicher = Object.values(z.geb).filter(g => g === 'speicher').length;
  return {vorher, nachher:A.vorratSchutz(), verdirbt:verlust > .5, basis:vorher - 50 * (speicher - 1)}; });
assert.deepEqual(vorrat, {vorher:vorrat.basis + 50, nachher:vorrat.vorher + 50, verdirbt:true, basis:40}, 'Einfach 40 sicher, jeder Speicher +50');
// Pfahlbau: Hütte am Bach sieht anders aus und fischt
await page.evaluate(() => { const z = S.siedlung, t = [...z.typ];
  const A = __erzweltSiedlung, nachbar = (i, k) => A.nachbarn(i).includes(k);
  const err = __erzweltSiedlung.erreicht();
  const j = [...Array(A.N).keys()].find(k => err.has(k) && !z.geb[k] && 'wdlg'.includes(t[k]) && t.some((c, b) => c === 'b' && nachbar(k, b)));
  t[j] = 'l'; z.typ = t.join(''); z.geb[j] = 'huette'; window.__pfahl = j; __erzweltSiedlung.tun('abwaehlen'); });
await page.waitForFunction(() => document.querySelector('.sd-brett use[href="#sd-pfahlbau"]'));
assert.equal(await page.locator('.sd-jahreszeit .sd-feld').count(), 0, 'Spielfeld wird nicht ins Jahreszeit-Symbol gezeichnet');
await page.evaluate(() => { delete S.siedlung.geb[window.__pfahl]; });
// Abbauen: zweimal tippen, halbes Holz zurück (Stall 50 → 25), Person wird frei
const abbau = await page.evaluate(() => { const z = S.siedlung, A = __erzweltSiedlung;
  const i = +Object.keys(z.geb).find(k => z.geb[k] === 'stall'); z.holz = 50; const stellen = A.personal().stellen;
  A.tun('abwaehlen'); A.feldTippen(i);
  A.tun('abbauen'); const nochDa = z.geb[i] === 'stall'; A.tun('abbauen');
  return {nochDa, weg:!z.geb[i], holz:Math.round(z.holz), stellen:stellen - A.personal().stellen}; });
assert.deepEqual(abbau, {nochDa:true, weg:true, holz:75, stellen:1});
await page.evaluate(() => __erzweltSiedlung.tun('abwaehlen'));

await page.evaluate(() => { S.siedlung.bronze = 30; S.siedlung.bronzeGesamt = 30; });
await page.locator('.sd-aufgabe [data-sd-tun="bronzeaxt"]').click();
assert.equal(await page.evaluate(() => S.siedlung.axt), 3);
// Barren: 5 Bronze → 1 Barren; das Kapitel «Bronze» kostet 1 Barren, «Eisen» 2
await page.evaluate(() => { S.siedlung.bronze = 30; });
await page.locator('.sd-aufgabe [data-sd-tun="barren"]').click();
assert.deepEqual(await page.evaluate(() => [S.siedlung.barren, S.siedlung.bronze]), [1, 25]);
// Ohne Barren erzählt der Händler gratis (Matty, 9.12.2026), mit 1 Barren kostet es 1
assert.deepEqual(await page.evaluate(() => { const b = S.siedlung.barren; S.siedlung.barren = 0; const ohne = __erzweltGeschichte.preis('bronze');
  S.siedlung.barren = b; return [ohne, __erzweltGeschichte.preis('bronze')]; }), [null, {barren:1}]);
// Danach wächst das Bronzezeit-Dorf auf 27 Leute (Blockhaus: 8 Plätze), erst dann kommt das Kapitel
await page.waitForFunction(() => __erzweltSiedlung.aktuellerSchritt() === 'wachsen2');
assert.match(await page.locator('.sd-aufgabe').textContent(), /27 Leute.*Platz für 8/s);
await page.evaluate(() => { S.siedlung.maxLeute = 27; });
await page.locator('.sd-aufgabe [data-geschichte="bronze"]').click();
assert.equal(await page.locator('[data-gs-antwort="bronze"]').count(), 0, 'Gesperrt: erst bezahlen');
await page.locator('[data-gs-kaufen="bronze"]').click();
assert.equal(await page.evaluate(() => S.siedlung.barren), 0);
await page.locator('[data-gs-antwort="bronze"][data-nr="3"]').click();
await page.locator('#lupe .xzu').click();
await page.evaluate(() => { for (let k = 0; k < 5; k++) __erzweltSiedlung.tun('barren'); });
assert.equal(await page.evaluate(() => S.siedlung.barren), 5);
// Händler: 1 Barren → 15 Nahrung
const tausch = await page.evaluate(() => { const z = S.siedlung, n = z.nahrung; __erzweltSiedlung.tun('barren-tauschen'); return [z.barren, Math.round(z.nahrung - n)]; });
assert.deepEqual(tausch, [4, 15]);
assert.equal(await page.evaluate(() => __erzweltSiedlung.pruefen(JSON.parse(JSON.stringify(S.siedlung)))), true);

// Zeitsprung → Eisenzeit: Fragen, Code EZ5HT, Blockhäuser werden Pfostenhäuser (10), Mine und Ofen bleiben, Bohnerz im Westtal
await page.waitForFunction(() => __erzweltSiedlung.aktuellerSchritt() === 'fertig2');
await page.locator('.sd-aufgabe [data-sd-tun="zeitsprung"]').click();
assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.sd-frage')).display !== 'none'), true, 'Lernkontrolle vor dem Zeitsprung');
await fragen(3);
assert.match(await page.locator('.sd-zeitsprung .sd-code-karte').textContent(), /EZ5HT/);
await page.locator('[data-sd-tun="eisenzeit-los"]').click();
const eisen = await page.evaluate(() => { const z = S.siedlung, A = __erzweltSiedlung, h = Object.values(z.geb).filter(g => g === 'huette').length;
  return {epoche:z.epoche, schritt:A.aktuellerSchritt(), bohnerz:z.bohnerz.length, minen:Object.values(z.geb).filter(g => g === 'mine' || g === 'ofen').length > 0,
    platz:+document.querySelector('[data-sd="leute"]').textContent.split('/')[1] === 3 + 10 * h, bilder:document.querySelectorAll('.sd-geb-bild[data-bild="keltenhaus"], .sd-geb-bild[data-bild="pfahlbau"]').length === h,
    pruef:A.pruefen(JSON.parse(JSON.stringify(z))), meldung:/Pfostenhäuser/.test(A.meldeLog())}; });
assert.deepEqual(eisen, {epoche:3, schritt:eisen.schritt, bohnerz:3, minen:true, platz:true, bilder:true, pruef:true, meldung:true});
assert.ok(['erkunden', 'uebersetzen', 'grube'].includes(eisen.schritt));   // (hier ist der Wald schon gerodet)
// Eisenzeit im Schnelldurchlauf (Einzelheiten: siedlung-modi.mjs): Bohnerz erkundet, Bauten stehen, Eisenaxt, Pflugschar, Niederwald, Ziel-Leute
await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung;
  z.erkundet = [...new Set([...(z.erkundet || []), ...z.bohnerz])];
  const t = [...z.typ]; t[z.bohnerz[0]] = 'l'; z.typ = t.join(''); z.geb[z.bohnerz[0]] = 'grube';
  for (const g of ['koehler', 'rennofen', 'schmiede']){ const i = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i]); z.geb[i] = g; }
  z.eisenGesamt = A.werte.eisenZiel; z.axt = 4; z.upg = {...z.upg, schar:true, niederwald:true}; z.maxLeute = A.werte.ziel3; });
await page.waitForFunction(() => __erzweltSiedlung.aktuellerSchritt() === 'kap-eisen', null, {timeout:5000}).catch(async e => { console.log('DBG', await page.evaluate(() => JSON.stringify({s:__erzweltSiedlung.aktuellerSchritt(), geb:Object.values(S.siedlung.geb), b:S.siedlung.bohnerz}))); throw e; });
// Kapitel «Eisen»: in der Eisenzeit erzählt es der Schmied gratis
await page.locator('.sd-aufgabe [data-geschichte="eisen"]').click();
assert.equal(await page.locator('[data-gs-kaufen="eisen"]').count(), 0, 'Eisen-Kapitel ist in der Eisenzeit gratis');
await page.locator('[data-gs-antwort="eisen"][data-nr="1"]').click();
await page.locator('#lupe .xzu').click();

// Zeitsprung → Industrialisierung: Fragen, Code FB6RK, Arbeiterhäuser (15), Kirche als Dorfmitte, Erzgrube/Köhler/Ofen weg
await page.waitForFunction(() => __erzweltSiedlung.aktuellerSchritt() === 'fertig3');
await page.locator('.sd-aufgabe [data-sd-tun="zeitsprung"]').click();
await fragen(3);
assert.match(await page.locator('.sd-zeitsprung .sd-code-karte').textContent(), /FB6RK/);
await page.locator('[data-sd-tun="industrie-los"]').click();
const indus = await page.evaluate(() => { const z = S.siedlung, A = __erzweltSiedlung, h = Object.values(z.geb).filter(g => g === 'huette').length;
  return {epoche:z.epoche, schritt:A.aktuellerSchritt(), alt:(w => w.length > 0 && w.every(([k]) => A.still(+k) && !A.personal().besetzt.has(+k)))(Object.entries(z.geb).filter(([, g]) => ['grube', 'koehler', 'rennofen', 'handel'].includes(g))), bw:z.baumwolle, fr:z.franken,
    platz:+document.querySelector('[data-sd="leute"]').textContent.split('/')[1] === 3 + 15 * h, kirche:!!document.querySelector('.sd-geb-bild[data-bild="kirche"]'), pruef:A.pruefen(JSON.parse(JSON.stringify(z)))}; });
assert.deepEqual(indus, {epoche:4, schritt:'wasserrad', alt:true, bw:25, fr:20, platz:true, kirche:true, pruef:true});
// Industrialisierung im Schnelldurchlauf (Einzelheiten: siedlung-modi.mjs)
await page.evaluate(() => { const A = __erzweltSiedlung, z = S.siedlung;
  for (const g of ['wasserrad', 'spinnerei', 'kontor', 'bahnhof', 'dampf', 'schule']){ let i = [...A.erreicht()].find(i => 'lg'.includes(z.typ[i]) && !z.geb[i]);
    if (i === undefined){ i = [...Array(A.N).keys()].find(j => 'wd'.includes(z.typ[j]) && A.nachbarn(j).some(k => A.erreicht().has(k))); const t = [...z.typ]; t[i] = 'l'; z.typ = t.join(''); }
    z.geb[i] = g; }
  z.frankenGesamt = 40; z.maxLeute = A.werte.ziel4; });
await page.waitForFunction(() => __erzweltSiedlung.aktuellerSchritt() === 'fertig4');

// Zeitsprung → Gegenwart: Siedlung weg, Hauptspiel läuft, Tutorial bei Schritt 1
await page.locator('.sd-aufgabe [data-sd-tun="zeitsprung"]').click();
await fragen(3);
assert.deepEqual(await page.evaluate(() => S.siedlung.fragen), {1:[false, true, true], 2:[true, true, true], 3:[true, true, true], 4:[true, true, true]});
// Hortfund: übrige Barren werden in der Gegenwart zu Geld (je CHF 5000)
assert.match(await page.locator('.sd-startkapital').textContent(), /Hortfund \(4 Barren\).*20.000/s);
const kasseVor = await page.evaluate(() => S.kasse);
assert.match(await page.locator('.sd-zeitsprung .sd-code-karte').textContent(), /GW4XR/);
await page.locator('[data-sd-tun="gegenwart"]').click();
// Kein zweites Intro nach dem Zeitsprung (die Zeitsprung-Karte hat die Firma schon erklärt); es bleibt über «Intro erneut ansehen»
await page.waitForTimeout(800);
assert.equal(await page.evaluate(() => [document.getElementById('bilder-intro').open, META.bilderIntroGesehen]).then(x => x.join()), 'false,true');
assert.deepEqual(await page.evaluate(k => [S.siedlung.hort, S.siedlung.barren, S.kasse - k >= 19000], kasseVor), [4, 0, true]);
// Kapitel der Reihe nach: Gold ist offen (Eisen gelöst) und gratis (Matty 6.12.2026), Goldküste noch gesperrt
const kap = await page.evaluate(() => { const G = __erzweltGeschichte, k = S.kasse;
  const r = {gold:G.erreichbar('gold'), preis:G.preis('gold'), kueste:G.erreichbar('goldkueste')};
  G.kaufen('gold'); r.bezahlt = G.bezahlt('gold'); r.diff = Math.round(k - S.kasse); document.querySelector('#lupe .xzu')?.click(); return r; });
assert.deepEqual(kap, {gold:true, preis:null, kueste:false, bezahlt:true, diff:0}, 'Kapitel in der Gegenwart gratis');
// Zeit steht, solange die Expeditions-Karte auf die erste Wahl wartet; mit dem Schiff läuft sie
await page.waitForFunction(() => document.getElementById('siedlung').hidden && !document.querySelector('.expedition-karte')?.hidden && tempo === 0);
assert.equal(await page.evaluate(() => S.siedlung.fertig), true);
assert.equal(await page.evaluate(() => S.tutorial), 0);

// Epoche 3: Start in Europa, Rest unter Nebel; Expedition nach Afrika vor dem Tutorial
assert.deepEqual(await page.evaluate(() => S.nebel), {offen:['europa'], unterwegs:null});
await page.waitForFunction(() => !document.querySelector('.expedition-karte').hidden);
assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('quest')).visibility), 'hidden', 'Tutorial-Karte wartet');
const sichtbar = () => page.evaluate(() => [...document.querySelectorAll('#welt .pin')].filter(p => !p.classList.contains('im-nebel')).map(p => p.dataset.id).sort());
assert.deepEqual(await sichtbar(), ['deutschland', 'distomo', 'portugal', 'r_de', 'r_pori']);
const kasse = await page.evaluate(() => S.kasse);
// Freie Wahl: Afrika (Kupfer, Zinn) oder Südamerika (Kupfer, Zinn); Asien nur Zinn – günstigstes zuerst
assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.expedition-karte [data-nb-ziel]')].map(b => b.dataset.nbZiel)), ['afrika', 'suedamerika', 'asien']);
await page.locator('.expedition-karte [data-nb-ziel="afrika"]').click();
assert.match(await page.locator('.expedition-fenster .nb-sicht').textContent(), /1415.*«Entdeckung»/s);
await page.locator('.expedition-fenster [data-nb="los"]').click();
assert.equal(await page.evaluate(() => S.nebel.unterwegs.region), 'afrika');
await page.waitForFunction(() => tempo > 0);
assert.equal(await page.evaluate(() => S.kasse), kasse - 50000);
// Schiff fährt sichtbar, unterwegs werden Küsten aufgedeckt (nicht der ganze Kontinent)
await page.waitForSelector('#welt > .nb-schiff');
for (let i = 0; i < 3; i++) await page.evaluate(() => window.__erzweltTagTeile.nebel());
const fahrt = await page.evaluate(() => ({gesehen:S.nebel.gesehen.length, route:!!document.querySelector('.nebelebene .nb-route-weg'), pins:[...document.querySelectorAll('#welt .pin')].filter(p => !p.classList.contains('im-nebel')).length}));
assert.ok(fahrt.gesehen > 5 && fahrt.route, 'Küsten entlang der Route');
assert.equal(await page.evaluate(() => __erzweltNebel.pruefen(JSON.parse(JSON.stringify(S.nebel)))), true);
for (let i = 0; i < 2; i++) await page.evaluate(() => window.__erzweltTagTeile.nebel());
assert.deepEqual(await page.evaluate(() => [S.nebel.offen, S.nebel.unterwegs, !!document.querySelector('#welt > .nb-schiff')]), [['europa', 'afrika'], null, false]);
assert.equal(await page.evaluate(() => __erzweltNebel.pruefen({offen:['europa'], gesehen:[-1]})), false);
// Reisekosten nur nach Entfernung (kein Hochseefrachter mehr); in die Wolken tippen bietet die Reise dorthin an
assert.deepEqual(await page.evaluate(() => ['nordamerika', 'afrika', 'suedamerika', 'asien', 'australien'].map(__erzweltNebel.reiseKosten)), [35000, 50000, 50000, 80000, 90000]);
await page.evaluate(() => { S.kasse = 1000000; document.querySelector('.expedition-fenster').hidden = true; if (offenesBlatt) blattZu(); if (offeneLupe) lupeZu?.(); seiteWechseln?.('karte'); });
await page.waitForTimeout(400);
await page.evaluate(() => { const [lon, lat] = [-58, -30]; ansicht.z = 1; ansicht.x = sicht.clientWidth / 2 - (lon + 180) / 360 * KARTE_B; ansicht.y = sicht.clientHeight / 2 - (78 - lat) / 138 * KARTE_H; ansichtAnwenden(); });
await page.waitForTimeout(700);
const sa = await page.evaluate(() => { const q = document.getElementById('welt').getBoundingClientRect(), [lon, lat] = [-58, -30];
  return [q.left + (lon + 180) / 360 * q.width, q.top + (78 - lat) / 138 * q.height]; });
await page.mouse.click(sa[0], sa[1]);
assert.match(await page.locator('.expedition-fenster:not([hidden]) h2').textContent(), /Südamerika/);
const kasseH = await page.evaluate(() => S.kasse);
await page.locator('.expedition-fenster [data-nb="los"]').click();
assert.deepEqual(await page.evaluate(k => [k - S.kasse, S.nebel.unterwegs?.region], kasseH), [50000, 'suedamerika']);
assert.equal(await page.evaluate(() => __erzweltNebel.pruefen({offen:['europa'], hochsee:'ja'})), false);
await page.evaluate(() => { S.nebel.unterwegs = null; __erzweltNebel.zeichnen(); });
// Kapitel der Gegenwart hängen an Expeditionen: Goldküste nach Afrika, Potosí erst nach Südamerika
const kapReg = await page.evaluate(() => { const G = __erzweltGeschichte; S.geschichte.gold = 1;
  const r = {kueste:G.erreichbar('goldkueste')}; S.geschichte.goldkueste = 1;
  r.potosi = G.erreichbar('potosi'); r.suedamerika = G.regionOffen('potosi');
  G.kapitelZeigen('potosi'); r.knopf = !!document.querySelector('#lupe [data-gs-region="suedamerika"]'); document.querySelector('#lupe .xzu').click();
  delete S.geschichte.gold; delete S.geschichte.goldkueste; return r; });
assert.deepEqual(kapReg, {kueste:true, potosi:false, suedamerika:false, knopf:true});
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
assert.ok(await page.locator('#blattinhalt .nb-braucht [data-nb-expedition]').count() >= 1, 'Katalog: Knopf zur Expedition schon vor dem Bauen');
await page.evaluate(() => blattZu());

// «+CHF» über der Fabrik beim Verkauf
await page.evaluate(() => { S.engpassKarte = true;   // ohne Material ist das ein Engpass: die erste Engpass-Karte hier überspringen (engpass-karte.mjs)
  S.fabriken = [{produkt:'kabel', land:'deutschland', arbeiter:5, restbau:0, ausbau:0}]; S.ware = {kabel:50};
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
// Damals / heute: gleicher Ort, heutiges Dorf (Feuer → Kirche, Spinnerei → Museum)
await page.locator('.sd-aufgabe [data-sd-tun="heute"]').click();
await page.waitForFunction(() => document.querySelector('.sd-geb-bild[data-bild="kirche"]') && document.querySelector('.sd-geb-bild[data-bild="museum"]'));
assert.equal(await page.locator('.sd-geb-bild[data-bild="huette"], .sd-geb-bild[data-bild="blockhaus"], .sd-geb-bild[data-bild="keltenhaus"]').count(), 0);
assert.match(await page.locator('.sd-panel').textContent(), /Savognin/);
await page.locator('.sd-aufgabe [data-sd-tun="damals"]').click();
await page.waitForFunction(() => document.querySelector('.sd-geb-bild[data-bild="spinnerei"]'));   // damals = Industrialisierung
await page.locator('.sd-aufgabe [data-sd-tun="besuch-ende"]').click();
await page.waitForFunction(() => document.getElementById('siedlung').hidden);

// Zertifikat: Abschnitt Geschichte und Erkundung
const zert = await page.evaluate(() => __erzweltCertificate.report());
assert.equal(zert.siedlung.leute >= 3, true);
assert.deepEqual(zert.erkundet, ['Europa', 'Afrika']);
assert.equal(zert.kapitel.n, 3);
assert.deepEqual(zert.siedlung.fragen, [false, true, true, true, true, true, true, true, true, true, true, true]);
assert.deepEqual([zert.siedlung.upg, zert.siedlung.barren, zert.siedlung.eisen], [7, 6, 12], 'Eimer (Aufgabe «Verbessern») + Bogen, Hund, Rind, Pflug + Pflugschar, Niederwald; Eisen = Ziel 12');

assert.deepEqual(errors, []);
await browser.close();
console.log('PASS Siedlung: Start-Wahl, Nebel-Wand + Kundschafter, Fällen, Bauen, Prüfung, Schwierigkeit, Winter (Hütten heizen), Frühling (Wald wächst nach), Ötzi, Verbesserungen (Bogen, Hund), Stall, Rind + Pflug, Vorräte + Speicher, Pfahlbau, Abbauen, Barren + Kapitel-Kauf, Hortfund, Kapitel der Reihe nach + an Expeditionen, Fragen vor den Zeitsprüngen, Bach + Brücke + Haselnüsse, Bronzezeit (Mine, Ofen, Handel, Bronze 9:1), Bronze-/Eisen-Kapitel, Zeitsprung, Nebel + Expedition Afrika, Jäger/Wild + Jäger-Sicht, Expeditions-Hinweis, +CHF, Holzlager, Blockhäuser, Dorf besuchen damals/heute, Zertifikat');
