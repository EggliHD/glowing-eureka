/* Sceneo: Produktbilder und Beschreibungen für Konfigurator, Einzelauswahl und Pakete.
   PRODUKT[id] = t: Beschreibung (Absätze), f: Eckdaten [Name, Wert], offen: true = Modell nicht festgelegt, das Fenster sagt es.
   Das Bild heisst bilder/produkte/<id>.webp (gross) und <id>-klein.webp, gerechnet mit render/produkte.py. Name und Preis kommen aus sceneo-extra.js.
   Masse und technische Werte nur nach Herstellerangaben (gelesen am 1.1.2027 bei Raspberry Pi, Home Assistant, Shelly, Sonos, Philips Hue, Aqara und Nuki).
   Wird ein Modell festgelegt: offen entfernen und die Eckdaten des Herstellers eintragen. */
const PRODUKT = {
  pi5: { t: ['Der Raspberry Pi 5 ist ein kleiner Computer und das Gehirn Ihres Smart Homes. Auf ihm läuft Home Assistant: Er empfängt die Meldungen der Sensoren, schaltet Ihre Geräte und führt die Automationen aus.', 'Sie erhalten ihn fertig zusammengebaut im Gehäuse aus unserem 3D-Drucker. Er steht am besten beim Internet-Router und läuft dort unauffällig durch.'],
    f: [['Prozessor', '4 Kerne mit 2,4 GHz'], ['Arbeitsspeicher', '4 oder 8 GB'], ['Anschlüsse', 'Netzwerk, 4 × USB, 2 × Micro-HDMI'], ['Funk', 'WLAN und Bluetooth eingebaut'], ['Dabei', 'Gehäuse, Lüfter, Netzteil, Zusammenbau']] },
  green: { t: ['Das fertige Gerät vom Hersteller von Home Assistant. Netzwerkkabel und Strom einstecken, und die Zentrale ist bereit. Ein Lüfter ist nicht nötig, darum arbeitet sie lautlos.', 'Gut für Licht, Sensoren, Heizung und Energie. Für Kameras mit Aufzeichnung oder Sprachsteuerung ohne Cloud ist sie zu schwach.'],
    f: [['Prozessor', '4 Kerne mit 1,8 GHz'], ['Arbeitsspeicher', '4 GB, fest eingebaut'], ['Speicher', '32 GB, fest eingebaut'], ['Anschlüsse', 'Netzwerk und 2 × USB'], ['Masse', '11,2 × 11,2 × 3,2 cm'], ['Stromverbrauch', 'rund 1,7 bis 3 Watt'], ['Dabei', 'Netzteil und Netzwerkkabel']] },
  minipc: { offen: 1, t: ['Ein vollwertiger Computer im Kleinformat. Er hat deutlich mehr Reserven als der Raspberry Pi und ist die richtige Zentrale für mehrere Kameras mit Aufzeichnung oder ein Haus mit sehr vielen Geräten.', 'Wir richten Home Assistant darauf ein. Bildschirm und Tastatur braucht es nicht, Sie bedienen alles am Handy, Tablet oder Wandpanel.'],
    f: [['Arbeitsspeicher', '8 GB'], ['Speicher', 'SSD ab 256 GB eingebaut'], ['Geeignet für', 'bis 8 Kameras']] },
  sd: { t: ['Eine kleine Speicherkarte, die direkt im Raspberry Pi steckt. Darauf liegen Home Assistant, Ihre Einstellungen und der Verlauf der Messwerte.', 'Die günstige Lösung für den Anfang. Weil die Zentrale Tag und Nacht schreibt, nutzt sich eine Karte schneller ab als eine SSD. Dank der automatischen Backups sind Ihre Einstellungen trotzdem gesichert.'],
    f: [['Grösse', '64 GB'], ['Passt zu', 'Raspberry Pi 5']] },
  ssd: { t: ['Ein Speicher ohne bewegliche Teile, wie er auch in modernen Laptops steckt. Er ist schneller als eine SD-Karte und für den Dauerbetrieb gemacht.', 'Mit Kameras speichert die Zentrale auch die Videos darauf. Wir bauen die SSD ein und richten sie ein.'],
    f: [['Grössen', '256 GB bis 2 TB, je nach Zentrale'], ['Passt zu', 'Raspberry Pi 5 und Mini-PC']] },
  kam: { offen: 1, t: ['Eine Kamera von Reolink für draussen, zum Beispiel für Eingang, Sitzplatz oder Garage. Das Livebild sehen Sie auf dem Handy, dem Tablet oder dem Wandpanel.', 'Bild und Strom laufen über ein einziges Netzwerkkabel. Darum braucht es bei der Kamera weder Steckdose noch WLAN. Mit der Aufzeichnung bleiben die Videos bei Ihnen zu Hause.'],
    f: [['Hersteller', 'Reolink'], ['Anschluss', 'Netzwerkkabel (PoE), Verlegen nach Aufwand'], ['Aufzeichnung', 'braucht Raspberry Pi 5 mit 8 GB oder Mini-PC'], ['Ausrichtung', 'auf Ihr eigenes Grundstück']] },
  zigbee: { offen: 1, t: ['Der Funk für die meisten kleinen Geräte: Lampen, Taster, Bewegungsmelder und Sensoren. Der Stick steckt an der Zentrale und ersetzt die Bridges der einzelnen Hersteller.', 'Lampen und Zwischenstecker geben das Signal weiter. So wird das Netz mit jedem Gerät grösser.'],
    f: [['Anschluss', 'USB an der Zentrale'], ['Braucht es für', 'Lampen, Sensoren, Taster, Heizkörperthermostate'], ['Internet', 'nicht nötig']] },
  zwave: { offen: 1, t: ['Ein Funk nur für das Smart Home. Er nutzt eine andere Frequenz als WLAN und Zigbee, kommt ihnen also nicht in die Quere und reicht gut durch Wände.', 'Sinnvoll, wenn Sie schon Geräte mit Z-Wave haben oder Storen und Schalter damit steuern möchten.'],
    f: [['Anschluss', 'USB an der Zentrale'], ['Geeignet für', 'Storen, Schalter und Türschlösser mit Z-Wave'], ['Internet', 'nicht nötig']] },
  thread: { offen: 1, t: ['Der Funk für neue Geräte mit dem Matter-Logo. Matter ist ein gemeinsamer Standard vieler Hersteller, Thread ist das Funknetz dazu.', 'Damit sind Sie für kommende Geräte vorbereitet.'],
    f: [['Anschluss', 'USB an der Zentrale'], ['Braucht es für', 'Luftqualitätssensor, Thermostat für Fussbodenheizung'], ['Internet', 'nicht nötig']] },
  bt: { offen: 1, t: ['Ein winziger Empfänger für Geräte in der Nähe, zum Beispiel Fühler für die Erdfeuchte von Pflanzen.', 'Bluetooth reicht weniger weit als Zigbee. Steht die Zentrale weit weg, schlagen wir Ihnen eine andere Lösung vor.'],
    f: [['Anschluss', 'USB an der Zentrale'], ['Geeignet für', 'kleine Fühler im gleichen oder im nächsten Raum']] },
  shelly: { t: ['Ein schlankes Touch-Display für die Wand. Es zeigt Ihr Dashboard: Licht, Heizung, Storen und Szenen sind für alle im Haushalt da, ohne Handy.', 'Es passt auf eine übliche Unterputzdose und kann einen Lichtschalter ersetzen. Aufwendige Ansichten wie ein 3D-Haus laden darauf langsam, dafür empfehlen wir ein Tablet.'],
    f: [['Bildschirm', '6,95 Zoll, 1440 × 720 Punkte'], ['Masse', '17,8 × 8,7 cm, 1,1 cm vor der Wand'], ['Sensoren', 'Helligkeit und Annäherung'], ['Funk', 'WLAN und Bluetooth'], ['Strom', 'fester Anschluss mit 230 V, Einbau nach Aufwand']] },
  ipadset: { offen: 1, t: ['Aus dem Tablet in der Schublade wird ein festes Bedienpanel. Sie erhalten die Halterung für die Wand, das Netzteil und das Kabel.', 'Wir richten das Tablet so ein, dass es immer Ihr Dashboard zeigt.'],
    f: [['Dabei', 'Wandhalterung, Netzteil und Kabel'], ['Nicht dabei', 'das Tablet'], ['Passt für', 'iPad ab 2018 mit iPadOS 16.4, Android-Tablet ab Android 11 mit 4 GB'], ['Strom', 'Steckdose in der Nähe']] },
  ipadneu: { offen: 1, t: ['Das grosse Bedienpanel für die Wand. Auf dem iPad laufen auch das 3D-Modell Ihres Hauses und mehrere Kamerabilder flüssig.', 'Wir liefern es eingerichtet: aufhängen, einstecken, antippen.'],
    f: [['Dabei', 'iPad, Wandhalterung, Netzteil und Kabel'], ['Strom', 'Steckdose in der Nähe']] },
  e27: { t: ['Die übliche Glühbirnen-Form mit dem grossen Schraubgewinde, für Decken-, Steh- und Tischlampen. Einschrauben, fertig: An der Lampe selbst ändert sich nichts.', '«Warm bis kalt» reicht von gemütlichem Abendlicht bis zu klarem Arbeitslicht. «Mit Farbe» kann zusätzlich alle Farben.'],
    f: [['Hersteller', 'Philips Hue'], ['Sockel', 'E27, 27 mm breit'], ['Helligkeit', 'je nach Modell bis 800, 1100 oder 1600 Lumen'], ['Dimmen', 'stufenlos'], ['Funk', 'Zigbee'], ['Wichtig', 'Der Lichtschalter bleibt eingeschaltet']] },
  e14: { t: ['Die schmale Birne mit dem kleinen Schraubgewinde, für Leuchter, Nachttisch- und Wandlampen.', '«Warm bis kalt» reicht von gemütlichem Abendlicht bis zu klarem Arbeitslicht. «Mit Farbe» kann zusätzlich alle Farben.'],
    f: [['Hersteller', 'Philips Hue'], ['Sockel', 'E14, 14 mm breit'], ['Helligkeit', 'bis 470 Lumen'], ['Dimmen', 'stufenlos'], ['Funk', 'Zigbee'], ['Wichtig', 'Der Lichtschalter bleibt eingeschaltet']] },
  gu10: { t: ['Der Spot für Decken- und Einbauleuchten mit 230 V. Sie erkennen ihn an den zwei dicken Stiften, die man mit einer kleinen Drehung einrastet.', '«Warm bis kalt» reicht von gemütlichem Abendlicht bis zu klarem Arbeitslicht. «Mit Farbe» kann zusätzlich alle Farben.'],
    f: [['Hersteller', 'Philips Hue'], ['Sockel', 'GU10, zwei dicke Stifte'], ['Spannung', '230 V, ohne Trafo'], ['Helligkeit', 'bis 400 Lumen'], ['Dimmen', 'stufenlos'], ['Funk', 'Zigbee']] },
  gu53: { t: ['Der Spot für Niedervolt-Leuchten. Sie erkennen ihn an den zwei dünnen Stiften, die man einfach einsteckt. Die Leuchte hat dafür einen Trafo.', 'Die meisten Trafos passen. Ob Ihrer dazugehört, prüfen wir, bevor Sie bestellen.'],
    f: [['Hersteller', 'Philips Hue'], ['Sockel', 'GU5.3 (MR16), zwei dünne Stifte'], ['Spannung', '12 V über Trafo'], ['Helligkeit', '400 Lumen'], ['Lichtfarbe', '2200 bis 6500 Kelvin'], ['Verbrauch', '5,1 Watt'], ['Lebensdauer', '25 000 Stunden'], ['Funk', 'Zigbee']] },
  cob: { bild: 'bilder/cob-streifen.webp', offen: 1, t: ['Ein biegsamer LED-Streifen, der als durchgehende Linie leuchtet. Einzelne Lichtpunkte sehen Sie nicht, auch nicht im Spiegelbild einer Arbeitsplatte.', 'Wir schneiden ihn auf Ihre Länge zu. Netzteil und Zigbee-Steuerung rechnen wir pro Streifen automatisch dazu, damit Sie ihn dimmen und in Szenen einbinden können.'],
    f: [['Hersteller', 'BTF-Lighting'], ['Farbwiedergabe', 'Ra über 90'], ['Länge', 'in ganzen Metern, bis 5 Meter pro Set'], ['Nicht dabei', 'Aluprofil']] },
  plug: { offen: 1, t: ['Der einfachste Einstieg: in die Steckdose stecken, Gerät einstecken, fertig. Danach schalten Sie Stehlampe, Kaffeemaschine oder Ladegerät per Handy oder nach Uhrzeit.', 'Der Stecker misst auch den Strom. So sehen Sie zum Beispiel, was der Tiefkühler braucht, oder erhalten eine Meldung, wenn die Waschmaschine fertig ist.'],
    f: [['Stecker', 'Schweizer Ausführung'], ['Misst', 'Leistung und Verbrauch'], ['Einbau', 'keiner, nur einstecken']] },
  aktor: { offen: 1, t: ['Ein kleines Modul, das unsichtbar hinter Ihrem Lichtschalter in der Wand sitzt. Der Schalter funktioniert weiter wie gewohnt, dazu kommen Handy, Zeitplan und Bewegungsmelder.', 'Die gute Wahl, wenn Sie Ihre Lampen behalten oder viele Spots gemeinsam schalten möchten.'],
    f: [['Ort', 'in der Schalterdose'], ['Spannung', '230 V'], ['Einbau', 'durch unseren Elektroinstallateur, nach Aufwand'], ['Im Bild', 'Modul neben einem gewöhnlichen Schalter']] },
  zaehler: { offen: 1, t: ['Ein schmales Gerät im Sicherungskasten, das den Strom des ganzen Hauses misst. Haben Sie eine Solaranlage, sehen Sie auch, wie viel Sie ins Netz einspeisen.', 'Damit laufen Wallbox oder Wassererwärmer genau dann, wenn genug Solarstrom da ist.'],
    f: [['Ort', 'im Sicherungskasten'], ['Misst', 'alle drei Phasen, Bezug und Einspeisung'], ['Einbau', 'durch unseren Elektroinstallateur, nach Aufwand']] },
  wallbox: { t: ['Keine neue Ladestation, sondern die Verbindung zu Ihrer bestehenden. Auf dem Dashboard sehen Sie, ob das Auto lädt, und starten oder stoppen das Laden.', 'Mit einer Solaranlage lädt das Auto auf Wunsch dann, wenn die Sonne scheint.'],
    f: [['Voraussetzung', 'Wallbox mit Netzwerkanschluss oder WLAN'], ['Dabei', 'Einbinden und Einrichten'], ['Nicht dabei', 'die Wallbox selbst'], ['Im Bild', 'Beispiel einer Wallbox']] },
  motion: { offen: 1, t: ['Der kleine Sensor bemerkt, wenn jemand den Raum betritt. Das Licht geht an, und wenn niemand mehr da ist, wieder aus. Nachts zum Beispiel nur ganz gedimmt.', 'Sie stellen ihn hin oder kleben ihn an. Am besten passt er in Flur, Treppe, Keller und Bad.'],
    f: [['Strom', 'Batterie, kein Kabel'], ['Montage', 'hinstellen oder ankleben'], ['Funk', 'Zigbee'], ['Kamera', 'keine, er erkennt nur Bewegung']] },
  door: { offen: 1, t: ['Zwei kleine Teile, eines am Rahmen und eines am Fenster oder an der Tür. Entfernen sie sich voneinander, weiss Ihr Smart Home: offen.', 'So dreht die Heizung zurück, solange gelüftet wird, und beim Weggehen sehen Sie, welches Fenster noch offen ist. Öffnen oder schliessen kann der Kontakt nicht.'],
    f: [['Strom', 'Batterie, kein Kabel'], ['Montage', 'ankleben, ohne Bohren'], ['Funk', 'Zigbee'], ['Menge', 'ein Kontakt pro Flügel']] },
  temp: { offen: 1, t: ['Misst, wie warm und wie feucht es im Raum ist. Die Werte sehen Sie auf dem Dashboard, auch im Verlauf über Tage und Wochen.', 'Wird es im Bad oder im Keller zu feucht, erhalten Sie eine Meldung, oder der Lüfter geht an.'],
    f: [['Misst', 'Temperatur und Luftfeuchtigkeit'], ['Strom', 'Batterie, kein Kabel'], ['Funk', 'Zigbee'], ['Anzeige', 'je nach Modell mit oder ohne Bildschirm']] },
  water: { offen: 1, t: ['Der flache Melder liegt am Boden, wo Wasser austreten könnte: bei der Waschmaschine, beim Wassererwärmer, unter dem Spülbecken oder im Keller.', 'Berührt Wasser die Kontakte auf der Unterseite, haben Sie sofort eine Meldung auf dem Handy.'],
    f: [['Strom', 'Batterie, kein Kabel'], ['Montage', 'nur hinlegen'], ['Funk', 'Zigbee']] },
  smoke: { offen: 1, t: ['Ein Rauchmelder für die Decke. Bei Rauch gibt er selbst lauten Alarm, auch wenn die Zentrale einmal nicht läuft.', 'Zusätzlich erhalten Sie eine Meldung aufs Handy, und auf Wunsch gehen im ganzen Haus die Lichter an.'],
    f: [['Strom', 'Batterie, kein Kabel'], ['Montage', 'an der Decke'], ['Funk', 'Zigbee'], ['Menge', 'am besten in jedem Schlafzimmer und im Flur']] },
  luft: { offen: 1, t: ['Zeigt, wie verbraucht die Luft ist. Steigt das CO₂, werden viele müde und unkonzentriert, dann hilft Lüften.', 'Der Sensor steht im Schlafzimmer, Kinderzimmer oder Büro. Auf Wunsch erinnert Sie eine Meldung oder ein farbiges Licht ans Lüften.'],
    f: [['Misst', 'CO₂ in der Raumluft'], ['Strom', 'Netzteil für die Steckdose'], ['Funk', 'Thread (Matter)']] },
  storen: { offen: 1, t: ['Ein kleines Modul hinter der Storentaste macht Ihre Storen smart. Die Taste an der Wand funktioniert weiter.', 'Die Storen gehen am Morgen auf, geben im Sommer Schatten, bevor es heiss wird, und fahren bei Sturm hoch, wenn eine Wetterstation oder ein Wetterdienst eingebunden ist.'],
    f: [['Voraussetzung', 'Storen oder Rollläden mit Elektromotor'], ['Menge', 'ein Modul pro Motor'], ['Einbau', 'durch unseren Elektroinstallateur, nach Aufwand'], ['Im Bild', 'Storentaste, das Modul sitzt dahinter in der Wand']] },
  schloss: { offen: 1, t: ['Der Motor sitzt innen an der Tür auf dem Schliesszylinder und dreht für Sie. Sie öffnen mit dem Handy, lassen Besuch herein und sehen, ob abgeschlossen ist.', 'Aussen sieht man nichts davon, und Ihr Schlüssel funktioniert weiterhin. Ob Ihr Zylinder passt, prüfen wir anhand eines Fotos.'],
    f: [['Hersteller', 'Nuki oder Yale, je nach Tür'], ['Strom', 'Akku, zum Aufladen'], ['Montage', 'innen an der Tür'], ['Passt zu', 'Europrofilzylindern, bei Nuki auch einigen Schweizer Rundzylindern']] },
  klingel: { offen: 1, t: ['Klingel, Kamera und Gegensprechanlage in einem. Läutet es, sehen Sie auf dem Handy oder am Wandpanel, wer da ist, und können gleich antworten. Mit dem «Zugriff von unterwegs» geht das auch, wenn Sie nicht zu Hause sind.', 'Drinnen läutet ein Gong, falls gerade kein Handy in der Nähe ist.'],
    f: [['Dabei', 'Türklingel und Gong'], ['Anschluss', 'bestehendes Klingelkabel oder Netzwerkkabel'], ['Einbau', 'durch unseren Elektroinstallateur, nach Aufwand']] },
  garage: { offen: 1, t: ['Das Modul kommt an Ihren bestehenden Torantrieb und drückt für Sie auf den Knopf. Der Kontakt am Tor meldet, ob es wirklich geschlossen ist.', 'Ihr Handsender funktioniert weiter. Steht das Tor am Abend noch offen, erhalten Sie eine Meldung.'],
    f: [['Dabei', 'Modul und Torkontakt'], ['Voraussetzung', 'Torantrieb mit Anschluss für einen Taster'], ['Einbau', 'durch unseren Elektroinstallateur, nach Aufwand']] },
  taster: { offen: 1, t: ['Ein Schalter, den Sie überall hinkleben können, auch dort, wo es keine Leitung gibt: neben das Bett, an die Haustür oder auf eine Glaswand.', 'Jede Taste hat ihre eigene Aufgabe. Zum Beispiel «Alles aus» beim Weggehen oder «Film» im Wohnzimmer. Die Belegung ändern wir jederzeit, ohne etwas umzubauen.'],
    f: [['Tasten', '1, 2, 3 oder 4'], ['Strom', 'Batterie, kein Kabel'], ['Montage', 'ankleben'], ['Funk', 'Zigbee']] },
  dimmer: { offen: 1, t: ['Der Lichtschalter für smarte Lampen: an, heller, dunkler, aus. Er klebt an der Wand, und je nach Modell nehmen Sie ihn als Fernbedienung mit aufs Sofa.', 'Praktisch für alle, die das Licht nicht mit dem Handy bedienen möchten.'],
    f: [['Strom', 'Batterie, kein Kabel'], ['Montage', 'ankleben'], ['Funk', 'Zigbee'], ['Steuert', 'eine Lampe oder den ganzen Raum']] },
  trv: { offen: 1, t: ['Ersetzt den Drehknopf am Heizkörper. Sie schrauben den alten ab und den neuen an, das Wasser bleibt dabei im System.', 'Jeder Raum hat seinen Zeitplan, und bei offenem Fenster dreht die Heizung zurück, wenn ein Fensterkontakt dabei ist.'],
    f: [['Strom', 'Batterie, kein Kabel'], ['Menge', 'einer pro Heizkörper'], ['Funk', 'Zigbee'], ['Passt zu', 'den meisten Ventilen, wir prüfen es vorab']] },
  fbh: { t: ['Der Thermostat von Aqara ersetzt den bisherigen Raumregler an der Wand. Die Temperatur stellen Sie am Gerät, am Handy oder nach Zeitplan ein.', 'Er steuert die Stellantriebe am Verteiler der Fussbodenheizung oder direkt eine elektrische Bodenheizung.'],
    f: [['Modell', 'Aqara W500'], ['Masse', '8,6 × 8,6 × 4,5 cm, mit Einbautiefe'], ['Spannung', '230 V'], ['Belastung', 'bis 16 A'], ['Funk', 'Thread (Matter)'], ['Menge', 'einer pro Raum'], ['Einbau', 'durch unseren Elektroinstallateur, nach Aufwand']] },
  laut: { t: ['Zwei Lautsprecher von Sonos stehen zur Wahl. Der Era 100 ist kompakt und passt ins Regal, in die Küche oder ins Bad. Der Era 300 ist grösser, klingt voller und strahlt den Ton auch nach oben und zur Seite ab.', 'Beide spielen Spotify, Apple Music und Internetradio. Am Dashboard regeln Sie Lautstärke und Sender, und die Zentrale kann Durchsagen machen.'],
    f: [['Era 100', '18 cm hoch, 12 cm breit, 2,2 kg'], ['Era 300', '16 cm hoch, 26 cm breit, 4,4 kg, mit Dolby Atmos'], ['Farben', 'Weiss oder Schwarz'], ['Verbindung', 'WLAN, dazu Bluetooth'], ['Strom', 'Steckdose'], ['Dabei', 'Einbinden und Einrichten']] },
  lsamp: { t: ['Der Sonos Amp ist der flache schwarze Verstärker im Bild. Sie schliessen daran gewöhnliche Boxen oder Lautsprecher in der Decke an, und die Musik kommt per WLAN.', 'So behalten Sie Ihre guten Boxen. Haben Sie noch keine, bestimmen wir die passenden bei Ihnen vor Ort.'],
    f: [['Leistung', '2 × 125 Watt an 8 Ohm'], ['Masse', '21,7 × 21,7 × 6,4 cm'], ['Anschlüsse', 'Boxen, Fernseher (HDMI ARC), Netzwerk, Cinch'], ['Dabei', 'Einbinden und Einrichten'], ['Nicht dabei', 'Boxen und Lautsprecherkabel']] },
};
/* Welches Bild zu welcher Option gehört, wenn die id anders heisst */
const PRODUKT_ID = { sd64: 'sd', p256: 'ssd', p500: 'ssd', p1000: 'ssd', m256: 'ssd', m500: 'ssd', m1000: 'ssd', m2000: 'ssd', live: 'kam', rec: 'kam' };
window.sceneoProdukt = (() => {
  const id = o => PRODUKT_ID[o] || o, hat = o => !!PRODUKT[id(o)];
  const bild = (o, klein) => PRODUKT[id(o)].bild || `bilder/produkte/${id(o)}${klein ? '-klein' : ''}.webp`;
  let d;
  /* Fenster mit Bild, Beschreibung und Eckdaten. preise = [[Ausführung oder '', Preistext], …] */
  function zeige(o, name, preise) {
    const p = PRODUKT[id(o)]; if (!p) return;
    if (!d) {
      d = document.createElement('dialog'); d.className = 'pf'; d.setAttribute('aria-labelledby', 'pf-h'); document.body.append(d);
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-zu]')) d.close(); });
      d.addEventListener('close', () => document.documentElement.classList.remove('pf-offen'));
    }
    d.innerHTML = `<div class="pf-in"><button type="button" class="pf-x" data-zu aria-label="Schliessen">×</button><img src="${bild(o)}" width="1080" height="720" alt="${name}"><div class="pf-t"><h3 id="pf-h">${name}</h3><ul class="pf-p">${preise.map(([k, t]) => `<li>${k ? `<span>${k}</span>` : ''}<b>${t}</b></li>`).join('')}</ul>${p.t.map(x => `<p>${x}</p>`).join('')}</div><div class="pf-d"><dl>${p.f.map(([k, w]) => `<div><dt>${k}</dt><dd>${w}</dd></div>`).join('')}</dl><p class="pf-k">${p.offen ? 'Das genaue Modell steht in Ihrer Offerte. ' : ''}Das Bild ist eine eigene 3D-Darstellung. Form, Farbe und Anzeige können abweichen.</p><button type="button" class="btn plain" data-zu>Schliessen</button></div></div>`;
    document.documentElement.classList.add('pf-offen'); d.showModal(); d.scrollTop = 0; d.querySelector('.pf-in').scrollTop = 0;
  }
  return { hat, bild, id, zeige };
})();
