#!/bin/bash
# Vorher-Nachher-Prüfung für Umbauten, die NICHTS Sichtbares ändern sollen.
#   tools/pruefen/vergleich.sh basis      → Stand von jetzt als Basis aufnehmen (vor der Änderung, z. B. auf sauberem main)
#   tools/pruefen/vergleich.sh            → nach der Änderung: bauen, gleich aufnehmen, mit Basis vergleichen
# Prüft: 114 Bilder (tests/ui-vergleich.mjs, 3 Grössen) und Stilwerte aller Karten-Orte inkl. Animationen
# (tests/stil-vergleich.mjs). Ausgabe «gleich» = nichts verändert. Grenze für !important wird beim Bauen gesenkt –
# bei Proben vorher scripts/css-grenze.json zurücksetzen (git checkout scripts/css-grenze.json).
set -u
cd "$(dirname "$0")/../.."
A=${VERGLEICH_DIR:-/tmp/erzwelt-vergleich}; mkdir -p "$A"
export NODE_PATH=$(npm root -g)
node scripts/build-standalone.mjs > "$A/build.log" 2>&1 || { echo BUILDFEHLER; grep -m3 Error "$A/build.log"; exit 2; }
python3 -m http.server 4173 --bind 127.0.0.1 >/dev/null 2>&1 & SP=$!; sleep 1
ziel=$([ "${1:-}" = basis ] && echo a || echo p)
rm -rf "$A/ui-$ziel"; timeout 900 node tests/ui-vergleich.mjs "$A/ui-$ziel" > /dev/null 2>&1; r1=$?
timeout 600 node tests/stil-vergleich.mjs "$A/stil-$ziel.json" > /dev/null 2>&1; r2=$?
kill $SP 2>/dev/null
[ $r1 -ne 0 ] || [ $r2 -ne 0 ] && { echo "AUFNAHME FEHLER (Bilder $r1, Stil $r2)"; exit 3; }
[ "$ziel" = a ] && { echo "Basis aufgenommen in $A"; exit 0; }
python3 tests/ui-vergleich.py "$A/ui-a" "$A/ui-p" > "$A/bilder.log"; b=$?
node tests/stil-vergleich.mjs --vergleich "$A/stil-a.json" "$A/stil-p.json" > "$A/stil.log"; s=$?
echo "Bilder: $(tail -1 "$A/bilder.log")"; grep -v "gleich$" "$A/bilder.log" | head -20
echo "Stil:   $(tail -1 "$A/stil.log")"
exit $(( b || s ))
