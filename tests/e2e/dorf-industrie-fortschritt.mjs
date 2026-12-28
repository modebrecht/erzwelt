// Test the displayed prerequisites against actual industrial production and sale.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--no-proxy-server','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const url=process.env.ERZWELT_URL||'http://127.0.0.1:4173/index.html';
const errors=[];
async function setup(page,basis,drei){
  page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>window.__ohneWinterkarte=true);
  await page.goto(basis+(drei?'?dorf3d=1':''));
  await page.locator('#spielmenue-neu').click();
  if(await page.locator('#bilder-intro').isVisible())await page.keyboard.press('Escape');
  await page.getByRole('button',{name:/Einfach/}).filter({visible:true}).first().click();
  await page.locator('[data-sd-tun="name-los"]').click();
  if(drei)await page.waitForFunction(()=>__erzweltDorf3d.info().aktiv,null,{timeout:30000});
  return page.evaluate(()=>{
    tempoSetzen(0);
    const A=__erzweltSiedlung,z=S.siedlung;
    const [rad,s1,s2,s3,dampf]=A.nachbarn(A.START);
    const t=z.typ.split('');
    for(const i of [rad,s1,s2,s3,dampf,A.START])t[i]='l';
    Object.assign(z,{epoche:4,typ:t.join(''),geb:{[A.START]:'feuer',[rad]:'wasserrad',[s1]:'spinnerei',[s2]:'spinnerei'},leute:1,maxLeute:3,axt:4,holz:55,wasser:200,nahrung:200,baumwolle:25,garn:4,franken:20,frankenGesamt:0,kohle:0,jahr:0,winterOk:true,liste:[],arbeit:{},nachbar:0});
    A.tun('abwaehlen');A.tun('aufgabe-auf');
    assertStep();
    function assertStep(){if(A.aktuellerSchritt()!=='verkaufen')throw Error(A.aktuellerSchritt());}
    return {rad,s1,s2,s3,dampf,text:document.querySelector('.sd-aufgabe').innerText};
  });
}
try{
  if(process.env.INDUSTRIE_VORHER){
    const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce'});
    await setup(p,process.env.INDUSTRIE_VORHER,false);
    if(process.env.INDUSTRIE_SCREENSHOT)await p.locator('.sd-aufgabe').screenshot({path:process.env.INDUSTRIE_SCREENSHOT+'-Vorher.png'});
    await p.close();
  }
  for(const [width,height,drei] of [[360,780,false],[390,844,process.env.INDUSTRIE_3D==='1'],[1280,720,false]]){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,reducedMotion:'reduce'});
    const f=await setup(page,url,drei), auf=page.locator('.sd-aufgabe');
    assert.match(f.text,/Spinnereien: 1\/2/);assert.match(f.text,/Baumwolle: 25/);assert.match(f.text,/Garn: 4\/10/);
    assert.match(f.text,/Arbeiter fehlen/);
    assert.equal(await auf.evaluate(e=>e.scrollWidth<=e.clientWidth),true);
    if(process.env.INDUSTRIE_SCREENSHOT&&width===390&&!drei)await auf.screenshot({path:process.env.INDUSTRIE_SCREENSHOT+'-Nachher.png'});
    const update=async(obj,extra={})=>page.evaluate(({v,extra})=>{
      const z=S.siedlung,A=__erzweltSiedlung;
      Object.assign(z,{garn:0},v);Object.assign(z.geb,extra);A.tun('abwaehlen');
      return document.querySelector('.sd-aufgabe').innerText;
    },{v:obj,extra});
    assert.match(await update({leute:2}),/Spinnereien: 2\/2/);
    assert.match(await update({leute:3},{[f.s3]:'spinnerei'}),/Spinnereien: 2\/3/);
    assert.match(await update({}),/Zu wenig Kraft/);
    const winter=await page.evaluate(()=>__erzweltSiedlung.werte.sommerS+1);
    assert.match(await update({jahr:winter}),/Spinnereien: 0\/3/);
    assert.match(await update({}),/Im Frühling dreht sich das Wasserrad wieder/);
    assert.match(await update({kohle:5,leute:4},{[f.dampf]:'dampf'}),/Spinnereien: 2\/3/);
    assert.match(await update({}),/Wasser 0, Dampf 2/);
    assert.match(await update({kohle:0}),/Kohle fehlt/);
    assert.match(await update({kohle:5,leute:3}),/Dampfmaschine braucht einen Arbeiter/);
    assert.match(await update({jahr:0,baumwolle:0}),/Spinnereien: 0\/3/);
    assert.match(await update({}),/Baumwolle fehlt/);
    // Actual tick uses 2 water-powered mills; .6 per second each, no balance change.
    const flow=await page.evaluate(()=>{
      const A=__erzweltSiedlung,z=S.siedlung;
      Object.assign(z,{jahr:0,leute:3,baumwolle:20,garn:8.9,kohle:0});
      A.schritt(1);A.tun('abwaehlen');
      return {garn:z.garn,bw:z.baumwolle,text:document.querySelector('.sd-aufgabe').innerText};
    });
    assert.ok(Math.abs(flow.garn-10.1)<1e-8&&Math.abs(flow.bw-18.8)<1e-8,JSON.stringify(flow));
    assert.match(flow.text,/Genug Garn/);
    assert.equal(await page.locator('[data-sd-tun="garn-verkaufen"]').isEnabled(),true);
    await page.locator('[data-sd-tun="garn-verkaufen"]').click();
    assert.equal(await page.evaluate(()=>S.siedlung.frankenGesamt),30);
    assert.equal(await page.evaluate(()=>__erzweltSiedlung.aktuellerSchritt()),'kontor');
    // The production feedback is still available in the selected mill after the sales task.
    const panel=await page.evaluate(i=>{
      const A=__erzweltSiedlung,z=S.siedlung;
      // A long 3D click may take long enough for the real stock to be used up.
      A.feldTippen(i);
      const actual=document.querySelector('.sd-panel').innerText;
      const stock=z.baumwolle;
      Object.assign(z,{baumwolle:20,garn:0,jahr:0,leute:3,kohle:0});
      A.tun('abwaehlen');A.feldTippen(i);
      return {actual,stock,refilled:document.querySelector('.sd-panel').innerText};
    },f.s1);
    if(panel.stock<=0)assert.match(panel.actual,/Spinnereien: 0\/3/);
    assert.match(panel.refilled,/Spinnereien: 2\/3/);
    assert.match(panel.refilled,/Kraft: Wasser/);
    assert.deepEqual(errors,[]);
    console.log('PASS Industrie '+width+'×'+height+(drei?' 3D':' 2D')+': Personal, Kraft, Winter, Kohle, Baumwolle, Produktion und Verkauf.');
    await page.close();
  }
}finally{await browser.close();}
