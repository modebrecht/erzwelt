// Kontinuierliche Eisenproduktion: Vorrat ist nicht gleich laufender Rohstofffluss.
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
    const [grube,koehler,rennofen]=A.nachbarn(A.START);
    const t=z.typ.split('');
    for(const i of [grube,koehler,rennofen,A.START])t[i]='l';
    Object.assign(z,{epoche:3,typ:t.join(''),geb:{[A.START]:'feuer',[grube]:'grube',[koehler]:'koehler',[rennofen]:'rennofen'},bohnerz:[grube],leute:3,maxLeute:3,axt:3,holz:25,wasser:200,nahrung:200,eisenerz:.5,kohle:0,eisen:4,eisenGesamt:4,jahr:0,winterOk:true,liste:[],arbeit:{},nachbar:0});
    A.tun('abwaehlen');A.tun('aufgabe-auf');
    if(A.aktuellerSchritt()!=='eisen')throw Error(A.aktuellerSchritt());
    return {grube,koehler,rennofen,text:document.querySelector('.sd-aufgabe').innerText};
  });
}
try{
  if(process.env.EISEN_VORHER){
    const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce'});
    await setup(page,process.env.EISEN_VORHER,false);
    if(process.env.EISEN_SCREENSHOT)await page.locator('.sd-aufgabe').screenshot({path:process.env.EISEN_SCREENSHOT+'-Vorher.png',timeout:30000});
    await page.close();
  }
  for(const [width,height,drei] of [[360,780,false],[390,844,process.env.EISEN_3D==='1'],[1280,720,false]]){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,reducedMotion:'reduce'});
    const geb=await setup(page,url,drei), auf=page.locator('.sd-aufgabe');
    const text=()=>auf.innerText(), chips=()=>auf.locator('.sd-eisen-fortschritt .sd-bronze-zutat');
    assert.match(geb.text,/Sammle Eisen/);
    assert.match(geb.text,/4\/12/);
    assert.match(geb.text,/Bohnerz: 0,5\/1/);assert.match(geb.text,/Holzkohle: 0\/2/);
    assert.match(geb.text,/Zu wenig Holz für den Köhler/);
    assert.equal(await chips().count(),2);
    assert.equal(await auf.evaluate(e=>e.scrollWidth<=e.clientWidth),true);
    if(process.env.EISEN_SCREENSHOT&&width===390&&!drei)await auf.screenshot({path:process.env.EISEN_SCREENSHOT+'-Nachher.png',timeout:30000});
    const update=async(obj)=>page.evaluate(v=>{Object.assign(S.siedlung,v);__erzweltSiedlung.tun('abwaehlen');const el=document.querySelector('.sd-aufgabe');return {text:el.innerText,bereit:el.querySelectorAll('.sd-eisen-fortschritt .bereit').length};},obj);
    // Volle Zutaten, realer Guss aus Vorrat.
    const bereit=await update({holz:55,eisenerz:1,kohle:2});
    assert.match(bereit.text,/Bohnerz: 1\/1/);
    assert.match(bereit.text,/Holzkohle: 2\/2/);
    assert.equal(bereit.bereit,2);
    assert.match(bereit.text,/Rennofen stellt Eisen her/);
    // Erzgrube und Köhler liefern kontinuierlich. Null Vorrat heisst nicht Produktionsstopp.
    const flow=await page.evaluate(()=>{
      const z=S.siedlung,A=__erzweltSiedlung;
      Object.assign(z,{holz:55,eisenerz:0,kohle:0,eisen:0,eisenGesamt:6});
      A.schritt(1);A.tun('abwaehlen');
      return {eisen:z.eisen,erz:z.eisenerz,kohle:z.kohle,gesamt:z.eisenGesamt,text:document.querySelector('.sd-aufgabe').innerText};
    });
    assert.ok(Math.abs(flow.eisen-.15)<1e-8,JSON.stringify(flow));
    assert.ok(Math.abs(flow.erz-.10)<1e-8&&Math.abs(flow.kohle)<1e-8,JSON.stringify(flow));
    assert.match(flow.text,/Rennofen arbeitet/);
    assert.match(flow.text,/Rohstoffe werden direkt verarbeitet/);
    assert.match((await update({leute:2})).text,/Rennofen ohne Arbeiter/);
    assert.match((await update({leute:3,eisenerz:1,kohle:0,holz:25})).text,/Zu wenig Holz/);
    // Der Fortschritt verschwindet beim Erreichen des echten Ziels, nächste Aufgabe: Schmiede.
    const fertig=await page.evaluate(()=>{const A=__erzweltSiedlung,z=S.siedlung;
      Object.assign(z,{holz:55,eisenerz:1,kohle:2,eisen:11.9,eisenGesamt:11.9});
      A.schritt(1);A.tun('abwaehlen');return {eisen:z.eisenGesamt,schritt:A.aktuellerSchritt()};});
    assert.ok(fertig.eisen>=12);assert.equal(fertig.schritt,'schmiede');
    assert.equal(await chips().count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS Eisenzeit '+width+'×'+height+(drei?' 3D':' 2D')+': Rezept, Holzengpass, Personalmangel und kontinuierlicher Guss.');
    await page.close();
  }
}finally{await browser.close();}
