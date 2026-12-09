// Was bringt jede Verbesserung bis zum Etappenende? (Matty, 9.12.2026: «Bringt dir jetzt kaum etwas» stand bei
// etwa der Hälfte; welche lohnen sich wirklich?)
//
// Ausgangslage: echte Spielstände aus Autopilot-Läufen ohne Verbesserungen, z. B.
//   node tools/autopilot/lauf.mjs --teil firma --stufe mittel --wissen ignore --bis "S.tag >= 120" --zustand-aus /tmp/m120.json
// Pro Spielstand und Verbesserung zwei Läufe mit demselben Zufall bis zum Etappenende, mit der echten Spiel-Logik
// (tagVor: Minen, Raffinerien, Transport, Fabriken, Markt, Löhne, Ruf):
//   A ohne, B mit der Verbesserung (Preis wie im Spiel abgezogen).
// Gemessen: Kasse am Etappenende B − A (= Netto nach Preis) und der Tag, ab dem B wieder vor A liegt.
// Die zweite Verbesserung eines Feldes wird zusätzlich zur ersten gemessen (die erste ist in A und B gratis drin).
// Vereinfachungen (für A und B gleich): Ereignisse aus; die Firma läuft so weiter, wie sie im Spielstand steht.
//   --spieler passiv   niemand entscheidet etwas (keine Einstellungen, Käufe, Umsetzungen)
//   --spieler verkauf  wie passiv, aber alle 10 Tage: liegt mehr als 3 Tage Verkauf im Lager, werden bis zu 5
//                      Verkäufer angestellt (Anwerbung wie im Spiel bezahlt) – die naheliegende Reaktion auf volles Lager
//
// Aufruf: node tools/autopilot/verbesserungen.mjs --zustand a.json [--zustand b.json …] [--spieler verkauf] [--url …] [--md bericht.md]
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const argv = process.argv.slice(2);
const alle = name => argv.flatMap((a, i) => a === '--' + name ? [argv[i + 1]] : []);
const arg = (name, std) => alle(name)[0] ?? std;
const url = arg('url', 'http://127.0.0.1:4173/index.html'), md = arg('md', ''), spieler = arg('spieler', 'passiv');
const browser = await chromium.launch({ headless:true });
const tabellen = [];

for (const datei of alle('zustand')){
  const page = await browser.newPage();
  await page.goto(url);
  const ls = JSON.parse(await readFile(datei, 'utf8'));
  await page.evaluate(ls => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); }, ls);
  await page.reload();
  await page.locator('#spielmenue-weiter').click();
  const r = await page.evaluate(spieler => {
    tempoSetzen(0);
    ereignisPruefen = () => {}; speichern = () => {}; dialogZeigen = () => {}; zeichnen = () => {}; notiz = () => {};
    const snap = JSON.stringify(S);
    const zufall = saat => { let a = saat >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
    const ende = etappenEnde();
    function lauf(gratis, kauf){
      S = JSON.parse(snap); Math.random = zufall(20261209);
      for (const id of gratis) S.perks[id] = true;
      if (kauf){ const e = PERK_INDEX[kauf], preis = perkKosten(e.perk); S.kasse -= preis; S.ausgegeben += preis; S.perks[kauf] = true;
        if (e.perk.sofort && e.perk.sofort.ruf) rufAendern(e.perk.sofort.ruf); }
      const kasse = [];
      while (S.tag < ende){
        if (spieler === "verkauf" && S.tag % 10 === 0 && warenLager() > 3 * verkaufsKraft() && S.verkaeufer < VERKAUF_PLAETZE){
          const n = Math.min(5, VERKAUF_PLAETZE - S.verkaeufer), preis = n * LOHN_PRO_KOPF;
          S.kasse -= preis; S.ausgegeben += preis; S.arbeiterGesamt += n; S.verkaeufer += n;
        }
        tagVor(); kasse.push(S.kasse);
      }
      return kasse;
    }
    const start = {tag:S.tag, kasse:Math.round(S.kasse), stufe:S.schwierigkeit, fabriken:S.fabriken.map(f => f.produkt).join(', '), ruf:S.ruf};
    const zeilen = [];
    for (const seg of WISSEN) seg.perks.forEach((p, i) => {
      const gratis = seg.perks.slice(0, i).map(x => x.id);
      const a = lauf(gratis, null), b = lauf(gratis, p.id);
      let wieder = null; for (let d = 0; d < a.length; d++) if (b[d] >= a[d]){ wieder = start.tag + d + 1; break; }
      zeilen.push({id:p.id, feld:seg.id, titel:p.titel, preis:perkKosten(p), netto:Math.round(b.at(-1) - a.at(-1)), wieder, dazu:gratis.join(', ')});
    });
    return {start, zeilen};
  }, spieler);
  tabellen.push({datei, ...r});
  console.log(`== ${datei}: ${r.start.stufe}, Tag ${r.start.tag}, Kasse ${r.start.kasse}, Fabriken ${r.start.fabriken}`);
  for (const z of r.zeilen) console.log(`  ${z.id.padEnd(8)} Preis ${String(z.preis).padStart(7)}  Netto bis Etappenende ${String(z.netto).padStart(9)}  wieder vorn ab Tag ${z.wieder ?? '–'}${z.dazu ? '  (zusätzlich zu ' + z.dazu + ')' : ''}`);
  await page.close();
}
await browser.close();

if (md){
  const chf = n => (n < 0 ? '−' : '') + "CHF " + Math.abs(n).toLocaleString('de-CH').replace(/,/g, "'");
  let out = '# Verbesserungen: Was bringt jede bis zum Etappenende?\n\nErzeugt mit `tools/autopilot/verbesserungen.mjs` (Methode im Kopf der Datei).\n';
  for (const t of tabellen){
    out += `\n## ${t.start.stufe}, ab Tag ${t.start.tag}, Spieler «${spieler}» (Kasse ${chf(t.start.kasse)}, Fabriken: ${t.start.fabriken})\n\n| Verbesserung | Preis | Netto bis Tag 720 | wieder vorn ab Tag |\n|---|---|---|---|\n`;
    for (const z of t.zeilen) out += `| ${z.titel} (${z.id})${z.dazu ? ' – nach ' + z.dazu : ''} | ${chf(z.preis)} | ${chf(z.netto)} | ${z.wieder ?? 'nie'} |\n`;
  }
  await writeFile(md, out);
}
