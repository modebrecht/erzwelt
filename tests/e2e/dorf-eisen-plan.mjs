import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--no-proxy-server']}: {})});
const url=process.env.ERZWELT_URL||'http://127.0.0.1:4173/index.html',dir=process.env.EISEN_PLAN_SCREENSHOTS;
if(dir)await mkdir(dir,{recursive:true});
try{
 for(const [name,addr] of [...(process.env.EISEN_PLAN_VORHER?[['vorher',process.env.EISEN_PLAN_VORHER]]:[]),['nachher',url]]){
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',deviceScaleFactor:2});
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(()=>window.__ohneWinterkarte=true);
  await p.goto(addr);await p.locator('#spielmenue-neu').click();
  if(await p.locator('#bilder-intro').isVisible())await p.keyboard.press('Escape');
  await p.getByRole('button',{name:/Einfach/}).filter({visible:true}).first().click();
  await p.locator('[data-sd-tun="name-los"]').click();
  const basis=await p.evaluate(()=>{
    Object.defineProperty(document,'visibilityState',{get:()=>'hidden'});OPT.anim=0;document.body.dataset.anim='0';tempoSetzen(0);
    const A=__erzweltSiedlung,z=S.siedlung;
    const [grube,koehler,rennofen,schmiede,feld]=A.nachbarn(A.START);
    const t=z.typ.split('');for(const i of [grube,koehler,rennofen,schmiede,feld,A.START])t[i]='l';
    return {grube,koehler,rennofen,schmiede,feld,base:{epoche:3,typ:t.join(''),geb:{[A.START]:'feuer',[grube]:'grube',[koehler]:'koehler',[rennofen]:'rennofen'},bohnerz:[grube],leute:3,maxLeute:3,axt:3,holz:80,wasser:200,nahrung:200,eisenerz:0,kohle:0,eisen:0,eisenGesamt:0,jahr:0,winterOk:true,liste:[],arbeit:{},nachbar:0,upg:{}}};
  });
  const update=async(v)=>p.evaluate(({base,v})=>{Object.assign(S.siedlung,structuredClone(base),v);const A=__erzweltSiedlung;A.tun('abwaehlen');A.tun('aufgabe-auf');}, {base:basis.base,v});
  const capture=async(label)=>{if(dir)await p.locator('.sd-aufgabe').screenshot({path:dir+'/'+label+'-'+name+'.png'});};
  const plan=p.locator('.sd-eisen-plan'),auf=p.locator('.sd-aufgabe'),personal=p.locator('.sd-eisen-personal');
  await update({});await capture('1-plan');
  if(name==='nachher'){
   assert.equal(await plan.getAttribute('data-eisen-bedarf'),'12');assert.match(await plan.innerText(),/12 Bohnerz · 24 Holzkohle \(aus 48 Holz\)/);assert.match(await plan.innerText(),/Eisenaxt: 5 · Pflugschar: 4 Eisen/);
   await update({eisenGesamt:8,eisen:6,eisenerz:2,kohle:3});
   assert.equal(await plan.getAttribute('data-eisen-bedarf'),'4');assert.match(await plan.innerText(),/2 Bohnerz · 5 Holzkohle \(aus 10 Holz\)/);
   await update({eisenGesamt:12,eisen:4,geb:{...basis.base.geb,[basis.schmiede]:'schmiede'},leute:4});
   assert.equal(await plan.getAttribute('data-eisen-bedarf'),'5');
   assert.equal(await p.locator('[data-sd-tun="eisenaxt"]').first().isEnabled(),false);
   await update({eisenGesamt:12,eisen:9,geb:{...basis.base.geb,[basis.schmiede]:'schmiede'},leute:4});
   assert.equal(await plan.getAttribute('data-eisen-bedarf'),'0');
   assert.equal(await p.locator('.sd-aufgabe [data-sd-tun="eisenaxt"]').isEnabled(),true);
   await p.locator('.sd-aufgabe [data-sd-tun="eisenaxt"]').click();
   assert.deepEqual(await p.evaluate(()=>[S.siedlung.axt,S.siedlung.eisen]),[4,4]);
   assert.match(await plan.innerText(),/Pflugschar: 4 Eisen/);
   await update({axt:4,eisenGesamt:12,eisen:4,upg:{schar:true},geb:{...basis.base.geb,[basis.schmiede]:'schmiede'},leute:4});assert.equal(await plan.count(),0);
  }
  await update({holz:25,eisenerz:1});await capture('2-reserve');
  if(name==='nachher'){
   assert.match(await auf.innerText(),/25 Holz bleiben fürs Dorf. Für 1 Holzkohle fehlen 2 Holz/);
   await update({holz:23,eisenerz:1});assert.match(await auf.innerText(),/fehlen 4 Holz/);
   await update({holz:40,eisenerz:1,kohle:0});assert.doesNotMatch(await auf.innerText(),/bleiben fürs Dorf/);
   await update({holz:25,eisenerz:1,kohle:2});assert.doesNotMatch(await auf.innerText(),/bleiben fürs Dorf/);
  }
  await update({leute:1});await capture('3-personal');
  if(name==='nachher'){
   assert.match(await personal.innerText(),/Erzgrube 1\/1/);assert.match(await personal.innerText(),/Köhlerei 0\/1/);assert.match(await personal.innerText(),/Rennofen 0\/1/);
   await personal.locator('button[data-wert="'+basis.koehler+'"]').click();assert.equal(await p.evaluate(()=>__erzweltSiedlung.zustand3d().auswahl),basis.koehler);
   assert.match(await p.locator('.sd-panel').innerText(),/keine freie Person|unbesetzt/i);
   await update({leute:3});assert.equal(await personal.count(),0);
   for(const [width,height,schrift] of [[320,700,106],[390,844,106],[1280,800,106],[320,700,175]]){
     await p.setViewportSize({width,height});await p.evaluate(s=>{OPT.schrift=s;optAnwenden();},schrift);
     for(const state of [{},{holz:25,eisenerz:1},{leute:1}]){
       await update(state);assert.ok(await auf.evaluate(e=>[e,...e.querySelectorAll('.sd-eisen-plan,.sd-eisen-personal,.sd-personal-chips,.sd-personal-chip')].every(n=>n.scrollWidth<=n.clientWidth+2)),JSON.stringify({width,schrift,state}));
     }
   }
  }
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('PASS: Eisenplan, Vorräte und Pflichtausgaben, Holzreserve, Personal-Markierung, vier Bildschirmgrössen.');
}finally{await browser.close();}
