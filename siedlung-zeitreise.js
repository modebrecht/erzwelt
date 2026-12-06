"use strict";
/* ============================================================
   DORF (siedlung.js): Zeitreise vor der Zeitsprung-Karte
   Zeitstrahl mit hochzählender Jahreszahl und Meilensteinen.
   Aus siedlung.js ausgelagert (6.12.2026); siedlung.js ruft die Fabrik auf
   und gibt Texte (t) und die Dorf-Ebene (k.ebene()) mit.
   ============================================================ */
window.__erzweltSiedlungZeitreise = function(k){
  const {t} = k;
    /* ---------- Zeitreise: Zeitstrahl mit hochzählender Jahreszahl vor der Zeitsprung-Karte ----------
       Jahre negativ = v. Chr. Meilensteine (Schweiz/Europa): Ötzi um 3300 v. Chr., ältestes Rad (Laibacher Moor) um 3100 v. Chr.,
       Bronze ab etwa 2200 v. Chr.; Eisen ab etwa 800 v. Chr., Römer in den Alpen 15 v. Chr., Buchdruck um 1450,
       Dampfmaschine 1769 (James Watt), Smartphones mit Touchscreen ab 2007. */
    const ZR_IKON = {
      bahn:`<rect x="3" y="8" width="12" height="8" rx="1.5" fill="#3b3f46"/><rect x="13" y="5" width="6" height="11" rx="1" fill="#5d6469"/><rect x="5" y="4" width="3" height="5" fill="#3b3f46"/><circle cx="7" cy="18" r="2.4" fill="#c9473f"/><circle cx="15" cy="18" r="2.4" fill="#c9473f"/><path d="M1 21 H23" stroke="#7a5532" stroke-width="1.6"/><circle cx="6.5" cy="2.5" r="1.6" fill="#dfe6ea"/>`,
      rakete:`<path d="M12 2 C16 6 16 13 14 17 H10 C8 13 8 6 12 2Z" fill="#e8edf0"/><circle cx="12" cy="9" r="1.8" fill="#1f8ac0"/><path d="M10 15 L7 19 L10 18Z M14 15 L17 19 L14 18Z" fill="#c9473f"/><path d="M11 18 L12 22 L13 18Z" fill="#ff9f3a"/>`,
      salz:`<path d="M6 9 C6 6 18 6 18 9 L19 19 C19 21 5 21 5 19Z" fill="#c9a77a"/><path d="M7 9 C9 11 15 11 17 9" stroke="#8a6a44" stroke-width="1.4" fill="none"/><g fill="#fff"><circle cx="9" cy="6" r="1.4"/><circle cx="12" cy="5" r="1.6"/><circle cx="15" cy="6" r="1.3"/></g>`,
      kelten:`<path d="M4 20 V12 L12 4 L20 12 V20Z" fill="#9c7a52"/><path d="M2 13 L12 3 L22 13 L19 14 L12 7 L5 14Z" fill="#c9a24a"/><rect x="10" y="14" width="4" height="6" fill="#3d2614"/><circle cx="12" cy="10" r="1.6" fill="#ffd23f"/>`,
      beil:`<path d="M5 19 L15 7" stroke="#7a5530" stroke-width="2.6" stroke-linecap="round"/><path d="M12 3 L20 7 L17 12 L10 8Z" fill="#9aa3a8"/>`,
      rad:`<circle cx="12" cy="12" r="8" fill="none" stroke="#9c6b3e" stroke-width="2.6"/><circle cx="12" cy="12" r="2.4" fill="#9c6b3e"/><path d="M12 4 V20 M4 12 H20" stroke="#9c6b3e" stroke-width="1.6"/>`,
      bronze:`<path d="M5 19 L14 8" stroke="#7a5530" stroke-width="2.6" stroke-linecap="round"/><path d="M11 3 C18 2 22 7 21 13 C19 10 16 9 14 10Z" fill="#d08a3e"/>`,
      eisen:`<path d="M5 19 L14 8" stroke="#5a3a1c" stroke-width="2.6" stroke-linecap="round"/><path d="M11 3 C18 2 22 7 21 13 C19 10 16 9 14 10Z" fill="#6f777c"/>`,
      roemer:`<path d="M5 15 C5 8 9 5 12 5 C15 5 19 8 19 15Z" fill="#c9a24a"/><path d="M12 2 C15 2 17 4 17 6 H7 C7 4 9 2 12 2Z" fill="#c9473f"/><rect x="5" y="15" width="14" height="3" rx="1" fill="#8a6a2a"/>`,
      buch:`<path d="M3 6 C7 4 10 5 12 7 C14 5 17 4 21 6 V19 C17 17 14 18 12 20 C10 18 7 17 3 19Z" fill="#e8e1cf" stroke="#7a6a55" stroke-width="1.4"/><path d="M12 7 V20" stroke="#7a6a55" stroke-width="1.4"/>`,
      dampf:`<rect x="4" y="11" width="13" height="8" rx="2" fill="#5f7480"/><rect x="14" y="6" width="4" height="7" fill="#5f7480"/><circle cx="17" cy="4" r="2.2" fill="#dfe6ea"/><circle cx="20" cy="2.5" r="1.6" fill="#dfe6ea"/><circle cx="8" cy="20" r="2" fill="#192f36"/><circle cx="14" cy="20" r="2" fill="#192f36"/>`,
      handy:`<rect x="6" y="2" width="12" height="20" rx="2.5" fill="#192f36"/><rect x="7.5" y="4.5" width="9" height="14" rx="1" fill="#1f8ac0"/><circle cx="10" cy="8" r="1.3" fill="#cc7a45"/><circle cx="14" cy="8" r="1.3" fill="#f5b73d"/><circle cx="10" cy="12" r="1.3" fill="#2fae74"/><circle cx="14" cy="12" r="1.3" fill="#d9dfe3"/>`,
      dorf:`<path d="M3 20 V12 L12 5 L21 12 V20Z" fill="#b98557"/><path d="M1 13 L12 3 L23 13 L20 14 L12 7 L4 14Z" fill="#d4a64a"/><rect x="10" y="14" width="4" height="6" fill="#3d2614"/>`
    };
    const ZEITREISE = {
      bronzezeit:{von:-3300, bis:-2200, farben:["#1c3a2c", "#4a3418"], stationen:[[-3300, "beil", "zr.oetzi"], [-3100, "rad", "zr.rad"], [-2200, "bronze", "zr.bronze"]]},
      eisenzeit:{von:-2200, bis:-800, farben:["#4a3418", "#3a3030"], stationen:[[-2200, "bronze", "zr.bronze"], [-1500, "salz", "zr.salz"], [-800, "eisen", "zr.eisen"]]},
      industrie:{von:-450, bis:1850, farben:["#3a3030", "#3b3f46"], stationen:[[-450, "kelten", "zr.latene"], [-15, "roemer", "zr.roemer"], [1450, "buch", "zr.buch"], [1769, "dampf", "zr.dampf"], [1847, "bahn", "zr.bahn"]]},
      gegenwart:{von:1850, bis:2026, farben:["#3b3f46", "#0d3550"], stationen:[[1882, "bahn", "zr.gotthard"], [1969, "rakete", "zr.mond"], [2007, "handy", "zr.handy"]]}
    };
    const jahrText = j => j < 0 ? t("zr.vchr", {n:Math.round(-j)}) : j >= 2026 ? t("zr.jetzt") : String(Math.round(j));
    // Grobe Zeitalter (Schweiz): Jungsteinzeit, Bronzezeit ab ~2200 v. Chr., Eisenzeit ab ~800 v. Chr., Römerzeit ab 15 v. Chr., Mittelalter ab ~500, Neuzeit ab ~1500
    const zeitalter = j => t(j < -2200 ? "zr.alter.stein" : j < -800 ? "zr.alter.bronze" : j < -15 ? "zr.alter.eisen" : j < 500 ? "zr.alter.roemer" : j < 1500 ? "zr.alter.mittel" : j < 2000 ? "zr.alter.neu" : "zr.alter.heute");
    let zeitreiseUhr = 0;
    function zeitreise(art, danach){
      const r = ZEITREISE[art], el = k.ebene().querySelector(".sd-zeitsprung");
      const ruhig = (typeof OPT !== "undefined" && OPT.anim === 0) || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (!r || ruhig){ danach(); return; }
      // Stationen gleichmässig auf dem Strahl; die Jahreszahl läuft je Abschnitt verschieden schnell
      const jahre = r.stationen.map(s => s[0]); if (jahre[0] > r.von) jahre.unshift(r.von); if (jahre[jahre.length - 1] < r.bis) jahre.push(r.bis);
      const xs = jahre.map((_, k) => 13 + 74 * k / (jahre.length - 1));
      const zwischen = (a, w, v) => { for (let k = 1; k < a.length; k++) if (v <= a[k] || k === a.length - 1){ const f = (v - a[k - 1]) / (a[k] - a[k - 1] || 1); return w[k - 1] + (w[k] - w[k - 1]) * Math.max(0, Math.min(1, f)); } return w[0]; };
      const x = j => zwischen(jahre, xs, j), jahrBei = xx => zwischen(xs, jahre, xx);
      el.innerHTML = `<div class="sd-zr" style="--zr-a:${r.farben[0]};--zr-b:${r.farben[1]}" role="img" aria-label="${t("zr.titel")}: ${jahrText(r.von)} – ${jahrText(r.bis)}">
        <small class="sd-zr-titel">${t("zr.titel")}</small><b class="sd-zr-jahr">${jahrText(r.von)}</b><span class="sd-zr-alter">${zeitalter(r.von)}</span>
        <div class="sd-zr-strahl"><i class="sd-zr-linie"></i><i class="sd-zr-fuell"></i>
          ${r.stationen.map(([j, ikon, text], k) => `<span class="sd-zr-station${k % 2 ? " unten" : ""}" data-j="${j}" style="left:${x(j).toFixed(1)}%"><svg viewBox="0 0 24 24" aria-hidden="true">${ZR_IKON[ikon]}</svg><em>${jahrText(j)}</em><small>${t(text)}</small></span>`).join("")}
          <span class="sd-zr-du" style="left:${x(r.von).toFixed(1)}%"><i></i><small>${t("zr.du")}</small></span></div>
        <button type="button" class="sd-zr-weiter">${t("zr.ueberspringen")}</button></div>`;
      el.hidden = false;
      const alter = el.querySelector(".sd-zr-alter"), jahr = el.querySelector(".sd-zr-jahr"), du = el.querySelector(".sd-zr-du"), fuell = el.querySelector(".sd-zr-fuell"), box = el.querySelector(".sd-zr");
      const stationen = [...el.querySelectorAll(".sd-zr-station")];
      const dauer = 4200, start = performance.now();
      let fertig = false;
      const ende = () => { if (fertig) return; fertig = true; cancelAnimationFrame(zeitreiseUhr); el.onclick = null; danach(); };
      const schritt = jetzt => {
        if (fertig) return;
        const p = Math.min(1, (jetzt - start - 500) / dauer), e = p <= 0 ? 0 : p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        const xx = 13 + 74 * e, j = jahrBei(xx);
        jahr.textContent = jahrText(j);
        du.style.left = xx.toFixed(2) + "%"; fuell.style.width = (xx - 13).toFixed(2) + "%"; alter.textContent = zeitalter(j);
        box.style.setProperty("--zr-t", e.toFixed(3));
        for (const s of stationen) if (!s.classList.contains("da") && xx >= parseFloat(s.style.left) - .2){ s.classList.add("da"); window.__erzweltErfolgFeier?.kaufTon?.(); }
        if (p < 1) zeitreiseUhr = requestAnimationFrame(schritt);
        else { box.classList.add("angekommen"); setTimeout(ende, 1100); }
      };
      zeitreiseUhr = requestAnimationFrame(schritt);
      el.onclick = ende;
    }
  return {zeitreise};
};
