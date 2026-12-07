// Wissens-Quiz (7.12.2026): nach einer falschen Antwort Erklärung + andere Frage, kein freies Raten.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless:true });
try {
  const page = await browser.newPage({ viewport:{ width:412, height:915 } });
  const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
  await page.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  const ls = JSON.parse(await readFile(new URL('../zustaende/firma-tipp.json', import.meta.url), 'utf8'));
  await page.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
  await page.reload();
  await page.locator('#spielmenue-weiter').click();
  await page.waitForTimeout(800);
  const Q = '#lupe .quiz-karte';
  await page.evaluate(() => { tempoSetzen(0); S.wissenQuiz = {}; S.wissenQuizFrage = {}; document.body.dataset.anim = '0'; seiteWechseln('wissen'); lupeFuellen('kette'); });
  const frage1 = await page.evaluate(() => textVon('quiz.kette.frage')), frage2 = await page.evaluate(() => textVon('quiz.kette.frage2'));
  assert.equal(await page.locator(`${Q} .quiz-frage`).textContent(), frage1);

  // 1. Falsch bei Frage 1 → Erklärung zu Frage 1, dann Frage 2; Rabatt weg, Verbesserungen noch gesperrt
  await page.locator(`${Q} .quiz-antwort[data-nr="1"]`).click();
  await page.waitForFunction(f => document.querySelector('#lupe .quiz-karte .quiz-frage')?.textContent === f, frage2);
  const nach1 = await page.evaluate(() => ({ erkl:document.querySelector('#lupe .quiz-erklaerung')?.textContent || '', stand:S.wissenQuiz.kette,
    frei:perkFrei('kette'), nr:__erzweltWissenQuiz.frageNr('kette'), knoepfe:[...document.querySelectorAll('#lupe .quiz-antwort')].map(b => b.textContent.trim()) }));
  assert.ok(nach1.erkl.includes(await page.evaluate(() => textVon('quiz.kette.erklaerung'))), 'Erklärung zur verpassten Frage: ' + nach1.erkl);
  assert.equal(nach1.stand, 0); assert.equal(nach1.frei, false); assert.equal(nach1.nr, 2);
  assert.deepEqual(nach1.knoepfe, await page.evaluate(() => [1, 2, 3, 4].map(n => textVon('quiz.kette.b' + n))));

  // 2. Falsch bei Frage 2 → Erklärung zu Frage 2, zurück zu Frage 1
  const falsch2 = await page.evaluate(() => [1, 2, 3, 4].find(n => n !== __erzweltWissenQuiz.richtigJetzt('kette')));
  await page.locator(`${Q} .quiz-antwort[data-nr="${falsch2}"]`).click();
  await page.waitForFunction(f => document.querySelector('#lupe .quiz-karte .quiz-frage')?.textContent === f, frage1);
  assert.ok((await page.locator('#lupe .quiz-erklaerung').textContent()).includes(await page.evaluate(() => textVon('quiz.kette.erklaerung2'))));

  // 3. Richtig → frei, ohne Rabatt (Stand 2)
  const r = await page.evaluate(() => __erzweltWissenQuiz.richtigJetzt('kette'));
  await page.locator(`${Q} .quiz-antwort[data-nr="${r}"]`).click();
  await page.waitForFunction(() => document.querySelector('#lupe .quiz-karte.geloest'));
  const ende = await page.evaluate(() => { const p = PERK_INDEX.kette1.perk; return { stand:S.wissenQuiz.kette, frei:perkFrei('kette'), voll:perkKosten(p) === p.kosten,
    erkl:!!document.querySelector('#lupe .quiz-erklaerung'), richtig:document.querySelector('#lupe .quiz-antwort.richtig')?.dataset.nr }; });
  assert.deepEqual(ende, { stand:2, frei:true, voll:true, erkl:false, richtig:String(r) });

  // 4. Sofort richtig bei einem anderen Feld → Rabatt (Stand 1)
  await page.evaluate(() => lupeFuellen('markt'));
  await page.locator(`${Q} .quiz-antwort[data-nr="${await page.evaluate(() => __erzweltWissenQuiz.richtigJetzt('markt'))}"]`).click();
  await page.waitForFunction(() => S.wissenQuiz.markt === 1);

  // 5. Spielstand mit gewählter Frage besteht die Import-Prüfung
  const gelesen = await page.evaluate(() => { S.wissenQuizFrage = {ruf:2}; return spielstandZustand(JSON.parse(JSON.stringify(S))).wissenQuizFrage; });
  assert.deepEqual(gelesen, {ruf:2}, 'Spielstand behält die gewählte Frage');
  const falschWert = await page.evaluate(() => { try { spielstandZustand({...JSON.parse(JSON.stringify(S)), wissenQuizFrage:{ruf:7}}); return 'angenommen'; } catch (e) { return 'abgelehnt'; } });
  assert.equal(falschWert, 'abgelehnt');
  assert.deepEqual(fehler, []);
  console.log('PASS Quiz: falsch → Erklärung + andere Frage, richtig → frei, Rabatt nur beim ersten Versuch');
} finally { await browser.close(); }
