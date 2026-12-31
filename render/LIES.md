# 3D-Bilder der Website

Gerechnet mit Blender (`pip install bpy numpy pillow`, getestet mit 5.3.1), ohne gekaufte Bilder.

```
python3 haus.py licht 1280 48 aus/licht      # Startbild, jede Lampengruppe einzeln
python3 haus.py fahrt 1280 14 aus/fahrt      # 119 Bilder der Kamerafahrt und anker.json (Funklinien)
python3 haus.py dreh 960 14 aus/dreh         # 72 Bilder des drehbaren Modells
python3 geraete.py panel 1000 48 aus/panel <ordner mit t.png und p.png>   # auch zentrale, sensoren, handy, licht
python3 bilder.py aus/fahrt aus/licht aus/dreh ../website/bilder          # WebP für die Website
```

- Die Bilder sind freigestellt. Der Hintergrund kommt aus `website/start.css` und wechselt beim Scrollen von Nacht zu Tag.
- `licht-*.webp` enthält nur das zusätzliche Licht einer Gruppe. `start.js` addiert es, darum lassen sich die Lampen einzeln schalten.
- Bildschirminhalte von Tablet und Handy: `oberflaeche.html` (Bereiche `#t` und `#p` als `t.png` und `p.png` fotografieren).
- `bausteine.py` stammt aus der Video-Pipeline (`bau3d.py`).
