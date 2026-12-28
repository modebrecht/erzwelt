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
      const n=i=>{let front=[i],seen=new Set(front);
        for(let d=0;d<4;d++){const next=[];for(const k of front)for(const j of A.nachbarn(k))
          if(!seen.has(j)&&('lgwdh'.includes(z.typ[j])||(z.typ[j]==='b'&&z.geb[j]==='bruecke'))){seen.add(j);next.push(j);}
          front=next;}
        return [...seen].filter(j=>'wd'.includes(z.typ[j])&&!z.liste.includes(j)).length;};
      const max=Math.max(...d.felder.map(f=>n(f.i)));return d.felder.every(f=>f.gut===(max>0&&n(f.i)===max));});
    assert.ok(holz);
    await page.evaluate(i=>__erzweltSiedlung.feldTippen(i),daten.beste[0]);
    assert.match(await page.locator('[data-wert="holzfaeller"] .sd-standort-info').innerText(),/Waldfelder/);
    assert.equal(await page.locator('[data-wert="holzfaeller"]').isEnabled(),true);
    await textInKarte();
    // Tatsächliche Ernte: vier Felder sind erreichbar, fünf nicht. Normaler Nachwuchs bleibt im Umkreis 2.
    const reichweite=await page.evaluate(i=>{
      const A=__erzweltSiedlung,z=S.siedlung;
      z.geb[i]='holzfaeller';z.leute=10;z.liste=[];z.arbeit={};z.holz=10;z.wasser=200;z.nahrung=200;
      const t=z.typ.split('');
      for(let j=0;j<A.N;j++) if(!z.geb[j]&&A.abstand(i,j)<=5)t[j]='l';
      const bei=d=>[...Array(A.N).keys()].find(j=>A.abstand(i,j)===d&&!z.geb[j]);
      const vier=bei(4),fuenf=bei(5);
      t[vier]='w';t[fuenf]='w';z.typ=t.join('');
      const ziel=A.holzfaellerZiel(i);
      A.schritt(1);
      const arbeit=z.arbeit[vier];
      for(let k=0;k<32;k++)A.schritt(.5);
      const pflanz=A.pflanzOrt(i);
      return {ziel,vier,fuenf,arbeit,gefaellt:z.typ[vier]==='l',ausserhalb:z.typ[fuenf]==='w',keinWeiteresZiel:A.holzfaellerZiel(i)===undefined,pflanzNah:pflanz!==undefined&&A.abstand(i,pflanz)<=2,reichweite:A.werte.holzfaellerReichweite,kosten:A.werte.kosten.holzfaeller};
    },daten.beste[0]);
    assert.equal(reichweite.reichweite,4);
    assert.equal(reichweite.kosten,40);
    assert.equal(reichweite.ziel,reichweite.vier);
    assert.ok(Math.abs(reichweite.arbeit-.9)<1e-8,'Fälltempo mit Steinbeil bleibt gleich');
    assert.ok(reichweite.gefaellt&&reichweite.ausserhalb&&reichweite.keinWeiteresZiel&&reichweite.pflanzNah,JSON.stringify(reichweite));
    // Verbesserung über die Gebäudekarte: bei 24 Holz gesperrt, ab 25 kaufbar, einmalig und gespeichert.
    const upgrade=page.locator('[data-sd-tun="upg"][data-wert="holztransport"]');
    await page.evaluate(i=>{const A=__erzweltSiedlung;tempoSetzen(0);S.siedlung.holz=24;A.tun('abwaehlen');A.feldTippen(i);},daten.beste[0]);
    assert.equal(await upgrade.isDisabled(),true);
    assert.match(await page.locator('.sd-panel').innerText(),/Reichweite: 4 Felder/);
    await page.evaluate(i=>{const A=__erzweltSiedlung;S.siedlung.holz=60;A.tun('abwaehlen');A.feldTippen(i);},daten.beste[0]);
    assert.equal(await upgrade.isEnabled(),true);
    assert.match(await page.locator('.sd-panel .sd-upg-wirkung').innerText(),/4 → 5 Felder/);
    const preis=await upgrade.evaluate(b=>{S.siedlung.holz=60;b.click();return 60-S.siedlung.holz;});
    assert.equal(preis,25);
    assert.equal(await upgrade.count(),0);
    assert.match(await page.locator('.sd-panel').innerText(),/Reichweite: 5 Felder/);
    const gekauft=await page.evaluate(i=>{const A=__erzweltSiedlung,z=S.siedlung;const t=z.typ.split('');
      for(let j=0;j<A.N;j++)if(!z.geb[j]&&A.abstand(i,j)<=6)t[j]='l';
      const bei=d=>[...Array(A.N).keys()].find(j=>A.abstand(i,j)===d&&!z.geb[j]),fuenf=bei(5),sechs=bei(6);
      t[fuenf]='w';t[sechs]='w';z.typ=t.join('');z.arbeit={};z.liste=[];
      const vor=z.holz, ziel=A.holzfaellerZiel(i); A.tun('upg','holztransport');const erneut=vor-z.holz;
      A.schritt(1);const arbeit=z.arbeit[fuenf];
      for(let k=0;k<33;k++)A.schritt(.5);
      const neu=A.pruefen(JSON.parse(JSON.stringify(z)));
      return {erneut,nochmal:z.upg.holztransport,ziel,fuenf,arbeit,gefaellt:z.typ[fuenf]==='l',ausserhalb:z.typ[sechs]==='w',keinWeiteresZiel:A.holzfaellerZiel(i)===undefined,neu};
    },daten.beste[0]);
    assert.equal(gekauft.erneut,0);
    assert.equal(gekauft.nochmal,true);
    assert.equal(gekauft.ziel,gekauft.fuenf);
    assert.ok(Math.abs(gekauft.arbeit-.9)<1e-8);
    assert.ok(gekauft.gefaellt&&gekauft.ausserhalb&&gekauft.keinWeiteresZiel&&gekauft.neu,JSON.stringify(gekauft));
    console.log(width+'×'+height+' '+(drei?'3D':'2D')+': Brunnen, Jäger, Holzfäller OK');
    if(process.env.BAUPLATZ_SCREENSHOT) await page.screenshot({path:process.env.BAUPLATZ_SCREENSHOT+'-'+width+'-'+drei+'.png'});
    await page.close();
  }
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
