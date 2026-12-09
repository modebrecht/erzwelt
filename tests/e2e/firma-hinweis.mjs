// Hinweis in der Aufgabenkarte nach dem Tutorial: Läuft das Ladekabel so schnell, wie gekauft wird, kommt
// «Wachsen mit einem neuen Produkt», auch auf Einfach. «Rohstoffbestand ist hoch» nur, wenn mehr Material mehr verkauft.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({viewport:{width:1280, height:720}});
const errors = [];
page.on('pageerror', e => errors.push(e.message));
try {
  await page.goto('http://127.0.0.1:4173/index.html');
  await page.locator('#spielmenue-neu').click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  await page.locator('.sd-code input').fill('GW4XR');
  await page.locator('.sd-code-einloesen').click();
  await page.locator('#d-wahlen').getByRole('button', {name:/^Einfach/}).click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.evaluate(() => { delete S.nebel; window.__erzweltNebel?.zeichnen(); });   // ohne Nebel: dieser Test prüft etwas anderes (Code-Start hat seit 6.12.2026 Nebel)
  await page.evaluate(() => tempoSetzen(0));
  const hinweis = prodHeute => page.evaluate(n => {
    Object.assign(S, {schwierigkeit:'einfach', tag:200, kasse:900000, ruf:70});
    S.minen = {katanga:{arbeiter:40, stufe:1, zufriedenheit:60, stillBis:0, malus:1, malusBis:0, ausbau:0},
      boke:{arbeiter:13, stufe:1, zufriedenheit:60, stillBis:0, malus:1, malusBis:0, ausbau:0},
      bisie:{arbeiter:40, stufe:1, zufriedenheit:60, stillBis:0, malus:1, malusBis:0, ausbau:0}};
    S.raff = {r_pori:{arbeiter:13, ausbau:0}};
    S.fabriken = [{produkt:'kabel', land:'deutschland', arbeiter:12, restbau:0}];
    S.erz = {kupfer:5000, alu:5000, zinn:5000}; S.mat = {kupfer:100, alu:100, zinn:100};
    window.fabrikProduktion = () => n; window.nachfrage = () => 39;
    window.__erzweltEngpass.engpass = () => null;
    return window.__erzweltWissenTeile.hinweis()[0];
  }, prodHeute);
  assert.equal(await hinweis(38), 'Wachsen mit einem neuen Produkt', 'Fabrik macht so viel, wie gekauft wird');
  assert.equal(await hinweis(12), 'Rohstoffbestand ist hoch', 'Fabrik bleibt unter der Nachfrage: mehr Material hilft');
  // Fabrik macht mehr, als gekauft wird, Verkauf schafft die Nachfrage schon: weniger Leute in die Fabrik statt mehr Verkauf
  const ware = await page.evaluate(() => { window.fabrikProduktion = () => 43; window.nachfrage = () => 39; S.erz = {kupfer:0, alu:0, zinn:0};
    S.ware = {kabel:1100}; S.verkaeufer = 8; return window.__erzweltWissenTeile.hinweis(); });
  assert.equal(ware[0], 'Warenbestand ist hoch');
  assert.match(ware[1], /nur 39 Stück.*macht 43.*weniger Leute in die Fabrik/);
  const wenigVerkauf = await page.evaluate(() => { S.verkaeufer = 1; return window.__erzweltWissenTeile.hinweis()[1]; });
  assert.match(wenigVerkauf, /mehr Leute in den Verkauf/, 'Zu wenig Verkauf: mehr Verkaufspersonal');
  // Quiz beim ersten Versuch richtig: Rabatt Einfach 70 %, Mittel und Schwer 50 % (Matty, 6./7.12.2026)
  const rabatt = await page.evaluate(() => { S.wissenQuiz = {kette:1}; const p = PERK_INDEX.kette1.perk, voll = p.kosten, r = {};
    for (const st of ['einfach', 'mittel', 'schwer']){ S.schwierigkeit = st; r[st] = perkKosten(p) / voll; }
    S.schwierigkeit = 'einfach'; S.tutorial = TUTORIAL.length; seiteWechseln('wissen'); lupeFuellen('kette');
    return {r, text:document.querySelector('#lupeinhalt')?.textContent || ''}; });
  assert.deepEqual(rabatt.r, {einfach:0.3, mittel:0.5, schwer:0.5});
  assert.match(rabatt.text, /70 %/, 'Rabatt im Feld angeschrieben: ' + rabatt.text.slice(0, 300));
  // Was bringt die Verbesserung jetzt? (Matty 6.12.2026) Fabrik macht 38, gekauft 39, Verkauf schafft 40
  // Seit 9.12.2026 bringt auf Einfach und Mittel jede Verbesserung sicher Geld; die Fälle «kaum etwas» gibt es nur auf Schwer
  const jetzt = await page.evaluate(() => { S.schwierigkeit = 'schwer'; S.perks = {}; S.wissenQuiz = {}; S.verkaeufer = 8; S.ware = {kabel:0}; S.ruf = 70;
    S.fabriken = [{produkt:'kabel', land:'deutschland', arbeiter:12, restbau:0}];
    window.nachfrage = () => 39; const kap = Math.floor(12 * PRODUKT.kabel.proArbeiter);
    const w = id => __erzweltPerkJetzt.wirkungJetzt(PERK_INDEX[id].perk).text;
    const r = {kap, fab1:w('fab1'), markt2:w('markt2'), mod1:w('mod1'), leute1:w('leute1'), geo1:w('geo1')};
    S.fabriken[0].arbeiter = 16; r.fab1Voll = w('fab1'); r.markt1Voll = w('markt1'); S.fabriken[0].arbeiter = 12;
    seiteWechseln('wissen'); lupeFuellen('markt'); r.ui = document.querySelector('#lupeinhalt .perk-jetzt')?.textContent || '';
    S.schwierigkeit = 'einfach'; r.einfach = Object.keys(PERK_INDEX).filter(id => !/^(Bringt jetzt etwa \+CHF|Nach etwa (\d+ Monaten|einem Monat) bezahlt)/.test(w(id))).map(id => id + ': ' + w(id));
    return r; });
  assert.deepEqual(jetzt.einfach, [], 'Einfach: jede Verbesserung bringt sicher Geld');
  assert.match(jetzt.markt2, /^Bringt jetzt etwa \+CHF.*pro Monat, nach etwa \d+ Monaten bezahlt/, 'Preis +8 %: ' + JSON.stringify(jetzt));
  assert.match(jetzt.mod1, /^Bringt jetzt etwa \+CHF/, 'Betriebskosten −15 %');
  assert.equal(jetzt.leute1, 'Bringt kein Geld direkt.', 'Sicherheitsprogramm: Wirkung steht darüber');
  assert.match(jetzt.geo1, /fehlt kein Material/, 'Förderung ohne Materialmangel');
  assert.match(jetzt.fab1Voll, /kaufen schon alles.*Achtung.*weniger Leute in die Fabrik/, 'Fabrik macht schon mehr, als gekauft wird');
  assert.match(jetzt.markt1Voll, /Verkauf schafft schon alles|kaum etwas/, 'Verkauf reicht schon');
  assert.match(jetzt.ui, /^Bringt/, 'Zeile im Wissensfeld über dem Knopf');
  // «Sn 1 · fehlt» antippen: führt zur Stelle, die bremst (keine Zinnquelle → günstigste freie Zinnquelle)
  const fehltZiel = await page.evaluate(async () => { S.perks = {}; S.minen = {katanga:{arbeiter:20, stufe:1, zufriedenheit:60, stillBis:0, malus:1, malusBis:0, ausbau:0}};
    S.mat = {kupfer:50, alu:50, zinn:0}; S.erz = {}; S.fabriken = [{produkt:'kabel', land:'deutschland', arbeiter:12, restbau:0}];
    seiteWechseln('karte'); blattFuellen('fab', 'deutschland');
    const chip = [...document.querySelectorAll('#blatt .stueck span.fehlt')].find(c => /^Sn /.test(c.textContent.trim()));
    const puls = chip && getComputedStyle(chip).animationName;
    const erwartet = window.__erzweltEngpass.zielFuerMaterial('zinn');
    chip?.click(); await new Promise(r => setTimeout(r, 600));
    return {puls, erwartet, offen:offenesBlatt}; });
  assert.equal(fehltZiel.puls, 'rotPuls', 'fehlendes Material pulsiert');
  assert.equal(fehltZiel.erwartet.art, 'mine');
  assert.ok(fehltZiel.offen && JSON.stringify(fehltZiel.offen).includes(fehltZiel.erwartet.id), 'Blatt der Zinnquelle offen: ' + JSON.stringify(fehltZiel));
  assert.deepEqual(errors, []);
  console.log('PASS firma-hinweis');
} finally { await browser.close(); }
