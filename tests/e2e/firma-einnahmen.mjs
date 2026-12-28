import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const ls = JSON.parse(await readFile(new URL('../zustaende/firma-engpass.json',import.meta.url),'utf8'));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--no-proxy-server']}: {})});
const url=process.env.ERZWELT_URL||'http://127.0.0.1:4173/index.html';
const before=process.env.EINNAHMEN_VORHER;
try {
 for(const [version,addr] of [...(before?[['vorher',before]]:[]),['nachher',url]]){
  const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:2,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(addr);
  await page.evaluate(ls=>{localStorage.clear();for(const [k,v] of Object.entries(ls))localStorage.setItem(k,v);},ls);
  await page.reload();await page.locator('#spielmenue-weiter').click();
  const result=await page.evaluate(version=>{
   tempoSetzen(0);ereignisPruefen=()=>{};S.engpassKarte=true;
   S.tutorial=TUTORIAL.length;S.ende=null;S.schwierigkeit='mittel';
   S.produktEntdeckungen={};S.tag=1;S.eingenommen=0;S.ausgegeben=0;S.kasse=S.startkapital??STARTKAPITAL;S.monatsBuch=[];S.monatsBilanz={ein:0,aus:0,letzt:null};S.monatsVerlauf=[];S.lohnLauf=0;S.betriebLauf=0;
   S.leistungsdaten={version:1,abTag:1,vollstaendig:true,produkte:{}};
   if(typeof einnahmenAufteilung==='function')S.einnahmenQuellen={abTag:1,verbesserungen:0,tiere:0};
   S.perks={[Object.keys(PERK_INDEX)[0]]:true};S.fabriken=[];S.verkaeufer=0;
   S.ware={kabel:100};S.minen={};S.raff={};
   const verkauft=wareVerkaufen(5).erloes;const rate=perkSicherSumme();
   const einVor=S.eingenommen;tagVor();
   const daily=S.eingenommen-einVor;
   seiteWechseln('karte');blattZu();zeichnen();
   return {verkauft,rate,daily};
  },version);
  assert.ok(result.verkauft>0 && result.rate>0);
  assert.ok(Math.abs(result.daily-result.rate/30)<1e-6);
  // Actual animal spawn and click. Reveal regions only to give the test a stable map.
  await page.evaluate(()=>{S.nebel.offen=Object.keys(__erzweltNebel.regionen);seiteWechseln('karte');blattZu();zeichnen();});
  await page.waitForTimeout(300);
  const tier=await page.evaluate(()=>{const T=__erzweltKartenTiere;for(let i=0;i<30;i++){if(T.auftauchen())return true;}return false;});
  assert.ok(tier,'Tier erscheint auf der Weltkarte');
  const incomeBefore=await page.evaluate(()=>{window._zufallTest=Math.random;Math.random=()=>0.5;return S.eingenommen;});
  await page.locator('.karten-tier').last().click();
  const praemie=await page.evaluate(v=>{Math.random=window._zufallTest;delete window._zufallTest;return S.eingenommen-v;},incomeBefore);
  assert.ok(praemie>=999.999&&praemie<=3000.001,JSON.stringify({version,praemie,incomeBefore}));
  await page.evaluate(()=>{S.kasse+=5000;}); // separate cash-only reward, must not appear in income
  if(version==='nachher'){
   const data=await page.evaluate(()=>{
    const q=einnahmenAufteilung();const total=S.eingenommen;
    const report=__erzweltCertificate.report();
    const paket={saveFormat:SPIELSTAND_FORMAT,schemaVersion:SPIELSTAND_VERSION,slot:{name:'Test',savedAt:new Date().toISOString()},gameState:S};
    const wieder=spielstandDatei(JSON.stringify(paket)).state.einnahmenQuellen;
    const alt=JSON.parse(JSON.stringify(paket));delete alt.gameState.einnahmenQuellen;
    const altState=spielzustandAufbauen(spielstandDatei(JSON.stringify(alt)).state);
    const manip=JSON.parse(JSON.stringify(paket));manip.gameState.einnahmenQuellen.tiere=-1;
    let abgelehnt=false;try{spielstandDatei(JSON.stringify(manip));}catch{abgelehnt=true;}
    return {q,total,report:report.quellen,wieder,alt:altState.einnahmenQuellen,abgelehnt};
   });
   assert.equal(data.q.produkte,result.verkauft);assert.ok(Math.abs(data.q.tiere-praemie)<1e-6);
   assert.ok(Math.abs(data.q.verbesserungen-result.rate/30)<1e-6);
   assert.equal(data.q.frueher,0);assert.deepEqual(data.q,data.report);
   assert.ok(Math.abs(data.wieder.tiere-praemie)<1e-6);assert.equal(data.alt.tiere,0);assert.ok(data.abgelehnt);
   assert.ok(Math.abs(data.total-data.q.produkte-data.q.verbesserungen-data.q.tiere)<1e-6);
  }
  // Complete the first month through the real day loop, including the wage bill.
  const monatDaten=await page.evaluate(()=>{
   for(let i=0;i<30;i++)tagVor();
   const z=S.monatsBuch.at(-1);
   return {tag:S.tag,buch:S.monatsBuch.length,ein:chf(z.ein),betrieb:chf(-z.betrieb),invest:chf(-Math.max(0,z.aus-z.betrieb)),erg:chf(z.ein-z.aus)};
  });
  assert.equal(monatDaten.tag,32);assert.equal(monatDaten.buch,1);
  for(const [width,height,schrift] of [[320,700,106],[390,844,106],[1280,800,106],[360,800,175]]){
   await page.setViewportSize({width,height});await page.evaluate(s=>{OPT.schrift=s;optAnwenden();},schrift);
   await page.locator('#hud .pille.kasse').click();
   const tafel=page.locator('#lupe .tafel');await tafel.waitFor();
   if(version==='nachher'){
    const card=page.locator('.mu-quellen:not(.mu-monat)');await card.waitFor();
    for(const text of ['Produktverkäufe','Verbesserungen','Tierprämien','Total','Übrige Kassenbewegungen'])assert.match(await card.innerText(),new RegExp(text));
    assert.ok(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && [...el.querySelectorAll('.mu-quelle')].every(r=>r.scrollWidth<=r.clientWidth+1)));
    assert.equal(await page.locator('.mu-monat').count(),2);
    assert.equal(await page.locator('.mu-tabelle').count(),0);
    assert.equal(await page.locator('.mu-jetzt .mu-monat-kopf b').innerText(),'Monat 2');
    assert.match(await page.locator('.mu-jetzt').innerText(),/Noch offen/);
    const geschlossen=page.locator('.mu-monat').last();
    assert.equal(await geschlossen.locator('.mu-monat-kopf b').innerText(),'Monat 1');
    assert.deepEqual(await geschlossen.locator('.mu-quelle b').allTextContents(),[monatDaten.ein,monatDaten.betrieb,monatDaten.invest,monatDaten.erg]);
    assert.ok(await page.locator('.mu-monate').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&[...el.querySelectorAll('.mu-monat,.mu-quelle')].every(r=>r.scrollWidth<=r.clientWidth+1)));

   }
   if(width===390&&process.env.EINNAHMEN_SCREENSHOT){
    await tafel.screenshot({path:process.env.EINNAHMEN_SCREENSHOT+'-'+version+'.png'});
    if(version==='nachher'){
     await page.locator('.mu-monate').scrollIntoViewIfNeeded();
     await page.locator('.mu-monate').screenshot({path:process.env.EINNAHMEN_SCREENSHOT+'-monate.png'});
    }
   }
   await page.locator('#lupe .xzu').click();
  }
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: actual sales, automatic perk income, animal click, separate cash bonus, save import, real monthly settlement, card values, 320/390/1280 and large font overview');
}finally{await browser.close()}
