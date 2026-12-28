import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const fixture=JSON.parse(readFileSync(new URL('../zustaende/dorf-bronze-kette.json',import.meta.url),'utf8'));
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--no-proxy-server']});
try {
 for (const [name,url] of [...(process.env.BRONZE_VORHER?[['Vorher',process.env.BRONZE_VORHER]]:[]),['Nachher',process.env.ERZWELT_URL||'http://127.0.0.1:4173/index.html']]){
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.__ohneWinterkarte=true});
  await page.goto(url);
  await page.locator('#spielmenue-neu').click();
  if(await page.locator('#bilder-intro').isVisible())await page.keyboard.press('Escape');
  await page.getByRole('button',{name:/Einfach/}).filter({visible:true}).first().click();
  await page.locator('[data-sd-tun="name-los"]').click();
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
    const update=async(obj)=>page.evaluate(v=>{Object.assign(S.siedlung,v);__erzweltSiedlung.tun('abwaehlen');},obj);
    await update({kupfer:9,zinn:0,haendler:{da:true,n:3,preis:6,min:5,geduld:3,gebot:5}});assert.match(await aufgabe.innerText(),/Kupfer: 9\/9/);assert.match(await aufgabe.innerText(),/Händler wartet/);
    await update({kupfer:4,zinn:1,haendler:{da:false,weg:0,uhr:1}});assert.match(await aufgabe.innerText(),/Zinn: 1\/1/);assert.match(await aufgabe.innerText(),/braucht noch Kupfer/);
    await update({kupfer:9,zinn:1});assert.match(await aufgabe.innerText(),/Bronze wird gegossen/);
    await page.evaluate(()=>{__erzweltSiedlung.schritt(.1);__erzweltSiedlung.tun('abwaehlen');});assert.equal(await page.evaluate(()=>S.siedlung.bronzeGesamt),10);assert.match(await aufgabe.innerText(),/10\/30/);
  }
  assert.deepEqual(errors,[]);await page.close();
 }
} finally {await browser.close()}
