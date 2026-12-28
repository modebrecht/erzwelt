// Lohnregler: wiederholtes Verstellen erzeugt keine Gratis-Zufriedenheit.
// Die Zufriedenheit nähert sich dem neuen Ziel erst an Spieltagen.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox","--no-proxy-server"]}:{})});
const page = await (await browser.newContext({viewport:{width:1280, height:720}})).newPage();
const fehler = []; page.on('pageerror', e => fehler.push(String(e)));
try {
  await page.goto(process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html');
  await page.locator('#spielmenue-neu').click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  await page.locator('.sd-startwahl').evaluate(d => { d.open = true; });
  await page.locator('.sd-code input').fill('GW4XR');
  await page.locator('.sd-code-einloesen').click();
  await page.locator('#d-wahlen').getByRole('button', {name:/^Mittel/}).click();
  if (await page.locator('#bilder-intro').isVisible()) await page.locator('#bilder-intro .intro-sprung').evaluate(b => b.click());
  const id = await page.evaluate(() => {
    tempoSetzen(0);
    const id = MINEN.find(m => m.mat === 'kupfer').id;
    S.minen[id] = {arbeiter:10,stufe:1,zufriedenheit:50,stillBis:0,malus:1,malusBis:0,ausbau:0};
    blattFuellen('mine', id); return id;
  });
  const klick = stufe => page.evaluate(([id, stufe]) => {
    const r=document.querySelector(`#blatt input[data-tun="lohn"][data-id="${id}"]`);r.value=stufe;r.dispatchEvent(new Event("input",{bubbles:true}));r.dispatchEvent(new Event("change",{bubbles:true}));
    return S.minen[id].zufriedenheit;
  }, [id, stufe]);
  let z = 50;
  for (let i = 0; i < 4; i++){ await klick(70); z = await klick(100); }
  assert.ok(z <= 50, `Hin- und Herschalten erhöht die Zufriedenheit auf ${z}`);
  assert.deepEqual(fehler, []);
  console.log('PASS Lohn umschalten: 4× senken und erhöhen bringt keine Gratis-Zufriedenheit (' + z + ')');
} finally { await browser.close(); }
