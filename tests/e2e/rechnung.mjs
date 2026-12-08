// Schnelle Rechenprüfung: Stimmen die Zahlen, die das Spiel zeigt, mit der Rechnung im Code überein?
// Ein Seitenaufruf pro Teil, keine Spielzeit. Dauer: wenige Sekunden.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless:true });
const page = await browser.newPage({ viewport:{ width:412, height:915 }, isMobile:true, hasTouch:true, reducedMotion:'reduce' });
const fehler = [];
page.on('pageerror', e => fehler.push(e.message));
const url = 'http://127.0.0.1:4173/index.html';

async function neu(code, stufe){
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('#spielmenue-neu').click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  if (code){ await page.locator('.sd-code input').fill(code); await page.locator('.sd-code-einloesen').click(); }
  await page.locator('#d-wahlen').getByRole('button', { name:new RegExp('^' + stufe) }).click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
}

try {
  /* ---------- Dorf: Bauliste zeigt den Ertrag genau dieses Felds ---------- */
  await neu('BZ7KQ', 'Einfach');   // Bronzezeit: fertiges Dorf, volle Bauliste
  await page.locator('[data-sd-tun="name-los"]').click();
  const dorf = await page.evaluate(() => {
    const A = __erzweltSiedlung, z = S.siedlung, W = A.werte;
    z.holz = 100;
    const amBach = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i] && A.nachbarn(i).some(j => z.typ[j] === 'b'));
    const ohneBach = [...A.erreicht()].find(i => z.typ[i] === 'l' && !z.geb[i] && !A.nachbarn(i).some(j => z.typ[j] === 'b'));
    const rate = i => { A.tun('abwaehlen'); A.feldTippen(i); return document.querySelector('.sd-bau[data-wert="brunnen"] .sd-rate')?.innerText.replace(/\s+/g, ''); };
    return { bach:amBach !== undefined ? rate(amBach) : null, ohne:ohneBach !== undefined ? rate(ohneBach) : null,
      sollBach:Math.round(W.brunnen * W.brunnenBach * 60), sollOhne:Math.round(W.brunnen * 60) };
  });
  if (dorf.bach) assert.equal(dorf.bach, `+${dorf.sollBach}/min`, 'Brunnen am Bach');
  if (dorf.ohne) assert.equal(dorf.ohne, `+${dorf.sollOhne}/min`, 'Brunnen ohne Bach');
  assert.ok(dorf.bach || dorf.ohne, 'Bauliste mit Brunnen gefunden');

  /* ---------- Firma ---------- */
  for (const [stufe, rabatt, ziel] of [['Einfach', 0.7, 1500000], ['Mittel', 0.5, 1000000], ['Schwer', 0.5, 1000000]]){   // Ziel = Bronze (MEDAILLEN im Kern)
    // Schwer ist erst nach einem gewonnenen Mittel frei: Mittel starten und die Stufe setzen
    await neu('GW4XR', stufe === 'Schwer' ? 'Mittel' : stufe);
    const r = await page.evaluate(stufe => {
      tempoSetzen(0); delete S.nebel; S.schwierigkeit = stufe.toLowerCase();
      // Quiz-Rabatt: richtig beim ersten Versuch → Verbesserungen im Feld billiger
      const seg = WISSEN[0], perk = seg.perks[0];
      S.wissenQuiz = {}; const voll = perkKosten(perk);
      S.wissenQuiz[seg.id] = 1; const billig = perkKosten(perk);
      S.wissenQuiz[seg.id] = 2; const spaet = perkKosten(perk);
      // Lohn: Summe der Stationen = lohnsumme()
      S.tutorial = TUTORIAL.length;
      const m = MINEN[0]; S.minen[m.id] = {arbeiter:12, stufe:1, zufriedenheit:60, stillBis:0, malus:1, malusBis:0, ausbau:0, sicherheit:true, nachweis:true};
      S.raff = {}; S.fabriken = []; S.verkaeufer = 3; S.arbeiterGesamt = 15;
      const sollLohn = 12 * LAND[m.land].lohn * LOHNSTUFE[1].faktor + 3 * VERKAUF_LOHN;
      // Anzeige im Fenster der Rohstoffquelle
      blattFuellen('mine', m.id);
      const kachel = [...document.querySelectorAll('#blatt .wert')].find(w => /Lohnkosten/.test(w.innerText))?.querySelector('b')?.innerText;
      blattZu();
      seiteWechseln('ziel'); const zielText = document.getElementById('seite')?.innerText || ''; seiteWechseln('karte');
      return { voll, billig, spaet, kosten:perk.kosten, lohn:lohnsumme(), sollLohn, kachel, kachelSoll:chf(12 * LAND[m.land].lohn * LOHNSTUFE[1].faktor),
        ziel:zielGewinn(), zielImText:zielText.replace(/\s/g, '').includes(chf(zielGewinn()).replace(/\s/g, '')),
        pe:[1, 2, 3, 4, 5].map(s => { S.produktForschung = {stufen:{kabel:s}, fortschritt:{}, forscher:null, ziel:null}; return window.__erzweltProduktentwicklung.faktor('kabel'); }) };
    }, stufe);
    assert.equal(r.voll, r.kosten, `${stufe}: ohne Quiz voller Preis`);
    assert.equal(r.billig, Math.round(r.kosten * (1 - rabatt) / 100) * 100, `${stufe}: Rabatt ${rabatt * 100} %`);
    assert.equal(r.spaet, r.kosten, `${stufe}: nach Fehlversuch kein Rabatt`);
    assert.ok(Math.abs(r.lohn - r.sollLohn) < 1, `${stufe}: Lohnsumme ${r.lohn} ≠ ${r.sollLohn}`);
    assert.equal(r.kachel?.replace(/\s/g, ''), r.kachelSoll.replace(/\s/g, ''), `${stufe}: Kachel Lohnkosten`);
    assert.equal(r.ziel, ziel, `${stufe}: Etappenziel`);
    assert.ok(r.zielImText, `${stufe}: Reiter Ziel nennt das Etappenziel`);
    assert.deepEqual(r.pe, [1, 1.05, 1.10, 1.15, 1.20], `${stufe}: Preisfaktor Produktentwicklung`);
  }
  assert.deepEqual(fehler, []);
  console.log('rechnung: Dorf-Ertrag, Quiz-Rabatt, Lohn, Etappenziel, Preisfaktor stimmen');
} finally {
  await browser.close();
}
