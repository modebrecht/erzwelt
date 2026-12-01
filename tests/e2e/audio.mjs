// Audio: Musik wird erst beim Abspielen geladen, nur das laufende Lied; Liste passend zur Epoche,
// Musik und Soundeffekte sind unabhängig, Einstellungen überleben ein Neuladen.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const url = 'http://127.0.0.1:4173/index.html';
const errors = [];
const context = await browser.newContext({ viewport:{width:1180, height:820} });
await context.addInitScript(() => {
  const d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime');
  Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', {get(){ return d.get.call(this); }, set(v){ (window.__sprung ||= []).push(v); d.set.call(this, v); }, configurable:true});
});
const page = await context.newPage();
page.on('pageerror', error => errors.push(error.message));
const requests = [];
page.on('request', r => { if (r.url().includes('/audio/')) requests.push(r.url().split('/audio/')[1]); });
const dateien = () => [...new Set(requests)];
const anfragen = async n => { for (let i = 0; i < 50 && dateien().length < n; i++) await page.waitForTimeout(100); };
const zustand = () => page.evaluate(() => window.__erzweltAudio.zustand());
const opt = () => page.evaluate(() => JSON.parse(localStorage.getItem('erzwelt_opt')));

// 1. Frisches Profil: Hauptmenü und Audio-Bereich laden keine Musik; Liste der Steinzeit (3 eigene + Musik 1–3)
await page.goto(url);
await page.locator('#spielmenue-audio').click();
await page.locator('.audio-bereich').waitFor();
assert.deepEqual(await page.locator('[data-musik-wahl]').evaluateAll(b => b.map(x => x.dataset.musikWahl)),
  ['stein-dorf', 'stein-oetzi', 'stein-feuer', 'musik-1', 'musik-2', 'musik-3']);
assert.equal(await page.locator('[data-musik-wahl="stein-dorf"]').getAttribute('aria-checked'), 'true', 'erstes Lied der Zeit vorausgewählt');
assert.equal(await page.locator('#r-musik').inputValue(), '0', 'Musik ist zu Beginn aus');
await page.waitForTimeout(300);
assert.deepEqual(requests, [], 'ohne Musik wird keine Audiodatei geladen');

// Antippen eines Lieds schaltet die Musik ein und lädt nur dieses
await page.locator('[data-musik-wahl="stein-dorf"]').click();
await page.waitForFunction(() => window.__erzweltAudio.zustand().laeuft);
assert.equal(await page.locator('#r-musik').inputValue(), '1', 'Schalter steht nach Musikwahl auf an');
assert.equal((await opt()).musik, 1, 'Musik an wird gespeichert');
await anfragen(1);
assert.equal(dateien().length, 1);
assert.match(dateien()[0], /^stein-dorf-[0-9a-f]{8}\.ogg$/);

// 2. Wechsel auf Musik 3: nur diese Datei wird neu angefordert, die alte verstummt
await page.locator('[data-musik-wahl="musik-3"]').click();
await page.waitForFunction(() => /musik-3/.test(window.__erzweltAudio.zustand().quelle || '') && window.__erzweltAudio.zustand().laeuft);
await anfragen(2);
await page.waitForTimeout(300);
assert.equal(dateien().length, 2, 'nur das gewählte Lied wird neu angefordert');
assert.match(dateien()[1], /^musik-3-/);
assert.ok(await page.evaluate(() => window.__erzweltAudio.element().currentTime < 5), 'neues Lied beginnt von vorne');

// 3. Lautstärke wirkt sofort ohne Neustart; Musik und SFX unabhängig
const vorher = await page.evaluate(() => window.__erzweltAudio.element().currentTime);
await page.locator('#r-musikLaut').fill('80');
const nachher = await page.evaluate(() => ({t:window.__erzweltAudio.element().currentTime, v:window.__erzweltAudio.element().volume}));
assert.ok(nachher.t >= vorher, 'Lautstärke startet den Titel nicht neu');
assert.ok(Math.abs(nachher.v - 0.64) < 0.01, 'Musiklautstärke gesetzt');
await page.locator('#r-ton').fill('0');
assert.ok((await zustand()).laeuft, 'SFX aus lässt die Musik laufen');
await page.locator('#r-ton').fill('1');
await page.locator('#r-sfxLaut').fill('50');
assert.ok(Math.abs(await page.evaluate(() => window.__erzweltAudio.sfxFaktor()) - 0.25) < 0.01);
await page.locator('#r-musik').fill('0');
assert.ok(!(await zustand()).laeuft, 'Musik aus hält an');
assert.equal((await opt()).ton, 1, 'Musik aus lässt SFX an');
await page.locator('#r-musik').fill('1');
await page.locator('[data-musik-wahl="musik-3"]').click();
await page.waitForFunction(() => window.__erzweltAudio.zustand().laeuft);

// «Alle nacheinander» (Standard): nach Musik 3 (Ende der Liste) wieder das erste Lied der Zeit.
// (Der Test-Server kann nicht spulen, darum wird das Ende des Lieds gemeldet statt angefahren.)
assert.equal(await page.locator('#r-musikFolge').inputValue(), '0', 'Standard: alle nacheinander');
assert.equal(await page.evaluate(() => window.__erzweltAudio.element().loop), false);
await page.evaluate(() => window.__erzweltAudio.element().dispatchEvent(new Event('ended')));
await page.waitForFunction(() => /stein-dorf-/.test(window.__erzweltAudio.zustand().quelle || '') && window.__erzweltAudio.zustand().laeuft, null, {timeout:8000});
assert.equal(await page.locator('[data-musik-wahl="stein-dorf"]').getAttribute('aria-checked'), 'true', 'Auswahl zieht mit');
assert.equal((await opt()).musikLied, 'stein-dorf', 'aktuelles Lied wird gespeichert');
await page.waitForFunction(() => /Dorf läuft – danach kommt Ötzi/.test(document.querySelector('.musik-status').textContent), null, {timeout:8000});   // erst «wird geladen …», dann «läuft»
// «Ein Lied wiederholen»
await page.locator('#r-musikFolge').fill('1');
assert.equal(await page.evaluate(() => window.__erzweltAudio.element().loop), true, 'Lied wiederholt sich');
assert.match(await page.locator('.musik-status').textContent(), /beginnt am Ende von vorne/);
await page.locator('#r-musikFolge').fill('0');
// Stelle merken: nach gut 5 s Spielzeit steht sie in den Einstellungen
await page.waitForFunction(() => JSON.parse(localStorage.getItem('erzwelt_opt')).musikZeit >= 5, null, {timeout:12000});
const stelle = (await opt()).musikZeit;

// 4. Neuladen: Einstellungen bleiben, Musik setzt beim nächsten Knopf wieder ein (gleiches Lied, gleiche Stelle)
assert.deepEqual(
  (({musik, musikLied, musikLaut, ton, sfxLaut, musikFolge}) => ({musik, musikLied, musikLaut, ton, sfxLaut, musikFolge}))(await opt()),
  {musik:1, musikLied:'stein-dorf', musikLaut:80, ton:1, sfxLaut:50, musikFolge:0});
requests.length = 0;
await page.reload();
await page.locator('#spielmenue-audio').waitFor();
await page.waitForTimeout(300);
assert.deepEqual(requests, [], 'nach dem Neuladen nichts geladen, bevor jemand tippt');
await page.locator('#spielmenue-slots').click();
await page.waitForFunction(() => window.__erzweltAudio.zustand().laeuft);
assert.match((await zustand()).quelle, /stein-dorf-/);
// beim Start springt der Player an die gemerkte Stelle (aufgezeichnet über den currentTime-Setter)
await page.waitForFunction(s => (window.__sprung || []).some(t => t >= s - 1), stelle, {timeout:8000});
await page.getByRole('button', { name: 'Zum Hauptmenü' }).click();
await page.locator('#spielmenue-audio').click();
assert.equal(await page.locator('#r-musikLaut').inputValue(), '80');
assert.equal(await page.locator('#r-sfxLaut').inputValue(), '50');
assert.equal(await page.locator('[data-musik-wahl="stein-dorf"]').getAttribute('aria-checked'), 'true');

// 5. Musik passend zur Epoche: Steinzeit-Dorf → Liste Steinzeit; Zeitsprung in die Bronzezeit → «Bronze»,
//    Eisenzeit → «Eisen»; Industrialisierung → «Industrie» (Neuzeit-Liste); Gegenwart (Firma) → 7 eigene Lieder
await page.getByRole('button', { name: 'Zum Hauptmenü' }).click();
await page.locator('#spielmenue-neu').click();
await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
await page.getByRole('button', { name: /Einfach/ }).filter({ visible: true }).first().click();
await page.waitForFunction(() => !document.getElementById('siedlung')?.hidden);
await page.locator('[data-sd-tun="name-los"]').click();
await page.waitForFunction(() => window.__erzweltAudio.zustand().laeuft && /stein-/.test(window.__erzweltAudio.zustand().quelle || ''));
await page.evaluate(() => { S.siedlung.epoche = 2; });
await page.waitForFunction(() => /metall-bronze-/.test(window.__erzweltAudio.zustand().quelle || '') && window.__erzweltAudio.zustand().laeuft, null, {timeout:8000});
await page.evaluate(() => { S.siedlung.epoche = 3; });
await page.waitForFunction(() => /metall-eisen-/.test(window.__erzweltAudio.zustand().quelle || ''), null, {timeout:8000});
await page.evaluate(() => { S.siedlung.epoche = 4; });
await page.waitForFunction(() => /neuzeit-industrie-/.test(window.__erzweltAudio.zustand().quelle || ''), null, {timeout:8000});
assert.deepEqual(await page.evaluate(() => window.__erzweltAudio.liste()), ['neuzeit-industrie', 'neuzeit-potosi', 'neuzeit-gold', 'musik-1', 'musik-2', 'musik-3']);
await page.evaluate(() => { S.siedlung.aktiv = false; S.siedlung.fertig = true; });
await page.waitForFunction(() => /hightech-kobalt-/.test(window.__erzweltAudio.zustand().quelle || ''), null, {timeout:8000});
assert.deepEqual(await page.evaluate(() => window.__erzweltAudio.liste()), ['hightech-kobalt', 'hightech-erden', 'hightech-lithium', 'gegenwart-konzern', 'gegenwart-konflikt', 'gegenwart-lithium', 'roemer-strassen', 'musik-1', 'musik-2', 'musik-3']);
assert.equal((await opt()).musikBereich, 'hightech');

assert.deepEqual(errors, []);
await browser.close();
console.log('PASS audio: lazy loading (nur das laufende Lied), Lautstärken, Liste je Epoche (eigene + Musik 1–3, Industrialisierung Neuzeit, Firma 7), Zeitsprung wechselt die Musik, Wiederholen, Lied und Stelle gemerkt');
