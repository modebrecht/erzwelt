// Kein unnötiger horizontaler Überlauf durch die 44 px grosse X-Tippfläche;
// bei fehlendem Holz keine irreführende Wartezeit, wenn niemand Holz fällt.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? {
  executablePath:process.env.CHROMIUM_PATH, args:['--no-sandbox']
} : {});
const url = process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html';
const fehler = [];
try {
  for (const [width, height] of [[1363,936],[1280,720],[412,915],[360,780],[740,360]]) {
    const page = await browser.newPage({viewport:{width,height}, reducedMotion:'reduce'});
    page.on('pageerror', e => fehler.push(String(e)));
    await page.goto(url);
    await page.locator('#spielmenue-neu').click();
    if (await page.locator('#bilder-intro').isVisible()) await page.keyboard.press('Escape');
    await page.getByRole('button',{name:/Einfach/}).filter({visible:true}).first().click();
    if (await page.locator('#bilder-intro').isVisible()) await page.keyboard.press('Escape');
    await page.locator('[data-sd-tun="name-los"]').click();
    // Reproduzierbarer Tutorialzustand: Brunnen und Jäger gebaut, Hütte fehlt.
    const ziele = await page.evaluate(() => {
      const A=__erzweltSiedlung,z=S.siedlung;
      const freie=[...A.erreicht()].filter(i=>z.typ[i]==='l'&&!z.geb[i]);
      z.gefaellt=1; z.holz=51;
      const brunnen=A.engpaesse().holz?.g;
      z.geb[freie[0]]='brunnen';
      const feld=A.engpaesse().holz?.g;
      z.geb[freie[1]]='jaeger';
      const huette=A.engpaesse().holz?.g;
      z.holz=5; A.feldTippen(freie[2]);
      return [brunnen,feld,huette];
    });
    assert.deepEqual(ziele,['brunnen','feld','huette']);
    const keinUeberlauf = async selector => {
      const el=page.locator(selector);
      assert.equal(await el.evaluate(e=>e.scrollWidth-e.clientWidth),0, width+'×'+height+' '+selector);
    };
    await page.waitForFunction(()=>document.querySelector('.sd-eta')?.textContent.includes('Weitere Bäume fällen'));
    assert.equal(await page.evaluate(()=>__erzweltSiedlung.aktuellerSchritt()),'huette');
    await keinUeberlauf('.sd-panel'); await keinUeberlauf('.sd-aufgabe');
    for (const chip of ['holz','wasser','nahrung','leute']) {
      await page.locator('[data-sd-chip="'+chip+'"]').dispatchEvent('click');
      await keinUeberlauf('.sd-panel');
      if (await page.locator('.sd-blase').isVisible()) {
        await keinUeberlauf('.sd-blase');
        await page.locator('.sd-blase [data-sd-tun="blase-zu"]').dispatchEvent('click');
      }
    }
    // Echte Fällung erzeugt historischen Ertrag. Danach muss der Hinweis auf
    // einen neuen Auftrag warten, statt einen Countdown aus diesem Ertrag vorzutäuschen.
    const probe = await page.evaluate(() => {
      const A=__erzweltSiedlung,z=S.siedlung;
      const wald=()=>[...Array(A.N).keys()].filter(i=>'wd'.includes(z.typ[i])&&A.nachbarn(i).some(j=>A.erreicht().has(j)));
      const w=wald()[0]; z.holz=0; z.leute=3; z.wasser=100; z.nahrung=100;
      const typ=z.typ[w], vorher=z.gefaellt, ertrag=A.werte.ertrag[typ];
      A.tun('faellen',w); 
      for(let k=0;k<45 && z.gefaellt===vorher;k++) A.schritt(1);
      A.tun('abwaehlen');
      const ohne=document.querySelector('.sd-eta')?.textContent;
      const zweiter=wald()[0]; A.tun('faellen',zweiter);
      const mit=document.querySelector('.sd-eta')?.textContent;
      A.tun('faellen',zweiter);
      const gestoppt=document.querySelector('.sd-eta')?.textContent;
      return {gefaellt:z.gefaellt-vorher,ertrag,ohne,mit,gestoppt};
    });
    assert.equal(probe.gefaellt,1);
    assert.match(probe.ohne,/Weitere Bäume fällen/);
    assert.match(probe.mit,/Bei weiterem Fällen: ≈|Weiter Bäume fällen lassen/);
    assert.match(probe.gestoppt,/Weitere Bäume fällen/);
    await keinUeberlauf('.sd-aufgabe');

    // Fast volles Lager: erst unter der Schwelle, dann oberhalb (Basis 60).
    await page.evaluate(() => {
      const A=__erzweltSiedlung,z=S.siedlung; z.holz=49; z.liste=[];
      A.tun('abwaehlen'); A.tun('blase-zu');
    });
    assert.notEqual(await page.evaluate(()=>__erzweltSiedlung.engpaesse().holz?.art),'lager-bau');
    await page.evaluate(()=>{ S.siedlung.holz=51; __erzweltSiedlung.tun('abwaehlen'); });
    await page.waitForFunction(()=>!document.querySelector('.sd-blase').hidden &&
      !!document.querySelector('.sd-blase [data-sd-tun="holzziel-zeigen"]'));
    assert.match(await page.locator('.sd-blase').innerText(),/Genug Holz! Als Nächstes: Hütte bauen/);
    assert.equal(await page.evaluate(()=>S.siedlung.holzBauHinweisGesehen),true);
    await keinUeberlauf('.sd-blase');
    await page.locator('.sd-blase [data-sd-tun="blase-zu"]').dispatchEvent('click');
    await page.waitForTimeout(350);
    assert.equal(await page.locator('.sd-blase').isVisible(),false,'kein wiederholtes Popup');
    // Manuell jederzeit wieder aufrufbar, Aktion markiert nur einen Bauplatz.
    await page.locator('[data-sd-chip="holz"]').dispatchEvent('click');
    const bau = await page.evaluate(() => {
      const A=__erzweltSiedlung,z=S.siedlung;
      const vorher={holz:z.holz,zahl:Object.values(z.geb).filter(g=>g==='huette').length};
      document.querySelector('[data-sd-tun="holzziel-zeigen"]').click();
      const button=document.querySelector('.sd-bau.sd-zeig[data-wert="huette"]');
      const unveraendert=z.holz===vorher.holz&&Object.values(z.geb).filter(g=>g==='huette').length===vorher.zahl;
      const bereit=!!button&&!button.disabled;
      button?.click();
      return {unveraendert,bereit,gebaut:Object.values(z.geb).filter(g=>g==='huette').length-vorher.zahl,
        kosten:vorher.holz-z.holz,naechster:A.aktuellerSchritt(),save:A.pruefen(JSON.parse(JSON.stringify(z)))};
    });
    assert.deepEqual(bau,{unveraendert:true,bereit:true,gebaut:1,kosten:30,naechster:'axt',save:true});
    // Nach der Hütte gilt die Beil-Aufgabe, nicht der alte Bauhinweis.
    await page.evaluate(()=>{ S.siedlung.holz=60; __erzweltSiedlung.tun('abwaehlen'); });
    assert.equal(await page.evaluate(()=>__erzweltSiedlung.engpaesse().holz?.art),'lager-axt');
    assert.equal(await page.locator('.sd-blase').isVisible(),false,'bereits gezeigter Hinweis bleibt geschlossen');
    await page.locator('[data-sd-chip="holz"]').dispatchEvent('click');
    assert.match(await page.locator('.sd-blase').innerText(),/Verbessere jetzt dein Beil/);
    const axtVor=await page.evaluate(()=>S.siedlung.axt);
    await page.locator('[data-sd-tun="holzziel-zeigen"]').dispatchEvent('click');
    assert.equal(await page.evaluate(()=>S.siedlung.axt),axtVor,'Beil nicht automatisch verbessern');
    console.log(width+'×'+height,probe,bau);
    await page.close();
  }
  assert.deepEqual(fehler,[]);
  console.log('dorf-fenster-holz: ok');
} finally { await browser.close(); }
