// Medaillen am Ende einer Etappe (Matty, 8.12.2026): Bronze = Etappenziel, dazu Silber und Gold.
// Einfach (laufendes Geschäft): Bronze ab 1.5 Mio, Silber ab 3 Mio, Gold ab 5 Mio. Jede Medaille braucht auch den Ruf.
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
      tempoSetzen(0); S.engpassKarte = true;
      // Wert fürs Etappenziel setzen (Einfach: laufendes Geschäft = Gewinn + Investitionen)
      window.__setze = X => { S.eingenommen += X - zielWert(); return zielWert(); };
    });
  };
  await laden();
  // Schwellen auf Einfach
  const schwellen = await page.evaluate(() => [S.schwierigkeit, zielGewinn(), ...[1499999, 1500000, 2999999, 3000000, 4999999, 5000000].map(medailleFuer)]);
  assert.deepEqual(schwellen, ['einfach', 1500000, null, 'bronze', 'bronze', 'silber', 'silber', 'gold']);
  // Mittel und Schwer: Etappengewinn mit Investitionen, Bronze 1 / Silber 2 / Gold 3 Mio
  assert.deepEqual(await page.evaluate(() => { const alt = S.schwierigkeit, r = ['mittel', 'schwer'].map(st => { S.schwierigkeit = st; return [zielGewinn(), ...[999999, 1000000, 2000000, 3000000].map(medailleFuer)]; }); S.schwierigkeit = alt; return r; }),
    [[1000000, null, 'bronze', 'silber', 'gold'], [1000000, null, 'bronze', 'silber', 'gold']]);
  // Zielseite unterwegs: 2.2 Mio → Bronze da, Silber fehlt noch 0.8 Mio
  const ziel = await page.evaluate(() => { __setze(2200000); seiteWechseln('ziel');
    // Medaillen-Weg: drei Stationen, die Figur «Du» bei 2.2 von 5 Mio (44 %)
    const du = document.querySelector('.medaillen-weg .weg-figur.du');
    const r = { medaillen:document.querySelectorAll('.medaillen-weg .station').length, da:document.querySelectorAll('.medaillen-weg .station.da').length,
      du:du ? parseFloat(du.style.getPropertyValue('--f')) : -1, satz:[...document.querySelectorAll('#seite .ort')].map(o => o.textContent).find(t => /Bis Silber/.test(t)) || '' };
    seiteWechseln('karte'); return r; });
  assert.equal(ziel.medaillen, 3); assert.equal(ziel.da, 1); assert.equal(ziel.du, 0.44);
  assert.match(ziel.satz, /Bis Silber fehlen noch CHF\s?800.000/);
  // Abschluss mit 3.4 Mio und Ruf 70: Silber
  const silber = await page.evaluate(() => { __setze(3400000); S.ruf = 70; rundeBeenden('etappe');
    return { ende:S.ende.medaille, geschafft:S.ende.geschafft, titel:document.querySelector('#d-titel').textContent,
      bild:!!document.querySelector('#d-text .abschluss-medaille svg.silber'), text:document.querySelector('#d-text').textContent }; });
  assert.deepEqual([silber.ende, silber.geschafft, silber.titel, silber.bild], ['silber', true, 'Etappenziel erreicht: Silber', true]);
  assert.match(silber.text, /Du hast Silber geholt!/);
  assert.match(silber.text, /Bronze ab 1.5 Mio, Silber ab 3 Mio, Gold ab 5 Mio\./);
  assert.match(silber.text, /Bis Gold fehlten dir noch CHF\s?1.600.000/);
  // Zertifikat: PDF entsteht mit Medaille im Kopf (abschluss-zertifikat.js) – hier: Download klappt ohne Fehler
  await page.evaluate(() => { modalOffen = false; document.getElementById('schleier').hidden = true; seiteWechseln('ziel'); });
  await page.locator('#zertifikat-name').fill('Lena');
  const [pdf] = await Promise.all([page.waitForEvent('download'), page.locator('#erzwelt-zertifikat-form').evaluate(f => f.requestSubmit())]);
  assert.match(pdf.suggestedFilename(), /^Erzwelt_Abschluss_Lena_Tag\d+\.pdf$/);
  // Spielstand: Feld medaille übersteht die Prüfung
  assert.equal(await page.evaluate(() => spielstandZustand(JSON.parse(JSON.stringify(S))).ende.medaille), 'silber');
  // Genug Geld, aber Ruf zu tief: keine Medaille, Ruf rot im Stand-Kasten (Abschluss kompakt, 9.12.2026)
  await laden();
  const ruf = await page.evaluate(() => { __setze(6000000); S.ruf = 50; rundeBeenden('etappe');
    return { ende:S.ende.medaille, geschafft:S.ende.geschafft, titel:document.querySelector('#d-titel').textContent,
      keine:!document.querySelector('#d-text .abschluss-medaille') && !!document.querySelector('#d-text .abschluss-stand .fuss .nein') }; });
  assert.deepEqual(ruf, { ende:null, geschafft:false, titel:'Etappenziel verfehlt', keine:true });
  // Gold
  await laden();
  const gold = await page.evaluate(() => { __setze(5200000); S.ruf = 75; rundeBeenden('etappe'); return [S.ende.medaille, document.querySelector('#d-text').textContent.includes('Gold: Mehr geht nicht!')]; });
  assert.deepEqual(gold, ['gold', true]);
  assert.deepEqual(fehler, []);
  console.log('PASS Medaillen: Einfach 1.5 / 3 / 5 Mio, Mittel und Schwer 1 / 2 / 3 Mio, Ruf nötig, Zielseite und Abschluss');
} finally { await browser.close(); }
