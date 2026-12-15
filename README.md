# Haupthaus 3D

Eigene Home-Assistant-Karte: ein 3D-Modell vom Haupthaus zum Drehen und Anklicken.

- `haupthaus3d/haupthaus-3d.js` – die Karte (ohne Abhängigkeiten). In Home Assistant liegt sie unter
  `/config/www/haupthaus3d/` und ist als Ressource `/local/haupthaus3d/haupthaus-3d.js` eingetragen.
- `haupthaus3d/dev/index.html` – Testseite mit einem nachgebauten Home Assistant.
  Start: `python3 -m http.server` im Ordner `haupthaus3d`, dann `/dev/index.html` öffnen.

Räume, Möbel und Lampen stehen oben in der Datei (`ROOMS`, `FIX`, `buildHouse`), Masse in Metern.

![Vorschau](haupthaus3d/dev/vorschau.png)
