import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--no-proxy-server']}: {})});
const url=process.env.ERZWELT_URL||'http://127.0.0.1:4173/index.html',dir=process.env.INDUSTRIE_PLAN_SCREENSHOTS;
if(dir)await mkdir(dir,{recursive:true});
try{
 for(const [name,addr] of [...(process.env.INDUSTRIE_PLAN_VORHER?[['vorher',process.env.INDUSTRIE_PLAN_VORHER]]:[]),['nachher',url]]){
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',deviceScaleFactor:2});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(()=>window.__ohneWinterkarte=true);
  await p.goto(addr);await p.locator('#spielmenue-neu').click();
  if(await p.locator('#bilder-intro').isVisible())await p.keyboard.press('Escape');
  await p.getByRole('button',{name:/Einfach/}).filter({visible:true}).first().click();await p.locator('[data-sd-tun="name-los"]').click();
  const f=await p.evaluate(()=>{
    Object.defineProperty(document,'visibilityState',{get:()=>'hidden'});OPT.anim=0;document.body.dataset.anim='0';tempoSetzen(0);
    const A=__erzweltSiedlung,z=S.siedlung;
    const [rad,s1,s2,s3,dampf,kontor]=A.nachbarn(A.START),bahn=A.nachbarn(kontor).find(i=>i!==A.START&&![rad,s1,s2,s3,dampf,kontor].includes(i));
    const t=z.typ.split('');for(const i of [rad,s1,s2,s3,dampf,kontor,bahn,A.START])t[i]='l';
    return {rad,s1,s2,s3,dampf,kontor,bahn,base:{epoche:4,typ:t.join(''),geb:{[A.START]:'feuer',[rad]:'wasserrad',[s1]:'spinnerei',[s2]:'spinnerei',[s3]:'spinnerei',[dampf]:'dampf'},leute:4,maxLeute:4,axt:4,holz:100,wasser:200,nahrung:200,baumwolle:25,garn:4,franken:50,frankenGesamt:0,kohle:5,jahr:A.werte.sommerS+1,winterOk:true,liste:[],arbeit:{},nachbar:0,haendler:{uhr:0,weg:0,da:false},upg:{}}};
  });
  const update=async(v,select=null)=>p.evaluate(({base,v,select})=>{Object.assign(S.siedlung,structuredClone(base),v);const A=__erzweltSiedlung;A.tun('abwaehlen');A.tun('aufgabe-auf');if(select!==null)A.feldTippen(select);},{base:f.base,v,select});
  const capture=async(label,selector)=>{if(dir)await p.locator(selector).screenshot({path:dir+'/'+label+'-'+name+'.png'});};
  const auf=p.locator('.sd-aufgabe'),panel=p.locator('.sd-panel');
  await update({});await capture('1-kraft','.sd-aufgabe');
  if(name==='nachher'){
    assert.match(await auf.innerText(),/Wasser 0, Dampf 2 · reicht für 2\/3 Spinnereien/);
    await update({jahr:0,kohle:5});assert.match(await auf.innerText(),/Wasser 2, Dampf 2 · reicht für 3\/3/);
    await update({kohle:0});assert.match(await auf.innerText(),/Wasser 0, Dampf 0 · reicht für 0\/3/);
  }
  const geb={...f.base.geb,[f.kontor]:'kontor',[f.bahn]:'bahnhof'};
  await p.setViewportSize({width:390,height:1024});
  await update({geb,leute:5,baumwolle:2,frankenGesamt:30},f.kontor);
  await capture('2-kontor','.sd-panel');
  const plan=p.locator('.sd-kontor-plan');
  if(name==='nachher'){
    assert.match(await plan.innerText(),/Automatischer Handel/);
    assert.match(await plan.innerText(),/Aktiv/);
    assert.match(await plan.innerText(),/Garn: ab 10 verkaufen, CHF\s?3\/Garn/);
    assert.match(await plan.innerText(),/Nahrung: 20 für CHF\s?12, bei Vorrat unter 20/);
    assert.match(await plan.innerText(),/Holz: 15 für CHF\s?10, bei Vorrat unter 20/);
    assert.match(await plan.innerText(),/Kohle: 10 für CHF\s?12, bei Vorrat unter 10/);
    assert.match(await plan.innerText(),/CHF\s?21 für Baumwolle reserviert/);
    const ohneBahn={...geb};delete ohneBahn[f.bahn];
    await update({geb:ohneBahn,leute:5,baumwolle:20,frankenGesamt:30},f.kontor);
    assert.match(await plan.innerText(),/Kohle erst mit Bahnhof/);assert.doesNotMatch(await plan.innerText(),/reserviert/);
    await update({geb,leute:3,frankenGesamt:30},f.kontor);assert.match(await plan.innerText(),/Unbesetzt/);
    // The real automatic sale and coal purchase agree with the overview.
    const g={...geb};delete g[f.s2];delete g[f.s3];
    await update({geb:g,leute:3,jahr:0,baumwolle:0,garn:5,kohle:0,franken:50,frankenGesamt:30},f.kontor);
    const trade=await p.evaluate(()=>{__erzweltSiedlung.schritt(5);return {fr:S.siedlung.franken,garn:S.siedlung.garn,gesamt:S.siedlung.frankenGesamt,kohle:S.siedlung.kohle};});
    assert.deepEqual(trade,{fr:53,garn:0,gesamt:45,kohle:10});
  }
  await update({geb,leute:5,barren:4,franken:90,frankenGesamt:30});
  await p.evaluate(()=>{S.schwierigkeit='mittel';__erzweltSiedlung.zeitsprungKarte('gegenwart');});
  await capture('3-start','.sd-zs-karte');
  if(name==='nachher'){
    const card=p.locator('.sd-startkapital');const expected=await p.evaluate(()=>S.kasse+CODE_STARTZUSCHLAG.mittel+4*__erzweltSiedlung.werte.hortCHF);
    assert.equal(await card.getAttribute('data-startkapital'),String(expected));
    assert.match(await card.innerText(),/Hortfund \(4 Barren\)/);assert.match(await card.innerText(),/Die Dorf-Franken bleiben im Dorf/);
    await p.evaluate(()=>{S.siedlung.barren=25;__erzweltSiedlung.zeitsprungKarte('gegenwart');});
    assert.match(await card.innerText(),/Hortfund \(20 Barren\)/);
    await p.evaluate(()=>{S.siedlung.barren=0;S.schwierigkeit='einfach';__erzweltSiedlung.zeitsprungKarte('gegenwart');});
    assert.doesNotMatch(await card.innerText(),/Hortfund|Startzuschlag/);
    for(const [width,height,schrift] of [[320,700,106],[390,844,106],[1280,800,106],[320,700,175]]){
      await p.setViewportSize({width,height});await p.evaluate(s=>{OPT.schrift=s;optAnwenden();document.querySelector('.sd-zeitsprung').hidden=true;},schrift);
      await update({geb,leute:5,baumwolle:2,frankenGesamt:30},f.kontor);
      const fits=e=>[e,...e.querySelectorAll('.sd-bronze-plan,.sd-startkapital-zeile,.sd-bronze-plan-kopf')].every(n=>n.scrollWidth<=n.clientWidth+2);
      assert.ok(await panel.evaluate(fits),JSON.stringify({width,schrift,panel:true}));
      await p.evaluate(()=>{S.siedlung.barren=4;S.schwierigkeit='mittel';__erzweltSiedlung.zeitsprungKarte('gegenwart');});
      assert.ok(await p.locator('.sd-zs-karte').evaluate(fits),JSON.stringify({width,schrift,karte:true}));
    }
    const result=await p.evaluate(()=>{const b=document.querySelector('.sd-zeitsprung [data-sd-tun="gegenwart"]');const expected=+document.querySelector('.sd-startkapital').dataset.startkapital;b.click();return {expected,actual:S.kasse,hort:S.siedlung.hort};});
    assert.equal(result.actual,result.expected);assert.equal(result.hort,4);
  }
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('PASS: Kraftbedarf, Kontor-Automatik, tatsächlicher Handel, Kapitalvorschau und Übergang, vier Bildschirmgrössen.');
}finally{await browser.close();}
