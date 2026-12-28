// Broad visual inspection of existing navigation. Test fixtures never alter a real player's save.
import assert from 'node:assert/strict';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--no-proxy-server']}: {})});
const url=process.env.ERZWELT_URL||'http://127.0.0.1:4173/index.html';
const fixture=JSON.parse(await readFile(new URL('../zustaende/firma-engpass.json',import.meta.url),'utf8'));
const dir=process.env.PREMIUM_SCREENSHOT_DIR;
const screenshots = process.env.PREMIUM_SCREENSHOT_ALL === '1' ? null : new Set(['markt','markt-weitere','wissen-geologie-details','wissen-leute-details','wissen-modell','einstellungen','audio','dorf-verlauf','meldungsverlauf','reiter-wissen','kapitel-schweiz','monate']);
if(dir)await mkdir(dir,{recursive:true});
const audit=[];
const widths=process.env.PREMIUM_MATRIX?JSON.parse(process.env.PREMIUM_MATRIX):process.env.PREMIUM_LARGE==='1'?[[360,800,175]]:process.env.PREMIUM_WIDE==='1'?[[320,700,106],[390,844,106],[768,1024,106],[1280,800,106],[360,800,175],[320,700,175]]:[[390,844,106]];
async function inspect(page, label, selector){
 const loc=page.locator(selector).first();await loc.waitFor({state:'visible',timeout:5000});
 await page.waitForTimeout(120);
 const res=await loc.evaluate(el=>{
  const rect=el.getBoundingClientRect();
  const visible=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
  const overflow=[el,...el.querySelectorAll('#lupeinhalt,#einstinhalt,table,.karte,.daten-karte,.daten-raster,.zeile,.reglerzeile,.titelzeile,.sd-bau,.sd-panel,.sd-aufgabe,.sd-vorrat,.sd-zs-karte,.sd-wahl button,.wahl,.segkarte,.pe-produkt,.toast-history-item,.slot-karte,.segment,.segment button,.lohn-regler-kopf,.lohn-kennzahlen,.lohn-skala,.werte,.wert,.daten-zeile,.daten-metrik,.ausbaukopf,.pe-reiterleiste,.pe-reiter,.tafel-kopf,.besetzung,.wahlgruppe,.wahlgruppe button,.crewzeile,.sd-bau button')].filter(visible).filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+2).map(e=>({class:e.className,tag:e.tagName,delta:e.scrollWidth-e.clientWidth,text:e.innerText?.slice(0,90)}));
  return {w:Math.round(rect.width),h:Math.round(rect.height),overflow,tables:[...el.querySelectorAll('table')].filter(visible).length,buttons:[...el.querySelectorAll('button')].filter(visible).length,text:el.innerText?.slice(0,200)};
 });
 audit.push({viewport:page.viewportSize().width,schrift:await page.evaluate(()=>OPT.schrift),label,...res});
 if(dir&&page.viewportSize().width===390&&(!screenshots||screenshots.has(label)))await loc.screenshot({path:dir+'/'+label+'.png',timeout:10000}).catch(()=>{});
}
async function setup(page,schrift){
 await page.goto(url);await page.evaluate(f=>{localStorage.clear();for(const [k,v] of Object.entries(f))localStorage.setItem(k,v);},fixture);
 await page.reload();await page.evaluate(s=>{OPT.schrift=s;optAnwenden();},schrift);await inspect(page,'startmenu','#spielmenue');
 await page.locator('#spielmenue-slots').click();await inspect(page,'spielstaende','#spielmenue');await page.locator('.sm-zurueck').click();
 if(await page.locator('#spielmenue-audio').isVisible()){await page.locator('#spielmenue-audio').click();await inspect(page,'audio','#spielmenue');await page.locator('.sm-zurueck').click();}
 await page.locator('#spielmenue-weiter').click();
 await page.evaluate(()=>{tempoSetzen(0);S.engpassKarte=true;S.schwierigkeit='mittel';S.tutorial=TUTORIAL.length;seiteWechseln('karte');});
}
try{
 for(const [w,h,schrift] of widths){
  const page=await browser.newPage({viewport:{width:w,height:h},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await setup(page,schrift);
  for(const name of ['markt','team','ziel','wissen']){
   await page.evaluate(n=>seiteWechseln(n),name);
   await inspect(page,name,'#seite');
   if(name==='markt'){
    await page.locator('.weitere-produkte > summary').click();
    await inspect(page,'markt-weitere','#seite');
    const keep=await page.evaluate(()=>{seitenStand='';seiteFuellen('markt');return document.querySelector('.weitere-produkte').open;});
    if(!process.env.PREMIUM_BASELINE)assert.ok(keep,'Weitere Produkte bleiben offen');
    if(dir&&page.viewportSize().width===390){
     const m=page.locator('.markt-produkt').first();if(await m.count())await m.screenshot({path:dir+'/markt-produkt.png'});
     const roh=page.locator('.markt-material').first();if(await roh.count())await roh.screenshot({path:dir+'/markt-rohstoff.png'}).catch(()=>{});
    }
   }
  }
  if(!process.env.PREMIUM_BASELINE){
   const gleich=await page.evaluate(()=>{S.schwierigkeit='einfach';seitenStand='';seiteFuellen('wissen');const b=[...document.querySelectorAll('.pe-reiterleiste.drei .pe-reiter')].map(e=>e.getBoundingClientRect().width);S.schwierigkeit='mittel';seitenStand='';seiteFuellen('wissen');return b.length===3&&Math.max(...b)-Math.min(...b)<1;});
   assert.ok(gleich,'Drei Reiter gleich breit');
  }
  const segs=await page.evaluate(()=>WISSEN.map(x=>x.id));
  for(const id of segs){
   await page.evaluate(id=>lupeFuellen(id),id);
   await inspect(page,'wissen-'+id,'#lupe .tafel');
   if(await page.locator('#lupe .klapp-karte summary').count()){
    for(const d of await page.locator('#lupe .klapp-karte summary').all())await d.click();
    await inspect(page,'wissen-'+id+'-details','#lupe .tafel');
    if(dir&&page.viewportSize().width===390){const card=page.locator('#lupe .geo-material').first();if(await card.count())await card.screenshot({path:dir+'/wissen-'+id+'-daten.png'}).catch(()=>{});}
   }
   await page.locator('#lupe .xzu').click();
  }
  for(const id of ['geschichte','tiere','forschung']){
   await page.locator('[data-pe-reiter="'+id+'"]').click();await inspect(page,'reiter-'+id,'#seite');
   if(id==='forschung'&&await page.locator('.pe-ohne summary').count()){
    await page.locator('.pe-ohne summary').click();await inspect(page,'forschung-weitere','#seite');
   }
  }
  // History chapters have a common dialog; inspect every chapter in an isolated fixture.
  for(const id of await page.evaluate(()=>__erzweltGeschichte.kapitel.map(k=>typeof k==='string'?k:k.id))){
   const ok=await page.evaluate(id=>{(S.geschichte||={})[id]=1;__erzweltGeschichte.kapitelZeigen(id);return !document.getElementById('lupe').hidden;},id);
   if(ok){await inspect(page,'kapitel-'+id,'#lupe .tafel');await page.locator('#lupe .xzu').click();}
  }
  await page.evaluate(()=>{seiteWechseln('karte');einstFuellen();});
  await inspect(page,'einstellungen','#einst .tafel');
  if(!process.env.PREMIUM_BASELINE){
    const sticky=await page.evaluate(()=>{let el=document.querySelector('#einstinhalt'),x=document.querySelector('#einst .xzu');let a=x.getBoundingClientRect().top;el.scrollTop=el.scrollHeight;return {delta:Math.abs(a-x.getBoundingClientRect().top),scrolled:el.scrollTop>0};});
    assert.ok(sticky.delta<=1&&sticky.scrolled,'Schliesskreuz bleibt beim Scrollen sichtbar');
  }
  await page.locator('#einst .xzu').click();
  await page.locator('#hud .pille.kasse').click();await inspect(page,'monate','#lupe .tafel');await page.locator('#lupe .xzu').click();
  // The three decision events use the same dialog but different buttons, icon and text lengths.
  for(const id of ['protest','kinderarbeit','unglueck']){
   await page.evaluate(id=>{const m=S.minen[Object.keys(S.minen)[0]]; lohnSetzen(m,70);m.zufriedenheit=10;m.arbeiter=25;const e=EREIGNISSE.find(e=>e.id===id).bau();dialogZeigen(e);},id);
   await inspect(page,'ereignis-'+id,'#schleier .dialog');
   await page.locator('#d-wahlen .wahl').first().click();
  }
  for(const [art,ids] of await page.evaluate(()=>[['mine',[...new Set([...Object.keys(S.minen),MINEN.find(m=>!S.minen[m.id])?.id])].filter(Boolean)],['raff',[...new Set([...Object.keys(S.raff),RAFF_ORTE.find(m=>!S.raff[m.id])?.id])].filter(Boolean)],['fab',[...new Set([...S.fabriken.map(f=>f.land),FAB_ORTE.find(l=>!S.fabriken.some(f=>f.land===l))])].filter(Boolean)]])){
   for(const id of ids){
    await page.evaluate(([art,id])=>blattFuellen(art,id),[art,id]);await inspect(page,art+'-'+id,'#blattinhalt');
    if(art==='fab'&&await page.locator('.neue-linie summary').count()){await page.locator('.neue-linie summary').click();await inspect(page,'fab-neue-linie-'+id,'#blattinhalt');}
    await page.evaluate(()=>blattZu());
   }
  }
  // Worst actual staffing and monthly wage per location, including multi-digit CHF totals.
  const teuer=await page.evaluate(()=>{const d=[...MINEN].sort((a,b)=>b.plaetze*LAND[b.land].lohn-a.plaetze*LAND[a.land].lohn)[0];S.minen[d.id]={arbeiter:d.plaetze,stufe:1,zufriedenheit:80,stillBis:0,malus:1,malusBis:0,ausbau:0};blattFuellen('mine',d.id);return d.id;});
  await inspect(page,'lohn-max-'+teuer,'#blattinhalt');
  const wage=page.locator('.lohn-karte');if(dir&&w===320)await wage.screenshot({path:dir+'/lohn-max-'+schrift+'.png'});
  for(const i of [70,100,145,180]){
   const r=page.locator('.lohn-regler');await r.fill(String(i));await r.dispatchEvent('change');
   assert.equal(await page.evaluate(id=>lohnProzent(S.minen[id]),teuer),i);
   await inspect(page,'lohn-stufe-'+i,'#blattinhalt');
  }
  await page.evaluate(()=>blattZu());
  if(await page.locator('#filterknopf').isVisible()){await page.locator('#filterknopf').click();await inspect(page,'kartenansicht','#ebenen');await page.locator('#filterknopf').click();}
  if(await page.locator('#toast-history-control').isVisible()&&await page.locator('#toast-history-control').isEnabled()){await page.locator('#toast-history-control').click();await inspect(page,'meldungsverlauf','#toast-history-panel');}
  assert.deepEqual(errors,[]);await page.close();
  // Village: start the actual introductory flow, then exercise every building's actual detail panel.
  const village=await browser.newPage({viewport:{width:w,height:h},reducedMotion:'reduce'});
  const vErrors=[];village.on('pageerror',e=>vErrors.push(String(e)));
  await village.addInitScript(()=>window.__ohneWinterkarte=true);
  await village.goto(url);await village.evaluate(s=>{OPT.schrift=s;optAnwenden();},schrift);await village.locator('#spielmenue-neu').click();
  if(await village.locator('#bilder-intro').isVisible())await village.keyboard.press('Escape');
  await inspect(village,'schwierigkeit','#schleier .dialog');
  await village.getByRole('button',{name:/Einfach/}).filter({visible:true}).first().click();
  await inspect(village,'dorf-name','.sd-zeitsprung');
  await village.locator('[data-sd-tun="name-los"]').click();
  await village.evaluate(s=>{OPT.schrift=s;optAnwenden();},schrift);
  const gruppen=[['feuer','huette','brunnen','feld','jaeger','holzfaeller','lager'],['mine','ofen','handel','stall','speicher','raeucher','bruecke','steg'],['grube','koehler','rennofen','schmiede'],['wasserrad','spinnerei','kontor','bahnhof','dampf','schule']];
  const tile=await village.evaluate(()=>{const A=__erzweltSiedlung,z=S.siedlung;return A.nachbarn(A.START).find(i=>i!==z.nachbar);});
  for(const [j,gebaeude] of gruppen.entries()){
   await village.evaluate(({ep,tile})=>{
    const A=__erzweltSiedlung,z=S.siedlung;A.tun('abwaehlen');
    z.epoche=ep;z.axt=ep>=3?4:ep===2?2:0;z.leute=8;z.maxLeute=8;z.holz=120;z.nahrung=180;z.wasser=180;z.bronze=15;z.eisen=15;z.garn=15;
    z.typ=[...z.typ].map((c,i)=>i===tile?'l':c).join('');delete z.geb[tile];A.feldTippen(tile);
   },{ep:j+1,tile});
   await inspect(village,'dorf-epoche-'+(j+1)+'-bauen','.sd-panel');
   await inspect(village,'dorf-epoche-'+(j+1)+'-aufgabe','.sd-aufgabe');
   for(const g of gebaeude){
    await village.evaluate(({g,tile})=>{const A=__erzweltSiedlung,z=S.siedlung;A.tun('abwaehlen');z.geb[tile]=g;A.feldTippen(tile);},{g,tile});
    await inspect(village,'dorf-'+g,'.sd-panel');
   }
  }
  await village.evaluate(()=>__erzweltSiedlung.tun('abwaehlen'));
  for(const chip of ['holz','wasser','nahrung','leute']){
    await village.locator('[data-sd-chip="'+chip+'"]').dispatchEvent('click');
    if(await village.locator('.sd-blase').isVisible()){await inspect(village,'dorf-chip-'+chip,'.sd-blase');await village.locator('.sd-blase [data-sd-tun="blase-zu"]').dispatchEvent('click');}
  }
  await village.locator('.sd-verlauf-knopf').dispatchEvent('click');await inspect(village,'dorf-verlauf','.sd-verlauf');
  await village.locator('.sd-verlauf .sd-zu').dispatchEvent('click');
  for(const ep of [1,2,3,4])for(let nr=0;nr<3;nr++){
   await village.evaluate(([ep,nr])=>__erzweltSiedlung.fragenZeigen(ep,nr),[ep,nr]);
   if(await village.locator('.sd-zeitsprung').isVisible())await inspect(village,'dorf-fragen-'+ep+'-'+nr,'.sd-zeitsprung');
  }
  for(const art of ['bronzezeit','eisenzeit','industrie','gegenwart']){
   await village.evaluate(art=>__erzweltSiedlung.zeitsprungKarte(art),art);
   await inspect(village,'dorf-wechsel-'+art,'.sd-zeitsprung');
  }
  assert.deepEqual(vErrors,[]);await village.close();
 }
 console.log("Checked "+audit.length+" menu/panel views across "+widths.length+" screen configurations.");
 if(dir)await writeFile(dir+'/audit.json',JSON.stringify(audit,null,2));
 if(!process.env.PREMIUM_BASELINE){
  const overflow=audit.flatMap(x=>x.overflow.map(o=>({viewport:x.viewport,schrift:x.schrift,label:x.label,...o})));console.log('Overflow:',JSON.stringify(overflow));assert.deepEqual(overflow,[],'No horizontal overflow in inspected UI');
  const tables=audit.filter(x=>x.tables>0);assert.deepEqual(tables,[],'No active horizontal tables left');
 }
}finally{await browser.close();}
