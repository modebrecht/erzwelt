"use strict";
/* ============================================================
   EINFÜHRUNG – ein Schritt pro Teilaufgabe

   Das Tutorial führt an der Hand: Jede Aufgabe verlangt genau EINE
   Handlung an genau EINEM Ort, und nur dieser Ort leuchtet auf der Karte.
     Kupfer eröffnen → Kupfer besetzen → Aluminium eröffnen → besetzen →
     Zinn eröffnen → besetzen →
     Raffinerie bauen → besetzen → Kabelfabrik bauen → besetzen →
     selbst verkaufen → Verkaufsteam einsetzen
   - Vorgeschlagen werden die günstigsten Orte; wer schon eine passende
     Quelle oder Raffinerie hat (alter Spielstand), arbeitet mit dieser.
   - Neue Runde startet mit 0 Personen. Eingestellt wird direkt an der
     Station über den Regler (belegschaft-regler.js); dort steht, was das
     jeden Monat an Lohn kostet. Jede Station lässt sich nur bis zum Bedarf
     besetzen (Kupfer 15, Aluminium 5, Zinn 10, Raffinerie 5, Fabrik 5,
     Verkauf 4). Durchgerechnet: Damit läuft die Kette danach ohne Engpass
     (16 Kabel pro Tag hergestellt, bis 20 verkauft). Im Team-Reiter wird
     während der Einführung nicht eingestellt.
   - Kaufen geht nur am Zielort des aktuellen Schritts. Verbesserungen im
     Wissen gibt es erst nach der Einführung. So kann niemand das Geld
     ausgeben und dann feststecken.
   - Sitzen anderswo zu viele Leute (alter Spielstand), schickt die Aufgabe
     zuerst dorthin zum Umverteilen statt neu einzustellen.
   - Spielstände aus älteren Fassungen werden übernommen (S.einfuehrung).
   ============================================================ */
(function(){
  const VERSION = 5;   // 5: Schritt «Raffinerie in Asien suchen» vor der Raffinerie (Matty, 7.12.2026)                         // Marke im Spielstand: S.einfuehrung (4: Schritt «Fabrik voll besetzen»)
  const ALTE_LAENGE = 11;

  /* ---------- Orte ---------- */
  const minenDef = id => MINEN.find(d => d.id === id);
  const raffDef = id => RAFF_ORTE.find(d => d.id === id);
  // Epoche 3 (nebel.js): nur Orte ausserhalb des Nebels vorschlagen
  const sichtbar = (art, id) => !window.__erzweltNebel || window.__erzweltNebel.offen(art, id);
  const guenstigsteMine = k => { const l = MINEN.filter(d => d.mat === k).sort((a, b) => a.erschliessung - b.erschliessung); return l.find(d => sichtbar("mine", d.id)) || l[0]; };
  const quelle = k => materialMine(k) || guenstigsteMine(k).id;
  const raffId = () => { if (Object.keys(S.raff)[0]) return Object.keys(S.raff)[0]; const l = [...RAFF_ORTE].sort((a, b) => a.bau - b.bau); return (l.find(r => sichtbar("raff", r.id)) || l[0]).id; };
  /* Unter Nebel: Steht die günstigste Raffinerie in einer unerkundeten Region? Dann zuerst dorthin
     (7.12.2026: sonst schlug die Einführung Pori vor – Bau 390'000, Lohn 3'900 statt 180'000 und 950 in China;
     auf Mittel frass der Lohn den ganzen Gewinn). Gibt die Region zurück oder null. */
  const guenstigsteRaff = () => [...RAFF_ORTE].sort((a, b) => a.bau - b.bau)[0];
  const raffRegionFehlt = () => {
    const N = window.__erzweltNebel;
    if (!N || !S.nebel || Object.keys(S.raff).length) return null;
    const r = guenstigsteRaff();
    return sichtbar("raff", r.id) ? null : N.regionVonOrt(r.id);
  };
  const fabLand = () => {
    const eigene = S.fabriken.find(f => f.produkt === START_PRODUKT);
    if (eigene) return eigene.land;
    const rl = raffDef(raffId())?.land;
    return FAB_ORTE.includes(rl) && sichtbar("fab", rl) ? rl : (FAB_ORTE.find(l => sichtbar("fab", l)) || FAB_ORTE[0]);
  };
  const fabIndex = () => S.fabriken.findIndex(f => f.produkt === START_PRODUKT);
  const ortName = (art, id) => art === "mine" ? minenDef(id).ort : art === "raff" ? raffDef(id).ort : (LAND[id].fabrik || LAND[id].name);
  const pinZiel = (art, id) => `pin:${art}:${id}`;
  const fett = s => `«${s}»`;

  /* Wo sitzen mehr Leute, als die Einführung braucht? */
  function zuViele(ausser){
    const soll = {};
    for (const k of START_MATERIALIEN){ const id = materialMine(k); if (id) soll["mine:" + id] = BEDARF.quelle(k); }
    let best = null;
    const pruefe = (art, id, ist, brauch) => {
      if (art + ":" + id === ausser) return;
      const ueber = ist - brauch;
      if (ueber > 0 && (!best || ueber > best.ueber)) best = {art, id, ueber, ist, brauch};
    };
    for (const id in S.minen) pruefe("mine", id, S.minen[id].arbeiter, soll["mine:" + id] || 0);
    for (const id in S.raff) pruefe("raff", id, S.raff[id].arbeiter, 5);
    for (const f of S.fabriken) pruefe("fab", f.land, f.arbeiter, 5);
    return best;
  }

  /* ---------- Bedarf: so viele Leute braucht die Einführung ---------- */
  /* Abgestimmt (Simulation ohne Ereignisse, 120 Tage): Fabrik 5 → 16 Kabel pro Tag,
     dafür Kupfer 15, Aluminium 5, Zinn 10. Danach «Fabrik voll besetzen» (12 → 38 pro Tag, so viel wird gekauft)
     und Verkauf 8 → 40 pro Tag. Mit der vollen Fabrik reicht das Zinn nicht mehr: Die Engpass-Marke an Bisie zeigt
     es, das ist der erste eigene Schritt nach der Einführung (4.12.2026). */
  const BEDARF = {quelle: k => [15, 5, 10][START_MATERIALIEN.indexOf(k)] ?? 5, raff: 5, fab: 5, verkauf: 8};
  function bedarfListe(){
    const fi = fabIndex();
    return [
      ...START_MATERIALIEN.map(k => { const id = materialMine(k); return {name: MAT_NAME(k), soll: BEDARF.quelle(k), ist: id ? S.minen[id].arbeiter : 0}; }),
      {name:textVon("einfuehrung.raffinerie"), soll: BEDARF.raff, ist: Object.values(S.raff)[0]?.arbeiter || 0},
      {name:textVon("sekbklarheit.fabrik"), soll: fabSoll(), ist: fi >= 0 ? S.fabriken[fi].arbeiter : 0},
      {name:textVon("tutorialenhanc.verkauf"), soll: BEDARF.verkauf, ist: S.verkaeufer || 0}
    ];
  }
  // Ab dem Schritt «Fabrik voll besetzen» darf die Fabrik alle Plätze füllen
  const fabSoll = () => {
    const ab = TUTORIAL.findIndex(t => t.id === "fab-voll"), f = S.fabriken[fabIndex()];
    return ab >= 0 && S.tutorial >= ab && f ? fabPlaetze(f) : BEDARF.fab;
  };
  const offenerBedarf = () => bedarfListe().reduce((a, b) => a + Math.max(0, b.soll - b.ist), 0);

  /* Höchstzahl pro Station während der Einführung */
  function obergrenze(tun, ref){
    if (!tutorialLaeuft()) return null;
    if (tun === "crew"){
      const k = START_MATERIALIEN.find(k => materialMine(k) === String(ref));
      return k ? BEDARF.quelle(k) : 0;
    }
    if (tun === "rcrew") return BEDARF.raff;
    if (tun === "fcrew") return fabSoll();
    if (tun === "vcrew") return BEDARF.verkauf;
    return null;
  }
  function istWert(tun, ref){
    if (tun === "crew") return S.minen[ref]?.arbeiter || 0;
    if (tun === "rcrew") return S.raff[ref]?.arbeiter || 0;
    if (tun === "fcrew") return S.fabriken[+ref]?.arbeiter || 0;
    return S.verkaeufer || 0;
  }

  /* Text für Besetzungs-Schritte: zeigt um, wenn niemand frei ist. */
  function besetzen(art, id, n, normal){
    const ist = art === "mine" ? (S.minen[id]?.arbeiter || 0) : art === "raff" ? (S.raff[id]?.arbeiter || 0) : (S.fabriken[fabIndex()]?.arbeiter || 0);
    const fehlt = n - ist;
    const v = fehlt > 0 && freieArbeiter() < fehlt ? zuViele(art + ":" + id) : null;
    if (v) return {
      text: textVon("einfuehrung.in-arbeiten-noetig-sind", {p1:(ortName(v.art, v.id)), p2:(v.ist), p3:(v.brauch), p4:(ortName(v.art, v.id)), p5:(v.brauch)}),
      ziel: pinZiel(v.art, v.id), entlasten: v};
    return {text: normal, ziel: pinZiel(art, id)};
  }

  /* ---------- Die Schritte ---------- */
  const [CU, AL, SN] = START_MATERIALIEN;          // kupfer, alu, zinn
  const MAT_NAME = k => MATERIAL[k].name;

  function quellenSchritte(k, ikon, zusammenhangAuf, warum){
    const name = MAT_NAME(k), n = BEDARF.quelle(k);
    return [
      { id: k + "-auf", ikon, titel: `${name} abbauen`,
        get text(){ return textVon("einfuehrung.tippe-auf-der-karte", {p1:(fett(ortName("mine", quelle(k))))}); },
        zusammenhang: zusammenhangAuf,
        ziel: () => pinZiel("mine", quelle(k)),
        kauf: () => ({art:"mine", id: quelle(k)}),
        fertig: () => !!materialMine(k) },
      { id: k + "-crew", ikon:"person", get titel(){ return textVon("einfuehrung.personal-nach", {p1:(ortName("mine", quelle(k)))}); },
        get text(){
          const o = ortName("mine", quelle(k));
          const erst = k === START_MATERIALIEN[0] && !S.arbeiterGesamt
            ? textVon("einfuehrung.oeffne-und-schieb-den", {p1:(fett(o)), p2:(n)})
            : textVon("einfuehrung.oeffne-und-schieb-den-2", {p1:(fett(o)), p2:(n), p3:(warum ? " " + warum : "")});
          return besetzen("mine", quelle(k), n, erst).text;
        },
        zusammenhang: k === START_MATERIALIEN[0]
          ? textVon("einfuehrung.anstellen-nur-lohn")
          : textVon("einfuehrung.ohne-personal-wird-kein", {p1:(rohstoffName(k))}),
        ziel: () => besetzen("mine", quelle(k), n, "").ziel,
        crew: () => ({tun:"crew", ref: quelle(k), n}),
        fertig: () => { const id = materialMine(k); return !!id && S.minen[id].arbeiter >= n; } }
    ];
  }
  function rohstoffName(k){
    const id = quelle(k), def = minenDef(id);
    try { return typeof rohstoffDerMine === "function" ? rohstoffDerMine(def) : MAT_NAME(k) + "erz"; } catch (e){ return MAT_NAME(k) + "erz"; }
  }

  const SCHRITTE = [
    ...quellenSchritte(CU, "hacke", textVon("einfuehrung.das-ladekabel-braucht-kupfer"),
      textVon("einfuehrung.kabel-brauchen-doppelt-so")),
    ...quellenSchritte(AL, "berg", textVon("einfuehrung.bauxit-wird-spaeter-zu")),
    ...quellenSchritte(SN, "berg", textVon("einfuehrung.zinnerz-wird-spaeter-zu"),
      textVon("einfuehrung.zinnerz-enthaelt-wenig-zinn")),
    { id:"raff-suchen", ikon:"schiff", titel:textVon("einfuehrung.raffinerie-suchen"),
      get text(){
        const n = raffRegionFehlt() || "asien", u = S.nebel?.unterwegs, g = guenstigsteRaff(), eu = raffDef(raffId());
        if (u && u.region === n) return textVon("einfuehrung.raffinerie-suchen-unterwegs", {region:textVon("nebel.region." + n), tage:u.rest});
        const reise = window.__erzweltNebel?.reiseKosten?.(n) ?? 0;
        return textVon("einfuehrung.raffinerie-suchen-text", {ort:fett(ortName("raff", g.id)), land:LAND[g.land].name,
          gesamt:chf(g.bau+reise), lohn:chf(LAND[g.land].lohn*BEDARF.raff*perkMult("lohn")),
          ort2:ortName("raff", eu.id), bau2:chf(eu.bau), lohn2:chf(LAND[eu.land].lohn*BEDARF.raff*perkMult("lohn")),
          region:textVon("nebel.region." + n), n:BEDARF.raff, kosten:chf(reise)});
      },
      zusammenhang:textVon("einfuehrung.raffinerie-suchen-zusammenhang"),
      ziel: () => "expedition:" + (raffRegionFehlt() || "asien"),
      fertig: () => !raffRegionFehlt() },
    { id:"raff", ikon:"kolben", titel:textVon("einfuehrung.raffinerie-bauen"),
      get text(){ return textVon("einfuehrung.rohstoff-laesst-sich-nicht", {p1:(fett(ortName("raff", raffId())))}); },
      zusammenhang:textVon("einfuehrung.rohstoff-raffinerie-material"),
      ziel: () => pinZiel("raff", raffId()),
      kauf: () => ({art:"raff", id: raffId()}),
      fertig: () => Object.keys(S.raff).length > 0 },
    { id:"raffcrew", ikon:"person", get titel(){ return textVon("einfuehrung.personal-nach", {p1:(ortName("raff", raffId()))}); },
      get text(){ const o = ortName("raff", raffId()); return besetzen("raff", raffId(), 5, textVon("einfuehrung.oeffne-und-schieb-den-3", {p1:(fett(o))})).text; },
      zusammenhang:textVon("einfuehrung.ohne-personal-steht-die"),
      ziel: () => besetzen("raff", raffId(), 5, "").ziel,
      crew: () => ({tun:"rcrew", ref: raffId(), n:5}),
      fertig: () => Object.values(S.raff).some(r => r.arbeiter >= 5) },
    { id:"fab", ikon:"fabrik", titel:textVon("einfuehrung.kabelfabrik-bauen"),
      get text(){ return textVon("einfuehrung.tippe-auf-den-fabrikstandort", {p1:(fett(ortName("fab", fabLand())))}); },
      zusammenhang:textVon("einfuehrung.material-fabrik-produkt"),
      ziel: () => pinZiel("fab", fabLand()),
      kauf: () => ({art:"fab", id: fabLand()}),
      fertig: () => S.fabriken.length > 0 },
    { id:"fab-crew", ikon:"zahnrad", titel:textVon("einfuehrung.personal-in-die-fabrik"),
      get text(){
        const f = S.fabriken[fabIndex()];
        if (f && f.restbau > 0) return textVon("einfuehrung.die-fabrik-wird-gebaut", {p1:(f.restbau), p2:(f.restbau === 1 ? textVon("einfuehrung.tag") : textVon("einfuehrung.tage"))});
        return besetzen("fab", fabLand(), 5, textVon("einfuehrung.die-fabrik-ist-fertig", {p1:(fett(ortName("fab", fabLand())))})).text;
      },
      zusammenhang:textVon("einfuehrung.personal-material-ladekabel"),
      ziel: () => { const f = S.fabriken[fabIndex()]; return f && f.restbau > 0 ? pinZiel("fab", fabLand()) : besetzen("fab", fabLand(), 5, "").ziel; },
      crew: () => { const f = S.fabriken[fabIndex()]; return f && f.restbau <= 0 ? {tun:"fcrew", ref: fabIndex(), n:5} : null; },
      fertig: () => S.fabriken.some(f => f.restbau === 0 && f.arbeiter >= BEDARF.fab) },
    { id:"verkauf", ikon:"markt", titel:textVon("einfuehrung.ladekabel-selbst-verkaufen"),
      text:textVon("einfuehrung.tippe-unten-auf-markt"),
      zusammenhang:textVon("einfuehrung.produkt-verkauf-geld"),
      ziel: () => "dock:markt",
      fertig: () => S.verkauftSelber },
    // Nach dem ersten Verkauf: Fabrik ganz besetzen, damit die Produktion zur Nachfrage passt
    // (Durchspielen 4.12.2026: mit 5 Leuten blieb die Fabrik bei 16 von 39 Stück, das Ziel war so nicht zu schaffen)
    { id:"fab-voll", ikon:"zahnrad", titel:textVon("einfuehrung.fabrik-voll"),
      get text(){
        const f = S.fabriken[fabIndex()], p = f ? fabPlaetze(f) : 12, def = PRODUKT[START_PRODUKT];
        const ort = fett(ortName("fab", fabLand()));
        return besetzen("fab", fabLand(), p, textVon("einfuehrung.fabrik-voll-text", {ort, a:f ? f.arbeiter : 5, n:f ? Math.floor(f.arbeiter * def.proArbeiter * perkMult("fabrik")) : 0,
          gekauft:Math.round(nachfrage(START_PRODUKT)), p, voll:Math.floor(p * def.proArbeiter * perkMult("fabrik"))})).text;
      },
      zusammenhang:textVon("einfuehrung.fabrik-voll-zusammenhang"),
      ziel: () => { const f = S.fabriken[fabIndex()]; return besetzen("fab", fabLand(), f ? fabPlaetze(f) : 12, "").ziel; },
      crew: () => { const f = S.fabriken[fabIndex()]; return f ? {tun:"fcrew", ref: fabIndex(), n: fabPlaetze(f)} : null; },
      fertig: () => S.fabriken.some(f => f.restbau === 0 && f.arbeiter >= fabPlaetze(f)) },
    { id:"verkaeufer", ikon:"muenze", titel:textVon("einfuehrung.verkaufsteam-einsetzen"),
      get text(){
        return textVon("einfuehrung.im-markt-beim-verkaufsteam", {p1:(BEDARF.verkauf), p2:(STUECK_PRO_VERKAEUFER)});
      },
      zusammenhang:textVon("einfuehrung.das-verkaufsteam-verkauft-jeden"),
      ziel: () => "dock:markt",
      crew: () => ({tun:"vcrew", ref:null, n: BEDARF.verkauf}),
      fertig: () => (S.verkaeufer || 0) >= BEDARF.verkauf }
  ];

  TUTORIAL.splice(0, TUTORIAL.length, ...SCHRITTE);

  const schritt = () => tutorialSchritt();
  const kaufZiel = () => { const t = schritt(); return t && t.kauf ? t.kauf() : null; };

  /* ---------- Neue Runde: 0 Personen ---------- */
  const regeln = (window.__erzweltRegelnTeile ||= {});   // module/regeln.js
  regeln.neuerZustand = z => { z.arbeiterGesamt = 0; z.startTeam = 0; };

  /* ---------- Spielstände übernehmen ---------- */
  const LAENGE_FRUEHER = {undefined: ALTE_LAENGE, 2: 13, 3: 12, 4: 13};
  function migrieren(){
    if (!S || S.einfuehrung === VERSION) return;
    S.startTeam ??= 10;                                   // ältere Spielstände starteten mit zehn Personen
    if (S.tutorial >= (LAENGE_FRUEHER[S.einfuehrung] ?? ALTE_LAENGE)) S.tutorial = TUTORIAL.length;
    else if (S.tutorial > 0){
      S.tutorial = 0;                                   // still vorspulen, was schon erledigt ist
      while (tutorialLaeuft() && TUTORIAL[S.tutorial].fertig()) S.tutorial++;
    }
    S.einfuehrung = VERSION;
    if (typeof speichern === "function") speichern();
  }
  migrieren();

  /* Vor tutorialPruefen (module/einfuehrung.js) */
  (window.__erzweltEinfuehrungTeile ||= {}).migrieren = migrieren;
  /* Vor jedem Zeichnen (module/karte.js) */
  (window.__erzweltKarteTeile ||= {}).einfuehrungMigrieren = migrieren;

  /* ---------- Nur der Zielort ist kaufbar ---------- */
  const erlaubtKauf = (art, id) => {
    const k = kaufZiel();
    return !!k && k.art === art && (id === undefined || String(id) === String(k.id));
  };
  /* Wächter: undefined = Regel des Kerns gilt */
  regeln.mineErlaubt = id => tutorialLaeuft() ? (!!S.minen[id] || erlaubtKauf("mine", id)) : undefined;
  regeln.gesperrt = (art, id) => tutorialLaeuft() && (art === "mine" || art === "raff" || art === "fab") ? !erlaubtKauf(art, id) : undefined;

  function sperrHinweis(){
    const k = kaufZiel(), t = schritt();
    const ziel = k ? {art:k.art, id:k.id} : zielAusText(t && t.ziel());
    const wohin = ziel ? `<button class="einfuehrung-hin" data-einfuehrung-hin="${ziel.art}:${ziel.id}">${textVon("einfuehrung.zu-ort", {ort:ortName(ziel.art, ziel.id)})}</button>` : "";
    const was = k ? textVon("einfuehrung.hier-noch-nicht-in", {p1:(ortName(k.art, k.id))})
                  : textVon("einfuehrung.hier-noch-nicht-folge");
    return `<div class="notiz einfuehrung-sperre"><span>${was}</span>${wohin}</div>`;
  }
  function zielAusText(z){
    const m = /^pin:(mine|raff|fab):(.+)$/.exec(z || "");
    return m ? {art:m[1], id:m[2]} : null;
  }

  /* Gesperrter Ort in der Einführung: Hinweis mit Weg zum Ziel; der Kern zeigt dann
     «Noch nicht dran» statt des Kaufknopfs (module/blatt.js) */
  const kaufSperre = (art, id) => tutorialLaeuft() && !erlaubtKauf(art, id) ? sperrHinweis() : null;

  (window.__erzweltBlattTeile ||= {}).kaufSperre = kaufSperre;

  /* Sicherheitsnetz, falls ein Knopf trotzdem erreicht wird */
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest('[data-tun="mine-auf"],[data-tun="raff-bau"],[data-tun="fab-bau"],[data-tun="perk"]');
    if (!b || !tutorialLaeuft()) return;
    const tun = b.dataset.tun;
    const ok = tun === "mine-auf" ? erlaubtKauf("mine", b.dataset.id)
             : tun === "raff-bau" ? erlaubtKauf("raff", b.dataset.id)
             : tun === "fab-bau" ? erlaubtKauf("fab", b.dataset.l) && b.dataset.p === START_PRODUKT
             : false;
    if (!ok){ e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  /* «Zu …» im gesperrten Blatt: direkt das richtige Blatt öffnen */
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-einfuehrung-hin]");
    if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const [art, id] = b.dataset.einfuehrungHin.split(":");
    if (typeof zeigeAuf === "function") zeigeAuf(art === "fab" ? "f_" + id : id);
    blattFuellen(art, id);
  }, true);

  /* ---------- Nur so viel Personal wie nötig ---------- */
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest('[data-tun="crew"],[data-tun="rcrew"],[data-tun="fcrew"],[data-tun="vcrew"]');
    if (!b || !tutorialLaeuft() || !(+b.dataset.n > 0)) return;
    const tun = b.dataset.tun, ref = tun === "fcrew" ? b.dataset.i : tun === "vcrew" ? null : b.dataset.id;
    const platz = obergrenze(tun, ref) - istWert(tun, ref);
    if (platz <= 0){ e.preventDefault(); e.stopImmediatePropagation(); blattStand = ""; seitenStand = ""; zeichnen(); return; }
    if (+b.dataset.n > platz) b.dataset.n = platz;
  }, true);

  /* Team-Reiter: In der Einführung wird an der Station eingestellt, nicht hier. */
  regeln.anstellbar = () => tutorialLaeuft() ? 0 : undefined;

  (window.__erzweltSeitenTeile ||= {}).teamVor = function(){
    if (!tutorialLaeuft() && (anstellMenge % 5 || anstellMenge < 5)) anstellMenge = 10;
  };
  /* Einführung: Titel und Block statt Regler und Knopf (module/seiten.js) */
  (window.__erzweltSeitenTeile ||= {}).teamEinfuehrung = function(){
    if (!tutorialLaeuft()) return null;
    const liste = bedarfListe().map(b => `<span>${b.name} <b>${b.ist}/${b.soll}</b></span>`).join("");
    return {titel:textVon("einfuehrung.team-titel"), anstellen:`<div class="einfuehrung-bedarf">
        <b>${textVon("einfuehrung.eingestellt-wird-an-der")}</b>
        <small>${textVon("einfuehrung.eingestellt-wird-an-der-erklaerung")}</small>
        <div class="bedarf-liste">${liste}</div>
      </div>`};
  };


  /* ---------- Wissen: Verbesserungen erst nach der Einführung ---------- */
  /* Nach jedem Füllen der Lupe (module/wissen.js) */
  (window.__erzweltWissenTeile ||= {}).lupeEinfuehrung = function(){
    if (tutorialLaeuft()) document.querySelectorAll('#lupe [data-tun="perk"]').forEach(b => {
      b.disabled = true; b.classList.remove("puls");
      b.textContent = textVon("einfuehrung.erst-nach-der-einfuehrung");
    });
  };

  /* ---------- Karte: genau ein Ziel leuchtet ---------- */
  function zielPinMarkieren(){
    const z = zielAusText(hinweisZiel());
    if (!z) return;
    document.querySelectorAll("#welt .pin").forEach(p => {
      const treffer = p.dataset.pin === z.art && p.dataset.id === z.id;
      p.classList.toggle("wink", treffer);
      p.classList.toggle("blass", !treffer);
    });
  }
  /* Nach jedem pinsZeichnen (module/karte.js) */
  (window.__erzweltKarteTeile ||= {}).zielPin = zielPinMarkieren;

  /* ---------- 4× erst nach dem ersten Produkt (Matty, 7.12.2026) ----------
     Wer die Einführung auf 4× spielt, verliert beim Lesen viele Spieltage (Autopilot «effizient»: erstes Produkt
     an Tag 236 statt 70). Bis das erste Stück gemacht ist, läuft das Spiel höchstens auf 1×. */
  const erstesProdukt = () => !tutorialLaeuft() || Object.keys(S.produktEntdeckungen || {}).length > 0;
  let gesperrtGemeldet = false;
  (window.__erzweltMeldungenTeile ||= {}).tempoGrenze = v => {
    if (!(v > 1) || typeof S === "undefined" || !S || erstesProdukt()) return v;
    return 1;
  };
  function tempoSperre(){
    const b = document.querySelector('#h-tempo [data-tempo="4"]');
    if (!b || typeof S === "undefined" || !S) return;
    const zu = !erstesProdukt();
    if (b.classList.contains("gesperrt") === zu) return;
    b.classList.toggle("gesperrt", zu);
    if (zu){ b.setAttribute("aria-disabled", "true"); b.title = textVon("einfuehrung.tempo-gesperrt"); }
    else { b.removeAttribute("aria-disabled"); b.removeAttribute("title"); }
  }
  /* Nach jedem Zeichnen (module/karte.js) */
  (window.__erzweltKarteTeile ||= {}).tempoSperre = tempoSperre;
  // Antippen des gesperrten Knopfs: kurz sagen, warum (einmal pro Laden reicht als Meldung, der Titel bleibt)
  document.addEventListener("click", e => {
    if (!e.target.closest?.('#h-tempo [data-tempo="4"].gesperrt')) return;
    if (!gesperrtGemeldet){ gesperrtGemeldet = true; notiz(textVon("einfuehrung.tempo-gesperrt"), ""); }
  }, true);
  const sperrStil = document.createElement("style");
  sperrStil.textContent = `#h-tempo [data-tempo="4"].gesperrt{opacity:.45;cursor:not-allowed}`;
  document.head.append(sperrStil);

  /* Ziel des Reglers im Blatt (Marke «Ziel 10») */
  function besetzungsZiel(tun, ref){
    const t = schritt();
    if (!t || !t.crew) return null;
    const c = t.crew();
    if (c && c.tun === tun && String(c.ref) === String(ref)) return c.n;
    // Umverteilen: Die Aufgabe zeigt auf eine Station mit zu vielen Leuten.
    const art = tun === "crew" ? "mine" : tun === "rcrew" ? "raff" : null;
    const z = zielAusText(t.ziel()), v = art && z && z.art === art && String(z.id) === String(ref) ? zuViele() : null;
    return v && v.art === art && String(v.id) === String(ref) ? v.brauch : null;
  }

  const style = document.createElement("style");
  style.id = "erzwelt-einfuehrung-style";
  style.textContent = `
    #blattinhalt .einfuehrung-sperre{background:#fff4e0;border:1.5px solid #ecc06a;color:#6b4a0a;display:flex;align-items:center;gap:10px}
    /* «Zu Dresden» rechts neben dem Satz; der graue Knopf «Noch nicht dran» darunter sagt dasselbe nochmals (Matty, 6.12.2026: stauchen) */
    #blattinhalt .einfuehrung-sperre .einfuehrung-hin{width:auto;flex:none;margin:0 0 0 auto;padding:0 14px;white-space:nowrap}
    #blattinhalt:has(.einfuehrung-sperre) .cta:disabled{display:none}
    #blattinhalt .einfuehrung-hin{display:flex;align-items:center;justify-content:center;width:100%;min-height:42px;margin-top:8px;
      border-radius:10px;border:1.5px solid #e5ba55;background:#fff7df;color:#704d0b;
      font-family:"Baloo 2",sans-serif;font-weight:800;font-size:var(--f1);box-shadow:0 2px 0 #d6a438;cursor:pointer}
    .einfuehrung-bedarf{margin:14px 0 12px}
    .einfuehrung-bedarf > b{display:block;font-family:"Baloo 2",sans-serif;font-size:var(--f3)}
    .einfuehrung-bedarf .bedarf-liste{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:8px 0}
    .einfuehrung-bedarf .bedarf-liste span{padding:3px 10px;border-radius:99px;background:#f3e8d2;font-size:var(--f0);font-weight:700}
    .einfuehrung-bedarf small{display:block;color:var(--grau);font-size:var(--f0);font-weight:600;line-height:1.35}
  `;
  document.head.appendChild(style);

  window.__erzweltEinfuehrung = {version: VERSION, schritte: TUTORIAL.map(t => t.id), besetzungsZiel, obergrenze, offenerBedarf};
  blattStand = ""; seitenStand = "";
  if (typeof zeichnen === "function") zeichnen();
})();
