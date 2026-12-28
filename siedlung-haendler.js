"use strict";
/* ============================================================
   DORF (siedlung.js): Händler
   Aus siedlung.js ausgelagert (6.12.2026). siedlung.js ruft die Fabrik
   window.__erzweltSiedlungHaendler(k) an derselben Stelle auf und gibt mit k
   alles mit, was der Händler aus dem Dorf braucht (Zustand, Texte, Meldungen).
   k.frisch(...) erzwingt neues Zeichnen von Brett, Leiste oder Aufgabe;
   k.ebene() ist die Dorf-Ebene; k.neuBis(ms) lässt den Pfeil hüpfen.
   ============================================================ */
window.__erzweltSiedlungHaendler = function(k){
  const {R, W3, WERTE, Z, alles, anzahl, ertragZeigen, geb, hat, istWinter, mal, melden, mitte, personal, stillMelden, t, tausch} = k;
    /* ---------- Händler (Matty, 5.12.2026) ----------
       Statt «alle 6 s 1 Zinn» kommt ein Händler sichtbar ins Dorf und wartet am Handelsplatz (Bronze-, Eisenzeit)
       bzw. am Kontor (Industrialisierung), bis man mit ihm verhandelt. Sein Preis schwankt (Weg, Jahreszeit).
       Annehmen, ablehnen oder ein Gegenangebot machen: Ist es zu tief, verliert er eine von drei «Geduld-Wolken»
       und kommt etwas entgegen; ohne Geduld zieht er weiter. Er wartet, bis man ihn antippt.
       Aussehen je Zeitalter: zu Fuss mit Trage → «Karren»: Ochsenkarren mit Scheibenrädern → «Boot»: Einbaum;
       Eisenzeit: Pferdewagen mit Speichenrädern; Industrialisierung: Planwagen mit zwei Pferden, mit Bahnhof ein Zug. */
    const zufallZw = (a, b) => a + Math.random() * (b - a);
    function haendlerArt(){
      const z = Z();
      if (z.epoche >= 4) return anzahl("bahnhof") ? "zug" : "plan";
      if (hat("boot")) return "boot";
      return z.epoche >= 3 ? "pferd" : hat("wagen") ? "ochsen" : "fuss";
    }
    // Stand, an dem der Händler hält: besetzter Handelsplatz (Ep. 2–3) bzw. besetztes Kontor (Ep. 4)
    function haendlerStand(p = personal()){
      const z = Z(), g = z.epoche >= 4 ? "kontor" : z.epoche >= 2 ? "handel" : null;
      if (!g) return -1;
      const i = [...p.besetzt].find(k => geb(k) === g);
      return i === undefined ? -1 : i;
    }
    const haendlerWare = () => Z().epoche >= 4 ? "baumwolle" : "zinn";
    const haendlerZahl = () => Z().epoche >= 4 ? "franken" : "nahrung";
    const haendlerTakt = () => Z().epoche >= 4 ? WERTE.planS : WERTE.haendlerS / mal("boot");
    function haendlerMenge(){
      const z = Z();
      if (z.epoche >= 4) return anzahl("bahnhof") ? WERTE.zugBaumwolle : WERTE.planBaumwolle;
      return hat("wagen") ? WERTE.haendlerZinnWagen : WERTE.haendlerZinn;
    }
    // Kommt gerade ein Händler? Nicht, wenn genug Ware da ist (Eisenzeit: Zinn-Vorrat, Industrie: Baumwolle)
    function haendlerNoetig(){
      const z = Z();
      if (z.epoche >= 4) return (z.baumwolle || 0) < WERTE.baumwolleVoll;
      return !(z.epoche >= 3 && z.zinn >= WERTE.zinnSpaet);
    }
    function haendlerAngebot(){
      const z = Z(), basis = z.epoche >= 4 ? WERTE.baumwollPreis : WERTE.handelNahrung;
      let n = haendlerMenge();
      const faktor = zufallZw(...WERTE.preisSpanne) + (z.epoche < 4 && istWinter() ? .2 : 0);   // im Winter ist Nahrung knapp und mehr wert
      let preis = Math.max(1, Math.round(n * basis * faktor));
      // Industrie: Reicht das Geld nicht für die ganze Lieferung, bringt er weniger (in Zehnern, mindestens 10). Sonst Sackgasse:
      // ohne Baumwolle kein Garn, ohne Garn kein Geld (Testlauf Einfach 6.12.2026: 1 Fr, 7 Garn, 0 Baumwolle)
      if (z.epoche >= 4 && (z.franken || 0) < preis){
        n = Math.max(10, Math.floor((z.franken || 0) / (basis * faktor) / 10) * 10);
        preis = Math.max(1, Math.round(n * basis * faktor));
      }
      const min = Math.max(1, Math.round(preis * zufallZw(...WERTE.minSpanne)));
      const her = z.epoche >= 4 ? 0 : Math.floor(Math.random() * 3);
      return {preis, min, n, geduld:3, gebot:Math.max(1, Math.round(preis * .7)), her, rede:""};
    }
    const haendlerSchritt = () => (Z().haendler?.preis || 0) > 40 ? 5 : 1;
    function haendlerZeit(dt){
      const z = Z(), h = z.haendler || (z.haendler = {uhr:Math.max(0, haendlerTakt() - 6), weg:0, da:false});   // der erste kommt bald
      const stand = haendlerStand();
      if (stand < 0) return;
      if (h.da) return;   // er wartet, bis man ihn antippt
      if (h.weg > 0){
        h.weg -= dt;
        if (h.weg <= 0){
          h.weg = 0; Object.assign(h, haendlerAngebot(), {da:true}); k.neuBis(performance.now() + 6000);
          haendlerAnkunft = {erst:!h.erst, seit:performance.now()}; h.erst = true;   // gemeldet in haendlerBewegen, sobald er am Stand steht
          window.__erzweltErfolgFeier?.verkaufTon?.();
          k.frisch("brett", "panel", "aufgabe");
        }
        return;
      }
      if (!haendlerNoetig()) return;
      h.uhr += dt;
      if (h.uhr >= haendlerTakt()){ h.uhr = 0; h.weg = WERTE.haendlerWeg; h.art = haendlerArt(); k.frisch("brett"); }
    }
    function haendlerFort(textKey){
      const z = Z(), h = z.haendler;
      Object.assign(h, {da:false, weg:0, uhr:0, rede:""});
      if (textKey) stillMelden(t(textKey), "");
      k.frisch("brett", "panel", "aufgabe"); speichern(); alles();
    }
    function haendlerHandel(preis){
      const z = Z(), h = z.haendler, zahl = haendlerZahl(), ware = haendlerWare();
      if ((z[zahl] || 0) < preis) return;
      z[zahl] -= preis; z[ware] = Math.min(WERTE.max, (z[ware] || 0) + h.n);
      const stand = haendlerStand();
      if (stand >= 0) ertragZeigen(stand, h.n, ware);
      window.__erzweltErfolgFeier?.verkaufTon?.();
      const text = t("haendler.handel", {n:h.n, ware:t("haendler.ware." + ware), preis, zahl:t("haendler.zahl." + zahl)});
      Object.assign(h, {da:false, weg:0, uhr:0, rede:""});
      stillMelden(text, "gut");
      k.frisch("brett", "panel", "aufgabe"); speichern(); alles();
    }
    function haendlerTun(was){
      const z = Z(), h = z.haendler;
      if (!h || !h.da) return;
      const zahl = haendlerZahl(), hab = Math.floor(z[zahl] || 0);
      if (was === "haendler-ja"){ haendlerHandel(h.preis); return; }
      if (was === "haendler-nein"){ haendlerFort("haendler.weg-nein"); return; }
      if (was === "haendler-minus" || was === "haendler-plus"){
        const s = haendlerSchritt();
        h.gebot = Math.max(1, Math.min(h.preis - 1, h.gebot + (was === "haendler-plus" ? s : -s)));
        k.frisch("panel"); alles(); return;
      }
      if (was === "haendler-bieten"){
        if (h.gebot > hab || h.gebot >= h.preis) return;
        if (h.gebot >= h.min){ haendlerHandel(h.gebot); return; }
        h.geduld--;
        if (h.geduld <= 0){ haendlerFort("haendler.weg-geduld"); return; }
        h.rede = h.gebot >= h.min * .85 ? "haendler.fast" : "haendler.zu-wenig";
        h.preis = Math.max(h.min, Math.round(h.preis - (h.preis - h.gebot) * .3));   // er kommt etwas entgegen
        h.gebot = Math.min(h.gebot, h.preis - 1);
        k.frisch("brett", "panel"); speichern(); alles();
      }
    }
    // Restvorrat zu beiden Optionen. Aktualisierung in place, damit der Knopf beim Ticken nicht springt.
    function haendlerRestAktualisieren(){
      const z=Z(),h=z.haendler;if(!h?.da)return;
      const zahl=haendlerZahl(), hab=Math.floor(z[zahl]||0);
      for(const el of k.ebene()?.querySelectorAll("[data-hd-rest]")||[]){
        const preis=el.dataset.hdRest==="preis"?h.preis:h.gebot;
        const rest=hab-preis, knapp=zahl==="nahrung"&&rest>=0&&rest<WERTE.handelReserve;
        const text=rest<0?t(rest===-1?"haendler.rest-fehlt-eins":"haendler.rest-fehlt",{n:-rest,zahl:t("haendler.zahl."+zahl)})
          :t(el.dataset.hdRest==="preis"?"haendler.rest":"haendler.rest-gebot",{n:rest,zahl:t("haendler.zahl."+zahl)})
            +(knapp?" · "+t("haendler.rest-knapp"):"");
        if(el.textContent!==text)el.textContent=text;
        el.classList.toggle("warn",knapp||rest<0);
      }
    }
    function haendlerBlock(){
      const z = Z(), h = z.haendler, ware = haendlerWare(), zahl = haendlerZahl(), hab = Math.floor(z[zahl] || 0);
      const her = ware === "zinn" ? t("haendler.her." + h.her) : t("haendler.her.baumwolle");
      const wolken = [0, 1, 2].map(k => `<svg class="sd-hd-wolke${k < h.geduld ? "" : " aus"}" viewBox="0 0 24 16" aria-hidden="true"><use href="#sd-hd-wolke" width="24" height="16"/></svg>`).join("");
      // Seine Antwort steht unter den Knöpfen, damit beim nächsten Tippen nichts verrutscht
      return `<div class="sd-handel-box">
        <div class="sd-hd-kopf"><b>${t("haendler.art." + haendlerArt())}</b><span class="sd-hd-geduld" role="img" aria-label="${t("haendler.geduld", {n:h.geduld})}">${wolken}</span></div>
        <p class="sd-hd-rede">${t("haendler.angebot", {n:h.n, ware:t("haendler.ware." + ware), her, preis:h.preis, zahl:t("haendler.zahl." + zahl)})}</p>
        <button type="button" class="sd-knopf" data-sd-tun="haendler-ja" ${hab >= h.preis ? "" : "disabled"}>${t("haendler.ja")} ${tausch({[zahl]:h.preis}, {[ware]:h.n})}</button>
        <small class="sd-hd-rest" data-hd-rest="preis"></small>
        <div class="sd-hd-gegen"><small>${t("haendler.gegen")}</small>
          <button type="button" class="sd-knopf zweit sd-hd-pm" data-sd-tun="haendler-minus" aria-label="${t("haendler.weniger")}" ${h.gebot <= 1 ? "disabled" : ""}>−</button>
          <b>${h.gebot} ${t("haendler.zahl." + zahl)}</b>
          <button type="button" class="sd-knopf zweit sd-hd-pm" data-sd-tun="haendler-plus" aria-label="${t("haendler.mehr")}" ${h.gebot >= h.preis - 1 ? "disabled" : ""}>+</button>
          <button type="button" class="sd-knopf" data-sd-tun="haendler-bieten" ${h.gebot <= hab && h.gebot < h.preis ? "" : "disabled"}>${t("haendler.bieten")}</button></div>
        <small class="sd-hd-rest" data-hd-rest="gebot"></small>
        ${h.rede ? `<p class="sd-hd-antwort">${t(h.rede)}</p>` : ""}
        ${hab < h.gebot ? `<p class="sd-warn">${t("haendler.zu-wenig-vorrat", {zahl:t("haendler.zahl." + zahl)})}</p>` : ""}
        <button type="button" class="sd-knopf zweit" data-sd-tun="haendler-nein">${t("haendler.nein")}</button>
        <small class="sd-hd-info">${t("haendler.info")}</small></div>`;
    }
    // 2D-Karte: Händler läuft vom Rand zum Stand; dort Sprechblase mit «…» und drei Geduld-Wolken
    function haendlerOrt(){
      const h = Z().haendler, stand = haendlerStand();
      const [x1, y1] = mitte(stand), ziel = [x1 + 16, y1 + 4];
      if (h.da) return `transform:translate(${ziel[0].toFixed(1)}px,${ziel[1].toFixed(1)}px)`;
      const a = 1 - Math.max(0, Math.min(1, h.weg / WERTE.haendlerWeg)), x0 = x1 - W3 * 4, y0 = y1 + R * 1.5;
      return `transform:translate(${(x0 + (ziel[0] - x0) * a).toFixed(1)}px,${(y0 + (ziel[1] - y0) * a).toFixed(1)}px)`;
    }
    function haendlerMarke(){
      const z = Z(), h = z.haendler;
      if (!h || (!h.da && !(h.weg > 0)) || haendlerStand() < 0) return "";
      const art = h.art || haendlerArt();
      const blase = h.da ? `<g class="sd-hd-blase" transform="translate(0 -30)"><path d="M-17 -11 h34 a6 6 0 0 1 6 6 v8 a6 6 0 0 1 -6 6 h-12 l-5 6 l-5 -6 h-12 a6 6 0 0 1 -6 -6 v-8 a6 6 0 0 1 6 -6z" fill="#fffdf5" stroke="#3a2a00" stroke-width="1.6"/>
          <g fill="#3a2a00"><circle cx="-7" cy="-1" r="2"/><circle cx="0" cy="-1" r="2"/><circle cx="7" cy="-1" r="2"/></g>
          ${[0, 1, 2].map(k => `<use href="#sd-hd-wolke" class="sd-hd-wolke${k < h.geduld ? "" : " aus"}" x="${-23 + k * 16}" y="-26" width="14" height="10"/>`).join("")}</g>` : "";
      return `<g class="sd-haendler-marke${h.da ? " da" : ""}" style="${haendlerOrt()}" pointer-events="none"><use href="#sd-hd-${art}" x="-15" y="-15" width="30" height="30"/>${blase}</g>`;
    }
    // Meldung «angekommen» erst, wenn er am Stand steht: In 3D läuft er noch ein paar Felder (Matty, 6.12.2026).
    // Spätestens nach 20 s melden (falls 3D ihn nicht hinbringt).
    let haendlerAnkunft = null;
    function haendlerBewegen(){
      const z = Z(), h = z?.haendler, m = h && h.weg > 0 && k.ebene().querySelector(".sd-haendler-marke");
      if (m) m.setAttribute("style", haendlerOrt());
      if (!haendlerAnkunft) return;
      if (!h?.da){ haendlerAnkunft = null; return; }
      const mit3d = document.getElementById("siedlung")?.classList.contains("mit-3d"), d3 = window.__erzweltDorf3d;
      if (mit3d && d3?.haendlerAmStand && !d3.haendlerAmStand() && performance.now() - haendlerAnkunft.seit < 20000) return;
      if (haendlerAnkunft.erst) melden(t(z.epoche >= 4 ? "haendler.erst-4" : "haendler.erst"), "gut");
      else stillMelden(t("haendler.da", {titel:t("haendler.art." + haendlerArt())}), "");
      haendlerAnkunft = null;
    }
  return {zufallZw, haendlerArt, haendlerStand, haendlerWare, haendlerZahl, haendlerTakt, haendlerMenge, haendlerNoetig, haendlerAngebot, haendlerSchritt, haendlerZeit, haendlerFort, haendlerHandel, haendlerTun, haendlerBlock, haendlerRestAktualisieren, haendlerOrt, haendlerMarke, haendlerBewegen};
};
