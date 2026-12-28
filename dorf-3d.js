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
  const fest = url.get("dorf3d") === "fest";   // für Bildaufnahmen (scripts/geschichte-bilder.mjs): Grafikstufe nicht messen
  const erzwungen = url.get("dorf3d") === "1" || fest;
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
  // Weltkoordinaten: das Lagerfeuer liegt immer gleich (bei der alten 8×12-Karte war es Spalte 3, Zeile 9)
  const nullpunkt = () => { const [c, r] = cr(START()); return [W3 * (c + .75), 1.5 * R * r]; };
  const pos = i => { const [c, r] = cr(i), [x0, z0] = nullpunkt(); return new THREE.Vector3(W3 * (c + .5 * (r & 1)) - x0, 0, 1.5 * R * r - z0); };
  function zufall(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed);
    x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
  const M = (farbe, extra = {}) => { const m = new THREE.MeshStandardMaterial(Object.assign({roughness:.9, metalness:0, flatShading:true}, extra)); m.color = lin(farbe); if (extra.emissive) m.emissive = lin(extra.emissive); return m; };

  /* ---------- Farben und Materialien ---------- */
  const FARBEN = {
    sommer:{l:"#a3ab62", g:"#86b552", w:"#5f9441", d:"#4c7f37", b:"#3d86b6", f:"#8d969b", e:"#8d969b", h:"#7fae55", nebel:"#d3dfe5", nadel:["#24572b", "#2f6d33", "#3f863d"], laub:"#4f9a3c", himmel:"#a9cbd8"},
    winter:{l:"#e9edf0", g:"#eef2f4", w:"#e4ebee", d:"#dde5e9", b:"#4d8fb8", f:"#c9d1d6", e:"#c9d1d6", h:"#e4ebee", nebel:"#e1e9ed", nadel:["#3b6a48", "#47784f", "#5a8a5c"], laub:"#9aa58f", himmel:"#c9dbe3"}
  };
  const HOEHE = {l:.34, g:.36, w:.38, d:.4, b:.16, f:.5, e:.5, h:.38};
  let mat = null, nadelMat, laubMat, geoCache = {};
  function materialien(){
    mat = {};
    for (const k of ["l", "g", "w", "d", "b", "f", "e", "h", "nebel"]) mat[k] = M(FARBEN.sommer[k]);
    Object.assign(mat, {seite:M("#7a6248"), seiteGruen:M("#4f6d3a"), seiteStein:M("#6f777c"), seiteNebel:M("#c3d2d9"),
      stamm:M("#6b4a2b"), holz:M("#9c6b3e"), holzHell:M("#c9a06b"), dach:M("#d4a64a"), dachDunkel:M("#b38f3e"),
      stein:M("#9aa3a8"), steinDunkel:M("#7d868b"), tuer:M("#3d2614"), ernte:M("#e3b94f"), erde:M("#8a5f37"), schaf:M("#f4efe4"), kopf:M("#3d332b"),
      erz:M("#2fae74", {emissive:"#0d4a2c", emissiveIntensity:.6, roughness:.4}), schnee:M("#f6f9fb"), gras:M("#6f9a3e"), blume:M("#f3e17a", {flatShading:false}),
      schnitt:M("#e0bb84"), bernstein:M("#e8a33a", {emissive:"#7a3d00", emissiveIntensity:.35, roughness:.35}), schlacke:M("#2c2624", {roughness:.35, metalness:.2}), grasHell:M("#9bbd4f"), blumeRot:M("#e0786a", {flatShading:false}), busch:M("#4b8a37"), fleck:M("#a98b57"), fels:M("#857f76"),
      sand:M("#e6d4a2"), putz:M("#efe9dc"), ziegel:M("#b5523b"), ziegelDunkel:M("#8f3f2c"), fenster:M("#3d5a6b", {roughness:.3}), laden:M("#4f7d4a"),
      kupferdach:M("#5f8f7a"), strasse:M("#8f938f"), stahl:M("#6f777c", {metalness:.3, roughness:.5}), steinHell:M("#b9b6ad"), schilf:M("#6d8a3c"), kolben:M("#6b4428"), farn:M("#4f8a34"), platz:M("#b0915d"), pfad:M("#a3845a"), moos:M("#3f7030"), pilz:M("#c8553d", {flatShading:false}),
      gischt:new THREE.MeshBasicMaterial({color:lin("#ffffff"), transparent:true, opacity:.5, depthWrite:false}), kupfer:M("#cc7a45"), zinn:M("#aeb6bb"), ofen:M("#b5683a"), rot:M("#c9473f"), stoff:M("#e8e1cf"), nuss:M("#b98a4a"), reh:M("#a86b3c"),
      halm:M("#a9a447"), aehre:M("#e8c35a"), fell:M("#c99a62"), fellDunkel:M("#7b5132"), fellMittel:M("#a8784a"), fellBahn:M("#c99a62", {side:THREE.DoubleSide}), fellBahn2:M("#9c6d42", {side:THREE.DoubleSide}), lehm:M("#b08458"), lehmHell:M("#cfae80"), rinde:M("#5d4632"),
      fisch:M("#8f6236", {roughness:.6}), fischBauch:M("#c39a62", {roughness:.6}), fleisch:M("#8f3d2c"), tanne:M("#3d6b37"),
      flamme:new THREE.MeshBasicMaterial({color:lin("#ffc35c")}), glut:new THREE.MeshBasicMaterial({color:lin("#ff7a2f")}),
      flammeAussen:new THREE.MeshBasicMaterial({color:lin("#ff6a2a"), transparent:true, opacity:.88}), flammeKern:new THREE.MeshBasicMaterial({color:lin("#fff1a6")}),
      erzRot:M("#7e3519"), kohleKalt:M("#29241f"), kohle:M("#2b211b", {emissive:"#ff5a1f", emissiveIntensity:.55}), verkohlt:M("#3a2a20"),
      wasser:new THREE.MeshStandardMaterial({color:lin("#3f95c9"), roughness:.15, metalness:.05, transparent:true, opacity:.9}),
      ring:new THREE.MeshBasicMaterial({color:lin("#f5b73d"), transparent:true, opacity:.95, depthTest:false}),
      balkenHg:new THREE.MeshBasicMaterial({color:lin("#0b3648"), transparent:true, opacity:.8, depthTest:false}),
      balken:new THREE.MeshBasicMaterial({color:lin("#f5b73d"), depthTest:false})});
    nadelMat = FARBEN.sommer.nadel.map(f => M(f));
    laubMat = M(FARBEN.sommer.laub);
  }
  const tileGeo = h => geoCache[h] ||= new THREE.CylinderGeometry(R * .985, R, h, 6);

  /* ---------- Bühne ---------- */
  const wolken = new Map(); let kundeMarke = null, wolkenTexturen = null;
  // Weiche Wolke: mehrere überlappende Kreise mit Verlauf, unten leicht schattiert
  function wolkenTex(){
    if (wolkenTexturen) return wolkenTexturen;
    wolkenTexturen = [0, 1, 2].map(v => {
      const c = document.createElement("canvas"); c.width = 192; c.height = 128; const x = c.getContext("2d"), r = zufall(91 + v * 13);
      for (let k = 0; k < 9; k++){
        const rad = 22 + r() * 16, cx = 50 + r() * 92, cy = 58 + r() * 22 - (k < 3 ? 10 : 0);
        const g = x.createRadialGradient(cx, cy - rad * .25, rad * .1, cx, cy, rad);
        g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.6, "rgba(248,251,253,.9)"); g.addColorStop(1, "rgba(235,242,246,0)");
        x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.fill();
      }
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
    });
    return wolkenTexturen;
  }
  let welt, gelaende = [], baumGruppe, dekoGruppe, wolkenGruppe, gebGruppe, bergGruppe, wasser, wasserGeo, wasserBasis;
  let zeigerObj = [], zeigerMat = null, bauplatzObj = [], bauplatzMat, bauplatzGeo;
  let ring, letzteTyp = "", letzteArbeit = {}, spanUhr = 0, leute = [], rauch = [], voegel, rauchTex, kameraZiel = null, blickZiel = new THREE.Vector3();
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
    // Gelände: ein Plättchen je Feld (12 × 16), Material und Höhe je nach Feldart
    for (let i = 0; i < SP() * A().ZE; i++){
      const m = new THREE.Mesh(tileGeo(.34), [mat.seite, mat.l, mat.seite]);
      const p = pos(i); m.position.set(p.x, .17, p.z); m.receiveShadow = true; m.userData = {i, art:""};
      welt.add(m); gelaende.push(m);
    }
    // Wasser: bewegte Fläche unter dem Gelände
    wasserGeo = new THREE.PlaneGeometry(44, 44, 50, 50); wasserGeo.rotateX(-Math.PI / 2);
    wasser = new THREE.Mesh(wasserGeo, mat.wasser); wasser.position.set(-4, .26, -9); wasser.receiveShadow = true; szene.add(wasser);
    wasserBasis = wasserGeo.attributes.position.array.slice();
    // Auswahl-Ring und Fäll-Fortschritt
    ring = new THREE.Mesh(new THREE.RingGeometry(.84, .98, 6, 1), mat.ring); ring.rotation.set(-Math.PI / 2, 0, Math.PI / 6); ring.renderOrder = 5; ring.visible = false; szene.add(ring);
    // Zeiger der Anleitung: blinkender Rand + hüpfender Pfeil (immer sichtbar, auch hinter Bäumen)
    zeigerMat = {gelb:new THREE.MeshBasicMaterial({color:lin("#ffd23f"), transparent:true, opacity:.9, depthTest:false}),
      handel:new THREE.MeshBasicMaterial({color:lin("#8dffcb"),transparent:true,opacity:.9,depthTest:false}),
      dunkel:new THREE.MeshBasicMaterial({color:lin("#5a3a00"), transparent:true, opacity:.9, depthTest:false}),
};
    bauplatzMat = {gut:new THREE.MeshBasicMaterial({color:lin("#77ed9b"),transparent:true,opacity:.98,depthTest:false}),
      normal:new THREE.MeshBasicMaterial({color:lin("#fff3c4"),transparent:true,opacity:.42,depthTest:false})};
    bauplatzGeo = {gut:new THREE.RingGeometry(.81,.98,6,1),normal:new THREE.RingGeometry(.94,.98,6,1)};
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
    leinwand.addEventListener("wheel", e => { e.preventDefault(); zoom = Math.min(1.8, Math.max(.45, zoom * (e.deltaY > 0 ? 1.1 : .9))); }, {passive:false});
    const loslassen = e => {
      finger.delete(e.pointerId);
      if (e.type === "pointerup" && druck && !gewischt && finger.size === 0){ const i = feldBei(e.clientX, e.clientY); if (i >= 0) A().feldTippen(i); else A().tun("abwaehlen"); }   // daneben tippen schliesst die Karte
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
  let bildVersatz = null, bildZiel = {x:0, y:0}, bildGroesse = "", fokusFeld = -1;
  // Panel auf/zu: die Bildmitte gleitet statt zu springen
  function bildGleiten(dt){
    if (!bildVersatz) return;
    const dx = bildZiel.x - bildVersatz.x, dy = bildZiel.y - bildVersatz.y;
    if (Math.abs(dx) < .5 && Math.abs(dy) < .5) return;
    const k = ruhig() ? 1 : Math.min(1, dt * 7);
    bildVersatz.x += dx * k; bildVersatz.y += dy * k;
    kamera.setViewOffset(fenster.W, fenster.H, bildVersatz.x, bildVersatz.y, fenster.W, fenster.H); kamera.updateProjectionMatrix();
  }
  function groesse(){
    if (!renderer || !brett || !ebeneEl) return;
    const W = ebeneEl.clientWidth, H = ebeneEl.clientHeight;
    if (!W || !H) return;
    const e = ebeneEl.getBoundingClientRect(), b = brett.getBoundingClientRect();
    renderer.setSize(W, H, false);
    kamera.aspect = W / H;
    // Bildmitte in die Mitte der Brett-Fläche schieben
    const cx = b.left - e.left + b.width / 2, cy = b.top - e.top + b.height / 2;
    bildZiel = {x:W / 2 - cx, y:H / 2 - cy};
    if (!bildVersatz || bildGroesse !== W + "x" + H){ bildVersatz = {...bildZiel}; bildGroesse = W + "x" + H; }
    kamera.setViewOffset(W, H, bildVersatz.x, bildVersatz.y, W, H);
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
  // Strohdach mit Dicke, Überstand, Firstbalken und gekreuzten Giebelstangen
  function strohdach(spann, lang, h, m, rand){
    const g = new THREE.Group(), hang = Math.hypot(spann / 2, h), w = Math.atan2(h, spann / 2);
    for (const s of [-1, 1]){
      const f = box(hang + .08, .075, lang, m); f.rotation.z = -s * w; f.position.set(s * spann / 4, h / 2, 0); g.add(f);
      const kante = box(.05, .09, lang + .01, rand || mat.dachDunkel); kante.position.set(s * (spann / 2 + .02), -.02, 0); g.add(kante);
      // Ortgang: dicker Rand an den Giebeln, damit das Dach von vorne Dicke zeigt
      for (const e of [-1, 1]){ const o = box(hang + .09, .11, .045, rand || mat.dachDunkel); o.rotation.z = -s * w; o.position.set(s * spann / 4, h / 2 - .01, e * (lang / 2 - .005)); g.add(o); }
      // Schnee liegt im Winter auf der Dachfläche (eigene Fläche, nur im Winter sichtbar)
      const nx = s * Math.sin(w), ny = Math.cos(w), sn = box(hang + .07, .03, lang + .03, mat.schnee);
      sn.rotation.z = -s * w; sn.position.set(s * spann / 4 + nx * .052, h / 2 + ny * .052, 0); sn.visible = !!istWinter; sn.userData.schnee = true; g.add(sn);
      // Stroh: Halme hängen an der Traufe über (nur beim Strohdach)
      if (m === mat.dach) for (let k = 0; k * .042 < lang; k++){ const z = -lang / 2 + .02 + k * .042, l = .045 + ((k * 7) % 3) * .012;
        const halm = box(.03, l, .028, k % 3 ? mat.dachDunkel : m); halm.rotation.z = -s * w * .5; halm.position.set(s * (spann / 2 + .055), -.045 - l / 2 + .02, z); g.add(halm); }
      for (const q of [.3, .55, .8]){ const l = box(.035, .03, lang + .005, rand || mat.dachDunkel); l.rotation.z = -s * w;
        l.position.set(s * spann / 2 * q + s * Math.sin(w) * .04, h * (1 - q) + Math.cos(w) * .04, 0); g.add(l); }
    }
    const first = zyl(.035, .035, lang + .06, 6, mat.stamm); first.rotation.x = Math.PI / 2; first.position.y = h + .03; g.add(first);
    for (const z of [-1, 1]) for (const s of [-1, 1]){ const st = zyl(.014, .014, .15, 4, mat.stamm); st.position.set(s * .03, h + .07, z * (lang / 2 + .01)); st.rotation.z = s * .6; g.add(st); }
    return g;
  }
  const pfosten = (g, x, z, h, r = .03, y = 0) => { const p = zyl(r, r * 1.1, h, 6, mat.stamm); p.position.set(x, y + h / 2, z); g.add(p); return p; };
  const schneeDaecher = [];
  let istWinter = null;
  function sommerTeil(g, teil){
    verschmelzen(teil);
    teil.children.forEach(o => { o.userData.sommer = true; o.visible = !istWinter; });
    g.add(teil);
  }
  // Grabstock / Werkzeug: Stiel mit Spitze
  function stock(g, x, z, l, kippen, dreh, m = mat.stamm){
    const st = zyl(.012, .014, l, 5, m); st.position.set(x, l / 2 * Math.cos(kippen), z); st.rotation.set(0, dreh, kippen); g.add(st); return st;
  }
  // Hausrat vor der Hütte, je Hütte anders: Mahlstein, Kochtopf, Fell auf dem Rahmen, Sitzbank, Korb
  let hausNr = 0;
  function hausrat(g, k){
    const r = zufall(k * 13 + 5), sachen = [[0, 1], [2, 3], [1, 4], [3, 0], [4, 2]][k % 5];
    for (const [j, was] of sachen.entries()){
      const x = j ? -.43 : .43, z = .26 + r() * .1, d = new THREE.Group(); d.position.set(x, 0, z); d.rotation.y = r() * 6; g.add(d);
      if (was === 0){ const unter = new THREE.Mesh(new THREE.DodecahedronGeometry(.08, 0), mat.stein); unter.scale.set(1.3, .35, .8); unter.position.y = .025; unter.castShadow = true; d.add(unter);
        const laeufer = new THREE.Mesh(new THREE.DodecahedronGeometry(.035, 0), mat.steinHell); laeufer.scale.set(1.4, .6, .9); laeufer.position.set(.01, .06, 0); d.add(laeufer); }
      else if (was === 1){ const topf = zyl(.045, .03, .07, 8, mat.ofen); topf.position.y = .035; d.add(topf); const rand = zyl(.048, .048, .012, 8, mat.ofen); rand.position.y = .072; d.add(rand);
        for (let a = 0; a < 3; a++){ const st = new THREE.Mesh(new THREE.DodecahedronGeometry(.022, 0), mat.steinDunkel); st.position.set(Math.cos(a * 2.1) * .05, .01, Math.sin(a * 2.1) * .05); d.add(st); } }
      else if (was === 2){ for (const x2 of [-.08, .08]) pfosten(d, x2, 0, .2, .008); const q = zyl(.007, .007, .2, 4, mat.stamm); q.rotation.z = Math.PI / 2; q.position.y = .19; d.add(q);
        const fell = box(.13, .13, .008, mat.fell); fell.position.y = .115; d.add(fell); }
      else if (was === 3){ const bank = zyl(.028, .028, .22, 6, mat.holz); bank.rotation.z = Math.PI / 2; bank.position.y = .06; d.add(bank);
        for (const x2 of [-.08, .08]){ const fuss = zyl(.025, .028, .04, 6, mat.stamm); fuss.position.set(x2, .02, 0); d.add(fuss); } }
      else { const korb = zyl(.05, .038, .06, 8, mat.holzHell); korb.position.y = .03; d.add(korb);
        for (let a = 0; a < 3; a++){ const n = new THREE.Mesh(new THREE.SphereGeometry(.018, 5, 4), a % 2 ? mat.ernte : mat.nuss); n.position.set(Math.cos(a * 2) * .02, .065, Math.sin(a * 2) * .02); d.add(n); } }
    }
  }
  function huette(stelzen, block){
    const g = new THREE.Group(), y0 = stelzen ? .32 : 0;
    if (stelzen){
      for (const [x, z] of [[-.32, -.26], [.32, -.26], [-.32, .26], [.32, .26], [0, -.26], [0, .26]]) pfosten(g, x, z, .46, .03, -.12);
      const boden = box(.86, .05, .7, mat.holz); boden.position.y = y0; g.add(boden);
      for (let k = 0; k < 4; k++){ const sp = box(.05, .02, .02, mat.holzHell); sp.position.set(.46, y0 - .08 - k * .08, .16); g.add(sp); }
      for (const z of [.13, .19]) pfosten(g, .46, z, .36, .012, -.05);
    } else {
      for (let k = 0; k < 9; k++){ const a = k / 9 * Math.PI * 2, st = new THREE.Mesh(new THREE.DodecahedronGeometry(.055, 0), mat.steinDunkel);
        st.position.set(Math.cos(a) * .4, .02, Math.sin(a) * .32); st.scale.y = .6; st.castShadow = true; g.add(st); }
    }
    if (block){
      for (let k = 0; k < 4; k++) for (const z of [-.27, .27]){ const l = zyl(.045, .045, .66, 6, k % 2 ? mat.holz : mat.holzHell); l.rotation.z = Math.PI / 2; l.position.set(0, y0 + .06 + k * .085, z); g.add(l); }
      for (let k = 0; k < 4; k++) for (const x of [-.29, .29]){ const l = zyl(.043, .043, .62, 6, k % 2 ? mat.holzHell : mat.holz); l.rotation.x = Math.PI / 2; l.position.set(x, y0 + .1 + k * .085, 0); g.add(l); }
      const sockel = box(.74, .06, .6, mat.stein); sockel.position.y = y0 + .02; g.add(sockel);
    } else {
      // Flechtwerk mit Lehm verputzt: heller Putz, dunkler Spritzsockel, eine Stelle, wo der Putz abgefallen ist
      const w = box(.56, .32, .54, mat.lehmHell); w.position.y = y0 + .18; g.add(w);
      const sockel = box(.57, .05, .55, mat.lehm); sockel.position.y = y0 + .045; g.add(sockel);
      const fleck = box(.13, .11, .006, mat.lehm); fleck.position.set(.17, y0 + .21, .272); g.add(fleck);
      for (const x of [.125, .17, .215]){ const st = box(.012, .11, .01, mat.stamm); st.position.set(x, y0 + .21, .276); g.add(st); }
      for (const y of [.175, .21, .245]){ const r2 = box(.13, .012, .01, mat.holzHell); r2.position.set(.17, y0 + y, .279); g.add(r2); }
      for (const [x, z] of [[-.28, -.27], [.28, -.27], [-.28, .27], [.28, .27], [-.285, 0], [.285, 0]]) pfosten(g, x, z, .36, .022, y0);
      for (const x of [-.285, .285]){ const r = box(.04, .035, .62, mat.stamm); r.position.set(x, y0 + .36, 0); g.add(r); }
    }
    const d = strohdach(.8, .74, .4, block ? mat.holz : mat.dach, block ? mat.stamm : mat.dachDunkel); d.position.y = y0 + .36; g.add(d);
    for (const z of [-.27, .27]){ const gw = dach(.56, .37, .03, block ? mat.holz : mat.lehmHell); gw.position.set(0, y0 + .36, z); g.add(gw); }
    const t = box(.15, .22, .03, mat.tuer); t.position.set(0, y0 + .13, .285); g.add(t);
    if (!block){ const vorhang = box(.08, .2, .01, mat.fellMittel); vorhang.position.set(-.035, y0 + .135, .302); vorhang.rotation.y = .15; g.add(vorhang); }
    if (!stelzen) hausrat(g, hausNr++);
    for (const x of [-.09, .09]) pfosten(g, x, .295, .25, .016, y0);
    const fenster = box(.08, .06, .02, mat.tuer); fenster.position.set(0, y0 + .48, .29); g.add(fenster);
    g.userData.rauch = y0 + .85;
    return g;
  }
  // Flammenzunge: gedrehte Tropfenform (unten rund, oben spitz)
  function flammenForm(r, h, m){
    const pkt = [];
    for (let k = 0; k <= 8; k++){ const t = k / 8; pkt.push(new THREE.Vector2(r * Math.sin(Math.PI * Math.min(1, t * 1.25)) * (1 - t) ** .6 + (k === 8 ? 0 : .001), t * h)); }
    const geo = new THREE.LatheGeometry(pkt, 7), pa = geo.attributes.position;
    for (let k = 0; k < pa.count; k++){ const y = pa.getY(k) / h, w = y * y * 1.6; const x = pa.getX(k), z = pa.getZ(k); pa.setX(k, x * Math.cos(w) - z * Math.sin(w) + y * y * r * .35); pa.setZ(k, x * Math.sin(w) + z * Math.cos(w)); }
    geo.computeVertexNormals();
    const f = new THREE.Mesh(geo, m); f.userData.einzeln = true; return f;
  }
  const SITZE = [.4, 2.5, 4.4];
  function feuer(){
    const g = new THREE.Group(), r = zufall(3);
    // Steinkranz: grosse und kleine Steine, leicht verschieden
    for (let k = 0; k < 11; k++){ const a = k / 11 * Math.PI * 2 + r() * .2, gr = .055 + r() * .03;
      const s2 = new THREE.Mesh(new THREE.DodecahedronGeometry(gr, 0), k % 3 ? mat.steinDunkel : mat.stein); s2.position.set(Math.cos(a) * .26, gr * .55, Math.sin(a) * .26); s2.scale.y = .7; s2.rotation.set(r(), r() * 6, 0); s2.castShadow = true; g.add(s2); }
    const asche = zyl(.2, .21, .015, 12, mat.kopf); asche.position.y = .008; g.add(asche);
    // Glut: glimmende Kohlen am Boden
    for (let k = 0; k < 9; k++){ const a = r() * 6.28, rr = r() * .12, ko = new THREE.Mesh(new THREE.DodecahedronGeometry(.025 + r() * .015, 0), mat.kohle); ko.position.set(Math.cos(a) * rr, .025, Math.sin(a) * rr); g.add(ko); }
    // Scheiter als Pyramide gegeneinander gelehnt, Enden angekohlt
    for (let k = 0; k < 5; k++){ const a = k / 5 * Math.PI * 2 + .3, l = zyl(.022, .028, .3, 6, k % 2 ? mat.holz : mat.stamm);
      l.position.set(Math.cos(a) * .075, .1, Math.sin(a) * .075); l.rotation.set(Math.sin(a) * -.75, 0, Math.cos(a) * .75); g.add(l);
      const ende = zyl(.02, .022, .05, 6, mat.verkohlt); ende.position.set(Math.cos(a) * .02, .2, Math.sin(a) * .02); ende.rotation.copy(l.rotation); g.add(ende); }
    // Flammen: drei Schichten (aussen rot-orange, Mitte gelb-orange, innen hell), dazu kleine Zungen
    const fl = new THREE.Group(); fl.position.y = .04;
    const f1 = flammenForm(.075, .3, mat.flammeAussen); f1.position.set(-.05, 0, -.02); fl.add(f1);
    const f2 = flammenForm(.08, .42, mat.flamme); f2.position.set(.02, 0, .0); f2.rotation.y = 1.3; fl.add(f2);
    const f3 = flammenForm(.045, .2, mat.flammeKern); f3.position.set(.01, 0, .06); f3.rotation.y = 2.4; fl.add(f3);
    const zungen = [];
    for (const [a, h] of [[.4, .22], [2.4, .18], [4.3, .24]]){ const z = flammenForm(.045, h, mat.flammeAussen); z.position.set(Math.cos(a) * .08, 0, Math.sin(a) * .08); z.rotation.y = a; fl.add(z); zungen.push(z); }
    g.add(fl);
    const licht = new THREE.PointLight(lin("#ff9a3c"), .9, 3.2, 2); licht.position.y = .4; g.add(licht);
    // Bratspiess auf zwei Astgabeln mit einem Stück Fleisch
    for (const x of [-.24, .24]){ pfosten(g, x, -.02, .3, .012);
      for (const s2 of [-1, 1]){ const ga = zyl(.008, .008, .06, 3, mat.stamm); ga.position.set(x + s2 * .015, .32, -.02); ga.rotation.z = -s2 * .5; g.add(ga); } }
    const spiess = zyl(.008, .008, .56, 4, mat.stamm); spiess.rotation.z = Math.PI / 2; spiess.position.set(0, .31, -.02); g.add(spiess);
    const fleisch = new THREE.Mesh(new THREE.DodecahedronGeometry(.045, 0), mat.fleisch); fleisch.scale.set(1.5, .9, .9); fleisch.position.set(.1, .31, -.02); fleisch.castShadow = true; g.add(fleisch);
    // Sitzstämme rund ums Feuer
    // (quer zum Feuer liegend; die Leute sitzen darauf, siehe SITZE)
    for (const a of SITZE){ const l = zyl(.05, .05, .34, 7, mat.holz); l.rotation.set(0, Math.PI / 2 - a, Math.PI / 2); l.position.set(Math.cos(a) * .58, .05, Math.sin(a) * .58); g.add(l);
      for (const e of [-1, 1]){ const c = zyl(.044, .044, .006, 7, mat.schnitt); c.rotation.set(0, Math.PI / 2 - a, Math.PI / 2); c.position.set(Math.cos(a) * .58 + Math.sin(a) * e * .171, .05, Math.sin(a) * .58 - Math.cos(a) * e * .171); g.add(c); } }
    // Holzvorrat am Feuer (Platz für die ersten Scheite, füllt sich mit dem Holz bis zur Grenze ohne Lager)
    const vorrat = new THREE.Group(); vorrat.position.set(Math.cos(5.75) * .6, 0, Math.sin(5.75) * .6); vorrat.rotation.y = -5.75 + Math.PI / 2; g.add(vorrat);
    beige(vorrat, beigenPlaetze(0, 0, 6, 3, 1), "feuer");
    for (const x of [-.2, .2]) pfosten(vorrat, x, 0, .2, .01);
    g.userData.flammen = [fl, f2, licht, f1, f3, zungen];
    return g;
  }
  // Brunnen wie in der Jungsteinzeit (z. B. Kückhoven, um 5100 v. Chr.): ein Schacht, mit Holz ausgekleidet –
  // ein Kasten aus übereinander gelegten, an den Ecken überkreuzten Stämmen. Ohne Kurbel, Dach und Fass mit Reifen
  // (die kamen viel später). Wasser schöpft man mit einem Tonkrug; mit «Eimer und Seil» hängt ein Rindeneimer
  // am Seil über einer Querstange auf zwei Astgabeln.
  function brunnen(art = ""){
    const g = new THREE.Group(), r = zufall(11);
    const nass = zyl(.34, .34, .004, 14, mat.fleck); nass.position.y = .002; nass.scale.z = .9; g.add(nass);
    // Holzkasten: 5 Lagen, je zwei Stämme pro Richtung, Enden stehen über (Blockbau)
    const halb = .19;
    for (let lage = 0; lage < 5; lage++){
      const y = .028 + lage * .043, querX = lage % 2 === 0;
      for (const s2 of [-1, 1]){
        const st = zyl(.028, .03, .5, 6, lage % 3 ? mat.stamm : mat.holz);
        st.rotation.z = Math.PI / 2; if (!querX) st.rotation.y = Math.PI / 2;
        st.position.set(querX ? (r() - .5) * .02 : s2 * halb, y, querX ? s2 * halb : (r() - .5) * .02); g.add(st);
      }
    }
    // dunkler Schacht und Wasserspiegel tief unten
    const schacht = box(.34, .02, .34, mat.erdeDunkel || mat.stamm); schacht.position.y = .2; g.add(schacht);
    const w = box(.3, .012, .3, mat.wasser); w.position.y = .21; g.add(w);
    // Tonkrug zum Schöpfen am Rand, Holzschale
    const krug = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), mat.ofen); krug.scale.y = 1.25; krug.position.set(.3, .06, .14); krug.castShadow = true; g.add(krug);
    const hals = zyl(.022, .03, .035, 7, mat.ofen); hals.position.set(.3, .13, .14); g.add(hals);
    const schale = new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat.holz); schale.position.set(-.33, .03, .26); g.add(schale);
    if (art.includes("+eimer")){
      // zwei Astgabeln mit Querstange, Seil, Eimer aus Birkenrinde (genäht, ohne Reifen)
      for (const x of [-.27, .27]){
        pfosten(g, x, 0, .5, .024);
        for (const s2 of [-1, 1]){ const ast = zyl(.012, .014, .1, 5, mat.stamm); ast.position.set(x + s2 * .025, .53, 0); ast.rotation.z = -s2 * .5; g.add(ast); }
      }
      const stange = zyl(.022, .022, .64, 7, mat.stamm); stange.rotation.z = Math.PI / 2; stange.position.y = .53; g.add(stange);
      const seil = zyl(.005, .005, .2, 4, mat.stoff); seil.position.set(0, .42, 0); g.add(seil);
      const eimer = zyl(.05, .042, .085, 9, mat.rinde); eimer.position.set(0, .29, 0); g.add(eimer);
      const naht = box(.004, .085, .012, mat.stamm); naht.position.set(.05, .29, 0); g.add(naht);
      const buegel = new THREE.Mesh(new THREE.TorusGeometry(.04, .004, 3, 8, Math.PI), mat.stamm); buegel.position.set(0, .33, 0); g.add(buegel);
    }
    // Trog zum Tränken: ausgehöhlter Stamm
    const trog = zyl(.06, .06, .34, 8, mat.holz); trog.rotation.z = Math.PI / 2; trog.rotation.y = -.25; trog.position.set(.1, .05, .38); g.add(trog);
    const trogW = box(.28, .01, .06, mat.wasser); trogW.position.set(.1, .1, .38); trogW.rotation.y = -.25; g.add(trogW);
    return g;
  }
  function feld(art = ""){
    const g = new THREE.Group(), r = zufall(7), ueber = new THREE.Group();
    const boden = box(1.12, .03, .92, mat.erde); boden.position.y = .015; g.add(boden);
    // Furchen: flache Erdwälle mit dunkleren Rinnen dazwischen
    for (let k = 0; k < 6; k++){
      const wall = zyl(.05, .06, 1.0, 5, mat.erde); wall.rotation.z = Math.PI / 2; wall.scale.set(1, 1, .55); wall.position.set(0, .035, -.375 + k * .15); g.add(wall);
    }
    // Halmbüschel: 3–4 dünne Halme (Stoppeln bleiben im Winter), darauf Ähren (nur im Sommer)
    for (let k = 0; k < 6; k++) for (let j = 0; j < 8; j++){
      const x0 = -.42 + j * .12 + (r() - .5) * .04, z0 = -.375 + k * .15 + (r() - .5) * .03, n = 3 + (r() < .5 ? 1 : 0);
      for (let h = 0; h < n; h++){
        const a = r() * 6.28, kipp = .12 + r() * .2, l = .2 + r() * .07;
        const halm = zyl(.006, .008, l, 3, mat.halm), dx = Math.cos(a) * Math.sin(kipp) * l / 2, dz = Math.sin(a) * Math.sin(kipp) * l / 2;
        const stoppel = zyl(.007, .008, .05, 3, mat.halm); stoppel.position.set(x0 + Math.cos(a) * .01, .075, z0 + Math.sin(a) * .01); g.add(stoppel);
        halm.position.set(x0 + dx, .05 + l / 2 * Math.cos(kipp), z0 + dz); halm.rotation.set(Math.sin(a) * kipp, 0, -Math.cos(a) * kipp); ueber.add(halm);
        const aehre = new THREE.Mesh(new THREE.OctahedronGeometry(.022, 0), h % 3 ? mat.aehre : mat.ernte); aehre.scale.set(.7, 2.1, .7);
        aehre.position.set(x0 + dx * 2.05, .05 + l * Math.cos(kipp) + .03, z0 + dz * 2.05); aehre.rotation.copy(halm.rotation); ueber.add(aehre);
      }
    }
    sommerTeil(g, ueber);
    // Flechtzaun an zwei Seiten: Pfosten mit waagrechten Ruten
    for (const z of [-.5, .5]){
      for (let j = 0; j <= 6; j++) pfosten(g, -.57 + j * .19, z, .22, .015);
      for (const y of [.07, .12, .17]){ const rute = zyl(.01, .01, 1.16, 4, y === .12 ? mat.holzHell : mat.holz); rute.rotation.z = Math.PI / 2; rute.position.set(0, y, z + (y === .12 ? .012 : -.008)); g.add(rute); }
    }
    // Garbe an der Ecke: gebundenes Bündel mit Ähren oben
    const garbe = new THREE.Group();
    for (let h = 0; h < 9; h++){ const a = h / 9 * 6.28, st = zyl(.007, .007, .24, 3, mat.halm); st.position.set(Math.cos(a) * .025, .12, Math.sin(a) * .025); st.rotation.set(Math.sin(a) * .2, 0, -Math.cos(a) * .2); garbe.add(st);
      const ae = new THREE.Mesh(new THREE.OctahedronGeometry(.02, 0), mat.aehre); ae.scale.set(.7, 1.8, .7); ae.position.set(Math.cos(a) * .05, .25, Math.sin(a) * .05); garbe.add(ae); }
    const band = zyl(.032, .032, .025, 7, mat.stamm); band.position.y = .13; garbe.add(band);
    garbe.position.set(.64, 0, .28); g.add(garbe);
    // Grabstock und Erntemesser-Korb
    stock(g, .66, -.2, .36, .5, .4);
    const korb = zyl(.07, .05, .07, 8, mat.holzHell); korb.position.set(.66, .035, .02); g.add(korb);
    // Verbesserung Hakenpflug: Grindel (Zugbalken), Sohle mit Spitze, Sterz (Griff) – liegt vor dem Zaun
    const schar = art.includes("+schar");
    if (art.includes("+pflug") || schar){ const pf = new THREE.Group(); pf.position.set(-.1, 0, .64); pf.rotation.y = .1; g.add(pf);
      const grindel = zyl(.016, .02, .62, 5, mat.holz); grindel.rotation.z = Math.PI / 2 - .2; grindel.position.set(-.06, .1, 0); pf.add(grindel);
      const sohle = box(.2, .035, .045, mat.holz); sohle.position.set(.25, .025, 0); sohle.rotation.z = -.15; pf.add(sohle);
      const spitze = new THREE.Mesh(new THREE.ConeGeometry(schar ? .03 : .025, schar ? .11 : .09, 4), schar ? mat.stahl : mat.holzHell); spitze.rotation.z = -Math.PI / 2 - .15; spitze.position.set(.38, .012, 0); spitze.castShadow = true; pf.add(spitze);
      if (schar){ const blatt = box(.13, .008, .1, mat.stahl); blatt.position.set(.33, .035, 0); blatt.rotation.z = -.4; blatt.castShadow = true; pf.add(blatt);   // Eisenschar: Blatt wendet die Erde
        const sech = box(.012, .12, .03, mat.stahl); sech.position.set(.24, .1, 0); sech.rotation.z = -.5; pf.add(sech); }   // Sech: Eisenmesser schneidet vor
      const sterz = zyl(.013, .015, .3, 5, mat.stamm); sterz.rotation.z = .55; sterz.position.set(.12, .14, 0); pf.add(sterz);
      const joch = zyl(.014, .014, .3, 5, mat.stamm); joch.rotation.x = Math.PI / 2; joch.position.set(-.36, .04, 0); pf.add(joch); }
    // Verbesserung Drehmühle (vom Nachbardorf): zwei runde Mahlsteine mit Kurbel auf einem Brett, Mehlsack
    if (art.includes("+muehle")){ const m = new THREE.Group(); m.position.set(.5, 0, .64); g.add(m);
      const brett = box(.22, .02, .2, mat.holz); brett.position.y = .01; m.add(brett);
      const unten = zyl(.075, .08, .04, 12, mat.stein); unten.position.y = .04; unten.castShadow = true; m.add(unten);
      const oben = zyl(.072, .075, .035, 12, mat.steinHell); oben.position.y = .078; oben.castShadow = true; m.add(oben);
      const loch = zyl(.015, .015, .004, 8, mat.kohleKalt); loch.position.y = .097; m.add(loch);
      const kurbel = zyl(.008, .008, .08, 4, mat.stamm); kurbel.position.set(.05, .13, .0); m.add(kurbel);
      const mehl = new THREE.Mesh(new THREE.ConeGeometry(.04, .03, 8), mat.schnee); mehl.position.set(-.04, .035, .085); m.add(mehl);
      const sack = new THREE.Mesh(new THREE.IcosahedronGeometry(.05, 0), mat.stoff); sack.scale.set(1, 1.25, 1); sack.position.set(.15, .065, .06); sack.castShadow = true; m.add(sack); }
    g.rotation.y = Math.PI / 6;
    return g;
  }
  function axtImBlock(g, x, z, f = 1){
    const block = zyl(.1 * f, .11 * f, .16 * f, 8, mat.holzHell); block.position.set(x, .08 * f, z); g.add(block);
    const stiel = zyl(.012, .012, .26 * f, 4, mat.stamm); stiel.position.set(x + .05 * f, .26 * f, z); stiel.rotation.z = -.5; g.add(stiel);
    const kopf = box(.08 * f, .04 * f, .02, mat.steinDunkel); kopf.position.set(x, .17 * f, z); kopf.rotation.z = -.5; g.add(kopf);
  }
  /* Holzbeige, die sich füllt: Scheite als InstancedMesh, Schnittflächen hell.
     Reihenfolge der Plätze = Reihenfolge beim Füllen (unten zuerst); beigenFuellen() setzt die sichtbare Zahl. */
  let scheitGeo = null, scheitKopfGeo = null;
  function beige(g, plaetze, art){
    if (!scheitGeo){
      scheitGeo = new THREE.CylinderGeometry(.028, .028, .2, 5).rotateX(Math.PI / 2);
      const k1 = new THREE.CylinderGeometry(.024, .024, .006, 5).rotateX(Math.PI / 2), k2 = k1.clone();
      k1.translate(0, 0, .1); k2.translate(0, 0, -.1);
      const a = k1.toNonIndexed(), b = k2.toNonIndexed(), n = a.attributes.position.count;
      const pa = new Float32Array(n * 6), na = new Float32Array(n * 6);
      pa.set(a.attributes.position.array); pa.set(b.attributes.position.array, n * 3); na.set(a.attributes.normal.array); na.set(b.attributes.normal.array, n * 3);
      scheitKopfGeo = new THREE.BufferGeometry(); scheitKopfGeo.setAttribute("position", new THREE.BufferAttribute(pa, 3)); scheitKopfGeo.setAttribute("normal", new THREE.BufferAttribute(na, 3));
      [k1, k2, a, b].forEach(x => x.dispose());
    }
    const r = zufall(plaetze.length * 7 + 3), o = new THREE.Object3D(), meshes = [];
    for (const [geo, m] of [[scheitGeo, mat.holz], [scheitKopfGeo, mat.schnitt]]){
      const im = new THREE.InstancedMesh(geo, m, plaetze.length); im.castShadow = im.receiveShadow = true; im.userData.einzeln = true; meshes.push(im); g.add(im); }
    plaetze.forEach(([x, y, z, dreh = 0], k) => { o.position.set(x, y, z); o.rotation.set(0, dreh, r() * 6.28); o.scale.set(1, 1, .9 + r() * .2); o.updateMatrix();
      meshes.forEach(im => im.setMatrixAt(k, o.matrix)); });
    g.userData.beige = {meshes, max:plaetze.length, art, n:-1};
    return meshes;
  }
  // Plätze einer Beige: Lagen übereinander; je Lage Spalten (x) und Reihen (z). Längs: Scheite zeigen mit der Schnittfläche
  // nach vorne (z); quer: Scheite liegen in x, Schnittflächen an den Seiten
  function beigenPlaetze(x0, z0, spalten, lagen, reihen, quer = false){
    const l = [], dx = quer ? .21 : .062, dz = quer ? .062 : .21, dy = .053, versatz = quer ? [0, 0, .015] : [.015, 0, 0];
    for (let la = 0; la < lagen; la++) for (let re = 0; re < reihen; re++) for (let sp = 0; sp < spalten; sp++){
      const v = la % 2 ? 1 : -1;
      l.push([x0 + (sp - (spalten - 1) / 2) * dx + v * versatz[0], .03 + la * dy, z0 + (re - (reihen - 1) / 2) * dz + v * versatz[2], quer ? Math.PI / 2 : 0]); }
    return l;
  }
  // Holzlager: offener Schopf mit Strohdach; darunter zwei Reihen Scheiter zwischen Pflöcken – füllt sich mit dem Holzvorrat
  function lager(){
    const g = new THREE.Group();
    for (const [x, z] of [[-.38, -.32], [.38, -.32], [-.38, .32], [.38, .32]]) pfosten(g, x, z, .5, .03);
    const d = strohdach(.94, .78, .3, mat.dach, mat.dachDunkel); d.position.y = .5; g.add(d);
    // Boden aus Rundhölzern, damit das Holz trocken bleibt
    for (const x of [-.26, 0, .26]){ const u = zyl(.02, .02, .5, 5, mat.stamm); u.rotation.x = Math.PI / 2; u.position.set(x, .012, -.02); g.add(u); }
    beige(g, beigenPlaetze(0, 0, 3, 6, 7, true), "lager");
    for (const x of [-.34, .34]) for (const z of [-.22, .22]) pfosten(g, x, z, .38, .012);
    axtImBlock(g, .52, .42, .65);
    return g;
  }
  // Stall: Unterstand mit Pultdach und Flechtwand, Pferch mit Flechtzaun, Heu, Trog; Schafe und Ziegen, mit Verbesserung ein Rind
  function flechtzaun(g, punkte, h = .2, tor = -1){
    for (let k = 0; k < punkte.length - 1; k++){
      const [x0, z0] = punkte[k], [x1, z1] = punkte[k + 1], l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(l / .17)), w = -Math.atan2(z1 - z0, x1 - x0);
      for (let j = 0; j <= n; j++) pfosten(g, x0 + (x1 - x0) * j / n, z0 + (z1 - z0) * j / n, h + .02, .014);
      if (k === tor) continue;
      for (const [y, m, d] of [[h * .35, mat.holz, -.007], [h * .6, mat.holzHell, .007], [h * .85, mat.holz, -.007]]){
        const rute = zyl(.009, .009, l, 4, m); rute.rotation.set(0, w, Math.PI / 2); rute.position.set((x0 + x1) / 2 + Math.sin(-w) * d, y, (z0 + z1) / 2 + Math.cos(w) * d); g.add(rute); }
    }
  }
  function stall(art = ""){
    const g = new THREE.Group();
    // Unterstand hinten links: vorne hohe, hinten tiefe Pfosten, Pultdach aus Stroh, Rückwand aus Flechtwerk mit Lehm
    const ux = -.3, uz = -.3;
    for (const x of [-.27, 0, .27]){ pfosten(g, ux + x, uz + .2, .4, .022); pfosten(g, ux + x, uz - .2, .26, .022); }
    const dachG = new THREE.Group(); dachG.position.set(ux, .34, uz); dachG.rotation.x = -.3; g.add(dachG);
    // Stroh in vier überlappenden Lagen (wie die Hütten)
    for (let k = 0; k < 4; k++){ const lage = box(.72, .045, .17, k % 2 ? mat.dachDunkel : mat.dach); lage.position.set(0, .012 * (3 - k), -.19 + k * .13); lage.rotation.x = -.06; dachG.add(lage); }
    const kante = box(.72, .05, .04, mat.dachDunkel); kante.position.set(0, -.005, .25); dachG.add(kante);
    const sdG = box(.66, .03, .46, mat.schnee); sdG.position.set(0, .04, 0); sdG.visible = !!istWinter; sdG.userData.schnee = true; dachG.add(sdG);
    const wand = box(.56, .22, .035, mat.lehm); wand.position.set(ux, .11, uz - .2); g.add(wand);
    for (const y of [.05, .11, .17]){ const rute = zyl(.008, .008, .56, 4, mat.holz); rute.rotation.z = Math.PI / 2; rute.position.set(ux, y, uz - .18); g.add(rute); }
    // Heu unter dem Dach, Futterraufe davor
    for (const [x, z, s2] of [[-.44, -.38, 1], [-.3, -.4, .8]]){ const heu = new THREE.Mesh(new THREE.DodecahedronGeometry(.09 * s2, 0), mat.ernte); heu.scale.set(1.3, .6, 1); heu.position.set(x, .04 * s2, z); heu.castShadow = true; g.add(heu); }
    const raufe = box(.3, .012, .012, mat.stamm); raufe.position.set(-.14, .2, -.36); g.add(raufe);
    for (let k = 0; k < 6; k++){ const st = zyl(.005, .005, .16, 3, mat.stamm); st.position.set(-.27 + k * .052, .12, -.33); st.rotation.x = -.35; g.add(st); }
    // Pferch: Flechtzaun um den Platz, Tor vorne rechts offen
    flechtzaun(g, [[-.62, -.1], [-.62, .48], [.18, .48], [.5, .48], [.6, .1], [.4, -.42], [.02, -.5]], .2, 2);
    // Trog aus einem ausgehöhlten Stamm, Wasser darin
    const trog = box(.3, .065, .1, mat.holz); trog.position.set(.2, .033, .3); g.add(trog);
    const trogW = box(.26, .01, .066, mat.wasser); trogW.position.set(.2, .068, .3); g.add(trogW);
    // Tiere
    const tiere = [["schaf", 0, -.25, .2, .4], ["schaf", 2, -.05, .05, 2.4], ["ziege", 0, .28, -.1, 1.9], ["schaf", 1, -.4, .32, -.5], ["ziege", 1, .1, -.32, .7]];
    if (art.includes("+rind")) tiere.splice(1, 2, ["rind", 0, .05, .1, 2.8]);
    for (const [a, v, x, z, w] of tiere){ const t = tier(a, v); t.position.set(x, 0, z); t.rotation.y = w; g.add(t); }
    return g;
  }
  // Holzfäller: kleine Hütte, Scheiterbeige aus gespaltenem Holz zwischen Pflöcken, gefällter Stamm, Hackklotz, Keile, Späne
  function holzfaeller(){
    const gr = new THREE.Group(), r = zufall(17), h = huette(false, false); h.scale.setScalar(.72); h.position.set(-.24, 0, -.2); gr.add(h);
    gr.userData.rauch = .62;
    // Scheiterbeige: Scheite als Dreiecksprismen (gespalten), Schnittflächen hell
    const bx = .28, bz = -.2;
    for (let lage = 0; lage < 4; lage++) for (let k = 0; k < 7; k++){
      const zz = bz - .18 + k * .06 + (lage % 2) * .02, y = .03 + lage * .052, dreh = r() * 6.28;
      const sch = zyl(.032, .032, .2, 3, (k + lage) % 3 ? mat.holz : mat.stamm); sch.rotation.set(dreh, 0, Math.PI / 2); sch.position.set(bx, y, zz); gr.add(sch);
      for (const e of [-1, 1]){ const kopf = zyl(.029, .029, .005, 3, mat.schnitt); kopf.rotation.set(dreh, 0, Math.PI / 2); kopf.position.set(bx + e * .101, y, zz); gr.add(kopf); }
    }
    for (const z of [bz - .22, bz + .22]) for (const x of [bx - .07, bx + .07]) pfosten(gr, x, z, .26, .012);
    // gefällter Stamm mit Aststummeln, eine Schnittfläche
    const st = new THREE.Group(); st.position.set(-.05, .055, .36); st.rotation.y = .25; gr.add(st);
    const stamm = zyl(.04, .05, .44, 7, mat.stamm); stamm.rotation.z = Math.PI / 2; st.add(stamm);
    const schnitt = zyl(.049, .049, .006, 7, mat.schnitt); schnitt.rotation.z = Math.PI / 2; schnitt.position.x = .222; st.add(schnitt);
    for (const [x, a] of [[-.1, 1.25], [.05, -1.35], [-.17, -1.1]]){ const ast = zyl(.01, .014, .08, 4, mat.stamm); ast.position.set(x, .05 * Math.cos(a), .05 * Math.sin(a)); ast.rotation.x = a; st.add(ast); }
    // Hackklotz mit Beil, gespaltene Stücke, Keile, Späne
    axtImBlock(gr, .42, .2, .7);
    for (let k = 0; k < 3; k++){ const s2 = zyl(.022, .022, .1, 3, mat.holz); s2.rotation.set(r() * 6, k * 1.3, Math.PI / 2); s2.position.set(.32 + k * .05, .025, .34 + (k % 2) * .05); gr.add(s2); }
    for (const [x, z] of [[.2, .1], [.24, .12]]){ const keil = new THREE.Mesh(new THREE.ConeGeometry(.018, .06, 4), mat.holzHell); keil.position.set(x, .012, z); keil.rotation.z = Math.PI / 2; keil.castShadow = true; gr.add(keil); }
    for (let k = 0; k < 9; k++){ const sp = box(.04, .01, .022, mat.schnitt); sp.position.set(.38 + Math.cos(k * 1.3) * (.08 + r() * .1), .006, .22 + Math.sin(k * 1.3) * (.06 + r() * .08)); sp.rotation.y = k; gr.add(sp); }
    // Stangen an die Hütte gelehnt
    for (let k = 0; k < 3; k++){ const sg = zyl(.012, .014, .5, 4, mat.stamm); sg.position.set(-.56 + k * .03, .22, .02 + k * .04); sg.rotation.z = -.3 - k * .05; gr.add(sg); }
    return gr;
  }
  function speicher(){
    const g = new THREE.Group();
    for (const [x, z] of [[-.2, -.17], [.2, -.17], [-.2, .17], [.2, .17]]){ pfosten(g, x, z, .3, .03);
      const sch = zyl(.075, .06, .025, 8, mat.stein); sch.position.set(x, .31, z); g.add(sch); }
    const boden = box(.54, .04, .46, mat.holz); boden.position.y = .34; g.add(boden);
    const k = box(.48, .26, .4, mat.holzHell); k.position.y = .49; g.add(k);
    for (let j = 0; j < 6; j++){ const brett = box(.012, .26, .41, mat.holz); brett.position.set(-.2 + j * .08, .49, 0); g.add(brett); }
    const d = strohdach(.62, .54, .24, mat.dach, mat.dachDunkel); d.position.y = .62; g.add(d);
    for (const z of [.08, .2]){ const h = zyl(.012, .012, .46, 4, mat.stamm); h.position.set(.34, .22, z); h.rotation.z = .35; g.add(h); }
    for (let j = 0; j < 4; j++){ const sp = box(.012, .012, .13, mat.holzHell); sp.position.set(.4 - j * .04, .06 + j * .1, .14); g.add(sp); }
    return g;
  }
  function raeucher(art = ""){
    const g = new THREE.Group(), x0 = -.12, z0 = -.1;
    // Steinsockel
    for (let k = 0; k < 12; k++){ const a = k / 12 * 6.28, st = new THREE.Mesh(new THREE.DodecahedronGeometry(.05, 0), k % 3 ? mat.steinDunkel : mat.stein);
      st.position.set(x0 + Math.cos(a) * .25, .03, z0 + Math.sin(a) * .21); st.scale.y = .7; st.castShadow = true; g.add(st); }
    // Lehmwand mit Flechtwerk-Pfosten
    const w = zyl(.22, .24, .3, 9, mat.lehm); w.scale.z = .85; w.position.set(x0, .19, z0); g.add(w);
    for (let k = 0; k < 9; k++){ const a = k / 9 * 6.28 + .35; pfosten(g, x0 + Math.cos(a) * .235, z0 + Math.sin(a) * .2, .32, .014, .03); }
    const tuer = box(.12, .17, .02, mat.tuer); tuer.position.set(x0, .14, z0 + .2); g.add(tuer);
    // Kegeldach aus Rinde, oben offenes Rauchloch mit Glut-Schimmer
    const dach = new THREE.Mesh(new THREE.ConeGeometry(.33, .34, 9, 1, true), mat.rinde); dach.scale.z = .85; dach.position.set(x0, .5, z0); dach.castShadow = true; g.add(dach);
    for (const [y, rr] of [[.4, .265], [.5, .17]]){ const band = new THREE.Mesh(new THREE.TorusGeometry(rr, .014, 4, 12), mat.stamm); band.rotation.x = Math.PI / 2; band.scale.y = .85; band.position.set(x0, y, z0); g.add(band); }
    const kragen = zyl(.06, .07, .05, 8, mat.stamm); kragen.position.set(x0, .68, z0); g.add(kragen);
    const glut = new THREE.Mesh(new THREE.CircleGeometry(.045, 8), mat.glut); glut.rotation.x = -Math.PI / 2; glut.position.set(x0, .705, z0); glut.userData.einzeln = true; g.add(glut);
    const sd = new THREE.Mesh(new THREE.ConeGeometry(.34, .2, 9, 1, true), mat.schnee); sd.scale.z = .85; sd.position.set(x0, .55, z0); sd.visible = !!istWinter; sd.userData.schnee = true; g.add(sd);
    // Trockengestell: zwei Böcke, Querstange, Fische mit Schwanzflosse und Fleischstreifen
    const gx = .3, gz = .22;
    for (const x of [gx - .2, gx + .2]) for (const s2 of [-1, 1]){ const b2 = zyl(.012, .012, .42, 4, mat.stamm); b2.position.set(x, .2, gz + s2 * .05); b2.rotation.x = s2 * .22; g.add(b2); }
    const stange = zyl(.012, .012, .5, 4, mat.stamm); stange.rotation.z = Math.PI / 2; stange.position.set(gx, .4, gz); g.add(stange);
    for (let k = 0; k < 4; k++){
      const x = gx - .15 + k * .1;
      if (k === 2){ const f = box(.035, .13, .012, mat.fleisch); f.position.set(x, .31, gz); f.rotation.z = .08; g.add(f); continue; }
      const koerper = new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 4), mat.fisch); koerper.scale.set(.55, 2.2, .4); koerper.position.set(x, .3, gz); g.add(koerper);
      const bauch = new THREE.Mesh(new THREE.SphereGeometry(.024, 6, 4), mat.fischBauch); bauch.scale.set(.5, 1.8, .4); bauch.position.set(x, .29, gz + .006); g.add(bauch);
      const flosse = new THREE.Mesh(new THREE.ConeGeometry(.03, .05, 3), mat.fisch); flosse.rotation.z = Math.PI; flosse.scale.z = .3; flosse.position.set(x, .39, gz); g.add(flosse);
    }
    // Holzvorrat für das Räucherfeuer
    for (const [x, y, z] of [[-.44, .03, .2], [-.44, .03, .27], [-.44, .085, .235]]){ const l = zyl(.032, .032, .24, 6, y > .05 ? mat.holz : mat.stamm); l.rotation.x = Math.PI / 2; l.position.set(x, y, z); g.add(l);
      for (const e of [-1, 1]){ const c = zyl(.028, .028, .006, 6, mat.schnitt); c.rotation.x = Math.PI / 2; c.position.set(x, y, z + e * .121); g.add(c); } }
    g.userData.rauch = .78;

    // Korb mit frischen Fischen vor der Tür, Hackklotz mit Beil beim Holz
    const korb = zyl(.06, .045, .07, 8, mat.holzHell); korb.position.set(.02, .035, .3); g.add(korb);
    for (let k = 0; k < 3; k++){ const f = new THREE.Mesh(new THREE.SphereGeometry(.02, 6, 4), mat.fisch); f.scale.set(2.2, .5, .6); f.position.set(.0 + k * .02, .075, .29 + (k % 2) * .025); f.rotation.y = k; g.add(f); }
    const klotz = zyl(.05, .055, .08, 8, mat.stamm); klotz.position.set(-.3, .04, .36); g.add(klotz);
    const schnitt = zyl(.048, .048, .005, 8, mat.schnitt); schnitt.position.set(-.3, .082, .36); g.add(schnitt);
    const beilS = zyl(.006, .006, .1, 4, mat.holz); beilS.position.set(-.28, .12, .36); beilS.rotation.z = -.5; g.add(beilS);
    const beilK = box(.035, .025, .008, mat.steinDunkel); beilK.position.set(-.3, .09, .36); g.add(beilK);
    // Verbesserung Salz: Salzsack, Fass mit Pökelfleisch, kleiner Haufen Salz – Salz macht Fleisch und Fisch lange haltbar
    if (art.includes("+salz")){
      const sack = new THREE.Mesh(new THREE.IcosahedronGeometry(.06, 0), mat.stoff); sack.scale.set(1, 1.2, 1); sack.position.set(.14, .07, .42); sack.castShadow = true; g.add(sack);
      const knoten = zyl(.014, .022, .03, 5, mat.stamm); knoten.position.set(.14, .145, .42); g.add(knoten);
      const fass = zyl(.05, .05, .11, 10, mat.holz); fass.position.set(.27, .055, .42); fass.castShadow = true; g.add(fass);
      for (const y of [.02, .09]){ const reif = zyl(.052, .052, .01, 10, mat.stamm); reif.position.set(.27, y, .42); g.add(reif); }
      const deckel = zyl(.048, .048, .008, 10, mat.holzHell); deckel.position.set(.27, .114, .42); g.add(deckel);
      const haufen = new THREE.Mesh(new THREE.ConeGeometry(.045, .04, 7), mat.schnee); haufen.position.set(.2, .02, .5); g.add(haufen); }
    return g;
  }
  function jaeger(art = ""){
    const g = new THREE.Group(), aussen = g, ws = new THREE.Group();
    { const g = ws;
    // Windschirm: Firststange auf zwei Astgabeln, schräge Stangen nach hinten, mit Fellen gedeckt
    const fx = -.12, fz = -.12;
    for (const x of [-.26, .26]){ pfosten(g, fx + x, fz + .12, .4, .02);
      for (const s2 of [-1, 1]){ const gabel = zyl(.01, .01, .08, 4, mat.stamm); gabel.position.set(fx + x + s2 * .02, .42, fz + .12); gabel.rotation.z = -s2 * .5; g.add(gabel); } }
    const first = zyl(.018, .018, .66, 5, mat.stamm); first.rotation.z = Math.PI / 2; first.position.set(fx, .41, fz + .12); g.add(first);
    const neig = .62;   // Neigung der Dachfläche nach hinten
    for (const x of [-.3, .3]){ const st = zyl(.013, .015, .54, 4, mat.stamm); st.position.set(fx + x, .2, fz - .06); st.rotation.x = neig; g.add(st); }
    // Felle: zwei weiche, leicht gewellte Häute mit unregelmässigem Rand, mit Riemen festgebunden
    const dachFl = new THREE.Group(); dachFl.position.set(fx, .2, fz - .06); dachFl.rotation.x = -(Math.PI / 2 - neig); g.add(dachFl);
    const rz = zufall(41);
    for (const [x, w, m] of [[-.15, .34, mat.fellBahn], [.15, .33, mat.fellBahn2]]){
      const geo = new THREE.PlaneGeometry(w, .54, 5, 6), pa = geo.attributes.position;
      for (let k = 0; k < pa.count; k++){
        const px = pa.getX(k), py = pa.getY(k), rand = Math.abs(px) > w / 2 - .01 || Math.abs(py) > .26;
        pa.setZ(k, Math.sin(px * 18 + py * 9) * .008 + (rz() - .5) * .01);
        if (rand){ pa.setX(k, px * (.86 + rz() * .14)); pa.setY(k, py * (.9 + rz() * .1)); }
      }
      geo.computeVertexNormals(); geo.rotateX(-Math.PI / 2);
      const haut = new THREE.Mesh(geo, m); haut.position.set(x, .02 + (x > 0 ? .006 : 0), 0); haut.castShadow = haut.receiveShadow = true; dachFl.add(haut);
    }
    for (const z of [-.16, .1]){ const riemen = box(.64, .012, .018, mat.fellDunkel); riemen.position.set(0, .034, z); dachFl.add(riemen); }
    const saum = box(.66, .03, .03, mat.stamm); saum.position.set(fx, .02, fz - .23); g.add(saum);
    // Tannenzweige als Seitenwand
    for (const s2 of [-1, 1]){ const z = new THREE.Mesh(new THREE.ConeGeometry(.05, .2, 5), mat.tanne); z.position.set(fx + s2 * .34, .09, fz - .06); z.rotation.set(-.5, 0, s2 * .4); z.castShadow = true; g.add(z); }
    // Lager im Schirm: Fell am Boden
    const decke = box(.36, .015, .2, mat.fell); decke.position.set(fx, .01, fz - .02); g.add(decke);
    }
    // offene Seite nach hinten: von vorne sieht man die Fellbahnen im Licht
    ws.rotation.y = Math.PI; ws.position.set(-.24, 0, -.22); aussen.add(ws);
    // Spannrahmen mit Fell (aufrecht, leicht schräg)
    const rx = .32, rz = .24, rahmen = new THREE.Group();
    for (const x of [-.13, .13]){ const p2 = zyl(.012, .012, .42, 4, mat.stamm); p2.position.set(x, .21, 0); rahmen.add(p2); }
    for (const y of [.08, .36]){ const q = zyl(.01, .01, .3, 4, mat.stamm); q.rotation.z = Math.PI / 2; q.position.set(0, y, 0); rahmen.add(q); }
    const haut = box(.2, .22, .01, mat.fell); haut.position.set(0, .22, 0); rahmen.add(haut);
    const fleck = box(.12, .1, .012, mat.fellDunkel); fleck.position.set(.02, .25, .002); rahmen.add(fleck);
    for (const [x, y] of [[-.1, .33], [.1, .33], [-.1, .11], [.1, .11]]){ const schnur = zyl(.003, .003, .04, 3, mat.stoff); schnur.position.set(x * 1.15, y, 0); schnur.rotation.z = x > 0 ? -.8 : .8; rahmen.add(schnur); }
    rahmen.position.set(rx, 0, rz); rahmen.rotation.set(-.12, -.5, 0); g.add(rahmen);
    // Bogen mit Sehne und Speer an den Rahmen gelehnt
    const mitBogen = art.includes("+bogen") || art.includes("+hund");
    if (mitBogen){
    const bg = new THREE.Group();
    const bogen = new THREE.Mesh(new THREE.TorusGeometry(.16, .009, 4, 12, Math.PI), mat.stamm); bogen.rotation.z = -Math.PI / 2; bogen.scale.x = .45; bg.add(bogen);
    const sehne = zyl(.003, .003, .32, 3, mat.stoff); bg.add(sehne);
    bg.position.set(.54, .17, .04); bg.rotation.set(0, -1.1, .18); g.add(bg); }

    const sp = new THREE.Group();
    const schaft = zyl(.011, .013, .6, 5, mat.stamm); schaft.position.y = .3; sp.add(schaft);
    const spitze = new THREE.Mesh(new THREE.ConeGeometry(.02, .07, 4), mat.steinDunkel); spitze.position.y = .63; sp.add(spitze);
    sp.position.set(.12, 0, .36); sp.rotation.set(-.12, 0, -.28); g.add(sp);
    // kleine Feuerstelle mit Steinkranz vor dem Schirm
    for (let k = 0; k < 7; k++){ const a = k / 7 * 6.28, st = new THREE.Mesh(new THREE.DodecahedronGeometry(.035, 0), mat.steinDunkel); st.position.set(-.12 + Math.cos(a) * .1, .02, .26 + Math.sin(a) * .1); st.scale.y = .7; g.add(st); }
    for (const a of [.5, 2.1]){ const l = zyl(.015, .015, .16, 5, mat.stamm); l.rotation.set(Math.PI / 2, 0, a); l.position.set(-.12, .025, .26); g.add(l); }
    const glut = new THREE.Mesh(new THREE.CircleGeometry(.05, 7), mat.glut); glut.rotation.x = -Math.PI / 2; glut.position.set(-.12, .03, .26); glut.userData.einzeln = true; g.add(glut);
    // Verbesserung Jagdhund: liegt vor dem Schirm
    if (art.includes("+hund")){ const hund = tier("hund", 0); hund.scale.setScalar(1.6); hund.position.set(-.3, 0, .4); hund.rotation.y = -.9; g.add(hund); }

    // Fellstapel (Vorrat zum Tauschen) und Köcher mit Pfeilen
    for (const [y, m, w] of [[.012, mat.fellDunkel, .2], [.03, mat.fell, .18], [.046, mat.fellMittel, .16]]){ const f = box(w, .016, w * .7, m); f.position.set(-.42, y, .12); f.rotation.y = y * 8; g.add(f); }
    const koecher = zyl(.022, .026, .15, 6, mat.fellDunkel); koecher.position.set(.47, .075, .26); koecher.rotation.z = -.25; if (mitBogen) g.add(koecher);
    if (mitBogen) for (const dx of [-.008, .008, 0]){ const pf = zyl(.003, .003, .1, 3, mat.stamm); pf.position.set(.49 + dx, .17, .26 + dx); pf.rotation.z = -.25; g.add(pf);
      const fe = box(.004, .02, .014, mat.stoff); fe.position.set(.505 + dx, .21, .26 + dx); g.add(fe); }
    return g;
  }
  // Fels mit unregelmässigen Kanten (Ecken leicht verschoben), damit er nicht wie ein Würfel aussieht
  function fels(r1, r2, h, n, seed, m = mat.stein){
    const geo = new THREE.CylinderGeometry(r1, r2, h, n, 2), pa = geo.attributes.position, r = zufall(seed), cache = new Map();
    for (let k = 0; k < pa.count; k++){ const key = pa.getX(k).toFixed(3) + "," + pa.getY(k).toFixed(3) + "," + pa.getZ(k).toFixed(3);
      if (!cache.has(key)) cache.set(key, [(r() - .5) * .12, (r() - .5) * .08, (r() - .5) * .12]);
      const [dx, dy, dz] = cache.get(key); pa.setXYZ(k, pa.getX(k) + dx, pa.getY(k) + (pa.getY(k) > h * .4 ? dy : 0), pa.getZ(k) + dz); }
    geo.computeVertexNormals();
    const f = new THREE.Mesh(geo, m); f.castShadow = f.receiveShadow = true; return f;
  }
  // Kupfermine (Vorbild Mitterberg): Felswand mit grünen Malachit-Adern, Stollen mit Holzrahmen, Scheideplatz,
  // Erzhaufen, Abraumhalde, Karren; mit «Feuersetzen» brennt ein Feuer an der Wand und der Fels ist russig
  function mine(art = ""){
    const g = new THREE.Group();
    const wand = fels(.26, .44, .56, 7, 5, mat.fels); wand.position.set(0, .27, -.38); g.add(wand);
    const wand2 = fels(.14, .26, .36, 6, 9, mat.steinDunkel); wand2.position.set(-.42, .17, -.3); g.add(wand2);
    const wand3 = fels(.12, .22, .28, 6, 13, mat.fels); wand3.position.set(.4, .13, -.32); g.add(wand3);
    for (const [x, y, z, s2] of [[-.2, .36, -.06, 1], [.22, .24, -.04, .8], [.05, .5, -.18, .7], [-.4, .22, -.12, .7]]){
      const ader = new THREE.Mesh(new THREE.OctahedronGeometry(.045 * s2, 0), mat.erz); ader.scale.set(1.6, .6, .5); ader.position.set(x, y, z); ader.rotation.z = x; g.add(ader); }
    // Stollen: dunkle Öffnung, zwei Holzrahmen hintereinander, Bretter am Boden
    const loch = box(.22, .28, .14, mat.tuer); loch.position.set(.02, .14, .02); g.add(loch);
    for (const z of [.15, .08]){ for (const x of [-.12, .16]) pfosten(g, x, z, .32, .022); const sturz = zyl(.026, .026, .36, 6, mat.stamm); sturz.rotation.z = Math.PI / 2; sturz.position.set(.02, .33, z); g.add(sturz); }
    for (let k = 0; k < 4; k++){ const brett = box(.24, .012, .07, k % 2 ? mat.holz : mat.holzHell); brett.position.set(.02, .006, .22 + k * .075); g.add(brett); }
    // Scheideplatz: flacher Stein, Schlägel, Erzbrocken – hier trennte man Erz vom tauben Gestein
    const platte = box(.2, .04, .14, mat.steinHell); platte.position.set(.4, .02, .22); platte.rotation.y = .3; g.add(platte);
    const schlaegel = new THREE.Mesh(new THREE.DodecahedronGeometry(.032, 0), mat.steinDunkel); schlaegel.position.set(.44, .065, .2); g.add(schlaegel);
    for (let k = 0; k < 7; k++){ const e = new THREE.Mesh(new THREE.OctahedronGeometry(.03 + (k % 3) * .012, 0), mat.erz); e.position.set(.5 + (k % 4) * .05 - .08, .03 + Math.floor(k / 4) * .035, .38 + (k % 2) * .04); e.rotation.y = k; e.castShadow = true; g.add(e); }
    // Abraumhalde: graues Geröll
    const r = zufall(21);
    for (let k = 0; k < 10; k++){ const st = new THREE.Mesh(new THREE.DodecahedronGeometry(.035 + r() * .03, 0), k % 3 ? mat.steinDunkel : mat.stein); const a = r() * 6.28, rr = r() * .14;
      st.position.set(.46 + Math.cos(a) * rr * .7, .03 + (.14 - rr) * .5, -.06 + Math.sin(a) * rr * .7); st.castShadow = true; g.add(st); }
    // Karren mit Erz auf den Brettern
    const karren = new THREE.Group();
    const kasten = box(.18, .08, .12, mat.holz); kasten.position.y = .09; karren.add(kasten);
    for (const [x, z] of [[-.06, -.068], [.06, -.068], [-.06, .068], [.06, .068]]){ const rad = zyl(.03, .03, .016, 8, mat.stamm); rad.rotation.x = Math.PI / 2; rad.position.set(x, .035, z); karren.add(rad); }
    for (let k = 0; k < 3; k++){ const e = new THREE.Mesh(new THREE.OctahedronGeometry(.035, 0), mat.erz); e.position.set(-.045 + k * .045, .14, 0); karren.add(e); }
    karren.position.set(.02, 0, .48); karren.rotation.y = Math.PI / 2; g.add(karren);
    // Werkzeug: Pickel aus Holz mit Bronzespitze, an den Fels gelehnt
    const pickel = zyl(.009, .009, .26, 4, mat.stamm); pickel.position.set(-.22, .12, .1); pickel.rotation.set(.25, 0, .35); g.add(pickel);
    const spitze = box(.07, .02, .02, mat.kupfer); spitze.position.set(-.26, .245, .13); spitze.rotation.z = .35; g.add(spitze);
    if (art.includes("+feuer")){
      // Feuersetzen: Holzstoss brennt an der Felswand, Russ darüber
      for (const [x, y] of [[-.28, .3], [-.24, .4], [-.33, .22]]){ const russ = new THREE.Mesh(new THREE.DodecahedronGeometry(.085, 0), mat.verkohlt); russ.scale.set(1.3, 1.1, .35); russ.position.set(x, y, -.08); g.add(russ); }
      for (let k = 0; k < 4; k++){ const l = zyl(.016, .016, .2, 5, mat.verkohlt); l.position.set(-.3 + (k - 1.5) * .03, .08, .05); l.rotation.set(-.5, 0, (k - 1.5) * .25); g.add(l); }
      const fl = flammenForm(.08, .32, mat.flamme); fl.position.set(-.3, .02, .06); g.add(fl);
      const fl2 = flammenForm(.06, .24, mat.flammeAussen); fl2.position.set(-.25, .02, .1); fl2.rotation.y = 1.2; g.add(fl2);
      const fl3 = flammenForm(.05, .2, mat.flammeAussen); fl3.position.set(-.35, .02, .08); fl3.rotation.y = 2.4; g.add(fl3);
      for (let k = 0; k < 5; k++){ const l = zyl(.02, .02, .26, 5, k % 2 ? mat.holz : mat.stamm); l.rotation.set(Math.PI / 2, 0, k * .7); l.position.set(-.3, .03, .07); g.add(l); }
      const glutF = new THREE.Mesh(new THREE.CircleGeometry(.1, 9), mat.glut); glutF.rotation.x = -Math.PI / 2; glutF.position.set(-.3, .012, .07); glutF.userData.einzeln = true; g.add(glutF);
      g.userData.rauch = .3;
    }

    // Scheidehütte: Schutzdach über dem Scheideplatz, Körbe mit Erz
    for (const [x, z, h] of [[-.52, .2, .28], [-.32, .2, .32], [-.52, .42, .24], [-.32, .42, .28]]) pfosten(g, x, z, h, .016);
    const schutz = strohdach(.3, .32, .09, mat.dach); schutz.rotation.y = Math.PI / 2; schutz.position.set(-.42, .28, .31); g.add(schutz);
    for (const [x, z] of [[-.47, .31], [-.39, .35]]){ const korb = zyl(.045, .035, .06, 8, mat.holzHell); korb.position.set(x, .03, z); g.add(korb);
      for (let k = 0; k < 3; k++){ const e = new THREE.Mesh(new THREE.OctahedronGeometry(.018, 0), mat.erz); e.position.set(x - .015 + k * .015, .065, z); g.add(e); } }
    // Kienspan-Fackel am Stollen, Leiter zur oberen Malachit-Ader
    const fackel = zyl(.008, .01, .16, 4, mat.stamm); fackel.position.set(-.15, .3, .17); fackel.rotation.z = .3; g.add(fackel);
    const flK = flammenForm(.018, .06, mat.flamme); flK.position.set(-.175, .37, .17); g.add(flK);
    const leiter = new THREE.Group();
    for (const sx of [-1, 1]){ const h2 = box(.012, .4, .012, mat.holz); h2.position.set(sx * .035, .2, 0); leiter.add(h2); }
    for (let k = 0; k < 6; k++){ const sp = box(.08, .01, .01, mat.holz); sp.position.set(0, .04 + k * .065, 0); leiter.add(sp); }
    leiter.position.set(-.3, 0, .0); leiter.rotation.x = -.3; g.add(leiter);
    return g;
  }
  // Schmelzplatz (Vorbild Mitterberg/Savognin): Schachtofen aus Steinen und Lehm mit Glut, Röstbett für das Erz,
  // Holzkohle und Kohlenmeiler, Schlackenhaufen, Gussstein mit Barren; mit «Blasebalg» zwei Lederbälge, sonst Blasrohre
  /* ---------- Eisenzeit (Kelten, um 800–15 v. Chr.) ----------
     Vorbilder: Bohnerzgruben und Rennöfen im Jura (z. B. Boécourt), Köhlerei mit Meiler, keltische Pfostenhäuser
     (z. B. La Tène am Neuenburgersee). Kein Mörtel, keine Ziegel, kein Glas. */
  // Erzgrube: flache Gruben im Waldboden, rote Erzkörner, Haufen, Rindenkorb, Holzschaufel
  // Bohnerz-Gruben (Jura): Löcher im Boden mit rötlichem Aushub ringsum, Leiter in einer Grube, Körbe mit Erzkörnern,
  // Haspel (Seilwinde) über dem tiefsten Loch, Hacke und Schaufel
  function grube(){
    const g = new THREE.Group(), r = zufall(12);
    for (const [x, z, rad, tief] of [[-.16, -.1, .15, 1], [.18, -.04, .12, 0], [.0, .2, .1, 0]]){
      const loch = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * .8, .02, 9), mat.kohleKalt); loch.position.set(x, .006, z); g.add(loch);
      const wall = new THREE.Mesh(new THREE.TorusGeometry(rad + .02, .035, 5, 12), mat.erzRot); wall.rotation.x = Math.PI / 2; wall.position.set(x, .02, z); wall.scale.z = .7; wall.castShadow = true; g.add(wall);
      for (let k = 0; k < 4; k++){ const brocken = new THREE.Mesh(new THREE.DodecahedronGeometry(.02 + r() * .015, 0), mat.erzRot); const a = r() * 6.28; brocken.position.set(x + Math.cos(a) * (rad + .07), .02, z + Math.sin(a) * (rad + .07)); g.add(brocken); }
      if (tief){
        // Haspel: zwei Böcke, Welle mit Kurbel, Seil ins Loch, Kübel
        for (const s2 of [-1, 1]){ const bock = box(.025, .22, .025, mat.holz); bock.position.set(x + s2 * .17, .11, z); g.add(bock); }
        const welle = zyl(.025, .025, .36, 6, mat.stamm); welle.rotation.z = Math.PI / 2; welle.position.set(x, .22, z); g.add(welle);
        const kurbel = box(.015, .07, .015, mat.stamm); kurbel.position.set(x + .19, .2, z + .02); g.add(kurbel);
        const seil = zyl(.004, .004, .2, 3, mat.stamm); seil.position.set(x, .12, z); g.add(seil);
        const kuebel = zyl(.03, .025, .04, 8, mat.holz); kuebel.position.set(x, .03, z); g.add(kuebel);
      } else {
        const leiter = new THREE.Group();
        for (const s2 of [-1, 1]){ const h = box(.012, .2, .012, mat.holz); h.position.set(s2 * .03, .1, 0); leiter.add(h); }
        for (let k = 0; k < 4; k++){ const sp = box(.07, .01, .01, mat.holz); sp.position.set(0, .03 + k * .045, 0); leiter.add(sp); }
        leiter.position.set(x, 0, z - rad * .4); leiter.rotation.x = -.45; g.add(leiter);
      }
    }
    // Körbe voller Erzkörner, Hacke und Schaufel
    for (const [x, z] of [[.3, .2], [.36, .1]]){
      const korb = zyl(.05, .04, .06, 8, mat.holzHell); korb.position.set(x, .03, z); g.add(korb);
      for (let k = 0; k < 5; k++){ const e = new THREE.Mesh(new THREE.SphereGeometry(.014, 5, 4), mat.erzRot); e.position.set(x - .025 + (k % 3) * .025, .065, z - .01 + Math.floor(k / 3) * .02); g.add(e); }
    }
    const stiel = zyl(.008, .008, .26, 4, mat.holz); stiel.position.set(-.34, .03, .22); stiel.rotation.set(Math.PI / 2, 0, .5); g.add(stiel);
    const hacke = box(.08, .02, .02, mat.stahl); hacke.position.set(-.27, .03, .33); hacke.rotation.y = .5; g.add(hacke);
    return g;
  }

  // Köhlerei: Meiler (Holz unter Erde und Grasplaggen, raucht), Holzstapel, Leiter, Holzkohle im Korb
  function koehler(art = ""){
    const g = new THREE.Group(), r = zufall(53);
    const meiler = new THREE.Mesh(new THREE.SphereGeometry(.32, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), mat.erde); meiler.scale.y = .78; meiler.position.set(-.05, 0, -.05); meiler.castShadow = true; g.add(meiler);
    for (let k = 0; k < 9; k++){ const a = k / 9 * 6.28, pl = box(.12, .02, .09, k % 2 ? mat.moos : mat.gras); pl.position.set(-.05 + Math.cos(a) * .22, .16, -.05 + Math.sin(a) * .22); pl.rotation.set(Math.sin(a) * .7, -a, Math.cos(a) * .7); g.add(pl); }
    const loch = new THREE.Mesh(new THREE.CircleGeometry(.04, 8), mat.glut); loch.rotation.x = -Math.PI / 2; loch.position.set(-.05, .252, -.05); loch.userData.einzeln = true; g.add(loch);
    // Holzstapel (Scheiter), Leiter, Rechen
    for (let k = 0; k < 3; k++) for (let m2 = 0; m2 < 4 - k; m2++){ const l = zyl(.035, .035, .36, 6, (k + m2) % 2 ? mat.holz : mat.stamm); l.rotation.x = Math.PI / 2; l.position.set(.3 + m2 * .072 + k * .036, .035 + k * .062, .18); g.add(l); }
    for (const x of [.17, .25]){ const holm = zyl(.01, .01, .44, 4, mat.stamm); holm.rotation.z = .85; holm.position.set(x, .17, -.28); g.add(holm); }
    for (let k = 0; k < 4; k++){ const sp = zyl(.007, .007, .1, 4, mat.stamm); sp.rotation.x = Math.PI / 2; sp.rotation.z = .85; sp.position.set(.07 + k * .08, .05 + k * .06, -.28); g.add(sp); }
    const korb = zyl(.07, .055, .08, 9, mat.rinde); korb.position.set(.3, .04, -.05); g.add(korb);
    for (let k = 0; k < 5; k++){ const ko = new THREE.Mesh(new THREE.DodecahedronGeometry(.024, 0), mat.kohleKalt); ko.position.set(.28 + r() * .05, .09, -.07 + r() * .05); g.add(ko); }
    g.userData.rauch = .3;
    // Verbesserung Niederwald: Stöcke schlagen wieder aus (junge Stangen), gebündelte Stangen fürs nächste Holz
    if (art.includes("+niederwald")){
      for (const [x, z] of [[-.38, .3], [-.22, .4], [-.42, .12]]){
        const stock = zyl(.045, .055, .05, 7, mat.stamm); stock.position.set(x, .025, z); g.add(stock);
        for (let k = 0; k < 5; k++){ const a = k / 5 * 6.28 + x * 9, h = .18 + r() * .1;
          const st = zyl(.006, .009, h, 4, mat.rinde); st.position.set(x + Math.cos(a) * .025, .05 + h / 2, z + Math.sin(a) * .025); st.rotation.set(Math.sin(a) * .2, 0, -Math.cos(a) * .2); g.add(st);
          const blatt = new THREE.Mesh(new THREE.IcosahedronGeometry(.025, 0), laubMat); blatt.position.set(x + Math.cos(a) * .05, .05 + h, z + Math.sin(a) * .05); g.add(blatt); } }
      for (let k = 0; k < 6; k++){ const st = zyl(.012, .012, .34, 5, k % 2 ? mat.rinde : mat.stamm); st.rotation.z = Math.PI / 2; st.position.set(-.02 + (k % 3) * .0, .015 + Math.floor(k / 3) * .024, .42 + (k % 3) * .026); g.add(st); }
      for (const x of [-.12, .08]){ const band = zyl(.032, .032, .012, 6, mat.halm); band.rotation.z = Math.PI / 2; band.position.set(x, .03, .45); g.add(band); } }
    return g;
  }
  // Rennofen: schlanker Schacht aus Lehm, unten die Abstichöffnung mit Glut, Blasebalg aus Leder, Schlacke, eine Luppe
  function rennofen(){
    const g = new THREE.Group(), r = zufall(57), ox = -.08, oz = -.06;
    const schacht = zyl(.1, .17, .52, 10, mat.lehm); schacht.position.set(ox, .26, oz); schacht.castShadow = true; g.add(schacht);
    const kragen = new THREE.Mesh(new THREE.TorusGeometry(.1, .022, 4, 10), mat.ofen); kragen.rotation.x = Math.PI / 2; kragen.position.set(ox, .52, oz); g.add(kragen);
    const glutOben = new THREE.Mesh(new THREE.CircleGeometry(.085, 10), mat.glut); glutOben.rotation.x = -Math.PI / 2; glutOben.position.set(ox, .525, oz); glutOben.userData.einzeln = true; g.add(glutOben);
    const tor = new THREE.Mesh(new THREE.CircleGeometry(.055, 8), mat.glut); tor.position.set(ox, .07, oz + .165); tor.rotation.x = -.1; tor.userData.einzeln = true; g.add(tor);
    for (let k = 0; k < 5; k++){ const ring = new THREE.Mesh(new THREE.TorusGeometry(.115 + k * .012, .006, 3, 12), mat.ofen); ring.rotation.x = Math.PI / 2; ring.position.set(ox, .1 + k * .085, oz); g.add(ring); }
    // Blasebalg: zwei Lederbälge mit Brett, Tondüse zum Ofen
    const duese = zyl(.014, .02, .18, 6, mat.ofen); duese.rotation.z = Math.PI / 2 - .25; duese.position.set(ox - .22, .1, oz); g.add(duese);
    for (const z of [-.08, .08]){ const balg = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), mat.fellMittel); balg.scale.set(1.3, .5, .9); balg.position.set(ox - .4, .045, oz + z); balg.castShadow = true; g.add(balg);
      const brett = box(.18, .014, .12, mat.holz); brett.position.set(ox - .4, .08, oz + z); brett.rotation.z = .12; g.add(brett); }
    // Schlackenhaufen, Luppe auf einem Stein, Holzkohle im Korb, Erz
    for (let k = 0; k < 10; k++){ const sl = new THREE.Mesh(new THREE.DodecahedronGeometry(.025 + r() * .025, 0), mat.schlacke); sl.position.set(.3 + r() * .16, .02 + r() * .03, .2 + r() * .14); sl.castShadow = true; g.add(sl); }
    const stein = box(.14, .06, .12, mat.stein); stein.position.set(.28, .03, -.22); g.add(stein);
    const luppe = new THREE.Mesh(new THREE.DodecahedronGeometry(.055, 1), mat.stahl); luppe.scale.set(1.2, .7, 1); luppe.position.set(.28, .09, -.22); luppe.castShadow = true; g.add(luppe);
    const korb = zyl(.065, .05, .08, 9, mat.rinde); korb.position.set(.1, .04, .3); g.add(korb);
    for (let k = 0; k < 4; k++){ const ko = new THREE.Mesh(new THREE.DodecahedronGeometry(.022, 0), mat.kohleKalt); ko.position.set(.09 + r() * .04, .085, .29 + r() * .03); g.add(ko); }
    for (let k = 0; k < 6; k++){ const e = new THREE.Mesh(new THREE.DodecahedronGeometry(.02, 0), mat.erzRot); e.position.set(-.33 + r() * .1, .02, .25 + r() * .1); g.add(e); }
    g.userData.rauch = .62;

    const huegel = new THREE.Mesh(new THREE.SphereGeometry(.24, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), mat.lehmHell); huegel.scale.y = .42; huegel.position.set(ox, 0, oz); huegel.castShadow = true; g.add(huegel);
    for (const [x, z, h] of [[-.15, -.17, .38], [-.15, .17, .38], [.15, -.17, .3], [.15, .17, .3]]) pfosten(g, ox - .4 + x, oz + z, h, .016);
    const schutz = strohdach(.38, .42, .12, mat.dach); schutz.position.set(ox - .4, .36, oz); schutz.rotation.z = .12; g.add(schutz);
    const hammer = zyl(.008, .008, .14, 4, mat.holz); hammer.rotation.z = Math.PI / 2 - .3; hammer.position.set(.36, .08, -.13); g.add(hammer);
    const hKopf = box(.035, .025, .025, mat.stahl); hKopf.position.set(.42, .1, -.13); g.add(hKopf);
    const haufen = new THREE.Mesh(new THREE.ConeGeometry(.1, .09, 8), mat.kohleKalt); haufen.position.set(.06, .045, -.36); haufen.castShadow = true; g.add(haufen);
    for (let k = 0; k < 6; k++){ const l = zyl(.02, .02, .2, 6, k % 2 ? mat.holz : mat.stamm); l.rotation.z = Math.PI / 2; l.position.set(.34, .02 + Math.floor(k / 3) * .038, .02 + (k % 3) * .042); g.add(l); }
    return g;
  }
  // Schmiede: offener Unterstand mit Strohdach, Esse aus Steinen mit Glut, Blasebalg, Amboss auf Holzklotz, Wassertrog, Werkzeug
  function schmiede(){
    const g = new THREE.Group();
    for (const [x, z] of [[-.34, -.26], [.34, -.26], [-.34, .2], [.34, .2]]) pfosten(g, x, z, .42, .026);
    const d = strohdach(.86, .66, .26, mat.dach, mat.dachDunkel); d.position.y = .42; g.add(d);
    // Esse hinten links
    const esse = box(.26, .14, .2, mat.steinDunkel); esse.position.set(-.18, .07, -.14); esse.castShadow = true; g.add(esse);
    const glut = box(.18, .012, .12, mat.glut); glut.position.set(-.18, .146, -.14); glut.userData.einzeln = true; g.add(glut);
    for (let k = 0; k < 5; k++){ const ko = new THREE.Mesh(new THREE.DodecahedronGeometry(.02, 0), mat.kohle); ko.position.set(-.24 + k * .03, .16, -.1); g.add(ko); }
    const balg = new THREE.Mesh(new THREE.SphereGeometry(.065, 8, 6), mat.fellMittel); balg.scale.set(1.3, .5, .9); balg.position.set(-.4, .05, -.06); g.add(balg);
    // Amboss: Holzklotz mit Eisenblock
    const klotz = zyl(.07, .08, .14, 8, mat.holz); klotz.position.set(.12, .07, .02); g.add(klotz);
    const amboss = box(.13, .05, .07, mat.stahl); amboss.position.set(.12, .165, .02); amboss.castShadow = true; g.add(amboss);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(.03, .07, 6), mat.stahl); horn.rotation.z = Math.PI / 2; horn.position.set(.21, .17, .02); g.add(horn);
    const hammerS = zyl(.008, .008, .12, 4, mat.stamm); hammerS.rotation.z = Math.PI / 2; hammerS.position.set(.12, .2, .06); g.add(hammerS);
    const hammerK = box(.03, .025, .025, mat.stahl); hammerK.position.set(.07, .2, .06); g.add(hammerK);
    // Wassertrog (Stamm), fertige Axtklingen auf dem Brett
    const trog = zyl(.05, .05, .26, 8, mat.holz); trog.rotation.z = Math.PI / 2; trog.position.set(.25, .05, -.2); g.add(trog);
    const wasser = box(.22, .008, .05, mat.wasser); wasser.position.set(.25, .09, -.2); g.add(wasser);
    const brett = box(.24, .02, .1, mat.holzHell); brett.position.set(-.05, .1, .26); g.add(brett);
    for (const x of [-.12, -.02, .08]){ const kl = box(.05, .01, .035, mat.stahl); kl.position.set(x, .115, .26); g.add(kl); }
    for (const x of [-.14, .04]) pfosten(g, x, .26, .09, .012);
    return g;
  }
  // Keltisches Pfostenhaus: Pfosten, Flechtwerk mit Lehm, hohes, steiles Strohdach, Vordach über der Tür
  function keltenhaus(){
    const g = new THREE.Group();
    const w = box(.72, .3, .56, mat.lehmHell); w.position.y = .16; w.castShadow = true; g.add(w);
    const sockel = box(.73, .05, .57, mat.lehm); sockel.position.y = .03; g.add(sockel);
    for (const [x, z] of [[-.36, -.28], [.36, -.28], [-.36, .28], [.36, .28], [-.12, .28], [.12, .28], [-.12, -.28], [.12, -.28], [-.36, 0], [.36, 0]]) pfosten(g, x, z, .32, .024);
    const d = strohdach(1, .78, .52, mat.dach, mat.dachDunkel); d.position.y = .31; g.add(d);
    for (const z of [-.28, .28]){ const gw = dach(.68, .5, .03, mat.lehmHell); gw.position.set(0, .31, z); g.add(gw); }
    const t = box(.15, .21, .03, mat.tuer); t.position.set(0, .12, .29); g.add(t);
    const vorhang = box(.08, .19, .01, mat.fellMittel); vorhang.position.set(-.035, .125, .305); vorhang.rotation.y = .15; g.add(vorhang);
    hausrat(g, hausNr++);
    g.userData.rauch = .95;
    return g;
  }
  /* ---------- Industrialisierung (Schweiz, um 1850) ----------
     Vorbilder: Spinnerei Hard bei Winterthur (1802) mit Wasserrad, Spanisch-Brötli-Bahn (1847), Kosthäuser für Arbeiter.
     Mauern aus verputztem Stein, Ziegeldächer, Fenster in Reihen, Hochkamin aus Backstein. */
  // Wasserrad (dreht sich): am Bach, mit Radstube und Welle zur Fabrik
  function wasserrad(){
    // Mühle am Ufer: Radstube an Land (-z), das Rad hängt parallel zur Mauer im Wasser (+z), die Welle geht durch die Mauer
    const g = new THREE.Group();
    const stube = box(.42, .34, .3, mat.putz); stube.position.set(0, .17, -.12); stube.castShadow = true; g.add(stube);
    const dachS = dach(.5, .18, .38, mat.ziegel); dachS.position.set(0, .34, -.12); g.add(dachS);
    const tuer = box(.08, .15, .012, mat.tuer); tuer.position.set(-.12, .075, .032); g.add(tuer);
    const rad = new THREE.Group(); rad.position.set(.06, .3, .16);
    for (let k = 0; k < 2; k++){ const ring = new THREE.Mesh(new THREE.TorusGeometry(.27, .028, 5, 18), mat.holz); ring.position.z = k ? .06 : -.06; ring.userData.einzeln = true; rad.add(ring); }
    for (let k = 0; k < 6; k++){ const speiche = box(.02, .54, .02, mat.stamm); speiche.rotation.z = k / 6 * Math.PI; speiche.userData.einzeln = true; rad.add(speiche); }
    for (let k = 0; k < 12; k++){ const a2 = k / 12 * Math.PI * 2, schaufel = box(.08, .025, .16, mat.holzHell); schaufel.position.set(Math.cos(a2) * .27, Math.sin(a2) * .27, 0); schaufel.rotation.z = a2; schaufel.userData.einzeln = true; rad.add(schaufel); }
    const nabe = zyl(.04, .04, .16, 8, mat.stamm); nabe.rotation.x = Math.PI / 2; nabe.userData.einzeln = true; rad.add(nabe);
    g.add(rad); g.userData.rad = rad;
    const welle = zyl(.02, .02, .2, 6, mat.stamm); welle.rotation.x = Math.PI / 2; welle.position.set(.06, .3, .06); g.add(welle);
    // Kanal aus Brettern bringt das Wasser von oben aufs Rad
    const kanal = box(.5, .04, .1, mat.holz); kanal.position.set(-.32, .58, .16); kanal.rotation.z = -.12; g.add(kanal);
    for (const x of [-.5, -.3]) pfosten(g, x, .16, .58, .014);
    return g;
  }
  // Spinnerei: langes, hohes Fabrikgebäude mit Fensterreihen, Satteldach aus Ziegeln, Hochkamin
  // Spinnerei um 1870: langes Fabrikgebäude mit drei Fensterreihen und Gesimsen, Treppenturm mit Uhr und
  // Kupferhaube, Firmenschild, Hochkamin mit Eisenbändern und Kranz, Baumwollballen und Handkarren vor dem Tor
  function spinnerei(){
    const g = new THREE.Group();
    const sockel = box(.88, .05, .48, mat.stein); sockel.position.y = .025; g.add(sockel);
    const bau = box(.86, .42, .46, mat.putz); bau.position.y = .23; bau.castShadow = true; g.add(bau);
    for (const y of [.17, .3]){ const ges = box(.88, .012, .48, mat.steinHell); ges.position.y = y; g.add(ges); }
    const d = dach(.54, .2, .96, mat.ziegel); d.position.y = .44; d.rotation.y = Math.PI / 2; g.add(d);
    for (const x of [-.25, .25]){ const gaube = box(.07, .06, .06, mat.putz); gaube.position.set(x, .5, .17); g.add(gaube);
      const gf = box(.04, .035, .01, mat.fenster); gf.position.set(x, .5, .202); g.add(gf);
      const gd = dach(.09, .04, .08, mat.ziegelDunkel); gd.position.set(x, .53, .17); g.add(gd); }
    for (const z of [.232, -.232]) for (const y of [.11, .235, .365]) for (let k = 0; k < 6; k++){
      const x = -.33 + k * .13; if (z > 0 && (k === 2 || k === 3)) continue;
      const f = box(.07, .08, .01, mat.fenster); f.position.set(x, y, z); g.add(f);
      const sturz = box(.08, .012, .014, mat.steinHell); sturz.position.set(x, y + .046, z); g.add(sturz); }
    // Treppenturm mit Uhr
    const turm = box(.15, .62, .1, mat.putz); turm.position.set(-.005, .31, .28); turm.castShadow = true; g.add(turm);
    for (const y of [.14, .29, .44]){ const f = box(.04, .06, .01, mat.fenster); f.position.set(-.005, y, .331); g.add(f); }
    const turmTuer = box(.07, .11, .012, mat.tuer); turmTuer.position.set(-.005, .055, .331); g.add(turmTuer);
    const uhr = new THREE.Mesh(new THREE.CircleGeometry(.035, 12), mat.stoff); uhr.position.set(-.005, .55, .332); g.add(uhr);
    const zeiger = box(.004, .026, .003, mat.kopf); zeiger.position.set(-.005, .558, .335); g.add(zeiger);
    const haube = new THREE.Mesh(new THREE.ConeGeometry(.12, .18, 4), mat.kupferdach); haube.rotation.y = Math.PI / 4; haube.scale.z = .72; haube.position.set(-.005, .71, .28); haube.castShadow = true; g.add(haube);
    // Firmenschild unter der Traufe
    const schild = box(.5, .035, .008, mat.tuer); schild.position.set(-.005, .415, .236); g.add(schild);
    for (let k = 0; k < 9; k++){ if (k === 4) continue; const bu = box(.03, .016, .004, mat.ernte); bu.position.set(-.2 + k * .05, .415, .241); g.add(bu); }
    const tor = box(.12, .16, .012, mat.tuer); tor.position.set(.33, .1, .236); g.add(tor);
    // Hochkamin
    const kSockel = box(.13, .12, .13, mat.ziegelDunkel); kSockel.position.set(.36, .06, -.33); g.add(kSockel);
    const kamin = zyl(.045, .065, .85, 8, mat.ziegelDunkel); kamin.position.set(.36, .5, -.33); kamin.castShadow = true; g.add(kamin);
    for (const y of [.35, .6]){ const band = zyl(.062, .062, .015, 8, mat.stahl); band.position.set(.36, y, -.33); g.add(band); }
    const kranz = zyl(.06, .052, .05, 8, mat.steinDunkel); kranz.position.set(.36, .93, -.33); g.add(kranz);
    // Baumwollballen vor dem Tor, Handkarren
    for (const [x, z, y] of [[.2, .34, .04], [.07, .37, .04], [.14, .45, .04], [.14, .36, .12]]){ const b = box(.1, .08, .08, mat.stoff); b.position.set(x, y, z); g.add(b);
      const band = box(.102, .012, .082, mat.stamm); band.position.set(x, y + .01, z); g.add(band); }
    for (const z of [.32, .44]){ const r2 = new THREE.Mesh(new THREE.TorusGeometry(.04, .008, 4, 10), mat.holz); r2.position.set(-.3, .04, z); g.add(r2); }
    const karre = box(.12, .03, .14, mat.holz); karre.position.set(-.3, .06, .38); karre.rotation.z = -.15; g.add(karre);
    const ballK = box(.08, .06, .08, mat.stoff); ballK.position.set(-.3, .11, .38); g.add(ballK);
    g.userData.rauch = .98;
    return g;
  }

  // Kontor: kleines Handelshaus aus Stein, Ziegeldach, Kisten und Ballen, Waage
  // Kontor um 1870: zweistöckiges Handelshaus mit Walmdach, Ladetor oben mit Aufzugsbalken, Rampe mit Ballen,
  // Kontor um 1870 = Handelshaus: Erdgeschoss aus Stein (Lager, Tor), oben das Büro (Putz, Fensterläden),
  // Walmdach mit Lukarne und Aufzugsbalken, seitlich Laderampe mit Vordach, davor Leiterwagen mit Ballen,
  // Fässer, Waage und Laterne – hier verkauft das Dorf Garn und kauft Holz und Baumwolle ein
  function kontor(){
    const g = new THREE.Group();
    mat.putzGelb ||= M("#e6cc92");
    const X = -.04, Z = -.1, B = .6, T = .4, vorne = Z + T / 2;
    const sockel = box(B + .04, .04, T + .04, mat.steinDunkel); sockel.position.set(X, .02, Z); g.add(sockel);
    const eg = box(B, .2, T, mat.steinHell); eg.position.set(X, .14, Z); eg.castShadow = true; g.add(eg);
    for (const y of [.09, .15, .21]){ const fuge = box(B + .004, .006, T + .004, mat.stein); fuge.position.set(X, y, Z); g.add(fuge); }   // Rustika-Fugen
    const gesims = box(B + .04, .025, T + .04, mat.steinHell); gesims.position.set(X, .25, Z); g.add(gesims);
    const og = box(B, .2, T, mat.putzGelb); og.position.set(X, .36, Z); og.castShadow = true; g.add(og);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 3; k++){   // Eckquader
      const q = box(.045, .05, .045, mat.steinHell); q.position.set(X + sx * (B / 2 - .018), .29 + k * .065, Z + sz * (T / 2 - .018)); g.add(q); }
    const traufe = box(B + .05, .02, T + .05, mat.steinHell); traufe.position.set(X, .465, Z); g.add(traufe);
    const walm = new THREE.Mesh(new THREE.ConeGeometry(.47, .22, 4, 1), mat.ziegelDunkel); walm.rotation.y = Math.PI / 4; walm.scale.set(1, 1, .72); walm.position.set(X, .585, Z); walm.castShadow = true; g.add(walm);
    for (const x of [X - .17, X + .17]){ const k = box(.05, .14, .05, mat.ziegel); k.position.set(x, .6, Z - .05); g.add(k); const h = box(.065, .02, .065, mat.steinDunkel); h.position.set(x, .675, Z - .05); g.add(h); }
    // Lukarne mit Ladetor, Aufzugsbalken, Seil und hängendem Ballen
    const luk = box(.13, .13, .14, mat.putzGelb); luk.position.set(X, .53, vorne - .06); g.add(luk);
    const lukDach = dach(.17, .07, .17, mat.ziegelDunkel); lukDach.position.set(X, .595, vorne - .06); lukDach.rotation.y = Math.PI / 2; g.add(lukDach);
    const ladetor = box(.07, .09, .01, mat.tuer); ladetor.position.set(X, .52, vorne + .012); g.add(ladetor);
    const balken = box(.025, .025, .16, mat.holz); balken.position.set(X, .6, vorne + .06); g.add(balken);
    const seil = zyl(.004, .004, .3, 3, mat.stamm); seil.position.set(X, .45, vorne + .13); g.add(seil);
    const haken = box(.07, .06, .07, mat.stoff); haken.position.set(X, .29, vorne + .13); g.add(haken);
    // Erdgeschoss: grosses Tor mit Steinrahmen, vergitterte Fenster; Obergeschoss: Fenster mit Läden
    const rahmen = box(.15, .18, .012, mat.stein); rahmen.position.set(X - .14, .13, vorne + .004); g.add(rahmen);
    for (const s2 of [-1, 1]){ const fl = box(.055, .15, .012, mat.tuer); fl.position.set(X - .14 + s2 * .03, .115, vorne + .01); g.add(fl); }
    for (const x of [X + .06, X + .2]){ const f = box(.07, .08, .01, mat.fenster); f.position.set(x, .14, vorne + .005); g.add(f);
      for (const dx of [-.02, 0, .02]){ const st = box(.006, .08, .012, mat.stahl); st.position.set(x + dx, .14, vorne + .01); g.add(st); } }
    for (const x of [X - .21, X - .07, X + .07, X + .21]){ const f = box(.06, .1, .01, mat.fenster); f.position.set(x, .36, vorne + .005); g.add(f);
      const sims = box(.08, .012, .025, mat.steinHell); sims.position.set(x, .305, vorne + .01); g.add(sims);
      for (const s2 of [-1, 1]){ const l = box(.022, .1, .012, mat.laden); l.position.set(x + s2 * .043, .36, vorne + .01); g.add(l); } }
    for (const z of [Z - .08, Z + .08]){ const f = box(.01, .1, .06, mat.fenster); f.position.set(X + B / 2 + .005, .36, z); g.add(f); }
    // Firmenschild mit goldener Schrift zwischen den Geschossen
    const schild = box(.3, .045, .012, mat.tuer); schild.position.set(X + .1, .225, vorne + .016); g.add(schild);
    for (let k = 0; k < 6; k++){ const bu = box(.028, .018, .004, mat.ernte); bu.position.set(X + .1 - .1 + k * .04, .225, vorne + .024); g.add(bu); }
    // Laderampe seitlich mit Vordach und Ballen
    const RX = X + B / 2 + .08;
    const rampe = box(.16, .08, .36, mat.holz); rampe.position.set(RX, .04, Z); g.add(rampe);
    const vordach = box(.2, .015, .4, mat.ziegelDunkel); vordach.position.set(RX + .01, .3, Z); vordach.rotation.z = -.25; g.add(vordach);
    for (const z of [Z - .17, Z + .17]){ const p2 = zyl(.012, .012, .26, 5, mat.holz); p2.position.set(RX + .08, .15, z); g.add(p2); }
    for (const [dz, y] of [[-.1, .12], [.02, .12], [-.04, .2]]){ const b2 = box(.09, .08, .1, mat.stoff); b2.position.set(RX - .01, y, Z + dz); g.add(b2);
      const sch = box(.092, .08, .012, mat.holz); sch.position.set(RX - .01, y, Z + dz); g.add(sch); }
    const kiste = box(.08, .07, .08, mat.holz); kiste.position.set(RX, .115, Z + .13); g.add(kiste);
    // Leiterwagen mit Ballen und Deichsel
    const W = new THREE.Group(); W.position.set(X - .18, 0, .3); W.rotation.y = .25;
    for (const dx of [-.09, .09]) for (const dz of [-.07, .07]){ const r = new THREE.Mesh(new THREE.TorusGeometry(.045, .009, 4, 12), mat.holz); r.position.set(dx, .045, dz); W.add(r);
      const nabe = zyl(.012, .012, .02, 6, mat.stahl); nabe.rotation.x = Math.PI / 2; nabe.position.set(dx, .045, dz); W.add(nabe); }
    const bett = box(.26, .025, .12, mat.holzHell); bett.position.set(0, .085, 0); W.add(bett);
    for (const dz of [-.06, .06]){ const leiter = box(.26, .04, .01, mat.holz); leiter.position.set(0, .12, dz); W.add(leiter); }
    for (const dx of [-.06, .06]){ const b2 = box(.1, .07, .1, mat.stoff); b2.position.set(dx, .135, 0); W.add(b2); }
    const deichsel = box(.18, .015, .015, mat.holz); deichsel.position.set(.2, .06, 0); deichsel.rotation.z = .2; W.add(deichsel);
    g.add(W);
    // Fässer, Waage, Laterne
    for (const [x, z, y] of [[.17, .2, .05], [.25, .23, .05], [.21, .215, .14]]){ const f = zyl(.04, .04, .09, 10, mat.holz); f.position.set(x, y, z); g.add(f);
      for (const dy of [-.03, .03]){ const reif = zyl(.042, .042, .008, 10, mat.stahl); reif.position.set(x, y + dy, z); g.add(reif); } }
    const waage = box(.08, .015, .08, mat.stahl); waage.position.set(X + .08, .03, .2); g.add(waage);
    const staender = box(.015, .12, .015, mat.stahl); staender.position.set(X + .11, .08, .17); g.add(staender);
    const lat = zyl(.008, .01, .3, 5, mat.stahl); lat.position.set(X - .3, .15, .16); g.add(lat);
    const kopf = box(.04, .05, .04, mat.blume); kopf.position.set(X - .3, .32, .16); g.add(kopf);
    return g;
  }


  // Bahnhof: Stationsgebäude, Bahnsteig, Gleis mit Schwellen, kleine Dampflok mit Wagen
  // Bahnhof um 1870: Stationsgebäude (unten Putz, oben Holz) mit weitem Vordach über dem Perron, Schild und Uhr,
  // Gleis mit Schwellen, grüne Dampflok mit Führerhaus und roten Rädern, Güterwagen mit Ballen, Wasserkran, Signal
  function bahnhof(){
    const g = new THREE.Group();
    mat.putzGelb ||= M("#e6cc92");
    const BX = -.1, BZ = -.26, vorn = BZ + .12;
    const sockel = box(.52, .04, .26, mat.steinDunkel); sockel.position.set(BX, .02, BZ); g.add(sockel);
    const eg = box(.5, .2, .24, mat.putzGelb); eg.position.set(BX, .14, BZ); eg.castShadow = true; g.add(eg);
    const gurt = box(.52, .02, .26, mat.holz); gurt.position.set(BX, .245, BZ); g.add(gurt);
    const og = box(.5, .14, .24, mat.holzHell); og.position.set(BX, .325, BZ); og.castShadow = true; g.add(og);
    for (let k = 0; k < 12; k++){ const l = box(.006, .14, .004, mat.holz); l.position.set(BX - .23 + k * .042, .325, vorn + .002); g.add(l); }
    const d = dach(.38, .13, .62, mat.ziegel); d.rotation.y = Math.PI / 2; d.position.set(BX, .395, BZ); g.add(d);
    const kamin = box(.04, .1, .04, mat.ziegelDunkel); kamin.position.set(BX + .15, .47, BZ - .04); g.add(kamin);
    fensterReihe(g, [BX - .17, BX + .17], .15, vorn + .004, .06, .09);
    fensterReihe(g, [BX - .1, BX + .1], .33, vorn + .004, .05, .07);
    const tuer = box(.08, .15, .012, mat.tuer); tuer.position.set(BX, .115, vorn + .004); g.add(tuer);
    // Vordach über dem Perron mit Streben
    const vd = box(.62, .015, .17, mat.ziegelDunkel); vd.position.set(BX, .255, vorn + .08); vd.rotation.x = .16; vd.castShadow = true; g.add(vd);
    for (const x of [-.24, 0, .24]){ const st = box(.012, .12, .012, mat.holz); st.position.set(BX + x, .2, vorn + .04); st.rotation.x = -.75; g.add(st); }
    // Stationsschild und Uhr
    const rahmen = box(.22, .05, .008, mat.tuer); rahmen.position.set(BX, .29, vorn + .006); g.add(rahmen);
    const tafel = box(.2, .035, .006, mat.stoff); tafel.position.set(BX, .29, vorn + .01); g.add(tafel);
    for (let k = 0; k < 5; k++){ const bu = box(.022, .016, .004, mat.kopf); bu.position.set(BX - .08 + k * .04, .29, vorn + .014); g.add(bu); }
    const uhr = new THREE.Mesh(new THREE.CircleGeometry(.032, 12), mat.stoff); uhr.position.set(BX + .24, .19, vorn + .17); g.add(uhr);
    const uhrRand = new THREE.Mesh(new THREE.TorusGeometry(.033, .006, 4, 12), mat.kopf); uhrRand.position.copy(uhr.position); g.add(uhrRand);
    const zeiger = box(.004, .024, .003, mat.kopf); zeiger.position.set(BX + .24, .2, vorn + .173); g.add(zeiger);
    // Perron mit Kante, Bank, Gepäckkarre
    const perron = box(.98, .045, .17, mat.stein); perron.position.set(0, .0225, .0); g.add(perron);
    const kante = box(.98, .006, .02, mat.steinHell); kante.position.set(0, .047, .075); g.add(kante);
    const bank = box(.13, .015, .04, mat.holz); bank.position.set(BX - .27, .07, -.04); g.add(bank);
    for (const x of [-.05, .05]){ const b = box(.012, .05, .035, mat.stahl); b.position.set(BX - .27 + x, .05, -.04); g.add(b); }
    const karre = box(.09, .02, .06, mat.holz); karre.position.set(.28, .07, -.02); g.add(karre);
    for (const z of [-.05, .01]){ const r2 = new THREE.Mesh(new THREE.TorusGeometry(.022, .006, 4, 8), mat.stahl); r2.position.set(.32, .065, z); g.add(r2); }
    const koffer = box(.05, .035, .04, mat.ziegelDunkel); koffer.position.set(.27, .097, -.02); g.add(koffer);
    // Gleis
    const TZ = .22;
    for (let k = 0; k < 10; k++){ const sw = box(.04, .015, .2, mat.holz); sw.position.set(-.45 + k * .1, .008, TZ); g.add(sw); }
    for (const z of [TZ - .05, TZ + .05]){ const sch = box(.98, .014, .014, mat.stahl); sch.position.set(0, .022, z); g.add(sch); }
    // Dampflok
    const lok = new THREE.Group(); lok.position.set(.17, .03, TZ);
    const rahmenL = box(.3, .03, .1, mat.kohleKalt); rahmenL.position.y = .05; lok.add(rahmenL);
    const kessel = zyl(.055, .055, .2, 12, mat.laden); kessel.rotation.z = Math.PI / 2; kessel.position.set(.03, .12, 0); lok.add(kessel);
    for (const x of [-.04, .08]){ const band = zyl(.058, .058, .012, 12, mat.ernte); band.rotation.z = Math.PI / 2; band.position.set(x, .12, 0); lok.add(band); }
    const front = zyl(.058, .058, .03, 12, mat.kohleKalt); front.rotation.z = Math.PI / 2; front.position.set(.145, .12, 0); lok.add(front);
    const kaminL = zyl(.026, .018, .08, 8, mat.kohleKalt); kaminL.position.set(.12, .21, 0); lok.add(kaminL);
    const krone = zyl(.032, .028, .015, 8, mat.kohleKalt); krone.position.set(.12, .255, 0); lok.add(krone);
    const dom = zyl(.02, .026, .035, 8, mat.ernte); dom.position.set(.03, .19, 0); lok.add(dom);
    const haus = box(.09, .12, .11, mat.laden); haus.position.set(-.11, .14, 0); lok.add(haus);
    const hausDach = box(.11, .012, .13, mat.kohleKalt); hausDach.position.set(-.11, .205, 0); lok.add(hausDach);
    for (const z of [-.056, .056]){ const f = box(.04, .035, .004, mat.fenster); f.position.set(-.11, .16, z); lok.add(f); }
    for (const x of [-.08, 0, .08]) for (const z of [-.056, .056]){ const r2 = zyl(.034, .034, .012, 10, mat.rot); r2.rotation.x = Math.PI / 2; r2.position.set(x, .035, z); lok.add(r2); }
    const puffer = box(.012, .025, .1, mat.rot); puffer.position.set(.16, .06, 0); lok.add(puffer);
    g.add(lok);
    // Güterwagen mit Baumwolle
    const wg = new THREE.Group(); wg.position.set(-.2, .03, TZ);
    const kasten = box(.22, .07, .1, mat.holz); kasten.position.y = .085; wg.add(kasten);
    for (const x of [-.07, .07]) for (const z of [-.055, .055]){ const r2 = zyl(.026, .026, .01, 8, mat.kohleKalt); r2.rotation.x = Math.PI / 2; r2.position.set(x, .035, z); wg.add(r2); }
    for (const x of [-.05, .05]){ const b = box(.08, .06, .08, mat.stoff); b.position.set(x, .15, 0); wg.add(b); const sch = box(.082, .06, .01, mat.holz); sch.position.set(x, .15, 0); wg.add(sch); }
    g.add(wg);
    // Wasserkran und Signal
    const kran = zyl(.018, .022, .28, 6, mat.stahl); kran.position.set(.42, .14, .06); g.add(kran);
    const arm = zyl(.012, .012, .14, 5, mat.stahl); arm.rotation.x = Math.PI / 2 - .2; arm.position.set(.42, .27, .12); g.add(arm);
    const signal = zyl(.008, .008, .42, 4, mat.stahl); signal.position.set(-.45, .21, .06); g.add(signal);
    const fluegel = box(.1, .022, .01, mat.rot); fluegel.position.set(-.41, .38, .066); fluegel.rotation.z = .5; g.add(fluegel);
    g.userData.rauch = .29;
    return g;
  }

  // Dampfmaschine: Maschinenhaus mit Kamin, Kessel, Kohlenhaufen
  // Dampfmaschine um 1870: Maschinenhaus aus Backstein mit hohem Kamin, aussen ein grosses Schwungrad (dreht sich),
  // liegender Kessel mit Feuerloch und Nieten, Kolbenstange, Kohlehaufen mit Schaufel
  function dampf(){
    const g = new THREE.Group();
    const sockel = box(.5, .05, .38, mat.steinDunkel); sockel.position.set(-.1, .025, -.08); g.add(sockel);
    const bau = box(.46, .3, .34, mat.ziegelDunkel); bau.position.set(-.1, .2, -.08); bau.castShadow = true; g.add(bau);
    for (let k = 0; k < 4; k++){ const fuge = box(.465, .008, .345, mat.ziegel); fuge.position.set(-.1, .1 + k * .07, -.08); g.add(fuge); }   // Backstein-Lagen
    const d = dach(.54, .14, .42, mat.steinDunkel); d.position.set(-.1, .35, -.08); g.add(d);
    for (const x of [-.24, .04]){ const f = box(.07, .12, .01, mat.fenster); f.position.set(x, .22, .092); g.add(f); const b = box(.09, .02, .015, mat.steinHell); b.position.set(x, .29, .094); g.add(b); }
    const tor = box(.1, .16, .01, mat.tuer); tor.position.set(-.1, .13, .092); g.add(tor);
    // Kamin mit Sockel und Kranz
    const kSockel = box(.12, .14, .12, mat.ziegelDunkel); kSockel.position.set(.24, .07, -.22); g.add(kSockel);
    const kamin = zyl(.045, .06, .82, 8, mat.ziegelDunkel); kamin.position.set(.24, .55, -.22); kamin.castShadow = true; g.add(kamin);
    const kranz = zyl(.06, .055, .05, 8, mat.steinDunkel); kranz.position.set(.24, .97, -.22); g.add(kranz);
    for (const y of [.35, .65]){ const band = zyl(.058, .058, .02, 8, mat.stahl); band.position.set(.24, y, -.22); g.add(band); }
    // Kessel liegend vor dem Haus, mit Nieten-Ringen und Feuerloch
    const kessel = zyl(.075, .075, .3, 12, mat.stahl); kessel.rotation.z = Math.PI / 2; kessel.position.set(-.12, .1, .2); g.add(kessel);
    for (const x of [-.24, -.12, 0]){ const ring = zyl(.079, .079, .012, 12, mat.steinDunkel); ring.rotation.z = Math.PI / 2; ring.position.set(x, .1, .2); g.add(ring); }
    for (const x of [-.24, .0]){ const bock = box(.03, .05, .12, mat.steinDunkel); bock.position.set(x, .025, .2); g.add(bock); }
    const glut = new THREE.Mesh(new THREE.CircleGeometry(.04, 10), mat.glut); glut.position.set(.031, .1, .2); glut.rotation.y = Math.PI / 2; glut.userData.einzeln = true; g.add(glut);
    const dom = zyl(.03, .035, .06, 8, mat.stahl); dom.position.set(-.16, .19, .2); g.add(dom);
    // Schwungrad an der Seite (dreht sich wie das Wasserrad), Kolbenstange zum Haus
    const rad = new THREE.Group(); rad.position.set(.18, .19, .1);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.15, .022, 6, 20), mat.stahl); ring.userData.einzeln = true; rad.add(ring);
    for (let k = 0; k < 6; k++){ const sp = box(.016, .28, .016, mat.stahl); sp.rotation.z = k / 6 * Math.PI; sp.userData.einzeln = true; rad.add(sp); }
    const nabe = zyl(.03, .03, .05, 8, mat.steinDunkel); nabe.rotation.x = Math.PI / 2; nabe.userData.einzeln = true; rad.add(nabe);
    rad.rotation.y = Math.PI / 2; g.add(rad); g.userData.rad = rad;
    const lager = box(.04, .19, .05, mat.steinDunkel); lager.position.set(.18, .095, .02); g.add(lager);
    const stange = zyl(.012, .012, .2, 5, mat.stahl); stange.rotation.z = Math.PI / 2; stange.position.set(.06, .19, .1); g.add(stange);
    // Kohlehaufen mit Schaufel
    for (let k = 0; k < 16; k++){ const ko = new THREE.Mesh(new THREE.DodecahedronGeometry(.032, 0), mat.kohleKalt); ko.position.set(-.38 + (k % 4) * .045, .022 + Math.floor(k / 8) * .03, .25 + (k % 3) * .035 - Math.floor(k / 4) % 2 * .02); g.add(ko); }
    const stiel = zyl(.008, .008, .2, 4, mat.holz); stiel.position.set(-.3, .1, .32); stiel.rotation.set(.3, 0, .6); g.add(stiel);
    g.userData.rauch = 1.02; g.userData.dampf = true;
    return g;
  }

  // Schule: Schulhaus mit Dachreiter und Glocke, Fensterreihe, Turnplatz mit Reck
  // Schulhaus um 1870: zweistöckig mit Eckquadern, Dachreiter mit Glocke und Uhr, Eingang mit Vordach und Treppe,
  // Schild, Pausenplatz mit Linde und Rundbank, Reck, Fahnenstange mit Schweizer Fahne, Holz für den Schulofen
  function schule(){
    const g = new THREE.Group();
    const X = -.06, Z = -.14, B = .6, T = .34, vorn = Z + T / 2 + .002;
    const platz = box(.86, .008, .3, mat.platz); platz.position.set(0, .004, .19); platz.receiveShadow = true; g.add(platz);
    const sockel = box(B + .03, .05, T + .03, mat.steinHell); sockel.position.set(X, .025, Z); g.add(sockel);
    const bau = box(B, .4, T, mat.putz); bau.position.set(X, .25, Z); bau.castShadow = true; g.add(bau);
    const gurt = box(B + .02, .02, T + .02, mat.steinHell); gurt.position.set(X, .25, Z); g.add(gurt);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 6; k++){
      const q = box(.04, .045, .04, mat.steinHell); q.position.set(X + sx * (B / 2 - .016), .08 + k * .065, Z + sz * (T / 2 - .016)); g.add(q); }
    const d = dach(T + .1, .2, B + .1, mat.ziegel); d.rotation.y = Math.PI / 2; d.position.set(X, .45, Z); g.add(d);
    // Dachreiter mit Uhr vorne, Glocke in der Öffnung, spitzes Kupferdach
    const reiter = box(.09, .12, .09, mat.holzHell); reiter.position.set(X, .64, Z); g.add(reiter);
    for (const s2 of [-1, 1]){ const off = box(.004, .05, .05, mat.kopf); off.position.set(X + s2 * .046, .66, Z); g.add(off); }
    const glocke = new THREE.Mesh(new THREE.ConeGeometry(.022, .035, 8), mat.kupfer); glocke.position.set(X, .655, Z); g.add(glocke);
    const uhr = new THREE.Mesh(new THREE.CircleGeometry(.03, 12), mat.stoff); uhr.position.set(X, .64, Z + .047); g.add(uhr);
    const zeiger = box(.004, .022, .003, mat.kopf); zeiger.position.set(X, .648, Z + .05); g.add(zeiger);
    const spitze = new THREE.Mesh(new THREE.ConeGeometry(.075, .16, 4), mat.kupferdach); spitze.rotation.y = Math.PI / 4; spitze.position.set(X, .78, Z); spitze.castShadow = true; g.add(spitze);
    const fahneD = box(.004, .06, .004, mat.kopf); fahneD.position.set(X, .89, Z); g.add(fahneD);
    // Fenster in zwei Reihen, Tür mit Vordach und Treppe, Schild
    const xs = [-.24, -.12, 0, .12, .24].map(x => X + x);
    fensterReihe(g, xs.filter((_, k) => k !== 2), .15, vorn, .055, .09);
    fensterReihe(g, xs, .35, vorn, .055, .09);
    const tuer = box(.09, .15, .012, mat.tuer); tuer.position.set(X, .125, vorn + .004); g.add(tuer);
    const vd = box(.16, .012, .08, mat.ziegelDunkel); vd.position.set(X, .215, vorn + .04); vd.rotation.x = .25; g.add(vd);
    for (const [w, y, z] of [[.16, .0125, .05], [.13, .0375, .03]]){ const st = box(w, .025, .04, mat.steinHell); st.position.set(X, y, vorn + z); g.add(st); }
    const schild = box(.2, .03, .008, mat.stoff); schild.position.set(X, .25, vorn + .012); g.add(schild);
    for (let k = 0; k < 6; k++){ const bu = box(.02, .014, .004, mat.kopf); bu.position.set(X - .075 + k * .03, .25, vorn + .017); g.add(bu); }
    // Linde mit Rundbank
    const LX = .33, LZ = .2;
    const stamm = zyl(.025, .035, .24, 6, mat.stamm); stamm.position.set(LX, .12, LZ); stamm.castShadow = true; g.add(stamm);
    for (const [dx, dy, dz, rr] of [[0, .34, 0, .13], [.07, .28, .05, .09], [-.06, .29, -.04, .1], [.02, .43, -.02, .08]]){
      const k = new THREE.Mesh(new THREE.IcosahedronGeometry(rr, 0), laubMat); k.position.set(LX + dx, dy, LZ + dz); k.castShadow = true; g.add(k); }
    const rund = new THREE.Mesh(new THREE.TorusGeometry(.07, .014, 4, 10), mat.holz); rund.rotation.x = Math.PI / 2; rund.position.set(LX, .06, LZ); g.add(rund);
    // Reck und Fahnenstange
    for (const x of [-.42, -.26]) pfosten(g, x, .3, .2, .01);
    const reck = zyl(.006, .006, .18, 4, mat.stahl); reck.rotation.z = Math.PI / 2; reck.position.set(-.34, .19, .3); g.add(reck);
    const mast = zyl(.008, .01, .52, 5, mat.stahl); mast.position.set(-.2, .26, .34); g.add(mast);
    const fahne = box(.11, .11, .006, mat.rot); fahne.position.set(-.14, .46, .34); g.add(fahne);
    for (const [w, h] of [[.065, .02], [.02, .065]]){ const kr = box(w, h, .009, mat.schnee); kr.position.set(-.14, .46, .34); g.add(kr); }
    // Holzbeige an der Seitenwand für den Schulofen
    for (let k = 0; k < 6; k++){ const l = zyl(.022, .022, .2, 6, k % 2 ? mat.holz : mat.stamm); l.rotation.x = Math.PI / 2; l.position.set(X + B / 2 + .03 + (k % 2) * .0, .03 + Math.floor(k / 2) * .042, Z - .05 + (k % 2) * .045 - .02); g.add(l); }
    g.userData.rauch = .62;
    return g;
  }

  // Arbeiterhaus: zweistöckig, verputzt, Ziegeldach, Fenster in zwei Reihen, Kamin; davor ein kleiner Garten
  // Arbeiterhaus (Kosthaus) um 1870: Doppelhaus für zwei Familien, zwei Türen, Fensterläden, zwei Kamine,
  // Holzschopf mit Holzbeige, Gemüsegarten mit Zaun, Wäscheleine
  function arbeiterhaus(){
    const g = new THREE.Group();
    const X = -.08, Z = -.1, B = .56, T = .36, vorn = Z + T / 2 + .002;
    const sockel = box(B + .02, .05, T + .02, mat.steinDunkel); sockel.position.set(X, .025, Z); g.add(sockel);
    const bau = box(B, .42, T, mat.putz); bau.position.set(X, .26, Z); bau.castShadow = true; g.add(bau);
    const d = dach(T + .1, .2, B + .08, mat.ziegel); d.rotation.y = Math.PI / 2; d.position.set(X, .47, Z); g.add(d);
    for (const x of [-.14, .14]){ const k = box(.05, .13, .05, mat.ziegelDunkel); k.position.set(X + x, .6, Z - .05); g.add(k); }
    const trenn = box(.012, .42, .01, mat.steinHell); trenn.position.set(X, .26, vorn); g.add(trenn);
    fensterReihe(g, [X - .2, X - .07, X + .07, X + .2], .37, vorn, .05, .08);
    fensterReihe(g, [X - .2, X + .2], .17, vorn, .05, .08);
    for (const x of [-.08, .08]){ const t = box(.07, .14, .012, mat.tuer); t.position.set(X + x, .12, vorn + .004); g.add(t);
      const st = box(.09, .02, .04, mat.steinHell); st.position.set(X + x, .01, vorn + .02); g.add(st); }
    // Holzschopf rechts mit Pultdach und Holzbeige
    const SX = X + B / 2 + .1;
    for (const [x, z, h] of [[-.08, -.14, .28], [-.08, .14, .28], [.08, -.14, .22], [.08, .14, .22]]) pfosten(g, SX + x, Z + z, h, .012);
    const pult = box(.22, .015, .34, mat.holz); pult.position.set(SX, .26, Z); pult.rotation.z = -.3; pult.castShadow = true; g.add(pult);
    for (let k = 0; k < 9; k++){ const l = zyl(.022, .022, .26, 6, k % 3 ? mat.holz : mat.stamm); l.rotation.x = Math.PI / 2; l.position.set(SX - .05 + (k % 3) * .045, .025 + Math.floor(k / 3) * .042, Z); g.add(l);
      if (k < 3) for (const e of [-1, 1]){ const c = zyl(.02, .02, .004, 6, mat.schnitt); c.rotation.x = Math.PI / 2; c.position.set(SX - .05 + k * .045, .025 + 2 * .042, Z + e * .131); g.add(c); } }
    // Garten mit Zaun
    const beet = box(.3, .02, .12, mat.erde); beet.position.set(X - .1, .01, .25); g.add(beet);
    for (let k = 0; k < 6; k++){ const kohl = new THREE.Mesh(new THREE.SphereGeometry(.022, 6, 4), k % 3 ? mat.busch : mat.grasHell); kohl.position.set(X - .22 + k * .048, .035, .25 + (k % 2) * .03 - .015); g.add(kohl); }
    for (let k = 0; k < 6; k++){ const p2 = box(.012, .07, .012, mat.holzHell); p2.position.set(X - .27 + k * .07, .035, .34); g.add(p2); }
    const latte = box(.38, .012, .008, mat.holzHell); latte.position.set(X - .1, .05, .34); g.add(latte);
    // Wäscheleine mit Wäsche
    for (const x of [.12, .4]) pfosten(g, x, .3, .24, .008);
    const leine = zyl(.002, .002, .28, 3, mat.stoff); leine.rotation.z = Math.PI / 2; leine.position.set(.26, .235, .3); g.add(leine);
    for (const [x, m] of [[.17, mat.stoff], [.23, mat.rot], [.29, mat.laden], [.35, mat.stoff]]){ const w = box(.055, .08, .004, m); w.position.set(x, .19, .3); g.add(w); }
    g.userData.rauch = .68;
    return g;
  }

  function ofen(art = ""){
    const g = new THREE.Group(), r = zufall(31), ox = -.12, oz = -.12;
    for (let k = 0; k < 10; k++){ const a = k / 10 * 6.28, st = new THREE.Mesh(new THREE.DodecahedronGeometry(.07, 0), k % 3 ? mat.steinDunkel : mat.stein);
      st.position.set(ox + Math.cos(a) * .2, .05, oz + Math.sin(a) * .2); st.scale.y = .8; st.castShadow = true; g.add(st); }
    // Schacht: unten Steine, oben Lehm, oben offen mit Glut
    for (let lage = 0; lage < 2; lage++) for (let k = 0; k < 9; k++){ const a = (k + lage * .5) / 9 * 6.28, st = new THREE.Mesh(new THREE.DodecahedronGeometry(.055, 0), (k + lage) % 3 ? mat.fels : mat.steinDunkel);
      st.position.set(ox + Math.cos(a) * .17, .12 + lage * .08, oz + Math.sin(a) * .17); st.scale.set(1, .75, 1); st.castShadow = true; g.add(st); }
    const schacht = zyl(.14, .17, .36, 9, mat.lehm); schacht.position.set(ox, .22, oz); g.add(schacht);
    const rand = new THREE.Mesh(new THREE.TorusGeometry(.13, .028, 4, 10), mat.ofen); rand.rotation.x = Math.PI / 2; rand.position.set(ox, .4, oz); g.add(rand);
    const glutOben = new THREE.Mesh(new THREE.CircleGeometry(.11, 10), mat.glut); glutOben.rotation.x = -Math.PI / 2; glutOben.position.set(ox, .405, oz); glutOben.userData.einzeln = true; g.add(glutOben);
    const loch = new THREE.Mesh(new THREE.CircleGeometry(.05, 8), mat.glut); loch.position.set(ox, .1, oz + .225); loch.rotation.x = -.15; loch.userData.einzeln = true; g.add(loch);
    // Düse (Ton) zum Ofen; mit Blasebalg zwei Lederbälge mit Brettern, sonst zwei Blasrohre aus Schilf
    const duese = zyl(.016, .022, .2, 6, mat.ofen); duese.rotation.z = Math.PI / 2 - .2; duese.position.set(ox - .26, .14, oz + .05); g.add(duese);
    if (art.includes("+balg")) for (const z of [-.04, .14]){
      const balg = new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 6), mat.fellMittel); balg.scale.set(1.3, .5, .9); balg.position.set(ox - .46, .05, oz + z); balg.castShadow = true; g.add(balg);
      const brett = box(.2, .015, .13, mat.holz); brett.position.set(ox - .46, .09, oz + z); brett.rotation.z = .12; g.add(brett);
      const griff = zyl(.008, .008, .1, 4, mat.stamm); griff.position.set(ox - .55, .13, oz + z); g.add(griff); }
    else for (const z of [0, .1]){ const rohr = zyl(.008, .008, .3, 4, mat.schilf); rohr.rotation.z = Math.PI / 2 - .35; rohr.position.set(ox - .42, .2, oz + z); g.add(rohr); }
    // Röstbett: steingefasste Grube, Erz auf Glut – so wurde das Erz vor dem Schmelzen geröstet
    const bx = .3, bz = -.28;
    for (let k = 0; k < 8; k++){ const st = box(.07, .05, .05, k % 2 ? mat.stein : mat.steinDunkel); const seite = k < 4; st.position.set(bx + (seite ? (k - 1.5) * .08 : (k % 2 ? -.17 : .17)), .025, bz + (seite ? (k % 2 ? -.1 : .1) : ((k - 5.5) * .07))); g.add(st); }
    const bett = box(.3, .02, .18, mat.kohle); bett.position.set(bx, .015, bz); g.add(bett);
    for (let k = 0; k < 6; k++){ const e = new THREE.Mesh(new THREE.OctahedronGeometry(.028, 0), mat.erz); e.position.set(bx - .1 + (k % 3) * .1, .04, bz - .04 + Math.floor(k / 3) * .08); g.add(e); }
    // Kohlenmeiler (Erdkuppel, raucht) und Haufen Holzkohle
    const meiler = new THREE.Mesh(new THREE.SphereGeometry(.15, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), mat.erde); meiler.position.set(.38, 0, .0); meiler.scale.y = .8; meiler.castShadow = true; g.add(meiler);
    for (let k = 0; k < 6; k++){ const ko = new THREE.Mesh(new THREE.DodecahedronGeometry(.032, 0), mat.kopf); ko.position.set(.2 + (k % 3) * .05, .025 + Math.floor(k / 3) * .03, .1 + (k % 2) * .04); g.add(ko); }
    // Schlacke: dunkle, glänzende Brocken
    for (let k = 0; k < 7; k++){ const sl = new THREE.Mesh(new THREE.DodecahedronGeometry(.025 + r() * .02, 0), mat.schlacke); sl.position.set(-.42 + r() * .16, .02 + r() * .02, .25 + r() * .14); sl.castShadow = true; g.add(sl); }
    // Gussstein mit Barren, Tiegel
    const guss = box(.22, .05, .14, mat.steinHell); guss.position.set(-.05, .025, .36); g.add(guss);
    for (const x of [-.1, 0]){ const barren = box(.07, .025, .045, mat.kupfer); barren.position.set(x, .06, .36); g.add(barren); }
    const tiegel = zyl(.03, .022, .04, 7, mat.lehm); tiegel.position.set(.07, .07, .36); g.add(tiegel);
    g.userData.rauch = .5;

    // Schutzdach über dem Gussplatz, Werkbank mit Gussformen (Stein mit Beil-Form) und fertigen Bronzebeilen
    for (const [x, z] of [[-.25, .2], [.25, .2], [-.25, .46], [.25, .46]]) pfosten(g, .05 + x, z, .32, .016);
    const schutz = strohdach(.32, .58, .12, mat.dach); schutz.rotation.y = Math.PI / 2; schutz.position.set(.05, .34, .33); g.add(schutz);
    const bank = box(.18, .015, .08, mat.holz); bank.position.set(.22, .12, .33); g.add(bank);
    for (const x of [-.07, .07]){ const b = box(.015, .12, .06, mat.stamm); b.position.set(.22 + x, .06, .33); g.add(b); }
    for (const x of [-.04, .04]){ const form = box(.06, .02, .05, mat.steinHell); form.position.set(.22 + x, .138, .32); g.add(form);
      const mulde = box(.035, .004, .02, mat.kohleKalt); mulde.position.set(.22 + x, .149, .32); g.add(mulde); }
    for (const z of [.36, .38]){ const beil = box(.04, .008, .018, mat.kupfer); beil.position.set(.27, .133, z); beil.rotation.y = .3; g.add(beil); }
    return g;
  }
  // Handelsplatz: Stand mit Felldach, Waren auf dem Tisch: Ringbarren aus Kupfer, Zinnbarren, Bernstein, Salz in Säcken,
  // Krüge; Waage. «Karren mit Rädern»: Karren mit Scheibenrädern; «Händler mit Boot»: Einbaum auf Rollen (unten)
  function handel(art = ""){
    const g = new THREE.Group();
    // Sonnendach aus Fellbahnen hinten über dem Händler (vorne offen, damit man die Waren sieht)
    for (const x of [-.36, .36]){ pfosten(g, x, -.32, .52, .025); pfosten(g, x, -.02, .58, .022); }
    const dachG = new THREE.Group(); dachG.position.set(0, .56, -.17); dachG.rotation.x = .3; g.add(dachG);
    for (const [x, m] of [[-.2, mat.fellBahn], [.2, mat.fellBahn2]]){ const haut = box(.42, .018, .38, m); haut.position.x = x; dachG.add(haut); }
    for (const x of [-.36, 0, .36]){ const riemen = box(.025, .024, .39, mat.fellDunkel); riemen.position.set(x, .01, 0); dachG.add(riemen); }
    const tisch = box(.74, .04, .36, mat.holz); tisch.position.y = .24; g.add(tisch);
    for (const [x, z] of [[-.33, -.15], [.33, -.15], [-.33, .15], [.33, .15]]) pfosten(g, x, z, .23, .018);
    // Ringbarren (Ösenringe) gestapelt – in der Bronzezeit eine Art Geld
    for (let k = 0; k < 4; k++){ const ring = new THREE.Mesh(new THREE.TorusGeometry(.05, .011, 5, 10, Math.PI * 1.7), mat.kupfer); ring.rotation.x = Math.PI / 2; ring.position.set(-.24, .265 + k * .02, .06); ring.rotation.z = k; g.add(ring); }
    for (let k = 0; k < 3; k++){ const b = box(.08, .03, .045, mat.zinn); b.position.set(-.06 + k * .09, .278, .08); g.add(b); }
    for (let k = 0; k < 7; k++){ const bs = new THREE.Mesh(new THREE.DodecahedronGeometry(.016, 0), mat.bernstein); bs.position.set(.18 + (k % 4) * .03, .275, -.04 + Math.floor(k / 4) * .03); g.add(bs); }
    const schale = zyl(.06, .04, .02, 8, mat.holz); schale.position.set(.22, .27, -.03); g.add(schale);
    for (const [x, z, sc] of [[.15, .1, 1], [.27, .1, .8]]){ const krug = new THREE.Mesh(new THREE.SphereGeometry(.05 * sc, 8, 6), mat.ofen); krug.scale.y = 1.3; krug.position.set(x, .32 * (sc > .9 ? 1 : .98), z); krug.castShadow = true; g.add(krug);
      const hals = zyl(.02 * sc, .028 * sc, .045 * sc, 6, mat.ofen); hals.position.set(x, .32 + .075 * sc, z); g.add(hals); }
    // Salz in Säcken (aus Hallstatt), Felle gebündelt
    for (const [x, z] of [[.48, .25], [.52, .05]]){ const sack = new THREE.Mesh(new THREE.IcosahedronGeometry(.075, 0), mat.stoff); sack.scale.set(1, 1.15, 1); sack.position.set(x, .075, z); sack.castShadow = true; g.add(sack);
      const knoten = zyl(.018, .028, .04, 5, mat.stamm); knoten.position.set(x, .17, z); g.add(knoten); }
    const felle = box(.18, .06, .12, mat.fell); felle.position.set(-.5, .03, .28); felle.rotation.y = .4; g.add(felle);
    const felle2 = box(.16, .04, .1, mat.fellDunkel); felle2.position.set(-.5, .08, .28); felle2.rotation.y = .2; g.add(felle2);
    const waage = zyl(.005, .005, .2, 4, mat.stamm); waage.rotation.z = Math.PI / 2; waage.position.set(0, .4, -.08); g.add(waage);
    const staender = zyl(.006, .006, .14, 4, mat.stamm); staender.position.set(0, .33, -.08); g.add(staender);
    for (const x of [-.09, .09]){ const sch = zyl(.032, .022, .01, 8, mat.kupfer); sch.position.set(x, .35, -.08); g.add(sch); }

    // Gestell mit aufgehängten Ringbarren – von weitem als «Geld» erkennbar
    for (const x of [.3, .56]) pfosten(g, x, .36, .34, .014);
    const stange = zyl(.01, .01, .3, 4, mat.stamm); stange.rotation.z = Math.PI / 2; stange.position.set(.43, .33, .36); g.add(stange);
    for (let k = 0; k < 5; k++){ const ring = new THREE.Mesh(new THREE.TorusGeometry(.035, .009, 5, 10), mat.kupfer); ring.position.set(.33 + k * .05, .28, .36); ring.userData.einzeln = true; g.add(ring); }
    // Matte am Boden mit Krügen und Schalen
    const matte = box(.3, .01, .2, mat.fellBahn2); matte.position.set(-.22, .005, .38); matte.rotation.y = .15; g.add(matte);
    for (const [x, z, sc] of [[-.3, .36, 1], [-.22, .42, .8], [-.14, .35, .9]]){ const krug = new THREE.Mesh(new THREE.SphereGeometry(.04 * sc, 8, 6), mat.ofen); krug.scale.y = 1.3; krug.position.set(x, .05 * sc + .01, z); krug.castShadow = true; g.add(krug);
      const hals = zyl(.016 * sc, .022 * sc, .035 * sc, 6, mat.ofen); hals.position.set(x, .1 * sc + .01, z); g.add(hals); }
    const schale2 = zyl(.05, .03, .02, 8, mat.lehmHell); schale2.position.set(-.08, .02, .42); g.add(schale2);
    // Markierpfahl mit Fellbanner und Hörnern: hier ist der Markt
    const mast = zyl(.014, .018, .78, 5, mat.stamm); mast.position.set(-.5, .39, -.3); g.add(mast);
    const banner = box(.01, .2, .14, mat.fellBahn); banner.position.set(-.5, .62, -.23); g.add(banner);
    for (const s2 of [-1, 1]){ const horn = new THREE.Mesh(new THREE.ConeGeometry(.012, .09, 5), mat.stoff); horn.position.set(-.5, .8, -.3 + s2 * .035); horn.rotation.x = s2 * .7; g.add(horn); }
    for (const [x, z] of [[.5, -.12]]){ const sack = new THREE.Mesh(new THREE.IcosahedronGeometry(.07, 0), mat.stoff); sack.scale.set(1, 1.15, 1); sack.position.set(x, .07, z); sack.castShadow = true; g.add(sack); }
    if (art.includes("+wagen")){
      // Karren mit zwei Scheibenrädern (das älteste Holzrad ist rund 5200 Jahre alt)
      const k = new THREE.Group(); k.position.set(.12, 0, .55); k.rotation.y = -.25; g.add(k);
      const kasten = box(.32, .07, .18, mat.holz); kasten.position.y = .13; k.add(kasten);
      for (const z of [-.11, .11]){ const rad = zyl(.085, .085, .03, 10, mat.holzHell); rad.rotation.x = Math.PI / 2; rad.position.set(0, .085, z); k.add(rad);
        const nabe = zyl(.02, .02, .04, 6, mat.stamm); nabe.rotation.x = Math.PI / 2; nabe.position.set(0, .085, z * 1.12); k.add(nabe); }
      const deichsel = zyl(.01, .01, .3, 4, mat.stamm); deichsel.rotation.z = Math.PI / 2 - .25; deichsel.position.set(.3, .08, 0); k.add(deichsel);
      for (let j = 0; j < 3; j++){ const b = box(.07, .025, .04, mat.zinn); b.position.set(-.08 + j * .08, .18, 0); k.add(b); }
    }
    return g;
  }
  // Brücke über ein Wasserfeld: zwei Hälften von der Mitte zu den beiden Ufern (liegen dort auf), in der Mitte eine kleine
  // Plattform auf Pfählen – so geht sie gerade (Ufer gegenüber) oder mit Knick (Ufer schräg). Winkel aus brueckeAchse().
  function bruecke(w1 = 0, w2 = Math.PI){
    if (typeof w1 !== "number"){ w1 = 0; w2 = Math.PI; }   // BAU.bruecke(art) aus der Galerie: gerade
    const g = new THREE.Group(), y = .25, Lh = W3 / 2 + .13;
    for (const w of [w1, w2]){
      const h = new THREE.Group(); h.rotation.y = w; g.add(h);
      for (const z of [-.2, .2]){ const tr = box(Lh, .05, .05, mat.stamm); tr.position.set(Lh / 2, y - .045, z); tr.castShadow = true; h.add(tr); }
      const n = 8;
      for (let k = 0; k < n; k++){ const b = box(Lh / n * .94, .035, .52, k % 3 ? mat.holz : mat.holzHell); b.position.set((k + .5) * Lh / n, y, 0); b.rotation.y = ((k * 7) % 5 - 2) * .012; b.castShadow = b.receiveShadow = true; h.add(b); }
      for (const z of [-.2, .2]){ const pf = zyl(.03, .035, .34, 6, mat.stamm); pf.position.set(.5, y - .2, z); h.add(pf); }
      for (const z of [-.27, .27]){
        for (let k = 0; k <= 2; k++){ const ps = zyl(.018, .02, .17, 5, mat.stamm); ps.position.set(.36 + k * (Lh - .48) / 2, y + .1, z); h.add(ps); }
        const hand = box(Lh - .44, .03, .03, mat.holz); hand.position.set(.36 + (Lh - .48) / 2, y + .18, z); h.add(hand); }
    }
    // Knick: kleine Plattform in Holzfarbe mit dunklem Rand; gerade Brücken stossen ohne Plattform aneinander
    if (Math.abs(Math.abs(w1 - w2) - Math.PI) > .1){
      const platz = new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, .035, 8), mat.holz); platz.position.y = y + .001; platz.castShadow = platz.receiveShadow = true; g.add(platz);
      const rand = new THREE.Mesh(new THREE.TorusGeometry(.27, .014, 4, 8), mat.stamm); rand.rotation.x = Math.PI / 2; rand.position.y = y + .018; g.add(rand);
      for (let k = 0; k < 4; k++){ const a = k / 4 * Math.PI * 2 + .4, pf = zyl(.035, .04, .34, 6, mat.stamm); pf.position.set(Math.cos(a) * .2, y - .19, Math.sin(a) * .2); g.add(pf); } }
    return g;
  }


  // Haselstrauch: viele dünne Ruten aus einem Stock, Blattbüschel oben, Nüsse in grünen Hüllen
  function hasel(){
    const g = new THREE.Group(), r = zufall(77);
    const stock = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, .03, 7), mat.rinde); stock.position.y = .015; g.add(stock);
    const spitzen = [];
    for (let k = 0; k < 11; k++){
      // Ruten breit gefächert (Strauch, kein Baum): stark geneigt, verschieden lang
      const a = k / 11 * Math.PI * 2 + r() * .5, neig = .45 + r() * .45, l = .26 + r() * .16;
      const rute = zyl(.007, .012, l, 4, mat.rinde); rute.position.set(Math.cos(a) * l / 2 * Math.sin(neig), l / 2 * Math.cos(neig), Math.sin(a) * l / 2 * Math.sin(neig));
      rute.rotation.set(Math.sin(a) * neig, 0, -Math.cos(a) * neig); rute.castShadow = true; g.add(rute);
      spitzen.push([Math.cos(a) * l * Math.sin(neig), l * Math.cos(neig), Math.sin(a) * l * Math.sin(neig)]);
    }
    // Blattbüschel an den Rutenspitzen, unterschiedlich gross und hell (Laub folgt der Jahreszeit)
    spitzen.forEach(([x, y, z], k) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.08 + r() * .04, 0), laubMat); b.position.set(x, y + .02, z); b.rotation.set(r() * 3, r() * 3, 0); b.scale.y = .8; b.castShadow = true; g.add(b);
      if (k % 2 === 0){ const b2 = new THREE.Mesh(new THREE.IcosahedronGeometry(.07, 0), laubMat); b2.position.set(x * .7, y * .75, z * .7); g.add(b2); } });
    // Nüsse: braune Kugel in grüner Hülle, zu zweit oder dritt
    for (const [x, y, z] of spitzen.slice(0, 5)) for (let n = 0; n < 2; n++){
      const nuss = new THREE.Mesh(new THREE.SphereGeometry(.024, 6, 5), mat.nuss); nuss.position.set(x * 1.08 + n * .03, y - .06, z * 1.08 + .02); g.add(nuss);
      const huelle = new THREE.Mesh(new THREE.ConeGeometry(.026, .03, 6, 1, true), mat.busch); huelle.position.set(nuss.position.x, nuss.position.y + .022, nuss.position.z); huelle.rotation.x = Math.PI; g.add(huelle);
    }
    // ein paar heruntergefallene Nüsse und Blätter am Boden
    for (let k = 0; k < 4; k++){ const nuss = new THREE.Mesh(new THREE.SphereGeometry(.022, 6, 5), mat.nuss); nuss.position.set(-.25 + r() * .5, .02, .18 + r() * .1); g.add(nuss); }
    return g;
  }

  // Wildtier mit Symbol darüber: statt einer Meldung zeigt das Symbol, dass man hier antippen kann
  const wildSymbolTex = {};
  function wildSymbol(art){
    if (!wildSymbolTex[art]){
      const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
      x.beginPath(); x.arc(64, 64, 56, 0, Math.PI * 2); x.fillStyle = "#fff6d6"; x.fill(); x.lineWidth = 10; x.strokeStyle = "#f5b73d"; x.stroke();
      x.font = "76px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText({reh:"\u{1F98C}", wildschwein:"\u{1F417}", steinbock:"\u{1F410}"}[art] || "\u{1F98C}", 64, 70);
      wildSymbolTex[art] = new THREE.CanvasTexture(c); wildSymbolTex[art].encoding = THREE.sRGBEncoding;
    }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:wildSymbolTex[art], depthTest:false, transparent:true}));
    sp.scale.set(.8, .8, 1); sp.center.set(.5, 0); sp.position.y = .8; sp.renderOrder = 9;
    return sp;
  }
  function wildtier(art){
    const g = new THREE.Group();
    const t = tier(art === "steinbock" || art === "wildschwein" ? art : "reh", 0); t.scale.setScalar(1.25); g.add(t);
    const m = new THREE.Mesh(new THREE.RingGeometry(.32, .4, 24), mat.ring); m.rotation.x = -Math.PI / 2; m.position.y = .02; g.add(m);
    g.add(wildSymbol(art));
    return g;
  }
  // Kundschafter: Figur mit Fellumhang, Wanderstab und Bündel auf dem Rücken
  // Kundschafter läuft vom Feuer zum Ziel im Nebel (Anteil aus siedlung.js), nicht hinspringen
  const _kv = new THREE.Vector3();
  function kundeZiel(s){
    const a = A().kundeAnteil?.() ?? 1, p0 = pos(START()), p1 = pos(s.kunde.ziel);
    return _kv.set(p0.x + (p1.x - p0.x) * a, (hoehe[START()] || 0) + ((hoehe[s.kunde.ziel] || 0) - (hoehe[START()] || 0)) * a, p0.z + (p1.z - p0.z) * a);
  }
  function kundschafterMarke(){
    const g = new THREE.Group();
    g.add(farbMesh([[Zy(.016, .013, .1, 5), "#5a3c22", [-.024, .05, 0]], [Zy(.016, .013, .1, 5), "#5a3c22", [.024, .05, 0]], [Zy(.04, .064, .18, 8), "#9c6b3e", [0, .17, 0]],
      [Zy(.034, .068, .07, 8), "#c79a64", [0, .23, 0]], [Ku(.046, 9, 7), "#e7b68a", [0, .3, 0]], [Kappe(.05, .55), "#4a3020", [0, .303, -.004], [-.2, 0, 0]],
      [Zy(.009, .009, .46, 4), "#7a5634", [.08, .22, .03], [.1, 0, -.08]], [Ik(.05), "#d8c6a0", [0, .22, -.07], [0, 0, 0], [1, 1.2, .8]]]));
    return g;
  }
  /* ---------- Teile eines Gebäudes zu wenigen Meshes zusammenfassen (je Material eines) ---------- */
  const _inv = new THREE.Matrix4(), _rel = new THREE.Matrix4();
  // Stillgelegt (ab 1850): alle Farben grau und etwas dunkler, je Material einmal
  const grauMat = new Map();
  function grauMachen(g){
    g.traverse(o => { if (!o.isMesh) return;
      const grau = m => { if (!grauMat.has(m)){ const k = m.clone(); if (k.color){ const h = {}; k.color.getHSL(h); k.color.setHSL(h.h, 0, h.l * .8); } grauMat.set(m, k); } return grauMat.get(m); };
      o.material = Array.isArray(o.material) ? o.material.map(grau) : grau(o.material); });
  }
  function verschmelzen(g){
    g.updateMatrixWorld(true); _inv.copy(g.matrixWorld).invert();
    const proMat = new Map(), weg = [];
    g.traverse(o => {
      if (!o.isMesh || o.userData.einzeln || o.userData.schnee || o.userData.sommer) return;
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      _rel.multiplyMatrices(_inv, o.matrixWorld); geo.applyMatrix4(_rel);
      if (!proMat.has(o.material)) proMat.set(o.material, []);
      proMat.get(o.material).push(geo); weg.push(o);
    });
    if (weg.length < 4){ proMat.forEach(l => l.forEach(x => x.dispose())); return g; }
    for (const o of weg){ o.parent.remove(o); o.geometry.dispose(); }
    for (const [m, geos] of proMat){
      let n = 0; for (const x of geos) n += x.attributes.position.count;
      const p = new Float32Array(n * 3), nr = new Float32Array(n * 3); let k = 0;
      for (const x of geos){ p.set(x.attributes.position.array, k * 3); nr.set(x.attributes.normal.array, k * 3); k += x.attributes.position.count; x.dispose(); }
      const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.BufferAttribute(p, 3)); bg.setAttribute("normal", new THREE.BufferAttribute(nr, 3));
      bg.computeBoundingSphere();
      const mesh = new THREE.Mesh(bg, m); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
    }
    return g;
  }

  /* ---------- Effekte: Gebäude wächst hoch, Staub, Baum kippt, Späne ---------- */
  const effekte = [];
  const ausBack = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  function effekt(dauer, schritt, ende){ effekte.push({t:0, dauer, schritt, ende}); }
  function effekteLaufen(dt){
    for (let k = effekte.length - 1; k >= 0; k--){
      const e = effekte[k]; e.t += dt; const f = Math.min(1, e.t / e.dauer);
      e.schritt(f, dt);
      if (f >= 1){ e.ende?.(); effekte.splice(k, 1); }
    }
  }
  function staub(p, y, farbe = "#d8c49c", n = 9){
    const sps = [];
    for (let k = 0; k < n; k++){
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:rauchTex, color:lin(farbe), transparent:true, depthWrite:false, opacity:.8}));
      const a = k / n * Math.PI * 2 + Math.random() * .5; sp.userData = {dx:Math.cos(a), dz:Math.sin(a), v:.5 + Math.random() * .4};
      sp.position.set(p.x, y + .08, p.z); szene.add(sp); sps.push(sp);
    }
    effekt(.9, f => { const e = 1 - Math.pow(1 - f, 2);
      for (const sp of sps){ const u = sp.userData; sp.position.set(p.x + u.dx * u.v * e * .8, y + .08 + e * .25, p.z + u.dz * u.v * e * .8); sp.scale.setScalar(.25 + e * .55); sp.material.opacity = .8 * (1 - f); } },
      () => sps.forEach(sp => { szene.remove(sp); sp.material.dispose(); }));
  }
  function wachsenLassen(obj, i){
    obj.scale.setScalar(.01);
    effekt(.6, f => { const e = Math.max(.01, ausBack(f)); obj.scale.set(e, Math.max(.01, ausBack(Math.min(1, f * 1.15))), e); }, () => obj.scale.setScalar(1));
    staub(pos(i), hoehe[i] || .34);
  }
  let spanGeo = null; const spaene = [];
  function spaeneWerfen(i, n = 3){
    spanGeo ||= new THREE.BoxGeometry(.05, .016, .03);
    const p = pos(i), y = (hoehe[i] || .4) + .25;
    for (let k = 0; k < n; k++){
      let m = spaene.find(x => !x.visible);
      if (!m){ if (spaene.length > 40) return; m = new THREE.Mesh(spanGeo, mat.schnitt); szene.add(m); spaene.push(m); }
      m.visible = true; m.position.set(p.x + (Math.random() - .5) * .5, y, p.z + (Math.random() - .5) * .5);
      m.userData = {vx:(Math.random() - .5) * 1.2, vy:1 + Math.random() * .9, vz:(Math.random() - .5) * 1.2, rest:.75, boden:y - .25};
    }
  }
  function spaeneLaufen(dt){
    for (const m of spaene){ if (!m.visible) continue; const u = m.userData;
      u.rest -= dt; u.vy -= 4.5 * dt; m.position.x += u.vx * dt; m.position.y = Math.max(u.boden, m.position.y + u.vy * dt); m.position.z += u.vz * dt;
      m.rotation.x += dt * 9; m.rotation.z += dt * 7; if (u.rest <= 0) m.visible = false; }
  }
  function baumFaellt(i){
    const p = pos(i), y = hoehe[i] || .4, g = new THREE.Group(), kipp = new THREE.Group();
    const st = zyl(.06, .08, .3, 6, mat.stamm); st.position.y = .15; kipp.add(st);
    for (let k = 0; k < 3; k++){ const c = new THREE.Mesh(new THREE.ConeGeometry(.36 - k * .07, .5, 7), nadelMat[k]); c.position.y = .45 + k * .26; c.castShadow = true; kipp.add(c); }
    g.add(kipp); g.position.set(p.x, y, p.z); g.rotation.y = Math.random() * Math.PI * 2; szene.add(g);
    spaeneWerfen(i, 6);
    effekt(1.15, f => {
      const k1 = Math.min(1, f / .65); kipp.rotation.z = -Math.PI / 2 * k1 * k1;
      if (f > .65){ const k2 = (f - .65) / .35; kipp.scale.setScalar(1 - k2); }
    }, () => { szene.remove(g); g.traverse(o => o.geometry?.dispose()); staub(p, y, "#cdb98f", 7); });
  }

  /* ---------- Fortschrittsring mit Beil (statt Balken) ---------- */
  let beilTex = null; const ringe = [];
  function ringNeu(){
    if (!beilTex){
      const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
      // Beil: Stiel diagonal durch den Kopf, Klinge als Keil quer zum Stiel, zur Schneide hin breiter (wie 🪓).
      // Vorher sah die Klinge wie ein Pilz aus (Matty, 6.12.2026: «das ist keine Axt»)
      x.translate(-5, 1); x.lineCap = "round"; x.lineJoin = "round";
      x.strokeStyle = "#2a1a08"; x.lineWidth = 10; x.beginPath(); x.moveTo(13, 57); x.lineTo(41, 9); x.stroke();
      x.strokeStyle = "#d9a96a"; x.lineWidth = 5; x.beginPath(); x.moveTo(13, 57); x.lineTo(41, 9); x.stroke();
      x.beginPath(); x.moveTo(41, 13); x.lineTo(53, 6); x.quadraticCurveTo(64, 20, 55, 36); x.lineTo(36, 22); x.closePath();
      x.lineWidth = 4.5; x.strokeStyle = "#2a1a08"; x.stroke(); x.fillStyle = "#cfd8dc"; x.fill();
      x.strokeStyle = "#ffffff"; x.lineWidth = 2.2; x.beginPath(); x.moveTo(55, 11); x.quadraticCurveTo(61, 21, 55, 31); x.stroke();
      beilTex = new THREE.CanvasTexture(c); beilTex.encoding = THREE.sRGBEncoding;
    }
    const g = new THREE.Group();
    const hg = new THREE.Mesh(new THREE.CircleGeometry(.25, 28), mat.balkenHg); g.scale.setScalar(1.4); g.add(hg);
    const bogen = new THREE.Mesh(new THREE.RingGeometry(.19, .25, 28), mat.balken); bogen.position.z = .002; g.add(bogen);
    // Drehpunkt unten am Stiel: das Beil holt aus und schlägt zu
    const dreh = new THREE.Group(); dreh.position.set(-.08, -.11, .004); g.add(dreh);
    const icon = new THREE.Mesh(new THREE.PlaneGeometry(.3, .3), new THREE.MeshBasicMaterial({map:beilTex, transparent:true, depthTest:false})); icon.position.set(.08, .11, 0); dreh.add(icon);
    g.traverse(o => { o.renderOrder = 7; });
    g.userData = {bogen, dreh, schritt:-1};
    szene.add(g);
    return g;
  }
  function ringSetzen(g, anteil){
    const schritt = Math.round(anteil * 28);
    if (schritt === g.userData.schritt) return;
    g.userData.schritt = schritt;
    const b = g.userData.bogen; b.geometry.dispose();
    b.geometry = new THREE.RingGeometry(.19, .25, 28, 1, Math.PI / 2, -Math.max(.001, schritt / 28) * Math.PI * 2);
  }
  // Einbaum: ausgehöhlter Stamm (Rumpf + dunkle Höhlung), längs der z-Achse
  function einbaum(){
    const g = new THREE.Group();
    const rumpf = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 6), mat.holz); rumpf.scale.set(1, .55, 4.2); rumpf.castShadow = true; g.add(rumpf);
    const hoehle = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 5), mat.tuer); hoehle.scale.set(.75, .3, 4.4); hoehle.position.y = .03; g.add(hoehle);
    return g;
  }
  // Bootssteg (zeigt nach +z, wird zum Wasser gedreht): Bretter auf Pfählen, vertäuter Einbaum, Netzgestell, Fischkorb
  function steg(){
    const g = new THREE.Group(), w = -.08;   // Wasserspiegel relativ zum Ufer
    for (let k = 0; k < 8; k++){ const b = box(.36, .03, .12, k % 2 ? mat.holz : mat.holzHell); b.position.set(0, .05, .2 + k * .135); g.add(b); }
    for (const z of [.45, .8, 1.15]) for (const x of [-.16, .16]) pfosten(g, x, z, .34, .025, w - .25);
    pfosten(g, .16, 1.24, .42, .03, w - .2);
    const boot = einbaum(); boot.position.set(.38, w + .02, .95); boot.rotation.y = .08; g.add(boot);
    const paddel = zyl(.01, .01, .34, 4, mat.stamm); paddel.rotation.set(Math.PI / 2, 0, .2); paddel.position.set(.3, w + .07, .9); g.add(paddel);
    const seil = zyl(.006, .006, .26, 4, mat.stoff); seil.rotation.z = Math.PI / 2 - .3; seil.position.set(.27, w + .1, 1.2); g.add(seil);
    for (const x of [-.42, -.1]) pfosten(g, x, -.25, .34, .018);
    const stange = zyl(.012, .012, .36, 4, mat.stamm); stange.rotation.z = Math.PI / 2; stange.position.set(-.26, .33, -.25); g.add(stange);
    const netz = box(.3, .2, .01, mat.stoff); netz.position.set(-.26, .22, -.25); g.add(netz);
    const korb = zyl(.07, .055, .09, 8, mat.holzHell); korb.position.set(.28, .045, .05); g.add(korb);
    for (let k = 0; k < 3; k++){ const f = new THREE.Mesh(new THREE.IcosahedronGeometry(.03, 0), mat.zinn); f.scale.set(.6, .6, 2); f.position.set(.26 + k * .03, .1, .04 + (k % 2) * .03); g.add(f); }

    // Reuse aus Weiden auf den Brettern, Schwimmer am Netz, Seilrolle, Bank am Ufer
    const reuse = new THREE.Mesh(new THREE.ConeGeometry(.06, .2, 8, 1, true), mat.holzHell); reuse.rotation.z = Math.PI / 2; reuse.position.set(-.06, .12, .55); g.add(reuse);
    for (const x of [-.12, -.04]){ const ring = new THREE.Mesh(new THREE.TorusGeometry(.045 - (x + .12) * .2, .005, 3, 10), mat.holz); ring.rotation.y = Math.PI / 2; ring.position.set(x, .12, .55); g.add(ring); }
    for (let k = 0; k < 4; k++){ const sw = new THREE.Mesh(new THREE.SphereGeometry(.016, 6, 4), mat.rot); sw.position.set(-.38 + k * .08, .315, -.245); g.add(sw); }
    const rolle = new THREE.Mesh(new THREE.TorusGeometry(.035, .012, 4, 10), mat.stoff); rolle.rotation.x = Math.PI / 2; rolle.position.set(.1, .08, .4); g.add(rolle);
    const bank = box(.2, .02, .05, mat.holz); bank.position.set(.1, .09, -.25); g.add(bank);
    for (const x of [-.08, .08]){ const b = box(.02, .08, .04, mat.stamm); b.position.set(.1 + x, .04, -.25); g.add(b); }
    return g;
  }
  /* ---------- Dorf heute (Besuch «heute»): gleiche Orte, heutige Gebäude ---------- */
  function fensterReihe(g, xs, y, z, breite = .07, hoehe2 = .09){
    for (const x of xs){ const f = box(breite, hoehe2, .012, mat.fenster); f.position.set(x, y, z); g.add(f);
      for (const s2 of [-1, 1]){ const l = box(.025, hoehe2, .01, mat.laden); l.position.set(x + s2 * (breite / 2 + .016), y, z); g.add(l); } }
  }
  function haus(){
    const g = new THREE.Group();
    const sockel = box(.6, .06, .52, mat.stein); sockel.position.y = .03; g.add(sockel);
    const w = box(.56, .36, .48, mat.putz); w.position.y = .24; g.add(w);
    for (const z of [-.24, .24]){ const gw = dach(.56, .26, .02, mat.putz); gw.position.set(0, .42, z); g.add(gw); }
    const d = strohdach(.72, .62, .28, mat.ziegel, mat.ziegelDunkel); d.position.y = .42; g.add(d);
    const kamin = box(.06, .16, .06, mat.ziegelDunkel); kamin.position.set(.14, .62, -.08); g.add(kamin);
    fensterReihe(g, [-.16, .16], .3, .245); fensterReihe(g, [0], .5, .245, .06, .07);
    const tuer = box(.1, .18, .015, mat.holz); tuer.position.set(0, .15, .247); g.add(tuer);
    for (const x of [-.24, .24]){ const kiste = box(.08, .04, .04, mat.holz); kiste.position.set(x * .66, .23, .27); g.add(kiste);
      for (let k = 0; k < 3; k++){ const bl = new THREE.Mesh(new THREE.SphereGeometry(.014, 5, 4), k % 2 ? mat.rot : mat.blume); bl.position.set(x * .66 - .025 + k * .025, .26, .27); g.add(bl); } }
    g.userData.rauch = .78;
    return g;
  }
  function kirche(){
    const g = new THREE.Group();
    const schiff = box(.4, .34, .66, mat.putz); schiff.position.set(0, .17, -.06); g.add(schiff);
    for (const z of [-.39, .27]){ const gw = dach(.4, .24, .02, mat.putz); gw.position.set(0, .34, z); g.add(gw); }
    const d = strohdach(.52, .74, .26, mat.ziegel, mat.ziegelDunkel); d.position.set(0, .34, -.06); g.add(d);
    const turm = box(.2, .74, .2, mat.putz); turm.position.set(0, .37, .36); g.add(turm);
    const spitze = new THREE.Mesh(new THREE.ConeGeometry(.16, .34, 4), mat.kupferdach); spitze.rotation.y = Math.PI / 4; spitze.position.set(0, .91, .36); spitze.castShadow = true; g.add(spitze);
    const kreuzS = box(.012, .1, .012, mat.ernte); kreuzS.position.set(0, 1.12, .36); g.add(kreuzS);
    const kreuzQ = box(.06, .012, .012, mat.ernte); kreuzQ.position.set(0, 1.14, .36); g.add(kreuzQ);
    const uhr = new THREE.Mesh(new THREE.CircleGeometry(.05, 14), mat.stoff); uhr.position.set(0, .6, .461); g.add(uhr);
    const zeiger = box(.006, .04, .004, mat.kopf); zeiger.position.set(0, .615, .464); g.add(zeiger);
    const schall = box(.07, .09, .01, mat.fenster); schall.position.set(0, .48, .461); g.add(schall);
    const tor = box(.09, .16, .015, mat.holz); tor.position.set(0, .08, .466); g.add(tor);
    for (const z of [-.3, -.1, .1]){ for (const x of [-.201, .201]){ const f = box(.012, .14, .07, mat.fenster); f.position.set(x, .2, z); g.add(f); } }

    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 8; k++){
      const q = box(.035, .04, .035, mat.steinHell); q.position.set(sx * .087, .04 + k * .09, .36 + sz * .087); g.add(q); }
    for (const [x, z, ry] of [[.101, .36, Math.PI / 2], [-.101, .36, -Math.PI / 2]]){ const sl = box(.07, .09, .01, mat.fenster); sl.position.set(x, .48, z); sl.rotation.y = ry; g.add(sl);
      const u = new THREE.Mesh(new THREE.CircleGeometry(.045, 14), mat.stoff); u.position.set(x * 1.01, .6, z); u.rotation.y = ry; g.add(u); }
    const vd = box(.16, .012, .08, mat.ziegelDunkel); vd.position.set(0, .18, .49); vd.rotation.x = .3; g.add(vd);
    for (const z of [-.3, -.1, .1]) for (const x of [-.203, .203]){ const bogen = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .012, 8, 1, false, 0, Math.PI), mat.fenster); bogen.rotation.set(0, 0, Math.PI / 2 * Math.sign(x)); bogen.rotation.x = Math.PI / 2; bogen.position.set(x, .27, z); g.add(bogen); }
    // Friedhofsmauer mit Tor vorne, Grabkreuze links, Linde rechts vorne
    const mauer = [[-.42, -.04, .025, .78], [.42, -.04, .025, .78], [-.27, .35, .3, .025], [.27, .35, .3, .025]];
    for (const [x, z, w, t] of mauer){ const m = box(w, .07, t, mat.steinHell); m.position.set(x, .035, z); m.castShadow = true; g.add(m);
      const deck = box(w + .01, .015, t + .01, mat.stein); deck.position.set(x, .075, z); g.add(deck); }
    for (const x of [-.12, .12]){ const pf = box(.04, .11, .04, mat.stein); pf.position.set(x, .055, .35); g.add(pf); }
    for (const [x, z] of [[-.32, -.28], [-.32, -.12], [-.32, .04], [-.26, -.2], [-.26, -.04]]){
      const s1 = box(.01, .07, .01, mat.kopf); s1.position.set(x, .035, z); g.add(s1);
      const s2 = box(.035, .01, .01, mat.kopf); s2.position.set(x, .055, z); g.add(s2);
      const hg = box(.04, .012, .07, mat.busch); hg.position.set(x, .006, z + .045); g.add(hg); }
    const st = zyl(.022, .03, .2, 6, mat.stamm); st.position.set(.3, .1, .18); g.add(st);
    for (const [dx, dy, dz, rr] of [[0, .27, 0, .11], [.05, .22, .04, .08], [-.04, .23, -.03, .085]]){ const k = new THREE.Mesh(new THREE.IcosahedronGeometry(rr, 0), laubMat); k.position.set(.3 + dx, dy, .18 + dz); k.castShadow = true; g.add(k); }
    return g;
  }
  // Schweizer Dorfbrunnen: langer Steintrog, Brunnenstock mit zwei Röhren, Wasserstrahl, Blumen am Trog, Bank daneben
  function dorfbrunnen(){
    const g = new THREE.Group();
    const trog = box(.5, .14, .24, mat.steinHell); trog.position.set(0, .07, .02); g.add(trog);
    const innen = box(.44, .02, .18, mat.wasser); innen.position.set(0, .135, .02); innen.userData.einzeln = true; innen.castShadow = false; g.add(innen);
    const rand = box(.52, .025, .26, mat.stein); rand.position.set(0, .15, .02); rand.material = mat.stein; g.add(rand);
    const loch = box(.46, .03, .2, mat.wasser); loch.position.set(0, .152, .02); loch.userData.einzeln = true; loch.castShadow = false; g.add(loch);
    // Brunnenstock: Säule auf dem Trogende mit Kapitell und Kugel, zwei Messingröhren
    const stock = box(.1, .36, .1, mat.steinHell); stock.position.set(-.2, .3, -.12); g.add(stock);
    const kap = box(.13, .04, .13, mat.stein); kap.position.set(-.2, .5, -.12); g.add(kap);
    const kugel = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), mat.steinHell); kugel.position.set(-.2, .56, -.12); kugel.castShadow = true; g.add(kugel);
    for (const x of [-.22, -.18]){ const rohr = zyl(.009, .009, .1, 6, mat.kupfer); rohr.rotation.x = Math.PI / 2 - .2; rohr.position.set(x, .32, -.04); g.add(rohr);
      const strahl = zyl(.006, .004, .14, 5, mat.wasser); strahl.position.set(x, .23, .02); strahl.userData.einzeln = true; strahl.castShadow = false; g.add(strahl); }
    // Blumen in Kästen auf dem Trogrand
    for (let k = 0; k < 6; k++){ const bl = new THREE.Mesh(new THREE.SphereGeometry(.024, 6, 4), k % 2 ? mat.blumeRot : mat.blume); bl.position.set(.08 + k * .028, .19, .13); g.add(bl); }
    const kasten = box(.18, .03, .04, mat.holz); kasten.position.set(.15, .17, .13); g.add(kasten);
    // Bank
    const bank = box(.28, .03, .08, mat.holz); bank.position.set(.3, .1, -.2); bank.rotation.y = -.4; g.add(bank);
    for (const x of [-.1, .1]){ const b = box(.02, .1, .06, mat.stahl); b.position.set(.3 + x * Math.cos(.4), .05, -.2 + x * Math.sin(.4)); b.rotation.y = -.4; g.add(b); }
    return g;
  }

  function scheune(){
    const g = new THREE.Group();
    const sockel = box(.74, .1, .58, mat.stein); sockel.position.y = .05; g.add(sockel);
    const w = box(.7, .34, .54, mat.holz); w.position.y = .27; g.add(w);
    for (let k = 0; k < 7; k++){ const brett = box(.012, .34, .545, mat.stamm); brett.position.set(-.33 + k * .11, .27, 0); g.add(brett); }
    for (const z of [-.27, .27]){ const gw = dach(.7, .3, .02, mat.holz); gw.position.set(0, .44, z); g.add(gw); }
    const d = strohdach(.88, .68, .32, mat.ziegel, mat.ziegelDunkel); d.position.y = .44; g.add(d);
    const tor = box(.24, .26, .015, mat.tuer); tor.position.set(0, .23, .277); g.add(tor);
    for (const x of [-.06, .06]){ const l = box(.11, .26, .01, mat.holzHell); l.position.set(x, .23, .286); g.add(l); }
    for (const [x, z] of [[.48, .24], [.48, .02]]){ const ballen = zyl(.09, .09, .12, 10, mat.ernte); ballen.rotation.x = Math.PI / 2; ballen.position.set(x, .09, z); g.add(ballen); }
    return g;
  }
  // Bergbau-Museum: Fels mit Stolleneingang (Holzverbau), Schienen mit Lore voller Erz, Fördergerüst mit Seilrad
  // als Wahrzeichen (dreht sich langsam), Museumsbau mit Satteldach, Glasfront und Schild, Infotafel, Fahne
  function museum(){
    const g = new THREE.Group();
    const wand = fels(.26, .42, .5, 7, 5, mat.fels); wand.position.set(-.26, .22, -.34); g.add(wand);
    const loch = box(.13, .17, .04, mat.tuer); loch.position.set(-.24, .085, -.13); g.add(loch);
    for (const x of [-.315, -.165]){ const p2 = box(.03, .2, .03, mat.holz); p2.position.set(x, .1, -.11); g.add(p2); }
    const kappe = box(.21, .035, .045, mat.holz); kappe.position.set(-.24, .205, -.11); g.add(kappe);
    const tafelS = box(.1, .03, .006, mat.ernte); tafelS.position.set(-.24, .205, -.085); g.add(tafelS);
    // Schienen mit Schwellen und Lore
    for (let k = 0; k < 6; k++){ const sw = box(.11, .01, .03, mat.holz); sw.position.set(-.24, .005, -.08 + k * .09); g.add(sw); }
    for (const x of [-.27, -.21]){ const sch = box(.012, .012, .56, mat.stahl); sch.position.set(x, .014, .15); g.add(sch); }
    const lore = new THREE.Group(); lore.position.set(-.24, 0, .27);
    const kasten = box(.1, .07, .13, mat.stahl); kasten.position.y = .075; lore.add(kasten);
    const kranz = box(.112, .012, .142, mat.kohleKalt); kranz.position.y = .112; lore.add(kranz);
    for (const x of [-.055, .055]) for (const z of [-.04, .04]){ const r2 = zyl(.022, .022, .012, 8, mat.kohleKalt); r2.rotation.z = Math.PI / 2; r2.position.set(x, .025, z); lore.add(r2); }
    for (let k = 0; k < 5; k++){ const e = new THREE.Mesh(new THREE.OctahedronGeometry(.026, 0), mat.erz); e.position.set(-.03 + (k % 3) * .03, .125, -.03 + Math.floor(k / 3) * .05); lore.add(e); }
    g.add(lore);
    // Fördergerüst mit Seilrad
    const FX = .36, FZ = -.3;
    for (const z of [FZ - .06, FZ + .06]) for (const s2 of [-1, 1]){ const bein = box(.022, .58, .022, mat.holz); bein.position.set(FX + s2 * .06, .28, z); bein.rotation.z = -s2 * .14; g.add(bein); }
    for (const y of [.18, .36]) for (const z of [FZ - .06, FZ + .06]){ const q = box(.16 - y * .2, .015, .015, mat.holz); q.position.set(FX, y, z); g.add(q); }
    const rad = new THREE.Group(); rad.position.set(FX, .6, FZ);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.075, .011, 4, 16), mat.kohleKalt); ring.userData.einzeln = true; rad.add(ring);
    for (let k = 0; k < 3; k++){ const sp = box(.01, .15, .01, mat.kohleKalt); sp.rotation.z = k / 3 * Math.PI; sp.userData.einzeln = true; rad.add(sp); }
    g.add(rad); g.userData.rad = rad; g.userData.dampf = true;
    const seil = zyl(.003, .003, .62, 3, mat.kopf); seil.position.set(FX + .07, .3, FZ); g.add(seil);
    // Museumsbau
    const MX = .14, MZ = .06;
    const sockel = box(.42, .03, .3, mat.steinHell); sockel.position.set(MX, .015, MZ); g.add(sockel);
    const bau = box(.4, .24, .28, mat.putz); bau.position.set(MX, .15, MZ); bau.castShadow = true; g.add(bau);
    const d = dach(.36, .12, .48, mat.ziegelDunkel); d.rotation.y = Math.PI / 2; d.position.set(MX, .27, MZ); g.add(d);
    const glas = box(.28, .14, .01, mat.fenster); glas.position.set(MX, .12, MZ + .141); g.add(glas);
    for (const x of [-.07, 0, .07]){ const sp = box(.008, .14, .012, mat.steinHell); sp.position.set(MX + x, .12, MZ + .143); g.add(sp); }
    const schild = box(.26, .045, .01, mat.kupfer); schild.position.set(MX, .23, MZ + .143); g.add(schild);
    for (let k = 0; k < 6; k++){ const bu = box(.025, .018, .004, mat.stoff); bu.position.set(MX - .1 + k * .04, .23, MZ + .149); g.add(bu); }
    // Infotafel, Bank, Fahne
    const pf = zyl(.008, .008, .14, 4, mat.stahl); pf.position.set(.0, .07, .36); g.add(pf);
    const tafel = box(.12, .08, .01, mat.laden); tafel.position.set(.0, .16, .36); tafel.rotation.x = -.35; g.add(tafel);
    const bank = box(.14, .015, .04, mat.holz); bank.position.set(.3, .06, .3); g.add(bank);
    for (const x of [-.05, .05]){ const b = box(.012, .05, .035, mat.stahl); b.position.set(.3 + x, .03, .3); g.add(b); }
    const mast = zyl(.007, .009, .48, 5, mat.stahl); mast.position.set(.44, .24, .14); g.add(mast);
    const fahne = box(.12, .08, .006, mat.fahne ||= M("#d2483f")); fahne.position.set(.38, .43, .14); g.add(fahne);
    return g;
  }

  // UNESCO-Welterbe Pfahlbauten: Seeufer mit flachem Wasser, zwei rekonstruierte Pfahlhütten auf einer Plattform,
  // Steg zum Ufer, viele alte Pfahlstümpfe im Wasser, Einbaum, Schilf, Infotafel am Ufer
  function unesco(){
    const g = new THREE.Group(), r = zufall(33);
    const see = box(.92, .012, .56, mat.wasser); see.position.set(0, .006, .1); see.userData.einzeln = true; see.castShadow = false; g.add(see);
    const ufer = box(.92, .018, .06, mat.sand); ufer.position.set(0, .009, -.2); g.add(ufer);
    const platt = box(.6, .025, .3, mat.holz); platt.position.set(-.04, .13, .06); platt.castShadow = true; g.add(platt);
    for (let k = 0; k < 8; k++){ const l = box(.6, .004, .006, mat.holzHell); l.position.set(-.04, .144, -.08 + k * .04); g.add(l); }
    for (const x of [-.32, -.14, .06, .24]) for (const z of [-.06, .18]) pfosten(g, x, z, .14, .016);
    const h1 = huette(false, false); h1.scale.setScalar(.5); h1.position.set(-.18, .14, .06); g.add(h1);
    const h2 = huette(false, false); h2.scale.setScalar(.42); h2.position.set(.13, .14, .08); h2.rotation.y = .3; g.add(h2);
    // Steg zum Ufer
    for (let k = 0; k < 4; k++){ const b = box(.1, .015, .05, k % 2 ? mat.holz : mat.holzHell); b.position.set(-.04, .1 - k * .02, -.12 - k * .045); b.rotation.x = .35; g.add(b); }
    // alte Pfahlstümpfe im Wasser (das eigentliche Welterbe liegt unter Wasser)
    for (let k = 0; k < 16; k++){ const p2 = zyl(.012, .014, .03 + r() * .05, 5, mat.verkohlt); p2.position.set(-.4 + r() * .8, .02, .26 + r() * .1); g.add(p2); }
    // Einbaum und Schilf
    const boot = einbaum(); boot.scale.setScalar(.8); boot.position.set(.34, .02, .3); boot.rotation.y = 1.2; g.add(boot);
    for (let k = 0; k < 10; k++){ const h3 = zyl(.004, .006, .12 + r() * .08, 3, mat.schilf); h3.position.set(.36 + r() * .1, .07, -.1 + r() * .16); h3.rotation.z = (r() - .5) * .3; g.add(h3); }
    // Infotafel am Ufer
    for (const x of [-.36, -.2]) pfosten(g, x, -.32, .2, .012);
    const tafel = box(.22, .13, .015, mat.fenster); tafel.position.set(-.28, .22, -.31); tafel.rotation.x = -.2; g.add(tafel);
    const rand2 = box(.23, .02, .02, mat.stoff); rand2.position.set(-.28, .29, -.3); g.add(rand2);
    return g;
  }

  // Nachbardorf: zwei kleine Hütten, ein Zaun, eine rote Fahne
  function nachbar(){
    const g = new THREE.Group();
    for (const [x, z, r] of [[-.2, -.12, .3], [.2, .14, -.4]]){ const h = huette(false, false); h.scale.setScalar(.62); h.position.set(x, 0, z); h.rotation.y = r; g.add(h); }
    for (let k = 0; k < 5; k++) pfosten(g, -.34 + k * .17, .4, .12, .012);
    const latte = box(.7, .02, .02, mat.holz); latte.position.set(0, .09, .4); g.add(latte);
    pfosten(g, .38, -.3, .5, .012);
    const fahne = box(.16, .1, .01, mat.fahne ||= M("#d2483f")); fahne.position.set(.46, .44, -.3); g.add(fahne);
    return g;
  }

  /* ---------- Kartenbilder für die Firma (Gegenwart): gekaufte Orte als kleine 3D-Gebäude ----------
     Nur zum Aufnehmen mit scripts/karten-gebaeude.mjs (galerie("karte:…")); im Spiel stehen fertige Bilder. */
  const km = {};
  function kartenMat(){
    if (km.ok) return km;
    Object.assign(km, {ok:true, erde:M("#b57d4c"), erdeDunkel:M("#8c5a35"), erdeHell:M("#cf9a63"), gelb:M("#f2b632"), gelbDunkel:M("#c98d16"),
      salz:M("#f3f0e8"), salzRand:M("#d9d3c4"), b1:M("#3fc1c9"), b2:M("#8bdccf"), b3:M("#2b97b0"), b4:M("#c6ecd9"),
      quarz:M("#eef1f3"), quarzDunkel:M("#c4cbd1"), asphalt:M("#7f8589"), beton:M("#d5d6d2"), weiss:M("#f6f7f5"),
      teal:M("#5b8f7a"), tealDunkel:M("#3f6d5b"), orange:M("#d9772f"), glas:M("#5fa8d3", {roughness:.25}), gruen:M("#79a44a"), rauch:M("#f4f4f2"), gras:M("#8db35a"), seite:M("#7a5a3a"), weg:M("#9b968c"), erz:M("#7a5c3e"),
      kupferWand:M("#9a6a45"), sand:M("#e3cf9c"), vulkan:M("#8f6a55"), schotter:M("#cfc6b4"), fels:M("#8f877b"), turm:M("#cf4a3a"), solar:M("#24476b", {roughness:.3})});
    km.innen = km.erdeDunkel.clone(); km.innen.side = THREE.DoubleSide; km.kupferWand.side = THREE.DoubleSide;
    return km;
  }
  // Runder Sockel mit Grasrand und Bäumchen, damit jedes Bild auf der Karte wie ein kleines Stück Land aussieht
  function kSockel(g, oben, rand, innen = .76){
    const k = kartenMat();
    const s1 = zyl(.92, .96, .1, 28, k.seite); s1.position.y = -.05; g.add(s1);
    const ring = new THREE.Mesh(new THREE.RingGeometry(innen, .92, 28), rand || k.gras); ring.rotation.x = -Math.PI / 2; ring.position.y = .002; ring.receiveShadow = true; g.add(ring);
    if (oben){ const s2 = new THREE.Mesh(new THREE.CircleGeometry(innen, 28), oben); s2.rotation.x = -Math.PI / 2; s2.position.y = .001; s2.receiveShadow = true; g.add(s2); }
  }
  function baeumchen(g, liste){
    const k = kartenMat();
    for (const [x, z, sc = 1, tanne] of liste){
      const st = zyl(.018 * sc, .024 * sc, .08 * sc, 5, mat.stamm); st.position.set(x, .04 * sc, z); g.add(st);
      const kr = tanne ? new THREE.Mesh(new THREE.ConeGeometry(.08 * sc, .22 * sc, 6), mat.tanne) : new THREE.Mesh(new THREE.IcosahedronGeometry(.085 * sc, 0), k.gruen);
      kr.position.set(x, (tanne ? .17 : .15) * sc, z); kr.castShadow = true; g.add(kr); }
  }
  function bagger(farbe){
    const k = kartenMat(), g = new THREE.Group(), f = farbe || k.gelb;
    for (const z of [-.08, .08]){ const kette = box(.28, .06, .06, mat.kohleKalt); kette.position.set(0, .03, z); g.add(kette); }
    const dreh = box(.22, .08, .2, f); dreh.position.set(-.02, .1, 0); dreh.castShadow = true; g.add(dreh);
    const kabine = box(.09, .1, .09, f); kabine.position.set(.05, .19, -.05); g.add(kabine);
    const fenster = box(.092, .045, .07, mat.fenster); fenster.position.set(.06, .21, -.05); g.add(fenster);
    const arm = box(.28, .04, .04, k.gelbDunkel); arm.position.set(.2, .23, .05); arm.rotation.z = .55; g.add(arm);
    const stiel = box(.035, .18, .035, k.gelbDunkel); stiel.position.set(.35, .22, .05); stiel.rotation.z = -.3; g.add(stiel);
    const schaufel = box(.09, .06, .09, mat.stahl); schaufel.position.set(.39, .12, .05); g.add(schaufel);
    return g;
  }
  function laster(farbe, ladung){
    const k = kartenMat(), g = new THREE.Group(), f = farbe || k.gelb;
    const rahmen = box(.34, .03, .14, mat.kohleKalt); rahmen.position.set(0, .06, 0); g.add(rahmen);
    const mulde = box(.22, .09, .15, f); mulde.position.set(-.05, .12, 0); mulde.castShadow = true; g.add(mulde);
    if (ladung){ const l = new THREE.Mesh(new THREE.ConeGeometry(.08, .06, 6), ladung); l.position.set(-.05, .19, 0); g.add(l); }
    const kab = box(.09, .11, .14, f); kab.position.set(.12, .12, 0); g.add(kab);
    const fe = box(.02, .045, .11, mat.fenster); fe.position.set(.166, .15, 0); g.add(fe);
    for (const x of [-.11, .01, .12]) for (const z of [-.075, .075]){ const r = zyl(.038, .038, .028, 10, mat.kohleKalt); r.rotation.x = Math.PI / 2; r.position.set(x, .038, z); g.add(r); }
    return g;
  }
  const KARTE = {
    // Tagebau: Grube mit Stufen und Fahrstrasse, Bagger unten, Laster, Brecher mit Förderband und Erzhalde am Rand
    tagebau(st = 0){
      const k = kartenMat(), g = new THREE.Group();
      const seite = new THREE.Mesh(new THREE.CylinderGeometry(.92, .96, .4, 28, 1, true), k.seite); seite.position.y = -.2; g.add(seite);
      const unten = new THREE.Mesh(new THREE.CircleGeometry(.96, 28), k.seite); unten.rotation.x = Math.PI / 2; unten.position.y = -.4; g.add(unten);
      const gras = new THREE.Mesh(new THREE.RingGeometry(.8, .92, 28), k.gras); gras.rotation.x = -Math.PI / 2; gras.position.y = .002; g.add(gras);
      const radien = [.8, .62, .46, .3], h = [0, -.1, -.2, -.3];
      for (let i = 0; i < 3; i++){
        const ring = new THREE.Mesh(new THREE.RingGeometry(radien[i + 1], radien[i], 28), i % 2 ? k.erde : k.erdeHell); ring.rotation.x = -Math.PI / 2; ring.position.y = h[i] + .001; ring.receiveShadow = true; g.add(ring);
        const wand = new THREE.Mesh(new THREE.CylinderGeometry(radien[i + 1], radien[i + 1], .1, 28, 1, true), i === 1 ? k.kupferWand : k.innen); wand.position.y = h[i] - .05; g.add(wand);
        // Fahrstrasse: grauer Bogen auf jeder Stufe
        const weg = new THREE.Mesh(new THREE.RingGeometry(radien[i + 1] + .03, radien[i + 1] + .09, 20, 1, .4 + i * 1.6, 2.2), k.weg); weg.rotation.x = -Math.PI / 2; weg.position.y = h[i] + .004; g.add(weg); }
      const boden = new THREE.Mesh(new THREE.CircleGeometry(.3, 20), k.erdeDunkel); boden.rotation.x = -Math.PI / 2; boden.position.y = -.299; g.add(boden);
      const pfuetze = new THREE.Mesh(new THREE.CircleGeometry(.09, 12), mat.wasser); pfuetze.rotation.x = -Math.PI / 2; pfuetze.position.set(-.13, -.297, .1); g.add(pfuetze);
      const b = bagger(); b.scale.setScalar(.75); b.position.set(.04, -.3, -.06); b.rotation.y = .6; g.add(b);
      const l1 = laster(null, k.erz); l1.scale.setScalar(.7); l1.position.set(-.38, -.2, .2); l1.rotation.y = 1.1; g.add(l1);
      const l2 = laster(null, k.erz); l2.scale.setScalar(.7); l2.position.set(.45, -.1, .32); l2.rotation.y = -.6; g.add(l2);
      // Brecher mit Förderband zur Erzhalde
      const brecher = box(.2, .2, .18, k.beton); brecher.position.set(-.5, .1, -.6); brecher.castShadow = true; g.add(brecher);
      const bd = box(.22, .03, .2, k.gelbDunkel); bd.position.set(-.5, .215, -.6); g.add(bd);
      const band = box(.42, .03, .05, mat.kohleKalt); band.position.set(-.24, .2, -.75); band.rotation.set(0, -.3, .35); g.add(band);
      const halde = new THREE.Mesh(new THREE.ConeGeometry(.16, .2, 9), k.erz); halde.position.set(-.04, .1, -.82); halde.castShadow = true; g.add(halde);
      baeumchen(g, [...(st < 2 ? [[.72, -.4, .9, 1]] : []), [.62, .58, 1], [-.84, .2, .8, 1], [.2, .84, .8]]);
      g.userData.hoch = 1;
      if (st >= 1){   // ausgebaut: zweiter Bagger auf der Stufe, mehr Laster, grössere Halde
        const b2 = bagger(); b2.scale.setScalar(.7); b2.position.set(.36, -.1, -.4); b2.rotation.y = 2.4; g.add(b2);
        const l3 = laster(null, k.erz); l3.scale.setScalar(.7); l3.position.set(-.7, 0, -.1); l3.rotation.y = 1.6; g.add(l3);
        const h2 = new THREE.Mesh(new THREE.ConeGeometry(.14, .17, 9), k.erz); h2.position.set(.28, .085, -.84); h2.castShadow = true; g.add(h2); }
      if (st >= 2){   // gross: Aufbereitungsanlage mit Silo und langem Band aus der Grube
        const anl = box(.3, .32, .22, k.beton); anl.position.set(.62, .16, -.58); anl.rotation.y = -.6; anl.castShadow = true; g.add(anl);
        const ad = box(.32, .03, .24, k.gelbDunkel); ad.position.set(.62, .335, -.58); ad.rotation.y = -.6; g.add(ad);
        const silo = zyl(.08, .08, .5, 12, k.weiss); silo.position.set(.78, .25, -.36); silo.castShadow = true; g.add(silo);
        const band2 = box(.55, .03, .05, mat.kohleKalt); band2.position.set(.42, .05, -.3); band2.rotation.set(0, .9, .32); g.add(band2); }
      return g;
    },
    // Salzsee in der Atacama: Vulkan dahinter, Verdunstungsbecken in Türkis, Leitung zur Anlage mit Tanks
    salzsee(st = 0){
      const k = kartenMat(), g = new THREE.Group(); kSockel(g, k.salz, k.sand);
      for (const [x, z, r, h] of [[-.42, -.62, .42, .62], [.22, -.7, .3, .42]]){
        const berg = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), k.vulkan); berg.position.set(x, h / 2, z); berg.castShadow = true; g.add(berg);
        const kappe = new THREE.Mesh(new THREE.ConeGeometry(r * .32, h * .32, 9), k.weiss); kappe.position.set(x, h * .85, z); g.add(kappe); }
      const farben = [k.b1, k.b2, k.b3, k.b4, k.b2, k.b1];
      for (let i = 0; i < 6; i++){ const x = -.4 + (i % 3) * .34, z = -.1 + Math.floor(i / 3) * .32;
        const damm = box(.32, .04, .29, k.salzRand); damm.position.set(x, .02, z); g.add(damm);
        const becken = box(.27, .012, .24, farben[i]); becken.position.set(x, .042, z); becken.userData.einzeln = true; g.add(becken); }
      const weg = box(1.2, .006, .08, k.weg); weg.position.set(0, .004, .46); g.add(weg);
      const halle = box(.22, .14, .16, k.weiss); halle.position.set(.48, .07, .18); halle.castShadow = true; g.add(halle);
      const hd = dach(.18, .05, .26, k.quarzDunkel); hd.rotation.y = Math.PI / 2; hd.position.set(.48, .14, .18); g.add(hd);
      for (const z of [-.06, .06]){ const t = zyl(.06, .06, .16, 12, k.weiss); t.position.set(.6, .08, -.12 + z * 1.6); t.castShadow = true; g.add(t);
        const b2 = zyl(.062, .062, .02, 12, k.b3); b2.position.set(.6, .12, -.12 + z * 1.6); g.add(b2); }
      const rohr = zyl(.014, .014, .62, 6, mat.stahl); rohr.rotation.z = Math.PI / 2; rohr.position.set(.05, .05, .06); g.add(rohr);
      const l = laster(k.weiss); l.scale.setScalar(.6); l.position.set(-.2, 0, .46); g.add(l);
      g.userData.hoch = 1;
      if (st >= 1){   // ausgebaut: mehr Tanks, Haufen Lithiumkarbonat
        for (const [x, z] of [[.42, .42], [.56, .38]]){ const t = zyl(.06, .06, .18, 12, k.weiss); t.position.set(x, .09, z); t.castShadow = true; g.add(t);
          const b2 = zyl(.062, .062, .02, 12, k.b3); b2.position.set(x, .14, z); g.add(b2); }
        const haufen = new THREE.Mesh(new THREE.ConeGeometry(.16, .16, 9), k.weiss); haufen.position.set(-.6, .08, .5); haufen.castShadow = true; g.add(haufen); }
      if (st >= 2){   // gross: Verdampferturm mit Dampf, zweite Halle
        const turm = zyl(.07, .09, .62, 12, k.quarzDunkel); turm.position.set(.12, .31, .62); turm.castShadow = true; g.add(turm);
        for (const [dx, dy, r] of [[0, .68, .07], [.05, .78, .09]]){ const w = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), k.rauch); w.position.set(.12 + dx, dy, .62); g.add(w); }
        const h2 = box(.24, .16, .16, k.weiss); h2.position.set(-.18, .08, .66); h2.castShadow = true; g.add(h2);
        const hd2 = dach(.18, .05, .28, k.b3); hd2.rotation.y = Math.PI / 2; hd2.position.set(-.18, .16, .66); g.add(hd2); }
      return g;
    },
    // Quarz-Steinbruch im Hang: grüner Hügel, in den Stufen mit hellen Quarzwänden geschnitten sind; Felsbrocken an den
    // Kanten, Bagger, Laster, Brecher mit Band, Quarzsand-Haufen
    steinbruch(st = 0){
      const k = kartenMat(), g = new THREE.Group(), r = zufall(19); kSockel(g, k.schotter);
      // Hügel links und rechts (der Bruch ist hineingeschnitten)
      for (const [x, z, sx, sy] of [[-.62, -.42, .42, .62], [.58, -.44, .4, .5], [0, -.78, .7, .5]]){
        const h = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), k.gras); h.scale.set(sx, sy, .38); h.position.set(x, 0, z); h.castShadow = true; g.add(h); }
      for (let i = 0; i < 3; i++){
        const w = .86 - i * .16, d = .3, z = -.26 - i * .14, y = .1 + i * .2;
        const st = box(w, .2, d, k.fels); st.position.set(-.02, y, z); st.castShadow = true; g.add(st);
        const front = box(w - .06, .17, .01, k.quarz); front.position.set(-.02, y, z + d / 2 + .005); g.add(front);
        for (let j = 0; j < 5; j++){ const riss = box(.008, .14 - (j % 2) * .05, .012, k.quarzDunkel); riss.position.set(-.02 - w / 2 + (j + .8) * w / 5.6, y + (j % 2) * .02, z + d / 2 + .008); g.add(riss); }
        for (const sx of [-1, 1]) for (let j = 0; j < 2; j++){ const br = new THREE.Mesh(new THREE.DodecahedronGeometry(.07 + r() * .04, 0), k.fels); br.position.set(-.02 + sx * (w / 2 + .02), y + .02 + j * .06, z - .05 + j * .08); br.rotation.set(r() * 3, r() * 3, 0); br.castShadow = true; g.add(br); } }
      baeumchen(g, [[-.62, -.5, .9, 1], [-.45, -.7, .8, 1], [.55, -.56, .9, 1], [.12, -.86, .8, 1]].map(([x, z, s2, t]) => [x, z, s2, t]));
      { const n = 8; const t = g.children.slice(-n); t.forEach((o, i) => { o.position.y += [.5, .5, .42, .42, .42, .42, .36, .36][i]; }); }
      for (const [x, z, sc] of [[.42, .06, 1], [.52, .16, .8], [-.48, .16, .9]]){ const bl = box(.12 * sc, .09 * sc, .1 * sc, k.quarz); bl.position.set(x, .045 * sc, z); bl.rotation.y = x * 3; bl.castShadow = true; g.add(bl); }
      const b = bagger(); b.scale.setScalar(.7); b.position.set(-.18, 0, .14); b.rotation.y = -.5; g.add(b);
      const l = laster(null, k.quarz); l.scale.setScalar(.65); l.position.set(.12, 0, .5); l.rotation.y = .2; g.add(l);
      const brecher = box(.16, .16, .14, k.beton); brecher.position.set(.52, .08, .42); brecher.castShadow = true; g.add(brecher);
      const band = box(.3, .025, .045, mat.kohleKalt); band.position.set(.32, .14, .62); band.rotation.set(0, .5, -.4); g.add(band);
      const sand = new THREE.Mesh(new THREE.ConeGeometry(.13, .15, 9), k.weiss); sand.position.set(.18, .075, .7); sand.castShadow = true; g.add(sand);
      if (st >= 1){   // ausgebaut: zweiter Bagger auf der ersten Stufe, zweiter Laster
        const b2 = bagger(); b2.scale.setScalar(.55); b2.position.set(.25, .2, -.18); b2.rotation.y = .6; g.add(b2);
        const l2 = laster(null, k.quarz); l2.scale.setScalar(.6); l2.position.set(-.25, 0, .62); l2.rotation.y = -.3; g.add(l2); }
      if (st >= 2){   // gross: Silos und Halle der Aufbereitung
        for (const [x, z] of [[-.66, .3], [-.54, .44]]){ const si = zyl(.07, .07, .42, 12, k.beton); si.position.set(x, .21, z); si.castShadow = true; g.add(si);
          const kegel = new THREE.Mesh(new THREE.ConeGeometry(.072, .06, 12), k.quarzDunkel); kegel.position.set(x, .45, z); g.add(kegel); }
        const brueckeS = box(.04, .03, .2, mat.stahl); brueckeS.position.set(-.6, .4, .37); brueckeS.rotation.y = .8; g.add(brueckeS); }
      return g;
    },
    // Bergwerk unter Tag: Förderturm mit Seilrädern, Maschinenhaus mit Kamin, Lore auf Schienen zur Halde
    untertage(st = 0){
      const k = kartenMat(), g = new THREE.Group(); kSockel(g, k.erde);
      const FX = -.1, FZ = -.15;
      const fund = box(.42, .06, .42, k.beton); fund.position.set(FX, .03, FZ); g.add(fund);
      for (const z of [-.14, .14]) for (const s2 of [-1, 1]){ const bein = box(.05, 1.0, .05, k.turm); bein.position.set(FX + s2 * .14, .5, FZ + z); bein.rotation.z = -s2 * .12; bein.castShadow = true; g.add(bein); }
      for (const y of [.3, .6]) for (const z of [-.14, .14]){ const q = box(.34 - y * .2, .035, .035, k.turm); q.position.set(FX, y, FZ + z); g.add(q); }
      for (const y of [.3, .6]){ const q = box(.035, .035, .28, k.turm); q.position.set(FX, y, FZ); g.add(q); }
      const strebe = box(.05, .9, .05, k.turm); strebe.position.set(FX + .3, .45, FZ); strebe.rotation.z = .45; g.add(strebe);
      const kopf = box(.16, .06, .34, k.turm); kopf.position.set(FX, .99, FZ); g.add(kopf);
      for (const z of [-.08, .08]){ const rad = new THREE.Mesh(new THREE.TorusGeometry(.13, .018, 6, 18), mat.kohleKalt); rad.position.set(FX, 1.07, FZ + z); g.add(rad);
        for (let i = 0; i < 3; i++){ const sp = box(.015, .25, .015, mat.kohleKalt); sp.rotation.z = i / 3 * Math.PI; sp.position.set(FX, 1.07, FZ + z); g.add(sp); } }
      const haus = box(.34, .26, .28, mat.ziegel); haus.position.set(.46, .13, .1); haus.castShadow = true; g.add(haus);
      const hd = dach(.38, .1, .32, mat.steinDunkel); hd.rotation.y = Math.PI / 2; hd.position.set(.46, .26, .1); g.add(hd);
      for (const x of [.38, .54]){ const f = box(.06, .08, .01, mat.fenster); f.position.set(x, .14, .241); g.add(f); }
      const kamin = zyl(.035, .045, .5, 8, mat.ziegelDunkel); kamin.position.set(.58, .3, -.02); kamin.castShadow = true; g.add(kamin);
      // Schienen mit Lore zur Halde
      for (const dz of [-.035, .035]){ const sch = box(.6, .012, .012, mat.stahl); sch.position.set(-.38, .012, .3 + dz); sch.rotation.y = -.5; g.add(sch); }
      const lore = box(.12, .07, .08, k.turm); lore.position.set(-.3, .06, .26); lore.rotation.y = -.5; g.add(lore);
      const erzL = new THREE.Mesh(new THREE.ConeGeometry(.05, .04, 6), k.erz); erzL.position.set(-.3, .11, .26); g.add(erzL);
      const halde = new THREE.Mesh(new THREE.ConeGeometry(.24, .26, 9), mat.steinDunkel); halde.position.set(-.55, .13, .4); halde.castShadow = true; g.add(halde);
      baeumchen(g, [[.7, .45, .9, 1], [.25, .66, .8], ...(st < 2 ? [[-.72, -.3, .9, 1]] : [])]);
      if (st >= 1){   // ausgebaut: zweiter, kleinerer Schacht mit Förderturm, grössere Halde
        const t2 = new THREE.Group(); t2.position.set(.5, 0, -.46); t2.scale.setScalar(.55); g.add(t2);
        for (const z of [-.14, .14]) for (const s2 of [-1, 1]){ const bein = box(.05, 1.0, .05, k.turm); bein.position.set(s2 * .14, .5, z); bein.rotation.z = -s2 * .12; t2.add(bein); }
        const kopf2 = box(.16, .06, .34, k.turm); kopf2.position.set(0, .99, 0); t2.add(kopf2);
        const rad2 = new THREE.Mesh(new THREE.TorusGeometry(.13, .02, 6, 16), mat.kohleKalt); rad2.position.set(0, 1.07, 0); t2.add(rad2);
        halde.scale.setScalar(1.25); }
      if (st >= 2){   // gross: moderner Förderturm aus Beton, zweites Gebäude
        const turm = box(.2, .9, .2, k.beton); turm.position.set(-.62, .45, -.32); turm.castShadow = true; g.add(turm);
        const kopfB = box(.26, .14, .26, k.beton); kopfB.position.set(-.62, .97, -.32); g.add(kopfB);
        for (let i = 0; i < 3; i++){ const f = box(.05, .1, .01, mat.fenster); f.position.set(-.62, .3 + i * .22, -.219); g.add(f); }
        const streifen = box(.262, .03, .262, k.turm); streifen.position.set(-.62, 1.03, -.32); g.add(streifen);
        const h2 = box(.28, .2, .22, k.beton); h2.position.set(.12, .1, .48); h2.castShadow = true; g.add(h2); }
      return g;
    },
    // Raffinerie / Kupferhütte: Halle, Rohrbrücke zu den Tanks, Kolonne, Kamin mit Rauch, Stapel Kupferplatten (Kathoden)
    raffinerie(st = 0){
      const k = kartenMat(), g = new THREE.Group(); kSockel(g, k.beton);
      const halle = box(.56, .3, .34, k.teal); halle.position.set(-.16, .15, -.26); halle.castShadow = true; g.add(halle);
      const hd = box(.6, .04, .38, k.tealDunkel); hd.position.set(-.16, .32, -.26); g.add(hd);
      for (let i = 0; i < 4; i++){ const f = box(.07, .07, .01, mat.fenster); f.position.set(-.37 + i * .14, .2, -.085); g.add(f); }
      const tor = box(.12, .14, .01, mat.stahl); tor.position.set(.02, .07, -.085); g.add(tor);
      for (const [x, z] of [[.36, .26], [.1, .4], [.5, -.04]]){ const t = zyl(.13, .13, .22, 16, k.weiss); t.position.set(x, .11, z); t.castShadow = true; g.add(t);
        const td = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), k.quarz); td.scale.y = .35; td.position.set(x, .22, z); g.add(td);
        const band = zyl(.132, .132, .03, 16, k.orange); band.position.set(x, .16, z); g.add(band); }
      // Rohrbrücke: Stützen mit zwei Rohren von der Halle zu den Tanks
      for (const x of [-.1, .14]){ const st = box(.025, .26, .025, mat.stahl); st.position.set(x, .13, .08); g.add(st); }
      for (const dy of [0, .04]){ const r = zyl(.016, .016, .6, 6, dy ? k.orange : mat.stahl); r.rotation.z = Math.PI / 2; r.position.set(.06, .26 + dy, .08); g.add(r); }
      const kol = zyl(.07, .07, .78, 12, k.quarzDunkel); kol.position.set(-.38, .39, .2); kol.castShadow = true; g.add(kol);
      for (const y of [.25, .5, .72]){ const ring = zyl(.09, .09, .025, 12, mat.stahl); ring.position.set(-.38, y, .2); g.add(ring); }
      const kamin = zyl(.055, .075, 1.0, 10, k.weiss); kamin.position.set(.14, .5, -.42); kamin.castShadow = true; g.add(kamin);
      for (const y of [.78, .92]){ const st = zyl(.06, .06, .06, 10, mat.rot); st.position.set(.14, y, -.42); g.add(st); }
      for (const [dx, dy, r] of [[0, 1.08, .085], [.08, 1.18, .1], [.18, 1.26, .115]]){ const w = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), k.rauch); w.position.set(.14 + dx, dy, -.42 - dx * .3); g.add(w); }
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++){ const pl = box(.1, .012, .08, mat.kupfer); pl.position.set(-.5 + i * .12, .01 + j * .014, .44); g.add(pl); }
      baeumchen(g, [[.72, .42, .8], ...(st < 2 ? [[-.7, -.5, .9, 1]] : []), ...(st < 2 ? [[.66, -.5, .8, 1]] : [])]);
      if (st >= 1){   // ausgebaut: zwei Tanks mehr, zweite Kolonne
        for (const [x, z] of [[.62, .26], [.34, .6]]){ const t = zyl(.11, .11, .2, 16, k.weiss); t.position.set(x, .1, z); t.castShadow = true; g.add(t);
          const band = zyl(.112, .112, .03, 16, k.orange); band.position.set(x, .15, z); g.add(band); }
        const kol2 = zyl(.055, .055, .6, 12, k.quarzDunkel); kol2.position.set(-.56, .3, .04); kol2.castShadow = true; g.add(kol2); }
      if (st >= 2){   // gross: zweite Halle, zweiter Kamin mit Rauch
        const h2 = box(.34, .26, .3, k.teal); h2.position.set(-.56, .13, -.48); h2.rotation.y = .5; h2.castShadow = true; g.add(h2);
        const hd2 = box(.37, .04, .33, k.tealDunkel); hd2.position.set(-.56, .28, -.48); hd2.rotation.y = .5; g.add(hd2);
        const k2 = zyl(.05, .065, .85, 10, k.weiss); k2.position.set(.52, .425, -.46); k2.castShadow = true; g.add(k2);
        const st2 = zyl(.055, .055, .05, 10, mat.rot); st2.position.set(.52, .75, -.46); g.add(st2);
        for (const [dx, dy, r] of [[0, .92, .075], [.07, 1.01, .09]]){ const w = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), k.rauch); w.position.set(.52 + dx, dy, -.46); g.add(w); } }
      return g;
    },
    // Fabrik: Halle mit Sheddach, Bürotrakt mit Solardach, Laster an der Rampe, Parkplatz, Bäume
    fabrik(st = 0){
      const k = kartenMat(), g = new THREE.Group(); kSockel(g, k.beton);
      const halle = box(1.0, .34, .56, k.weiss); halle.position.set(-.06, .17, -.16); halle.castShadow = true; g.add(halle);
      for (let i = 0; i < 5; i++){ const x = -.5 + i * .2 + .1;
        const shed = new THREE.Shape(); shed.moveTo(-.1, 0); shed.lineTo(.08, .13); shed.lineTo(.1, 0); shed.lineTo(-.1, 0);
        const geo = new THREE.ExtrudeGeometry(shed, {depth:.56, bevelEnabled:false}); geo.translate(0, 0, -.28);
        const sm = new THREE.Mesh(geo, k.quarzDunkel); sm.position.set(x - .06, .34, -.16); sm.castShadow = true; g.add(sm);
        const gl = box(.02, .12, .54, k.glas); gl.position.set(x - .06 + .09, .4, -.16); gl.rotation.z = -.12; g.add(gl); }
      const streifen = box(1.002, .06, .562, k.orange); streifen.position.set(-.06, .27, -.16); g.add(streifen);
      const buero = box(.32, .42, .28, k.weiss); buero.position.set(.46, .21, .34); buero.castShadow = true; g.add(buero);
      for (const y of [.12, .24, .36]){ const band = box(.322, .07, .282, k.glas); band.position.set(.46, y, .34); g.add(band); }
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++){ const pv = box(.12, .01, .1, k.solar); pv.position.set(.4 + i * .13, .44, .28 + j * .12); pv.rotation.x = -.25; g.add(pv); }
      for (let i = 0; i < 3; i++){ const tor = box(.12, .16, .01, mat.stahl); tor.position.set(-.42 + i * .19, .08, .123); g.add(tor); }
      const l = laster(k.orange); l.scale.setScalar(.75); l.position.set(-.24, 0, .38); l.rotation.y = Math.PI / 2; g.add(l);
      // Parkplatz mit Autos
      for (let i = 0; i < 3; i++){ const linie = box(.006, .002, .12, k.weiss); linie.position.set(-.02 + i * .1, .003, .6); g.add(linie);
        const auto = box(.08, .045, .1, [mat.rot, k.b3, k.weiss][i]); auto.position.set(.03 + i * .1, .03, .6); auto.castShadow = true; g.add(auto);
        const dachA = box(.06, .03, .06, [mat.rot, k.b3, k.weiss][i]); dachA.position.set(.03 + i * .1, .065, .59); g.add(dachA); }
      baeumchen(g, [[-.7, .5, 1], [-.5, .66, .8], ...(st < 2 ? [[.72, -.3, .9]] : []), [.62, .66, .8]]);
      if (st >= 1){   // ausgebaut: zweite Shed-Halle dahinter, zweiter Laster
        const h2 = box(.8, .28, .3, k.weiss); h2.position.set(-.1, .14, -.6); h2.castShadow = true; g.add(h2);
        for (let i = 0; i < 4; i++){ const shed = new THREE.Shape(); shed.moveTo(-.1, 0); shed.lineTo(.08, .12); shed.lineTo(.1, 0); shed.lineTo(-.1, 0);
          const geo = new THREE.ExtrudeGeometry(shed, {depth:.3, bevelEnabled:false}); geo.translate(0, 0, -.15);
          const sm = new THREE.Mesh(geo, k.quarzDunkel); sm.position.set(-.4 + i * .2, .28, -.6); g.add(sm);
          const gl = box(.02, .11, .28, k.glas); gl.position.set(-.31 + i * .2, .335, -.6); gl.rotation.z = -.12; g.add(gl); }
        const l2 = laster(k.orange); l2.scale.setScalar(.7); l2.position.set(-.6, 0, .2); l2.rotation.y = Math.PI / 2 + .3; g.add(l2); }
      if (st >= 2){   // gross: Hochregallager
        const lager = box(.26, .66, .3, k.weiss); lager.position.set(.62, .33, -.36); lager.castShadow = true; g.add(lager);
        for (let i = 0; i < 4; i++){ const r = box(.262, .02, .302, k.orange); r.position.set(.62, .14 + i * .15, -.36); g.add(r); }
        const logo = box(.01, .1, .14, k.b3); logo.position.set(.751, .5, -.36); g.add(logo); }
      return g;
    }
  };
  // Kartenbild: Modell allein, durchsichtiger Hintergrund, von schräg vorne (orthografisch, damit es klein scharf bleibt)
  let kartenRenderer = null;
  function karteBild(art, groesse){
    const [name, stufeTxt] = art.split(":"), fn = KARTE[name]; if (!fn) return null;
    kartenRenderer ||= new THREE.WebGLRenderer({alpha:true, antialias:true, preserveDrawingBuffer:true});
    const rr = kartenRenderer; rr.setPixelRatio(1); rr.setSize(groesse, groesse, false); rr.setClearColor(0x000000, 0);
    rr.outputEncoding = renderer ? renderer.outputEncoding : THREE.sRGBEncoding; rr.shadowMap.enabled = true; rr.shadowMap.type = THREE.PCFSoftShadowMap;
    if (renderer){ rr.toneMapping = renderer.toneMapping; rr.toneMappingExposure = renderer.toneMappingExposure; rr.physicallyCorrectLights = renderer.physicallyCorrectLights; }
    const sz = new THREE.Scene();
    const amb = new THREE.HemisphereLight(0xffffff, 0x8a7a60, .75); sz.add(amb);
    const sonne = new THREE.DirectionalLight(0xfff1dc, 1.05); sonne.position.set(2.5, 4, 3); sonne.castShadow = true;
    sonne.shadow.mapSize.set(1024, 1024); Object.assign(sonne.shadow.camera, {left:-2, right:2, top:2, bottom:-2, near:.1, far:12}); sz.add(sonne);
    const m = fn(Number(stufeTxt) || 0); sz.add(m);
    m.traverse(o => { if (o.isMesh){ o.castShadow = o.castShadow || o.geometry.type !== "CircleGeometry"; o.receiveShadow = true; } });
    const kam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 20); kam.position.set(2.6, m.userData.hoch ? 3.9 : 2.5, 3.4); kam.lookAt(0, .15, 0); kam.updateMatrixWorld();
    // Rahmen: alle Ecken der Hülle in Kamerasicht, quadratisch und mittig
    const b = new THREE.Box3().setFromObject(m), ecken = [];
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) ecken.push(new THREE.Vector3(x, y, z).applyMatrix4(kam.matrixWorldInverse));
    const xs = ecken.map(e => e.x), ys = ecken.map(e => e.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const h = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 * 1.04;
    Object.assign(kam, {left:cx - h, right:cx + h, top:cy + h, bottom:cy - h}); kam.updateProjectionMatrix();
    rr.render(sz, kam);
    return rr.domElement.toDataURL("image/png");
  }
  // Verbesserungen, die man am Gebäude sieht: Verbesserung → Zusatz im Bildnamen (siedlung.js UPG)
  const UPG3D = {handel:[["wagen", "+wagen"], ["boot", "+boot"]], stall:[["rind", "+rind"]], jaeger:[["bogen", "+bogen"], ["hund", "+hund"]],
    feld:[["pflug", "+pflug"], ["schar", "+schar"], ["muehle", "+muehle"]], brunnen:[["eimer", "+eimer"]], mine:[["feuersetzen", "+feuer"]],
    ofen:[["blasebalg", "+balg"]], raeucher:[["salz", "+salz"]], koehler:[["niederwald", "+niederwald"]]};
  const BAU = {nachbar, haus, kirche, dorfbrunnen, scheune, museum, unesco, feuer, steg, brunnen, feld, lager, stall, holzfaeller, speicher, raeucher, jaeger, mine, ofen, handel, bruecke, grube, koehler, rennofen, schmiede, keltenhaus, wasserrad, spinnerei, kontor, bahnhof, dampf, schule, arbeiterhaus};

  /* ---------- Bäume, Deko, Berge, Wolken (bei jeder Änderung neu) ---------- */
  // hell: optional Helligkeit je Exemplar (Faktor um 1), z. B. damit nicht alle Bäume gleich grün sind
  // Eigenes Material für Exemplare mit Farbe (three r128 wechselt das Programm sonst nicht, wenn dasselbe Material
  // auch an Teilen ohne Exemplar-Farbe hängt); die Farbe bleibt geteilt, damit Jahreszeit und Herbstlaub mitgehen
  const _hell = new THREE.Color(), hellMats = new Map();
  function mitHell(m){ if (!hellMats.has(m)){ const c = m.clone(); c.color = m.color; hellMats.set(m, c); } return hellMats.get(m); }
  function instanzen(gruppe, geo, material, liste, setze, schatten = true, hell = null){
    if (!liste.length) return null;
    const m = new THREE.InstancedMesh(geo, hell ? mitHell(material) : material, liste.length);
    const o = new THREE.Object3D();
    liste.forEach((e, k) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); setze(o, e); o.updateMatrix(); m.setMatrixAt(k, o.matrix);
      if (hell){ const f = hell(e); m.setColorAt(k, _hell.setRGB(f, f * (1 + (f - 1) * .3), f * .97)); } });
    m.castShadow = schatten; m.receiveShadow = true; gruppe.add(m); return m;
  }
  const leeren = g => { while (g.children.length){ const c = g.children.pop(); if (c.isInstancedMesh) c.dispose(); } };
  // Geometrien zu einer verbinden (nur Lage und Normale)
  function vereinen(geos){
    const teile = geos.map(g => { const x = g.index ? g.toNonIndexed() : g; return x; });
    let n = 0; for (const x of teile) n += x.attributes.position.count;
    const pa = new Float32Array(n * 3), na = new Float32Array(n * 3); let k = 0;
    for (const x of teile){ pa.set(x.attributes.position.array, k * 3); na.set(x.attributes.normal.array, k * 3); k += x.attributes.position.count; }
    const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.BufferAttribute(pa, 3)); bg.setAttribute("normal", new THREE.BufferAttribute(na, 3)); bg.computeBoundingSphere();
    return bg;
  }
  // Tannen-Stufe: Rand gezackt (Astspitzen) und leicht hängend
  const kegel = (() => { const g = new THREE.ConeGeometry(.3, .42, 10, 1), pa = g.attributes.position;
    for (let k = 0; k < pa.count; k++){ const y = pa.getY(k), x = pa.getX(k), z = pa.getZ(k), r = Math.hypot(x, z);
      if (y < -.2 && r > .01){ const a = Math.atan2(x, z), zacke = Math.round(a / (Math.PI / 5)) % 2 ? .72 : 1.06; pa.setX(k, x * zacke); pa.setZ(k, z * zacke); pa.setY(k, y + (zacke < 1 ? .05 : -.015)); } }
    g.computeVertexNormals(); return g; })();
  const stammGeo = new THREE.CylinderGeometry(.05, .07, .22, 6);
  // Laubkrone: grosser Ballen und zwei kleinere, damit sie wie ein Baum und nicht wie ein Stein aussieht
  const krone = vereinen([new THREE.IcosahedronGeometry(.24, 0), new THREE.IcosahedronGeometry(.16, 0).translate(.17, -.06, .05), new THREE.IcosahedronGeometry(.15, 0).translate(-.14, -.04, -.1), new THREE.IcosahedronGeometry(.13, 0).translate(.02, .13, -.04)]);
  // Laubbaum im Winter: kahle Äste statt Krone
  const aesteGeo = vereinen([[0, 0, .42, .022], [.4, .55, .3, .014], [1.6, .5, .32, .014], [2.7, .6, .26, .012], [3.6, .45, .34, .014], [4.8, .55, .28, .012], [5.6, .35, .24, .01], [2.2, .9, .2, .009]].map(([a, k, l, d], j) => {
    const c = new THREE.CylinderGeometry(d * .45, d, l, 4); c.translate(0, l / 2, 0); c.rotateZ(k); c.rotateY(a); c.translate(0, -.2 + (j ? .06 + (j % 3) * .05 : 0), 0); return c; }));
  // Schilf: ein Büschel aus schmalen, leicht gebogenen Halmen; dazu Rohrkolben (braune Kolben auf Stängeln)
  const schilfGeo = vereinen([[0, .0, .3], [1.3, .18, .26], [2.5, .14, .22], [3.7, .2, .28], [4.9, .12, .24], [5.7, .16, .2]].map(([a, k, h]) => {
    const b = new THREE.ConeGeometry(.012, h, 3); b.scale(1, 1, .35); b.translate(0, h / 2, 0); b.rotateZ(k); b.rotateY(a); return b; }));
  const kolbenGeo = vereinen([(() => { const st = new THREE.CylinderGeometry(.003, .004, .3, 3); st.translate(.03, .15, .02); return st; })(),
    (() => { const k = new THREE.CylinderGeometry(.011, .011, .06, 5); k.translate(.03, .3, .02); return k; })()]);
  // Waldboden: Farn (fünf flache Wedel), Pilz (Hut, Stiel), Totholz
  const farnGeo = vereinen([0, 1, 2, 3, 4].map(k => { const w = new THREE.ConeGeometry(.035, .2, 3); w.scale(1, 1, .25); w.translate(0, .1, 0); w.rotateZ(1.05); w.rotateY(k / 5 * Math.PI * 2 + .3); return w; }));
  const platzGeo = new THREE.CircleGeometry(.7, 11).rotateX(-Math.PI / 2), pfadGeo = new THREE.PlaneGeometry(.26, .13).rotateX(-Math.PI / 2);
  // Feld unter einem Punkt (Sechseck-Raster wie pos())
  function feldBeiPunkt(x, z){
    const [x0, z0] = nullpunkt(), r = Math.round((z + z0) / (1.5 * R)), c = Math.round((x + x0) / W3 - .5 * (r & 1));
    let best = -1, bd = 9;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++){ const rr = r + dr, cc = c + dc; if (rr < 0 || cc < 0 || cc >= SP() || rr >= A().ZE) continue;
      const i = rr * SP() + cc, q = pos(i), d = Math.hypot(q.x - x, q.z - z); if (d < bd){ bd = d; best = i; } }
    return best;
  }
  const pilzHutGeo = new THREE.SphereGeometry(.03, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), pilzStielGeo = new THREE.CylinderGeometry(.009, .012, .045, 5);
  const totholzGeo = new THREE.CylinderGeometry(.045, .05, .5, 6).rotateZ(Math.PI / 2);
  const grasGeo = new THREE.ConeGeometry(.035, .14, 4), stumpfGeo = new THREE.CylinderGeometry(.08, .1, .08, 8), schnittGeo = new THREE.CylinderGeometry(.075, .075, .005, 8);
  const buschGeo = new THREE.IcosahedronGeometry(.13, 0), fleckGeo = new THREE.CircleGeometry(.16, 9).rotateX(-Math.PI / 2);
  const sandGeo = new THREE.BoxGeometry(.98, .01, .2), gischtGeo = new THREE.PlaneGeometry(1.02, .13).rotateX(-Math.PI / 2);
  const steinGeo = new THREE.DodecahedronGeometry(.06, 0), blumeGeo = new THREE.SphereGeometry(.025, 6, 4), kappeGeo = new THREE.ConeGeometry(.16, .18, 7);
  let schneeKappen = null, laubMesh = null, aesteMesh = null, pilzHut = null, nurSommer = [];
  const hoehe = [];

  let stand3d = "";
  // Brücke: das beste Paar Nachbarfelder als Ufer – Land an beiden Enden (Land vor Fels, Wasser zählt nicht), am liebsten
  // vom eigenen Gebiet zu neuem Land, bei Gleichstand gerade. Liefert die zwei Winkel (Modell) und die Endfelder (Wege).
  // gemerkt pro Feld, solange sich das Gelände nicht ändert – Modell und Wege bleiben gleich, auch wenn das Gebiet wächst
  const brueckeMerk = new Map();
  function brueckeAchse(i, s){
    const alt = brueckeMerk.get(i); if (alt && alt.typ === s.typ) return alt.a;
    const p = pos(i), nb = A().nachbarn(i).map(j => { const q = pos(j); return {j, w:Math.atan2(-(q.z - p.z), q.x - p.x)}; });
    const wert = j => "lgwdh".includes(s.typ[j]) ? 2 : "fe".includes(s.typ[j]) ? 1 : 0, eigen = j => !!s.err?.has(j);
    // neues Land, das man nur über diese Brücke erreicht – dafür baut man sie
    const nurHier = j => !eigen(j) && wert(j) > 0 && !A().nachbarn(j).some(k => k !== i && eigen(k));
    let best = null;
    for (let x = 0; x < nb.length; x++) for (let y = x + 1; y < nb.length; y++){
      const a = nb[x], b = nb[y], gerade = Math.abs(Math.abs(a.w - b.w) - Math.PI) < .1;
      const w = (wert(a.j) + wert(b.j)) * 4 + (eigen(a.j) !== eigen(b.j) ? 3 : eigen(a.j) ? 1 : 0) + (nurHier(a.j) || nurHier(b.j) ? 2 : 0) + (gerade ? 1 : 0);
      if (!best || w > best.w) best = {w, w1:a.w, w2:b.w, enden:[a.j, b.j]};
    }
    const erg = best || {w1:0, w2:Math.PI, enden:[]}; brueckeMerk.set(i, {typ:s.typ, a:erg});
    return erg;
  }
  function aufbauenAusZustand(){
    const s = A().zustand3d(), N = SP() * A().ZE;
    // nur neu aufbauen, wenn sich die Welt geändert hat (Auswahl und Fortschritt laufen pro Bild)
    const schluessel = s.typ + JSON.stringify(s.geb) + s.sicht.size + "|" + s.epoche + "|" + (s.wild ? s.wild.i + s.wild.art : "") + "|" + (s.kunde ? s.kunde.ziel : "") + "|" + s.leute + "|" + (s.heute ? "|heute" : "") + JSON.stringify(s.upg || {}) + "|" + (s.axt || 0);
    if (schluessel === stand3d) return;
    stand3d = schluessel;
    // Abstand jedes Nebelfelds zum Sichtbaren: weit weg (> 4) wird gar nicht gezeichnet, 3–4 nur mit einer Wolke
    // (spart Zeichenaufrufe auf der grossen Karte; die Kamera zeigt das Erreichte plus Rand)
    const nebelWeit = new Array(N).fill(99), q = [];
    for (const i of s.sicht){ nebelWeit[i] = 0; q.push(i); }
    for (let k = 0; k < q.length; k++){ const i = q[k]; if (nebelWeit[i] >= 5) continue; for (const j of A().nachbarn(i)) if (nebelWeit[j] > nebelWeit[i] + 1){ nebelWeit[j] = nebelWeit[i] + 1; q.push(j); } }
    // Gelände
    for (let i = 0; i < N; i++){
      gelaende[i].visible = nebelWeit[i] <= 4;
      const t = s.heute && s.typ[i] === "l" ? "g" : s.typ[i], sieht = s.sicht.has(i), art = sieht ? t : "nebel";
      const h = sieht ? HOEHE[t] + (((i * 7919) % 13) / 13 - .5) * .04 : .3;
      hoehe[i] = h;
      const m = gelaende[i];
      if (m.userData.art !== art + h){
        m.userData.art = art + h;
        m.geometry = tileGeo(Math.round(h * 100) / 100);
        const seite = !sieht ? mat.seiteNebel : "fe".includes(t) ? mat.seiteStein : "wdgh".includes(t) ? mat.seiteGruen : mat.seite;
        m.material = [seite, sieht ? mat[t] : mat.nebel, seite];
        m.position.y = h / 2;
        m.scale.set(sieht ? 1 : 1.03, 1, sieht ? 1 : 1.03);   // Nebelboden ohne Fugen
      }
    }
    // Gefällt seit dem letzten Aufbau → Baum kippt (nicht beim ersten Aufbau oder bei vielen auf einmal)
    if (letzteTyp.length === N && !ruhig()){
      const weg = [...Array(N).keys()].filter(i => s.sicht.has(i) && "wd".includes(letzteTyp[i]) && s.typ[i] === "l");
      if (weg.length <= 3) weg.forEach(baumFaellt);
    }
    const ersterAufbau = letzteTyp.length !== N;
    letzteTyp = s.typ;
    // Bäume (nur sichtbare Waldfelder)
    leeren(baumGruppe);
    const stamm = [], nadel = [[], [], []], laub = [], kappen = [];
    for (let i = 0; i < N; i++){
      if (!s.sicht.has(i) || !"wd".includes(s.typ[i])) continue;
      const r = zufall(s.seed + i * 31), p = pos(i), n = s.typ[i] === "d" ? 7 : 4 + Math.floor(r() * 2), b = hoehe[i];
      for (let k = 0; k < n; k++){
        const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * .62, x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr;
        const sc = .75 + r() * .55, istLaub = s.typ[i] === "w" && r() < .4, rot = r() * 6, hell = .84 + r() * .3;
        stamm.push([x, b + .1 * sc, z, sc, 0, .85 + r() * .3]);
        if (istLaub) laub.push([x, b + .4 * sc, z, sc * (.9 + r() * .3), rot, hell]);
        else { for (let st = 0; st < 3; st++) nadel[st].push([x, b + (.3 + st * .2) * sc, z, sc * (1 - st * .22), rot + st, hell]); kappen.push([x, b + .72 * sc, z, sc * .55]); }
      }
    }
    const hellVon = e => e[5];
    instanzen(baumGruppe, stammGeo, mat.stamm, stamm, (o, [x, y, z, sc]) => { o.position.set(x, y, z); o.scale.setScalar(sc); }, true, hellVon);
    nadel.forEach((l, st) => instanzen(baumGruppe, kegel, nadelMat[st], l, (o, [x, y, z, sc, rot]) => { o.position.set(x, y, z); o.scale.setScalar(sc); o.rotation.y = rot; }, true, hellVon));
    laubMesh = instanzen(baumGruppe, krone, laubMat, laub, (o, [x, y, z, sc, rot]) => { o.position.set(x, y, z); o.scale.set(sc, sc * .9, sc); o.rotation.set(0, rot, (rot % 1) * .2 - .1); }, true, hellVon);
    aesteMesh = instanzen(baumGruppe, aesteGeo, mat.stamm, laub, (o, [x, y, z, sc, rot]) => { o.position.set(x, y, z); o.scale.setScalar(sc); o.rotation.y = rot; });
    if (laubMesh) laubMesh.visible = !istWinter; if (aesteMesh) aesteMesh.visible = !!istWinter;
    schneeKappen = instanzen(baumGruppe, kappeGeo, mat.schnee, kappen, (o, [x, y, z, sc]) => { o.position.set(x, y, z); o.scale.setScalar(sc * 1.6); }, false);
    // Bodendetails: Gras in zwei Tönen, Blumen, Büsche, Erdflecken, wenige Stümpfe, Steingruppen
    leeren(dekoGruppe);
    const gras = [], grasHell = [], stumpf = [], steine = [], blumen = [], blumenRot = [], busch = [], erde = [];
    const sand = [], kiesel = [], schilf = [], gischt = [], farn = [], pilze = [], totholz = [], moos = [], plaetze = [], pfade = [];
    // Festgetretene Plätze unter den Gebäuden und Trampelpfade vom Feuer zu jedem Gebäude (nur über offenes Land)
    const feuerP = pos(START()), offen = j => j >= 0 && s.sicht.has(j) && "lgh".includes(s.typ[j]);
    for (const [k, g] of Object.entries(s.geb)){
      const i = +k; if (!s.sicht.has(i) || g === "bruecke" || g === "steg" || g === "mine") continue;
      const r = zufall(s.seed + i * 5), p = pos(i);
      if (!s.heute) plaetze.push([p.x, hoehe[i] + .0025, p.z, i === START() ? 1.05 : .95, r() * 6]);
      if (i === START()) continue;
      const dx = p.x - feuerP.x, dz = p.z - feuerP.z, d = Math.hypot(dx, dz), w = Math.atan2(-dz, dx), n = Math.ceil(d / .2);
      for (let k2 = 1; k2 < n; k2++){
        const f = k2 / n, kr = Math.sin(f * Math.PI) * (r() - .5) * .25, x = feuerP.x + dx * f - dz / d * kr, z = feuerP.z + dz * f + dx / d * kr, j = feldBeiPunkt(x, z);
        if (!offen(j) || (s.geb[j] && j !== i && Math.hypot(x - pos(j).x, z - pos(j).z) < .5)) continue;
        pfade.push([x, hoehe[j] + .004, z, w + (r() - .5) * .3, .8 + r() * .4]);
      }
    }
    for (let i = 0; i < N; i++){
      const t = s.typ[i]; if (!s.sicht.has(i)) continue;
      const r = zufall(s.seed + i * 17), p = pos(i), b = hoehe[i], bebaut = !!s.geb[i];
      if ("lg".includes(t)){
        const n = bebaut ? 3 : t === "g" ? 11 : 8;
        for (let k = 0; k < n; k++){
          const a = r() * Math.PI * 2, rr = (bebaut ? .62 : .1) + Math.sqrt(r()) * (bebaut ? .28 : .72);
          const x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr;
          (r() < .5 ? gras : grasHell).push([x, b, z, .6 + r() * .6, r() * 6]);
          if (!bebaut && r() < (t === "g" ? .5 : .14)) (r() < .3 ? blumenRot : blumen).push([x + .05, b + .05, z + .03]);
        }
        if (!bebaut){
          if (t === "l" && r() < .5){ const a = r() * 6.28, rr = .3 + r() * .4; stumpf.push([p.x + Math.cos(a) * rr, b + .04, p.z + Math.sin(a) * rr, .8 + r() * .4]); }
          if (r() < .4){ const a = r() * 6.28, rr = .5 + r() * .25; busch.push([p.x + Math.cos(a) * rr, b + .06, p.z + Math.sin(a) * rr, .7 + r() * .5, r() * 6]); }
          if (t === "l" && r() < .55) erde.push([p.x + (r() - .5) * .7, b + .003, p.z + (r() - .5) * .7, .9 + r() * .8, r() * 6]);
        }
        if (r() < .55){ const x = p.x + (r() - .5) * 1.1, z = p.z + (r() - .5) * 1.1, n = 1 + Math.floor(r() * 3);
          for (let k = 0; k < n; k++) steine.push([x + (r() - .5) * .14, b + .02, z + (r() - .5) * .14, .4 + r() * .6, r() * 6]); }
      }
      // Waldboden: Farne, Moos, ab und zu ein Pilz oder ein umgestürzter Stamm (vor allem am Rand sichtbar)
      if ("wd".includes(t)){
        for (let k = 0; k < 4 + Math.floor(r() * 3); k++){ const a = r() * 6.28, rr = .25 + Math.sqrt(r()) * .62; farn.push([p.x + Math.cos(a) * rr, b, p.z + Math.sin(a) * rr, .7 + r() * .6, r() * 6]); }
        if (r() < .7) moos.push([p.x + (r() - .5) * .9, b + .003, p.z + (r() - .5) * .9, .8 + r() * .7, r() * 6]);
        if (r() < .35){ const a = r() * 6.28, rr = .45 + r() * .3, n = 1 + Math.floor(r() * 3);
          for (let k = 0; k < n; k++) pilze.push([p.x + Math.cos(a) * rr + (r() - .5) * .1, b, p.z + Math.sin(a) * rr + (r() - .5) * .1, .7 + r() * .6]); }
        if (r() < .25){ const a = r() * 6.28, rr = .4 + r() * .3; totholz.push([p.x + Math.cos(a) * rr, b + .04, p.z + Math.sin(a) * rr, .7 + r() * .5, r() * 6]); }
      }
      // Ufer: Sandstreifen, Kiesel und Schilf an Land, Gischt auf dem Wasser
      if (t !== "b" && !s.geb[i]?.startsWith?.("bruecke")) for (const j of A().nachbarn(i)){
        if (s.typ[j] !== "b" || s.geb[j] === "bruecke") continue;
        const q = pos(j), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d, rot = Math.atan2(-uz, ux) + Math.PI / 2;
        const mx = p.x + ux * d / 2, mz = p.z + uz * d / 2;
        if ("lgwdh".includes(t)) sand.push([mx - ux * .1, b + .004, mz - uz * .1, rot]);
        gischt.push([mx + ux * .07, mz + uz * .07, rot]);
        for (let k = 0; k < 3; k++){ const o = (r() - .5) * .8; kiesel.push([mx - ux * .1 - uz * o, b + .015, mz - uz * .1 + ux * o, .35 + r() * .35, r() * 6]); }
        if (r() < .5) for (let k = 0; k < 5; k++){ const o = (r() - .5) * .7; schilf.push([mx + ux * .05 - uz * o, .26, mz + uz * .05 + ux * o, .9 + r() * .6, r() * 6]); }
      }
    }
    // Grasbüschel (kleine grüne Kegel) bewusst nicht mehr gezeichnet – wirkten wie Miniatur-Tannen (Matty 30.11.);
    // die Listen bleiben, damit die übrigen Bodendetails gleich verteilt bleiben
    instanzen(dekoGruppe, stumpfGeo, mat.holz, stumpf, (o, [x, y, z, sc]) => { o.position.set(x, y, z); o.scale.setScalar(sc); });
    instanzen(dekoGruppe, schnittGeo, mat.schnitt, stumpf, (o, [x, y, z, sc]) => { o.position.set(x, y + .042 * sc, z); o.scale.setScalar(sc); }, false);
    instanzen(dekoGruppe, steinGeo, mat.stein, steine, (o, [x, y, z, sc, rr]) => { o.position.set(x, y, z); o.scale.set(sc * 1.3, sc * .7, sc); o.rotation.y = rr; });
    // Blumen und Pilze nur ohne Schnee
    nurSommer = [instanzen(dekoGruppe, blumeGeo, mat.blume, blumen, (o, [x, y, z]) => { o.position.set(x, y + .05, z); }, false),
      instanzen(dekoGruppe, blumeGeo, mat.blumeRot, blumenRot, (o, [x, y, z]) => { o.position.set(x, y + .05, z); }, false)].filter(Boolean);
    instanzen(dekoGruppe, buschGeo, mat.busch, busch, (o, [x, y, z, sc, rr]) => { o.position.set(x, y, z); o.scale.set(sc, sc * .7, sc); o.rotation.y = rr; });
    instanzen(dekoGruppe, fleckGeo, mat.fleck, erde, (o, [x, y, z, sc, rr]) => { o.position.set(x, y, z); o.scale.set(sc, 1, sc * .7); o.rotation.y = rr; }, false);
    instanzen(dekoGruppe, sandGeo, mat.sand, sand, (o, [x, y, z, rot]) => { o.position.set(x, y, z); o.rotation.y = rot; }, false);
    instanzen(dekoGruppe, steinGeo, mat.steinHell, kiesel, (o, [x, y, z, sc, rr]) => { o.position.set(x, y, z); o.scale.set(sc * 1.2, sc * .6, sc); o.rotation.y = rr; }, false);
    const schilfStellen = (o, [x, y, z, sc, rr]) => { o.position.set(x, y, z); o.scale.setScalar(sc); o.rotation.set(0, rr, (rr % 1) * .16 - .08); };
    instanzen(dekoGruppe, schilfGeo, mat.schilf, schilf, schilfStellen, false, e => .85 + (e[4] % 1) * .3);
    nurSommer.push(...[instanzen(dekoGruppe, kolbenGeo, mat.kolben, schilf.filter((e, k) => k % 2 === 0), schilfStellen, false)].filter(Boolean));
    instanzen(dekoGruppe, platzGeo, mat.platz, plaetze, (o, [x, y, z, sc, rr]) => { o.position.set(x, y, z); o.scale.set(sc, 1, sc * .92); o.rotation.y = rr; }, false);
    instanzen(dekoGruppe, pfadGeo, s.heute ? mat.strasse : mat.pfad, pfade, (o, [x, y, z, w, sc]) => { o.position.set(x, y, z); o.rotation.y = w; o.scale.set(1, 1, sc); }, false);
    instanzen(dekoGruppe, farnGeo, mat.farn, farn, (o, [x, y, z, sc, rr]) => { o.position.set(x, y + .005, z); o.scale.setScalar(sc); o.rotation.y = rr; }, false, e => .85 + (e[4] % 1) * .3);
    instanzen(dekoGruppe, fleckGeo, mat.moos, moos, (o, [x, y, z, sc, rr]) => { o.position.set(x, y, z); o.scale.set(sc, 1, sc * .8); o.rotation.y = rr; }, false);
    instanzen(dekoGruppe, totholzGeo, mat.stamm, totholz, (o, [x, y, z, sc, rr]) => { o.position.set(x, y, z); o.scale.setScalar(sc); o.rotation.y = rr; });
    instanzen(dekoGruppe, pilzStielGeo, mat.stoff, pilze, (o, [x, y, z, sc]) => { o.position.set(x, y + .022 * sc, z); o.scale.setScalar(sc); }, false);
    pilzHut = instanzen(dekoGruppe, pilzHutGeo, mat.pilz, pilze, (o, [x, y, z, sc]) => { o.position.set(x, y + .04 * sc, z); o.scale.set(sc, sc * .8, sc); }, false);
    if (pilzHut) nurSommer.push(pilzHut);
    nurSommer.forEach(m => { m.visible = !istWinter; });
    instanzen(dekoGruppe, gischtGeo, mat.gischt, gischt, (o, [x, z, rot]) => { o.position.set(x, .272, z); o.rotation.y = rot; }, false);
    // Berge und Erz
    leeren(bergGruppe);
    // Eisenzeit: rote Bohnerz-Körner auf den Erzfeldern (auch im Wald), solange dort keine Grube steht
    if (s.epoche === 3) for (const i of s.bohnerz || []){
      if (!s.sicht.has(i) || s.geb[i]) continue;
      const r = zufall(s.seed + i * 29), p = pos(i), b = hoehe[i];
      for (let k = 0; k < 9; k++){ const e = new THREE.Mesh(new THREE.DodecahedronGeometry(.03 + r() * .025, 0), mat.erzRot), a = r() * 6.28, d = .15 + r() * .55;
        e.position.set(p.x + Math.cos(a) * d, b + .015, p.z + Math.sin(a) * d * .85); e.castShadow = true; bergGruppe.add(e); }
    }
    for (let i = 0; i < N; i++){
      if (!s.sicht.has(i) || !"fe".includes(s.typ[i]) || s.geb[i]) continue;
      const r = zufall(s.seed + i * 13), p = pos(i), b = hoehe[i], h = .9 + r() * .7;
      const berg = new THREE.Mesh(new THREE.ConeGeometry(.8, h, 6), mat.stein); berg.position.set(p.x + (r() - .5) * .2, b + h / 2, p.z); berg.rotation.y = r(); berg.castShadow = berg.receiveShadow = true; bergGruppe.add(berg);
      // Schneekappe etwas grösser und höher als der Berg, sonst liegen beide Flächen aufeinander und flimmern (Z-Fighting)
      const spitze = new THREE.Mesh(new THREE.ConeGeometry(.8 * .34 * 1.06, h * .34, 6), mat.schnee); spitze.position.set(berg.position.x, b + h + .025 - h * .17, p.z); spitze.rotation.y = berg.rotation.y; bergGruppe.add(spitze);
      if (s.typ[i] === "e" && s.epoche >= 2) for (let k = 0; k < 4; k++){
        const kr = new THREE.Mesh(new THREE.OctahedronGeometry(.08 + r() * .05, 0), mat.erz); const a = k * 1.6 + r();
        kr.position.set(p.x + Math.cos(a) * .55, b + .08, p.z + Math.sin(a) * .55); kr.castShadow = true; bergGruppe.add(kr);
      }
    }
    // Gebäude (nur geänderte neu)
    const soll = new Map();
    for (const [k, g] of Object.entries(s.geb)){ const i = +k; if (!s.sicht.has(i)) continue; soll.set(i, A().bild(i) + (UPG3D[g] || []).filter(([u]) => s.upg?.[u]).map(([, t]) => t).join("")
      // Haus am Wasser: jemand fischt im Einbaum davor (das Haus bringt nebenbei Fisch)
      + (g === "huette" && !s.heute && s.reuse?.(i) >= 0 ? "+reuse" + (s.reuse(i) >= 1 ? 2 : s.reuse(i) >= .4 ? 1 : 0) : "")
      + (!s.heute && A().still?.(i) ? "+still" : "")); }
    for (let i = 0; i < N; i++){ if (s.typ[i] === "h" && s.sicht.has(i) && !s.geb[i]) soll.set(i, "hasel"); }
    if (s.nachbar >= 0 && s.sicht.has(s.nachbar) && !s.geb[s.nachbar]) soll.set(s.nachbar, "nachbar");   // Nachbardorf im Westtal
    if (s.wild && s.sicht.has(s.wild.i)) soll.set(s.wild.i, "wild:" + s.wild.art + "|" + (soll.get(s.wild.i) || ""));
    for (const [i, e] of gebaut){ if (soll.get(i) !== e.art){ gebGruppe.remove(e.obj); gebaut.delete(i); } }
    const neuGebaut = [...soll].filter(([i, art]) => !gebaut.has(i) && !art.startsWith("wild:") && art !== "hasel").length;
    for (const [i, art] of soll){
      if (gebaut.has(i)) continue;
      const p = pos(i), b = hoehe[i], basis = art.replace(/^wild:\w*\|/, "").replace(/\+.*$/, "");
      const obj = new THREE.Group();
      const teil = basis === "huette" ? huette(false, false) : basis === "blockhaus" ? huette(false, true) : basis === "pfahlbau" ? huette(true, false)
        : basis === "hasel" ? hasel() : basis === "bruecke" ? (a => bruecke(a.w1, a.w2))(brueckeAchse(i, s)) : BAU[basis] ? BAU[basis](art) : basis ? huette(false, false) : null;
      // Händler mit Boot: Handelsboot auf Rollen neben dem Stand, mit Zinnbarren beladen
      if (teil && art.includes("+boot")){
        const boot = einbaum(); boot.scale.set(1.4, 1.2, 1.15); boot.position.set(-.5, .08, .3); boot.rotation.y = .5; teil.add(boot);
        for (const z of [.05, .5]){ const rolle = zyl(.03, .03, .34, 6, mat.stamm); rolle.rotation.z = Math.PI / 2; rolle.position.set(-.5 + Math.sin(.5) * (z - .3), .03, z); teil.add(rolle); }
        for (let k = 0; k < 3; k++){ const b = box(.08, .03, .05, mat.zinn); b.position.set(-.5 + Math.sin(.5) * (k * .12 - .12), .15, .3 + Math.cos(.5) * (k * .12 - .12)); b.rotation.y = .5; teil.add(b); }
      }
      if (teil){ verschmelzen(teil);
        if (art.includes("+still")){ grauMachen(teil); teil.userData.rauch = 0; }   // stillgelegtes Werk: grau, ohne Rauch
        // Steg zeigt zum Wasser; sonst etwas zufällig gedreht
        const wj = basis === "steg" || basis === "wasserrad" ? A().nachbarn(i).find(j => s.typ[j] === "b") : undefined;
        if (wj !== undefined){ const q = pos(wj); teil.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); }
        else if (basis === "bruecke"){}
        else teil.rotation.y += ((i * 37) % 10 - 5) * .05;
        obj.add(teil); }
      // Reuse vor dem Haus am Wasser: Weidenkorb an einem Pfahl, halb im Wasser; mit Fisch, sobald etwas drin ist (voll: Fische schauen heraus)
      const reuseArt = art.match(/\+reuse(\d)/);
      if (reuseArt){
        // Wasserseite, die auf dem Bildschirm am weitesten unten liegt (vor dem Haus, nicht dahinter)
        const unten = j => { const q = pos(j); return new THREE.Vector3(q.x, hoehe[j], q.z).project(kamera).y; };
        const wj = A().nachbarn(i).filter(j => s.typ[j] === "b").sort((x, y) => unten(x) - unten(y))[0];
        if (wj !== undefined){
          const q = pos(wj), dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, f = new THREE.Group(), stufe = +reuseArt[1];
          // Geflochten statt geschlossen: 8 Weidenruten von der weiten Öffnung (x=+.15) zur Spitze (x=−.15), dazu 3 Ringe – man sieht hindurch
          const offen = .095, spitze = .018, laenge = .3;
          for (let k = 0; k < 8; k++){
            const w = k / 8 * Math.PI * 2, a0 = new THREE.Vector3(laenge / 2, Math.sin(w) * offen, Math.cos(w) * offen), a1 = new THREE.Vector3(-laenge / 2, Math.sin(w) * spitze, Math.cos(w) * spitze);
            const rute = zyl(.007, .007, a0.distanceTo(a1), 3, mat.holzHell); rute.position.copy(a0).add(a1).multiplyScalar(.5);
            rute.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a1.clone().sub(a0).normalize()); f.add(rute);
          }
          for (const [x, r] of [[.15, offen], [.03, offen * .62 + spitze * .38], [-.09, offen * .25 + spitze * .75]]){
            const ring = new THREE.Mesh(new THREE.TorusGeometry(r, .007, 4, 12), mat.stamm); ring.rotation.y = Math.PI / 2; ring.position.x = x; f.add(ring);
          }
          const pfahl = zyl(.012, .014, .42, 5, mat.stamm); pfahl.position.set(.16, .1, 0); f.add(pfahl);
          // Füllstand: 0 / 2 / 4 Fische in der Reuse
          for (let k = 0; k < [0, 2, 4][stufe]; k++){ const fi = new THREE.Mesh(new THREE.SphereGeometry(.026, 6, 4), mat.fisch); fi.scale.set(2.2, .55, .7);
            fi.position.set(.06 - k * .05, -.01 + (k % 2) * .025, ((k % 3) - 1) * .025); fi.rotation.z = (k % 2 ? -.2 : .25); f.add(fi); }
          // Voll: neben der Reuse springt ab und zu ein Fisch aus dem Wasser (Spritzring beim Eintauchen)
          if (stufe === 2){
            const sp = new THREE.Mesh(new THREE.SphereGeometry(.038, 6, 4), mat.fisch); sp.scale.set(2.2, .6, .7); sp.visible = false; f.add(sp);
            const ringMat = mat.gischt.clone(), ring = new THREE.Mesh(new THREE.TorusGeometry(.05, .008, 4, 16), ringMat); ring.rotation.x = Math.PI / 2; ring.visible = false; f.add(ring);
            f.userData.sprung = {sp, ring, ringMat};
          }
          // Etwas draussen im Wasser (Wasserspiegel .08 unter dem Ufer), quer zur Uferlinie
          f.scale.setScalar(1.4); f.position.set(dx / l * 1.2, -.04, dz / l * 1.2); f.rotation.y = Math.atan2(dx, dz) + Math.PI / 2;
          f.userData.y = f.position.y; obj.add(f); obj.userData.reuse = f;
        }
      }
      if (art.startsWith("wild:")){ const w = wildtier(s.wild.art); w.position.set(.1, 0, .55); w.rotation.y = .35; obj.add(w); obj.userData.wild = w; }
      obj.position.set(p.x, b, p.z); obj.userData.i = i;
      gebGruppe.add(obj); gebaut.set(i, {art, obj});
      if (!ersterAufbau && neuGebaut <= 2 && !art.startsWith("wild:") && art !== "hasel"){ if (!ruhig()) wachsenLassen(obj, i); fokusFeld = i; }
    }
    // Wolkendecke über dem Nebel: je Feld drei weiche Wolken; beim Aufdecken ziehen sie weg
    const mitte0 = pos(START());
    for (let i = 0; i < N; i++){
      const nebel = !s.sicht.has(i) && nebelWeit[i] <= 4, anzahlW = nebelWeit[i] <= 2 ? 3 : 1;
      if (nebel && wolken.has(i) && wolken.get(i).length !== anzahlW){ wolken.get(i).forEach(sp => { wolkenGruppe.remove(sp); sp.material.dispose(); }); wolken.delete(i); }
      if (!nebel && !s.sicht.has(i) && wolken.has(i)){ wolken.get(i).forEach(sp => { wolkenGruppe.remove(sp); sp.material.dispose(); }); wolken.delete(i); continue; }
      if (nebel && !wolken.has(i)){
        const r = zufall(s.seed + i * 7), p = pos(i), liste = [];
        for (let k = 0; k < anzahlW; k++){
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:wolkenTex()[k % 3], color:lin(["#ffffff", "#f1f5f8", "#e6edf1"][Math.floor(r() * 3)]), transparent:true, opacity:.97, depthWrite:false, fog:false}));
          sp.position.set(p.x + (r() - .5) * 1.1, .55 + k * .14 + r() * .2, p.z + (r() - .5) * 1.1);
          const g = (2 + r() * 1.3) * (anzahlW === 1 ? 1.5 : 1); sp.scale.set(g, g * .62, 1); sp.userData = {x:sp.position.x, phase:r() * 6}; wolkenGruppe.add(sp); liste.push(sp);
        }
        wolken.set(i, liste);
      } else if (!nebel && wolken.has(i)){
        const liste = wolken.get(i); wolken.delete(i);
        if (ersterAufbau || ruhig()){ liste.forEach(sp => { wolkenGruppe.remove(sp); sp.material.dispose(); }); continue; }
        const p = pos(i), weg = new THREE.Vector3(p.x - mitte0.x, 0, p.z - mitte0.z).normalize();
        liste.forEach(sp => { sp.userData.weg = true; sp.userData.start = sp.position.clone(); sp.userData.g = sp.scale.x; });
        effekt(1.5, f => { const e = 1 - Math.pow(1 - f, 3);
          liste.forEach((sp, k) => { const u = sp.userData; sp.position.set(u.start.x + weg.x * e * (1.6 + k * .4), u.start.y + e * .9, u.start.z + weg.z * e * (1.6 + k * .4));
            sp.scale.set(u.g * (1 + e * .5), u.g * .62 * (1 + e * .5), 1); sp.material.opacity = .97 * (1 - f); }); },
          () => liste.forEach(sp => { wolkenGruppe.remove(sp); sp.material.dispose(); }));
      }
    }
    if (kundeMarke){ welt.remove(kundeMarke); kundeMarke = null; }
    if (s.kunde && !s.sicht.has(s.kunde.ziel)){ kundeMarke = kundschafterMarke(); kundeMarke.position.copy(kundeZiel(s)); welt.add(kundeMarke); }
    // Rauch über Hütten, Räucherhaus, Ofen
    for (const sp of rauch) welt.remove(sp);
    rauch = [];
    for (const [i, e] of gebaut){ const teil = e.obj.children[0]; if (!teil?.userData.rauch) continue;
      const p = pos(i); for (let k = 0; k < 3; k++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:rauchTex, color:lin("#eef2f4"), transparent:true, depthWrite:false}));
        sp.userData = {x:p.x, y:hoehe[i] + teil.userData.rauch * (teil.scale.y || 1), z:p.z, t:k / 3}; welt.add(sp); rauch.push(sp); } }
    // Leute (bis 16): Rollen verteilt die Schleife jedes Bild (Feuer, Gebäude, Fällen)
    const soviel = Math.min(s.leute, 16);
    const ep = s.heute ? 5 : s.epoche || 1, axt = s.axt || 0;
    if (leute.length && (leute[0].userData.ep !== ep || leute[0].userData.axt !== axt)) while (leute.length) welt.remove(leute.pop());   // neue Epoche oder neues Beil: neu ausstatten
    while (leute.length > soviel) welt.remove(leute.pop());
    while (leute.length < soviel){
      const k = leute.length, g = figur(k, ep, axt);
      const boot = einbaum(); boot.position.y = -.02; boot.visible = false; g.add(boot);
      const m0 = pos(START()), w = k / 12 * Math.PI * 2 + k, rad = .78 + (k % 3) * .1;
      g.position.set(m0.x + Math.cos(w) * rad, .36, m0.z + Math.sin(w) * rad);
      Object.assign(g.userData, {winkel:w, radius:rad, tempo:(k % 2 ? 1 : -1) * (.1 + (k % 4) * .025), boot, rolle:"", phase:"", uhr:0, k, bootW:k, ep, axt});
      welt.add(g); leute.push(g);
    }
    winterSetzen(s.winter, true);
    // Kamera: das Erreichte plus ein Feld Rand einpassen (mehr sehen: zwei Finger zoomen, wischen)
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const rahmen = new Set(s.err); for (const i of s.err) for (const j of A().nachbarn(i)) rahmen.add(j);
    for (const i of rahmen){ const p = pos(i); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    // Rand .4 statt .15 (22.12.2026): Die Mitte der Randfelder lag fast am Bildrand – Pfeile auf dem Handy halb abgeschnitten;
    // .6 zeigte alles, machte die Insel am Handy aber 15 % kleiner
    kameraZiel = {x:(x0 + x1) / 2, z:(z0 + z1) / 2 + .2, b:(x1 - x0) / 2 + .4, t:(z1 - z0) / 2 + .6};
    // Neues Gebäude weit vom Bildmittelpunkt: Kamera schwenkt sanft hin (Wischen bleibt frei)
    if (fokusFeld >= 0){ const p = pos(fokusFeld), dx = p.x - (kameraZiel.x + versatz.x), dz = p.z - (kameraZiel.z + versatz.z);
      if (Math.hypot(dx, dz) > 1.6){ versatz.x = Math.max(-7, Math.min(7, versatz.x + dx * .7)); versatz.z = Math.max(-12, Math.min(8, versatz.z + dz * .7)); }
      fokusFeld = -1; }
  }

  function winterSetzen(an, sofort){
    if (istWinter === an && !sofort) return;
    istWinter = an;
    const f = FARBEN[an ? "winter" : "sommer"];
    for (const k of ["l", "g", "w", "d", "b", "f", "e", "h", "nebel"]) mat[k].color.copy(lin(f[k]));
    mat.seiteNebel.color.copy(lin(an ? "#d0dbe0" : "#c3d2d9"));
    nadelMat.forEach((m, k) => m.color.copy(lin(f.nadel[k])));
    if (schneeKappen) schneeKappen.visible = an;
    mat.gras.color.copy(lin(an ? "#c9d4cc" : "#6f9a3e")); mat.grasHell.color.copy(lin(an ? "#dfe6e2" : "#9bbd4f")); mat.busch.color.copy(lin(an ? "#a9b9ad" : "#4b8a37"));
    mat.fleck.color.copy(lin(an ? "#d5dcdf" : "#a98b57")); mat.farn.color.copy(lin(an ? "#9a8f72" : "#4f8a34")); mat.platz.color.copy(lin(an ? "#d6d3cc" : "#b0915d")); mat.pfad.color.copy(lin(an ? "#cdc7bc" : "#a3845a")); mat.moos.color.copy(lin(an ? "#dbe2e5" : "#3f7030"));
    nurSommer.forEach(m => { m.visible = !an; });
    if (laubMesh) laubMesh.visible = !an; if (aesteMesh) aesteMesh.visible = an; mat.sand.color.copy(lin(an ? "#e4e9ec" : "#e6d4a2"));
    gebGruppe.traverse(o => { if (o.userData.schnee) o.visible = an; if (o.userData.sommer) o.visible = !an; });
    mat.wasser.color.copy(lin(an ? "#6aa6c9" : "#3f95c9"));

  }

  /* ---------- Licht je Jahreszeit: Sommer hell, gegen Ende warm-golden mit buntem Laub, Winter kühl-blau ---------- */
  const STIMMUNG = {
    sommer:{sonne:"#ffe2b8", si:1.25, himmel:"#a9cbd8", oben:"#e8f4ff", laub:"#4f9a3c"},
    herbst:{sonne:"#ffbd78", si:1.12, himmel:"#c7c3a6", oben:"#ffe6c8", laub:"#c9812c"},
    winter:{sonne:"#e3ecff", si:1.05, himmel:"#c9dbe3", oben:"#e4eeff", laub:"#9aa58f"}};
  const _c1 = new THREE.Color(), _c2 = new THREE.Color();
  let herbstAnteil = 0;
  function stimmung(s, dt){
    const winter = !!istWinter, f = s && s.jahr >= 0 && s.jahr <= 1 ? s.jahr : 0;
    const h = winter ? 0 : Math.min(1, Math.max(0, (f - .62) / .3));
    const k = Math.min(1, dt * 1.5);
    herbstAnteil += (h - herbstAnteil) * k;
    const a = winter ? STIMMUNG.winter : STIMMUNG.sommer, b = winter ? STIMMUNG.winter : STIMMUNG.herbst, m = winter ? 0 : herbstAnteil;
    const misch = (x, y, ziel, w = 1) => { _c1.copy(lin(x)).lerp(_c2.copy(lin(y)), m * w); ziel.lerp(_c1, k); };
    misch(a.sonne, b.sonne, sonne.color);
    sonne.intensity += ((a.si + (b.si - a.si) * m) - sonne.intensity) * k;
    misch(a.himmel, b.himmel, szene.background, .8); szene.fog.color.copy(szene.background);
    misch(a.oben, b.oben, hell.color);
    misch(a.laub, b.laub, laubMat.color);
  }

  /* ---------- Kamera: von Süden, leicht schräg, passt das Erkundete ein ---------- */
  const richtung = new THREE.Vector3(.2, .78, .7).normalize();
  function kameraFuehren(dt, sofort){
    if (!kameraZiel) return;
    // Einpassen in die freie Fläche (nicht in die ganze Leinwand)
    const t0 = Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2));
    const vf = Math.atan(t0 * fenster.h / fenster.H), hf = Math.atan(t0 * fenster.w / fenster.H);
    // Quer (PC, Schul-Beamer 720p): Höhe ganz einpassen – mit .78 lagen die Pfeile am oberen Rand halb ausserhalb
    // (22.12.2026, Premium-Liste). Hochkant (Handy) bestimmt die Breite, dort bleibt es wie bisher.
    const hoch = fenster.w > fenster.h ? .98 : .78;
    const abstand = Math.min(26, Math.max(kameraZiel.b / Math.tan(hf), kameraZiel.t * hoch / Math.tan(vf), 6)) * zoom;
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
    g.userData = {pfeil,rand};
    szene.add(g);
    return g;
  }

  // Bauplatzqualität: dünne Ränder für alle möglichen Orte, grüne Ränder und
  // kurze Ertragsangaben für die besten. Geometrien und Sprites werden wiederverwendet.
  function bauplatzNeu(){
    const ring = new THREE.Mesh(bauplatzGeo.normal, bauplatzMat.normal);
    ring.rotation.set(-Math.PI/2,0,Math.PI/6); ring.renderOrder=8;
    const label = new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthTest:false,depthWrite:false}));
    label.renderOrder=10; label.scale.set(1.40,.42,1);
    szene.add(ring,label); return {ring,label,text:""};
  }
  function bauplatzTextur(text){
    const c=document.createElement("canvas"); c.width=256;c.height=64; const x=c.getContext("2d");
    x.fillStyle="#183a27"; x.strokeStyle="#77ed9b"; x.lineWidth=4;
    x.beginPath(); x.roundRect(3,3,250,58,14); x.fill(); x.stroke();
    x.font="800 29px sans-serif"; x.textAlign="center"; x.textBaseline="middle"; x.fillStyle="#fff"; x.fillText(text,128,32,239);
    const tex=new THREE.CanvasTexture(c); tex.encoding=THREE.sRGBEncoding; return tex;
  }
  function bauplaetzeZeigen(s){
    const felder=fest ? [] : (s.bauplatzAnzeige?.felder || []).filter(f=>s.sicht.has(f.i));
    while(bauplatzObj.length<felder.length) bauplatzObj.push(bauplatzNeu());
    bauplatzObj.forEach((o,k)=>{
      const f=felder[k]; o.ring.visible=!!f && f.i!==s.auswahl;
      o.label.visible=!!f?.label;
      if(!f) return;
      const p=pos(f.i), y=hoehe[f.i]||.34;
      o.ring.geometry=f.gut?bauplatzGeo.gut:bauplatzGeo.normal;
      o.ring.material=f.gut?bauplatzMat.gut:bauplatzMat.normal; o.ring.position.set(p.x,y+.028,p.z);
      if(f.label!==o.text){o.label.material.map?.dispose();o.label.material.map=f.label?bauplatzTextur(f.label):null;o.label.material.needsUpdate=true;o.text=f.label;}
      if(f.label) o.label.position.set(p.x,y+.26,p.z);
    });
  }

  // Geräusche: das Hacken kommt hier aus den Figuren (im Takt der Arme); Umgebung und Ereignisse macht siedlung.js für 2D und 3D
  const tonZuletzt = {};
  function tonBald(art, laut){ const jetzt = performance.now(); if (document.hidden || window.__erzweltSiedlung?.tonErlaubt?.() === false || jetzt - (tonZuletzt[art] || 0) < 220) return; tonZuletzt[art] = jetzt; window.__erzweltErfolgFeier?.dorfTon?.(art, laut); }
  // Holzvorrat sichtbar: zuerst füllt sich der Platz am Feuer, dann die Holzlager (alle gleich)
  function beigenFuellen(s){
    if (s.holz === undefined) return;
    const basis = A().werte.lagerBasis || 60, platz = Math.max(basis, s.holzPlatz || basis);
    const fFeuer = Math.min(1, s.holz / basis), fLager = platz > basis ? Math.max(0, Math.min(1, (s.holz - basis) / (platz - basis))) : 0;
    for (const e of gebaut.values()){
      const teil = e.obj.children[0]; if (!teil) continue;
      teil.traverse(o => { const b = o.userData.beige; if (!b) return;
        const n = Math.round(b.max * (b.art === "feuer" ? fFeuer : fLager));
        if (n !== b.n){ b.n = n; b.meshes.forEach(im => { im.count = n; im.visible = n > 0; }); } });
    }
  }

  /* ---------- Figuren und Tiere ----------
     Teile mit Farbe pro Ecke zu einem einzigen Mesh verschmolzen: eine Figur mit Kleid, Gürtel,
     Kopf und Haar kostet einen Zeichenaufruf (Arme und Beine je einen, weil sie sich bewegen). */
  const _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _eu = new THREE.Euler(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
  const farbLin = {}; let farbMat = null;
  // teile: [Geometrie, Farbe, [x, y, z], [rx, ry, rz], [sx, sy, sz]]
  function farbMesh(teile, schatten = true){
    farbMat ||= new THREE.MeshStandardMaterial({vertexColors:true, roughness:.88, metalness:0, flatShading:true});
    const geos = []; let n = 0;
    for (const [g0, farbe, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]] of teile){
      const g = g0.index ? g0.toNonIndexed() : g0.clone(); g0.dispose();
      g.applyMatrix4(_m4.compose(_v1.set(p[0], p[1], p[2]), _q4.setFromEuler(_eu.set(r[0], r[1], r[2])), _v2.set(s[0], s[1], s[2])));
      g.userData.c = farbLin[farbe] ||= lin(farbe); geos.push(g); n += g.attributes.position.count;
    }
    const pa = new Float32Array(n * 3), na = new Float32Array(n * 3), ca = new Float32Array(n * 3); let k = 0;
    for (const g of geos){ const c = g.userData.c, m = g.attributes.position.count;
      pa.set(g.attributes.position.array, k * 3); na.set(g.attributes.normal.array, k * 3);
      for (let j = (k * 3); j < (k + m) * 3; j += 3){ ca[j] = c.r; ca[j + 1] = c.g; ca[j + 2] = c.b; }
      k += m; g.dispose(); }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute("position", new THREE.BufferAttribute(pa, 3)); bg.setAttribute("normal", new THREE.BufferAttribute(na, 3)); bg.setAttribute("color", new THREE.BufferAttribute(ca, 3));
    bg.computeBoundingSphere();
    const mesh = new THREE.Mesh(bg, farbMat); mesh.castShadow = schatten; mesh.receiveShadow = true; mesh.userData.einzeln = true;
    return mesh;
  }
  const Zy = (rt, rb, h, n = 6) => new THREE.CylinderGeometry(rt, rb, h, n), Ku = (r, w = 7, h = 5) => new THREE.SphereGeometry(r, w, h), Bx = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const Ke = (r, h, n = 5) => new THREE.ConeGeometry(r, h, n), Ik = r => new THREE.IcosahedronGeometry(r, 0);
  const Kappe = (r, teil = .5) => new THREE.SphereGeometry(r, 9, 4, 0, Math.PI * 2, 0, Math.PI * teil);

  // Kleidung je Epoche (ep 1 Steinzeit … 4 Industrialisierung, 5 heute):
  // 1 Jungsteinzeit: Leinen (hell), Leder (braun), mit Krapp oder Wau gefärbt; im Winter Fellmantel und Bärenfellmütze wie Ötzi
  // 2/3 Bronze-/Eisenzeit: Wolltunika (Waid-Blau, Krapp-Rot, Grün), Gürtel mit Bronzeschnalle, Fibel, Wollhose; Eisenzeit
  //     mit gewebten Borten (Kelten); manche mit Umhang; im Winter Wollmantel mit Kapuze
  // 4 um 1870: Männer Hemd, Weste, dunkle Hose, Schirmmütze; Frauen Bluse, langer Rock, Schürze, oft Kopftuch;
  //     im Winter Mantel und Schal bzw. Wolltuch
  // 5 heute: T-Shirt oder Kapuzenpulli, Jeans, Turnschuhe; im Winter Steppjacke und Mütze
  const HAUT = ["#e7b68a", "#d6a072", "#c08a5c", "#efc49a"], HAAR = ["#3b2716", "#5a3a1c", "#241a12", "#7a4e26", "#2e2219"];
  const KLEID = ["#d8c6a0", "#9c6b3e", "#a8573f", "#7d5532", "#c6a24e", "#b58a5a", "#8d8457"], LEDER = ["#6b4a2b", "#5a3c22", "#7a5634"];
  const WOLLE = ["#4f6f95", "#8f3d2c", "#5f7a3d", "#b8913f", "#6d5a48", "#7a4a6a", "#9a7b4f"], WOLLHOSE = ["#6b5a45", "#5a4a3a", "#7a6a52"], BORTE = ["#d8b45a", "#e9e2cf", "#2f4a6b"];
  const HOSE = ["#3d3a3a", "#4a4036", "#3b4250", "#5a4a3a"], HEMD = ["#f1ede2", "#dfe6ea", "#e9dcc4"], WESTE = ["#2f2c2c", "#4b3a2c", "#2e3a4a", "#5a2f2a"];
  const ROCK = ["#3b4250", "#5a2f2a", "#4a4036", "#2f4a3a"], TUCH = ["#a8573f", "#5f7a9a", "#c6a24e", "#7d5532"], MANTEL = ["#2b2a2e", "#4a3a2c", "#3a3f4a"];
  const SHIRT = ["#e05a47", "#3a8fd1", "#f2b632", "#59b36b", "#7b5ea7", "#f08bb0", "#ececec"], JEANS = ["#3d5a80", "#2f4466", "#55708f"], JACKE = ["#d9483b", "#2f6fb0", "#f2b632", "#3d8f5a", "#2b2a2e"];
  // Klinge je Werkzeugstufe (siedlung.axt): Steinbeil, geschliffenes Steinbeil, Kupferbeil, Bronzeaxt, Eisenaxt
  const KLINGE = ["#5f6e66", "#93a19a", "#c87533", "#c9a04a", "#7d868b"];
  function figur(k, ep = 1, beil = 0){
    const haut = HAUT[k % 4], haar = HAAR[(k * 3 + 1) % 5], kleid = KLEID[k % 7], leder = LEDER[k % 3], frisur = k % 4;
    const frau = frisur === 0 || frisur === 3, metall = ep === 2 || ep === 3;
    const g = new THREE.Group(), huefte = new THREE.Group(), koerper = new THREE.Group();
    koerper.position.y = .1; huefte.add(koerper); g.add(huefte);
    // Beine mit Knie: Oberschenkel an der Hüfte, Unterschenkel mit Schuh am Knie (zum Sitzen und Gehen)
    const bein = ep >= 5 ? JEANS[k % 3] : ep === 4 ? HOSE[k % 4] : metall ? WOLLHOSE[k % 3] : leder;
    const schuh = ep >= 5 ? (k % 2 ? "#f4f4f2" : "#2a2a2a") : ep === 4 ? "#1e1a18" : "#3a2818";
    const knie = [];
    const beine = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(s * .021, .1, 0);
      b.add(farbMesh([[Zy(.016, .015, .048, 5), bein, [0, -.024, 0]]]));
      const k = new THREE.Group(); k.position.y = -.047; b.add(k); knie.push(k);
      k.add(farbMesh([[Zy(.015, .013, .044, 5), bein, [0, -.022, 0]], [Bx(.03, .018, .048), schuh, [0, -.043, .008]]])); huefte.add(b); return b; });
    // Kopf (Hals, Gesicht, Augen, Nase) und Frisur
    const kopf = () => [[Zy(.014, .016, .028, 6), haut, [0, .14, 0]], [Ku(.04, 9, 7), haut, [0, .176, 0], [0, 0, 0], [1, 1.06, .98]],
      [Ku(.0065, 5, 3), "#1e150e", [-.014, .181, .036]], [Ku(.0065, 5, 3), "#1e150e", [.014, .181, .036]], [Ku(.009, 5, 3), haut, [0, .17, .04]]];
    // Frisuren aus gerundeten Schalen, die dem Kopf folgen (Kopfmitte 0/.176/0, Radius .04)
    const Schale = (r, phi0, phiL, th0, thL) => new THREE.SphereGeometry(r, 10, 6, phi0, phiL, th0, thL);
    const VORNE = Math.PI / 2, HINTEN = -Math.PI / 2;
    const frisurTeile = [
      // lange Haare: Schale hinten, fällt bis auf die Schultern
      [[Schale(.0445, HINTEN - 1.4, 2.8, .2 * Math.PI, .5 * Math.PI), haar, [0, .176, -.002]],
       [new THREE.CylinderGeometry(.034, .046, .085, 9, 1, true, Math.PI / 2 + .3, Math.PI - .6), haar, [0, .128, -.006]]],
      // Knoten oben hinten mit Band
      [[Ku(.02, 7, 5), haar, [0, .212, -.03]], [new THREE.TorusGeometry(.012, .004, 4, 8), "#8a5f37", [0, .203, -.024], [1.1, 0, 0]]],
      // Vollbart: Schale um Kinn und Wangen, Schnurrbart, kleine Spitze am Kinn
      [[Schale(.0435, VORNE - 1.25, 2.5, .56 * Math.PI, .32 * Math.PI), haar, [0, .176, .002]],
       [Bx(.032, .008, .01), haar, [0, .164, .039], [.15, 0, 0]], [Ke(.014, .022, 5), haar, [0, .132, .03], [Math.PI - .35, 0, 0]]],
      // Zopf: geflochten aus vier Gliedern, mit Band
      [[Ku(.0125, 6, 4), haar, [0, .163, -.046]], [Ku(.0115, 6, 4), haar, [0, .143, -.05]], [Ku(.0105, 6, 4), haar, [0, .124, -.053]],
       [Ku(.0095, 6, 4), haar, [0, .106, -.055]], [Zy(.007, .007, .008, 6), "#a8573f", [0, .095, -.056]], [Ke(.008, .016, 5), haar, [0, .082, -.056], [Math.PI, 0, 0]]]][frisur];
    const haare = [[Kappe(.043), haar, [0, .179, -.004], [-.28, 0, 0]], ...frisurTeile];
    const bart = frisur === 2 ? frisurTeile : [];
    const umhangHinten = (r1, r2, h, y, farbe) => [new THREE.CylinderGeometry(r1, r2, h, 8, 1, true, Math.PI / 2, Math.PI), farbe, [0, y, 0]];
    let rumpf, rumpfWinter, aermel, aermelWinter, aermelLang = false;
    if (ep === 1){
      rumpf = [[Zy(.034, .057, .16, 8), kleid, [0, .05, 0]],
        [Zy(.051, .051, .014, 8), leder, [0, .015, 0]], [Bx(.024, .028, .014), leder, [.032, -.002, .043]],
        ...(k % 3 === 0 ? [[Zy(.03, .058, .052, 8), "#b48a5c", [0, .108, 0]]] : []),                     // Fellkragen
        ...kopf(), ...haare];
      const streifen = []; for (let j = 0; j < 10; j++) streifen.push([new THREE.CylinderGeometry(.042, .064, .175, 2, 1, false, j / 10 * Math.PI * 2, Math.PI / 5), j % 2 ? "#6e4a2c" : "#c79a64", [0, .04, 0]]);
      rumpfWinter = [...streifen, [Zy(.04, .04, .03, 8), "#7a5634", [0, .128, 0]], [Zy(.053, .053, .014, 8), "#3a2818", [0, .015, 0]],
        ...kopf(), [Kappe(.047, .55), "#4a3020", [0, .177, -.003], [-.2, 0, 0]], [new THREE.TorusGeometry(.044, .009, 4, 10), "#5c3d26", [0, .186, -.004], [Math.PI / 2 - .2, 0, 0]],
        ...(frisur === 1 ? [] : frisurTeile)];
      aermel = kleid; aermelWinter = s => s > 0 ? "#6e4a2c" : "#c79a64";
    } else if (metall){
      const w = WOLLE[k % 7], borte = BORTE[k % 3], mantel = ["#4a3f35", "#5a4a3a", "#3f4a3a"][k % 3];
      rumpf = [[Zy(.034, .059, .17, 8), w, [0, .045, 0]],
        [Zy(.052, .052, .013, 8), leder, [0, .015, 0]], [Bx(.016, .016, .008), "#c58a4a", [0, .015, .053]],          // Gürtel mit Bronzeschnalle
        [Ku(.009, 5, 4), "#c58a4a", [.026, .118, .03]],                                                                   // Fibel
        ...(ep === 3 ? [[Zy(.0595, .0595, .014, 8), borte, [0, -.033, 0]], [Zy(.039, .039, .01, 8), borte, [0, .118, 0]]] : []),   // Borten
        ...(k % 3 === 0 ? [umhangHinten(.05, .068, .15, .06, mantel)] : []),
        ...kopf(), ...haare];
      rumpfWinter = [[Zy(.045, .068, .18, 8), mantel, [0, .045, 0]], [Zy(.052, .052, .013, 8), leder, [0, .02, 0]],
        ...kopf(), [Kappe(.047, .58), mantel, [0, .177, -.008], [-.32, 0, 0]], ...bart];
      aermel = w; aermelWinter = () => mantel; aermelLang = true;
    } else if (ep === 4){
      const tuch = TUCH[k % 4], mantel = MANTEL[k % 3];
      if (frau){
        const rock = ROCK[k % 4], kopftuch = k % 4 === 0;
        rumpf = [[Zy(.033, .045, .1, 8), HEMD[k % 3], [0, .085, 0]], [Zy(.045, .085, .18, 10), rock, [0, -.03, 0]],
          [Bx(.06, .13, .006), "#f3efe6", [0, -.02, .066], [-.2, 0, 0]], [Zy(.046, .046, .012, 8), "#f3efe6", [0, .04, 0]],
          ...kopf(), ...(kopftuch ? [[Kappe(.046, .56), tuch, [0, .178, -.006], [-.3, 0, 0]], [Ke(.016, .03, 4), tuch, [0, .15, -.046], [2.6, 0, 0]]] : haare)];
        rumpfWinter = [[Zy(.04, .05, .1, 8), mantel, [0, .085, 0]], [Zy(.045, .085, .18, 10), ROCK[k % 4], [0, -.03, 0]],
          [Zy(.052, .062, .05, 8), tuch, [0, .11, 0]],                                                                    // Wolltuch um die Schultern
          ...kopf(), [Kappe(.047, .56), tuch, [0, .178, -.006], [-.3, 0, 0]]];
      } else {
        const weste = WESTE[k % 4], muetze = [[Zy(.043, .041, .022, 9), "#3b3a3f", [0, .21, -.002]], [Bx(.05, .006, .03), "#2a292d", [0, .2, .04], [.15, 0, 0]]];
        rumpf = [[Zy(.047, .05, .06, 8), bein, [0, .0, 0]], [Zy(.034, .046, .11, 8), HEMD[k % 3], [0, .08, 0]], [Zy(.0365, .048, .085, 8), weste, [0, .085, 0]],
          [Zy(.048, .048, .012, 8), "#2a2522", [0, .03, 0]], [Ku(.005, 4, 3), "#c9b26a", [0, .1, .046]], [Ku(.005, 4, 3), "#c9b26a", [0, .075, .05]],
          ...kopf(), [Kappe(.043), haar, [0, .179, -.004], [-.28, 0, 0]], ...bart, ...(k % 3 !== 1 ? muetze : [])];
        rumpfWinter = [[Zy(.047, .05, .06, 8), bein, [0, .0, 0]], [Zy(.04, .058, .16, 8), mantel, [0, .05, 0]], [new THREE.TorusGeometry(.03, .01, 4, 10), tuch, [0, .132, 0], [Math.PI / 2, 0, 0]],
          ...kopf(), ...bart, ...muetze];
      }
      aermel = frau ? HEMD[k % 3] : HEMD[k % 3]; aermelWinter = () => mantel; aermelLang = true;
    } else {
      const shirt = SHIRT[k % 7], jacke = JACKE[k % 5], pulli = k % 3 === 0;
      rumpf = [[Zy(.047, .05, .06, 8), bein, [0, .0, 0]], [Zy(.034, .049, .11, 8), shirt, [0, .08, 0]], ...(pulli ? [[Kappe(.03, .5), shirt, [0, .125, -.035], [-1.2, 0, 0]], [Bx(.04, .02, .006), shirt, [0, .045, .05]]] : []),
        ...kopf(), ...haare];
      rumpfWinter = [[Zy(.047, .05, .06, 8), bein, [0, .0, 0]], [Zy(.042, .057, .125, 8), jacke, [0, .07, 0]], ...[.03, .07, .11].map(y => [Zy(.058 - (y - .03) * .2, .058 - (y - .03) * .2, .008, 8), jacke, [0, y, 0]]),
        ...kopf(), [Kappe(.046, .5), ["#2b2a2e", "#d9483b", "#f2b632"][k % 3], [0, .182, -.004], [-.15, 0, 0]], ...bart];
      aermel = shirt; aermelWinter = () => jacke; aermelLang = pulli;
    }
    const sommer = farbMesh(rumpf), winter = farbMesh(rumpfWinter);
    winter.visible = false; koerper.add(sommer, winter);
    // Arme: Schulter als Drehpunkt; kurzer oder langer Ärmel, im Winter Mantel- oder Fellärmel
    const arme = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * .047, .113, 0); a.rotation.z = s * .12;
      const so = farbMesh(aermelLang ? [[Zy(.0145, .012, .09, 5), aermel, [0, -.045, 0]], [Ku(.014, 5, 4), haut, [0, -.1, .002]]]
        : [[Zy(.0145, .013, .046, 5), aermel, [0, -.022, 0]], [Zy(.012, .011, .056, 5), haut, [0, -.07, 0]], [Ku(.014, 5, 4), haut, [0, -.1, .002]]]);
      const wi = farbMesh([[Zy(.017, .015, .09, 5), aermelWinter(s), [0, -.045, 0]], [Ku(.014, 5, 4), haut, [0, -.1, .002]]]); wi.visible = false;
      a.add(so, wi); a.userData = {so, wi}; koerper.add(a); return a; });
    // Werkzeug in der rechten Hand: Steinbeil, Grabstock/Hirtenstab, Tonkrug; Bogen und Köcher auf dem Rücken
    const hand = arme[1];
    const axt = farbMesh([[Zy(.007, .008, .19, 4), "#8a5f37", [0, -.1, .075], [Math.PI / 2, 0, 0]], [Bx(.014, beil >= 2 ? .056 : .05, beil >= 2 ? .036 : .03), KLINGE[Math.min(4, beil)], [0, -.096, beil >= 2 ? .158 : .155]], [Bx(.018, .02, .03), "#6b4a2b", [0, -.1, .15]]]);
    const stock = farbMesh([[Zy(.007, .008, .34, 4), "#7a5634", [0, -.07, .02], [.12, 0, 0]]]);
    const krug = farbMesh([[Ku(.03, 7, 5), "#a8613a", [0, -.135, .01], [0, 0, 0], [1, 1.15, 1]], [Zy(.015, .02, .025, 6), "#a8613a", [0, -.1, .01]]]);
    for (const w of [axt, stock, krug]){ w.visible = false; hand.add(w); }
    const ruecken = farbMesh([[new THREE.TorusGeometry(.1, .006, 3, 10, Math.PI), "#6b4a2b", [-.005, .05, -.06], [0, 0, Math.PI / 2 + .5], [.42, 1, 1]],
      [Zy(.017, .014, .11, 6), "#7a5634", [.03, .075, -.055], [0, 0, -.35]], [Zy(.004, .004, .05, 3), "#d8c6a0", [.047, .14, -.055], [0, 0, -.35]]]);
    ruecken.visible = false; koerper.add(ruecken);
    const scheit = farbMesh([[Zy(.03, .034, .26, 6), "#9c6b3e", [0, .085, .075], [0, 0, Math.PI / 2]], [Zy(.028, .028, .262, 6), "#e0bb84", [0, .085, .075], [0, 0, Math.PI / 2], [.6, 1, .6]]]);
    scheit.visible = false; koerper.add(scheit);
    g.userData = {huefte, koerper, beine, knie, arme, kleid:{sommer, winter}, werkzeug:{axt, stock, krug, ruecken}, scheit};
    return g;
  }
  function figurZeigen(u, was){ for (const [n, w] of Object.entries(u.werkzeug)) w.visible = n === was || (n === "ruecken" && was === "bogen"); }
  // Haltung: Hüfte (Sitzen), Beine, Arme (vor/zurück, seitlich), Oberkörper beugen
  function haltung(u, sitz, bl, br, al, ar, beugen, seit = .12){
    u.huefte.position.y = sitz ? -.006 : 0; u.beine[0].rotation.x = bl; u.beine[1].rotation.x = br;
    // Knie: beim Sitzen Unterschenkel senkrecht, beim Gehen leicht gebeugt, wenn das Bein hinten ist
    u.knie[0].rotation.x = sitz ? -bl : Math.max(0, bl) * .9; u.knie[1].rotation.x = sitz ? -br : Math.max(0, br) * .9;
    u.arme[0].rotation.x = al; u.arme[1].rotation.x = ar; u.arme[0].rotation.z = -seit; u.arme[1].rotation.z = seit; u.koerper.rotation.x = beugen;
  }

  // Tiere (Blick nach +x): Schaf, Ziege, Rind, Reh, Wildschwein, Steinbock, Hund
  function tier(art, v = 0){
    const beine = (x, z, h, r, f) => [[x, z], [x, -z], [-x, z], [-x, -z]].map(([a, b]) => [Zy(r, r * .85, h, 4), f, [a, h / 2, b]]);
    const ohren = (x, y, z, f, kipp = .5) => [[Ke(.012, .035, 4), f, [x, y, z], [kipp, 0, -.3]], [Ke(.012, .035, 4), f, [x, y, -z], [-kipp, 0, -.3]]];
    let t;
    if (art === "schaf"){ const w = ["#f1ebdc", "#e2d8c4", "#5a4a3e"][v % 3], gesicht = v % 3 === 2 ? "#2e2620" : "#3a302a";
      t = [...beine(.055, .034, .09, .011, "#3a302a"), [Ik(.075), w, [0, .135, 0], [0, 0, 0], [1.45, 1, 1.05]], [Ik(.05), w, [-.06, .17, .03]], [Ik(.05), w, [.045, .18, -.025]], [Ik(.045), w, [-.09, .14, -.03]],
        [Ku(.033, 6, 5), gesicht, [.125, .165, 0], [0, 0, -.3], [1.35, 1, .9]], [Ik(.03), w, [.1, .195, 0]], [Bx(.034, .01, .016), gesicht, [.112, .182, .036], [0, .5, .3]], [Bx(.034, .01, .016), gesicht, [.112, .182, -.036], [0, -.5, .3]]]; }
    else if (art === "ziege" || art === "steinbock"){ const bock = art === "steinbock", f = bock ? "#8a7a66" : ["#8b6a4a", "#d9cdb8", "#4e3d30"][v % 3], d = bock ? "#5e5244" : "#3a2c20";
      t = [...beine(.06, .03, .12, .01, d), [Ku(.07, 8, 6), f, [0, .16, 0], [0, 0, 0], [1.45, .82, .72]], [Zy(.024, .03, .09, 5), f, [.085, .2, 0], [0, 0, -.75]],
        [Bx(.075, .042, .04), f, [.135, .235, 0], [0, 0, -.45]], [Ke(.012, .04, 4), d, [.165, .195, 0], [0, 0, Math.PI]], [Ke(.012, .04, 4), f, [-.1, .2, 0], [0, 0, .6]], ...ohren(.11, .245, .025, f, 1.1),
        ...(bock ? [[new THREE.TorusGeometry(.075, .011, 4, 8, Math.PI * .85), "#6b5d4c", [.06, .25, .016], [0, -.1, .4]], [new THREE.TorusGeometry(.075, .011, 4, 8, Math.PI * .85), "#6b5d4c", [.06, .25, -.016], [0, .1, .4]]]
          : [[Ke(.009, .07, 4), "#cfc3a8", [.105, .285, .014], [0, .25, .75]], [Ke(.009, .07, 4), "#cfc3a8", [.105, .285, -.014], [0, -.25, .75]]])]; }
    else if (art === "rind"){ const f = "#7a4a2c";
      t = [...beine(.085, .05, .14, .016, "#4e3220"), [Ku(.1, 8, 6), f, [0, .21, 0], [0, 0, 0], [1.55, .88, .78]], [Bx(.09, .075, .07), f, [.185, .235, 0], [0, 0, -.35]], [Bx(.045, .05, .062), "#c9a88a", [.23, .205, 0], [0, 0, -.35]],
        [Zy(.008, .006, .09, 4), "#eadfc6", [.17, .29, .05], [1.05, 0, -.3]], [Zy(.008, .006, .09, 4), "#eadfc6", [.17, .29, -.05], [-1.05, 0, -.3]], ...ohren(.17, .265, .045, f, 1.4),
        [Zy(.006, .006, .14, 3), f, [-.165, .17, 0], [0, 0, -.25]], [Ku(.016, 5, 4), "#3a2618", [-.18, .1, 0]]]; }
    else if (art === "reh"){ const f = "#a86b3c";
      t = [...beine(.06, .028, .17, .009, "#6b4a2b"), [Ku(.07, 8, 6), f, [0, .215, 0], [0, 0, 0], [1.6, .8, .68]], [Ku(.03, 6, 4), "#f2e6d0", [-.105, .225, 0]], [Zy(.02, .026, .11, 5), f, [.09, .28, 0], [0, 0, -.45]],
        [Ku(.032, 7, 5), f, [.14, .335, 0], [0, 0, -.2], [1.45, 1, .85]], [Ku(.01, 4, 3), "#2a1e14", [.185, .328, 0]], ...ohren(.13, .37, .022, f, .6)]; }
    else if (art === "wildschwein"){ const f = "#4a3a2e";
      t = [...beine(.06, .04, .08, .015, "#2e241c"), [Ku(.09, 8, 6), f, [0, .135, 0], [0, 0, 0], [1.5, .95, .85]], [Bx(.2, .03, .02), "#2a2018", [-.01, .215, 0]],
        [Ke(.065, .14, 6), f, [.15, .13, 0], [0, 0, -Math.PI / 2]], [Zy(.02, .02, .014, 6), "#c9a08a", [.225, .128, 0], [0, 0, Math.PI / 2]],
        [Ke(.006, .03, 3), "#f4efe4", [.2, .11, .022], [0, 0, -.6]], [Ke(.006, .03, 3), "#f4efe4", [.2, .11, -.022], [0, 0, -.6]], ...ohren(.12, .19, .03, f, .4), [Zy(.004, .004, .07, 3), f, [-.14, .13, 0], [0, 0, -.4]]]; }
    else { const f = ["#8a7258", "#c9b08a", "#4a3e34"][v % 3];   // Hund
      t = [...beine(.05, .028, .09, .011, f), [Ku(.055, 8, 6), f, [0, .12, 0], [0, 0, 0], [1.6, .82, .74]], [Ku(.036, 7, 5), f, [.1, .165, 0]], [Bx(.045, .026, .028), f, [.14, .155, 0]],
        [Ku(.008, 4, 3), "#1e150e", [.163, .162, 0]], ...ohren(.095, .2, .018, f, .25), [Zy(.008, .005, .08, 4), f, [-.1, .16, 0], [0, 0, .9]]]; }
    return farbMesh(t);
  }

  /* ---------- Leute bei der Arbeit ----------
     Rollen aus dem Spielstand: wer ein Gebäude besetzt, steht dort und arbeitet; freie Leute
     fällen den ersten Baum der Liste und tragen Holz zum nächsten Lager; alle anderen sind am Feuer. */
  const zielPunkt = (i, k, r = .5) => { const p = pos(i), a = 1.1 + k * 1.3; return [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r * .8 + .15]; };
  /* Wege: Liegt ein Gebäude auf der geraden Linie, geht die Person über den Ring um den Feuerplatz
     (Radius .95 – dort steht nie ein Gebäude) bis auf die Seite des Ziels und dann hin.
     Unterwegs: Abstand zu anderen Leuten halten; wer 1,6 s nicht näher kommt, weicht seitlich aus
     (abwechselnd links/rechts); nach 4 Versuchen wird der Wegpunkt übersprungen – niemand läuft ewig auf der Stelle. */
  let hindernisse = [];
  const abstandZurStrecke = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l));
    return Math.hypot(px - ax - t * dx, pz - az - t * dz); };
  const wegFrei = (ax, az, bx, bz) => !hindernisse.some(([hx, hz, r]) => Math.hypot(hx - bx, hz - bz) > .6 && Math.hypot(hx - ax, hz - az) > .6 && abstandZurStrecke(hx, hz, ax, az, bx, bz) < r);
  /* Wasser und Berge: Führt die gerade Linie über Wasser (ohne Brücke) oder Fels, geht die Person über die Felder
     des Dorfs (Breitensuche, Wegpunkte auf den Kanten zwischen zwei Feldern) – niemand läuft über den Bach. */
  function feldWeg(px, pz, x, z){
    const s = A().zustand3d(), a = feldBeiPunkt(px, pz), b = feldBeiPunkt(x, z);
    if (a < 0 || b < 0 || a === b) return null;
    const nahe = new Set(s.err); for (const i of s.err) for (const j of A().nachbarn(i)) nahe.add(j);
    const geht = i => i === a || i === b || (i >= 0 && nahe.has(i) && s.typ[i] !== "f" && (s.typ[i] !== "b" || s.geb[i] === "bruecke"));
    // Brücke nur längs: betreten und verlassen über ihre beiden Endfelder; gerade Linien quer übers Brückenfeld gelten nicht
    const enden = new Map(), endeVon = i => { if (!enden.has(i)) enden.set(i, brueckeAchse(i, s).enden); return enden.get(i); };
    const kante = (i, j) => (s.geb[i] !== "bruecke" || endeVon(i).includes(j)) && (s.geb[j] !== "bruecke" || endeVon(j).includes(i));
    const n = Math.ceil(Math.hypot(x - px, z - pz) / .12);
    let frei = true;
    for (let k = 1; k < n && frei; k++){ const f = feldBeiPunkt(px + (x - px) * k / n, pz + (z - pz) * k / n); frei = geht(f) && s.geb[f] !== "bruecke"; }
    if (frei) return null;
    const von = new Map([[a, -1]]), weg = [a];
    while (weg.length && !von.has(b)){ const i = weg.shift(); for (const j of A().nachbarn(i)) if (!von.has(j) && geht(j) && kante(i, j)){ von.set(j, i); weg.push(j); } }
    if (!von.has(b)) return null;
    const felder = []; for (let i = b; i !== -1; i = von.get(i)) felder.unshift(i);
    const punkte = [];
    for (let k = 1; k < felder.length; k++){ const p = pos(felder[k - 1]), q = pos(felder[k]); punkte.push([(p.x + q.x) / 2, (p.z + q.z) / 2]);
      if (s.geb[felder[k]] === "bruecke" && k < felder.length - 1) punkte.push([q.x, q.z]); }   // über die Plattform in der Mitte (Knick)
    punkte.push([x, z]);
    return punkte;
  }
  function route(m, x, z){
    const px = m.position.x, pz = m.position.z;
    const ueberFelder = feldWeg(px, pz, x, z);
    if (ueberFelder) return ueberFelder;
    if (wegFrei(px, pz, x, z)) return [[x, z]];
    const f = pos(START()), R = .95, a1 = Math.atan2(pz - f.z, px - f.x), a2 = Math.atan2(z - f.z, x - f.x);
    let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const n = Math.max(1, Math.ceil(Math.abs(d) / (Math.PI / 6))), punkte = [];
    for (let k = 0; k <= n; k++) punkte.push([f.x + Math.cos(a1 + d * k / n) * R, f.z + Math.sin(a1 + d * k / n) * R]);
    punkte.push([x, z]);
    return punkte;
  }
  function laufen(m, x, z, dt, tempo = .9){
    const u = m.userData;
    if (!u.weg || Math.hypot(u.weg.x - x, u.weg.z - z) > .12) u.weg = {x, z, punkte:route(m, x, z), uhr:0, best:Infinity, haenger:0, seite:u.k % 2 ? 1 : -1};
    const W = u.weg;
    W.punkte[W.punkte.length - 1] = [x, z];   // Ziel darf sich langsam bewegen (Schlendern ums Feuer)
    const [px, pz] = W.punkte[0], istZiel = W.punkte.length === 1;
    const d = Math.hypot(px - m.position.x, pz - m.position.z);
    if (d < .04){ if (istZiel) return true; W.punkte.shift(); W.best = Infinity; W.uhr = 0; return false; }
    W.uhr += dt;
    if (d < W.best - .08){ W.best = d; W.uhr = 0; }
    else if (W.uhr > 1.6){
      W.uhr = 0; W.best = Infinity;
      if (++W.haenger >= 4){ W.haenger = 0; if (istZiel){ W.punkte = [[x, z]]; const hx = m.position.x + (px - m.position.x) * .5, hz = m.position.z + (pz - m.position.z) * .5, hf = feldBeiPunkt(hx, hz);
        if (!laufZustand || laufZustand.typ[hf] !== "b" || laufZustand.geb[hf] === "bruecke" || hf === feldBeiPunkt(x, z)){ m.position.x = hx; m.position.z = hz; } }   /* der Sprung landet nie im Wasser */ else W.punkte.shift(); return false; }
      const a = Math.atan2(px - m.position.x, pz - m.position.z) + W.seite * Math.PI / 2.4;
      W.seite = -W.seite;
      W.punkte.unshift([m.position.x + Math.sin(a) * .35, m.position.z + Math.cos(a) * .35]);
      return false;
    }
    // Richtung zum Wegpunkt + sanft weg von anderen Leuten (nicht kurz vor dem Ziel)
    let dx = (px - m.position.x) / d, dz = (pz - m.position.z) / d;
    if (d > .2) for (const o of leute){
      if (o === m || !o.visible) continue;
      const ox = m.position.x - o.position.x, oz = m.position.z - o.position.z, r = Math.hypot(ox, oz);
      if (r > 1e-4 && r < .17){ const k = (.17 - r) / .17 * 1.4; dx += ox / r * k; dz += oz / r * k; }
    }
    let l = Math.hypot(dx, dz) || 1;
    const sch = Math.min(d, tempo * dt);
    // Nie seitlich ins Wasser: Ausweichen (andere Leute, Seitwärtsschritt beim Hängen) schob Leute neben der Brücke
    // übers Wasserfeld. Ein Wasserfeld ohne Brücke nur, wenn das Ziel selbst dort liegt (z. B. Boot am Steg).
    const sz = laufZustand;
    if (sz){
      const nass = f => f >= 0 && sz.typ[f] === "b" && sz.geb[f] !== "bruecke";
      const neu = feldBeiPunkt(m.position.x + dx / l * sch, m.position.z + dz / l * sch);
      if (nass(neu) && !nass(feldBeiPunkt(m.position.x, m.position.z)) && feldBeiPunkt(x, z) !== neu){
        dx = (px - m.position.x) / d; dz = (pz - m.position.z) / d; l = 1;   // ohne Ausweichen direkt zum Wegpunkt
        if (nass(feldBeiPunkt(m.position.x + dx * sch, m.position.z + dz * sch)) && feldBeiPunkt(px, pz) !== feldBeiPunkt(m.position.x + dx * sch, m.position.z + dz * sch)) return false;   // stehen bleiben, Hänger-Logik sucht einen anderen Weg
      }
    }
    m.position.x += dx / l * sch; m.position.z += dz / l * sch;
    m.rotation.y = Math.atan2(dx, dz);
    return false;
  }
  // Holzfäller: die Spiellogik wählt Wald und Fussweg; die Figur folgt den Feldmitten.
  // Kein Ausweichsprung und kein Luftlinien-Fallback über unbebautes Wasser.
  function holzfaellerLaufen(m, s, haus, ziel, dt){
    const u = m.userData, von = feldBeiPunkt(m.position.x, m.position.z);
    const signatur = s.typ + JSON.stringify(s.geb);
    let w = u.holzWeg;
    if (!w || w.ziel !== ziel || w.haus !== haus || w.signatur !== signatur){
      const route = von === haus && s.holzwege[haus]?.at(-1) === ziel ? s.holzwege[haus] : s.holzFussWeg(von, ziel);
      if (!route){ u.holzWeg = null; return null; }  // z. B. eine inzwischen abgerissene Brücke
      const punkte = route.map(i => { const p = pos(i); return [p.x, p.z]; });
      u.holzWeg = w = {ziel, haus, signatur, punkte};
    }
    if (!w.punkte.length) return true;
    const [x,z] = w.punkte[0], dx = x - m.position.x, dz = z - m.position.z, d = Math.hypot(dx,dz);
    if (d < .025){ w.punkte.shift(); return !w.punkte.length; }
    const schritt = Math.min(d, 1.15 * dt);
    m.position.x += dx / d * schritt; m.position.z += dz / d * schritt;
    m.rotation.y = Math.atan2(dx,dz);
    return false;
  }
  let laufZustand = null;   // Zustand des Dorfs für laufen() (gesetzt in leuteFuehren)
  const _sitz = new THREE.Vector3();
  function sitzPlaetze(){
    const teil = gebaut.get(START())?.obj.children[0];
    if (!teil || !teil.userData.flammen) return [];
    teil.updateMatrixWorld(true);
    return SITZE.map(a => { teil.localToWorld(_sitz.set(Math.cos(a) * .58, 0, Math.sin(a) * .58)); welt.worldToLocal(_sitz); return {x:_sitz.x, z:_sitz.z}; });
  }
  // Werkzeug je Gebäude, an dem jemand arbeitet
  const WERKZEUG = {holzfaeller:"axt", feld:"stock", brunnen:"krug", stall:"stock", jaeger:"bogen", mine:"axt", grube:"axt", koehler:"stock", rennofen:"stock", schmiede:"axt", dampf:"stock"};
  function leuteFuehren(s, dt, t){
    if (!leute.length) return;
    laufZustand = s;
    // Besuch «heute»: keine Steinzeit-Leute im heutigen Dorf
    if (leute[0].visible === !!s.heute) leute.forEach(m => { m.visible = !s.heute; });
    if (s.heute) return;
    const still = ruhig(), feuer = pos(START()), y0 = (hoehe[START()] || .34) + .01, winter = !!istWinter;
    const rollen = [];
    for (const i of s.besetzt || []) if (s.sicht.has(i)) rollen.push("geb:" + i);
    // je 2 Leute pro Baum, wie in der Spiellogik (siedlung.js: proBaum)
    const baeume = (s.liste || []).filter(i => s.sicht.has(i) && "wd".includes(s.typ[i]));
    for (let k = 0; k < Math.min(s.frei || 0, 6) && baeume[k >> 1] !== undefined; k++) rollen.push("fall:" + baeume[k >> 1]);
    const lager = [START(), ...Object.keys(s.geb).map(Number).filter(i => s.geb[i] === "lager")];
    const sitze = sitzPlaetze(); let amFeuer = 0;
    hindernisse = Object.keys(s.geb).map(Number).filter(i => s.sicht.has(i) && !["bruecke", "steg"].includes(s.geb[i])).map(i => { const p = pos(i); return [p.x, p.z, i === START() ? .45 : .5]; });
    leute.forEach((m, k) => {
      const u = m.userData, rolle = rollen[k] || "feuer";
      if (u.rolle !== rolle){ u.rolle = rolle; u.warDa = false; u.phase = "hin"; u.uhr = 0; u.scheit.visible = false; u.boot.visible = false; u.holzWeg = null; figurZeigen(u, ""); }
      if (u.winter !== winter){ u.winter = winter; u.kleid.sommer.visible = !winter; u.kleid.winter.visible = winter;
        for (const a of u.arme){ a.userData.so.visible = !winter; a.userData.wi.visible = winter; } }
      const [art, nr] = rolle.split(":"), i = +nr, tk = t + u.k * .61;
      let gehend = false, pose = "stehen";
      if (art === "feuer"){
        const sitz = sitze[amFeuer++];
        if (sitz){
          // die ersten drei sitzen auf den Stämmen und wärmen die Hände
          if (u.phase === "hin" && !still){ gehend = !laufen(m, sitz.x, sitz.z, dt, .6); if (!gehend) u.phase = "sitzt"; }
          else { m.position.x = sitz.x; m.position.z = sitz.z; u.phase = "sitzt"; }
          if (!gehend){ m.rotation.y = Math.atan2(feuer.x - m.position.x, feuer.z - m.position.z); pose = "sitzen"; }
        } else {
          u.winkel += u.tempo * dt * (still ? 0 : 1);
          const x = feuer.x + Math.cos(u.winkel) * u.radius, z = feuer.z + Math.sin(u.winkel) * u.radius;
          if (u.phase === "hin" && !still){ gehend = !laufen(m, x, z, dt); if (!gehend) u.phase = "da"; }
          else { u.phase = "da"; m.position.x = x; m.position.z = z; m.rotation.y = -u.winkel + (u.tempo > 0 ? 0 : Math.PI); pose = still ? "stehen" : "schlendern"; }
        }
      } else if (art === "geb" && s.geb[i] === "steg"){
        // Fischer: läuft zum Steg, fährt dann im Einbaum Kreise auf dem Wasser davor und paddelt
        const wj = A().nachbarn(i).find(j => s.typ[j] === "b"), c = pos(wj ?? i), p = pos(i);
        if (u.phase === "hin" && !still){ gehend = !laufen(m, p.x + (c.x - p.x) * .45, p.z + (c.z - p.z) * .45, dt); if (!gehend) u.phase = "boot"; }
        else {
          u.phase = "boot"; u.boot.visible = true; u.bootW += dt * (still ? 0 : .35);
          const x = c.x + Math.cos(u.bootW) * .42, z = c.z + Math.sin(u.bootW) * .3;
          m.rotation.y = Math.atan2(-Math.sin(u.bootW) * .42, Math.cos(u.bootW) * .3);
          m.position.x = x; m.position.z = z; pose = "paddeln";
        }
      } else if (art === "geb" && s.geb[i] === "holzfaeller"){
        const weg = s.holzwege[i] || [], sichtbar = weg.findIndex(j => !s.sicht.has(j));
        const ziel = (sichtbar < 0 ? weg.at(-1) : weg[sichtbar - 1]) ?? i;
        const p = pos(ziel);
        figurZeigen(u, "axt");
        let angekommen = true;
        if (still){ m.position.x = p.x; m.position.z = p.z; u.holzWeg = null; }
        else { angekommen = holzfaellerLaufen(m, s, i, ziel, dt); gehend = angekommen === false; }
        if (angekommen && weg.at(-1) === ziel && ziel !== i) pose = "hacken";
      } else if (art === "geb"){
        const [x, z] = zielPunkt(i, u.k, .48), g = s.geb[i];
        if (still){ m.position.x = x; m.position.z = z; }
        else gehend = !laufen(m, x, z, dt);
        figurZeigen(u, WERKZEUG[g] || "");
        if (!gehend){ const p = pos(i); m.rotation.y = Math.atan2(p.x - m.position.x, p.z - m.position.z);
          pose = g === "holzfaeller" || g === "mine" || g === "grube" || g === "schmiede" ? "hacken" : g === "feld" ? "graben" : g === "brunnen" ? "ziehen" : g === "stall" || g === "jaeger" ? "stehen" : "buecken"; }
      } else if (art === "fall"){
        const [hx, hz] = zielPunkt(i, u.k, .62);
        const nah = lager.sort((a, b) => pos(a).distanceToSquared(pos(i)) - pos(b).distanceToSquared(pos(i)))[0], lp = pos(nah);
        if (still){ m.position.x = hx; m.position.z = hz; figurZeigen(u, "axt"); }
        else if (u.phase === "hin"){ figurZeigen(u, "axt"); gehend = !laufen(m, hx, hz, dt); if (!gehend){ u.phase = "hacken"; u.warDa = true; u.uhr = 2.5 + (u.k % 3) * .8; } }
        else if (u.phase === "hacken"){
          const p = pos(i); m.rotation.y = Math.atan2(p.x - m.position.x, p.z - m.position.z); pose = "hacken";
          if ((u.uhr -= dt) <= 0){ u.phase = "tragen"; figurZeigen(u, ""); u.scheit.visible = true; }
        } else if (u.phase === "tragen"){ gehend = !laufen(m, lp.x + (u.k % 3 - 1) * .2, lp.z + .35, dt, .7); if (!gehend){ u.phase = "ab"; u.uhr = .4; u.scheit.visible = false; } }
        else if (u.phase === "ab"){ if ((u.uhr -= dt) <= 0) u.phase = "hin"; pose = "buecken"; }
      }
      // Haltung: Gehen schwingt Arme und Beine gegengleich; Arbeit je nach Ort
      const traegt = u.scheit.visible, schritt = Math.sin(tk * 11), ruhe = still;
      if (gehend && !ruhe) haltung(u, false, schritt * .55, -schritt * .55, traegt ? -1.25 : -schritt * .45, traegt ? -1.25 : schritt * .45, traegt ? -.05 : .06, traegt ? .02 : .12);
      else if (pose === "schlendern"){ const w = Math.sin(tk * 4.5); haltung(u, false, w * .3, -w * .3, -w * .22, w * .22, 0); }
      else if (pose === "sitzen"){ const w = ruhe ? 0 : Math.sin(tk * 1.3) * .12; haltung(u, true, -1.5, -1.4, -1.05 + w, -1.05 - w, -.08, .05); }
      else if (pose === "paddeln"){ const w = ruhe ? 0 : Math.sin(tk * 2.4); haltung(u, true, -1.4, -1.4, -.9 + w * .5, -.9 - w * .5, ruhe ? 0 : w * .1, .1); }
      else if (pose === "hacken" && !ruhe){
        // ausholen (langsam hoch), zuschlagen (schnell runter)
        const f = (tk * 1.15) % 1, hoch = f < .72 ? f / .72 : 1 - (f - .72) / .28;
        if (u.schlag !== undefined && u.schlag < .72 && f >= .72) tonBald("hacken", .8);
        u.schlag = f;
        haltung(u, false, .12, -.12, -.5 - hoch * 1.9, -.4 - hoch * 2.2, f < .72 ? -.05 * hoch : .32 * (1 - hoch), .05);
      }
      else if (pose === "graben" && !ruhe){ const w = Math.max(0, Math.sin(tk * 2.2)); haltung(u, false, .15, -.1, -.7 - w * .4, -.55 - w * .5, .25 + w * .2, .05); }
      else if (pose === "ziehen" && !ruhe){ const w = Math.sin(tk * 2.6); haltung(u, false, 0, 0, -1.7 + w * .45, -1.7 - w * .45, .08, .04); }
      else if (pose === "buecken" && !ruhe){ const w = Math.max(0, Math.sin(tk * 1.6 + u.k)); haltung(u, false, 0, 0, -.35 - w * .6, -.35 - w * .6, w * .45, .08); }
      else haltung(u, false, 0, 0, art === "feuer" && !ruhe ? -.15 : 0, art === "feuer" && !ruhe ? -.15 : 0, 0);
      u.gehend = gehend && !still;
      const imBoot = u.phase === "boot" && art === "geb";
      // Boden unter den Füssen: Höhe des Felds, auf einer Brücke die Bretter (weich nachgeführt, kein Springen an Feldgrenzen)
      const unter = feldBeiPunkt(m.position.x, m.position.z), bodenY = unter < 0 ? y0 : s.geb[unter] === "bruecke" ? (hoehe[unter] || .16) + .27 : s.typ[unter] === "b" ? y0 : (hoehe[unter] || y0) + .01;
      u.bodenY = u.bodenY === undefined ? bodenY : u.bodenY + (bodenY - u.bodenY) * Math.min(1, dt * 10);
      m.position.y = imBoot ? .25 + Math.sin(t * 1.7 + u.k) * .008 : u.bodenY + (gehend && !ruhe ? Math.abs(Math.sin(tk * 11)) * .018 : 0) + (pose === "sitzen" ? .022 : 0);
    });
  }

  /* ---------- Händler (5.12.2026) ----------
     Kommt vom Rand des Erreichten zum Stand (Handelsplatz/Kontor) und wartet dort mit Sprechblase «…» und drei
     Geduld-Wolken. Aussehen je Zeitalter: zu Fuss mit Trage, Ochsenkarren (Scheibenräder), Einbaum, Pferdewagen
     (Speichenräder), Planwagen mit zwei Pferden, Güterzug. Nach dem Handel geht er zurück und verschwindet. */
  const HD_MAT = {plane:M("#f1e9d6"), lok:M("#2f3b44"), lokRot:M("#7a2f2a"), rad:M("#b23a2e"), pferd:M("#7b4a2a"), maehne:M("#2c1b0c"), trage:M("#8a5a32")};
  function pferd3d(){
    const f = "#7b4a2a", d = "#2c1b0c";
    const beine = [[.07, .035], [.07, -.035], [-.07, .035], [-.07, -.035]].map(([x, z]) => [Zy(.011, .009, .16, 4), d, [x, .08, z]]);
    const g = farbMesh([...beine, [Ku(.085, 8, 6), f, [0, .2, 0], [0, 0, 0], [1.5, .8, .7]], [Zy(.026, .034, .13, 5), f, [.1, .26, 0], [0, 0, -.7]],
      [Bx(.11, .045, .045), f, [.16, .3, 0], [0, 0, -.5]], [Bx(.1, .03, .012), d, [.09, .3, 0], [0, 0, -.7]], [Zy(.01, .004, .12, 4), d, [-.14, .17, 0], [0, 0, -.4]]]);
    g.rotation.y = -Math.PI / 2;   // Kopf nach +z (Fahrtrichtung)
    const h = new THREE.Group(); h.add(g); return h;
  }
  function rind3d(){ const g = tier("rind"); g.rotation.y = -Math.PI / 2; const h = new THREE.Group(); h.add(g); return h; }
  function rad3d(r, speichen){
    const g = new THREE.Group();
    if (!speichen){ const s = zyl(r, r, .03, 10, mat.holz); s.rotation.z = Math.PI / 2; g.add(s); return g; }   // Scheibenrad (Bronzezeit)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, .012, 5, 12), mat.holz); ring.rotation.y = Math.PI / 2; g.add(ring);
    for (let k = 0; k < 4; k++){ const s = box(.012, r * 2, .012, mat.holz); s.rotation.x = k * Math.PI / 4; g.add(s); }
    return g;
  }
  function karren3d(speichen, plane){
    const g = new THREE.Group(), r = .085;
    const kasten = box(.22, .07, .3, mat.holz); kasten.position.y = r + .05; g.add(kasten);
    const ladung = box(.16, .06, .2, HD_MAT.trage); ladung.position.y = r + .11; g.add(ladung);
    for (const x of [-.13, .13]){ const rad = rad3d(r, speichen); rad.position.set(x, r, plane ? .08 : 0); g.add(rad);
      if (plane){ const r2 = rad3d(r, speichen); r2.position.set(x, r, -.1); g.add(r2); } }
    if (plane){ const plan = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .34, 10, 1, true, -Math.PI / 2, Math.PI), HD_MAT.plane);
      plan.rotation.x = -Math.PI / 2; plan.position.y = r + .09;   /* Rundung nach oben */ plan.material.side = THREE.DoubleSide; g.add(plan); }
    const deichsel = box(.02, .02, .3, mat.stamm); deichsel.position.set(0, r + .02, .28); g.add(deichsel);
    return g;
  }
  function zug3d(){
    const g = new THREE.Group();
    const kessel = zyl(.07, .07, .3, 10, HD_MAT.lok); kessel.rotation.x = Math.PI / 2; kessel.position.set(0, .14, .12); g.add(kessel);
    const kabine = box(.17, .17, .12, HD_MAT.lokRot); kabine.position.set(0, .17, -.07); g.add(kabine);
    const kamin = zyl(.03, .025, .1, 8, HD_MAT.lok); kamin.position.set(0, .26, .22); g.add(kamin);
    const wagen = box(.18, .13, .3, HD_MAT.plane); wagen.position.set(0, .14, -.36); g.add(wagen);
    for (const z of [.2, .05, -.28, -.44]) for (const x of [-.08, .08]){ const r = zyl(.04, .04, .02, 8, HD_MAT.rad); r.rotation.z = Math.PI / 2; r.position.set(x, .045, z); g.add(r); }
    return g;
  }
  function haendlerModell(art, ep){
    const g = new THREE.Group(), leute3 = [];
    const person = (x, z, sitzt) => { const p = figur(7, ep); p.position.set(x, sitzt ? .14 : 0, z); g.add(p); leute3.push({p, sitzt}); return p; };
    if (art === "fuss"){ const p = person(0, 0); const trage = box(.07, .1, .05, HD_MAT.trage); trage.position.set(0, .24, -.05); p.add(trage); }
    else if (art === "ochsen"){ const o = rind3d(); o.position.z = .42; g.add(o); g.add(karren3d(false, false)); person(.2, .3); }
    else if (art === "boot"){ const b = einbaum(); b.scale.setScalar(1.3); g.add(b); const kiste = box(.06, .05, .08, mat.zinn); kiste.position.set(0, .05, -.12); g.add(kiste); person(0, .06, true).position.y = .02; }
    else if (art === "pferd"){ const p = pferd3d(); p.position.z = .45; g.add(p); g.add(karren3d(true, false)); person(0, -.02, true).position.y = .19; }
    else if (art === "plan"){ for (const x of [-.07, .07]){ const p = pferd3d(); p.position.set(x, 0, .5); g.add(p); } g.add(karren3d(true, true)); person(0, .14, true).position.y = .2; }
    else g.add(zug3d());
    g.userData = {art, ep, leute3, k:99};
    return g;
  }
  // Sprechblase mit «…» und drei Geduld-Wolken als Sprite (Canvas)
  function blasenTextur(geduld){
    const c = document.createElement("canvas"); c.width = 256; c.height = 176; const x = c.getContext("2d");
    const wolke = (cx, cy, an) => { x.globalAlpha = an ? 1 : .3; x.fillStyle = "#fff"; x.strokeStyle = "#5d7f95"; x.lineWidth = 4;
      x.beginPath(); x.arc(cx - 14, cy + 4, 11, 0, Math.PI * 2); x.arc(cx, cy - 4, 15, 0, Math.PI * 2); x.arc(cx + 15, cy + 4, 11, 0, Math.PI * 2); x.fill(); x.stroke(); x.globalAlpha = 1; };
    for (let k = 0; k < 3; k++) wolke(68 + k * 60, 30, k < geduld);
    x.fillStyle = "#fffdf5"; x.strokeStyle = "#3a2a00"; x.lineWidth = 6;
    x.beginPath(); const [bx, by, bw, bh, br] = [40, 62, 176, 76, 22];
    x.moveTo(bx + br, by); x.arcTo(bx + bw, by, bx + bw, by + bh, br); x.arcTo(bx + bw, by + bh, bx, by + bh, br); x.lineTo(142, by + bh); x.lineTo(128, 166); x.lineTo(120, by + bh);
    x.arcTo(bx, by + bh, bx, by, br); x.arcTo(bx, by, bx + bw, by, br); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = "#3a2a00"; for (const px of [96, 128, 160]){ x.beginPath(); x.arc(px, 100, 10, 0, Math.PI * 2); x.fill(); }
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; return tex;
  }
  let haendler3 = null;   // {m, blase, geduld, ziel:[x,z], start:[x,z], geht}
  function haendlerWeg3(s, stand, art){
    const p = pos(stand);
    if (art === "boot"){
      const w = A().nachbarn(stand).find(j => s.typ[j] === "b" && s.geb[j] !== "bruecke");
      if (w !== undefined){ const q = pos(w); return {ziel:[q.x, q.z], start:[q.x - W3 * 2.5, q.z + R * .6], gerade:true}; }
    }
    // Start: erreichtes Feld möglichst weit weg vom Stand («kommt von weit her»)
    // 3–4 Felder vor dem Stand (passt zu den 6 s Anlauf in der 2D-Karte); sonst das weiteste erreichbare Feld
    const land = [...s.err].filter(i => s.typ[i] !== "b" && s.geb[i] !== "bruecke"), d = i => A().abstand(i, stand);
    const rand = land.filter(i => d(i) >= 3 && d(i) <= 4).sort((a, b) => d(b) - d(a) || a - b)[0] ?? land.sort((a, b) => d(b) - d(a))[0];
    const q = pos(rand ?? stand);
    return {ziel:[p.x + .55, p.z + .3], start:[q.x, q.z], gerade:art === "zug"};
  }
  function haendlerFuehren(s, dt, t){
    const h = s.haendler, still = ruhig();
    if (!h && !haendler3) return;
    if (h && haendler3 && (haendler3.m.userData.art !== h.art || haendler3.stand !== h.stand)){ welt.remove(haendler3.m); if (haendler3.blase) welt.remove(haendler3.blase); haendler3 = null; }
    if (h && !haendler3){
      const ep = s.epoche || 2, m = haendlerModell(h.art, ep), w = haendlerWeg3(s, h.stand, h.art);
      m.position.set(w.start[0], 0, w.start[1]); welt.add(m);
      haendler3 = {m, stand:h.stand, geduld:-1, blase:null, ...w, geht:false};
    }
    const H = haendler3, m = H.m;
    if (m.parent !== welt) welt.add(m);
    if (!h && !H.geht){ H.geht = true; if (H.blase) H.blase.visible = false; }
    const [zx, zz] = H.geht ? H.start : H.ziel;
    let gehend = false;
    if (still){ m.position.x = zx; m.position.z = zz; }
    else if (H.gerade){ const dx = zx - m.position.x, dz = zz - m.position.z, d = Math.hypot(dx, dz), sch = Math.min(d, .8 * dt);
      if (d > .02){ m.position.x += dx / d * sch; m.position.z += dz / d * sch; m.rotation.y = Math.atan2(dx, dz); gehend = true; } }
    else gehend = !laufen(m, zx, zz, dt, .85);
    if (H.geht && !gehend){ welt.remove(m); if (H.blase) welt.remove(H.blase); haendler3 = null; return; }
    H.amStand = !gehend && !H.geht && !!h?.da;
    if (!gehend && !H.geht && h?.da){ const p = pos(H.stand); m.rotation.y = Math.atan2(p.x - m.position.x, p.z - m.position.z) + (h.art === "fuss" ? 0 : Math.PI / 2); }
    // Höhe: Boden unter dem Händler (Boot: Wasser)
    const unter = feldBeiPunkt(m.position.x, m.position.z), y0 = (hoehe[START()] || .34) + .01;
    m.position.y = h?.art === "boot" || H.m.userData.art === "boot" ? .22 + Math.sin(t * 1.5) * .008 : (unter < 0 ? y0 : (hoehe[unter] || y0) + .01) + (gehend ? Math.abs(Math.sin(t * 9)) * .01 : 0);
    // Figuren: gehen oder sitzen
    for (const {p, sitzt} of m.userData.leute3){ const u = p.userData, sw = Math.sin(t * 9);
      if (sitzt) haltung(u, true, 0, 0, -.6, -.6, 0); else if (gehend && !still) haltung(u, false, sw * .55, -sw * .55, -sw * .45, sw * .45, .06, .12); else haltung(u, false, 0, 0, 0, 0, 0); }
    // Sprechblase, sobald er wartet
    if (h?.da && !H.geht){
      if (!H.blase){ H.blase = new THREE.Sprite(new THREE.SpriteMaterial({transparent:true, depthWrite:false})); H.blase.scale.set(.75, .52, 1); H.blase.renderOrder = 5; welt.add(H.blase); }
      if (H.geduld !== h.geduld){ H.geduld = h.geduld; H.blase.material.map?.dispose?.(); H.blase.material.map = blasenTextur(h.geduld); H.blase.material.needsUpdate = true; }
      H.blase.visible = true; H.blase.position.set(m.position.x, m.position.y + .75 + (still ? 0 : Math.sin(t * 3) * .03), m.position.z);
    } else if (H.blase){ H.blase.visible = false; }
  }

  /* ---------- Schleife ---------- */
  const uhr = new THREE.Clock();
  let zuletzt = 0, mess = {zeit:0, n:0, summe:0}, erstesBild = true;
  const ruhig = () => (typeof OPT !== "undefined" && OPT.anim === 0) || matchMedia("(prefers-reduced-motion: reduce)").matches;
  function bild(jetzt){
    // Ohne 3D nur alle 250 ms nachsehen, per setTimeout statt requestAnimationFrame: jede Bild-Anfrage löst ein ganzes
    // Bild aus, mit Neuberechnung aller Bewegungen der Seite (Dorf: Layerize über das ganze Brett; Firma-Karte:
    // 4 zusätzliche Bilder pro Sekunde)
    if (!aktiv || document.hidden) { uhr.getDelta(); setTimeout(() => bild(performance.now()), 250); return; }
    requestAnimationFrame(bild);
    if (jetzt - zuletzt < 15) return;   // höchstens ~60 Bilder pro Sekunde
    const dt = Math.min(.1, uhr.getDelta()); zuletzt = jetzt;
    const t = uhr.elapsedTime, s = A().zustand3d();
    if (schmutzig){ schmutzig = false; aufbauenAusZustand(); kameraFuehren(0, erstesBild); erstesBild = false; }
    winterSetzen(s.winter);
    if (kundeMarke && s.kunde){ const ziel = kundeZiel(s), alt = kundeMarke.position.clone();   // weich hinterher (Zustand ändert 4× pro Sekunde)
      kundeMarke.position.lerp(ziel, 1 - Math.exp(-dt * 6));
      const dx = kundeMarke.position.x - alt.x, dz = kundeMarke.position.z - alt.z; if (Math.hypot(dx, dz) > 1e-4) kundeMarke.rotation.y = Math.atan2(dx, dz); }
    stimmung(s, dt);
    bildGleiten(dt);
    kameraFuehren(dt);
    // Auswahl
    if (s.auswahl >= 0){ const p = pos(s.auswahl); ring.position.set(p.x, (hoehe[s.auswahl] || .34) + .015, p.z); ring.visible = true; } else ring.visible = false;
    bauplaetzeZeigen(s);
    // Zeiger der Anleitung
    const zf = fest ? [] : (s.zeiger || []).filter(i => s.sicht.has(i));
    while (zeigerObj.length < zf.length) zeigerObj.push(zeigerNeu());
    const puls = ruhig() ? 1 : .5 + .5 * Math.sin(t * 5.7);
    zeigerMat.gelb.opacity = .55 + .45 * puls;
    zeigerMat.handel.opacity = .75 + .25 * puls;
    zeigerObj.forEach((g, k) => { const i = zf[k]; g.visible = i !== undefined; if (!g.visible) return;
      const p = pos(i); g.position.set(p.x, hoehe[i] || .34, p.z);
      g.userData.rand.material = s.haendler?.da && i === s.haendler.stand ? zeigerMat.handel : s.bauplatzAnzeige?.felder.some(f=>f.i===i&&f.gut) ? bauplatzMat.gut : zeigerMat.gelb;
      const neu = s.haendler?.neu && i === s.haendler.stand;   /* Händler gerade angekommen: grösser, hüpft stärker */
      g.userData.pfeil.scale.set(neu ? .8 : .6, neu ? 1.05 : .8, 1);
      g.userData.pfeil.position.y = (s.haendler?.da && i === s.haendler.stand ? 1.2 : .55) + (ruhig() ? 0 : Math.abs(Math.sin(t * (neu ? 9 : 5.7))) * (neu ? .5 : .25)); });
    // Fäll-Fortschritt: Ring mit Beil über dem Feld, Späne fliegen, solange gearbeitet wird
    const arbeit = Object.keys(s.arbeit).map(Number).concat(s.liste).filter((i, k, a) => a.indexOf(i) === k && s.sicht.has(i));
    if (fest) arbeit.length = 0;
    while (ringe.length < arbeit.length) ringe.push(ringNeu());
    spanUhr += dt; const spanJetzt = spanUhr > .35; if (spanJetzt) spanUhr = 0;
    ringe.forEach((g, k) => { const i = arbeit[k]; g.visible = i !== undefined; if (!g.visible) return;
      const p = pos(i), a = s.arbeit[i] || 0, anteil = Math.min(1, a / (A().werte.arbeit[s.typ[i]] || 14));
      g.position.set(p.x, (hoehe[i] || .4) + 1.25, p.z); g.quaternion.copy(kamera.quaternion); ringSetzen(g, anteil);
      // Hacken: langsam ausholen, schnell zuschlagen – nur solange wirklich gearbeitet wird
      const hackt = !ruhig() && a > 0 && a !== g.userData.letztA; g.userData.letztA = a;
      if (hackt) g.userData.hackBis = t + .6;
      const ph = (t * 1.6) % 1;
      g.userData.dreh.rotation.z = t < (g.userData.hackBis || 0) ? (ph < .7 ? ph / .7 * .55 : .55 * (1 - (ph - .7) / .3)) - .15 : 0;
      if (spanJetzt && !ruhig() && a > (letzteArbeit[i] || 0)) spaeneWerfen(i, 2);
      if (spanJetzt) letzteArbeit[i] = a; });
    effekteLaufen(dt); spaeneLaufen(dt);
    if (!ruhig()){
      const a = wasserGeo.attributes.position.array;
      for (let k = 0; k < a.length; k += 3) a[k + 1] = wasserBasis[k + 1] + Math.sin(wasserBasis[k] * 1.7 + t * 1.3) * .018 + Math.cos(wasserBasis[k + 2] * 1.3 + t) * .014;
      wasserGeo.attributes.position.needsUpdate = true; wasserGeo.computeVertexNormals();
      const f = gebaut.get(START())?.obj.children[0]?.userData.flammen;
      if (f){ f[0].scale.y = 1 + Math.sin(t * 11) * .1; f[1].scale.y = 1 + Math.sin(t * 14 + 1) * .15; f[2].intensity = .8 + Math.sin(t * 9) * .12 + Math.sin(t * 23) * .05;
        if (f[3]){ f[3].rotation.y = t * 1.7; f[4].rotation.y = -t * 2.3 + 2.4; f[4].scale.y = 1 + Math.sin(t * 17) * .2;
          f[5].forEach((z, k) => { z.scale.y = .7 + Math.abs(Math.sin(t * (7 + k * 2) + k)) * .6; }); } }

      for (const sp of rauch){ const u = sp.userData; u.t = (u.t + dt * .25) % 1; sp.position.set(u.x + Math.sin(u.t * 4) * .08 + u.t * .25, u.y + u.t * 1.1, u.z); sp.scale.setScalar(.18 + u.t * .45); sp.material.opacity = .55 * (1 - u.t); }
      for (const w of wolkenGruppe.children){ if (w.isSprite && !w.userData.weg) w.position.x = w.userData.x + Math.sin(t * .15 + w.userData.phase) * .25; }
      for (const e of gebaut.values()){ if (e.obj.userData.wild) e.obj.userData.wild.position.y = Math.abs(Math.sin(t * 4)) * .05;
        const re = e.obj.userData.reuse; if (re && !ruhig()){ re.position.y = re.userData.y + Math.sin(t * 1.3 + e.obj.userData.i) * .008;   // Reuse wippt im Wasser
          const sj = re.userData.sprung;
          if (sj){   // alle 3 s: Sprung (0–0,25), dann Spritzring (0,25–0,5); Wasserspiegel lokal bei y ≈ −0,03, seitlich der Reuse (z = .2)
            const ph = ((t + e.obj.userData.i * .7) % 3) / 3, w = -.03;
            sj.sp.visible = ph < .25;
            if (sj.sp.visible){ const k = ph / .25; sj.sp.position.set(-.08 + k * .16, w + Math.sin(Math.PI * k) * .28, .2); sj.sp.rotation.z = (.5 - k) * 2.2; }
            sj.ring.visible = ph >= .25 && ph < .5;
            if (sj.ring.visible){ const k = (ph - .25) / .25; sj.ring.position.set(.08, w + .005, .2); sj.ring.scale.setScalar(.4 + k * 1.4); sj.ringMat.opacity = .7 * (1 - k); }
          }
        }
        const rad = e.obj.children[0]?.userData.rad; if (rad && (!istWinter || e.obj.children[0].userData.dampf)) rad.rotation.z -= dt * 1.4; }   // Wasserrad dreht (im Winter eingefroren), Schwungrad der Dampfmaschine immer
      mat.gischt.opacity = .38 + Math.sin(t * 1.6) * .14;
      voegel.position.x += dt * 1.2; if (voegel.position.x > 16) voegel.position.x = -16;
      voegel.children.forEach((v, k) => { v.scale.y = 1 + Math.sin(t * 8 + k) * .6; });
    }
    leuteFuehren(s, dt, t);
    haendlerFuehren(s, dt, t);
    beigenFuellen(s);
    renderer.render(szene, kamera);
    messen(dt);
  }
  // Grafikstufe: 3 s messen, bei Bedarf eine Stufe tiefer; auf «tief» zu langsam → 2D
  function messen(dt){
    if (mess.fertig || fest) return;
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
    const soll = !!ebene && !ebene.hidden && !!s && gewuenscht();
    if (soll && !renderer && !aufbauen()){ meta().dorfGrafik = "2d"; return; }
    aktiv = soll && !!renderer;
    brett?.classList.toggle("mit-3d", aktiv);
    document.getElementById("siedlung")?.classList.toggle("mit-3d", aktiv);
    if (leinwand) leinwand.hidden = !aktiv;
    if (aktiv){ schmutzig = true; groesse(); }
    knopf();
  }
  // Schalter 2D/3D unten rechts in der Leiste des Bretts (neben Jahreszeit und Dorfname)
  function knopf(){
    const b = document.querySelector("#siedlung .sd-brett");
    if (!b || !webgl) return;
    let k = b.querySelector(".sd-grafik");
    if (!k){ k = document.createElement("button"); k.type = "button"; k.className = "sd-grafik";
      k.addEventListener("click", () => { meta().dorfGrafik = meta().dorfGrafik === "2d" ? "3d" : "2d"; if (meta().dorfGrafik === "3d"){ mess = {zeit:0, n:0, summe:0}; } metaSichern(); umschalten(); });
      (b.querySelector(".sd-leiste") || b).append(k); }
    const in3d = aktiv, text = in3d ? "2D" : "3D", label = in3d ? textVon("siedlung.grafik-2d") : textVon("siedlung.grafik-3d");
    if (k.textContent !== text) k.textContent = text;   // nur bei Änderung schreiben (läuft bei jedem Takt)
    if (k.getAttribute("aria-label") !== label) k.setAttribute("aria-label", label);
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
    /* Leistung: das versteckte 2D-Brett animiert sonst weiter (≈ 23 Animationen), der Browser rechnet jedes Bild mit */
    #siedlung .sd-brett.mit-3d > svg *{animation-play-state:paused!important}
    #siedlung .sd-brett.mit-3d::after{display:none}
    #siedlung .sd-grafik{margin-left:auto;pointer-events:auto;flex:none;min-width:40px;min-height:30px;border-radius:999px;border:0;background:#0b231bcc;color:#fff;font:inherit;font-weight:800;font-size:calc(12.5px*var(--fs,1))}
  `;
  document.head.append(stil);

  window.__erzweltDorf3d = {neu:() => { schmutzig = true; },
    // Test: Reusen mit Bildschirm-Position (CSS-Pixel) und Sprung-Zustand
    reusen:() => [...gebaut.values()].filter(e => e.obj.userData.reuse).map(e => { const re = e.obj.userData.reuse, v = new THREE.Vector3(), r = renderer.domElement.getBoundingClientRect();
      re.getWorldPosition(v); v.project(kamera); return {i:e.obj.userData.i, art:e.art, x:Math.round(r.left + (v.x + 1) / 2 * r.width), y:Math.round(r.top + (1 - v.y) / 2 * r.height), sprung:!!re.userData.sprung}; }),
    // Entwicklung: ein Gebäude allein auf einem Feld rendern (Bild-URL) – für die Modell-Galerie
    galerie:(art, groesse = 480, winkel = 0) => {
      if (art.startsWith("karte:")) return karteBild(art.slice(6), groesse);
      const basis = art.split("+")[0], fn = art.startsWith("leute:") ? () => { const gr = new THREE.Group(), ep = parseInt(art.slice(6)), wi = art.endsWith("w"), axtM = art.match(/a(\d)/), axt = axtM ? +axtM[1] : 0;
          for (let k = 0; k < 8; k++){ const f = figur(k, ep, axt); if (axtM) f.userData.werkzeug.axt.visible = true; f.position.set((k % 4 - 1.5) * .17, 0, (k >> 2) * .2 - .1); f.rotation.y = art.includes("h") ? Math.PI + .5 : .3;
            if (wi){ f.userData.kleid.sommer.visible = false; f.userData.kleid.winter.visible = true; for (const a of f.userData.arme){ a.userData.so.visible = false; a.userData.wi.visible = true; } }
            gr.add(f); } return gr; } : art.startsWith("tier:") ? () => tier(art.slice(5)) : BAU[basis] ? () => BAU[basis](art) : (art === "huette" ? () => huette(false, false) : art === "hasel" ? hasel : null);
      if (!fn || !renderer) return null;
      const sz = new THREE.Scene(); sz.background = new THREE.Color("#d7e6ea");
      for (const l of szene.children) if (l.isLight){ const k = l.clone(); if (l.target){ k.target = l.target.clone(); sz.add(k.target); } sz.add(k); }
      const boden = new THREE.Mesh(new THREE.CylinderGeometry(.92, .92, .08, 6), mat.grasHell); boden.position.y = -.04; boden.rotation.y = Math.PI / 6; sz.add(boden);
      const m = fn(art); m.rotation.y = winkel; sz.add(m);
      const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()), r = Math.max(.9, b.getSize(new THREE.Vector3()).length());
      const k = new THREE.PerspectiveCamera(32, 1, .01, 60); k.position.set(c.x + r * 1.05, c.y + r * .85, c.z + r * 1.45); k.lookAt(c.x, c.y * .7, c.z);
      const alt = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio();
      renderer.setPixelRatio(1); renderer.setSize(groesse, groesse, false); renderer.render(sz, k);
      const url = renderer.domElement.toDataURL("image/png");
      renderer.setPixelRatio(pr); renderer.setSize(alt.x, alt.y, false); schmutzig = true;
      return url;
    },
    arten:() => [...Object.keys(BAU), "huette", "hasel"], kartenArten:() => Object.keys(KARTE),
    // Test: Wegpunkte von Feld zu Feld (null = gerade Linie geht)
    feldAn:(x, z) => feldBeiPunkt(x, z),
    // Test: Brücke (Drehung, Endfelder) und wo die Leute gerade stehen (x, y, z, Feld)
    messenAus:() => { mess.fertig = true; },   // Test: Grafikstufe nicht mehr messen (lange Messreihen im Software-Renderer)
    bruecke:i => brueckeAchse(i, A().zustand3d()), haendlerAmStand:() => !!haendler3?.amStand, haendlerPos:() => haendler3 ? {x:haendler3.m.position.x, z:haendler3.m.position.z, ziel:haendler3.ziel, start:haendler3.start, geht:haendler3.geht, feld:feldBeiPunkt(haendler3.m.position.x, haendler3.m.position.z), punkte:haendler3.m.userData.weg?.punkte} : null, leutePos:() => leute.map(m => [m.position.x, m.position.y, m.position.z, feldBeiPunkt(m.position.x, m.position.z), m.userData.rolle, m.userData.phase]),
    feldPos:i => { const p = pos(i); return [p.x, p.z, hoehe[i]]; },
    weg:(von, nach) => { const p = pos(von), q = pos(nach), w = feldWeg(p.x, p.z, q.x, q.z); return w && w.map(([x, z]) => feldBeiPunkt(x, z)); },
    // Steht schon jemand am Baum? null = keine Figuren (2D, ruhig, Tab weg) → die Spiellogik nimmt die Wegzeit
    amBaum:i => !aktiv || ruhig() || document.hidden || !leute.length ? null : leute.some(m => m.userData.rolle === "fall:" + i && m.userData.warDa), zoom:z => { zoom = Math.min(1.8, Math.max(.45, z)); }, schwenk:(x, z) => { versatz.x = x; versatz.z = z; }, info:() => ({aktiv, stufe, webgl, leuteEp:leute[0]?.userData.ep, leuteAxt:leute[0]?.userData.axt, herbst:Math.round(herbstAnteil * 100) / 100, laub:"#" + (laubMat?.color.clone().convertLinearToSRGB().getHexString() || ""), calls:renderer?.info.render.calls || 0, dreiecke:renderer?.info.render.triangles || 0, effekte:effekte.length, wolken:wolken.size, rollen:leute.map(m => m.userData.rolle.split(":")[0] + (m.userData.phase ? "/" + m.userData.phase : "")), figuren:leute.map(m => [m.userData.rolle, m.userData.gehend ? "geht" : m.userData.phase, +m.position.x.toFixed(3), +m.position.z.toFixed(3)]), zeiger:zeigerObj.filter(g => g.visible).length, handelsplatzMarkiert:zeigerObj.filter(g=>g.visible&&g.userData.rand.material===zeigerMat?.handel).length, bauplaetze:bauplatzObj.filter(o=>o.ring.visible).length, bauplatzLabels:bauplatzObj.filter(o=>o.label.visible).length, gelaende:gelaende.length, gebaeude:gebaut.size, scheite:(() => { const n = {feuer:0, lager:0}; gebGruppe?.traverse(o => { const b = o.userData.beige; if (b) n[b.art] += Math.max(0, b.n); }); return n; })(), winter:!!istWinter, schnee:!!schneeKappen?.visible, aehren:(() => { let n = 0; gebGruppe?.traverse(o => { if (o.userData.sommer && o.visible) n++; }); return n; })()}),
    feldBei, bildschirmVon:i => { if (!renderer) return null; const p = pos(i); p.y = hoehe[i] || .34; p.project(kamera); const r = leinwand.getBoundingClientRect();
      return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }};
})();
