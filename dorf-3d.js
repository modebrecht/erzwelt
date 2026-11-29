"use strict";
/* ============================================================
   DORF IN 3D (Branch dorf-3d, Schritt 1)

   Zeichnet die Siedlung (siedlung.js) als kleine 3D-Welt mit Three.js r128
   (vendor/three.min.js, MIT). Die Spiellogik bleibt in siedlung.js: dieses
   Modul liest nur den Zustand (__erzweltSiedlung.zustand3d) und ruft beim
   Antippen feldTippen(i) auf. Das 2D-Brett (SVG) läuft unsichtbar weiter –
   als Rückfall und für die Tests.

   - Grafikstufen: hoch (Schatten 1024, bis 2× Pixel), mittel (512, 1,25×),
     tief (ohne Schatten, 1×). Beim Start wird gemessen und bei Bedarf
     heruntergeschaltet; zu langsam auch auf «tief» → 2D.
   - 2D statt 3D: ohne WebGL, im automatischen Test (navigator.webdriver,
     ausser ?dorf3d=1), bei der Ansicht «heute» oder wenn das Kind oben
     rechts auf «2D» tippt (META.dorfGrafik).
   - Höchstens 60 Bilder pro Sekunde; steht still, wenn das Dorf nicht
     sichtbar ist. Bewegung aus/reduziert: Wasser, Leute, Rauch stehen.
   ============================================================ */
(function(){
  if (typeof THREE === "undefined") return;
  const A = () => window.__erzweltSiedlung;
  const url = new URLSearchParams(location.search);
  const erzwungen = url.get("dorf3d") === "1";
  const meta = () => (typeof META !== "undefined" ? META : {});
  const metaSichern = () => { try { if (typeof metaSpeichern === "function") metaSpeichern(); } catch (e) {} };
  const webgl = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl") || c.getContext("experimental-webgl")); } catch (e) { return false; } })();
  const gewuenscht = () => webgl && (erzwungen || !navigator.webdriver) && meta().dorfGrafik !== "2d";

  const STUFEN = {hoch:{pr:2, schatten:1024}, mittel:{pr:1.25, schatten:512}, tief:{pr:1, schatten:0}};
  const lin = f => new THREE.Color(f).convertSRGBToLinear();
  const R = 1, W3 = Math.sqrt(3) * R;

  let brett = null, ebeneEl = null, leinwand = null, renderer = null, szene, kamera, sonne, hell, aktiv = false, schmutzig = true;
  let stufe = (meta().dorfQualitaet in STUFEN) ? meta().dorfQualitaet : "hoch";

  /* ---------- Hilfen ---------- */
  const SP = () => A().SP, START = () => A().START;
  const cr = i => [i % SP(), Math.floor(i / SP())];
  const pos = i => { const [c, r] = cr(i); return new THREE.Vector3(W3 * (c + .5 * (r & 1)) - W3 * 3.75, 0, 1.5 * R * r - 1.5 * R * 9); };
  function zufall(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed);
    x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
  const M = (farbe, extra = {}) => { const m = new THREE.MeshStandardMaterial(Object.assign({roughness:.9, metalness:0, flatShading:true}, extra)); m.color = lin(farbe); if (extra.emissive) m.emissive = lin(extra.emissive); return m; };

  /* ---------- Farben und Materialien ---------- */
  const FARBEN = {
    sommer:{l:"#c9ab6e", g:"#86b552", w:"#5f9441", d:"#4c7f37", b:"#3d86b6", f:"#8d969b", e:"#8d969b", h:"#7fae55", nebel:"#33474d", nadel:["#24572b", "#2f6d33", "#3f863d"], laub:"#4f9a3c", himmel:"#a9cbd8"},
    winter:{l:"#e9edf0", g:"#eef2f4", w:"#e4ebee", d:"#dde5e9", b:"#4d8fb8", f:"#c9d1d6", e:"#c9d1d6", h:"#e4ebee", nebel:"#3b4e55", nadel:["#3b6a48", "#47784f", "#5a8a5c"], laub:"#9aa58f", himmel:"#c9dbe3"}
  };
  const HOEHE = {l:.34, g:.36, w:.38, d:.4, b:.16, f:.5, e:.5, h:.38};
  let mat = null, nadelMat, laubMat, geoCache = {};
  function materialien(){
    mat = {};
    for (const k of ["l", "g", "w", "d", "b", "f", "e", "h", "nebel"]) mat[k] = M(FARBEN.sommer[k]);
    Object.assign(mat, {seite:M("#7a6248"), seiteGruen:M("#4f6d3a"), seiteStein:M("#6f777c"), seiteNebel:M("#26353a"),
      stamm:M("#6b4a2b"), holz:M("#9c6b3e"), holzHell:M("#c9a06b"), wand:M("#b98557"), dach:M("#d4a64a"), dachDunkel:M("#b38f3e"),
      stein:M("#9aa3a8"), steinDunkel:M("#7d868b"), tuer:M("#3d2614"), ernte:M("#e3b94f"), erde:M("#8a5f37"), schaf:M("#f4efe4"), kopf:M("#3d332b"),
      erz:M("#2fae74", {emissive:"#0d4a2c", emissiveIntensity:.6, roughness:.4}), schnee:M("#f6f9fb"), gras:M("#6f9a3e"), blume:M("#f3e17a", {flatShading:false}),
      schnitt:M("#e0bb84"), kupfer:M("#cc7a45"), zinn:M("#aeb6bb"), ofen:M("#b5683a"), rot:M("#c9473f"), stoff:M("#e8e1cf"), nuss:M("#b98a4a"), reh:M("#a86b3c"),
      flamme:new THREE.MeshBasicMaterial({color:lin("#ffc35c")}), glut:new THREE.MeshBasicMaterial({color:lin("#ff7a2f")}),
      wasser:new THREE.MeshStandardMaterial({color:lin("#3f95c9"), roughness:.15, metalness:.05, transparent:true, opacity:.9}),
      ring:new THREE.MeshBasicMaterial({color:lin("#f5b73d"), transparent:true, opacity:.95, depthTest:false}),
      balkenHg:new THREE.MeshBasicMaterial({color:lin("#0b3648"), transparent:true, opacity:.8, depthTest:false}),
      balken:new THREE.MeshBasicMaterial({color:lin("#f5b73d"), depthTest:false})});
    nadelMat = FARBEN.sommer.nadel.map(f => M(f));
    laubMat = M(FARBEN.sommer.laub);
  }
  const tileGeo = h => geoCache[h] ||= new THREE.CylinderGeometry(R * .985, R, h, 6);

  /* ---------- Bühne ---------- */
  let welt, gelaende = [], baumGruppe, dekoGruppe, wolkenGruppe, gebGruppe, bergGruppe, wasser, wasserGeo, wasserBasis;
  let zeigerObj = [], zeigerMat = null;
  let ring, balken = [], leute = [], rauch = [], voegel, rauchTex, kameraZiel = null, blickZiel = new THREE.Vector3();
  const versatz = {x:0, z:0}; let zoom = 1;   // vom Kind verschoben/gezoomt
  const gebaut = new Map();   // Feld → {art, obj}
  function aufbauen(){
    brett = document.querySelector("#siedlung .sd-brett");
    ebeneEl = document.getElementById("siedlung");
    if (!brett || !ebeneEl) return false;
    // Die 3D-Welt füllt den ganzen Bildschirm hinter Kopfzeile, Aufgabe und Panel;
    // die Kamera richtet das Dorf in der freien Brett-Fläche aus
    leinwand = document.createElement("canvas");
    leinwand.className = "sd-3d";
    ebeneEl.prepend(leinwand);
    try {
      renderer = new THREE.WebGLRenderer({canvas:leinwand, antialias:true, powerPreference:"high-performance"});
    } catch (e) { leinwand.remove(); leinwand = null; return false; }
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    materialien();
    szene = new THREE.Scene();
    szene.background = lin(FARBEN.sommer.himmel);
    szene.fog = new THREE.Fog(szene.background, 16, 34);
    kamera = new THREE.PerspectiveCamera(48, 1, .1, 120);
    hell = new THREE.HemisphereLight(lin("#e8f4ff"), lin("#6b5a44"), .55); szene.add(hell);
    sonne = new THREE.DirectionalLight(lin("#ffe2b8"), 1.25);
    sonne.position.set(-7, 12, 5);
    Object.assign(sonne.shadow.camera, {left:-11, right:11, top:11, bottom:-11, near:1, far:40});
    sonne.shadow.bias = -.0008; sonne.shadow.normalBias = .02;
    szene.add(sonne, sonne.target);
    welt = new THREE.Group(); szene.add(welt);
    [baumGruppe, dekoGruppe, wolkenGruppe, gebGruppe, bergGruppe] = [0, 1, 2, 3, 4].map(() => { const g = new THREE.Group(); welt.add(g); return g; });
    // Gelände: 96 Plättchen, Material und Höhe je nach Feldart
    for (let i = 0; i < SP() * A().ZE; i++){
      const m = new THREE.Mesh(tileGeo(.34), [mat.seite, mat.l, mat.seite]);
      const p = pos(i); m.position.set(p.x, .17, p.z); m.receiveShadow = true; m.userData = {i, art:""};
      welt.add(m); gelaende.push(m);
    }
    // Wasser: bewegte Fläche unter dem Gelände
    wasserGeo = new THREE.PlaneGeometry(30, 34, 40, 46); wasserGeo.rotateX(-Math.PI / 2);
    wasser = new THREE.Mesh(wasserGeo, mat.wasser); wasser.position.set(0, .26, -6.5); wasser.receiveShadow = true; szene.add(wasser);
    wasserBasis = wasserGeo.attributes.position.array.slice();
    // Auswahl-Ring und Fäll-Fortschritt
    ring = new THREE.Mesh(new THREE.RingGeometry(.84, .98, 6, 1), mat.ring); ring.rotation.set(-Math.PI / 2, 0, Math.PI / 6); ring.renderOrder = 5; ring.visible = false; szene.add(ring);
    // Zeiger der Anleitung: blinkender Rand + hüpfender Pfeil (immer sichtbar, auch hinter Bäumen)
    zeigerMat = {gelb:new THREE.MeshBasicMaterial({color:lin("#ffd23f"), transparent:true, opacity:.9, depthTest:false}),
      dunkel:new THREE.MeshBasicMaterial({color:lin("#5a3a00"), transparent:true, opacity:.9, depthTest:false}),
};
    rauchTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
      const gr = x.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })();
    voegel = new THREE.Group();
    const vogelMat = new THREE.LineBasicMaterial({color:lin("#2a3a40")});
    for (let k = 0; k < 5; k++){ const v = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.12, .05, 0), new THREE.Vector3(0, 0, 0), new THREE.Vector3(.12, .05, 0)]), vogelMat);
      v.position.set(-k * .3, (k % 2) * .15, k * .25); voegel.add(v); }
    voegel.position.set(-16, 3.6, -4); szene.add(voegel);
    stufeAnwenden();
    // Antippen → feldTippen (gleiche Logik wie im 2D-Brett); Wischen verschiebt, zwei Finger zoomen
    const finger = new Map();
    let druck = null, gewischt = false, pinch = 0;
    leinwand.addEventListener("pointerdown", e => { leinwand.setPointerCapture?.(e.pointerId); finger.set(e.pointerId, [e.clientX, e.clientY]);
      if (finger.size === 1){ druck = [e.clientX, e.clientY]; gewischt = false; } else { druck = null; const [a, b] = [...finger.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    leinwand.addEventListener("pointermove", e => {
      const vorher = finger.get(e.pointerId); if (!vorher) return;
      finger.set(e.pointerId, [e.clientX, e.clientY]);
      if (finger.size >= 2){ const [a, b] = [...finger.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) zoom = Math.min(1.8, Math.max(.45, zoom * pinch / d)); pinch = d; gewischt = true; return; }
      if (druck && Math.hypot(e.clientX - druck[0], e.clientY - druck[1]) > 10) gewischt = true;
      if (!gewischt) return;
      // Karte folgt dem Finger: Weltmass pro Bildschirmpixel aus Abstand und Blickwinkel
      const f = 2 * kamera.position.distanceTo(blickZiel) * Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2)) / Math.max(1, fenster.H);
      versatz.x -= (e.clientX - vorher[0]) * f; versatz.z -= (e.clientY - vorher[1]) * f * 1.15;
      versatz.x = Math.max(-7, Math.min(7, versatz.x)); versatz.z = Math.max(-12, Math.min(8, versatz.z));
    });
    const loslassen = e => {
      finger.delete(e.pointerId);
      if (e.type === "pointerup" && druck && !gewischt && finger.size === 0){ const i = feldBei(e.clientX, e.clientY); if (i >= 0) A().feldTippen(i); }
      if (finger.size === 0){ druck = null; pinch = 0; }
    };
    leinwand.addEventListener("pointerup", loslassen);
    leinwand.addEventListener("pointercancel", loslassen);
    const ro = new ResizeObserver(groesse); ro.observe(brett); ro.observe(ebeneEl);
    groesse();
    return true;
  }
  const strahl = new THREE.Raycaster(), maus = new THREE.Vector2();
  function feldBei(x, y){
    const r = leinwand.getBoundingClientRect();
    maus.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    strahl.setFromCamera(maus, kamera);
    const t = strahl.intersectObjects(gelaende)[0];
    return t ? t.object.userData.i : -1;
  }
  // Fenster = freie Brett-Fläche innerhalb der ganzen Leinwand (für Einpassen und Bildmitte)
  let fenster = {w:1, h:1, W:1, H:1};
  function groesse(){
    if (!renderer || !brett || !ebeneEl) return;
    const W = ebeneEl.clientWidth, H = ebeneEl.clientHeight;
    if (!W || !H) return;
    const e = ebeneEl.getBoundingClientRect(), b = brett.getBoundingClientRect();
    renderer.setSize(W, H, false);
    kamera.aspect = W / H;
    // Bildmitte in die Mitte der Brett-Fläche schieben
    const cx = b.left - e.left + b.width / 2, cy = b.top - e.top + b.height / 2;
    kamera.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
    kamera.updateProjectionMatrix();
    fenster = {w:Math.max(1, b.width), h:Math.max(1, b.height), W, H};
  }
  function stufeAnwenden(){
    const s = STUFEN[stufe];
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, s.pr));
    renderer.shadowMap.enabled = s.schatten > 0;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    sonne.castShadow = s.schatten > 0;
    if (s.schatten){ sonne.shadow.mapSize.set(s.schatten, s.schatten); if (sonne.shadow.map){ sonne.shadow.map.dispose(); sonne.shadow.map = null; } }
    szene.traverse(o => { if (o.material){ const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { m.needsUpdate = true; }); } });
    groesse();
  }

  /* ---------- Modelle ---------- */
  const box = (w, h, d, m) => { const x = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); x.castShadow = x.receiveShadow = true; return x; };
  const zyl = (r1, r2, h, n, m) => { const x = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m); x.castShadow = x.receiveShadow = true; return x; };
  function dach(b, h, t, m){
    const s = new THREE.Shape(); s.moveTo(-b / 2, 0); s.lineTo(0, h); s.lineTo(b / 2, 0); s.lineTo(-b / 2, 0);
    const g = new THREE.ExtrudeGeometry(s, {depth:t, bevelEnabled:false}); g.translate(0, 0, -t / 2);
    const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x;
  }
  const schneeDaecher = [];
  function schneeDach(g, b, h, t, y){ const sd = dach(b, h, t, mat.schnee); sd.position.y = y; sd.rotation.y = Math.PI / 2; sd.visible = false; sd.userData.schnee = true; g.add(sd); }
  function huette(stelzen, block){
    const g = new THREE.Group(), y0 = stelzen ? .32 : 0;
    if (stelzen){ for (const [x, z] of [[-.3, -.24], [.3, -.24], [-.3, .24], [.3, .24]]){ const p = zyl(.035, .035, .5, 5, mat.stamm); p.position.set(x, .1, z); g.add(p); }
      const boden = box(.82, .06, .66, mat.holz); boden.position.y = y0; g.add(boden); }
    if (block){
      for (let k = 0; k < 4; k++){ const l = zyl(.045, .045, .7, 6, k % 2 ? mat.holz : mat.holzHell); l.rotation.z = Math.PI / 2; l.position.set(0, y0 + .06 + k * .085, .24); g.add(l);
        const l2 = l.clone(); l2.position.z = -.24; g.add(l2); }
      const w = box(.6, .34, .46, mat.holz); w.position.y = y0 + .19; g.add(w);
      const sockel = box(.72, .06, .58, mat.stein); sockel.position.y = y0 + .02; g.add(sockel);
    } else { const w = box(.62, .34, .48, mat.wand); w.position.y = y0 + .2; g.add(w); }
    const d = dach(.84, .42, .64, block ? mat.holz : mat.dach); d.position.y = y0 + .37; d.rotation.y = Math.PI / 2; g.add(d);
    schneeDach(g, .5, .26, .65, y0 + .53);
    const t = box(.14, .22, .02, mat.tuer); t.position.set(0, y0 + .14, .25); g.add(t);
    g.userData.rauch = y0 + .85;
    return g;
  }
  function feuer(){
    const g = new THREE.Group();
    for (let k = 0; k < 8; k++){ const s = new THREE.Mesh(new THREE.DodecahedronGeometry(.07, 0), mat.steinDunkel); const a = k / 8 * Math.PI * 2; s.position.set(Math.cos(a) * .24, .04, Math.sin(a) * .24); s.castShadow = true; g.add(s); }
    for (const r of [.6, -.6]){ const l = zyl(.035, .035, .36, 6, mat.stamm); l.rotation.set(Math.PI / 2, 0, r); l.position.y = .06; g.add(l); }
    const f1 = new THREE.Mesh(new THREE.ConeGeometry(.12, .34, 6), mat.flamme); f1.position.y = .22; g.add(f1);
    const f2 = new THREE.Mesh(new THREE.ConeGeometry(.07, .22, 6), mat.glut); f2.position.set(.05, .16, .03); g.add(f2);
    const licht = new THREE.PointLight(lin("#ff9a3c"), .9, 3.2, 2); licht.position.y = .4; g.add(licht);
    g.userData.flammen = [f1, f2, licht];
    return g;
  }
  function brunnen(){
    const g = new THREE.Group();
    const r = zyl(.22, .24, .22, 10, mat.stein); r.position.y = .11; g.add(r);
    const w = zyl(.17, .17, .02, 10, mat.wasser); w.position.y = .2; g.add(w);
    for (const x of [-.22, .22]){ const p = zyl(.025, .025, .5, 5, mat.stamm); p.position.set(x, .3, 0); g.add(p); }
    const d = dach(.6, .18, .3, mat.holz); d.position.y = .52; d.rotation.y = Math.PI / 2; g.add(d);
    return g;
  }
  function feld(){
    const g = new THREE.Group();
    const b = box(1.2, .03, 1.0, mat.erde); b.position.y = .015; g.add(b);
    for (let k = 0; k < 6; k++){ const r = box(1.1, .1, .07, mat.ernte); r.position.set(0, .07, -.4 + k * .16); g.add(r); }
    g.rotation.y = Math.PI / 6;
    return g;
  }
  function lager(){
    const g = new THREE.Group();
    for (let lage = 0; lage < 3; lage++) for (let k = 0; k < 4 - lage; k++){ const l = zyl(.07, .07, .62, 7, k % 2 ? mat.holz : mat.holzHell); l.rotation.z = Math.PI / 2; l.position.set(0, .07 + lage * .12, -.21 + k * .14 + lage * .07); g.add(l); }
    for (const [x, z] of [[-.36, -.3], [.36, -.3], [-.36, .3], [.36, .3]]){ const p = zyl(.025, .025, .55, 5, mat.stamm); p.position.set(x, .27, z); g.add(p); }
    const d = box(.86, .04, .78, mat.dachDunkel); d.position.y = .56; d.rotation.x = .12; g.add(d);
    return g;
  }
  function stall(){
    const g = new THREE.Group();
    const s = box(.5, .3, .4, mat.holz); s.position.set(-.25, .15, -.15); g.add(s);
    const d = dach(.66, .26, .5, mat.dachDunkel); d.position.set(-.25, .3, -.15); d.rotation.y = Math.PI / 2; g.add(d);
    schneeDach(g, .4, .16, .51, .4); g.children[g.children.length - 1].position.x = -.25; g.children[g.children.length - 1].position.z = -.15;
    for (let k = 0; k < 6; k++){ const p = zyl(.02, .02, .22, 4, mat.stamm); p.position.set(.05 + k * .12, .11, .32); g.add(p); }
    const latte = box(.64, .025, .025, mat.holzHell); latte.position.set(.35, .16, .32); g.add(latte);
    for (const [x, z] of [[.2, .1], [.45, .02], [.35, -.2]]){ const k = new THREE.Mesh(new THREE.IcosahedronGeometry(.09, 0), mat.schaf); k.position.set(x, .1, z); k.scale.set(1.25, .9, .9); k.castShadow = true; g.add(k);
      const kopf = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, .06), mat.kopf); kopf.position.set(x + .11, .12, z); g.add(kopf); }
    return g;
  }
  function holzfaeller(){
    const gr = new THREE.Group(), h = huette(false, false); h.scale.setScalar(.8); h.position.set(-.18, 0, -.1); gr.add(h);
    const block = zyl(.1, .11, .14, 8, mat.holzHell); block.position.set(.32, .07, .25); gr.add(block);
    for (let k = 0; k < 3; k++){ const l = zyl(.06, .06, .4, 7, mat.holz); l.rotation.set(0, 0, Math.PI / 2); l.position.set(.3, .06 + (k === 2 ? .1 : 0), -.12 + (k === 2 ? .06 : k * .12)); gr.add(l); }
    return gr;
  }
  function speicher(){
    const g = new THREE.Group();
    for (const [x, z] of [[-.18, -.15], [.18, -.15], [-.18, .15], [.18, .15]]){ const p = zyl(.03, .03, .3, 5, mat.stamm); p.position.set(x, .15, z); g.add(p);
      const sch = zyl(.06, .06, .02, 8, mat.stein); sch.position.set(x, .3, z); g.add(sch); }
    const k = box(.48, .28, .4, mat.holzHell); k.position.y = .45; g.add(k);
    const d = dach(.62, .26, .5, mat.dach); d.position.y = .59; d.rotation.y = Math.PI / 2; g.add(d);
    schneeDach(g, .38, .15, .51, .7);
    return g;
  }
  function raeucher(){
    const g = new THREE.Group();
    const w = box(.5, .36, .42, mat.steinDunkel); w.position.y = .18; g.add(w);
    const d = dach(.66, .26, .5, mat.dachDunkel); d.position.y = .36; d.rotation.y = Math.PI / 2; g.add(d);
    for (let k = 0; k < 3; k++){ const f = new THREE.Mesh(new THREE.IcosahedronGeometry(.05, 0), mat.rot); f.position.set(-.12 + k * .12, .2, .22); g.add(f); }
    g.userData.rauch = .75;
    return g;
  }
  function jaeger(){
    const g = new THREE.Group();
    for (let k = 0; k < 7; k++){ const a = k / 7 * Math.PI * 2, p = zyl(.022, .022, .7, 4, mat.stamm); p.position.set(Math.cos(a) * .14, .3, Math.sin(a) * .14); p.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * .35); g.add(p); }
    const huelle = new THREE.Mesh(new THREE.ConeGeometry(.3, .55, 7, 1, true), mat.holz); huelle.position.y = .27; huelle.castShadow = true; g.add(huelle);
    const fell = box(.3, .24, .02, mat.reh); fell.position.set(.38, .22, .1); fell.rotation.y = -.4; g.add(fell);
    return g;
  }
  function mine(){
    const g = new THREE.Group();
    const loch = box(.42, .38, .08, mat.tuer); loch.position.set(0, .19, .2); g.add(loch);
    for (const x of [-.24, .24]){ const p = zyl(.035, .035, .44, 5, mat.stamm); p.position.set(x, .22, .24); g.add(p); }
    const q = zyl(.04, .04, .58, 5, mat.stamm); q.rotation.z = Math.PI / 2; q.position.set(0, .44, .24); g.add(q);
    const wagen = box(.2, .1, .14, mat.holz); wagen.position.set(.05, .08, .4); g.add(wagen);
    for (let k = 0; k < 3; k++){ const e = new THREE.Mesh(new THREE.OctahedronGeometry(.045, 0), mat.erz); e.position.set(.0 + k * .05, .15, .4); g.add(e); }
    return g;
  }
  function ofen(){
    const g = new THREE.Group();
    const k = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat.ofen); k.castShadow = k.receiveShadow = true; g.add(k);
    const s = zyl(.07, .08, .3, 8, mat.ofen); s.position.y = .36; g.add(s);
    const glut = new THREE.Mesh(new THREE.CircleGeometry(.08, 10), mat.glut); glut.position.set(0, .09, .27); g.add(glut);
    g.userData.rauch = .65;
    return g;
  }
  function handel(){
    const g = new THREE.Group();
    for (const [x, z] of [[-.34, -.18], [.34, -.18], [-.34, .18], [.34, .18]]){ const p = zyl(.025, .025, .5, 5, mat.stamm); p.position.set(x, .25, z); g.add(p); }
    const t = box(.76, .04, .44, mat.holz); t.position.y = .26; g.add(t);
    const d = dach(.84, .2, .52, mat.rot); d.position.y = .5; d.rotation.y = Math.PI / 2; g.add(d);
    const k1 = box(.12, .06, .08, mat.kupfer); k1.position.set(-.18, .31, 0); g.add(k1);
    const k2 = box(.12, .06, .08, mat.zinn); k2.position.set(.02, .31, 0); g.add(k2);
    const sack = new THREE.Mesh(new THREE.IcosahedronGeometry(.07, 0), mat.ernte); sack.position.set(.2, .33, 0); g.add(sack);
    return g;
  }
  function bruecke(){
    const g = new THREE.Group();
    for (let k = 0; k < 7; k++){ const b = box(.16, .05, .62, mat.holz); b.position.set(-.5 + k * .166, .3, 0); g.add(b); }
    for (const z of [-.3, .3]){ const g2 = box(1.1, .04, .04, mat.stamm); g2.position.set(0, .42, z); g.add(g2);
      for (const x of [-.5, 0, .5]){ const p = zyl(.025, .025, .3, 5, mat.stamm); p.position.set(x, .3, z); g.add(p); } }
    return g;
  }
  function hasel(){
    const g = new THREE.Group();
    for (const [x, z, s] of [[-.2, .05, 1], [.15, -.1, 1.1], [.05, .22, .9]]){ const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.2 * s, 0), laubMat); b.position.set(x, .18 * s, z); b.castShadow = true; g.add(b); }
    for (let k = 0; k < 5; k++){ const n = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 4), mat.nuss); n.position.set(-.2 + k * .1, .14 + (k % 2) * .08, .2); g.add(n); }
    return g;
  }
  function wildtier(){
    const g = new THREE.Group();
    const k = box(.3, .14, .12, mat.reh); k.position.y = .26; g.add(k);
    const h = box(.08, .16, .08, mat.reh); h.position.set(.15, .38, 0); g.add(h);
    for (const [x, z] of [[-.1, -.04], [-.1, .04], [.1, -.04], [.1, .04]]){ const b = zyl(.018, .018, .2, 4, mat.stamm); b.position.set(x, .1, z); g.add(b); }
    const m = new THREE.Mesh(new THREE.RingGeometry(.32, .4, 24), mat.ring); m.rotation.x = -Math.PI / 2; m.position.y = .02; g.add(m);
    return g;
  }
  function kundschafterMarke(){
    const g = new THREE.Group();
    const k = zyl(.06, .08, .22, 6, M("#7d5532")); k.position.y = .11; g.add(k);
    const kopf = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), M("#f2c18d")); kopf.position.y = .27; g.add(kopf);
    const stab = zyl(.012, .012, .4, 4, mat.stamm); stab.position.set(.09, .2, 0); g.add(stab);
    return g;
  }
  const BAU = {feuer, brunnen, feld, lager, stall, holzfaeller, speicher, raeucher, jaeger, mine, ofen, handel, bruecke};

  /* ---------- Bäume, Deko, Berge, Wolken (bei jeder Änderung neu) ---------- */
  function instanzen(gruppe, geo, material, liste, setze, schatten = true){
    if (!liste.length) return null;
    const m = new THREE.InstancedMesh(geo, material, liste.length);
    const o = new THREE.Object3D();
    liste.forEach((e, k) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); setze(o, e); o.updateMatrix(); m.setMatrixAt(k, o.matrix); });
    m.castShadow = schatten; m.receiveShadow = true; gruppe.add(m); return m;
  }
  const leeren = g => { while (g.children.length){ const c = g.children.pop(); if (c.isInstancedMesh) c.dispose(); } };
  const kegel = new THREE.ConeGeometry(.3, .42, 7), stammGeo = new THREE.CylinderGeometry(.05, .07, .22, 6), krone = new THREE.IcosahedronGeometry(.26, 0);
  const grasGeo = new THREE.ConeGeometry(.035, .14, 4), stumpfGeo = new THREE.CylinderGeometry(.08, .1, .08, 8), schnittGeo = new THREE.CylinderGeometry(.075, .075, .005, 8);
  const steinGeo = new THREE.DodecahedronGeometry(.06, 0), blumeGeo = new THREE.SphereGeometry(.025, 6, 4), kappeGeo = new THREE.ConeGeometry(.16, .18, 7);
  let schneeKappen = null, laubMesh = null;
  const hoehe = [];

  let stand3d = "";
  function aufbauenAusZustand(){
    const s = A().zustand3d(), N = SP() * A().ZE;
    // nur neu aufbauen, wenn sich die Welt geändert hat (Auswahl und Fortschritt laufen pro Bild)
    const schluessel = s.typ + JSON.stringify(s.geb) + s.sicht.size + "|" + s.epoche + "|" + (s.wild ? s.wild.i + s.wild.art : "") + "|" + (s.kunde ? s.kunde.ziel : "") + "|" + s.leute;
    if (schluessel === stand3d) return;
    stand3d = schluessel;
    // Gelände
    for (let i = 0; i < N; i++){
      const t = s.typ[i], sieht = s.sicht.has(i), art = sieht ? t : "nebel";
      const h = sieht ? HOEHE[t] + (((i * 7919) % 13) / 13 - .5) * .04 : .3;
      hoehe[i] = h;
      const m = gelaende[i];
      if (m.userData.art !== art + h){
        m.userData.art = art + h;
        m.geometry = tileGeo(Math.round(h * 100) / 100);
        const seite = !sieht ? mat.seiteNebel : "fe".includes(t) ? mat.seiteStein : "wdgh".includes(t) ? mat.seiteGruen : mat.seite;
        m.material = [seite, sieht ? mat[t] : mat.nebel, seite];
        m.position.y = h / 2;
      }
    }
    // Bäume (nur sichtbare Waldfelder)
    leeren(baumGruppe);
    const stamm = [], nadel = [[], [], []], laub = [], kappen = [];
    for (let i = 0; i < N; i++){
      if (!s.sicht.has(i) || !"wd".includes(s.typ[i])) continue;
      const r = zufall(s.seed + i * 31), p = pos(i), n = s.typ[i] === "d" ? 7 : 4 + Math.floor(r() * 2), b = hoehe[i];
      for (let k = 0; k < n; k++){
        const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * .62, x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr;
        const sc = .75 + r() * .55, istLaub = s.typ[i] === "w" && r() < .4, rot = r() * 6;
        stamm.push([x, b + .1 * sc, z, sc]);
        if (istLaub) laub.push([x, b + .38 * sc, z, sc * (.9 + r() * .3), rot]);
        else { for (let st = 0; st < 3; st++) nadel[st].push([x, b + (.3 + st * .2) * sc, z, sc * (1 - st * .22), rot]); kappen.push([x, b + .72 * sc, z, sc * .55]); }
      }
    }
    instanzen(baumGruppe, stammGeo, mat.stamm, stamm, (o, [x, y, z, sc]) => { o.position.set(x, y, z); o.scale.setScalar(sc); });
    nadel.forEach((l, st) => instanzen(baumGruppe, kegel, nadelMat[st], l, (o, [x, y, z, sc, rot]) => { o.position.set(x, y, z); o.scale.setScalar(sc); o.rotation.y = rot; }));
    laubMesh = instanzen(baumGruppe, krone, laubMat, laub, (o, [x, y, z, sc, rot]) => { o.position.set(x, y, z); o.scale.set(sc, sc * .9, sc); o.rotation.set(rot, rot * .7, 0); });
    schneeKappen = instanzen(baumGruppe, kappeGeo, mat.schnee, kappen, (o, [x, y, z, sc]) => { o.position.set(x, y, z); o.scale.setScalar(sc * 1.6); }, false);
    // Bodendetails
    leeren(dekoGruppe);
    const gras = [], stumpf = [], steine = [], blumen = [];
    for (let i = 0; i < N; i++){
      const t = s.typ[i]; if (!s.sicht.has(i) || !"lg".includes(t)) continue;
      const r = zufall(s.seed + i * 17), p = pos(i), b = hoehe[i], bebaut = !!s.geb[i];
      const n = bebaut ? 3 : t === "g" ? 9 : 6;
      for (let k = 0; k < n; k++){
        const a = r() * Math.PI * 2, rr = (bebaut ? .62 : .1) + Math.sqrt(r()) * (bebaut ? .28 : .72);
        const x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr;
        gras.push([x, b, z, .6 + r() * .6, r() * 6]);
        if (t === "g" && r() < .55) blumen.push([x + .05, b + .05, z + .03]);
      }
      if (t === "l" && !bebaut) for (let k = 0; k < 2; k++){ const a = r() * 6.28, rr = .25 + r() * .45; stumpf.push([p.x + Math.cos(a) * rr, b + .04, p.z + Math.sin(a) * rr, .8 + r() * .4]); }
      if (r() < .5) steine.push([p.x + (r() - .5) * 1.2, b + .02, p.z + (r() - .5) * 1.2, .6 + r() * .7, r() * 6]);
    }
    instanzen(dekoGruppe, grasGeo, mat.gras, gras, (o, [x, y, z, sc, rr]) => { o.position.set(x, y + .06 * sc, z); o.scale.setScalar(sc); o.rotation.set((rr % 1) * .4 - .2, rr, (rr % .5) * .5 - .12); }, false);
    instanzen(dekoGruppe, stumpfGeo, mat.holz, stumpf, (o, [x, y, z, sc]) => { o.position.set(x, y, z); o.scale.setScalar(sc); });
    instanzen(dekoGruppe, schnittGeo, mat.schnitt, stumpf, (o, [x, y, z, sc]) => { o.position.set(x, y + .042 * sc, z); o.scale.setScalar(sc); }, false);
    instanzen(dekoGruppe, steinGeo, mat.stein, steine, (o, [x, y, z, sc, rr]) => { o.position.set(x, y, z); o.scale.set(sc * 1.3, sc * .7, sc); o.rotation.y = rr; });
    instanzen(dekoGruppe, blumeGeo, mat.blume, blumen, (o, [x, y, z]) => { o.position.set(x, y + .05, z); }, false);
    // Berge und Erz
    leeren(bergGruppe);
    for (let i = 0; i < N; i++){
      if (!s.sicht.has(i) || !"fe".includes(s.typ[i]) || s.geb[i]) continue;
      const r = zufall(s.seed + i * 13), p = pos(i), b = hoehe[i], h = .9 + r() * .7;
      const berg = new THREE.Mesh(new THREE.ConeGeometry(.8, h, 6), mat.stein); berg.position.set(p.x + (r() - .5) * .2, b + h / 2, p.z); berg.rotation.y = r(); berg.castShadow = berg.receiveShadow = true; bergGruppe.add(berg);
      const spitze = new THREE.Mesh(new THREE.ConeGeometry(.8 * .32, h * .32, 6), mat.schnee); spitze.position.set(berg.position.x, b + h - h * .16, p.z); spitze.rotation.y = berg.rotation.y; bergGruppe.add(spitze);
      if (s.typ[i] === "e" && s.epoche >= 2) for (let k = 0; k < 4; k++){
        const kr = new THREE.Mesh(new THREE.OctahedronGeometry(.08 + r() * .05, 0), mat.erz); const a = k * 1.6 + r();
        kr.position.set(p.x + Math.cos(a) * .55, b + .08, p.z + Math.sin(a) * .55); kr.castShadow = true; bergGruppe.add(kr);
      }
    }
    // Gebäude (nur geänderte neu)
    const soll = new Map();
    for (const [k, g] of Object.entries(s.geb)){ const i = +k; if (!s.sicht.has(i)) continue; soll.set(i, A().bild(i)); }
    for (let i = 0; i < N; i++){ if (s.typ[i] === "h" && s.sicht.has(i) && !s.geb[i]) soll.set(i, "hasel"); }
    if (s.wild && s.sicht.has(s.wild.i)) soll.set(s.wild.i, "wild:" + (soll.get(s.wild.i) || ""));
    for (const [i, e] of gebaut){ if (soll.get(i) !== e.art){ gebGruppe.remove(e.obj); gebaut.delete(i); } }
    for (const [i, art] of soll){
      if (gebaut.has(i)) continue;
      const p = pos(i), b = hoehe[i], basis = art.replace(/^wild:/, "");
      const obj = new THREE.Group();
      const teil = basis === "huette" ? huette(false, false) : basis === "blockhaus" ? huette(false, true) : basis === "pfahlbau" ? huette(true, false)
        : basis === "hasel" ? hasel() : BAU[basis] ? BAU[basis]() : basis ? huette(false, false) : null;
      if (teil){ teil.rotation.y += ((i * 37) % 10 - 5) * .05; obj.add(teil); }
      if (art.startsWith("wild:")){ const w = wildtier(); w.position.set(.25, 0, .2); obj.add(w); obj.userData.wild = w; }
      obj.position.set(p.x, b, p.z); obj.userData.i = i;
      gebGruppe.add(obj); gebaut.set(i, {art, obj});
    }
    // Wolken über dem Nebel
    leeren(wolkenGruppe);
    for (let i = 0; i < N; i++){
      if (s.sicht.has(i)) continue;
      const r = zufall(s.seed + i * 7), p = pos(i);
      for (let k = 0; k < 2; k++){
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:rauchTex, color:lin("#eef3f5"), transparent:true, opacity:.9, depthWrite:false, fog:false}));
        sp.position.set(p.x + (r() - .5) * .8, .7 + r() * .5, p.z + (r() - .5) * .8);
        const g = 2.4 + r() * 1.4; sp.scale.set(g, g * .7, 1); sp.userData = {x:sp.position.x, phase:r() * 6}; wolkenGruppe.add(sp);
      }
      if (s.kunde && s.kunde.ziel === i){ const m = kundschafterMarke(); m.position.set(p.x, hoehe[i], p.z); m.userData.kunde = true; wolkenGruppe.add(m); }
    }
    // Rauch über Hütten, Räucherhaus, Ofen
    for (const sp of rauch) welt.remove(sp);
    rauch = [];
    for (const [i, e] of gebaut){ const teil = e.obj.children[0]; if (!teil?.userData.rauch) continue;
      const p = pos(i); for (let k = 0; k < 3; k++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:rauchTex, color:lin("#eef2f4"), transparent:true, depthWrite:false}));
        sp.userData = {x:p.x, y:hoehe[i] + teil.userData.rauch * (teil.scale.y || 1), z:p.z, t:k / 3}; welt.add(sp); rauch.push(sp); } }
    // Leute ums Feuer
    const soviel = Math.min(s.leute, 12);
    while (leute.length > soviel) welt.remove(leute.pop());
    while (leute.length < soviel){
      const k = leute.length, g = new THREE.Group();
      const kleid = zyl(.045, .065, .2, 6, M(["#9c6b3e", "#7d5532", "#a8743e", "#6b8f5a", "#8a6038", "#b5523f"][k % 6])); kleid.position.y = .1; g.add(kleid);
      const kopf = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), M("#f2c18d")); kopf.position.y = .25; kopf.castShadow = true; g.add(kopf);
      g.userData = {winkel:k / 12 * Math.PI * 2 + k, radius:.42 + (k % 3) * .13, tempo:(k % 2 ? 1 : -1) * (.12 + (k % 4) * .03)};
      welt.add(g); leute.push(g);
    }
    winterSetzen(s.winter, true);
    // Kamera: das Erreichte plus ein Feld Rand einpassen (mehr sehen: zwei Finger zoomen, wischen)
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const rahmen = new Set(s.err); for (const i of s.err) for (const j of A().nachbarn(i)) rahmen.add(j);
    for (const i of rahmen){ const p = pos(i); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    kameraZiel = {x:(x0 + x1) / 2, z:(z0 + z1) / 2 + .2, b:(x1 - x0) / 2 + .15, t:(z1 - z0) / 2 + .6};
  }
  let istWinter = null;
  function winterSetzen(an, sofort){
    if (istWinter === an && !sofort) return;
    istWinter = an;
    const f = FARBEN[an ? "winter" : "sommer"];
    for (const k of ["l", "g", "w", "d", "b", "f", "e", "h"]) mat[k].color.copy(lin(f[k]));
    nadelMat.forEach((m, k) => m.color.copy(lin(f.nadel[k]))); laubMat.color.copy(lin(f.laub));
    if (schneeKappen) schneeKappen.visible = an;
    gebGruppe.traverse(o => { if (o.userData.schnee) o.visible = an; });
    mat.wasser.color.copy(lin(an ? "#6aa6c9" : "#3f95c9"));
    szene.background.copy(lin(f.himmel)); szene.fog.color.copy(szene.background);
    sonne.color.copy(lin(an ? "#eef3ff" : "#ffe2b8"));
  }

  /* ---------- Kamera: von Süden, leicht schräg, passt das Erkundete ein ---------- */
  const richtung = new THREE.Vector3(.2, .86, .62).normalize();
  function kameraFuehren(dt, sofort){
    if (!kameraZiel) return;
    // Einpassen in die freie Fläche (nicht in die ganze Leinwand)
    const t0 = Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2));
    const vf = Math.atan(t0 * fenster.h / fenster.H), hf = Math.atan(t0 * fenster.w / fenster.H);
    const abstand = Math.min(26, Math.max(kameraZiel.b / Math.tan(hf), kameraZiel.t * .78 / Math.tan(vf), 6)) * zoom;
    const ziel = new THREE.Vector3(kameraZiel.x + versatz.x, 0, kameraZiel.z + versatz.z);
    const ort = ziel.clone().add(richtung.clone().multiplyScalar(abstand));
    const k = sofort ? 1 : Math.min(1, dt * 6);
    kamera.position.lerp(ort, k); blickZiel.lerp(ziel, k); kamera.lookAt(blickZiel);
    // Dunst erst hinter dem Dorf (nicht über dem ganzen Bild)
    const d = kamera.position.distanceTo(blickZiel); szene.fog.near = d + 3; szene.fog.far = d + 20;
    sonne.position.set(blickZiel.x - 7, 12, blickZiel.z + 5); sonne.target.position.copy(blickZiel);
  }

  let pfeilTex = null;
  function zeigerNeu(){
    if (!pfeilTex){
      const c = document.createElement("canvas"); c.width = 96; c.height = 128; const x = c.getContext("2d");
      x.beginPath(); x.moveTo(30, 8); x.lineTo(66, 8); x.lineTo(66, 58); x.lineTo(88, 58); x.lineTo(48, 118); x.lineTo(8, 58); x.lineTo(30, 58); x.closePath();
      x.lineJoin = "round"; x.lineWidth = 10; x.strokeStyle = "#3a2a00"; x.stroke(); x.fillStyle = "#ffd23f"; x.fill();
      pfeilTex = new THREE.CanvasTexture(c); pfeilTex.encoding = THREE.sRGBEncoding;
    }
    const g = new THREE.Group();
    const rand = new THREE.Mesh(new THREE.RingGeometry(.74, 1.0, 6, 1), zeigerMat.gelb); rand.rotation.set(-Math.PI / 2, 0, Math.PI / 6);
    const innen = new THREE.Mesh(new THREE.RingGeometry(.69, .74, 6, 1), zeigerMat.dunkel); innen.rotation.copy(rand.rotation);
    rand.position.y = innen.position.y = .03;
    const pfeil = new THREE.Sprite(new THREE.SpriteMaterial({map:pfeilTex, depthTest:false, transparent:true}));
    pfeil.scale.set(.6, .8, 1); pfeil.center.set(.5, 0);
    g.add(innen, rand, pfeil);
    g.traverse(o => { o.renderOrder = 9; });
    g.userData = {pfeil};
    szene.add(g);
    return g;
  }

  /* ---------- Schleife ---------- */
  const uhr = new THREE.Clock();
  let zuletzt = 0, mess = {zeit:0, n:0, summe:0}, erstesBild = true;
  const ruhig = () => (typeof OPT !== "undefined" && OPT.anim === 0) || matchMedia("(prefers-reduced-motion: reduce)").matches;
  function bild(jetzt){
    requestAnimationFrame(bild);
    if (!aktiv || document.hidden) { uhr.getDelta(); return; }
    if (jetzt - zuletzt < 15) return;   // höchstens ~60 Bilder pro Sekunde
    const dt = Math.min(.1, uhr.getDelta()); zuletzt = jetzt;
    const t = uhr.elapsedTime, s = A().zustand3d();
    if (schmutzig){ schmutzig = false; aufbauenAusZustand(); kameraFuehren(0, erstesBild); erstesBild = false; }
    winterSetzen(s.winter);
    kameraFuehren(dt);
    // Auswahl
    if (s.auswahl >= 0){ const p = pos(s.auswahl); ring.position.set(p.x, (hoehe[s.auswahl] || .34) + .015, p.z); ring.visible = true; } else ring.visible = false;
    // Zeiger der Anleitung
    const zf = (s.zeiger || []).filter(i => s.sicht.has(i));
    while (zeigerObj.length < zf.length) zeigerObj.push(zeigerNeu());
    const puls = ruhig() ? 1 : .5 + .5 * Math.sin(t * 5.7);
    zeigerMat.gelb.opacity = .55 + .45 * puls;
    zeigerObj.forEach((g, k) => { const i = zf[k]; g.visible = i !== undefined; if (!g.visible) return;
      const p = pos(i); g.position.set(p.x, hoehe[i] || .34, p.z);
      g.userData.pfeil.position.y = .55 + (ruhig() ? 0 : Math.abs(Math.sin(t * 5.7)) * .25); });
    // Fäll-Fortschritt als Balken über dem Feld
    const arbeit = Object.keys(s.arbeit).map(Number).concat(s.liste).filter((i, k, a) => a.indexOf(i) === k && s.sicht.has(i));
    while (balken.length < arbeit.length){ const hg = new THREE.Mesh(new THREE.PlaneGeometry(.9, .14), mat.balkenHg), vg = new THREE.Mesh(new THREE.PlaneGeometry(.86, .1), mat.balken);
      vg.position.z = .001; const g = new THREE.Group(); g.add(hg, vg); g.renderOrder = 6; hg.renderOrder = 6; vg.renderOrder = 7; szene.add(g); balken.push(g); }
    balken.forEach((g, k) => { const i = arbeit[k]; g.visible = i !== undefined; if (!g.visible) return;
      const p = pos(i), anteil = Math.min(1, (s.arbeit[i] || 0) / (A().werte.arbeit[s.typ[i]] || 14));
      g.position.set(p.x, (hoehe[i] || .4) + 1.15, p.z); g.quaternion.copy(kamera.quaternion);
      const vg = g.children[1]; vg.scale.x = Math.max(.001, anteil); vg.position.x = -.43 * (1 - anteil); });
    if (!ruhig()){
      const a = wasserGeo.attributes.position.array;
      for (let k = 0; k < a.length; k += 3) a[k + 1] = wasserBasis[k + 1] + Math.sin(wasserBasis[k] * 1.7 + t * 1.3) * .018 + Math.cos(wasserBasis[k + 2] * 1.3 + t) * .014;
      wasserGeo.attributes.position.needsUpdate = true; wasserGeo.computeVertexNormals();
      const f = gebaut.get(START())?.obj.children[0]?.userData.flammen;
      if (f){ f[0].scale.y = 1 + Math.sin(t * 11) * .12; f[1].scale.y = 1 + Math.sin(t * 14 + 1) * .15; f[2].intensity = .8 + Math.sin(t * 9) * .12; }
      const m0 = pos(START());
      for (const m of leute){ const u = m.userData; u.winkel += u.tempo * dt; m.position.set(m0.x + Math.cos(u.winkel) * u.radius, (hoehe[START()] || .34) + Math.abs(Math.sin(t * 6 + u.winkel * 3)) * .015, m0.z + Math.sin(u.winkel) * u.radius); m.rotation.y = -u.winkel + (u.tempo > 0 ? 0 : Math.PI); }
      for (const sp of rauch){ const u = sp.userData; u.t = (u.t + dt * .25) % 1; sp.position.set(u.x + Math.sin(u.t * 4) * .08 + u.t * .25, u.y + u.t * 1.1, u.z); sp.scale.setScalar(.18 + u.t * .45); sp.material.opacity = .55 * (1 - u.t); }
      for (const w of wolkenGruppe.children){ if (w.isSprite) w.position.x = w.userData.x + Math.sin(t * .15 + w.userData.phase) * .25; }
      for (const e of gebaut.values()) if (e.obj.userData.wild) e.obj.userData.wild.position.y = Math.abs(Math.sin(t * 4)) * .05;
      voegel.position.x += dt * 1.2; if (voegel.position.x > 16) voegel.position.x = -16;
      voegel.children.forEach((v, k) => { v.scale.y = 1 + Math.sin(t * 8 + k) * .6; });
    } else if (!leute[0]?.userData.gesetzt){ const m0 = pos(START()); leute.forEach(m => { const u = m.userData; m.position.set(m0.x + Math.cos(u.winkel) * u.radius, hoehe[START()] || .34, m0.z + Math.sin(u.winkel) * u.radius); u.gesetzt = true; }); }
    renderer.render(szene, kamera);
    messen(dt);
  }
  // Grafikstufe: 3 s messen, bei Bedarf eine Stufe tiefer; auf «tief» zu langsam → 2D
  function messen(dt){
    if (mess.fertig) return;
    if ((mess.warten = (mess.warten || 0) + dt) < 1.2) return;   // erste Bilder (Shader) nicht mitzählen
    mess.zeit += dt; mess.n++; mess.summe += dt;
    if (mess.zeit < 3) return;
    const ms = mess.summe / mess.n * 1000;
    mess = {zeit:0, n:0, summe:0, warten:1.2};
    if (ms > 26){
      if (stufe === "hoch") stufe = "mittel"; else if (stufe === "mittel") stufe = "tief";
      else { meta().dorfGrafik = "2d"; metaSichern(); umschalten(); return; }
      meta().dorfQualitaet = stufe; metaSichern(); stufeAnwenden();
    } else mess.fertig = true;
  }

  /* ---------- Ein/aus: 3D nur, wenn gewünscht und das Dorf sichtbar ist ---------- */
  function umschalten(){
    const ebene = document.getElementById("siedlung");
    const s = typeof S !== "undefined" && S && S.siedlung ? A()?.zustand3d?.() : null;
    const soll = !!ebene && !ebene.hidden && !!s && gewuenscht() && !s.heute;
    if (soll && !renderer && !aufbauen()){ meta().dorfGrafik = "2d"; return; }
    aktiv = soll && !!renderer;
    brett?.classList.toggle("mit-3d", aktiv);
    document.getElementById("siedlung")?.classList.toggle("mit-3d", aktiv);
    if (leinwand) leinwand.hidden = !aktiv;
    if (aktiv){ schmutzig = true; groesse(); }
    knopf();
  }
  // Schalter 2D/3D oben rechts auf dem Brett
  function knopf(){
    const b = document.querySelector("#siedlung .sd-brett");
    if (!b || !webgl) return;
    let k = b.querySelector(".sd-grafik");
    if (!k){ k = document.createElement("button"); k.type = "button"; k.className = "sd-grafik";
      k.addEventListener("click", () => { meta().dorfGrafik = meta().dorfGrafik === "2d" ? "3d" : "2d"; if (meta().dorfGrafik === "3d"){ mess = {zeit:0, n:0, summe:0}; } metaSichern(); umschalten(); });
      b.append(k); }
    const in3d = aktiv;
    k.textContent = in3d ? "2D" : "3D";
    k.setAttribute("aria-label", in3d ? textVon("siedlung.grafik-2d") : textVon("siedlung.grafik-3d"));
  }
  setInterval(umschalten, 400);
  requestAnimationFrame(bild);

  const stil = document.createElement("style");
  stil.id = "erzwelt-dorf-3d-style";
  stil.textContent = `
    #siedlung > canvas.sd-3d{position:absolute;inset:0;width:100%;height:100%;display:block;z-index:0;touch-action:none;max-width:none;margin:0}
    #siedlung > canvas.sd-3d[hidden]{display:none}
    #siedlung.mit-3d > :not(canvas):not(.sd-zeitsprung){position:relative;z-index:1}
    #siedlung.mit-3d .sd-brett{pointer-events:none;background:none}
    #siedlung.mit-3d .sd-brett > *{pointer-events:auto}
    #siedlung.mit-3d .sd-brett > svg{pointer-events:none}
    #siedlung .sd-brett.mit-3d > svg{visibility:hidden}
    #siedlung .sd-brett.mit-3d::after{display:none}
    #siedlung .sd-grafik{position:absolute;right:8px;bottom:8px;z-index:4;min-width:40px;min-height:30px;border-radius:999px;border:0;background:#0b231bcc;color:#fff;font:inherit;font-weight:800;font-size:calc(12.5px*var(--fs,1))}
  `;
  document.head.append(stil);

  window.__erzweltDorf3d = {neu:() => { schmutzig = true; }, info:() => ({aktiv, stufe, webgl, zeiger:zeigerObj.filter(g => g.visible).length, gelaende:gelaende.length, gebaeude:gebaut.size, winter:!!istWinter, schnee:!!schneeKappen?.visible}),
    feldBei, bildschirmVon:i => { if (!renderer) return null; const p = pos(i); p.y = hoehe[i] || .34; p.project(kamera); const r = leinwand.getBoundingClientRect();
      return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }};
})();
