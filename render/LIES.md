# 3D-Bilder der Website

Gerechnet mit Blender (`pip install bpy numpy pillow`, getestet mit 5.3.1), ohne gekaufte Bilder.

```
# Bühne: Kamerafahrt und schaltbare Lampen
python3 haus.py licht 1280 48 aus/licht
python3 haus.py fahrt 1280 14 aus/fahrt                  # 119 Bilder, 000 bis 118
python3 film.py aus/fahrt aus/licht ../website/bilder/film   # Filme vorwärts und rückwärts, Hoch- und Querformat (ffmpeg)

# Haus zum Steuern (WebGL, website/haus3d.js)
python3 haus.py modell 1536 24 aus/modell                # Netz und Lichtkarten, rund 30 Minuten
python3 holz.py aus/modell                               # Holzbilder, nach website/bilder/haus3d kopieren
python3 glaetten.py aus/modell ../website/bilder/haus3d  # entrauschen (pip install pyoidn opencv-python-headless)

# Einzelbilder der Geräte
python3 geraete.py panel 1000 48 aus/panel <ordner mit t.png und p.png>   # auch zentrale, sensoren, handy, licht
```

- Ein Wisch löst genau einen Film aus (rund eine Sekunde). Verweigert das Handy das Abspielen, etwa im Stromsparmodus, blendet `start.js` zum nächsten Standbild über.
- `film/*-<lampe>.webp` enthält nur das zusätzliche Licht einer Gruppe, das auf `*-aus.webp` addiert wird.
- Lichtkarten: pro Zone (eg, og, aussen) sechs Graustufenbilder: Sonne, Himmel und vier Lampengruppen. Der Shader mischt und färbt sie, darum braucht Schalten kein neues Rechnen.
- Bildschirminhalte von Tablet und Handy: `oberflaeche.html` (Bereiche `#t` und `#p` als `t.png` und `p.png` fotografieren).
- `bausteine.py` stammt aus der Video-Pipeline (`bau3d.py`).
