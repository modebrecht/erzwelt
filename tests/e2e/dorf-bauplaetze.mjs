// Standortempfehlung ist reine Anzeige, 2D und 3D verwenden dieselben Daten.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const url = process.env.ERZWELT_URL || 'http://127.0.0.1:4173/index.html';
const errors = [];
try {
  for (const [width,height,drei] of [[390,844,false],[1280,720,false],[390,844,true]]) {
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(url+(drei?'?dorf3d=1':''));
    await page.locator('#spielmenue-neu').click();
    if(await page.locator('#bilder-intro').isVisible()) await page.keyboard.press('Escape');
    await page.getByRole('button',{name:/Einfach/}).filter({visible:true}).first().click();
    await page.locator('[data-sd-tun="name-los"]').click();
    if(drei) await page.waitForFunction(()=>__erzweltDorf3d.info().aktiv,null,{timeout:15000});
    const test=await page.evaluate(()=>{
      const A=__erzweltSiedlung,z=S.siedlung; z.seed=849674413;z.typ=A.neueKarte(z.seed); z.gefaellt=1;z.holz=59;z.wasser=100;z.nahrung=100;
      // Erreichbare Lichtungen der echten Startkarte; für einen reproduzierbaren Vergleich
      // setzen wir im Test ein einziges angrenzendes Feld bei Bedarf auf Wasser.
      const freie=()=>[...A.erreicht()].filter(i=>'lg'.includes(z.typ[i])&&!z.geb[i]&&i!==z.nachbar);
      let f=freie(); const wasser=i=>A.nachbarn(i).some(j=>z.typ[j]==='b');
      if(!f.some(wasser)||f.every(wasser)){
        const pair=f.flatMap(i=>A.nachbarn(i).map(j=>[i,j])).find(([i,j])=>!z.geb[j]&&j!==A.START&&f.some(k=>k!==i&&k!==j&&!A.nachbarn(k).includes(j)));
        if(pair){const t=z.typ.split('');t[pair[1]]='b';z.typ=t.join('');}
      }
      A.tun('abwaehlen'); f=freie();
      return {gute:f.filter(wasser),normal:f.filter(i=>!wasser(i))};
    });
    assert.ok(test.gute.length&&test.normal.length,'gemischte Brunnenplätze');
    const check=async(g)=>{
      await page.waitForFunction(g=>__erzweltSiedlung.zustand3d().bauplatzAnzeige?.g===g,g);
      const data=await page.evaluate(()=>__erzweltSiedlung.zustand3d().bauplatzAnzeige);
      assert.ok(data.felder.some(f=>f.gut));
      assert.ok(data.felder.filter(f=>f.label).length<=3);
      assert.equal(await page.locator('.sd-feld.sd-standort-gut').count(),data.felder.filter(f=>f.gut).length);
      assert.equal(await page.locator('.sd-feld.sd-standort-normal').count(),data.felder.filter(f=>!f.gut).length);
      if(drei){
        await page.waitForFunction(()=>__erzweltDorf3d.info().bauplaetze>0&&__erzweltDorf3d.info().bauplatzLabels>0);
      }
      return data;
    };
    let daten=await check('brunnen');
    assert.deepEqual(daten.felder.filter(f=>f.gut).map(f=>f.i).sort((a,b)=>a-b),test.gute.sort((a,b)=>a-b));
    assert.ok(daten.felder.filter(f=>f.label).every(f=>/50\/min/.test(f.label)));
    // Auswahl eines weniger guten Platzes bleibt zulässig; Vorschau zeigt den tatsächlichen Ertrag.
    await page.evaluate(i=>__erzweltSiedlung.feldTippen(i),test.normal[0]);
    assert.match(await page.locator('[data-wert="brunnen"] .sd-rate').innerText(),/33\/min/);
    assert.equal(await page.locator('[data-wert="brunnen"]').isEnabled(),true);
    await page.evaluate(()=>__erzweltSiedlung.tun('abwaehlen'));
    await page.evaluate(i=>__erzweltSiedlung.feldTippen(i),test.gute[0]);
    assert.match(await page.locator('[data-wert="brunnen"] .sd-rate').innerText(),/50\/min/);
    assert.match(await page.locator('[data-wert="brunnen"] .sd-standort-info').innerText(),/Am Bach: \+50 %/);
    const textInKarte = async () => assert.ok(await page.locator('.sd-bau .sd-standort-info').evaluateAll(es=>es.every(e=>{
      const r=e.getBoundingClientRect(), b=e.closest('button').getBoundingClientRect();
      return r.left>=b.left-.5 && r.right<=b.right+.5 && r.bottom<=b.bottom+.5;
    })), 'Standorttexte bleiben in der Baukarte');
    await textInKarte();
    if(process.env.BAUPLATZ_SCREENSHOT) await page.screenshot({path:process.env.BAUPLATZ_SCREENSHOT+'-brunnen-'+width+'-'+drei+'.png'});
    // Jäger: die Eingabe bestimmt nur den Bauplatz, nicht die Erzeugung.
    await page.evaluate(i=>{
      const A=__erzweltSiedlung,z=S.siedlung;
      z.geb[i]='brunnen'; z.holz=49; A.tun('abwaehlen');
    },test.gute[0]);
    daten=await check('jaeger');
    const jagd=await page.evaluate(()=>{const A=__erzweltSiedlung,z=S.siedlung,d=A.zustand3d().bauplatzAnzeige;
      const n=i=>Math.min(A.werte.jaegerWald,[...Array(A.N).keys()].filter(j=>'wd'.includes(z.typ[j])&&A.abstand(i,j)<=2).length);
      const max=Math.max(...d.felder.map(f=>n(f.i)));return d.felder.every(f=>f.gut===(max>0&&n(f.i)===max));});
    assert.ok(jagd);
    // Holzfäller-Aufgabe nach Hütte und Beil: mehr erreichbare Waldstücke, keine erfundene Produktionssteigerung.
    await page.evaluate(()=>{
      const A=__erzweltSiedlung,z=S.siedlung;
      for(const g of ['jaeger','huette']){
        const i=[...A.erreicht()].find(i=>'lg'.includes(z.typ[i])&&!z.geb[i]&&i!==z.nachbar);
        z.geb[i]=g;
      }
      z.axt=1;z.holz=49;A.tun('abwaehlen');
    });
    daten=await check('holzfaeller');
    const holz=await page.evaluate(()=>{const A=__erzweltSiedlung,z=S.siedlung,d=A.zustand3d().bauplatzAnzeige;
      const n=i=>[...Array(A.N).keys()].filter(j=>'wd'.includes(z.typ[j])&&!z.liste.includes(j)&&A.abstand(i,j)<=2).length;
      const max=Math.max(...d.felder.map(f=>n(f.i)));return d.felder.every(f=>f.gut===(max>0&&n(f.i)===max));});
    assert.ok(holz);
    await page.evaluate(i=>__erzweltSiedlung.feldTippen(i),daten.beste[0]);
    assert.match(await page.locator('[data-wert="holzfaeller"] .sd-standort-info').innerText(),/Waldfelder/);
    assert.equal(await page.locator('[data-wert="holzfaeller"]').isEnabled(),true);
    await textInKarte();
    console.log(width+'×'+height+' '+(drei?'3D':'2D')+': Brunnen, Jäger, Holzfäller OK');
    if(process.env.BAUPLATZ_SCREENSHOT) await page.screenshot({path:process.env.BAUPLATZ_SCREENSHOT+'-'+width+'-'+drei+'.png'});
    await page.close();
  }
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
