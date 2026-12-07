// Neues Spiel (Mittel), Autopilot-ähnlich laufen lassen, jede Sekunde alle sichtbaren «darüberliegenden» Elemente erfassen
import { chromium } from "playwright";
const b = await chromium.launch(); const p = await b.newPage({viewport:{width:412,height:915}, isMobile:true, hasTouch:true});
await p.goto("http://127.0.0.1:4173/index.html");
await p.locator('#spielmenue-neu').click(); await p.waitForTimeout(1500);
const proben = [];
for (let s = 0; s < 70; s++) {
  proben.push(await p.evaluate(() => {
    const sicht = el => { if (!el) return false; const c = getComputedStyle(el); if (c.display === "none" || c.visibility === "hidden" || +c.opacity < .05) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight; };
    // alles, was fixed/absolute über der Karte liegt und nicht Karte/Dock/HUD ist
    const out = [];
    for (const el of document.querySelectorAll("body *")) {
      const c = getComputedStyle(el); if (!["fixed","absolute","sticky"].includes(c.position)) continue;
      if (el.closest("#welt,#dock,#hud,#karte-zoom,svg,canvas,#siedlung")) continue;
      if (!sicht(el)) continue; if (el.parentElement && ["fixed","absolute"].includes(getComputedStyle(el.parentElement).position) && sicht(el.parentElement) && !el.parentElement.matches("body,#spiel")) continue;
      const r = el.getBoundingClientRect(); if (r.width * r.height < 2000) continue;
      out.push((el.id ? "#" + el.id : el.tagName.toLowerCase() + "." + [...el.classList].slice(0,2).join(".")) );
    }
    return out; }));
  // wie ein Kind: auf das tippen, was die Aufgabe zeigt / weiter-Knöpfe
  await p.evaluate(() => { const w = document.querySelector('.tipp-weiter:not([hidden]), #dialog:not([hidden]) button, .ueberlage:not([hidden]) [data-tun="zu"], #bilder-intro .intro-weiter'); w?.click?.(); });
  await p.waitForTimeout(1000);
}
const zaehl = {}; let mehrfach = 0;
for (const pr of proben) { for (const x of pr) zaehl[x] = (zaehl[x]||0) + 1; if (pr.length > 1) mehrfach++; }
console.log(JSON.stringify(zaehl, null, 1)); console.log("Sekunden mit 2+ Einblendungen:", mehrfach, "von", proben.length);
console.log(proben.filter(x => x.length > 1).slice(0, 12).map(x => x.join(" + ")).join("\n"));
await b.close();
