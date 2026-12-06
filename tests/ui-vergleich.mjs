// Bilder der Aufgabenkarte in vielen Zuständen, für Vorher-Nachher beim Aufräumen von CSS.
// Aufruf: node tests/ui-vergleich.mjs <ordner>   (Server: python3 -m http.server 4173 im Repo)
// Vergleich: python3 tests/ui-vergleich.py <ordner-a> <ordner-b>
import { chromium } from 'playwright';
import { readFile, mkdir } from 'node:fs/promises';

const ordner = process.argv[2] || '/tmp/ui-vergleich';
await mkdir(ordner, { recursive: true });
const url = 'http://127.0.0.1:4173/index.html';
const zustand = name => readFile(new URL(`./zustaende/${name}.json`, import.meta.url), 'utf8').then(JSON.parse);

// Jeder Fall: Spielstand, dann Schritte im Spiel (vor dem Bild)
const FAELLE = [
  ['start', 'firma-start', () => {}],
  ['aufgabe', 'firma-aufgabe9', () => {}],
  ['aufgabe-fenster', 'firma-aufgabe9', () => { blattFuellen('fab', 'china'); }],
  ['aufgabe-erledigt', 'firma-aufgabe9', () => { __erzweltErledigt('Mit Personal arbeitet die Raffinerie: Aus Rohstoff wird Material.'); }],
  ['tipp', 'firma-tipp', () => {}],
  ['tipp-markt', 'firma-tipp', () => { seiteWechseln('markt'); }],
  ['tipp-eingeklappt', 'firma-tipp-eingeklappt', () => {}],
  ['tipp-eingeklappt-erledigt', 'firma-tipp-eingeklappt', () => { seiteWechseln('team'); __erzweltErledigt('Anstellen kostet nichts extra.'); }],
  ['wissen-bereit', 'firma-tipp', () => {
    const q = document.getElementById('quest'); q.querySelector('.objective-guide-action')?.remove();
    q.className = 'map-link tipp wissen-quest wissen-bereit';
    document.getElementById('q-art').textContent = textVon('knowledgequest.wissen-freigeschaltet');
    document.getElementById('q-titel').textContent = 'Rohstoffstandorte vergleichen';
    document.getElementById('q-text').textContent = 'Du hast alle Hinweise gesammelt.';
    const b = document.createElement('button'); b.className = 'wissen-quest-action'; b.textContent = textVon('knowledgequest.ansehen');
    q.querySelector('#q-punkte').insertAdjacentElement('beforebegin', b);
  }],
  ['wissen-bereit-kompakt', 'firma-tipp', () => {
    seiteWechseln('markt');
    const q = document.getElementById('quest'); q.querySelector('.objective-guide-action')?.remove(); q.classList.add('wissen-quest', 'wissen-bereit');
    document.getElementById('q-art').textContent = textVon('knowledgequest.wissen-freigeschaltet');
    document.getElementById('q-titel').textContent = 'Deine Lieferkette steht';
    const b = document.createElement('button'); b.className = 'wissen-quest-action'; b.textContent = textVon('knowledgequest.ansehen');
    q.querySelector('#q-punkte').insertAdjacentElement('beforebegin', b);
  }],
  // Reiter als Ganzes (Seite ohne Scrollen aufgezogen)
  ['reiter-team', 'firma-tipp', () => { seiteWechseln('team'); }, '#seite'],
  ['reiter-markt', 'firma-tipp', () => { seiteWechseln('markt'); }, '#seite'],
  ['reiter-ziel', 'firma-tipp', () => { seiteWechseln('ziel'); }, '#seite'],
  ['reiter-wissen', 'firma-tipp', () => { seiteWechseln('wissen'); }, '#seite'],
  ['reiter-ziel-mittel', 'firma-tipp', () => { S.schwierigkeit = 'mittel'; seiteWechseln('ziel'); }, '#seite'],
  // Fenster der Orte (gekauft und noch nicht gekauft), ganz aufgezogen
  ['blatt-mine', 'firma-tipp', () => { blattFuellen('mine', 'katanga'); }, '#blatt'],
  ['blatt-mine-neu', 'firma-tipp', () => { blattFuellen('mine', 'obuasi'); }, '#blatt'],
  ['blatt-raff', 'firma-tipp', () => { blattFuellen('raff', 'r_pori'); }, '#blatt'],
  ['blatt-raff-neu', 'firma-tipp', () => { blattFuellen('raff', 'r_china'); }, '#blatt'],
  ['blatt-fab', 'firma-tipp', () => { blattFuellen('fab', 'deutschland'); }, '#blatt'],
  ['blatt-fab-neu', 'firma-tipp', () => { blattFuellen('fab', 'mexiko'); }, '#blatt'],
  // Dorf (Bronzezeit): Leiste unten mit Bauliste, Gebäude, Wald
  ['dorf-bauliste', 'dorf-bronze', () => { const A = __erzweltSiedlung, z = S.siedlung; A.tun('abwaehlen');
    A.feldTippen([...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i])); }, '#siedlung .sd-panel'],
  ['dorf-haus', 'dorf-bronze', () => { const A = __erzweltSiedlung, z = S.siedlung; A.tun('abwaehlen');
    A.feldTippen(+Object.keys(z.geb).find(k => z.geb[k] === 'brunnen') || +Object.keys(z.geb)[1]); }, '#siedlung .sd-panel'],
  ['dorf-kopf', 'dorf-bronze', () => {}, '#siedlung .sd-kopf'],
  ['dorf-zeitsprung-eisen', 'dorf-bronze', () => { __erzweltSiedlung.zeitsprungKarte('eisenzeit'); }, '#siedlung .sd-zeitsprung'],
  ['dorf-zeitsprung-heute', 'dorf-bronze', () => { __erzweltSiedlung.zeitsprungKarte('gegenwart'); }, '#siedlung .sd-zeitsprung'],
  // Meldungen (Toasts) oben links
  ['toast-gut', 'firma-tipp', () => { notiz('Raffinerie Pori gebaut. Jetzt Personal zuweisen.', 'gut'); toastsErneuern(); }, '#toasts'],
  ['toast-alarm', 'firma-tipp', () => { notiz('Streik in Katanga: Die Förderung steht still.', 'alarm'); toastsErneuern(); }, '#toasts'],
  // Filter der Karte (Ebenen), eine Ebene aus
  ['filter', 'firma-tipp', () => { document.body.classList.add('filter-offen'); document.querySelector('#ebenen [data-ebene="raff"]')?.click(); document.body.classList.add('filter-offen'); }, '#ebenen'],
  // Stillstand einer Rohstoffquelle: Streik und Unfall (Karte und Fenster)
  ['pin-streik', 'firma-tipp', () => { S.minen.katanga.stillBis = S.tag + 5; notiz('Streik in Katanga.', 'alarm'); zeichnen(); }, '#welt .pin[data-pin="mine"][data-id="katanga"]'],
  ['pin-unfall', 'firma-tipp', () => { S.minen.katanga.stillBis = S.tag + 5; notiz('Unfall in Katanga.', 'alarm'); zeichnen(); }, '#welt .pin[data-pin="mine"][data-id="katanga"]'],
  ['blatt-mine-streik', 'firma-tipp', () => { S.minen.katanga.stillBis = S.tag + 5; notiz('Streik in Katanga.', 'alarm'); zeichnen(); blattFuellen('mine', 'katanga'); }, '#blatt'],
  ['pin-bau', 'firma-tipp', () => { S.fabriken[0].restbau = 5; zeichnen(); }, '#welt .pin[data-pin="fab"][data-id="deutschland"]'],
  // Überlagen: Wissensfelder, Einstellungen, Meldungsverlauf
  ['lupe-geologie', 'firma-tipp', () => { lupeFuellen('geologie'); }, '#lupe'],
  ['lupe-fabrik', 'firma-tipp', () => { lupeFuellen('fabrik'); }, '#lupe'],
  ['lupe-leute', 'firma-tipp', () => { lupeFuellen('leute'); }, '#lupe'],
  ['einstellungen', 'firma-tipp', () => { einstFuellen(); }, '#einst'],
  ['verlauf', 'firma-tipp', () => { document.getElementById('toast-history-control')?.click(); }, '#toast-history-panel'],
];
const GROESSEN = [['h360', 360, 780, true], ['h412', 412, 915, true], ['pc', 1280, 720, false]];

const browser = await chromium.launch();
let n = 0;
for (const [gname, w, h, handy] of GROESSEN){
  const ctx = await browser.newContext({ viewport:{ width:w, height:h }, isMobile:handy, hasTouch:handy, reducedMotion:'reduce' });
  const page = await ctx.newPage();
  for (const [name, datei, schritt, sel] of FAELLE){
    const ls = await zustand(datei);
    await page.goto(url);
    await page.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
    await page.reload();
    await page.locator('#spielmenue-weiter').click();
    await page.waitForFunction(() => typeof S !== 'undefined' && typeof tempoSetzen === 'function');
    if (datei.startsWith('dorf')) await page.waitForFunction(() => document.querySelector('#siedlung:not([hidden]) .sd-kopf') && window.__erzweltSiedlung?.laeuft?.());
    await page.evaluate(datei => { tempoSetzen(0); if (datei.startsWith('dorf')) Object.defineProperty(document, 'visibilityState', {configurable:true, get:() => 'hidden'}); }, datei);
    await page.evaluate(schritt);
    await page.waitForTimeout(500);
    const ziel = sel || (name === 'start' ? '.expedition-karte:not([hidden])' : '#quest');
    if (['#blatt', '#lupe', '#einst', '#toast-history-panel'].includes(sel)) await page.evaluate(sel => { const b = document.querySelector(sel);
      Object.assign(b.style, {maxHeight:'none', height:'auto', overflow:'visible', transition:'none', transform:'none', top:'0', bottom:'auto', position:'absolute'});
      b.querySelectorAll('*').forEach(e => { const o = getComputedStyle(e).overflowY; if (o === 'auto' || o === 'scroll'){ e.style.overflow = 'visible'; e.style.maxHeight = 'none'; } }); }, sel);
    if (sel === '#seite') await page.evaluate(() => { const s = document.getElementById('seite'); Object.assign(s.style, {height:'auto', maxHeight:'none', overflow:'visible', bottom:'auto'});
      document.querySelectorAll('#seite *').forEach(e => { if (getComputedStyle(e).overflowY === 'auto') e.style.overflow = 'visible'; }); });
    await page.locator(ziel).screenshot({ path:`${ordner}/${gname}-${name}.png`, animations:'disabled' });
    n++;
  }
  await ctx.close();
}
await browser.close();
console.log(`${n} Bilder in ${ordner}`);
