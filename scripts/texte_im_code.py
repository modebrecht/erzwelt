# Findet sichtbare deutsche Texte direkt im Code (ausserhalb texte.de.js). Aufruf: python3 texte_im_code.py [--alle]
import re, glob, sys
DE = re.compile(r"\b(der|die|das|und|ist|nicht|mit|für|ein|eine|zu|auf|du|dein|deine|wird|sind|noch|jetzt|im|in|von|den|dem|bei|aus|als|oder|kein|keine|mehr|wie|so|nur|auch|es|sie|hier|zum|zur)\b", re.I)
AUS = re.compile(r"(\bfunction\b|=>|[{};]|#[0-9a-f]{3}|\d+px|rgba?\(|var\(--|translate|\.svg|https?:|data-|aria-|class=|querySelector|^\s*[.#\[][\w-])")
def strings(src):
    src = re.sub(r'/\*.*?\*/', lambda m: "\n" * m.group(0).count("\n"), src, flags=re.S)
    src = re.sub(r'(?m)^(\s*)//.*$', r'\1', src)
    for m in re.finditer(r'"((?:[^"\\\n]|\\.)*)"|\'((?:[^\'\\\n]|\\.)*)\'|`((?:[^`\\]|\\.)*)`', src):
        t = next((g for g in m.groups() if g is not None), "")
        yield src.count("\n", 0, m.start()) + 1, t
def sichtbar(t):
    roh = re.sub(r'\$\{[^}]*\}', ' ', t)
    roh = re.sub(r'<[^>]+>', ' ', roh).strip()
    if re.fullmatch(r'[a-z0-9]+\.[a-z0-9.-]+', roh) or len(roh) < 4: return None
    woerter = re.findall(r'[A-Za-zÄÖÜäöüß]{2,}', roh)
    if len(woerter) < 2 or AUS.search(t if len(t) < 200 else t[:200]): return None
    if not (re.search(r'[äöüÄÖÜß«»]', roh) or DE.search(roh) or re.match(r'[A-ZÄÖÜ][a-zäöüß]+ [a-zäöüßA-ZÄÖÜ]', roh)): return None
    return re.sub(r'\s+', ' ', roh)
def finden():
    dateien = sorted(set(glob.glob('*.js') + glob.glob('module/*.js')) - {'texte.de.js', 'karteninfo-daten.js'}) + ['erzwelt-core.html']
    for f in dateien:
        s = open(f, encoding='utf-8').read()
        if f.endswith('.html'): s = "\n".join(re.findall(r'<script[^>]*>([\s\S]*?)</script>', s))
        for n, t in strings(s):
            r = sichtbar(t)
            if r: yield f, n, r
if __name__ == "__main__":
    funde = list(finden())
    from collections import Counter
    for f, c in Counter(f for f, _, _ in funde).most_common(): print(f"{c:4}  {f}")
    print(f"{len(funde):4}  gesamt")
    if "--alle" in sys.argv:
        for f, n, r in funde: print(f"{f}:{n}\t{r[:120]}")
