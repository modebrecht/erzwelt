# Prototyp: Dorf in 3D

Eigene Seite zum Anschauen und Entscheiden, nicht mit dem Spiel verbunden (Branch `dorf-3d`).

- Öffnen: `prototyp/dorf-3d.html` über den lokalen Server (`python3 -m http.server 4173`), Seed per `?seed=123`.
- Gleicher Kartengenerator wie `siedlung.js`, Dorf wie nach ein paar Minuten Spiel.
- Three.js r128 (MIT, `vendor/THREE-LICENSE.txt`), OrbitControls aus `examples/js`.
- Licht: warme Sonne mit weichen Schatten, Himmelslicht; Wasser als bewegte Fläche; Wolken über dem Unerkundeten; Leute, Rauch, Vögel; Sommer/Winter.
