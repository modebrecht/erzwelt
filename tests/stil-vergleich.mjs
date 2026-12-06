// Stil-Vergleich: berechnete Stilwerte (auch Animationen) aller Orte auf der Karte in vielen Zuständen.
// Die Vergleichsbilder (ui-vergleich.mjs) sehen keine Animationen; dieser Vergleich schon.
// Aufruf: node tests/stil-vergleich.mjs <datei.json>  ·  Vergleich: node tests/stil-vergleich.mjs --vergleich a.json b.json
import { chromium } from 'playwright';
import { readFile, writeFile } from 'node:fs/promises';

if (process.argv[2] === '--vergleich'){
  const [a, b] = await Promise.all(process.argv.slice(3, 5).map(async f => JSON.parse(await readFile(f, 'utf8'))));
  let n = 0;
  for (const fall of Object.keys(a)){
    const x = a[fall], y = b[fall] || {};
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])){
      if (x[k] !== y[k]){ if (n < 40) console.log(`${fall} · ${k}\n   vorher: ${x[k]}\n   nachher: ${y[k]}`); n++; }
    }
  }
  console.log(n ? `${n} Unterschiede` : 'gleich');
  process.exit(n ? 1 : 0);
}

const aus = process.argv[2] || '/tmp/stil.json';
const zustand = JSON.parse(await readFile(new URL('./zustaende/firma-tipp.json', import.meta.url), 'utf8'));
const EIGENSCHAFTEN = ['display', 'visibility', 'position', 'width', 'height', 'z-index', 'content',
  'animation-name', 'animation-duration', 'animation-delay', 'animation-iteration-count', 'animation-timing-function',
  'animation-fill-mode', 'animation-play-state', 'transition-property', 'transition-duration', 'font-size', 'pointer-events'];

// Zustände der Orte: im Bau, neu eröffnet, ohne Personal, Streik, gerade fertig
const VORBEREITEN = () => {
  S.fabriken[0].restbau = 5;
  const m = Object.keys(S.minen);
  if (m[1]) S.minen[m[1]].arbeiter = 0;
  if (m[2]){ S.minen[m[2]].stillBis = S.tag + 5; notiz('Streik in ' + (MINEN.find(x => x.id === m[2])?.ort || ''), 'alarm'); }
  if (typeof frischePins !== 'undefined' && frischePins?.set) frischePins.set(m[0], Date.now());
  zeichnen();
};
const ABLESEN = eig => {
  const out = {};
  document.querySelectorAll('#welt .pin').forEach((pin, i) => {
    const name = (pin.dataset.pin || '') + ':' + (pin.dataset.id || i);
    const walk = (el, pfad) => {
      for (const pseudo of [null, '::before', '::after']){
        const cs = getComputedStyle(el, pseudo);
        if (pseudo && (cs.content === 'none' || cs.content === 'normal')) continue;
        out[name + ' ' + pfad + (pseudo || '')] = eig.map(p => cs.getPropertyValue(p)).join(' | ');
      }
      [...el.children].forEach((k, j) => walk(k, pfad + '>' + (k.getAttribute('class') || k.tagName).split(' ')[0] + j));
    };
    walk(pin, (pin.getAttribute('class') || '').split(' ').sort().join('.'));
  });
  return out;
};

const browser = await chromium.launch();
const ergebnis = {};
for (const bewegung of ['no-preference', 'reduce']) for (const anim of [0, 1, 2]){
  const page = await browser.newPage({ viewport:{ width:1280, height:720 }, reducedMotion:bewegung });
  await page.goto('http://127.0.0.1:4173/index.html');
  await page.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); }, zustand);
  await page.reload();
  await page.locator('#spielmenue-weiter').click();
  await page.waitForFunction(() => typeof zeichnen === 'function' && typeof S !== 'undefined');
  await page.evaluate(anim => { tempoSetzen(0); OPT.anim = anim; document.body.dataset.anim = String(anim); }, anim);
  await page.evaluate(VORBEREITEN);
  await page.waitForTimeout(400);
  ergebnis[`${bewegung}/anim${anim}`] = await page.evaluate(ABLESEN, EIGENSCHAFTEN);
  await page.close();
}
await browser.close();
await writeFile(aus, JSON.stringify(ergebnis));
console.log(`${Object.values(ergebnis).reduce((s, x) => s + Object.keys(x).length, 0)} Werte in ${aus}`);
