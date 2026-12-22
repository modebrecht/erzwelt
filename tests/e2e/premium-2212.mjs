// Premium-Pass 9 (22.12.2026, docs/PREMIUM.md «Noch nicht Premium»):
// - Firma-Verlauf zählt nur Verpasstes (leise/Stau), nicht die Gesamtzahl; Öffnen setzt zurück
// - Dorf-Verlauf: gesehene Meldungen zählen nicht
// - Einfach: drei Reiter im Wissen (kein leerer «Produktentwicklung»)
// - Hörprobe nur mit ?hoerprobe=1
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

const url = process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html';
const zustand = n => readFile(new URL(`../zustaende/${n}.json`, import.meta.url), 'utf8').then(JSON.parse);
const browser = await chromium.launch({ headless:true });
const fehler = [];
const seite = async () => { const p = await browser.newPage({ viewport:{ width:412, height:915 }, isMobile:true, hasTouch:true }); p.on('pageerror', e => fehler.push(String(e))); return p; };
const zahl = p => p.locator('#toast-history-control .toast-history-count').textContent();

try {
  // ---------- Firma ----------
  const f = await seite();
  const ls = await zustand('firma-aufgabe9');
  await f.goto(url);
  await f.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
  await f.reload();
  await f.locator('#spielmenue-weiter').click();
  await f.evaluate(() => { tempoSetzen(0); seiteWechseln('karte'); zeichnen(); });
  assert.ok(await f.evaluate(() => S.log.length) > 5);
  assert.equal(await zahl(f), '', 'gespeicherte Meldungen gelten als gesehen');
  await f.evaluate(() => { notiz('a', 'geld leise'); notiz('b', 'leise'); notiz('c', 'gut'); toastsErneuern(); });
  await f.waitForFunction(() => document.querySelector('#toast-history-control .toast-history-count')?.textContent === '2');
  assert.match(await f.locator('#toast-history-control').getAttribute('aria-label'), /2 verpasst/);
  await f.locator('#toast-history-control').click();
  assert.equal(await zahl(f), '', 'nach dem Öffnen keine Zahl');
  // Einfach: drei Reiter
  await f.keyboard.press('Escape');
  await f.evaluate(() => { seiteWechseln('wissen'); zeichnen(); });
  assert.equal(await f.evaluate(() => S.schwierigkeit), 'einfach');
  assert.equal(await f.locator('[data-pe-reiter]').count(), 3);
  await f.close();

  // ---------- Dorf ----------
  const d = await seite();
  await d.goto(url); await d.evaluate(() => localStorage.clear()); await d.reload();
  await d.locator('#spielmenue-neu').click();
  if (await d.locator('#bilder-intro').isVisible()) await d.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await d.locator('#d-wahlen').getByRole('button', { name:/^Einfach/ }).click();
  if (await d.locator('#bilder-intro').isVisible()) await d.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await d.locator('[data-sd-tun="name-los"]').click();
  // Einige Spielsekunden: Zuzug, Bauen usw. erscheinen still oder als Meldung – die Zahl bleibt leer
  await d.waitForTimeout(6000);
  assert.equal(await d.locator('#siedlung .sd-verlauf-zahl').evaluate(b => b.hidden || b.textContent === ''), true);
  await d.close();

  // ---------- Hörprobe ----------
  const h = await seite();
  await h.goto(url + '?hoerprobe=1');
  await h.waitForSelector('#hoerprobe');
  assert.equal(await h.locator('#hoerprobe [data-ton]').count(), 22);
  assert.ok(await h.locator('#hoerprobe audio').count() >= 19);
  await h.locator('#hoerprobe [data-ton="hacken"]').click();
  await h.locator('#hoerprobe [data-hp-zu]').click();
  assert.equal(await h.locator('#hoerprobe').count(), 0);
  await h.goto(url);
  await h.waitForTimeout(500);
  assert.equal(await h.locator('#hoerprobe').count(), 0, 'ohne Parameter keine Hörprobe');
  await h.close();

  assert.deepEqual(fehler, []);
  console.log('premium-2212: ok');
} finally {
  await browser.close();
}
