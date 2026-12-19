import { mkdir, readFile, writeFile } from "node:fs/promises";
import { access } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { gzipSync, gunzipSync } from "node:zlib";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const corePath = path.join(root, "erzwelt-core.html");
const manifestPath = path.join(root, "patches.json");
const offline = process.argv[2] === "--offline";

// Funktionen aus module/ nicht umhüllen: neue Schritte melden sich als Teil im Modul an
{
  const r = spawnSync(process.execPath, [path.join(root, "scripts/neuzuweisungen.mjs"), "--pruefen"], { cwd: root, encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr || r.stdout || "neuzuweisungen --pruefen fehlgeschlagen");
}
const outputPath = path.join(root, offline ? "artifacts/erzwelt-offline.html" : "index.html");

const source = await readFile(corePath, "utf8");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const sourceRedirect = '<meta data-erzwelt-source-redirect http-equiv="refresh" content="0;url=./index.html">';
const inertCoreScript = '<script type="text/plain" data-erzwelt-core>';
if (source.split(sourceRedirect).length !== 2 || source.split(inertCoreScript).length !== 2) {
  throw new Error("Weiterleitung und Spielskript müssen in erzwelt-core.html genau einmal markiert sein");
}
// Sichtbare Texte (textVon) laden vor dem Spielskript: auch der Kern holt seine Texte dort.
const texte = await readFile(path.join(root, "texte.de.js"), "utf8");
// Ersetzung als Funktion: Texte dürfen «$&» usw. enthalten (z. B. textMuster)
// Schriften (SIL OFL, vendor/fonts) eingebettet statt von Google: keine fremde Anfrage, kein Warten beim ersten Bild,
// keine IP-Adressen an Google, funktioniert auch ohne Internet. Variable Schriften: alle Stärken in einer Datei.
const schriftMarke = "<!-- erzwelt-schriften: Baloo 2 und Nunito aus vendor/fonts, beim Build eingebettet (keine Anfrage an Google) -->";
if (source.split(schriftMarke).length !== 2) throw new Error("Schrift-Marke muss in erzwelt-core.html genau einmal stehen");
const schrift = async (familie, datei, staerken) => `@font-face{font-family:'${familie}';font-style:normal;font-weight:${staerken};font-display:swap;` +
  `src:url(data:font/woff2;base64,${(await readFile(path.join(root, "vendor/fonts", datei))).toString("base64")}) format('woff2')}`;
const schriften = `<style data-erzwelt-schriften>${await schrift("Baloo 2", "baloo-2-latin-wght-normal.woff2", "400 800")}${await schrift("Nunito", "nunito-latin-wght-normal.woff2", "200 1000")}</style>`;
// erzweltSpaet(datei): eine «spaet»-Datei einmal ausführen (synchron, ohne Netz)
const spaetHelfer = `<script>window.erzweltSpaet = datei => { const el = document.querySelector('script[type="text/plain"][data-erzwelt-patch=' + JSON.stringify(datei) + ']');
  if (!el || el.dataset.gelaufen) return; el.dataset.gelaufen = "1"; const s = document.createElement("script"); s.textContent = el.textContent; document.head.append(s); };<\/script>`;
for (const datei of manifest.spaet || []) if (!manifest.groups.some(g => g.files.includes(datei))) throw new Error(`spaet: ${datei} steht in keiner Gruppe`);
const core = source.replace(schriftMarke, () => schriften + spaetHelfer).replace(sourceRedirect, "").replace(inertCoreScript,
  () => `<script data-erzwelt-texte="texte.de.js">\n${texte.replace(/<\/script/gi, "<\\/script")}\n<\/script>\n<script>`);

function assertScriptSyntax(source, filename) {
  try {
    new vm.Script(source, { filename });
  } catch (error) {
    throw new Error(`JavaScript-Syntaxfehler in ${filename}: ${error.message}`);
  }
}

if (!Array.isArray(manifest.groups) || !manifest.groups.length) {
  throw new Error("patches.json enthält keine Patch-Gruppen");
}

const entries = manifest.groups.flatMap(group => {
  if (!group || typeof group.name !== "string" || !Array.isArray(group.files)) {
    throw new Error("Ungültige Patch-Gruppe in patches.json");
  }
  return group.files.map(file => ({ group: group.name, file }));
});

const names = entries.map(x => x.file);
const duplicates = names.filter((name, i) => names.indexOf(name) !== i);
if (duplicates.length) {
  throw new Error(`Doppelte Patch-Dateien: ${[...new Set(duplicates)].join(", ")}`);
}

if (!core.includes("</body>")) {
  throw new Error("erzwelt-core.html enthält kein </body>");
}

const coreScripts = [...core.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
if (!coreScripts.length) {
  throw new Error("erzwelt-core.html enthält kein eingebettetes JavaScript");
}
coreScripts.forEach((match, index) => assertScriptSyntax(match[1], `erzwelt-core.html#script-${index + 1}`));

// Kein Text mit «…» abschneiden: Texte sollen umbrechen (oder scrollen), nie unlesbar gekürzt werden.
// Gilt für alles ausser Fremdbibliotheken in vendor/.
function assertKeinAbschneiden(source, filename) {
  if (filename.startsWith("vendor/")) return;
  const treffer = source.match(/text-overflow\s*:\s*ellipsis|line-clamp\s*:\s*[1-9]/i);
  if (treffer) throw new Error(`${filename}: «${treffer[0]}» schneidet Text mit … ab – stattdessen umbrechen lassen (white-space:normal)`);
}
assertKeinAbschneiden(core, "erzwelt-core.html");

// Sichtbare Texte gehören nach texte.de.js (textVon). Findet deutsche Sätze direkt im Code und bricht ab.
// Ausnahmen: Datendateien (Orte, Tiere) und Vergleiche (=== / startsWith / includes), die einen angezeigten Text wiedererkennen.
const TEXT_DATEN = new Set(["texte.de.js"]);   // die einzige Datei mit deutschen Anzeigetexten
const DEUTSCH = /\b(und|der|die|das|ist|nicht|mit|für|ein|eine|zu|auf|du|dein|deine|wird|sind|noch|jetzt|im|in|an|von|den|dem|bei|aus|oder|ohne|kein|keine|mehr|wie|nur|auch|hier|zum|zur|hat|wurde|werden|es|sie)\b/i;
const texteImCode = [];
function assertKeineTexteImCode(source, filename) {
  if (filename.startsWith("vendor/") || TEXT_DATEN.has(filename)) return;
  const code = source.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " ")).replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");
  const re = /"((?:[^"\\\n]|\\.){12,})"|'((?:[^'\\\n]|\\.){12,})'|`((?:[^`\\]|\\.){12,}?)`/g;
  for (const m of code.matchAll(re)) {
    const roh = (m[1] ?? m[2] ?? m[3]).replace(/\$\{[^}]*\}/g, " ").replace(/<[^>]+>/g, " ").trim();
    const woerter = roh.match(/[A-Za-zÄÖÜäöüß]{2,}/g) || [];
    const kopf = roh.replace(/^[\s:·,.–-]+/, "");   // «<b>${ort}</b>: Sicherheit verbessert.» beginnt nach dem Entfernen mit «:»
    if (woerter.length < 3 || !/^[A-ZÄÖÜ«✓]/.test(kopf) || !(DEUTSCH.test(roh) || /[äöüÄÖÜß]/.test(roh))) continue;
    if (/[{};]|=>|#[0-9a-f]{3}|\d+px|var\(--|https?:/.test((m[1] ?? m[2] ?? m[3]).replace(/\$\{[^}]*\}/g, ""))) continue;   // Code/CSS, aber ${…} in Texten ist erlaubt
    const davor = code.slice(Math.max(0, m.index - 24), m.index);
    if (/(===|!==|==|!=)\s*$|\.(startsWith|endsWith|includes|indexOf)\(\s*$/.test(davor) || /^\s*(===|!==)/.test(code.slice(m.index + m[0].length, m.index + m[0].length + 6))) continue;
    const zeile = code.slice(0, m.index).split("\n").length;
    texteImCode.push(`${filename}:${zeile}: «${roh.slice(0, 60)}»`);
  }
}
/* Zweite, strengere Prüfung: kurze deutsche Wörter und Umlaute in Zeichenketten,
   Template-Texten und Regex-Literalen (auch Vergleiche und Muster). Texte gehören nach
   texte.de.js; Muster über Text mit textMuster(schluessel) oder textWoerter(schluessel). */
const DEUTSCHE_WOERTER = /(?:^|[^\w-])(Tag|Tage|Monat|Name|Personen|eingestellt|fehlt|Kasse|Löhne|Gewinn|Etappengewinn|Gesamtgewinn|noch|keine?|nicht|und|oder|der|die|das|mit|von|für|ist|sind|seit|neu eröffnet|gestoppt)(?![\w-])/;
function assertKeineDeutschenWoerter(source, filename) {
  if (filename.startsWith("vendor/") || TEXT_DATEN.has(filename)) return;
  const code = source.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " ")).replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");
  const re = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`|(?<=[(,=:!&|?;{}\[]\s*)\/((?:[^/\\\n]|\\.)+)\/[gimsuy]*/g;
  for (const m of code.matchAll(re)) {
    const roh = (m[1] ?? m[2] ?? m[3] ?? m[4] ?? "").replace(/\$\{[^}]*\}/g, " ").replace(/<[^>]+>/g, " ");
    const text = roh.replace(/A-Za-zÄÖÜäöüß|ÄÖÜäöüß|äöüÄÖÜß/g, "");
    if (/^\s*[a-z0-9]+(\.[a-zA-Z0-9-]+)+\s*$/.test(text)) continue;       // Textschlüssel
    if ((m[1] ?? m[2]) !== undefined && /^\s*[a-z][a-z0-9-]*\s*$/.test(text)) continue;   // kurzer Schlüssel oder Kennung
    if (/var\(--|\d+px|rgba?\(|#[0-9a-f]{3}\b|[{};]\s*$/.test(text) && !/[äöüÄÖÜß]/.test(text)) continue;   // CSS
    if (!/[äöüÄÖÜß]/.test(text) && !DEUTSCHE_WOERTER.test(text)) continue;
    const zeile = code.slice(0, m.index).split("\n").length;
    texteImCode.push(`${filename}:${zeile}: «${text.trim().slice(0, 60)}»`);
  }
}
/* Kein nachträgliches Umbauen von fertigem HTML mit Mustern (bricht, sobald sich eine
   Vorlage ändert). Stattdessen: Platz in der Vorlage ({name}) und den Inhalt als Teil liefern. */
// Jeder Textschlüssel, den der Code verwendet, muss in texte.de.js stehen (sonst «Text fehlt» erst im Spiel).
// Geprüft werden feste Schlüssel: textVon/textMuster/textWoerter("…") und t("…") in Dateien mit
// «const t = (k, w) => textVon("bereich." + k …». Zusammengesetzte Schlüssel («"start-" + art») prüft das nicht.
const textKontext = { };
vm.runInNewContext(texte + "\n;globalThis.__schluessel = Object.keys(TEXTE_DE);", textKontext);
const textSchluessel = new Set(textKontext.__schluessel);
const fehlendeTexte = [];
function assertTexteVorhanden(source, filename) {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " ")).replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");
  const zeile = i => code.slice(0, i).split("\n").length;
  for (const m of code.matchAll(/\b(?:textVon|textMuster|textWoerter)\(\s*"([^"]+)"\s*(?=[,)])/g))
    if (!textSchluessel.has(m[1])) fehlendeTexte.push(`${filename}:${zeile(m.index)}: ${m[1]}`);
  const bereich = code.match(/const t = \(k, w\) => textVon\("([a-z0-9-]+)\." \+ k/);
  if (bereich) for (const m of code.matchAll(/(?<![\w.$])t\(\s*"([^"]+)"\s*(?=[,)])/g))
    if (!textSchluessel.has(bereich[1] + "." + m[1])) fehlendeTexte.push(`${filename}:${zeile(m.index)}: ${bereich[1]}.${m[1]}`);
}
function assertKeinHtmlUmbau(source, filename) {
  if (filename.startsWith("vendor/") || TEXT_DATEN.has(filename)) return;
  const code = source.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " ")).replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");
  for (const m of code.matchAll(/\.(?:replace|replaceAll|split)\(\s*(?:\/\(?<|["'`]<|new RegExp\(\s*["'`]\(?<)/g)) {
    const zeile = code.slice(0, m.index).split("\n").length;
    texteImCode.push(`${filename}:${zeile}: HTML wird nachträglich umgebaut – Platz in der Vorlage anlegen`);
  }
}
for (const script of coreScripts) if (!script[0].includes("data-erzwelt-texte")) {
  assertKeineTexteImCode(script[1], "erzwelt-core.html");
  assertKeineDeutschenWoerter(script[1], "erzwelt-core.html");
  assertTexteVorhanden(script[1], "erzwelt-core.html");
}

const blocks = [];
for (const { group, file } of entries) {
  const filePath = path.join(root, file);
  await access(filePath);
  const source = await readFile(filePath, "utf8");
  if (!source.trim()) throw new Error(`${file} ist leer`);
  assertScriptSyntax(source, file);
  assertKeinAbschneiden(source, file);
  assertKeineTexteImCode(source, file);
  assertKeineDeutschenWoerter(source, file);
  assertKeinHtmlUmbau(source, file);
  assertTexteVorhanden(source, file);

  // Each source remains its own classic-script execution unit. This preserves
  // the existing patch order and avoids changing global declaration semantics.
  const safeSource = source.replace(/<\/script/gi, "<\\/script");
  // «spaet» (patches.json): steckt in der Datei (offline), läuft aber erst bei Bedarf – erzweltSpaet(datei).
  // Beispiel pdf-lib (513 KB) nur fürs Zertifikat: spart beim Start Lesezeit (Schul-PC ≈ 0,2 s).
  const spaet = (manifest.spaet || []).includes(file);
  blocks.push(
    `\n<!-- ERZWELT PATCH · ${group} · ${file}${spaet ? " · erst bei Bedarf" : ""} -->\n` +
    `<script ${spaet ? 'type="text/plain" ' : ""}data-erzwelt-patch="${file}" data-erzwelt-group="${group}">\n${safeSource}\n<\/script>\n`
  );
}
// Jeder Textschlüssel nur einmal: sonst gewinnt still der spätere (6.12.2026: «transformation.material» doppelt)
{
  const schluessel = [...texte.matchAll(/^\s*"([a-z0-9.-]+)":/gm)].map(m => m[1]), gesehen = new Set(), doppelt = new Set();
  for (const k of schluessel){ if (gesehen.has(k)) doppelt.add(k); gesehen.add(k); }
  if (doppelt.size) throw new Error(`Textschlüssel doppelt in texte.de.js: ${[...doppelt].join(", ")}`);
}
// texte.de.js enthält nur Sätze (7.12.2026): Bauteile wie div, span, button, Tabellen, class= oder style=
// gehören in den Code. Erlaubt sind Betonungen im Satz: <b>, <br>, <em>, <strong>.
{
  const bauteil = /<(div|span|button|section|p|small|h[1-6]|ul|ol|li|table|tr|td|th|svg|img|input|label|details|summary|a)\b|\b(class|style)=/;
  const zeilen = [...texte.matchAll(/^\s*"([a-z0-9._-]+)":\s*([`"])([\s\S]*?)\2,?[ \t]*$/gm)]
    .filter(m => bauteil.test(m[3])).map(m => m[1]);
  if (zeilen.length) throw new Error(`${zeilen.length} Texte mit HTML-Bauteilen in texte.de.js – Bauteil in den Code, Satz bleibt im Text:\n` + zeilen.join("\n"));
}
// Dorf-Aufgaben: Die Handlung steht im ersten Satz (Matty, 19.12.2026, E1 aus docs/ANALYSE-2026-12-19.md).
// Auf dem Handy klappt die Karte nach 8 s auf den ersten Satz zu (aufgabeKurz in siedlung.js) – steht dort nur der
// Grund («Es ist um 1850.»), sieht das Kind nicht mehr, was es tun soll.
{
  const verben = /^(Baue|Tippe|Fälle|Lass|Lies|Sammle|Gib|Giess|Schleife|Verbessere|Verkaufe|Schmiede|Mach)\b/;
  const falsch = [...texte.matchAll(/^\s*"siedlung\.schritt\.([a-z0-9-]+)":\s*"(.*)",?\s*$/gm)]
    .filter(m => !/^fertig\d*$/.test(m[1]) && !verben.test(m[2])).map(m => `${m[1]}: ${m[2].slice(0, 60)}`);
  if (falsch.length) throw new Error(`${falsch.length} Dorf-Aufgaben beginnen nicht mit der Handlung (Baue …, Tippe …) – Grund nach hinten:\n` + falsch.join("\n"));
}
// «!important» nur nach unten (Matty, 6.12.2026): neue Regeln sollen sich nicht mehr gegenseitig überstimmen.
// Grenze in scripts/css-grenze.json; sinkt die Zahl, wird die Grenze hier gleich mitgesenkt.
{
  const grenzePfad = path.join(root, "scripts/css-grenze.json");
  const grenze = JSON.parse(await readFile(grenzePfad, "utf8"));
  const zaehlen = text => (text.match(/!important/g) || []).length;
  let n = zaehlen(source) + zaehlen(texte);
  const proDatei = [], bewegungsRegeln = [];
  // bewegung-immer.js löscht zur Laufzeit jede CSS-Regel mit «prefers-reduced-motion».
  // Solche Blöcke wirken nie (auch «no-preference» nicht) – Bewegung nur über body[data-anim] steuern.
  const bewegungMedia = /@media[^{]*prefers-reduced-motion/;
  if (bewegungMedia.test(source)) bewegungsRegeln.push("erzwelt-core.html");
  for (const { file } of entries){
    if ((manifest.spaet || []).includes(file) || file.startsWith("vendor/")) continue;
    const inhalt = await readFile(path.join(root, file), "utf8");
    const k = zaehlen(inhalt);
    if (k) proDatei.push(`${k} ${file}`);
    n += k;
    if (file !== "bewegung-immer.js" && bewegungMedia.test(inhalt)) bewegungsRegeln.push(file);
  }
  if (bewegungsRegeln.length) throw new Error(`@media (prefers-reduced-motion …) wirkt nie (bewegung-immer.js löscht es). Stattdessen body[data-anim="0"] verwenden:\n` + bewegungsRegeln.join("\n"));
  if (n > grenze.important){
    throw new Error(`${n} × !important, erlaubt sind höchstens ${grenze.important}. Regel ohne !important schreiben (Spezifität oder Reihenfolge).\n` +
      proDatei.sort((a, b) => parseInt(b) - parseInt(a)).slice(0, 8).join("\n"));
  }
  if (n < grenze.important){
    grenze.important = n;
    await writeFile(grenzePfad, JSON.stringify(grenze, null, 2) + "\n", "utf8");
    console.log(`!important: ${n} – Grenze gesenkt.`);
  }
}
if (fehlendeTexte.length) throw new Error(`${fehlendeTexte.length} Textschlüssel fehlen in texte.de.js:\n` + fehlendeTexte.join("\n"));
if (texteImCode.length) throw new Error(`${texteImCode.length} sichtbare Texte im Code – nach texte.de.js verschieben (python3 scripts/texte_migration.py <datei>):\n` + texteImCode.join("\n"));

const banner = [
  "<!--",
  "  ERZWELT STANDALONE BUILD",
  "  Generated from erzwelt-core.html + patches.json.",
  "  Do not hand-edit this generated file; edit the source files and rebuild.",
  `  Patch manifest version: ${manifest.version ?? "unknown"}`,
  `  Patch count: ${entries.length}`,
  "-->",
  ""
].join("\n");

// Intro-Bilder sind eigene SVGs (firma-intro-bilder.js, geschichte-bilder.js) und stecken als Patch im Paket
const standalone = banner + core.replace("</body>", () => blocks.join("") + "</body>");   // Funktion: «$&» im Code bleibt unverändert

// Packaging gates: the generated file must contain every patch exactly once,
// in manifest order, and must not depend on the old HTTP loader at runtime.
const embedded = [...standalone.matchAll(/data-erzwelt-patch="([^"]+)"/g)].map(match => match[1]);
if (embedded.length !== names.length || embedded.some((name, i) => name !== names[i])) {
  throw new Error("Standalone-Patchreihenfolge stimmt nicht mit patches.json überein");
}
if (new Set(embedded).size !== embedded.length) {
  throw new Error("Standalone enthält doppelte Patch-Marker");
}
if (standalone.includes('fetch("./erzwelt-core.html"') || standalone.includes('fetch("./patches.json"')) {
  throw new Error("Standalone enthält noch Abhängigkeiten des alten HTTP-Loaders");
}
if (standalone.includes('<script src="./')) {
  throw new Error("Standalone enthält noch lokale externe Script-Abhängigkeiten");
}
if (!standalone.includes("ERZWELT STANDALONE BUILD")) {
  throw new Error("Standalone-Build-Banner fehlt");
}

// Zwei Ausgaben (4.12.2026, docs/PERFORMANCE.md):
// - index.html (Vercel): das Dokument direkt. Vercel liefert es komprimiert aus (≈ 1,1 MB statt 2 MB gepackt
//   in Base64) und der Browser muss nichts entpacken oder per document.write neu aufbauen.
// - artifacts/erzwelt-offline.html (--offline): gzip + Base64 in einer Datei (≈ 2 MB statt 3,9 MB) zum
//   Weitergeben ohne Server; der Browser entpackt sie beim Öffnen.
const sourceBytes = Buffer.from(standalone, "utf8");
let compressed = gzipSync(sourceBytes, { level: 9, mtime: 0 });
// Equivalent gzip streams can vary across zlib versions. Reuse an existing
// stream only if its decoded bytes match the exact generated source.
try {
  const previous = await readFile(outputPath, "utf8");
  const match = previous.match(/id="erzwelt-standalone-gzip" type="application\/octet-stream">([A-Za-z0-9+/=]+)<\/script>/);
  if (match) {
    const candidate = Buffer.from(match[1], "base64");
    if (candidate.toString("base64") === match[1] && gunzipSync(candidate).equals(sourceBytes)) compressed = candidate;
  }
} catch {
  // Missing or invalid old output: retain newly generated stream.
}
const payload = compressed.toString("base64");

// Build-time round-trip gate: packing must be lossless before anything is written.
const roundTrip = gunzipSync(compressed).toString("utf8");
if (roundTrip !== standalone) {
  throw new Error("Komprimierter Standalone-Payload ist nicht verlustfrei");
}

const bootstrap = `<!doctype html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0b3648">
<title>Erzwelt — Rohstoffe &amp; Lieferketten</title>
<style>html,body{margin:0;min-height:100%;background:radial-gradient(130% 120% at 50% 0%,#165676,#0b3648 44%,#082a39 100%)}</style>
</head>
<body>
<script id="erzwelt-standalone-gzip" type="application/octet-stream">${payload}<\/script>
<script>
(async()=>{
  try{
    if(typeof DecompressionStream!=="function")throw new Error("Dieser Browser unterstützt DecompressionStream nicht.");
    const b64=document.getElementById("erzwelt-standalone-gzip").textContent.trim();
    const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    const html=await new Response(stream).text();
    document.open();
    document.write(html);
    document.close();
  }catch(error){
    document.body.innerHTML='<main style="font:16px system-ui;padding:24px;max-width:680px;margin:auto"><h1>Erzwelt konnte nicht gestartet werden</h1><p>Bitte öffne die Datei in einem aktuellen Browser.</p><pre style="white-space:pre-wrap"></pre></main>';
    document.querySelector("pre").textContent=String(error&&error.message||error);
  }
})();
<\/script>
</body>
</html>
`;

// Bootstrap gates: self-contained release entry, no old loader and valid JS.
if (bootstrap.includes('fetch("./erzwelt-core.html"') || bootstrap.includes('fetch("./patches.json"')) {
  throw new Error("index.html enthält noch Abhängigkeiten des alten HTTP-Loaders");
}
if (bootstrap.includes('<script src="./')) {
  throw new Error("index.html enthält lokale externe Script-Abhängigkeiten");
}
const bootstrapScripts = [...bootstrap.matchAll(/<script\b(?![^>]*\btype="application\/octet-stream")[^>]*>([\s\S]*?)<\/script>/gi)];
bootstrapScripts.forEach((match, index) => assertScriptSyntax(match[1], `index.html#bootstrap-${index + 1}`));

const ausgabe = offline ? bootstrap : standalone;
await mkdir(path.dirname(outputPath), {recursive:true});
await writeFile(outputPath, ausgabe, "utf8");

const written = await readFile(outputPath, "utf8");
if (written !== ausgabe) {
  throw new Error("Geschriebene index.html weicht vom erzeugten Inhalt ab");
}

console.log(`Generated ${path.relative(root, outputPath)} with ${entries.length} embedded patches.`);
console.log(`JavaScript syntax passed: ${coreScripts.length} core script(s) + ${entries.length} patch scripts + ${bootstrapScripts.length} bootstrap script(s).`);
console.log(`Packed standalone: ${Buffer.byteLength(standalone, "utf8")} bytes -> ${Buffer.byteLength(bootstrap, "utf8")} bytes.`);
console.log("Standalone verification passed: lossless payload, no external scripts, patch order exact.");
console.log("Intro: Dorfgeschichte (3 Bilder) und Firma (3 SVG) im Paket, keine externen Bilder.");
