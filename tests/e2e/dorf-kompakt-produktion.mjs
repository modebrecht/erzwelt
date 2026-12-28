import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const fixture=JSON.parse(readFileSync(new URL('../zustaende/dorf-bronze-kette.json',import.meta.url),'utf8'));
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--no-proxy-server']});
const url=process.env.ERZWELT_URL||'http://127.0.0.1:4173/index.html';
const before=process.env.KOMPAKT_VORHER;
const measurements={};
try{
 for(const [version,basis] of [...(before?[['Vorher',before]]:[]),['Nachher',url]]){
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>window.__ohneWinterkarte=true);
  await page.goto(basis);
  await page.locator('#spielmenue-neu').click();
  if(await page.locator('#bilder-intro').isVisible())await page.keyboard.press('Escape');
  await page.getByRole('button',{name:/Einfach/}).filter({visible:true}).first().click();
  await page.locator('[data-sd-tun="name-los"]').click();
  const initial=await page.evaluate(()=>structuredClone(S.siedlung));
  for(const [w,h] of [[320,700],[360,780],[390,844],[1280,720]]){
   await page.setViewportSize({width:w,height:h});
   for(const phase of ['bronze','eisen','verkaufen']){
    const m=await page.evaluate(({initial,fixture,phase})=>{
     tempoSetzen(0);const A=__erzweltSiedlung,z=S.siedlung;
     Object.assign(z,structuredClone(initial));
     if(phase==='bronze')Object.assign(z,structuredClone(fixture),{kupfer:7,zinn:0,bronze:0,bronzeGesamt:0,holz:120,wasser:100,nahrung:85,erz:0,jahr:0,axt:2,haendler:{uhr:0,weg:4,da:false,art:'fuss',erst:true},liste:[],arbeit:{}});
     else {
      const [a,b,c]=A.nachbarn(A.START);
      const t=z.typ.split('');for(const i of [a,b,c,A.START])t[i]='l';
      Object.assign(z,{typ:t.join(''),geb:{[A.START]:'feuer',[a]:phase==='eisen'?'grube':'wasserrad',[b]:phase==='eisen'?'koehler':'spinnerei',[c]:phase==='eisen'?'rennofen':'spinnerei'},epoche:phase==='eisen'?3:4,leute:phase==='eisen'?3:1,maxLeute:3,axt:4,holz:25,wasser:200,nahrung:200,eisenerz:.5,kohle:0,eisen:4,eisenGesamt:4,baumwolle:25,garn:4,franken:20,frankenGesamt:0,bohnerz:[a],jahr:0,winterOk:true,liste:[],arbeit:{},nachbar:0});
      if(phase==='eisen')z.axt=3;
     }
     A.tun('abwaehlen');A.tun('aufgabe-auf');
     if(A.aktuellerSchritt()!==phase)throw Error(A.aktuellerSchritt());
     const el=document.querySelector('.sd-aufgabe'), inner=el.querySelector('.sd-auf'), board=document.querySelector('.sd-brett');
     const box=el.getBoundingClientRect(),content=inner.getBoundingClientRect();
     return {height:box.height,content:content.height,map:board.getBoundingClientRect().height,overflow:el.scrollWidth>el.clientWidth+1,scroll:el.scrollHeight>el.clientHeight+1,text:el.innerText,number:!!el.querySelector('.sd-auf-nr'),action:phase==='verkaufen'?!!el.querySelector('[data-sd-tun="garn-verkaufen"]'):true};
    },{initial,fixture,phase});
    assert.ok(!m.overflow,JSON.stringify(m));assert.ok(m.number&&m.action);
    if(version==='Nachher'){
     assert.match(m.text,phase==='bronze'?/Kupfer: 7\/9/:phase==='eisen'?/Bohnerz: 0,5\/1/:/Spinnereien: 1\/2/);
     assert.ok(!m.scroll,JSON.stringify({w,phase,m}));
    }
    measurements[version+':'+w+':'+phase]=m;
    if(w===390&&process.env.KOMPAKT_SCREENSHOT)await page.locator('.sd-aufgabe').screenshot({path:process.env.KOMPAKT_SCREENSHOT+'-'+phase+'-'+version+'.png',timeout:30000});
   }
  }
  assert.deepEqual(errors,[]);await page.close();
 }
 if(before){
  for(const [name,m] of Object.entries(measurements).filter(([k])=>k.startsWith('Nachher'))){
   const alt=measurements[name.replace('Nachher','Vorher')];
   console.log(name,'content',Math.round(alt.content),'→',Math.round(m.content),'window',Math.round(alt.height),'→',Math.round(m.height),'map',Math.round(alt.map),'→',Math.round(m.map));
   assert.ok(m.content<alt.content,JSON.stringify({name,alt,m}));
  }
 }
 console.log('PASS: production cards fit at 320/360/390/1280 px; no horizontal overflow, no hidden content, action and task number available.');
}finally{await browser.close();}
