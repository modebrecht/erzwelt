import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const fixture=JSON.parse(await readFile(new URL('../zustaende/dorf-bronze-kette.json',import.meta.url),'utf8'));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--no-proxy-server']}: {})});
const url=process.env.ERZWELT_URL||'http://127.0.0.1:4173/index.html', dir=process.env.BRONZE_PLAN_SCREENSHOTS;
if(dir)await mkdir(dir,{recursive:true});
try{
 for(const [name,addr] of [...(process.env.BRONZE_PLAN_VORHER?[['vorher',process.env.BRONZE_PLAN_VORHER]]:[]),['nachher',url]]){
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(()=>window.__ohneWinterkarte=true);
  await p.goto(addr);await p.locator('#spielmenue-neu').click();
  if(await p.locator('#bilder-intro').isVisible())await p.keyboard.press('Escape');
  await p.getByRole('button',{name:/Einfach/}).filter({visible:true}).first().click();
  await p.locator('[data-sd-tun="name-los"]').click();
  // Freeze only the automatic clock in the fixture, actual trade and explicit production run normally.
  await p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{get:()=>'hidden'});OPT.anim=0;document.body.dataset.anim='0';});
  const basis={...fixture,kupfer:7,zinn:0,bronze:0,bronzeGesamt:0,barren:0,barrenGesamt:0,holz:120,wasser:100,nahrung:85,erz:0,jahr:0,axt:2,haendler:{uhr:0,weg:4,da:false,art:'fuss',erst:true},liste:[],arbeit:{}};
  const update=async(v,select=null)=>p.evaluate(({basis,v,select})=>{
    const A=__erzweltSiedlung,z=S.siedlung;Object.assign(z,structuredClone(basis),v);
    A.tun('abwaehlen');A.tun('aufgabe-auf');if(select!==null)A.feldTippen(select);
  },{basis,v,select});
  const screencap=async(label,selector)=>{if(dir)await p.locator(selector).screenshot({path:dir+'/'+label+'-'+name+'.png'});};
  await update({});
  await screencap('1-plan','.sd-aufgabe');
  const plan=p.locator('.sd-bronze-plan'), aufgabe=p.locator('.sd-aufgabe');
  if(name==='nachher'){
    assert.equal(await plan.getAttribute('data-bronze-guss'),'4');
    assert.equal(await plan.getAttribute('data-bronze-zinn'),'4');
    assert.equal(await plan.getAttribute('data-bronze-lieferungen'),'2');
    assert.match(await plan.innerText(),/Axt 30 \+ Barren 5 = 35 Bronze/);
    await update({zinn:3});assert.equal(await plan.getAttribute('data-bronze-zinn'),'1');assert.equal(await plan.getAttribute('data-bronze-lieferungen'),'1');
    await update({bronze:0,bronzeGesamt:30,axt:3,zinn:0});
    assert.equal(await p.evaluate(()=>__erzweltSiedlung.aktuellerSchritt()),'barren');
    assert.equal(await plan.getAttribute('data-bronze-guss'),'1');assert.match(await plan.innerText(),/Barren: 5 Bronze/);
    await update({bronze:30,bronzeGesamt:30,zinn:1});
    assert.equal(await plan.getAttribute('data-bronze-zinn'),'0');assert.equal(await plan.getAttribute('data-bronze-guss'),'1');
    await update({upg:{wagen:true},zinn:0});assert.equal(await plan.getAttribute('data-bronze-lieferungen'),'1');
    await update({bronze:40,bronzeGesamt:40,zinn:0});assert.equal(await plan.getAttribute('data-bronze-guss'),'0');
  }
  const h={da:true,n:3,preis:8,min:6,geduld:3,gebot:5,her:0,art:'fuss',uhr:0,weg:0,rede:''};
  await p.setViewportSize({width:390,height:1400});
  await update({nahrung:13,haendler:h},174);
  await screencap('2-handel','.sd-handel-box');
  if(name==='nachher'){
    const a=p.locator('[data-hd-rest="preis"]'),b=p.locator('[data-hd-rest="gebot"]');
    assert.match(await a.innerText(),/Danach: 5 Nahrung · Vorrat knapp/);
    assert.match(await b.innerText(),/Bei Annahme: 8 Nahrung · Vorrat knapp/);
    assert.equal(await p.locator('[data-sd-tun="haendler-ja"]').isEnabled(),true,'Warnung blockiert nicht');
    // Update the remaining food without replacing the trade controls.
    const stabil=await p.evaluate(()=>{const el=document.querySelector('[data-sd-tun="haendler-ja"]');S.siedlung.nahrung=14;return new Promise(r=>setTimeout(()=>r(el.isConnected),350));});
    assert.ok(stabil);assert.match(await a.innerText(),/Danach: 6 Nahrung/);
    await p.locator('[data-sd-tun="haendler-plus"]').click();assert.match(await b.innerText(),/Bei Annahme: 8 Nahrung/);
    await p.locator('[data-sd-tun="haendler-bieten"]').click();
    assert.deepEqual(await p.evaluate(()=>[S.siedlung.nahrung,S.siedlung.zinn]),[8,3]);
    assert.equal(await plan.getAttribute('data-bronze-zinn'),'1');
    await update({nahrung:13,haendler:h},174);await p.locator('[data-sd-tun="haendler-ja"]').click();
    assert.deepEqual(await p.evaluate(()=>[S.siedlung.nahrung,S.siedlung.zinn]),[5,3]);
    await update({nahrung:3,haendler:h},174);
    assert.match(await a.innerText(),/Es fehlen 5 Nahrung/);assert.equal(await p.locator('[data-sd-tun="haendler-ja"]').isEnabled(),false);
  }
  await p.setViewportSize({width:390,height:844});
  await update({leute:6});
  await screencap('3-personal','.sd-aufgabe');
  if(name==='nachher'){
    const personal=p.locator('.sd-bronze-personal');
    assert.match(await personal.innerText(),/Mine 1\/1/);assert.match(await personal.innerText(),/Schmelzofen 0\/1/);assert.match(await personal.innerText(),/Handelsplatz 0\/1/);
    await personal.locator('button[data-wert="165"]').click();assert.equal(await p.evaluate(()=>__erzweltSiedlung.zustand3d().auswahl),165);
    assert.match(await p.locator('.sd-panel').innerText(),/keine freie Person|unbesetzt/i);
    await update({leute:19});assert.equal(await personal.count(),0);
    // The shared trader view also previews Franken in the industrial era, without a food warning.
    const industria={...basis.geb,174:"kontor"};
    await update({epoche:4,geb:industria,franken:100,haendler:{...h,n:60,preis:90,gebot:65,min:60,art:"plan"}},174);
    assert.match(await p.locator('[data-hd-rest="preis"]').innerText(),/Danach: 10 Franken/);
    assert.equal(await p.locator('[data-hd-rest="preis"].warn').count(),0);
    // Layout at all common dimensions and large fonts. Natural vertical scrolling remains allowed.
    for(const [width,height,schrift] of [[320,700,106],[390,844,106],[1280,800,106],[320,700,175]]){
      await p.setViewportSize({width,height});await p.evaluate(s=>{OPT.schrift=s;optAnwenden();},schrift);
      for(const state of [{},{leute:6},{nahrung:13,haendler:h}]){
        await update(state,state.haendler?174:null);
        assert.ok(await p.locator('.sd-aufgabe').evaluate(e=>[e,...e.querySelectorAll('.sd-bronze-plan,.sd-bronze-personal,.sd-personal-chips,.sd-personal-chip')].every(n=>n.scrollWidth<=n.clientWidth+2)));
        if(state.haendler){
          const info=await p.locator('.sd-handel-box').evaluate(e=>({w:e.clientWidth,scroll:e.scrollWidth,items:[...e.querySelectorAll('*')].filter(x=>x.clientWidth>0&&x.scrollWidth>x.clientWidth+2).map(x=>({c:x.className,w:x.clientWidth,s:x.scrollWidth,t:x.innerText?.slice(0,80)}))}));
          assert.ok(info.scroll<=info.w+2,JSON.stringify({width,schrift,info}));
        }
      }
    }
  }
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('PASS: Bronzeplan, Lieferungen, Altziele, echte Handelskosten, Warnung ohne Sperre, Personal-Markierung, vier Bildschirmgrössen.');
}finally{await browser.close();}
