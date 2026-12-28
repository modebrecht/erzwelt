import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const fixture=JSON.parse(await readFile(new URL('../zustaende/firma-engpass.json',import.meta.url),'utf8'));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--no-proxy-server']}: {})});
const url=process.env.ERZWELT_URL||'http://127.0.0.1:4173/index.html';
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(url);await page.evaluate(f=>{localStorage.clear();for(const [k,v] of Object.entries(f))localStorage.setItem(k,v);},fixture);
 await page.reload();await page.locator('#spielmenue-weiter').click();
 const id='katanga';await page.evaluate(id=>{tempoSetzen(0);S.tutorial=TUTORIAL.length;S.minen[id].stufe=1;delete S.minen[id].lohnProzent;S.minen[id].zufriedenheit=50;seiteWechseln('karte');blattFuellen('mine',id);},id);
 const r=()=>page.locator('.lohn-regler');
 assert.equal(await r().inputValue(),'100');
 // Pointer drag uses a real slider; the range must not be replaced on a render tick.
 await r().scrollIntoViewIfNeeded();
 const rect=await r().boundingBox(), mid=rect.y+rect.height/2;
 await page.mouse.move(rect.x+17+(rect.width-34)*30/110,mid);
 await page.mouse.down();await page.mouse.move(rect.x+rect.width*.8,mid,{steps:8});
 const draft=Number(await r().inputValue());assert.ok(draft>100);
 assert.equal(await page.evaluate(id=>lohnProzent(S.minen[id]),id),100);
 assert.equal(await r().evaluate(e=>{blattFuellen('mine',e.dataset.id);return e.isConnected;}),true);
 await page.mouse.up();assert.equal(await page.evaluate(id=>lohnProzent(S.minen[id]),id),draft);
 await r().fill('100');await r().dispatchEvent('change');

 const initial=await page.evaluate(id=>({total:lohnsumme(),mine:lohnVorschau(id).kosten,person:LAND[MINEN.find(m=>m.id===id).land].lohn,zuf:S.minen[id].zufriedenheit}),id);
 await r().evaluate(e=>{e.value=135;e.dispatchEvent(new Event('input',{bubbles:true}));});
 assert.equal(await page.locator('[data-lohn-wert]').innerText(),'135 %');
 assert.equal(await page.evaluate(id=>lohnProzent(S.minen[id]),id),100,'Vorschau bucht nicht');
 await r().dispatchEvent('change');
 assert.equal(await page.evaluate(id=>lohnProzent(S.minen[id]),id),135);
 assert.ok(await page.evaluate(()=>S.wissenQuestFlow.flags.lohn),'Wissensaufgabe wird bei tatsächlicher Änderung erfüllt');
 let vergangen=null;
 for(let p=70;p<=180;p+=5){
  await r().fill(String(p));await r().dispatchEvent('change');
  const v=await page.evaluate(id=>({p:lohnProzent(S.minen[id]),...lohnVorschau(id),total:lohnsumme(),zuf:S.minen[id].zufriedenheit,anzeige:document.querySelector('[data-lohn-person]').textContent}),id);
  assert.equal(v.p,p);
  assert.ok(Math.abs(v.person-initial.person*p/100)<1e-6);
  assert.ok(Math.abs(v.total-initial.total-initial.mine*(p/100-1))<1e-6);
  assert.equal(v.zuf,initial.zuf,'Hin- und Herschieben verschafft keine Zufriedenheit');
  if(vergangen){assert.ok(v.ziel>vergangen.ziel);assert.ok(v.menge>vergangen.menge);}
  vergangen=v;
 }
 const anker=await page.evaluate(id=>[70,100,145,180].map(p=>lohnDaten(S.minen[id],p).ziel),id);
 assert.deepEqual(anker,[22,56,86,95]);
 // Real keyboard and range boundaries.
 await r().press('End');await r().press('ArrowLeft');
 assert.equal(await page.evaluate(id=>lohnProzent(S.minen[id]),id),175);
 await r().press('ArrowRight');
 assert.equal(await page.evaluate(id=>lohnProzent(S.minen[id]),id),180);
 // Import keeps percentage; legacy anchor stays exact and invalid percentages are rejected.
 const save=await page.evaluate(id=>{
   const paket={saveFormat:SPIELSTAND_FORMAT,schemaVersion:SPIELSTAND_VERSION,slot:{name:'Test',savedAt:new Date().toISOString()},gameState:S};
   const neu=spielstandDatei(JSON.stringify(paket)).state;
   const alt=JSON.parse(JSON.stringify(paket));delete alt.gameState.minen[id].lohnProzent;alt.gameState.minen[id].stufe=2;
   const legacy=spielstandDatei(JSON.stringify(alt)).state;
   const bad=[];for(const p of [69,71,185,100.5,"100"]){const a=JSON.parse(JSON.stringify(paket));a.gameState.minen[id].lohnProzent=p;try{spielstandDatei(JSON.stringify(a));bad.push(p);}catch{}}
   return {neu:lohnProzent(neu.minen[id]),alt:lohnProzent(legacy.minen[id]),bad};
 },id);assert.deepEqual(save,{neu:180,alt:145,bad:[]});
 // Real daily accounting and satisfaction evolve, not instantly.
 const day=await page.evaluate(id=>{const m=S.minen[id],ziel=lohnZiel(id),old=m.zufriedenheit,lohn=lohnsumme(),vor=S.lohnLauf;S.tag=10;tagVor();return {ziel,old,neu:m.zufriedenheit,lohn,delta:S.lohnLauf-vor};},id);
 assert.ok(Math.abs(day.neu-(day.old+(day.ziel-day.old)*.04))<1e-6);
 assert.ok(Math.abs(day.delta-day.lohn/30)<1e-6);
 // At maximum no misleading 'raise wage' option; lower wage goes to next anchor.
 const event=await page.evaluate(id=>{const ev=EREIGNISSE.find(e=>e.id==='protest'),m=S.minen[id];lohnSetzen(m,180);const max=ev.bau(id).wahlen.length;lohnSetzen(m,110);const e=ev.bau(id);e.wahlen[0].tun();return {max,after:lohnProzent(m)};},id);
 assert.deepEqual(event,{max:2,after:145});
 for(const [w,h,s] of [[320,700,106],[390,844,106],[1280,800,106],[320,700,175]]){
  await page.setViewportSize({width:w,height:h});await page.evaluate(([id,s])=>{OPT.schrift=s;optAnwenden();blattStand='';blattFuellen('mine',id);},[id,s]);
  await page.locator('.lohn-karte').waitFor();assert.ok(await page.locator('.lohn-karte').evaluate(e=>[e,...e.querySelectorAll('.daten-zeile,.lohn-regler-kopf,.lohn-skala')].every(x=>x.scrollWidth<=x.clientWidth+2)));
  if(process.env.LOHN_SCREENSHOT_DIR&&w===390){await mkdir(process.env.LOHN_SCREENSHOT_DIR,{recursive:true});await page.waitForTimeout(6200);await page.locator('.lohn-karte').screenshot({path:process.env.LOHN_SCREENSHOT_DIR+'/lohn-regler.png'});}
 }
 assert.deepEqual(errors,[]);console.log('PASS: 23 Lohnwerte, Vorschau/Commit, Keyboard, Altspielstände, ungültige Importe, Monatsabrechnung, Zufriedenheit, Ereignisse und vier Layouts.');
}finally{await browser.close();}
