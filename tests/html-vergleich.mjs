// HTML-Vergleich: erzeugtes HTML aller Dock-Seiten und Blätter (Minen, Raffinerien, Fabriken) in 3 Spielständen.
// Aufruf: Server auf 4173, dann  node tests/html-vergleich.mjs > a.json  (vorher/nachher vergleichen).
// Findet Umbauten an Vorlagen, die gleich aussehen sollen; Bildvergleich sieht nur, was sichtbar ist.
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
const b = await chromium.launch(); const out = {};
for (const datei of ["firma-start","firma-tipp","firma-aufgabe9"]) {
  const p = await b.newPage({viewport:{width:412,height:915}});
  await p.goto("http://127.0.0.1:4173/index.html");
  const ls = JSON.parse(await readFile(`tests/zustaende/${datei}.json`,"utf8"));
  await p.evaluate(ls => { localStorage.clear(); for (const [k,v] of Object.entries(ls)) localStorage.setItem(k,v); }, ls);
  await p.reload(); await p.locator('#spielmenue-weiter').click(); await p.waitForTimeout(800);
  await p.evaluate(() => tempoSetzen(0));
  const seiten = await p.evaluate(() => [...document.querySelectorAll("#dock [data-seite]")].map(x => x.dataset.seite));
  for (const s of seiten) {
    await p.evaluate(s => document.querySelector(`#dock [data-seite="${s}"]`).click(), s); await p.waitForTimeout(400);
    out[datei+"/"+s] = await p.evaluate(() => (document.getElementById("seite")?.innerHTML || "") + (document.getElementById("dock")?.innerHTML || ""));
  }
  for (const [art, liste] of [["mine","minen"],["raff","raff"],["fab","fabriken"]]) {
    out[datei+"/blatt-"+art] = await p.evaluate(async ([art, liste]) => { const roh = S[liste] || {}; const ids = art === "fab" ? [...new Set([...Object.keys(roh), ...Object.values(roh).map(f => f && f.land)].filter(x => x && LAND[x]))] : Object.keys(roh); let h = "";
      for (const id of ids) { try { blattFuellen(art, id); } catch (e) { h += "FEHLER " + e.message; continue; } await new Promise(r => setTimeout(r, 150)); h += document.getElementById("blatt")?.innerHTML || ""; } blattZu(); return h; }, [art, liste]);
  }
  await p.close();
}
const norm = s => s.replace(/\s+/g, " ").replace(/> </g, "><");
for (const k in out) out[k] = norm(out[k]);
console.log(JSON.stringify(out)); await b.close();
