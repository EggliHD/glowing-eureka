# 3D-Bilder der Website

Gerechnet mit Blender (`pip install bpy numpy pillow`, getestet mit 5.3.1), ohne gekaufte Bilder.

```
# Bühne: Auftakt, Kamerafahrt und schaltbare Lampen (zusammen gut eine Stunde auf 4 Kernen)
python3 haus.py auftakt 1280 12 aus/auftakt               # 165 Bilder: Haus dreht ins Bild, Lichter gehen an
python3 haus.py fahrt 1280 12 aus/fahrt                  # 193 Bilder, 60 pro Sekunde, mit Bewegungsunschärfe
python3 haus.py fahrt 1600 32 aus/halt 0,66,126,192      # die vier Standbilder, schärfer
python3 haus.py licht 1600 36 aus/licht
python3 haus.py licht 1600 20 aus/licht78 126             # dieselben Lichtgruppen beim Halt im Wohnzimmer
python3 film.py aus ../website/bilder/film                # Filme und Standbilder, Hoch- und Querformat (ffmpeg)

# Haus zum Steuern (WebGL, website/haus3d.js)
python3 haus.py modell 1536 24 aus/modell                # Netz und Lichtkarten, rund 30 Minuten
python3 holz.py aus/modell                               # Holzbilder, nach website/bilder/haus3d kopieren
python3 glaetten.py aus/modell ../website/bilder/haus3d  # entrauschen (pip install pyoidn opencv-python-headless)
python3 haus.py modell 1536 24 aus/modell eg             # nur Möbel im Erdgeschoss geändert: nur diese Zone neu rechnen (rund 5 Minuten), danach glaetten.py

# Karte «Ihr Haus als 3D-Dashboard» auf der Startseite (braucht kein Blender: pip install playwright pillow)
python3 karte.py                                         # fotografiert die Energie-Ansicht des Dashboards nach website/bilder/energie*.webp

# Einzelbilder der Geräte
python3 geraete.py panel 1000 48 aus/panel <ordner mit t.png und p.png>   # auch zentrale, sensoren, handy, licht
python3 geraete.py wandpanel 1000 48 aus/wandpanel <ordner mit w1.png und w2.png>   # zwei Wandpanels fürs Paket «Haus»
python3 geraete.py ultra 1000 48 aus/ultra                     # Paket «Ultra»: Tablet mit dem 3D-Haus (nimmt website/bilder/energie.webp), Kamera und Türschloss
AUS=1 python3 geraete.py licht 1000 48 aus/licht-aus    # dieselbe Lampe ausgeschaltet (Kachel «Automationen» zum Schalten)
python3 streifen.py 1100 40 aus/cob-streifen             # LED-Streifen im Konfigurator, nach website/bilder kopieren
```

- Ein Wisch löst genau einen Film aus (rund eine Sekunde). Verweigert das Handy das Abspielen, etwa im Stromsparmodus, blendet `start.js` zum nächsten Standbild über.
- Mausrad und Trackpad steuert `start.js` selbst (`rad`): Eine Geste ist eine Fahrt, die Seite springt dabei unsichtbar zum nächsten Halt. Das Einrasten des Browsers gilt nur fürs Wischen und für die Pfeiltasten, denn mit dem Rad zog es die Seite nach einem Klick zum alten Halt zurück, und das Haus flog hin und wieder her. Filme laufen nie 1.8-fach (unregelmässig ausfallende Bilder), sondern einfach oder doppelt.
- Beim Öffnen läuft `film/*-auftakt.mp4` (2.75 Sekunden), bis dahin steht `*-start.webp`. Danach übernehmen die schaltbaren Lampen, ihre Knöpfe erscheinen erst dann. Wer zurückkommt, schon scrollt oder weniger Bewegung wünscht, sieht ihn nicht. Ist der Film nach drei Sekunden nicht geladen, gehen stattdessen nur die Lichter an.
- Die Lage des Hauses im Fenster steht je Halt in `FORMAT` in `film.py`. Im Querformat muss links Platz für den Text bleiben (geprüft von 1024 bis 1920 px Breite).
- `film/*-<lampe>.webp` enthält nur das zusätzliche Licht einer Gruppe, das auf `*-aus.webp` addiert wird.
- `film/*-s2-*.webp`: dasselbe für den Halt im Wohnzimmer. `start.js` mischt daraus die Szenen «Film» und «Gute Nacht»; «Abend» ist das Standbild.
- Dashboard auf einem Bildschirm: Die Tageszeiten und Automationen stehen in der Liste `TAG` in `website/haus3d.js`.
- Lichtkarten: pro Zone (eg, og, aussen) sechs Graustufenbilder: Sonne, Himmel und vier Lampengruppen. Der Shader mischt und färbt sie, darum braucht Schalten kein neues Rechnen.
- Treppenlicht, Fernseher auf dem Lift, Lüfter der Wärmepumpe und die Leitungen für den Stromfluss stehen nicht im gerechneten Modell. `haus3d.js` zeichnet und beleuchtet sie direkt. Verschiebt sich die Treppe oder das Sideboard in `haus.py`, müssen die Masse dort mit.
- Alle Modi ausser `dreh` zeigen dasselbe 11.6 m breite Haus mit Flur, Bad und Türen (`GROSS` in `haus.py`). Räume, Lampen, Kameras und Stromleitungen in `haus3d.js` hängen an diesen Massen. Nach neuen Filmen die Antipp-Punkte `PUNKTE` in `start.js` mit den Werten nachführen, die `film.py` ausgibt. `bilder/wohnen.webp` ist das Standbild 126.
- Lautsprecher: In jedem Raum steht einer im gerechneten Modell (`lautsprecher` in `haus.py`). Ob er spielt, zeigt der Browser: `LAUT` in `haus3d.js` hält je Raum den Ort für die Schallringe und zwei Orte für den runden Knopf (breite und schmale Bühne, damit er am Handy neben den Lampen bleibt). Die Musik im Tageslauf steht als `M` in `TAG`. Es spielt kein Ton, das Dashboard zeigt nur den Zustand. Verschiebt sich ein Möbel in `haus.py`, `LAUT` nachführen und die Knöpfe an mehreren Fenstergrössen prüfen.
- Energiewerte: Beispielhaus, gerechnet in `strom()` in `haus3d.js` aus Tageszeit und Wetter. Es sind keine Messwerte.
- Karte «Ihr Haus als 3D-Dashboard»: Das Bild ist eine Aufnahme des Dashboards am Mittag, ohne die Lichtpunkte. Die zeichnet `start.js` darüber, und zwar mit eigenen Kopien von Kamera (`VP`), Leitungen (`BOGEN`, `KERN`) und Mittagswerten. Ändern sich in `haus3d.js` das Haus, die Leitungen, die Energie-Ansicht oder `strom()`: `karte.py` neu laufen lassen und diese Kopien in `start.js` nachführen (`VP` gibt das Skript aus), sonst laufen die Punkte neben den Leitungen. Der Knopf der Karte öffnet das Dashboard mit `steuer.mittag()` in derselben Ansicht.
- Bildschirminhalte von Tablet und Handy: `oberflaeche.html` (Bereiche `#t` und `#p` als `t.png` und `p.png` fotografieren). Die zwei Wandpanels im Format 2:1 zeigen `#w1` und `#w2` (je 1440 x 720, als `w1.png` und `w2.png`).
- `bausteine.py` stammt aus der Video-Pipeline (`bau3d.py`).
