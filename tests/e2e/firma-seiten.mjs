// Firma-Seiten und Kartenknöpfe (Matty, 8.12.2026):
// - Handy: rechts nur noch «!» und «Ansicht» (Zoomen mit zwei Fingern), Kartennamen im Fenster «Ansicht»,
//   «Ziel zeigen» rückt den Ort links neben die Knöpfe.
// - PC 1280×720: Markt, Team, Ziel zweispaltig, Wissen im Raster, Tipp neben dem Titel.
// - Markt als Stand (Kisten = Lager / 10, Figuren, Münzen fliegen zur Kasse), Ziel als Medaillen-Weg.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

const url = process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html';
const ls = JSON.parse(await readFile(new URL('../zustaende/firma-engpass.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ headless:true });
const laden = async page => {
  await page.goto(url);
  await page.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
  await page.reload();
  await page.locator('#spielmenue-weiter').click();
  await page.evaluate(() => { tempoSetzen(0); S.engpassKarte = true; seiteWechseln('karte'); zeichnen(); });
};
try {
  // ---------- Handy ----------
  const handy = await browser.newPage({ viewport:{ width:360, height:780 }, isMobile:true, hasTouch:true });
  const fehlerH = []; handy.on('pageerror', e => fehlerH.push(String(e)));
  await laden(handy);
  const knoepfe = await handy.evaluate(() => [...document.querySelectorAll('#zoom > button')].filter(b => b.offsetParent).map(b => b.id || b.className || b.dataset.zoom));
  assert.equal(knoepfe.length, 2, 'Handy: nur «!» und «Ansicht» – ' + knoepfe);
  assert.ok(knoepfe.includes('filterknopf') && !knoepfe.includes('kartennamen-knopf'), String(knoepfe));
  await handy.locator('#filterknopf').click();
  const namen = handy.locator('#ebenen #kartennamen-knopf');
  assert.equal(await namen.isVisible(), true, 'Kartennamen im Fenster «Ansicht»');
  await namen.click();
  assert.equal(await namen.getAttribute('aria-pressed'), 'true');
  assert.equal(await handy.evaluate(() => document.body.classList.contains('filter-offen')), true, 'Fenster bleibt offen');
  const fokus = await handy.evaluate(() => { zeigeAuf('katanga', 1.6); const [mx] = px('katanga');
    return { x:ansicht.x + mx * ansicht.z, knoepfe:document.getElementById('zoom').getBoundingClientRect().left }; });
  assert.ok(fokus.x < fokus.knoepfe - 100, 'Ziel zeigen: Ort links der Knöpfe ' + JSON.stringify(fokus));
  assert.deepEqual(fehlerH, []);
  await handy.close();

  // ---------- PC ----------
  const pc = await browser.newPage({ viewport:{ width:1280, height:720 } });
  const fehler = []; pc.on('pageerror', e => fehler.push(String(e)));
  await laden(pc);
  assert.equal(await pc.evaluate(() => [...document.querySelectorAll('#zoom [data-zoom]')].filter(b => b.offsetParent).length), 2, 'PC: +/− bleiben');
  for (const s of ['markt', 'team', 'ziel']){
    const r = await pc.evaluate(s => { seiteWechseln(s); const sp = [...document.querySelectorAll('#seite > .seiten-spalten > .spalte')];
      return { zwei:document.getElementById('seite').classList.contains('zweispaltig'), spalten:sp.map(x => x.children.length) }; }, s);
    assert.equal(r.zwei, true, s);
    assert.equal(r.spalten.length, 2, s + ': zwei Spalten');
    assert.ok(r.spalten.every(n => n > 0), s + ': beide Spalten gefüllt ' + r.spalten);
  }
  // Tipp neben dem Titel, nicht darüber
  const kopf = await pc.evaluate(() => { seiteWechseln('ziel'); const q = document.getElementById('quest').getBoundingClientRect(), h = document.querySelector('#seite h1').getBoundingClientRect();
    return { qLinks:q.left, hRechts:h.right, qOben:q.top, hOben:h.top }; });
  assert.ok(kopf.qLinks >= kopf.hRechts - 1 && Math.abs(kopf.qOben - kopf.hOben) < 40, 'Tipp neben dem Titel ' + JSON.stringify(kopf));
  // Wissen: Felder im Raster
  assert.equal(await pc.evaluate(() => { seiteWechseln('wissen'); const k = [...document.querySelectorAll('#seite .segkarte')]; return k.length > 1 && k[0].getBoundingClientRect().top === k[1].getBoundingClientRect().top; }), true, 'Wissen: zwei Felder nebeneinander');
  // Markt als Stand: 85 Stück = 9 Kisten; Münzen fliegen beim Verkauf
  const stand = await pc.evaluate(() => { S.ware[Object.keys(PRODUKT)[0]] = 0; for (const p in S.ware) S.ware[p] = 0; S.ware[Object.keys(PRODUKT)[0]] = 85; seitenStand = ''; seiteWechseln('markt');
    return { kisten:document.querySelectorAll('.markt-stand .ms-kisten i').length, figuren:document.querySelectorAll('.markt-stand .ms-leute svg').length, v:S.verkaeufer }; });
  assert.equal(stand.kisten, 9);
  assert.equal(stand.figuren, Math.min(6, stand.v));
  assert.ok(await pc.evaluate(() => { window.__erzweltMarktStand.muenzen(50000); return document.querySelectorAll('.ms-flug').length > 0; }), 'Münzen fliegen');
  // Ziel als Medaillen-Weg mit blasser Figur fürs Tempo
  // Gutes Tempo (400'000 im Monat), damit die blasse Figur auch mit Gold ab 15 Mio sichtbar weiter vorne steht (9.12.2026)
  const weg = await pc.evaluate(() => { S.monatsBilanz = {...(S.monatsBilanz || {}), letzt:400000}; seitenStand = ''; seiteWechseln('ziel'); return { stationen:document.querySelectorAll('.medaillen-weg .station').length, du:!!document.querySelector('.medaillen-weg .weg-figur.du'), geist:!!document.querySelector('.medaillen-weg .weg-figur.geist') }; });
  assert.deepEqual(weg, { stationen:3, du:true, geist:true });
  // Karte am PC: Aufgabe in der Kopfzeile, kein sichtbarer Ort darunter (Talnach, Pori lagen darunter)
  await pc.evaluate(() => { seiteWechseln('karte'); zeichnen(); ansichtAnwenden(); });
  await pc.waitForTimeout(400);   // Transform wird im nächsten Bild gesetzt (module/karte.js)
  const karte = await pc.evaluate(() => {
    const q = document.getElementById('quest').getBoundingClientRect();
    const unter = [...document.querySelectorAll('#welt .pin:not(.im-nebel)')].filter(p => { const r = p.getBoundingClientRect(); return r.width && r.right > q.left && r.left < q.right && r.bottom > q.top && r.top < q.bottom; }).map(p => p.dataset.id);
    return { oben:document.getElementById('spiel').classList.contains('aufgabe-oben'), questOben:Math.round(q.top), unter }; });
  assert.equal(karte.oben, true, 'Aufgabe in der Kopfzeile');
  assert.ok(karte.questOben < 20, 'Aufgabe oben ' + karte.questOben);
  assert.deepEqual(karte.unter, [], 'kein Ort unter der Aufgabe');
  // Team als Stellenbrett: eine Zeile pro Station, − nimmt eine Person weg
  const brett = await pc.evaluate(() => { seiteWechseln('team');
    const zeilen = document.querySelectorAll('#team-einsaetze .brett-zeile:not(.ohne)').length;
    const soll = Object.keys(S.minen).length + Object.keys(S.raff).length + S.fabriken.length + 1;
    const vorher = S.minen.katanga.arbeiter;
    document.querySelector('#team-einsaetze .brett-schritt[data-tun="crew"][data-id="katanga"][data-n="-1"]').click();
    const plaetze = document.querySelectorAll('#team-einsaetze .brett-zeile')[0].querySelectorAll('.brett-plaetze i').length;
    return { zeilen, soll, vorher, nachher:S.minen.katanga.arbeiter, ohne:document.querySelectorAll('#team-einsaetze .brett-zeile.ohne').length, plaetze }; });
  assert.equal(brett.zeilen, brett.soll, 'Brett: alle Stationen');
  assert.equal(brett.nachher, brett.vorher - 1, 'Brett: − nimmt eine Person weg');
  assert.equal(brett.ohne, 1, 'Brett: Zeile «Ohne Aufgabe»');
  assert.equal(brett.plaetze, 70, 'Katanga: 70 Plätze');
  // Wissen als Weg: 8 Felder, Schloss nur wo die Frage offen ist
  const weg2 = await pc.evaluate(() => { (S.wissenQuiz ||= {}).kette = 1; seitenStand = ''; seiteWechseln('wissen');
    return { stopps:document.querySelectorAll('.wissen-weg .ww-stopp').length, schloesser:document.querySelectorAll('.wissen-weg .ww-schloss').length,
      offen:WISSEN.filter(s => !perkFrei(s.id)).length, kette:!!document.querySelector('.ww-stopp[data-s="kette"] .ww-schloss') }; });
  assert.equal(weg2.stopps, 8);
  assert.equal(weg2.schloesser, weg2.offen);
  assert.equal(weg2.kette, false, 'Lieferkette: Frage gelöst, kein Schloss');
  // Tiere als Stickeralbum: eine Seite pro Erdteil, leere Plätze nummeriert
  const album = await pc.evaluate(() => { seitenStand = ''; seiteFuellen('wissen'); document.querySelector('.pe-reiterleiste button:nth-child(3)')?.click();
    return { seiten:document.querySelectorAll('.tieralbum .album-seite').length, nummern:document.querySelectorAll('.tieralbum .tier-karte:not(.gefunden) b').length,
      leer:document.querySelectorAll('.tieralbum .tier-karte:not(.gefunden)').length }; });
  assert.ok(album.seiten >= 5, 'Albumseiten ' + album.seiten);
  assert.equal(album.nummern, album.leer, 'leere Plätze mit Nummer');
  // Wiederholte Ereignisse: 1. Mal ganz, 2. Mal kurz, ab 3. Mal leise
  const ev = await pc.evaluate(() => { const r = Math.random; Math.random = () => 0; const arten = [], texte = [];
    // nur die Regenzeit im Kongo darf kommen (Katanga und Bisie liegen im Kongo)
    const gewichte = EREIGNISSE.map(e => e.gewicht); EREIGNISSE.forEach(e => { e.gewicht = e.id === 'regenzeit' ? 8 : -1; });
    for (let i = 0; i < 3; i++){ S.tag = 300 + i * 3; S.erledigt.cool_regenzeit = 0; const n = S.log.length;
      ereignisPruefen(); const neu = S.log.find(e => /Regenzeit/.test(e.text)); arten.push(neu?.art); texte.push(neu?.text || ''); S.log = S.log.filter(e => e !== neu); }
    EREIGNISSE.forEach((e, i) => { e.gewicht = gewichte[i]; }); Math.random = r; return { arten, texte }; });
  assert.ok(!/^Wieder/.test(ev.texte[0]) && /^Wieder/.test(ev.texte[1]), 'Ereignis: zweites Mal kurz ' + ev.texte.join(' | '));
  assert.ok(ev.texte[1].length < ev.texte[0].length || !/\.\s/.test(ev.texte[0]), 'kürzer');
  assert.ok(!/leise/.test(ev.arten[1]) && /leise/.test(ev.arten[2]), 'ab dem dritten Mal leise ' + ev.arten);
  // Minus-Falle: der Hinweis sagt, wie viele Leute umsetzen
  const hinweis = await pc.evaluate(() => { S.kasse = -5000; S.arbeiterGesamt -= Math.max(0, freieArbeiter()); const e = window.__erzweltEngpass?.engpass?.(); return e ? { text:e.text, k:e.umsetzenAnzahl } : null; });
  assert.ok(hinweis?.k > 0, 'Minus-Falle: Umsetzen-Hinweis ' + JSON.stringify(hinweis));
  assert.match(hinweis.text, new RegExp('Nimm ' + hinweis.k + ' Leute'), 'Hinweis nennt Anzahl');
  console.log('Minus-Falle:', hinweis?.text || '(kein Umsetzen-Hinweis in diesem Zustand)');
  // Schmales Fenster: wieder eine Spalte
  await pc.setViewportSize({ width:1000, height:720 });
  await pc.waitForTimeout(300);
  assert.equal(await pc.evaluate(() => document.querySelectorAll('#seite .seiten-spalten').length), 0, '1000 px: eine Spalte');
  assert.deepEqual(fehler, []);
  console.log('PASS firma-seiten: Handy 2 Knöpfe, Namen im Fenster, Fokus frei; PC zwei Spalten, Tipp im Kopf, Stand, Medaillen-Weg, Stellenbrett, Wissens-Weg, Album, Ereignisse, Karte ohne verdeckte Orte');
} finally {
  await browser.close();
}
