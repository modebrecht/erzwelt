// Matty, 9.12.2026:
// 1. Ziel an Tag 720 verfehlt → «Weiterspielen bis zum Ziel». Wird die Summe später erreicht: Feier, Medaille nach
//    Summe und der Tag im Zertifikat (S.ende.tag). Spielstand mit S.nachspiel und S.ende.tag übersteht die Prüfung.
// 2. Verbesserungen bringen auf Einfach und Mittel sicher Geld: Verkaufspreis + (im Verhältnis zum Preis, zählt
//    zusammen), Produktions-Verbesserungen zusätzlich Kundschaft. Schwer bleibt ohne.
// 3. Hilfe-Runde auf Einfach nimmt die Verbesserungen mit; sie zählen dort nicht als neue Investition.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

const url = process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html';
const ls = JSON.parse(await readFile(new URL('../zustaende/firma-engpass.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ headless:true });
try {
  const page = await browser.newPage({ viewport:{ width:1280, height:720 }, acceptDownloads:true });
  const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
  const laden = async () => {
    await page.goto(url);
    await page.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
    await page.reload();
    await page.locator('#spielmenue-weiter').click();
    await page.evaluate(() => {
      tempoSetzen(0); S.engpassKarte = true; ereignisPruefen = () => {};
      window.__setze = X => { S.eingenommen += X - zielWert(); return zielWert(); };
    });
  };

  // ---- 1. Weiterspielen bis zum Ziel ----
  await laden();
  const verfehlt = await page.evaluate(() => { S.tag = etappenEnde() + 1; __setze(1000000); S.ruf = 70; rundeBeenden('etappe');
    return { titel:document.querySelector('#d-titel').textContent, knoepfe:[...document.querySelectorAll('#d-wahlen .wahl b')].map(b => b.textContent),
      konfetti:document.querySelectorAll('#d-text .feier i').length }; });
  assert.equal(verfehlt.titel, 'Etappenziel verfehlt');
  assert.equal(verfehlt.knoepfe[0], 'Weiterspielen bis zum Ziel');
  await page.locator('#d-wahlen .wahl').first().click();
  const laeuft = await page.evaluate(() => { const r = { ende:S.ende, nachspiel:S.nachspiel, tag:S.tag };
    tagVor(); tagVor();   // Ziel noch nicht erreicht: die Etappe läuft weiter
    seiteWechseln('ziel'); r.zeile = [...document.querySelectorAll('#seite .zeile')].map(z => z.textContent).find(t => /Nächste Abrechnung/.test(t)) || '';
    r.prognose = document.querySelector('#seite .ziel-prognose')?.textContent || '';
    r.nachZweiTagen = { ende:S.ende, nachspiel:!!S.nachspiel, modal:modalOffen }; seiteWechseln('karte'); return r; });
  assert.equal(laeuft.ende, null);
  assert.deepEqual(laeuft.nachspiel, { seit:laeuft.tag });
  assert.deepEqual(laeuft.nachZweiTagen, { ende:null, nachspiel:true, modal:false });
  assert.match(laeuft.zeile, /sobald du CHF\s?1.500.000 erreichst/);
  assert.doesNotMatch(laeuft.prognose, /am Ende/, 'kein festes Ende beim Weiterspielen');
  // Spielstand mit laufendem Nachspiel
  assert.deepEqual(await page.evaluate(() => spielstandZustand(JSON.parse(JSON.stringify(S))).nachspiel), { seit:laeuft.tag });
  // Später: 6.2 Mio und Ruf 70 → Silber (ab 5 Mio), mit Tag
  const erreicht = await page.evaluate(() => { __setze(6200000); S.ruf = 70; const tag = S.tag; tagVor();
    return { tag, ende:S.ende, nachspiel:S.nachspiel, titel:document.querySelector('#d-titel').textContent, text:document.querySelector('#d-text').textContent,
      konfetti:document.querySelectorAll('#d-text .abschluss-medaille.feiert .feier i').length,
      knoepfe:[...document.querySelectorAll('#d-wahlen .wahl b')].map(b => b.textContent) }; });
  assert.equal(erreicht.ende.grund, 'nachspiel');
  assert.equal(erreicht.ende.geschafft, true);
  assert.equal(erreicht.ende.medaille, 'silber');
  assert.equal(erreicht.ende.tag, erreicht.tag + 1);
  assert.equal(erreicht.nachspiel, null);
  assert.equal(erreicht.titel, 'Etappenziel erreicht: Silber');
  assert.match(erreicht.text, new RegExp(`Ziel erreicht an Tag ${erreicht.ende.tag} – nach ${erreicht.ende.tag} statt 720 Tagen`));
  assert.ok(!erreicht.knoepfe.includes('Weiterspielen bis zum Ziel'));
  assert.equal(erreicht.konfetti, 24, 'Feier: Konfetti um die Medaille');
  assert.equal(verfehlt.konfetti, 0, 'keine Feier ohne Ziel');
  // Spielstand: grund «nachspiel» und Tag bleiben erhalten
  assert.deepEqual(await page.evaluate(() => { const e = spielstandZustand(JSON.parse(JSON.stringify(S))).ende; return [e.grund, e.tag, e.medaille]; }),
    ['nachspiel', erreicht.ende.tag, 'silber']);
  // Zertifikat: PDF mit «Ziel erreicht an Tag …» unter der Medaille
  await page.evaluate(() => { modalOffen = false; document.getElementById('schleier').hidden = true; seiteWechseln('ziel');
    const alt = textVon; window.__schluessel = []; textVon = (k, w) => { __schluessel.push(k); return alt(k, w); }; });
  await page.locator('#zertifikat-name').fill('Lena');
  const [pdf] = await Promise.all([page.waitForEvent('download'), page.locator('#erzwelt-zertifikat-form').evaluate(f => f.requestSubmit())]);
  assert.match(pdf.suggestedFilename(), /^Erzwelt_Abschluss_Lena_Tag\d+\.pdf$/);
  assert.ok(await page.evaluate(() => __schluessel.includes('nachspiel.zertifikat')), 'Zertifikat nennt den Tag');
  // Nächste Etappe beginnt am Tag nach dem Nachspiel und dauert wieder 720 Tage
  assert.equal(await page.evaluate(() => { etappeWeiter(0); return etappenEnde() - S.tag; }), 719);

  // ---- 2. Verbesserungen bringen sicher Geld (Einfach, Mittel), Schwer ohne ----
  // Variante B (Matty, 9.12.2026): fester Betrag pro Monat = Normalpreis / 6 (Einfach) bzw. / 12 (Mittel)
  await laden();
  const wirkung = await page.evaluate(() => {
    const r = {}, mult = () => ['warenpreis', 'nachfrage', 'verkaufskraft'].map(a => +perkMult(a).toFixed(3));
    for (const st of ['einfach', 'mittel', 'schwer']){
      S.schwierigkeit = st; S.perks = {};
      r[st] = { ohne:mult(), summeOhne:perkSicherSumme() };
      S.perks = { fab1:true, ruf2:true }; r[st].mit = mult(); r[st].summe = perkSicherSumme();
      r[st].fab1 = perkWirkung(PERK_INDEX.fab1.perk); r[st].leute1 = perkWirkung(PERK_INDEX.leute1.perk);
    }
    return r; });
  // Einfach: fab1 100'000/6 = 16'700, ruf2 330'000/6 = 55'000 pro Monat; fab1 dazu 12 % mehr Kundschaft, Preis bleibt
  assert.deepEqual([wirkung.einfach.ohne, wirkung.einfach.summeOhne], [[1, 1, 1], 0]);
  assert.deepEqual(wirkung.einfach.mit, [1, +(1.12 * 1.10).toFixed(3), 1.12]);
  assert.equal(wirkung.einfach.summe, 16700 + 55000);
  assert.deepEqual(wirkung.einfach.fab1.slice(0, 2), ['Fabriken +12 % Stück pro Tag', 'Kundschaft +12 %']);
  assert.match(wirkung.einfach.fab1[2], /^\+CHF\s?16.700 pro Monat$/);
  assert.match(wirkung.einfach.leute1.at(-1), /^\+CHF\s?13.300 pro Monat$/);
  // Mittel: halb so viel (Preis in etwa 12 statt 6 Monaten zurück)
  assert.equal(wirkung.mittel.summe, 8300 + 27500);
  assert.match(wirkung.mittel.fab1.at(-1), /^\+CHF\s?8.300 pro Monat$/);
  // Schwer: nur die festen Wirkungen
  assert.deepEqual([wirkung.schwer.mit, wirkung.schwer.summe], [[1, 1.1, 1], 0]);
  assert.deepEqual(wirkung.schwer.fab1, ['Fabriken +12 % Stück pro Tag']);
  // Der Betrag kommt jeden Tag zu 1/30 in die Kasse und zählt als Einnahme (gleicher Tag, gleicher Zufall, mit/ohne)
  const proTag = await page.evaluate(() => {
    S.schwierigkeit = 'einfach'; S.perks = {}; const snap = JSON.stringify(S), zufall = Math.random;
    const lauf = perks => { for (const k of Object.keys(S)) delete S[k]; Object.assign(S, JSON.parse(snap)); S.perks = perks;
      let a = 1; Math.random = () => (a = (a * 16807) % 2147483647) / 2147483647; const e0 = S.eingenommen, k0 = S.kasse; tagVor(); return [S.eingenommen - e0, S.kasse - k0]; };
    const ohne = lauf({}), mit = lauf({fab1:true}); Math.random = zufall; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, JSON.parse(snap));
    return [+(mit[0] - ohne[0]).toFixed(2), +(mit[1] - ohne[1]).toFixed(2)]; });
  assert.ok(Math.abs(proTag[0] - 16700 / 30) < 60 && Math.abs(proTag[1] - 16700 / 30) < 60, 'pro Tag etwa 1/30 von 16\'700: ' + proTag);
  // Im Wissensfeld steht der Betrag, und «Bringt jetzt …» rechnet ihn mit
  const feld = await page.evaluate(() => { S.schwierigkeit = 'einfach'; S.perks = {}; seiteWechseln('wissen'); lupeFuellen('fabrik');
    const t = document.querySelector('#lupe').textContent; return { betrag:/\+CHF\s?16.700 pro Monat/.test(t), kundschaft:/Kundschaft \+12 %/.test(t),
      jetzt:window.__erzweltPerkJetzt.wirkungJetzt(PERK_INDEX.leute1.perk).text }; });
  assert.ok(feld.betrag && feld.kundschaft, 'Wissensfeld zeigt Betrag und Kundschaft');
  assert.match(feld.jetzt, /^(Bringt jetzt etwa \+CHF\s?1\d.\d00 pro Monat|Nach etwa (\d+ Monaten|einem Monat) bezahlt)/, 'leute1: mindestens die 13\'300: ' + feld.jetzt);

  // ---- 3. Hilfe-Runde nimmt die Verbesserungen mit ----
  await laden();
  const runde = await page.evaluate(async () => {
    S.perks = { fab1:true, markt1:true }; const wert = perkKosten(PERK_INDEX.fab1.perk) + perkKosten(PERK_INDEX.markt1.perk);
    window.__erzweltSpielstaende.neueRundeEinfach(40);
    await new Promise(r => setTimeout(r, 300));
    return { wert, perks:S.perks, tag:S.tag, bonus:S.verkaufsBonus, start:S.investStartWert, invest:etappenInvestitionen(), stufe:S.schwierigkeit,
      notiz:S.log.map(l => l.text).find(t => /Verbesserungen/.test(t)) || '' }; });
  assert.deepEqual(runde.perks, { fab1:true, markt1:true });
  assert.equal(runde.stufe, 'einfach'); assert.equal(runde.bonus, 40);
  assert.equal(runde.start, runde.wert);
  assert.equal(runde.invest, 0, 'mitgenommene Verbesserungen zählen nicht als neue Investition');
  assert.match(runde.notiz, /2 Verbesserungen/);
  // ---- 4. Kompakt fürs Handy (Matty, 9.12.2026): Abschluss passt auf 360 × 740, Knopf «Finanzieren» in einer Zeile ----
  await page.setViewportSize({ width:360, height:740 });
  await laden();
  const handy = await page.evaluate(() => { S.tag = etappenEnde() + 1; __setze(1100000); S.ruf = 70; rundeBeenden('etappe');
    const d = document.querySelector('#schleier .dialog'), r = {passt:d.scrollHeight <= d.clientHeight + 1, hoehe:d.scrollHeight,
      reihen:[...document.querySelectorAll('#d-wahlen .wahl-reihe')].map(x => x.querySelectorAll('.wahl').length),
      erste:[document.querySelector('#d-wahlen .wahl').className, ...[...document.querySelectorAll('#d-wahlen .wahl b')].slice(0, 2).map(b => b.textContent)],
      etappe2:[...document.querySelectorAll('#d-wahlen .wahl b')].some(b => /Etappe 2/.test(b.textContent))};
    modalOffen = false; document.getElementById('schleier').hidden = true; S.ende = null;
    S.perks = {}; S.kasse = 900000; S.wissenQuiz = {...(S.wissenQuiz || {}), fabrik:1}; seiteWechseln('wissen'); lupeFuellen('fabrik');
    const k = document.querySelector('#lupe [data-tun="perk"]'), karte = k.closest('.perkkarte');
    r.knopf = [k.scrollWidth <= k.clientWidth, k.getBoundingClientRect().height < 60, k.textContent.trim()];
    r.ohneVoraussetzung = !karte.querySelector('.didaktik-praxis'); return r; });
  assert.ok(handy.passt, 'Etappenziel verfehlt passt ohne Scrollen auf 360 × 740: ' + handy.hoehe);
  assert.deepEqual(handy.reihen, [3], '+20 | +40 | +60 in einer Reihe');
  assert.deepEqual(handy.erste, ['wahl haupt', 'Weiterspielen bis zum Ziel', 'PDF-Abschluss'], 'Weiterspielen golden und zuerst, dann PDF');
  assert.ok(!handy.etappe2, 'kein «Etappe 2 starten» nach verfehltem Ziel');
  assert.deepEqual(handy.knopf.slice(0, 2), [true, true], 'Finanzieren in einer Zeile: ' + handy.knopf[2]);
  assert.ok(handy.ohneVoraussetzung, 'erfüllte Voraussetzung wird nicht mehr angezeigt');
  assert.deepEqual(fehler, []);
  console.log('PASS Nachspiel: Weiterspielen bis zum Ziel, Feier mit Tag und Zertifikat; sichere Verbesserungen (Einfach/Mittel); Hilfe-Runde mit Verbesserungen; Abschluss und Verbesserung kompakt fürs Handy');
} finally { await browser.close(); }
