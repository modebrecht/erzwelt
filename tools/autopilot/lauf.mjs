// Autopilot: spielt Erzwelt ohne Mensch durch und schreibt eine Auswertung (Balance, Sackgassen, Meldungen).
//
//   node tools/autopilot/lauf.mjs --teil firma --stufe mittel --wissen voll --aus /tmp/lauf.json
//   node tools/autopilot/lauf.mjs --teil dorf  --stufe einfach --bis "S.siedlung?.epoche >= 2"
//
// Optionen
//   --teil firma|dorf        Firma: Start per Code GW4XR in der Gegenwart. Dorf: Start in der Steinzeit.
//   --stufe einfach|mittel|schwer
//   --wissen ignore|halb|voll|max   (nur Firma) ignore = nichts lesen; halb = halbe Quizfragen, 6 Kapitel;
//                            voll = alles, Verbesserungen nur wenn sie sich in 12 Monaten lohnen;
//                            max = jede Verbesserung, alle Kapitel, Produktentwicklung mit Experte
//   --zustand <datei.json>   statt Neustart: Spielstand (localStorage als JSON, z. B. tests/zustaende/…)
//   --bis "<JS-Ausdruck>"    Abbruch, sobald wahr (Standard Firma: Etappenende; Dorf: Firma erreicht)
//   --breite 1280 --hoehe 720  Fenstergrösse (412 × 915 = Handy)
//   --aus <datei.json>       Auswertung (Standard: /tmp/autopilot-<teil>-<stufe>-<wissen>.json)
//   --bilder <ordner>        alle 5 Minuten ein Bild
//   --minuten 40             Zeitgrenze
//   --startgeld 500000       zusätzlich in die Kasse (nur bei neuem Spiel)
//   --offen asien            Regionen schon erkundet (nur bei neuem Spiel)
//   --hinweise <datei.json>  aufzeichnen, was sich beim Spieler meldet (Toasts, Dialoge, Aufgaben, Marken)
// Server: python3 -m http.server 4173 im Repo.
import { chromium } from 'playwright';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const arg = (name, std) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : std; };
const teil = arg('teil', 'firma'), stufe = arg('stufe', 'einfach'), wissen = arg('wissen', 'voll');
const breite = +arg('breite', 1280), hoehe = +arg('hoehe', 720), minuten = +arg('minuten', 40);
const aus = arg('aus', `/tmp/autopilot-${teil}-${stufe}${teil === 'firma' ? '-' + wissen : ''}.json`);
const bilder = arg('bilder', ''), zustand = arg('zustand', '');
const bis = arg('bis', teil === 'firma' ? 'S.ende' : '!!S.siedlung?.fertig');
const url = arg('url', 'http://127.0.0.1:4173/index.html');
const hier = new URL('./', import.meta.url);
const skript = name => readFile(new URL(name, hier), 'utf8');
const warte = ms => new Promise(r => setTimeout(r, ms));

const browser = await chromium.launch();
const handy = breite < 820;
const page = await browser.newPage({ viewport:{ width:breite, height:hoehe }, isMobile:handy, hasTouch:handy });
const fehler = [];
page.on('pageerror', e => fehler.push(e.message));
await page.goto(url);
await page.evaluate(() => localStorage.clear());

if (zustand){
  const ls = JSON.parse(await readFile(zustand, 'utf8'));
  await page.evaluate(ls => { for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
  await page.reload();
  await page.locator('#spielmenue-weiter').click();
} else {
  // Schwer ist erst nach geschafftem Mittel frei (schwierigkeit.js) – für den Autopiloten vorher freischalten
  if (stufe === 'schwer') await page.evaluate(() => { META.mittelGeschafft = true; metaSpeichern(); });
  await page.reload();
  await page.locator('#spielmenue-neu').click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  if (teil === 'firma'){ await page.locator('.sd-code input').fill('GW4XR'); await page.locator('.sd-code-einloesen').click(); }
  await page.locator('#d-wahlen').getByRole('button', { name:new RegExp('^' + stufe[0].toUpperCase() + stufe.slice(1)) }).click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  if (teil === 'dorf') await page.locator('[data-sd-tun="name-los"]').click();
}
await page.evaluate(([a, b, c, m]) => { new Function(a)(); new Function(b)(); new Function(c)(); window.__faModus = m; },
  [await skript('hilfe.js'), await skript(teil === 'firma' ? 'firma.js' : 'dorf.js'), teil === 'firma' ? await skript('wissen.js') : '', wissen]);
// --startgeld <CHF>: so viel zusätzlich in die Kasse (Balance-Probe für den Code-Start)
const startgeld = +arg('startgeld', 0);
if (startgeld && !zustand) await page.evaluate(n => { S.kasse += n; speichern(); }, startgeld);
// --offen asien,nordamerika: Regionen von Anfang an erkundet (Balance-Probe: Raffinerie in China statt Finnland)
const offen = arg('offen', '');
if (offen && !zustand) await page.evaluate(l => { if (S.nebel){ for (const r of l.split(',')) if (!S.nebel.offen.includes(r)) S.nebel.offen.push(r); window.__erzweltNebel?.zeichnen?.(); zeichnen(); speichern(); } }, offen);
if (bilder) await mkdir(bilder, { recursive:true });
// --hinweise <datei.json>: jede halbe Sekunde festhalten, was sich beim Spieler meldet (Toasts, Dialog, Aufgabe, Marken)
const hinweise = arg('hinweise', '');
if (hinweise) await page.evaluate(() => {
  const H = window.__hw = { proben:[], toasts:[], dialoge:[], aufgaben:[] }; const t0 = performance.now(); let letzteAufgabe = '', letzterDialog = '';
  const sicht = el => !!el && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden';
  new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (n.nodeType === 1 && n.classList?.contains('toast'))
    H.toasts.push({ s:Math.round((performance.now() - t0) / 1000), tag:S.tag, text:n.textContent.replace(/\s+/g, ' ').trim().slice(0, 90), dialog:sicht(document.querySelector('#schleier:not([hidden])')) }); })
    .observe(document.getElementById('toasts') || document.body, { childList:true, subtree:true });
  setInterval(() => {
    const s = Math.round((performance.now() - t0) / 1000);
    const q = document.querySelector('#quest'); const aufgabe = (q?.querySelector('h2,h3,.q-titel,b')?.textContent || '').trim().slice(0, 60);
    if (aufgabe && aufgabe !== letzteAufgabe){ H.aufgaben.push({ s, tag:S.tag, aufgabe }); letzteAufgabe = aufgabe; }
    const d = document.querySelector('#schleier:not([hidden])'); const dt = sicht(d) ? (d.querySelector('h2,h3,#d-titel')?.textContent || '').trim().slice(0, 60) : '';
    if (dt && dt !== letzterDialog) H.dialoge.push({ s, tag:S.tag, titel:dt }); letzterDialog = dt;
    H.proben.push({ s, toasts:[...document.querySelectorAll('#toasts .toast')].filter(sicht).length, dialog:!!dt,
      tipp:sicht(q?.querySelector('.tipp')), wink:document.querySelectorAll('#welt .pin.wink').length,
      marken:document.querySelectorAll('#welt .eng-marke').length, blase:sicht(document.querySelector('.eng-blase')),
      expedition:sicht(document.querySelector('.expedition-karte:not([hidden]),.expedition-fenster:not([hidden])')), lupe:sicht(document.querySelector('#lupe:not([hidden])')) });
  }, 500);
});

const start = Date.now(); let naechstesBild = 0, schritte = 0, letzte = '';
const ablauf = [];
while (Date.now() - start < minuten * 60000){
  const r = await page.evaluate(t => { try { return String((t === 'firma' ? __fa : __auto).schritt() ?? ''); } catch (e) { return 'FEHLER ' + e.message; } }, teil);
  schritte++;
  if (process.env.ROH) console.log(await page.evaluate(() => S.tag), r);
  if (r && !/^(warten|zu|wissen zu|pe reiter)$/.test(r) && r !== letzte){ ablauf.push(r); letzte = r; if (process.env.LAUT) console.log(r); }
  if (r.startsWith('ENDE')) break;
  if (await page.evaluate(b => { try { return !!eval(b); } catch { return false; } }, bis)) break;
  if (bilder && Date.now() - start > naechstesBild){ naechstesBild += 5 * 60000; await page.screenshot({ path:`${bilder}/${teil}-${Math.round((Date.now() - start) / 60000)}min.png` }); }
  await warte(/^(warten|zu|)$/.test(r) ? 1500 : 300);
}
const ergebnis = await page.evaluate(teil => {
  const dialog = document.querySelector('#schleier:not([hidden])')?.innerText.replace(/\s+/g, ' ').slice(0, 500) || '';
  if (teil === 'dorf'){ const z = S.siedlung || {}; return { epoche:z.epoche, fertig:!!z.fertig, leute:z.leute, jahr:Math.round(z.jahr || 0), status:__sp.status(), log:__auto.log }; }
  return { tag:S.tag, kasse:Math.round(S.kasse), ruf:Math.round(S.ruf), ende:!!S.ende, dialog,
    verbesserungen:Object.keys(S.perks).filter(k => S.perks[k]), fabriken:S.fabriken.map(f => `${f.produkt}@${f.land}:${f.arbeiter}`),
    geld:(() => { const b = S.monatsBuch || []; const sum = k => Math.round(b.reduce((s, z) => s + (z[k] || 0), 0));
      return { einnahmen:sum('ein'), loehneBetrieb:sum('betrieb'), ausgabenGesamt:sum('aus'), investiert:sum('aus') - sum('betrieb'), monate:b.length }; })(),
    minen:Object.keys(S.minen), raffinerien:Object.keys(S.raff), forschung:S.produktForschung || null, quiz:S.wissenQuiz || null,
    log:__fa.log, wissenLog:window.__faW?.log || [] };
}, teil);
Object.assign(ergebnis, { teil, stufe, wissen:teil === 'firma' ? wissen : undefined, minuten:Math.round((Date.now() - start) / 6000) / 10, schritte, fehler, ablauf:ablauf.slice(-300) });
await writeFile(aus, JSON.stringify(ergebnis, null, 1));
if (hinweise) await writeFile(hinweise, JSON.stringify(await page.evaluate(() => window.__hw)));
await page.screenshot({ path:aus.replace(/\.json$/, '.png') });
await browser.close();
console.log(teil === 'firma'
  ? `Firma ${stufe}/${wissen}: Tag ${ergebnis.tag}, Kasse ${ergebnis.kasse}, Ruf ${ergebnis.ruf}, ${ergebnis.verbesserungen.length} Verbesserungen, ${ergebnis.fabriken.length} Fabriken${fehler.length ? ', ' + fehler.length + ' Fehler' : ''} → ${aus}`
  : `Dorf ${stufe}: Epoche ${ergebnis.epoche}, ${ergebnis.leute} Leute, fertig ${ergebnis.fertig}${fehler.length ? ', ' + fehler.length + ' Fehler' : ''} → ${aus}`);
if (/^\s*(Etappe \d · 720 Tage\s*)?Etappenziel/.test(ergebnis.dialog || '')) console.log(ergebnis.dialog.slice(0, 200));
