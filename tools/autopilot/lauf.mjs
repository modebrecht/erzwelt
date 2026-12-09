// Autopilot: spielt Erzwelt ohne Mensch durch und schreibt eine Auswertung (Balance, Sackgassen, Meldungen).
//
//   node tools/autopilot/lauf.mjs --teil firma --stufe mittel --wissen voll --aus /tmp/lauf.json
//   node tools/autopilot/lauf.mjs --teil dorf  --stufe einfach --bis "S.siedlung?.epoche >= 2"
//
// Optionen
//   --teil firma|dorf|alles  Firma: Start per Code GW4XR in der Gegenwart. Dorf: Start in der Steinzeit.
//                            alles: Steinzeit bis Ende der ersten Firma-Etappe in einem Lauf
//   --schueler langsam|effizient  spielt in Menschen-Tempo: Denkzeit nach jeder Handlung, Lesezeit für neue
//                            Texte, langsamere Reaktion auf Notlagen, manchmal falsche Antworten (siehe SCHUELER)
//   --stufe einfach|mittel|schwer
//   --wissen ignore|halb|voll|max   (nur Firma) ignore = nichts lesen; halb = halbe Quizfragen, 6 Kapitel;
//                            voll = alles, Verbesserungen nur wenn sie sich in 12 Monaten lohnen, Produktentwicklung
//                            sobald das Geschäft läuft (Plus, 500'000 in der Kasse); nie Verbesserungen im Minus;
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
//   --zustand-aus <datei.json>  Spielstand am Ende speichern (z. B. mit --bis "S.tag >= 120" für verbesserungen.mjs)
// Server: python3 -m http.server 4173 im Repo.
import { chromium } from 'playwright';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const arg = (name, std) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : std; };
const teil = arg('teil', 'firma'), stufe = arg('stufe', 'einfach');
/* Schülertypen (7.12.2026, Annahmen – nicht gemessen):
   langsam   = liest langsam (90 Wörter/Min.), braucht ~8 s pro Handlung, merkt Notlagen spät, fällt Holz erst
               bei knappem Vorrat, beantwortet 35 % der Zeitsprung-Fragen zuerst falsch, öffnet kein Wissen
   effizient = liest zügig (180 Wörter/Min.), ~3 s pro Handlung, reagiert schnell, 10 % Fehler, löst das Wissen-Quiz
   normal    = dazwischen (9.12.2026, Matty: drei Profile): 130 Wörter/Min., ~5 s pro Handlung, 20 % Fehler, löst das
               Quiz in der Hälfte der Wissensfelder (Lieferkette, Geologie, Leute, Chemie) und kauft nur dort Verbesserungen */
const SCHUELER = {
  langsam:   { denk:8, wpm:90,  leseMax:30, falsch:0.35, notfallMs:50000, holzAnteil:0.25, engpassMs:25000, wissen:'ignore' },
  effizient: { denk:3, wpm:180, leseMax:15, falsch:0.10, notfallMs:20000, holzAnteil:0.6,  engpassMs:8000,  wissen:'voll' },
  normal:    { denk:5, wpm:130, leseMax:22, falsch:0.20, notfallMs:35000, holzAnteil:0.4,  engpassMs:15000, wissen:'halb' },
};
const schueler = arg('schueler', ''), P = SCHUELER[schueler] || null;
if (schueler && !P) throw new Error('--schueler langsam|normal|effizient');
const wissen = arg('wissen', P?.wissen || 'voll');
const breite = +arg('breite', 1280), hoehe = +arg('hoehe', 720), minuten = +arg('minuten', 40);
const aus = arg('aus', `/tmp/autopilot-${teil}-${stufe}${teil !== 'dorf' ? '-' + wissen : ''}${schueler ? '-' + schueler : ''}.json`);
const bilder = arg('bilder', ''), zustand = arg('zustand', '');
const bis = arg('bis', teil === 'dorf' ? '!!S.siedlung?.fertig' : 'S.ende');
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
  if (teil !== 'firma') await page.locator('[data-sd-tun="name-los"]').click();
}
const skripte = [await skript('hilfe.js'), ...(teil !== 'firma' ? [await skript('dorf.js')] : []), ...(teil !== 'dorf' ? [await skript('firma.js'), await skript('wissen.js')] : [])];
await page.evaluate(([l, m, p]) => { for (const s of l) new Function(s)(); window.__faModus = m; window.__schueler = p; }, [skripte, wissen, P]);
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
/* Messung für Schülertypen: Zeitleiste (alle 30 s), Zeitpunkte der Epochen, Dauer jeder Aufgabe, Lese- und Denkzeit */
const minJetzt = () => Math.round((Date.now() - start) / 6000) / 10;
const zeitleiste = [], epochen = [], aufgaben = [], gelesen = new Set();
let naechsteProbe = 0, naechsterZwischenstand = 5 * 60000, lesezeit = 0, denkzeit = 0, aufgabeJetzt = null;
const lage = () => page.evaluate(() => {
  const z = S.siedlung, dorf = !!(z && !z.fertig), sicht = el => !!el && el.offsetParent !== null;
  const roh = (document.querySelector(dorf ? '#siedlung .sd-aufgabe' : '#quest')?.innerText || '').replace(/\s+/g, ' ').trim();
  const texte = [...document.querySelectorAll('#siedlung .sd-aufgabe, #siedlung .sd-meldung, #siedlung .sd-zeitsprung, #siedlung .sd-winterkarte, #schleier #d-titel, #schleier #d-text, #quest, #lupe .gs-text, #lupe .quiz-karte')]
    .filter(sicht).map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean);
  return { dorf, ep:z?.epoche ?? null, fertig:!!z?.fertig, jahr:Math.round(z?.jahr || 0), leute:z?.leute, holz:Math.round(z?.holz || 0), wasser:Math.round(z?.wasser || 0),
    nahrung:Math.round(z?.nahrung || 0), tag:S.tag, kasse:Math.round(S.kasse), ende:!!S.ende, aufgabe:roh.replace(/[\d'.,:%]+/g, '#').slice(0, 70), aufgabeText:roh.slice(0, 140), texte };
});
const wortZahl = t => t.split(/\s+/).filter(w => /[a-zäöü]/i.test(w)).length;
async function zwischenstand(fertig){ if (!P && !fertig) return; await writeFile(aus.replace(/\.json$/, '-zwischen.json'), JSON.stringify({ schueler, teil, stufe, minuten:minJetzt(), epochen, aufgaben, zeitleiste, lesezeit:Math.round(lesezeit), denkzeit:Math.round(denkzeit), ablauf:ablauf.slice(-80) }, null, 1)); }
let vorher = null;
while (Date.now() - start < minuten * 60000){
  const r = await page.evaluate(t => { try { const a = t === 'firma' ? __fa : t === 'dorf' ? __auto : (S.siedlung && !S.siedlung.fertig ? __auto : __fa); return String(a.schritt() ?? ''); } catch (e) { return 'FEHLER ' + e.message; } }, teil);
  schritte++;
  if (process.env.ROH) console.log(await page.evaluate(() => S.tag), r);
  if (r && !/^(warten|zu|wissen zu|pe reiter)$/.test(r) && r !== letzte){ ablauf.push(`[${minJetzt()}] ${r}`); letzte = r; if (process.env.LAUT) console.log(r); }
  if (r.startsWith('ENDE')) break;
  if (await page.evaluate(b => { try { return !!eval(b); } catch { return false; } }, bis)) break;
  const l = await lage();
  // Epochen und Teil wechseln
  const wo = l.dorf ? 'Dorf Epoche ' + l.ep : (l.fertig || teil === 'firma') ? 'Firma' : '';
  if (wo && wo !== vorher){ epochen.push({ was:wo, min:minJetzt(), jahr:l.jahr, tag:l.tag }); vorher = wo; }
  // Wie lange stand jede Aufgabe an?
  if (l.aufgabe && l.aufgabe !== aufgabeJetzt?.key){
    if (aufgabeJetzt) aufgaben.push({ wo:aufgabeJetzt.wo, aufgabe:aufgabeJetzt.text, s:Math.round((Date.now() - aufgabeJetzt.t) / 1000) });
    aufgabeJetzt = { key:l.aufgabe, text:l.aufgabeText, wo, t:Date.now() };
  }
  if (Date.now() - start >= naechsteProbe){ naechsteProbe += 30000; const { texte, aufgabe, ...rest } = l; zeitleiste.push({ min:minJetzt(), ...rest }); }
  if (Date.now() - start >= naechsterZwischenstand){ naechsterZwischenstand += 5 * 60000; await zwischenstand(); }
  if (bilder && Date.now() - start > naechstesBild){ naechstesBild += 5 * 60000; await page.screenshot({ path:`${bilder}/${teil}-${Math.round((Date.now() - start) / 60000)}min.png` }); }
  if (P){
    // Neue Texte lesen (Zahlen zählen nicht als neu), dann nach jeder Handlung kurz überlegen
    let woerter = 0;
    for (const t of l.texte){ const k = t.replace(/[\d'.,:%]+/g, '#'); if (!gelesen.has(k)){ gelesen.add(k); woerter += wortZahl(t); } }
    const lesen = Math.min(P.leseMax, woerter / P.wpm * 60);
    const denken = r && !/^(warten|zu|wissen zu|pe reiter|kein Dorf)$/.test(r) ? P.denk * (0.7 + Math.random() * 0.6) : 0;
    lesezeit += lesen; denkzeit += denken;
    if (lesen + denken > 0){ await warte((lesen + denken) * 1000); continue; }
  }
  await warte(/^(warten|zu|)$/.test(r) ? 1500 : 300);
}
if (aufgabeJetzt) aufgaben.push({ wo:aufgabeJetzt.wo, aufgabe:aufgabeJetzt.text, s:Math.round((Date.now() - aufgabeJetzt.t) / 1000), offen:true });
const ergebnis = await page.evaluate(teil => {
  const dialog = document.querySelector('#schleier:not([hidden])')?.innerText.replace(/\s+/g, ' ').slice(0, 500) || '';
  const z = S.siedlung || {};
  const dorf = { epoche:z.epoche, fertig:!!z.fertig, leute:z.leute, jahr:Math.round(z.jahr || 0), hort:z.hort || 0, fragenFalsch:window.__auto?.fehler || 0, status:__sp.status(), log:window.__auto?.log || [] };
  if (teil === 'dorf') return dorf;
  return { dorf:teil === 'alles' ? dorf : undefined, tag:S.tag, kasse:Math.round(S.kasse), ruf:Math.round(S.ruf), ende:!!S.ende, dialog,
    verbesserungen:Object.keys(S.perks).filter(k => S.perks[k]), fabriken:S.fabriken.map(f => `${f.produkt}@${f.land}:${f.arbeiter}`),
    geld:(() => { const b = S.monatsBuch || []; const sum = k => Math.round(b.reduce((s, z) => s + (z[k] || 0), 0));
      return { einnahmen:sum('ein'), loehneBetrieb:sum('betrieb'), ausgabenGesamt:sum('aus'), investiert:sum('aus') - sum('betrieb'), monate:b.length }; })(),
    minen:Object.keys(S.minen), raffinerien:Object.keys(S.raff), forschung:S.produktForschung || null, quiz:S.wissenQuiz || null,
    log:__fa.log, wissenLog:window.__faW?.log || [] };
}, teil);
Object.assign(ergebnis, { teil, stufe, wissen:teil !== 'dorf' ? wissen : undefined, schueler:schueler || undefined, minuten:minJetzt(), schritte, fehler,
  epochen, aufgaben, zeitleiste, lesezeit:Math.round(lesezeit), denkzeit:Math.round(denkzeit), ablauf:ablauf.slice(-300) });
await zwischenstand(true);
await writeFile(aus, JSON.stringify(ergebnis, null, 1));
if (hinweise) await writeFile(hinweise, JSON.stringify(await page.evaluate(() => window.__hw)));
// --zustand-aus <datei.json>: Spielstand am Ende speichern (localStorage als JSON, für --zustand oder verbesserungen.mjs)
const zustandAus = arg('zustand-aus', '');
if (zustandAus) await writeFile(zustandAus, JSON.stringify(await page.evaluate(() => { speichern(); return Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])); })));
await page.screenshot({ path:aus.replace(/\.json$/, '.png') });
await browser.close();
console.log((teil === 'alles' ? `Dorf: Epoche ${ergebnis.dorf.epoche}, fertig ${ergebnis.dorf.fertig} · ${epochen.map(e => e.was + ' ab ' + e.min + ' Min.').join(' · ')}\n` : '') + (teil !== 'dorf'
  ? `Firma ${stufe}/${wissen}: Tag ${ergebnis.tag}, Kasse ${ergebnis.kasse}, Ruf ${ergebnis.ruf}, ${ergebnis.verbesserungen.length} Verbesserungen, ${ergebnis.fabriken.length} Fabriken${fehler.length ? ', ' + fehler.length + ' Fehler' : ''} → ${aus}`
  : `Dorf ${stufe}: Epoche ${ergebnis.epoche}, ${ergebnis.leute} Leute, fertig ${ergebnis.fertig}${fehler.length ? ', ' + fehler.length + ' Fehler' : ''} → ${aus}`));
if (/^\s*(Etappe \d · 720 Tage\s*)?Etappenziel/.test(ergebnis.dialog || '')) console.log(ergebnis.dialog.slice(0, 200));
