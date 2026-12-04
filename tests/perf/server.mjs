// Kleiner Server wie Vercel: liefert HTML/JS/CSS mit Brotli oder gzip aus (für realistische Ladezeit-Messungen).
// Aufruf: node tests/perf/server.mjs [port=4174]   – dient das Repo-Verzeichnis aus
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const port = +(process.argv[2] || 4174);
const TYPEN = {".html":"text/html; charset=utf-8", ".js":"text/javascript", ".css":"text/css", ".json":"application/json", ".svg":"image/svg+xml", ".png":"image/png", ".webp":"image/webp", ".ogg":"audio/ogg", ".mp3":"audio/mpeg", ".woff2":"font/woff2"};
const cache = new Map();
http.createServer((req, res) => {
  const datei = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/\/$/, "/index.html"));
  if (!datei.startsWith(root) || !fs.existsSync(datei) || fs.statSync(datei).isDirectory()){ res.writeHead(404); return res.end(); }
  const ext = path.extname(datei), typ = TYPEN[ext] || "application/octet-stream", roh = fs.readFileSync(datei);
  const kann = /text|javascript|json|svg/.test(typ), ae = req.headers["accept-encoding"] || "";
  const art = kann && /\bbr\b/.test(ae) ? "br" : kann && /gzip/.test(ae) ? "gzip" : null;
  let daten = roh;
  if (art){ const k = datei + "|" + art + "|" + fs.statSync(datei).mtimeMs;
    if (!cache.has(k)) cache.set(k, art === "br" ? zlib.brotliCompressSync(roh, {params:{[zlib.constants.BROTLI_PARAM_QUALITY]:5}}) : zlib.gzipSync(roh, {level:6}));
    daten = cache.get(k); }
  res.writeHead(200, {"Content-Type":typ, "Content-Length":daten.length, ...(art ? {"Content-Encoding":art} : {}), "Cache-Control":"no-cache"});
  res.end(daten);
}).listen(port, "127.0.0.1", () => console.log(`Messserver: http://127.0.0.1:${port}/ (Brotli/gzip wie Vercel)`));
