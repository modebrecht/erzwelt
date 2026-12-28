import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const fixture=JSON.parse(readFileSync(new URL('../zustaende/dorf-bronze-kette.json',import.meta.url),'utf8'));
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--no-proxy-server','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
try {
 for (const [name,url] of [...(process.env.BRONZE_VORHER?[['Vorher',process.env.BRONZE_VORHER]]:[]),['Nachher',process.env.ERZWELT_URL||'http://127.0.0.1:4173/index.html']]){
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.__ohneWinterkarte=true});
  const drei=process.env.BRONZE_3D==='1';
  await page.goto(url+(drei?'?dorf3d=1':''));
  await page.locator('#spielmenue-neu').click();
  if(await page.locator('#bilder-intro').isVisible())await page.keyboard.press('Escape');
  await page.getByRole('button',{name:/Einfach/}).filter({visible:true}).first().click();
  await page.locator('[data-sd-tun="name-los"]').click();
  if(drei)await page.waitForFunction(()=>__erzweltDorf3d.info().aktiv,null,{timeout:20000});
  await page.evaluate(f=>{
   tempoSetzen(0);
   const z=S.siedlung,A=__erzweltSiedlung; Object.assign(z,structuredClone(f),{kupfer:7,zinn:0,bronze:0,bronzeGesamt:0,holz:120,wasser:100,nahrung:85,erz:12,jahr:0,axt:2,haendler:{uhr:0,weg:4,da:false,art:'fuss',erst:true},liste:[],arbeit:{}});
   A.tun('abwaehlen'); A.tun('aufgabe-auf');
   if(A.aktuellerSchritt()!=='bronze') throw Error(A.aktuellerSchritt());
  },fixture);
  const aufgabe=page.locator('.sd-aufgabe');
  console.log(name, await aufgabe.innerText());
  if(process.env.BRONZE_SCREENSHOT)await page.screenshot({path:process.env.BRONZE_SCREENSHOT+'-'+name+'.png',animations:'disabled',timeout:20000});
  if(name==='Nachher'){
    assert.match(await aufgabe.innerText(),/Kupfer: 7\/9/);assert.match(await aufgabe.innerText(),/Zinn: 0\/1/);assert.match(await aufgabe.innerText(),/Händler unterwegs/);
    assert.equal(await aufgabe.evaluate(e=>e.scrollWidth<=e.clientWidth),true);
    const dots=aufgabe.locator('.sd-haendler-punkte span');
    assert.equal(await dots.count(),3);
    await page.evaluate(()=>{OPT.anim=0;document.body.dataset.anim='0';});
    assert.ok(await dots.evaluateAll(es=>es.every(e=>getComputedStyle(e).animationName==='none')));
    await page.evaluate(()=>{OPT.anim=1;document.body.dataset.anim='1';});
    assert.deepEqual(await dots.evaluateAll(es=>es.map(e=>getComputedStyle(e).animationDelay)),['0s','0.4s','0.8s']);
    await page.evaluate(()=>{OPT.anim=0;document.body.dataset.anim='0';});
    const update=async(obj)=>page.evaluate(v=>{Object.assign(S.siedlung,v);__erzweltSiedlung.tun('abwaehlen');return document.querySelector('.sd-aufgabe').innerText;},obj);
    await update({kupfer:9,zinn:0,haendler:{da:true,n:3,preis:6,min:5,geduld:3,gebot:5,her:0,art:'fuss',uhr:0,weg:0,rede:''}});assert.match(await aufgabe.innerText(),/Kupfer: 9\/9/);assert.match(await aufgabe.innerText(),/Händler angekommen/);
    assert.equal(await dots.count(),0);
    const marke=page.locator('.sd-zeiger.haendler');
    assert.equal(await marke.count(),1);
    const stand=await marke.getAttribute('data-i');
    assert.equal(await page.evaluate(i=>S.siedlung.geb[i],stand),'handel');
    if(drei)await page.waitForFunction(()=>__erzweltDorf3d.info().handelsplatzMarkiert===1);
    if(process.env.BRONZE_SCREENSHOT&&!drei)await page.screenshot({path:process.env.BRONZE_SCREENSHOT+'-Angekommen.png',animations:'disabled',timeout:20000});
    await page.evaluate(i=>__erzweltSiedlung.feldTippen(+i),stand);
    const handel=page.locator('[data-sd-tun="haendler-ja"]');
    assert.equal(await handel.isEnabled(),true);
    const tausch=await handel.evaluate(b=>{const z=S.siedlung,A=__erzweltSiedlung;
      z.kupfer=9;z.zinn=0;z.bronze=0;z.bronzeGesamt=0;z.erz=0;
      b.click();const gekauft=z.zinn;A.schritt(.1);A.tun('abwaehlen');
      return {gekauft,bronze:z.bronzeGesamt};});
    assert.deepEqual(tausch,{gekauft:3,bronze:10});
    assert.match(await aufgabe.innerText(),/10\/30/);
    assert.equal(await marke.count(),0);
    if(drei)await page.waitForFunction(()=>__erzweltDorf3d.info().handelsplatzMarkiert===0);
    await update({kupfer:4,zinn:1,haendler:{da:false,weg:0,uhr:1}});assert.match(await aufgabe.innerText(),/Zinn: 1\/1/);assert.match(await aufgabe.innerText(),/braucht noch Kupfer/);
    // Die Produktion kann im nächsten Animationsframe bereits beide Materialien verbrauchen.
    // Prüfe den tatsächlich gerenderten Zustand synchron mit dem Setzen der Zutaten.
    const bereit=await update({kupfer:9,zinn:1,erz:0});assert.match(bereit,/Bronze wird gegossen/);
  }
  assert.deepEqual(errors,[]);await page.close();
 }
} finally {await browser.close()}
