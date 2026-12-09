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
  // Später: 3.2 Mio und Ruf 70 → Silber, mit Tag
  const erreicht = await page.evaluate(() => { __setze(3200000); S.ruf = 70; const tag = S.tag; tagVor();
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
  await laden();
  const wirkung = await page.evaluate(() => {
    const r = {}, mult = () => ['warenpreis', 'nachfrage', 'verkaufskraft'].map(a => +perkMult(a).toFixed(3));
    for (const st of ['einfach', 'mittel', 'schwer']){
      S.schwierigkeit = st; S.perks = {};
      r[st] = { ohne:mult() };
      S.perks = { fab1:true, ruf2:true }; r[st].mit = mult();
      r[st].fab1 = perkWirkung(PERK_INDEX.fab1.perk); r[st].leute1 = perkWirkung(PERK_INDEX.leute1.perk);
    }
    return r; });
  // Einfach: fab1 (100'000) +5 %, ruf2 (330'000) +14 % (aufgerundet) → Preis +19 %; fab1 bringt 12 % mehr Kundschaft
  assert.deepEqual(wirkung.einfach.ohne, [1, 1, 1]);
  assert.deepEqual(wirkung.einfach.mit, [1.19, +(1.12 * 1.10).toFixed(3), 1.12]);
  assert.deepEqual(wirkung.einfach.fab1, ['Fabriken +12 % Stück pro Tag', 'Kundschaft +12 %', 'Verkaufspreis +5 %']);
  assert.deepEqual(wirkung.einfach.leute1.slice(-1), ['Verkaufspreis +4 %']);
  // Mittel: halb so viel (Preis in etwa 12 statt 6 Monaten zurück)
  assert.deepEqual(wirkung.mittel.mit, [1.10, +(1.12 * 1.10).toFixed(3), 1.12]);
  assert.deepEqual(wirkung.mittel.fab1.slice(-1), ['Verkaufspreis +3 %']);
  // Schwer: nur die festen Wirkungen
  assert.deepEqual(wirkung.schwer.mit, [1, 1.1, 1]);
  assert.deepEqual(wirkung.schwer.fab1, ['Fabriken +12 % Stück pro Tag']);
  // Im Wissensfeld steht die sichere Wirkung, und «Bringt dir jetzt …» rechnet sie mit
  const feld = await page.evaluate(() => { S.schwierigkeit = 'einfach'; S.perks = {}; seiteWechseln('wissen'); lupeFuellen('fabrik');
    const t = document.querySelector('#lupe').textContent; return { preis:/Verkaufspreis \+5 %/.test(t), kundschaft:/Kundschaft \+12 %/.test(t),
      jetzt:window.__erzweltPerkJetzt.wirkungJetzt(PERK_INDEX.leute1.perk).text }; });
  assert.ok(feld.preis && feld.kundschaft, 'Wissensfeld zeigt Preis und Kundschaft');
  assert.doesNotMatch(feld.jetzt, /kaum etwas|kein Geld/i);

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
      reihen:[...document.querySelectorAll('#d-wahlen .wahl-reihe')].map(x => x.querySelectorAll('.wahl').length)};
    modalOffen = false; document.getElementById('schleier').hidden = true; S.ende = null;
    S.perks = {}; S.kasse = 900000; S.wissenQuiz = {...(S.wissenQuiz || {}), fabrik:1}; seiteWechseln('wissen'); lupeFuellen('fabrik');
    const k = document.querySelector('#lupe [data-tun="perk"]'), karte = k.closest('.perkkarte');
    r.knopf = [k.scrollWidth <= k.clientWidth, k.getBoundingClientRect().height < 60, k.textContent.trim()];
    r.ohneVoraussetzung = !karte.querySelector('.didaktik-praxis'); return r; });
  assert.ok(handy.passt, 'Etappenziel verfehlt passt ohne Scrollen auf 360 × 740: ' + handy.hoehe);
  assert.deepEqual(handy.reihen, [2, 3], 'PDF | Etappe 2 und +20 | +40 | +60 je in einer Reihe');
  assert.deepEqual(handy.knopf.slice(0, 2), [true, true], 'Finanzieren in einer Zeile: ' + handy.knopf[2]);
  assert.ok(handy.ohneVoraussetzung, 'erfüllte Voraussetzung wird nicht mehr angezeigt');
  assert.deepEqual(fehler, []);
  console.log('PASS Nachspiel: Weiterspielen bis zum Ziel, Feier mit Tag und Zertifikat; sichere Verbesserungen (Einfach/Mittel); Hilfe-Runde mit Verbesserungen; Abschluss und Verbesserung kompakt fürs Handy');
} finally { await browser.close(); }
