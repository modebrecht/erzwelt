import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const ls=JSON.parse(await readFile(new URL('../zustaende/firma-engpass.json',import.meta.url),'utf8'));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--no-proxy-server']}: {})});
const url=process.env.ERZWELT_URL||'http://127.0.0.1:4173/index.html', dir=process.env.FIRMA_BUDGET_SCREENSHOTS;
if(dir)await mkdir(dir,{recursive:true});
try{
 for(const [name,addr] of [...(process.env.FIRMA_BUDGET_VORHER?[['vorher',process.env.FIRMA_BUDGET_VORHER]]:[]),['nachher',url]]){
  const p=await browser.newPage({viewport:{width:390,height:1000},deviceScaleFactor:2,reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(addr);await p.evaluate(ls=>{localStorage.clear();for(const [k,v] of Object.entries(ls))localStorage.setItem(k,v);},ls);
  await p.reload();await p.locator('#spielmenue-weiter').click();
  await p.evaluate(()=>{
    Object.defineProperty(document,'visibilityState',{get:()=>'hidden'});
    OPT.anim=0;document.body.dataset.anim='0';tempoSetzen(0);
    S.tutorial=TUTORIAL.length; S.ende=null;S.schwierigkeit='einfach';S.kasse=500000;
    S.perks={}; S.minen={};S.raff={};S.fabriken=[];S.arbeiterGesamt=0;S.verkaeufer=0;
    S.nebel.offen=['europa','afrika','suedamerika','asien'];S.nebel.unterwegs=null;
    seiteWechseln('karte');blattZu();zeichnen();
  });
  const mine=await p.evaluate(()=>MINEN.find(d=>d.mat===START_MATERIALIEN[0]).id);
  const open=async(art,id)=>p.evaluate(({art,id})=>{blattZu();blattFuellen(art,id);},{art,id});
  const shot=async(label,selector)=>{if(dir){const el=p.locator(selector);await el.screenshot({path:dir+'/'+label+'-'+name+'.png'});}};
  const budget=p.locator('#blattinhalt .kaufbudget');
  const expectBudget=async(card,preis,rest,fix=null)=>{
    assert.equal(+(await card.getAttribute('data-kaufpreis')),preis);
    assert.equal(+(await card.locator('[data-kauf-rest]').getAttribute('data-kauf-rest')),rest);
    assert.equal(await card.locator('[data-kauf-rest]').innerText(),await p.evaluate(n=>chf(n<0?Math.ceil(-n):n),rest));
    assert.match(await card.innerText(),rest<0?/Es fehlen/:/Kasse danach/);
    if(fix!==null)assert.equal(+(await card.locator('[data-kauf-fix]').getAttribute('data-kauf-fix')),fix);
  };
  await open('mine',mine);await shot('1-mine','#blatt');
  if(name==='nachher'){
    const cost=await p.evaluate(id=>MINEN.find(d=>d.id===id).erschliessung,mine);
    await expectBudget(budget,cost,500000-cost);
    await p.evaluate(cost=>{S.kasse=cost-100;blattStand='';blattFuellen('mine',offenesBlatt.id);},cost);
    await expectBudget(budget,cost,-100);
    assert.ok(await p.locator('[data-tun="mine-auf"]').isDisabled());
    await p.evaluate(cost=>{S.kasse=cost;blattStand='';blattFuellen('mine',offenesBlatt.id);},cost);
    await expectBudget(budget,cost,0);assert.ok(await p.locator('[data-tun="mine-auf"]').isEnabled());
    await p.locator('[data-tun="mine-auf"]').click();assert.equal(await p.evaluate(()=>S.kasse),0);
    assert.ok(await p.evaluate(id=>!!S.minen[id],mine));
  }
  await p.evaluate(()=>{S.kasse=500000;});await open('raff','r_china');await shot('2-raff','#blatt');
  if(name==='nachher'){
    await expectBudget(budget,180000,320000);
    assert.match(await p.locator('#blattinhalt .werte').innerText(),/4.?500/);
    await p.locator('[data-tun="raff-bau"]').click();
    assert.equal(await p.evaluate(()=>S.kasse),320000);assert.equal(await p.evaluate(()=>betriebskostenMonat()),4500);
  }
  const prod=await p.evaluate(()=>START_PRODUKT);
  // Tutorial catalog shows just the cable factory, using the exact real factory purchase.
  await p.evaluate(()=>{S.kasse=500000;S.tutorial=TUTORIAL.findIndex(t=>t.id==='fab');S.raff={r_china:{arbeiter:5,ausbau:0}};});
  await open('fab','china');await shot('3-fab','#blatt');
  if(name==='nachher'){
    const cost=await p.evaluate(()=>PRODUKT[START_PRODUKT].kosten);
    await expectBudget(budget,cost,500000-cost,7000);
    const vor=await p.evaluate(()=>betriebskostenMonat());
    await p.locator('[data-tun="fab-bau"][data-p="'+prod+'"]').click();
    assert.equal(await p.evaluate(()=>S.kasse),500000-cost);
    assert.equal(await p.evaluate(()=>betriebskostenMonat()),vor+7000);
  }
  await p.evaluate(()=>{blattZu();S.kasse=500000;S.tutorial=TUTORIAL.findIndex(t=>t.id==='raff-suchen');S.raff={};S.fabriken=[];S.nebel.offen=['europa','afrika'];S.nebel.unterwegs=null;S.schwierigkeit='mittel';__erzweltNebel.fragen('asien');});
  await p.evaluate(()=>{if(document.querySelector('#tutorial-lernfeedback'))document.querySelector('#tutorial-lernfeedback').style.visibility='hidden';});
  await shot('4-expedition','.expedition-fenster .tafel');
  if(name==='nachher'){
    const c=p.locator('.expedition-fenster .kaufbudget');
    await expectBudget(c,80000,420000);
    const t=await p.evaluate(()=>TUTORIAL.find(t=>t.id==='raff-suchen').text);
    assert.match(t,/Guangzhou.*260.000.*Pori.*390.000/);
    assert.match(t,/5 Personen.*4.750.*19.500/);
    const alt=await p.evaluate(()=>{S.nebel.offen.push('suedamerika');const t=TUTORIAL.find(t=>t.id==='raff-suchen').text;S.nebel.offen.pop();return t;});
    assert.match(alt,/Guangzhou.*260.000.*Antofagasta.*250.000/);
    assert.match(alt,/5 Personen.*4.750.*5.750/);
    for(const [width,height,schrift] of [[320,700,106],[390,844,106],[1280,800,106],[320,700,175]]){
      await p.setViewportSize({width,height});await p.evaluate(s=>{OPT.schrift=s;optAnwenden();__erzweltNebel.fragen('asien');},schrift);
      const fits=e=>[e,...e.querySelectorAll('.kaufbudget,.daten-zeile')].every(n=>n.scrollWidth<=n.clientWidth+2);
      assert.ok(await p.locator('.expedition-fenster .tafel').evaluate(fits),JSON.stringify({width,schrift,expedition:true}));
      assert.ok(await p.locator('.expedition-fenster .tafel').evaluate(e=>{
        const h=e.querySelector('h2').getBoundingClientRect(),x=e.querySelector('.xzu').getBoundingClientRect(),p=e.querySelector('.nb-inhalt').getBoundingClientRect();
        return h.right<=x.left+1 && p.top>=x.bottom-1 && p.height>0;
      }),JSON.stringify({width,schrift,header:true}));
      await p.locator('.expedition-fenster .xzu').click();
      await p.evaluate(()=>{S.tutorial=TUTORIAL.length;S.nebel.offen.push('asien');});
      await open('raff','r_china');assert.ok(await p.locator('#blattinhalt').evaluate(fits),JSON.stringify({width,schrift,raff:true}));
      assert.match(await p.locator('#blattinhalt .werte').innerText(),/9.000/);
      await open('fab','china');assert.ok(await p.locator('#blattinhalt').evaluate(fits),JSON.stringify({width,schrift,fab:true}));
      const fabCard=p.locator('[data-tun="fab-bau"][data-p="'+prod+'"]').locator('..').locator('.kaufbudget');
      assert.equal(+(await fabCard.locator('[data-kauf-fix]').getAttribute('data-kauf-fix')),14000);
      await p.evaluate(()=>{blattZu();S.nebel.offen=S.nebel.offen.filter(x=>x!=='asien');__erzweltNebel.fragen('asien');});
    }
    await p.locator('.expedition-fenster .xzu').click();
    await p.evaluate(()=>{S.nebel.offen.push('asien');S.schwierigkeit='schwer';S.perks={kette2:true,mod1:true};});
    await open('raff','r_china');
    assert.match(await p.locator('#blattinhalt .werte').innerText(),/6.885/);
    await open('fab','china');
    const perkFix=p.locator('[data-tun="fab-bau"][data-p="'+prod+'"]').locator('..').locator('[data-kauf-fix]');
    assert.equal(+(await perkFix.getAttribute('data-kauf-fix')),10710);
    await p.evaluate(()=>{blattZu();S.nebel.offen=S.nebel.offen.filter(x=>x!=='asien');S.kasse=79999.75;__erzweltNebel.fragen('asien');});
    await expectBudget(c,80000,-0.25);assert.ok(await p.locator('.expedition-fenster [data-nb="los"]').isDisabled());
    await p.evaluate(()=>{S.kasse=79999;__erzweltNebel.fragen('asien');});
    await expectBudget(c,80000,-1);assert.ok(await p.locator('.expedition-fenster [data-nb="los"]').isDisabled());
    await p.evaluate(()=>{S.kasse=80000;__erzweltNebel.fragen('asien');});
    await p.locator('.expedition-fenster [data-nb="los"]').click();
    assert.equal(await p.evaluate(()=>S.kasse),0);assert.equal(await p.evaluate(()=>S.nebel.unterwegs.region),'asien');
  }
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('PASS: Kaufbudgets, echte Kassenbuchungen, Fixkosten nach Schwierigkeit, Asienvergleich, vier Bildschirmgrössen.');
}finally{await browser.close();}
