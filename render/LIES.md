# 3D-Bilder der Website

Gerechnet mit Blender (`pip install bpy numpy pillow`, getestet mit 5.3.1), ohne gekaufte Bilder.

```
# Bühne: Kamerafahrt und schaltbare Lampen
python3 haus.py licht 1280 48 aus/licht
python3 haus.py fahrt 1280 14 aus/fahrt                  # 119 Bilder, 000 bis 118
python3 film.py aus/fahrt aus/licht ../website/bilder/film   # Filme vorwärts und rückwärts, Hoch- und Querformat (ffmpeg)
python3 haus.py licht 1280 24 aus/licht78 78               # dieselben Lichtgruppen beim Halt im Wohnzimmer (Bild 78)
python3 film.py aus/fahrt aus/licht ../website/bilder/film szene aus/licht78   # Schichten für die Lichtszenen (film/*-s2-*.webp)

# Haus zum Steuern (WebGL, website/haus3d.js)
python3 haus.py modell 1536 24 aus/modell                # Netz und Lichtkarten, rund 30 Minuten
python3 holz.py aus/modell                               # Holzbilder, nach website/bilder/haus3d kopieren
python3 glaetten.py aus/modell ../website/bilder/haus3d  # entrauschen (pip install pyoidn opencv-python-headless)
python3 haus.py modell 1536 24 aus/modell eg             # nur Möbel im Erdgeschoss geändert: nur diese Zone neu rechnen (rund 5 Minuten), danach glaetten.py

# Einzelbilder der Geräte
python3 geraete.py panel 1000 48 aus/panel <ordner mit t.png und p.png>   # auch zentrale, sensoren, handy, licht
AUS=1 python3 geraete.py licht 1000 48 aus/licht-aus    # dieselbe Lampe ausgeschaltet (Kachel «Automationen» zum Schalten)
```

- Ein Wisch löst genau einen Film aus (rund eine Sekunde). Verweigert das Handy das Abspielen, etwa im Stromsparmodus, blendet `start.js` zum nächsten Standbild über.
- `film/*-<lampe>.webp` enthält nur das zusätzliche Licht einer Gruppe, das auf `*-aus.webp` addiert wird.
- `film/*-s2-*.webp`: dasselbe für den Halt im Wohnzimmer. `start.js` mischt daraus die Szenen «Film» und «Gute Nacht»; «Abend» ist das Standbild.
- Dashboard auf einem Bildschirm: Die Tageszeiten und Automationen stehen in der Liste `TAG` in `website/haus3d.js`.
- Lichtkarten: pro Zone (eg, og, aussen) sechs Graustufenbilder: Sonne, Himmel und vier Lampengruppen. Der Shader mischt und färbt sie, darum braucht Schalten kein neues Rechnen.
- Treppenlicht, Fernseher auf dem Lift, Lüfter der Wärmepumpe und die Leitungen für den Stromfluss stehen nicht im gerechneten Modell. `haus3d.js` zeichnet und beleuchtet sie direkt. Verschiebt sich die Treppe oder das Sideboard in `haus.py`, müssen die Masse dort mit.
- Das Haus fürs Dashboard (Modus `modell`, in `haus.py` unter `MODELL`) ist 11.6 m breit und hat oben Flur, Bad und Türen. Die Filme und Standbilder zeigen weiterhin das 9 m breite Haus. Räume, Lampen, Kameras und Stromleitungen in `haus3d.js` hängen an diesen Massen.
- Energiewerte: Beispielhaus, gerechnet in `strom()` in `haus3d.js` aus Tageszeit und Wetter. Es sind keine Messwerte.
- Bildschirminhalte von Tablet und Handy: `oberflaeche.html` (Bereiche `#t` und `#p` als `t.png` und `p.png` fotografieren).
- `bausteine.py` stammt aus der Video-Pipeline (`bau3d.py`).
