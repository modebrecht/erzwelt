// Holzfäller: echte Brücke bauen, automatische Ernte und 3D-Fussweg.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const base=process.env.ERZWELT_URL||'http://127.0.0.1:4173/index.html';
const errors=[];
async function start(drei){
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});
  await page.addInitScript(()=>window.__ohneWinterkarte=true);
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base+(drei?'?dorf3d=fest':''));
  await page.locator('#spielmenue-neu').click();
  if(await page.locator('#bilder-intro').isVisible())await page.keyboard.press('Escape');
  await page.getByRole('button',{name:/Einfach/}).filter({visible:true}).first().click();
  await page.locator('[data-sd-tun="name-los"]').click();
  if(drei) await page.waitForFunction(()=>__erzweltDorf3d.info().aktiv,null,{timeout:30000});
  return page;
}
try{
  const page=await start(false);
  const vor=await page.evaluate(()=>{
    const A=__erzweltSiedlung,z=S.siedlung;
    tempoSetzen(0);
    const h=A.START-1,b=h-1,w=b-1,nah=h-12,weit=w-1;
    const t=Array(A.N).fill('f');
    t[A.START]=t[h]='l';t[b]='b';t[w]=t[nah]='w';t[weit]='l';
    Object.assign(z,{typ:t.join(''),geb:{[A.START]:'feuer',[h]:'holzfaeller'},liste:[],arbeit:{},holz:59,wasser:300,nahrung:300,leute:5,axt:1,epoche:2,gefaellt:10,upg:{},nachbar:0,winterOk:true});
    const lokal=A.holzfaellerZiel(h);
    // Beseitige den lokalen Wald; ohne Brücke ist der andere Wald nicht erreichbar.
    const x=z.typ.split('');x[nah]='l';z.typ=x.join('');
    const vorher=A.holzfaellerZiel(h);
    A.schritt(1);
    const vorArbeit=z.arbeit[w]||0;
    A.tun('abwaehlen');A.feldTippen(b);
    return {h,b,w,nah,weit,lokal,vorher,vorArbeit};
  });
  assert.equal(vor.lokal,vor.nah);
  assert.equal(vor.vorher,undefined);
  assert.equal(vor.vorArbeit,0);
  const bruecke=page.locator('[data-sd-tun="bruecke"]');
  await bruecke.waitFor({state:'visible'});
  const nach=await bruecke.evaluate((btn,{h,b,w,nah,weit})=>{
    const A=__erzweltSiedlung,z=S.siedlung;
    z.holz=59;btn.click();
    const gebaut=z.geb[b],ziel=A.holzfaellerZiel(h),weg=A.zustand3d().holzwege[h];
    A.schritt(1);const arbeit=z.arbeit[w];
    // Ein lokaler Baum bleibt vor dem Brücken-Wald bevorzugt.
    const t=z.typ.split('');t[nah]='w';z.typ=t.join('');
    const lokal=A.holzfaellerZiel(h);
    t[nah]='l';z.typ=t.join('');
    for(let k=0;k<36;k++)A.schritt(.5);
    const gefaellt=z.typ[w]==='l';
    // Zweifeldrige Wasserstrecke: erste Brücke alleine reicht nicht.
    t[w]='b';t[weit]='w';z.typ=t.join('');z.arbeit={};z.liste=[];
    const unvollstaendig=A.holzfaellerZiel(h);
    
    z.geb[w]='bruecke';const komplett=A.holzfaellerZiel(h),weg2=A.zustand3d().holzwege[h];
    delete z.geb[b];const abgerissen=A.holzfaellerZiel(h);
    // Ein Boot ersetzt die Brücke für den Holzfäller nicht.
    const steg=A.nachbarn(h).find(j=>j!==b&&j!==A.START&&A.nachbarn(b).includes(j));
    t[steg]='l';z.typ=t.join('');z.geb[steg]='steg';
    const bootErreichbar=A.erreicht().has(b),mitBoot=A.holzfaellerZiel(h);
    // Eine Lichtung direkt jenseits des unbebauten Wassers ist auch kein Pflanzort.
    t[w]='l';t[weit]='f';t[nah]='f';delete z.geb[w];z.typ=t.join('');
    const pflanzGesperrt=A.pflanzOrt(h)===undefined;
    return {gebaut,ziel,weg,arbeit,lokal,gefaellt,unvollstaendig,komplett,weg2,abgerissen,bootErreichbar,mitBoot,pflanzGesperrt};
  },vor);
  assert.equal(nach.gebaut,'bruecke');
  assert.equal(nach.ziel,vor.w);assert.deepEqual(nach.weg,[vor.h,vor.b,vor.w]);
  assert.ok(Math.abs(nach.arbeit-.9)<1e-8,JSON.stringify(nach));
  assert.equal(nach.lokal,vor.nah);assert.equal(nach.gefaellt,true);
  assert.equal(nach.unvollstaendig,undefined);assert.equal(nach.komplett,vor.weit);
  assert.deepEqual(nach.weg2,[vor.h,vor.b,vor.w,vor.weit]);assert.equal(nach.abgerissen,undefined);assert.equal(nach.bootErreichbar,true);assert.equal(nach.mitBoot,undefined);assert.equal(nach.pflanzGesperrt,true);
  console.log('PASS: reale Brückentaste, lokaler Wald zuerst, keine Ernte ohne vollständige Brücke, Ernte mit unverändertem Tempo.');
  await page.close();
  if(process.env.HOLZ_BRUECKE_3D==='1'){
    const drei=await start(true);
    const daten=await drei.evaluate(()=>{
      const A=__erzweltSiedlung,z=S.siedlung;
      tempoSetzen(0);OPT.anim=1;
      const h=A.START-1,b=h-1,w=b-1,weiter=w-1,t=Array(A.N).fill('f');
      t[A.START]=t[h]='l';t[b]='b';t[w]='w';t[weiter]='g';
      Object.assign(z,{typ:t.join(''),geb:{[A.START]:'feuer',[h]:'holzfaeller',[b]:'bruecke'},liste:[],arbeit:{},holz:59,wasser:300,nahrung:300,leute:5,axt:1,epoche:2,gefaellt:10,upg:{},nachbar:0,winterOk:true,erkundet:[w,weiter]});
      A.tun('abwaehlen');return {h,b,w};
    });
    let bruecke=false,drueben=false;
    for(let k=0;k<180&&!drueben;k++){
      const r=await drei.evaluate(({h,b,w})=>{
        const z=S.siedlung;z.arbeit={}; // den Baum für die Beobachtung der Bewegung stehen lassen
        const person=__erzweltDorf3d.leutePos().find(p=>p[4]==='geb:'+h);
        if(!person)return null;
        return {feld:person[3],nass:z.typ[person[3]]==='b'&&z.geb[person[3]]!=='bruecke',bruecke:person[3]===b,drueben:person[3]===w};
      },daten);
      if(r){assert.equal(r.nass,false,JSON.stringify(r));bruecke ||= r.bruecke;drueben ||= r.drueben;}
      await drei.waitForTimeout(150);
    }
    assert.ok(bruecke&&drueben,'Holzfäller läuft sichtbar über Brücke und erreicht den Wald: '+JSON.stringify({bruecke,drueben}));
    console.log('PASS: Holzfäller in 3D tatsächlich zu Fuss über die Brücke, nicht durchs Wasser.');
    await drei.close();
  }
  assert.deepEqual(errors,[]);
} finally{await browser.close();}
