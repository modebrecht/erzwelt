# Vergleicht zwei Ordner von tests/ui-vergleich.mjs: Grösse und Pixel jeder Aufnahme.
# Aufruf: python3 tests/ui-vergleich.py <ordner-a> <ordner-b>   (Rückgabe 1, wenn etwas abweicht)
import sys, os
from PIL import Image, ImageChops

a, b = sys.argv[1], sys.argv[2]
schlecht = 0
for name in sorted(os.listdir(a)):
    if not name.endswith('.png'): continue
    pa, pb = os.path.join(a, name), os.path.join(b, name)
    if not os.path.exists(pb): print('fehlt', name); schlecht += 1; continue
    ia, ib = Image.open(pa).convert('RGB'), Image.open(pb).convert('RGB')
    if ia.size != ib.size:
        print(f'{name}: Grösse {ia.size} → {ib.size}'); schlecht += 1; continue
    diff = ImageChops.difference(ia, ib)
    daten = diff.get_flattened_data() if hasattr(diff, "get_flattened_data") else diff.getdata()
    n = sum(1 for p in daten if max(p) > 24)
    if n > 20: print(f'{name}: {n} Pixel anders'); schlecht += 1
print('gleich' if not schlecht else f'{schlecht} abweichend')
sys.exit(1 if schlecht else 0)
