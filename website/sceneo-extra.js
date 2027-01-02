/* Sceneo: 3D-Angebot und Konfigurator.
   Alle Texte, Optionen und Preise stehen hier oben. Die Preise (p) sind Beispiele in CHF und müssen ersetzt werden.
   Der Abo-Preis pro Monat steht in index.html (data-abo im Abschnitt «Betreuung im Abo oder einzeln») und wird von dort gelesen. */
(() => {
const TIERS = [
  { k: 'CHF 80 pro Bildschirm', h: 'Dashboard-Design', p: 'Eine übersichtliche Oberfläche für Handy, Tablet oder Wandpanel, abgestimmt auf Ihre Räume und Geräte.', l: ['Für jeden Bildschirm ein eigenes, zum Beispiel EG, OG, Schlafzimmer oder Bad', 'Lässt sich aus der Ferne umsetzen'] },
  { k: 'CHF 290', h: '3D-Modell nach Plan', p: 'Ihr Haus als drehbares Modell zum Antippen. Sie schicken uns Bilder und Pläne, wir bauen es danach.', l: ['Räume, Stockwerke und Lampen an der richtigen Stelle', 'Licht direkt im Modell schalten'] },
  { k: 'CHF 600', h: '3D-Modell vor Ort', p: 'Eine echte Darstellung Ihres Hauses: Wir kommen vorbei, schauen uns alles an und machen Fotos.', l: ['Fassade, Dach und Umgebung nach Ihrem Haus', 'Einrichtung und Leuchten nach Ihren Räumen'] },
];
/* Konfigurator: Die Schritte erscheinen nacheinander. Jede Option kann eine Bedingung "ok" haben;
   Optionen, die zur bisherigen Auswahl nicht passen, werden ausgeblendet ("why" erklärt, warum). */
const PR = window.sceneoProdukt;   // Produktbilder und Beschreibungen: sceneo-produkte.js
const isGreen = s => s.zentrale === 'green', isPi = s => s.zentrale === 'pi5', isMini = s => s.zentrale === 'minipc', rec = s => s.kam === 'rec', kamAn = s => !!s.kam && s.kam !== 'nein';
/* Eigene Zeichnungen für alles, was kein Gerät ist. Die Geräte haben 3D-Bilder (sceneo-produkte.js). Farben kommen aus sceneo-extra.css (.ka bis .ks). */
const svg = b => `<svg class="kart" viewBox="0 0 160 100" aria-hidden="true">${b}</svg>`;
const ART = {
  nocam: svg('<g opacity=".4"><ellipse class="kd" cx="80" cy="24" rx="50" ry="11"/><path class="kw" d="M36 26a44 44 0 0 0 88 0z"/><circle class="kb" cx="80" cy="46" r="23"/><circle class="ka" cx="80" cy="46" r="13"/><circle class="kc" cx="80" cy="46" r="5.5"/></g><path class="ks" d="M38 86 122 8"/>'),
  ram4: svg('<rect class="ka" x="20" y="30" width="120" height="34" rx="4"/><rect class="kb" x="40" y="37" width="30" height="18" rx="2"/><rect class="kb" x="90" y="37" width="30" height="18" rx="2"/><path d="M26 70h108" stroke="#e8c66a" stroke-width="7" stroke-dasharray="4 3"/>'),
  ram8: svg('<rect class="ka" x="20" y="30" width="120" height="34" rx="4"/><rect class="kb" x="28" y="37" width="22" height="18" rx="2"/><rect class="kb" x="55" y="37" width="22" height="18" rx="2"/><rect class="kb" x="83" y="37" width="22" height="18" rx="2"/><rect class="kb" x="110" y="37" width="22" height="18" rx="2"/><path d="M26 70h108" stroke="#e8c66a" stroke-width="7" stroke-dasharray="4 3"/>'),
  emmc: svg('<rect class="kg" x="28" y="20" width="104" height="62" rx="6"/><rect class="kb" x="56" y="34" width="48" height="34" rx="4"/><path class="ks" d="M66 46h28M66 56h16"/><circle class="kd" cx="38" cy="30" r="3"/><circle class="kd" cx="122" cy="30" r="3"/><circle class="kd" cx="38" cy="72" r="3"/><circle class="kd" cx="122" cy="72" r="3"/>'),
  mic: svg('<rect class="ka" x="66" y="10" width="28" height="48" rx="14"/><path class="ks" d="M54 42a26 26 0 0 0 52 0M80 68v16M64 86h32M72 26h16M72 36h16"/><path class="ks" d="M118 30a20 20 0 0 1 0 28M42 30a20 20 0 0 0 0 28" opacity=".6"/>'),
  phone: svg('<rect class="kd" x="56" y="8" width="48" height="84" rx="9"/><rect class="kb" x="60" y="14" width="40" height="72" rx="5"/><path class="ks" d="M70 62V46l10-9 10 9v16z"/><path class="ks" d="M116 36a22 22 0 0 1 0 28M44 36a22 22 0 0 0 0 28" opacity=".6"/>'),
  energy: svg('<circle cx="40" cy="32" r="14" fill="#ffc531"/><path d="M40 8v6M40 50v6M16 32h6M58 32h6M23 15l4 4M53 45l4 4M23 49l4-4M53 19l4-4" stroke="#ffc531" stroke-width="3.5" stroke-linecap="round"/><path class="ka" d="M70 86h66l-12-44H82z"/><path class="ks" d="M76 64h54M103 42v44" opacity=".7"/><path class="kc" d="M98 10 84 34h12l-4 18 16-26H96z"/>'),
  heat: svg('<rect class="kd" x="26" y="80" width="12" height="9" rx="2"/><rect class="kd" x="82" y="80" width="12" height="9" rx="2"/><rect class="kw" x="16" y="20" width="88" height="62" rx="9"/><circle class="kb" cx="50" cy="51" r="23"/><path class="ka" d="M50 51c-3-11 3-18 10-19 1 9-3 15-10 19zM50 51c11-3 18 3 19 10-9 1-15-3-19-10zM50 51c3 11-3 18-10 19-1-9 3-15 10-19zM50 51c-11 3-18-3-19-10 9-1 15 3 19 10z"/><circle class="kc" cx="50" cy="51" r="4.5"/><path d="M82 34h14M82 44h14M82 54h14M82 64h14" stroke="#8b95a6" stroke-width="3.5" stroke-linecap="round"/><path class="ks" d="M122 26c-7 9 7 14 0 24s7 15 0 24M142 26c-7 9 7 14 0 24s7 15 0 24"/>'),
  setup: svg('<path class="kd" d="M24 46 80 10l56 36v6H24z"/><rect class="kw" x="34" y="50" width="92" height="40" rx="3"/><rect class="kb" x="44" y="60" width="18" height="18" rx="2"/><rect class="kb" x="98" y="60" width="18" height="18" rx="2"/><circle class="ka" cx="80" cy="62" r="25"/><g transform="rotate(45 80 62)"><path class="kw" d="M76 56v23a4 4 0 0 0 8 0V56a10 10 0 0 0 3-15v9l-7 4-7-4v-9a10 10 0 0 0 3 15z"/></g>'),
  dash: svg('<rect class="kd" x="12" y="14" width="104" height="70" rx="9"/><rect class="kb" x="18" y="20" width="92" height="58" rx="5"/><rect class="kc" x="25" y="27" width="24" height="18" rx="3"/><rect class="ka" x="53" y="27" width="24" height="18" rx="3"/><rect class="ka" x="25" y="50" width="52" height="21" rx="3"/><path class="ks" d="M31 65l9-7 8 4 10-8 12 5" stroke-width="2.5"/><rect class="kd" x="102" y="32" width="38" height="62" rx="8"/><rect class="kb" x="106" y="38" width="30" height="50" rx="4"/><rect class="kc" x="110" y="43" width="22" height="11" rx="2.5"/><rect class="ka" x="110" y="57" width="22" height="11" rx="2.5"/><rect class="ka" x="110" y="71" width="22" height="11" rx="2.5"/>'),
  plan: svg('<rect class="kw" x="8" y="22" width="62" height="60" rx="4"/><path d="M16 30h46v44H16zM16 52h20M44 52h18M40 30v14M40 60v14" fill="none" stroke="#1f7a55" stroke-width="3"/><path class="ks" d="M76 52h14M85 46l6 6-6 6"/><path class="kg" d="M124 24l26 13-26 13-26-13z"/><path class="ka" d="M98 41l26 13v28L98 69z"/><path d="M150 41l-26 13v28l26-13z" fill="#0d4a30"/><path class="kc" d="M104 53l8 4v8l-8-4zM144 53l-8 4v8l8-4z"/>'),
  visit: svg('<path d="M58 6 104 26 58 46 12 26z" class="kg"/><path class="ka" d="M18 32l40 17v38L18 68z"/><path d="M98 32 58 49v38l40-19z" fill="#0d4a30"/><path class="kc" d="M26 45l10 4v10l-10-4zM42 52l9 4v10l-9-4zM90 45l-10 4v10l10-4z"/><path class="kd" d="M94 54h8l4-6h18l4 6h12a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H94a6 6 0 0 1-6-6V60a6 6 0 0 1 6-6z"/><circle class="kb" cx="116" cy="71" r="13"/><circle class="kc" cx="116" cy="71" r="6"/>'),
  abo: svg('<rect class="kw" x="42" y="18" width="76" height="68" rx="10"/><path class="ka" d="M42 28a10 10 0 0 1 10-10h56a10 10 0 0 1 10 10v10H42z"/><rect class="kd" x="60" y="10" width="8" height="18" rx="4"/><rect class="kd" x="92" y="10" width="8" height="18" rx="4"/><rect class="kb" x="52" y="46" width="56" height="32" rx="7"/><path class="ks" d="M70.6 58.6A10 10 0 0 1 89.4 58.6M89.4 65.4A10 10 0 0 1 70.6 65.4M91.5 52v7.5H84M68.5 72v-7.5H76" stroke-width="3"/>'),
  einzeln: svg('<path class="kw" d="M50 12h60v76l-10-7-10 7-10-7-10 7-10-7-10 7z"/><rect class="kg" x="60" y="26" width="34" height="7" rx="3.5"/><rect class="kd" x="60" y="40" width="26" height="7" rx="3.5"/><rect class="kd" x="60" y="54" width="36" height="7" rx="3.5"/><circle class="kc" cx="112" cy="26" r="14"/><path d="M105.5 26.5l4.5 4.5 8-9.5" fill="none" stroke="#0d1016" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>'),
};
/* Abo-Preis pro Monat: aus dem Abschnitt «Betreuung im Abo oder einzeln» der Seite. */
const aboEl = document.querySelector('[data-abo]'), ABO = aboEl ? +aboEl.dataset.abo : 0;
/* Mindestvertragsdauer des Abos in Monaten: ebenfalls von dort (data-abo-monate). */
const ABO_MONATE = aboEl ? +aboEl.dataset.aboMonate || 0 : 0, ABO_DAUER = ABO_MONATE ? `Mindestvertragsdauer ${ABO_MONATE} Monate` : '';
const COB_SET = 90;   // LED-Streifen: Netzteil und Steuerung zusammen, pro Streifen bis 5 Meter (Dominic, 2.1.2027: erst 80, dann mit «ja» 90, damit 20 % bleiben)
/* Hinweis bei neuen Wallboxen. Nur Belegtes: nach der Abklärung mit Dominic nichts zusichern, was der Netzbetreiber entscheidet. */
const WB_POSTEN = 'Anschluss der Wallbox durch einen Elektrofachbetrieb mit Installationsbewilligung';
const WB_INFO = 'Die neue Wallbox schliesst ein Elektrofachbetrieb mit Installationsbewilligung des ESTI an, den wir beauftragen. Er meldet sie vorher beim Netzbetreiber an. Ob das Modell an Ihrem Ort zugelassen ist, klären wir vor der Bestellung. Anschluss und Anmeldung rechnen wir nach Aufwand ab; sie sind im Preis nicht enthalten.';
const ORT = 'CHF 250 bis 800', ORT_AB = 250;   // Einrichtung vor Ort: genauer Preis in der Offerte. ORT_AB = tiefster Betrag, Grundlage für «Einzeln im Konfigurator ab»
const GROUPS = [
  { id: 'zentrale', title: 'Zentrale', text: 'Die Zentrale ist ein kleiner Computer, der bei Ihnen zu Hause steht. Darauf läuft Home Assistant und steuert alle Geräte – auch wenn das Internet einmal ausfällt.', one: true, opts: [
    { id: 'pi5', n: 'Raspberry Pi 5', d: 'Kleiner, sparsamer Computer, etwa so gross wie eine Zigarettenschachtel. Sie erhalten ihn als fertiges Gerät: Gehäuse aus unserem 3D-Drucker, Lüfter, Netzteil und der Zusammenbau sind im Preis inbegriffen, den gewählten Speicher bauen wir ein. Den Arbeitsspeicher (4 oder 8 GB) wählen Sie in einem späteren Schritt.', p: 260, ab: true },
    { id: 'green', n: 'Home Assistant Green', d: 'Fertiges Gerät vom Hersteller von Home Assistant: einstecken und loslegen. 4 GB Arbeitsspeicher und 32 GB Speicher sind fest eingebaut und lassen sich nicht erweitern.', p: 250 },
    { id: 'minipc', n: 'Mini-PC', d: 'Lenovo V100q: kleiner, vollwertiger Computer mit 8 GB Arbeitsspeicher und eingebauter SSD mit 512 GB. Die richtige Wahl für mehrere Kameras mit Aufzeichnung oder sehr viele Geräte.', p: 490 } ] },
  { id: 'kam', title: 'Kameras', text: 'Möchten Sie Kameras einbinden? Wir liefern Kameras von Reolink für draussen, mit scharfem Bild bei Tag und Nacht. Die Bilder erscheinen auf Ihrem Dashboard.', one: true, cam: 130, opts: [
    { id: 'nein', art: 'nocam', n: 'Keine Kameras', d: 'Lässt sich später jederzeit nachrüsten.', p: 0 },
    { id: 'live', n: 'Nur Livebild', d: 'Sie sehen jederzeit, was die Kameras gerade zeigen. Gespeichert wird nichts.', p: 0 },
    { id: 'rec', n: 'Mit Aufzeichnung', d: 'Die Zentrale erkennt selbst, ob eine Person im Bild ist, speichert nur diese Momente und meldet sie aufs Handy. Die Videos bleiben bei Ihnen zu Hause.', p: 150, ok: s => !isGreen(s), why: 'Aufzeichnung: braucht einen Raspberry Pi 5 oder Mini-PC.' } ],
    note: s => [rec(s) && isPi(s) ? 'Der Raspberry Pi 5 schafft zwei Kameras mit Aufzeichnung. Für mehr Kameras wählen Sie in Schritt 1 den Mini-PC.' : '', kamAn(s) ? 'Jede Kamera braucht ein Netzwerkkabel; darüber laufen Bild und Strom. Filmen dürfen Sie nur Ihr eigenes Grundstück. Weisen Sie mit einem gut sichtbaren Schild auf die Kamera hin. Das Kabel bis zur Kamera samt Stromversorgung erstellt ein Elektrofachbetrieb mit Installationsbewilligung des ESTI, den wir beauftragen. Elektroarbeiten rechnen wir nach Aufwand ab; sie sind im Preis nicht enthalten.' : ''].filter(Boolean).join(' ') },
  { id: 'ram', title: 'Arbeitsspeicher', text: 'Der Arbeitsspeicher (RAM) bestimmt, wie viel der Raspberry Pi gleichzeitig erledigen kann – wie die Grösse einer Werkbank.', one: true, opts: [
    { id: 'r4', art: 'ram4', n: '4 GB', d: 'Reicht für Licht, Heizung, Sensoren, Energie-Übersicht und Kameras im Livebild.', p: 0, ok: s => !rec(s) },
    { id: 'r8', art: 'ram8', n: '8 GB', d: 'Mehr Reserve für Videoaufzeichnung, Sprachsteuerung und viele Zusatzprogramme. Die sichere Wahl, wenn die Anlage wachsen soll.', p: 70 } ],
    note: s => rec(s) ? 'Für die Aufzeichnung braucht der Raspberry Pi 8 GB Arbeitsspeicher, deshalb wird nur diese Variante angezeigt.' : '' },
  { id: 'speicher', title: 'Speicher', text: 'Der Speicher ist das Gedächtnis der Zentrale: Einstellungen, der Verlauf Ihrer Messwerte und auf Wunsch die Videos der Kameras.', one: true, opts: [
    { id: 'g32', art: 'emmc', n: 'Eingebauter Speicher 32 GB', d: 'Im Gerät fest eingebaut und im Preis enthalten. Reicht für den Betrieb ohne Videoaufzeichnung.', p: 0, ok: isGreen },
    { id: 'sd64', n: 'SD-Karte 64 GB', d: 'Speicherkarte wie in einer Fotokamera. Günstig, nutzt sich im Dauerbetrieb aber schneller ab.', p: 15, ok: s => isPi(s) && !rec(s) },
    { id: 'p256', n: 'SSD 256 GB', d: 'Festplatte ohne bewegliche Teile: schneller und deutlich langlebiger als eine SD-Karte. Unsere Empfehlung.', p: 90, ok: s => isPi(s) && !rec(s) },
    { id: 'p500', n: 'SSD 500 GB', d: 'Platz für die Videos von ein bis zwei Kameras über etwa eine Woche.', p: 120, ok: s => isPi(s) && rec(s) },
    { id: 'p1000', n: 'SSD 1 TB', d: 'Doppelt so viel Platz: für mehr Kameras oder längere Aufbewahrung der Videos.', p: 180, ok: s => isPi(s) && rec(s) },
    { id: 'm500', n: 'SSD 512 GB', d: 'Im Mini-PC eingebaut und im Preis enthalten. Bei Aufzeichnung ist Platz für die Videos von wenigen Kameras über etwa eine Woche.', p: 0, ok: isMini },
    { id: 'm1000', n: 'SSD 1 TB', d: 'Für mehrere Kameras oder längere Aufbewahrung der Videos.', p: 130, ok: s => isMini(s) && rec(s) },
    { id: 'm2000', n: 'SSD 2 TB', d: 'Für viele Kameras oder mehrere Wochen Aufbewahrung.', p: 250, ok: s => isMini(s) && rec(s) } ],
    note: s => isGreen(s) ? 'Der Home Assistant Green hat 32 GB fest eingebaut. Eine SSD lässt sich darin nicht einbauen.' : rec(s) ? 'Für die Videoaufzeichnung zeigen wir nur Speicher, der gross genug ist.' : '' },
  { id: 'funk', title: 'Funkmodule', text: 'Damit die Zentrale mit Ihren Geräten sprechen kann. Wir haben alle vier für Sie ausgewählt: So passt später fast jedes Gerät. Was Sie sicher nicht brauchen, können Sie abwählen.', opts: [
    { id: 'zigbee', n: 'Zigbee', d: 'Für Lampen, Taster und Sensoren.', p: 35 },
    { id: 'zwave', n: 'Z-Wave', d: 'Für Storen, Schalter und Türschlösser.', p: 45 },
    { id: 'thread', n: 'Thread und Matter', d: 'Für neue Geräte mit dem Matter-Logo.', p: 35 },
    { id: 'bt', n: 'Bluetooth', d: 'Für kleine Fühler, zum Beispiel bei Pflanzen.', p: 25 } ] },
  { id: 'wand', title: 'Bedienung an der Wand', text: 'Ein fester Bildschirm an der Wand zeigt Ihr Dashboard – für alle im Haushalt, ohne Handy. Sie können mehrere Geräte wählen, zum Beispiel eines pro Stockwerk.', qty: true, opts: [
    { id: 'shelly', elektro: true, n: 'Shelly Wall Display X2i', d: 'Kleines Touch-Display, das fest in der Wand sitzt. Es kann anstelle eines Lichtschalters montiert werden und braucht einen festen Stromanschluss (230 V). Preis pro Gerät.', p: 190 },
    { id: 'ipadset', klaeren: true, n: 'Ihr altes Tablet an die Wand', d: 'Sie haben noch ein iPad oder Android-Tablet, das Sie nicht mehr brauchen? Sie erhalten von uns Wandhalterung, Netzteil und Kabel. Das passt: iPad ab 2018 mit iPadOS 16.4 oder neuer, oder ein Android-Tablet ab Android 11 mit 4 GB Arbeitsspeicher und einem Prozessor wie Snapdragon 680, Helio G99 oder besser. Preis ohne Tablet.', p: 100 },
    { id: 'ipadneu', n: 'iPad mit Wandhalterung', d: 'Wir liefern das iPad gleich mit: Apple iPad 11 Zoll (A16, WLAN, 128 GB), Wandhalterung, Netzteil und Kabel als Paket.', p: 560 } ],
    note: s => [s.qty.ipadset ? 'Für ein 3D-Haus oder mehrere Kamerabilder auf dem Android-Tablet empfehlen wir mindestens 6 GB Arbeitsspeicher und einen neueren Prozessor wie Dimensity 7300. Ob Ihr Tablet passt, klären wir vorab.' : '', s.qty.shelly ? 'Den festen Stromanschluss erstellt ein Elektrofachbetrieb mit Installationsbewilligung des ESTI, den wir beauftragen. Elektroarbeiten rechnen wir nach Aufwand ab; sie sind im Preis nicht enthalten.' : ''].filter(Boolean).join(' ') },
  { id: 'geraete', title: 'Geräte', text: 'Womit Ihr Smart Home sieht, fühlt, schaltet und klingt. Wählen Sie, was Sie brauchen – wir bringen die Geräte mit, binden sie ein und benennen sie nach Ihren Räumen. Nachrüsten ist jederzeit möglich.', qty: true, max: 30, opts: [
    /* Bild, Beschreibung und Eckdaten jedes Geräts stehen in sceneo-produkte.js (gleiche id).
       v = Ausführungen mit eigenem Preis und eigener Anzahl. k = kurzer Name auf der Karte, n = Name im Paket.
       Lampen: Ladenpreis plus CHF 20, gerundet (Stand 1.1.2027). Farbpreise sind Vorschläge.
       LED-Streifen (Dominic, 2.1.2027): weiss CHF 10 und mit Farbe CHF 20 pro Meter, Netzteil und Steuerung zusammen CHF 90 (COB_SET). Weiss läuft über Zigbee,
       Farbe über WLAN mit WLED (WLED kann kein Thread). e = Einheit hinter dem Preis, h = Hinweis direkt bei der Ausführung, ok = Bedingung nur für diese Ausführung.
       Lautsprecher: Vorschläge. Ladenpreise am 1.1.2027 ab CHF 169 (Era 100), 329 (Era 300) und 668 (Amp); sie brauchen WLAN, kein Zigbee. */
    { id: 'e27', cat: 'Licht', n: 'Birne E27, grosse Fassung', d: 'Für Decken-, Steh- und Tischlampen mit grossem Schraubgewinde. Von Philips Hue, dimmbar, mit Zigbee und ohne Hue Bridge.', ok: s => has('zigbee'), v: [
      { id: 'e27w', k: 'Warm bis kalt', n: 'Birne E27 (warm bis kalt)', p: 45 },
      { id: 'e27c', k: 'Mit Farbe', n: 'Birne E27 (mit Farbe)', p: 70 } ] },
    { id: 'e14', cat: 'Licht', n: 'Birne E14, kleine Fassung', d: 'Kerzenform mit kleinem Schraubgewinde, zum Beispiel für Leuchter und Nachttischlampen. Von Philips Hue, dimmbar, mit Zigbee.', ok: s => has('zigbee'), v: [
      { id: 'e14w', k: 'Warm bis kalt', n: 'Birne E14 (warm bis kalt)', p: 45 },
      { id: 'e14c', k: 'Mit Farbe', n: 'Birne E14 (mit Farbe)', p: 70 } ] },
    { id: 'gu10', cat: 'Licht', n: 'Spot GU10', d: 'Für Einbau- und Deckenspots mit zwei dicken Stiften (230 V). Von Philips Hue, dimmbar, mit Zigbee.', ok: s => has('zigbee'), v: [
      { id: 'gu10w', k: 'Warm bis kalt', n: 'Spot GU10 (warm bis kalt)', p: 45 },
      { id: 'gu10c', k: 'Mit Farbe', n: 'Spot GU10 (mit Farbe)', p: 70 } ] },
    { id: 'gu53', cat: 'Licht', n: 'Spot GU5.3', d: 'Für Niedervolt-Spots mit zwei dünnen Stiften (12 V, auch MR16). Von Philips Hue, dimmbar, mit Zigbee. Ob Ihr Trafo passt, klären wir vorab.', ok: s => has('zigbee'), v: [
      { id: 'gu53w', k: 'Warm bis kalt', n: 'Spot GU5.3 (warm bis kalt)', p: 45 },
      { id: 'gu53c', k: 'Mit Farbe', n: 'Spot GU5.3 (mit Farbe)', p: 70 } ] },
    { id: 'cob', klaeren: true, cat: 'Licht', n: 'COB-LED-Streifen nach Mass', d: `Von BTF-Lighting: durchgehende Lichtlinie ohne sichtbare Punkte, für Möbel, Küche, Decke oder Treppe. Sie wählen die Länge in Metern. <b>Jeder Streifen braucht zusätzlich ein Netzteil und eine Steuerung: zusammen CHF ${COB_SET} pro Streifen bis 5 Meter.</b> Wir rechnen beides automatisch dazu. Weisse Streifen steuern wir über Zigbee, farbige über WLAN. Preis ohne Aluprofil.`, v: [
      { id: 'cobw', k: 'Warm bis kalt', n: 'COB-LED-Streifen (warm bis kalt)', p: 10, m: true, h: `plus Netzteil und Zigbee-Steuerung: CHF ${COB_SET}`, ok: s => has('zigbee'), why: 'braucht Zigbee aus dem Schritt «Funkmodule»' },
      { id: 'cobc', k: 'Mit Farbe', n: 'COB-LED-Streifen (mit Farbe)', p: 20, m: true, h: `plus Netzteil und WLAN-Steuerung: CHF ${COB_SET}` },
      { id: 'cobset', k: 'Netzteil und Steuerung', n: 'Netzteil und Steuerung für LED-Streifen', p: COB_SET, e: 'pro Streifen', h: 'reicht für bis zu 5 Meter, wir rechnen es automatisch dazu', min: s => Math.ceil((s.qty.cobw || 0) / 5) + Math.ceil((s.qty.cobc || 0) / 5) } ] },
    { id: 'plug', cat: 'Schalten und Strom messen', n: 'Zwischenstecker mit Strommessung', d: 'Kommt zwischen Steckdose und Gerät. Schaltet das Gerät ein und aus und zeigt, wie viel Strom es braucht. Mit Schweizer Stecker, ohne Installation.', p: 45 },
    { id: 'aktor', elektro: true, cat: 'Schalten und Strom messen', n: 'Unterputz-Schalter', d: 'Kleines Modul hinter dem bestehenden Lichtschalter. Ihre Schalter bleiben, werden aber smart. Einbau durch einen Elektrofachbetrieb mit Installationsbewilligung.', p: 40 },
    { id: 'zaehler', elektro: true, cat: 'Schalten und Strom messen', n: 'Strommesser für den Verteiler', d: 'Misst im Sicherungskasten den Verbrauch des ganzen Hauses und die Einspeisung der Solaranlage. Die Grundlage für die Energie-Übersicht. Einbau durch einen Elektrofachbetrieb mit Installationsbewilligung.', p: 150 },
    { id: 'wallbox', cat: 'Elektroauto laden', n: 'Wallbox-Steuerung', d: 'Bindet Ihre bestehende Ladestation fürs Elektroauto ein: Ladevorgang verfolgen, Laden starten und stoppen oder mit Solarstrom laden. Voraussetzung ist eine Wallbox mit Netzwerkanschluss oder WLAN; ob Ihr Modell passt, klären wir vorab. Preis ohne Wallbox.', p: 150 },
    /* Neue Wallboxen (Dominic, 2.1.2027): Den Anschluss macht wie alle festen 230-V-Arbeiten ein beauftragter Elektrofachbetrieb mit Installationsbewilligung.
       extern statt elektro, weil dazu die Anmeldung beim Netzbetreiber kommt. Rechtliche Grundlage: NIV (SR 734.27) Art. 6, 23 und 24, Werkvorschriften CH 2025 Ziffer 2.2, 2.3 und 12. */
    { id: 'wbgemini', extern: true, max: 2, cat: 'Elektroauto laden', n: 'Wallbox go-e Gemini 2.0', d: 'Neue Ladestation mit Steckdose Typ 2, auf 11 kW eingestellt. Sie lädt auf Wunsch mit Ihrem Solarstrom und ist über WLAN mit Ihrem Smart Home verbunden. Das Ladekabel gehört nicht dazu. <b>Preis ohne Anschluss:</b> Den festen Anschluss macht ein Elektrofachbetrieb mit Installationsbewilligung des ESTI, abgerechnet nach Aufwand.', p: 750 },
    { id: 'wbpro', extern: true, max: 2, cat: 'Elektroauto laden', n: 'Wallbox go-e PRO CABLE', d: 'Neue Ladestation mit fest angeschlossenem Ladekabel (6 m), auf 11 kW eingestellt. Mit Netzwerkkabel oder WLAN, darum die gute Wahl, wenn das WLAN nicht bis zum Parkplatz reicht. <b>Preis ohne Anschluss:</b> Den festen Anschluss macht ein Elektrofachbetrieb mit Installationsbewilligung des ESTI, abgerechnet nach Aufwand.', p: 1150 },
    { id: 'ladekabel', bat: true, max: 4, cat: 'Elektroauto laden', n: 'Ladekabel Typ 2, 5 m', d: 'Für die Wallbox go-e Gemini 2.0 und andere Ladestationen mit Steckdose Typ 2. Viele Elektroautos haben schon eines dabei: Schauen Sie zuerst im Kofferraum nach.', p: 210 },
    { id: 'motion', cat: 'Sensoren', n: 'Bewegungsmelder', d: 'Schaltet das Licht ein, wenn jemand den Raum betritt, und wieder aus, wenn niemand mehr da ist. Mit Batterie, ohne Kabel.', p: 40, ok: s => has('zigbee') },
    { id: 'door', cat: 'Sensoren', n: 'Tür- und Fensterkontakt', d: 'Meldet offene Fenster und Türen – zum Beispiel, wenn Sie das Haus verlassen oder die Heizung läuft.', p: 30, ok: s => has('zigbee') },
    { id: 'temp', cat: 'Sensoren', n: 'Temperatur- und Feuchtesensor', d: 'Zeigt das Raumklima und warnt vor zu hoher Luftfeuchtigkeit, etwa im Bad oder Keller.', p: 40, ok: s => has('zigbee') },
    { id: 'water', cat: 'Sensoren', n: 'Wassermelder', d: 'Liegt am Boden bei Waschmaschine, Wassererwärmer oder im Keller und schlägt sofort Alarm aufs Handy, wenn Wasser austritt.', p: 40, ok: s => has('zigbee') },
    { id: 'smoke', cat: 'Sensoren', n: 'Rauchmelder', d: 'Alarmiert im Raum und zusätzlich auf dem Handy – auch wenn niemand zu Hause ist.', p: 45, ok: s => has('zigbee') },
    { id: 'luft', cat: 'Sensoren', n: 'Luftqualitätssensor (CO₂)', d: 'Misst den CO₂-Gehalt der Raumluft und erinnert Sie ans Lüften, zum Beispiel im Schlafzimmer oder Homeoffice. Mit Netzteil für die Steckdose.', p: 60, ok: s => has('thread') },
    { id: 'storen', cat: 'Storen, Türen und Tore', elektro: true, n: 'Storen- und Rollladensteuerung', d: 'Kleines Modul hinter der bestehenden Storentaste. Storen fahren nach Uhrzeit, Sonne oder per Handy, die Taste funktioniert weiterhin. Für Storen und Rollläden mit Elektromotor, ein Modul pro Motor. Einbau durch einen Elektrofachbetrieb mit Installationsbewilligung.', p: 75 },
    { id: 'schloss', klaeren: true, cat: 'Storen, Türen und Tore', n: 'Smartes Türschloss', d: 'Von Nuki oder Yale. Wird innen auf den Schliesszylinder montiert und öffnet per Handy; der Schlüssel funktioniert weiterhin. Ohne Kabel und ohne Bohren, darum beim Umzug schnell wieder weg. Ob Ihre Tür passt, klären wir vorab.', v: [
      /* Go: Ladenpreis ab CHF 128.50 plus CHF 49 für die einmalige Freischaltung des WLAN bei Nuki (2.1.2027). Ohne sie gibt es nur Bluetooth oder Matter über Thread. */
      { id: 'schlossgo', k: 'Einfach: Nuki Smart Lock Go', n: 'Türschloss Nuki Smart Lock Go', p: 250, h: 'mit Batterien, WLAN-Freischaltung inbegriffen' },
      { id: 'schloss', k: 'Mit Akku: Nuki Smart Lock Pro oder Yale', n: 'Smartes Türschloss mit Akku', p: 380 } ] },
    { id: 'klingel', cat: 'Storen, Türen und Tore', elektro: true, n: 'Video-Türklingel', d: 'Zeigt auf dem Handy und dem Dashboard, wer vor der Tür steht, und Sie können direkt antworten. Von Reolink, mit Gong für drinnen. Anschluss am Netzwerkkabel oder am bestehenden Klingelkabel durch einen Elektrofachbetrieb mit Installationsbewilligung.', p: 180 },
    { id: 'garage', cat: 'Storen, Türen und Tore', elektro: true, n: 'Garagentor-Steuerung', d: 'Öffnet und schliesst das Tor per Handy und zeigt, ob es offen steht. Modul und Torkontakt für Ihren bestehenden Torantrieb mit Tastereingang. Einbau durch einen Elektrofachbetrieb mit Installationsbewilligung.', p: 85 },
    { id: 'taster', cat: 'Bedienen', n: 'Funktaster', d: 'Schalter zum Aufkleben, mit Batterie und ohne Kabel. Jede Taste bedient eine eigene Zone oder startet eine Szene, zum Beispiel «Alles aus» an der Haustür.', ok: s => has('zigbee'), v: [
      { id: 'taster1', k: '1 Taste', n: 'Funktaster mit 1 Taste', p: 35 },
      { id: 'taster2', k: '2 Tasten', n: 'Funktaster mit 2 Tasten', p: 40 },
      { id: 'taster3', k: '3 Tasten', n: 'Funktaster mit 3 Tasten', p: 45 },
      { id: 'taster4', k: '4 Tasten', n: 'Funktaster mit 4 Tasten', p: 50 } ] },
    { id: 'dimmer', cat: 'Bedienen', n: 'Funk-Dimmschalter', d: 'Schaltet und dimmt Ihre smarten Lampen: an, heller, dunkler, aus. Mit Batterie, zum Aufkleben oder in die Hand nehmen.', p: 40, ok: s => has('zigbee') },
    { id: 'trv', cat: 'Heizung', n: 'Heizkörperthermostat', d: 'Ersetzt den Drehknopf am Heizkörper. Heizt nach Zeitplan und dreht automatisch zurück, wenn ein Fenster offen ist.', p: 60, ok: s => has('zigbee') },
    { id: 'fbh', klaeren: true, elektro: true, cat: 'Heizung', n: 'Thermostat für Fussbodenheizung', d: 'Von Aqara. Ersetzt den Raumthermostat an der Wand und heizt nach Zeitplan, ein Thermostat pro Raum. Für Fussbodenheizungen mit Wasser und 230-V-Stellantrieben am Verteiler oder für elektrische Bodenheizungen. Ob Ihre Heizung passt, klären wir vorab. Einbau durch einen Elektrofachbetrieb mit Installationsbewilligung.', p: 80, ok: s => has('thread') },
    { id: 'laut', cat: 'Musik', n: 'Lautsprecher', d: 'Von Sonos, über WLAN: Spotify, Apple Music und Internetradio in jedem Raum. Sie bedienen die Musik am Handy und auf Wunsch am Dashboard: lauter, leiser, Pause, Lieblingssender. Mehrere Lautsprecher spielen zusammen oder jeder für sich. Spotify und Apple Music laufen über Ihr eigenes Konto, Radio ist gratis.', v: [
      { id: 'ls100', k: 'Kompakt: Sonos Era 100', n: 'Lautsprecher Sonos Era 100', p: 220 },
      { id: 'ls300', k: 'Gross: Sonos Era 300', n: 'Lautsprecher Sonos Era 300', p: 430 } ] },
    { id: 'lsamp', cat: 'Musik', n: 'Verstärker für Boxen (Sonos Amp)', d: 'Der Sonos Amp macht gewöhnliche Boxen smart. Daran schliessen Sie passive Boxen (ohne eigenen Stromanschluss) oder Einbau-Lautsprecher mit Lautsprecherkabel an. Danach spielen sie dasselbe wie die Sonos-Lautsprecher, auch zusammen mit ihnen. Boxen und Kabel sind im Preis nicht dabei: Sie nutzen Ihre eigenen, oder wir bestimmen die passenden bei Ihnen vor Ort.', p: 870 },
    /* Batterien (Dominic, 2.1.2027): bat = Zubehör, kein Gerät. Löst weder das Einbinden noch eine Zentrale oder den Hinweis zur Offerte aus.
       Ladenpreise: Patona 4er-Set 17, 4 × CR2450 6.65, 4 × CR2032 5.50. */
    { id: 'akkuaa', bat: true, cat: 'Batterien', n: '4er-Set AA-Akkus mit USB-C', d: 'Zum Aufladen direkt am USB-C-Kabel, ohne Ladegerät. Mit 1,5 V, zum Beispiel für Heizkörperthermostate mit AA-Batterien. Gut zu wissen: Die Batterieanzeige des Geräts warnt mit diesen Akkus oft erst spät. Alte Batterien nehmen wir gratis zurück.', p: 25 },
    { id: 'cr2450', bat: true, cat: 'Batterien', n: '4er-Pack Knopfzellen CR2450', d: 'Ersatz für unseren Bewegungsmelder. Er braucht zwei Stück, die Packung reicht also für zwei Wechsel. Alte Batterien nehmen wir gratis zurück.', p: 9 },
    { id: 'cr2032', bat: true, cat: 'Batterien', n: '4er-Pack Knopfzellen CR2032', d: 'Ersatz für unseren Temperatur- und Feuchtesensor. Er braucht ein Stück. Alte Batterien nehmen wir gratis zurück.', p: 8 } ],
    note: s => [has('zigbee') ? '' : 'Lampen, Sensoren, Funktaster und Thermostate erscheinen hier, sobald Sie im Schritt «Funkmodule» Zigbee wählen. Auch die weissen LED-Streifen brauchen Zigbee.', has('thread') ? '' : 'Der Luftqualitätssensor und der Thermostat für Fussbodenheizung erscheinen, sobald Sie im Schritt «Funkmodule» «Thread und Matter» wählen.', needsElektro('geraete') ? 'Den Einbau übernimmt ein Elektrofachbetrieb mit Installationsbewilligung des ESTI, den wir beauftragen. Elektroarbeiten rechnen wir nach Aufwand ab; sie sind im Preis nicht enthalten.' : '', needsExtern() ? WB_INFO : ''].filter(Boolean).join(' ') },
  { id: 'extras', title: 'Extras', text: 'Was Ihr Smart Home zusätzlich können soll. Automatische Backups sind bei jedem Smart Home inklusive: Die Zentrale sichert sich jede Nacht selbst an einen zweiten Ort.', opts: [
    { id: 'sprache', art: 'mic', n: 'Sprachsteuerung ohne Cloud', d: 'Befehle per Stimme. Ihre Sprache wird bei Ihnen zu Hause verarbeitet und nicht an einen Internetdienst geschickt.', p: 80, ok: s => !isGreen(s), why: 'Sprachsteuerung ohne Cloud: dafür ist der Home Assistant Green zu langsam.' },
    { id: 'fern', art: 'phone', n: 'Zugriff von unterwegs', d: 'Verschlüsselter Zugang vom Handy aus, ohne dass Ihr Heimnetz offen im Internet steht.', p: 60 },
    { id: 'energie', art: 'energy', n: 'Energie-Übersicht', d: 'Solaranlage, Wärmepumpe und Stromverbrauch auf einen Blick: Was wird gerade produziert, was verbraucht? Ihre Solaranlage binden wir dafür ein; Voraussetzung ist ein Wechselrichter mit Netzwerkanschluss oder WLAN.', p: 120 },
    { id: 'heizung', art: 'heat', n: 'Heizung einbinden', d: 'Ihre bestehende Heizung oder Wärmepumpe erscheint im Dashboard: Temperaturen sehen, Sollwert und Betriebsart ändern und nach Zeitplan oder Anwesenheit heizen. Voraussetzung ist eine Anlage mit Netzwerkanschluss, WLAN oder einer anderen Schnittstelle; ob Ihre Anlage passt, klären wir vorab. Preis ohne Heizung.', p: 150 } ] },
  { id: 'service', title: 'Einrichtung und Gestaltung', text: 'Was wir für Sie übernehmen.', opts: [
    { id: 'install', art: 'setup', n: 'Einrichtung vor Ort', d: 'Wir bauen alles auf, binden Ihre Geräte ein und erklären Ihnen die Bedienung. Der Preis richtet sich nach der Grösse des Hauses und Ihrer Bestellung. Den genauen Betrag sehen Sie in der Offerte.', t: ORT },
    { id: 'dash', zahl: true, max: 20, art: 'dash', n: 'Dashboard-Design', d: 'Ein übersichtliches Dashboard pro Bildschirm, zum Beispiel fürs Handy, für das EG, das OG, das Schlafzimmer oder das Bad. Auf Wunsch steuern Sie dort auch die Musik.', p: 80 },
    { id: 'plan3d', art: 'plan', n: '3D-Modell nach Plan', d: 'Ihr Haus als drehbares Modell. Sie schicken uns Bilder und Pläne, wir bauen es danach.', p: 290, not: 'ort3d' },
    { id: 'ort3d', art: 'visit', n: '3D-Modell vor Ort', d: 'Eine echte Darstellung Ihres Hauses in 3D: Wir kommen vorbei und machen Fotos.', p: 600, not: 'plan3d' } ] },
  /* m = Preis pro Monat, t = Text statt Preis. Beides zählt nicht zum einmaligen Richtpreis. z = Zusatz, der im Anfragetext hinter dem Preis steht. */
  { id: 'betreuung', title: 'Betreuung danach', text: 'Wie sollen wir Sie nach der Einrichtung betreuen? Die Einzelheiten stehen bei <a href="#abo">Betreuung im Abo oder einzeln</a>.', one: true, opts: [
    { id: 'abo', art: 'abo', n: 'Im Abo', d: 'Jeden Monat eine Zusammenfassung Ihres Energieverbrauchs, Anpassungen an Ihren Automationen und Optimierungen. Neue Geräte binden wir gratis ein.' + (ABO_DAUER ? ` ${ABO_DAUER}.` : ''), m: ABO, t: 'Preis auf Anfrage', z: ABO_DAUER },
    { id: 'einzeln', art: 'einzeln', n: 'Einzeln, ohne Abo', d: 'Sie zahlen nur, was Sie bestellen: zum Beispiel eine neue Automation, ein neues Dashboard oder ein bestehendes Gerät, das smart werden soll.', t: 'pro Auftrag' } ] },
];
const START = { zentrale: null, kam: null, cams: 1, ram: null, speicher: null, betreuung: null, picks: ['zigbee', 'zwave', 'thread', 'bt'], qty: {}, mins: {}, reached: 0 };
let state = JSON.parse(JSON.stringify(START));
const $ = id => document.getElementById(id);
const geldzahl = n => 'CHF ' + n.toLocaleString('de-CH', n % 1 ? { minimumFractionDigits: 2 } : {});   // Rappen nur, wenn es welche gibt (Anfahrt)
const chf = n => n === null ? 'nach Aufwand' : n < 0 ? '− ' + chf(-n) : n ? geldzahl(n) : 'inklusive';
const preis = o => o.m ? 'CHF ' + o.m + ' pro Monat' : o.t || (o.ab ? 'ab ' : '') + chf(o.p);
const has = id => state.picks.includes(id);
/* Zählbare Einträge einer Option: die Ausführungen oder die Option selbst. */
const units = o => o.v || [o];
const einheit = u => u.m ? ' pro Meter' : u.e ? ' ' + u.e : '';   // steht hinter dem Preis einer Ausführung
const geht = u => !u.ok || u.ok(state);   // Ausführung passt zur bisherigen Auswahl
const hinweis = u => !geht(u) ? `<em>${u.why}</em>` : u.h ? `<em>${u.h}</em>` : '';
/* Option mit Anzahl (zahl: true oder ganzer Schritt mit qty: true) */
/* Bildfläche einer Karte: 3D-Bild des Produkts oder Zeichnung. mehr() = Knopf zum Produktfenster. */
const bildfeld = (o, auf) => PR.hat(o.id) ? `<span class="kfig foto${o.id === 'rec' ? ' rec' : ''}"${auf ? ` data-info="${o.id}"` : ''}><img src="${PR.bild(o.id, true)}" alt="" width="540" height="360" decoding="async"></span>` : o.art ? `<span class="kfig">${ART[o.art]}</span>` : '';
const mehr = o => PR.hat(o.id) ? `<button type="button" class="kmehr" id="i-${o.id}" data-info="${o.id}">Mehr zum Produkt</button>` : '';
/* Name und Beschreibung öffnen dasselbe Fenster wie das Bild. */
const text = (o, id = o.id) => { const t = `<b>${o.n}</b><small>${o.d}</small>`; return PR.hat(id) ? `<span class="ktext" data-info="${id}">${t}</span>` : t; };
const mitZahl = (g, o) => !!(g.qty || o.zahl), zaehlbar = GROUPS.flatMap(g => g.opts.filter(o => mitZahl(g, o)).map(o => [g, o]));
const avail = g => g.opts.filter(o => !o.ok || o.ok(state));
/* Options with "elektro: true" need a fixed connection: they add the line «Elektroarbeiten – nach Aufwand». */
const needsElektro = id => group(id).opts.some(o => o.elektro && state.qty[o.id]);
const needsExtern = () => group('geraete').opts.some(o => o.extern && state.qty[o.id]);   // neue Wallbox: Anschluss durch einen Fachbetrieb
const group = id => GROUPS.find(g => g.id === id);
const camMax = () => rec(state) && isPi(state) ? 2 : isGreen(state) ? 4 : rec(state) ? 6 : 8;
/* Which steps are visible: each one appears once the one before it is answered. */
const visible = g => ({ zentrale: true, kam: !!state.zentrale, ram: isPi(state) && !!state.kam, speicher: !!state.kam && (!isPi(state) || !!state.ram), funk: !!state.speicher,
  wand: !!state.speicher && state.reached >= 1, geraete: !!state.speicher && state.reached >= 2, extras: !!state.speicher && state.reached >= 3, service: !!state.speicher && state.reached >= 4, betreuung: !!state.speicher && state.reached >= 4 })[g.id];

/* Pakete zum Festpreis inkl. Einrichtung vor Ort. preis = Paketpreis, hier ändern.
   auswahl = was der Konfigurator lädt. Ersparnis = Einzelpreise plus Einrichtung ab CHF 250 (ORT_AB) minus Paketpreis:
   Sie steht auf der Karte («Sie sparen») und im Konfigurator als Zeile «Paketvorteil». Vorgabe vom 1.1.2027: rund CHF 200, beim «Ultra» rund CHF 400.
   Dashboards: eines pro Wandpanel, es läuft auch am Handy. Jede Karte endet mit den Zeilen aus PAKET_IMMER.
   Kameras: kam, cams und ram in auswahl (sonst keine Kameras und 4 GB). ohne = Hinweis unter der Liste, breit = Karte über die ganze Breite. */
const WAND_STROM = '<small>Nicht im Paketpreis: der feste Stromanschluss (230 V). Ihn erstellt ein Elektrofachbetrieb mit Installationsbewilligung des ESTI, abgerechnet nach Aufwand.</small>';
const PAKET_IMMER = ['Einrichtung vor Ort, Einführung und automatische Backups', 'Weitere Geräte können Sie jederzeit hinzufügen'];
/* leicht = einfache Pakete ohne Bohren und ohne Elektroarbeiten (Dominic, 2.1.2027): für alle, nicht als Mieterpaket anschreiben, Mietwohnungen nur in der Beschreibung.
   Bewusst klein gehalten: 4 GB, SD-Karte und die App von Home Assistant statt eines eigenen Dashboards. Unterputz-Schalter stehen hier nicht zur Wahl. */
const SCHLOSS = '1 [Türschloss Nuki Smart Lock Go|schloss]<small>Ihr Zylinder bleibt, innen steckt dauerhaft ein Schlüssel. Ob Ihre Tür passt, klären wir vorab.</small>';
const PAKETE = [
  { id: 'licht', leicht: true, k: 'Der günstigste Einstieg', h: 'Licht', preis: 549, bild: 'produkte/e27', foto: true, p: 'Birnen tauschen, Schalter aufkleben, fertig: Ihr Licht lässt sich dimmen und am Handy steuern. Auch für Mietwohnungen ideal, denn Sie nehmen alles wieder mit.',
    l: ['[Zentrale mit Home Assistant|pi5]<small>Raspberry Pi 5 mit 4 GB und SD-Karte 64 GB</small>', '{birnen}', '{schalter}', 'Bedienung am Handy mit der App von Home Assistant'],
    auswahl: { speicher: 'sd64', picks: ['zigbee'], qty: { e27w: 3, dimmer: 1 } } },
  { id: 'tuer', leicht: true, k: 'Für Tür und Fenster', h: 'Zugang', preis: 849, bild: 'produkte/schloss', foto: true, p: 'Die Tür mit dem Handy öffnen und sehen, ob noch ein Fenster offen steht. Auch für Mietwohnungen geeignet: Beim Auszug nehmen Sie Schloss und Kontakte einfach wieder ab.',
    l: ['[Zentrale mit Home Assistant|pi5]<small>Raspberry Pi 5 mit 4 GB und SD-Karte 64 GB</small>', SCHLOSS, '4 [Fensterkontakte|door]', 'Bedienung am Handy mit der App von Home Assistant, Zugriff von unterwegs'],
    auswahl: { speicher: 'sd64', picks: ['zigbee', 'fern'], qty: { schlossgo: 1, door: 4 } } },
  { id: 'kompakt', leicht: true, k: 'Licht, Tür und Fenster', h: 'Kompakt', preis: 1049, bild: 'wohnen', foto: true, p: 'Alles Wichtige für eine Wohnung: Das Licht geht an, wenn Sie heimkommen, und das Handy ersetzt den Schlüssel. Auch sehr mieterfreundlich, denn beim Umzug kommt alles mit.',
    l: ['[Zentrale mit Home Assistant|pi5]<small>Raspberry Pi 5 mit 4 GB und SD-Karte 64 GB</small>', SCHLOSS, '{birnen}', '1 [Bewegungsmelder|motion] und 3 [Fensterkontakte|door]', '{schalter}', 'Bedienung am Handy mit der App von Home Assistant, Zugriff von unterwegs'],
    auswahl: { speicher: 'sd64', picks: ['zigbee', 'fern'], qty: { schlossgo: 1, e27w: 4, motion: 1, door: 3, dimmer: 1 } } },
  { id: 'start', k: 'Für einen Raum', h: 'Start', preis: 699, bild: 'licht', p: 'Klein anfangen: Das Licht geht an, wenn jemand kommt, und lässt sich mit Schalter oder Handy dimmen.',
    l: ['[Zentrale mit Home Assistant|pi5]', '{birnen}', '1 [Bewegungsmelder|motion]', '{schalter}', '1 Dashboard fürs Handy'],
    auswahl: { speicher: 'sd64', picks: ['zigbee'], qty: { e27w: 3, motion: 1, dimmer: 1, dash: 1 } } },
  { id: 'wohnung', k: 'Unser Tipp', h: 'Wohnung', preis: 1299, bild: 'sensoren', tipp: true, p: 'Licht, Fenster und Raumklima in der ganzen Wohnung: bedient am Wandpanel und von unterwegs am Handy.',
    l: ['[Zentrale mit Home Assistant|pi5] und [SSD|p256]', '1 Wandpanel [Shelly Wall Display X2i|shelly]' + WAND_STROM, '{birnen}', '2 [Bewegungsmelder|motion] und 3 [Fensterkontakte|door]', '1 [Temperatursensor|temp]', '{schalter}', '1 Dashboard für Wandpanel und Handy, Zugriff von unterwegs'],
    auswahl: { speicher: 'p256', picks: ['zigbee', 'fern'], qty: { shelly: 1, e27w: 4, motion: 2, door: 3, temp: 1, taster4: 1, dimmer: 1, dash: 1 } } },
  { id: 'haus', k: 'Mit zwei Wandpanels', h: 'Haus', preis: 1899, bild: 'wandpanel', p: 'Mehr Räume, mehr Sensoren und zwei Wandpanels, die alle im Haushalt bedienen können: zum Beispiel eines pro Stockwerk.',
    l: ['[Zentrale mit Home Assistant|pi5] und [SSD|p256]', '2 Wandpanels [Shelly Wall Display X2i|shelly]' + WAND_STROM, '{birnen}', '3 [Bewegungsmelder|motion] und 6 [Fensterkontakte|door]', '2 [Temperatursensoren|temp]', '{schalter}', '2 [Zwischenstecker|plug]', '2 verschiedene Dashboards, eines pro Wandpanel, und Zugriff von unterwegs'],
    auswahl: { speicher: 'p256', picks: ['zigbee', 'fern'], qty: { shelly: 2, e27w: 6, motion: 3, door: 6, temp: 2, taster4: 2, plug: 2, dash: 2 } } },
  { id: 'ultra', k: 'Alles drin', h: 'Ultra', preis: 4399, bild: 'ultra', breit: true, p: 'Sicherheit, Licht, Heizung und Energie in einem Paket: mit Kameras, Türschloss, Video-Türklingel und Ihrem Haus als 3D-Modell auf dem iPad an der Wand.',
    l: ['[Zentrale mit Home Assistant|pi5], 8 GB Arbeitsspeicher und [SSD mit 500 GB|p500]', '2 [Kameras von Reolink|live] für draussen, mit Aufzeichnung', 'Smartes [Türschloss|schloss] und [Video-Türklingel|klingel]<small>Ob Ihre Tür passt, klären wir vorab.</small>', '[iPad mit Wandhalterung|ipadneu]{eek} und 2 Wandpanels [Shelly Wall Display X2i|shelly]', 'Ihr Haus als 3D-Modell nach Plan und 3 Dashboards, eines pro Bildschirm', '{birnen}', '5 [Bewegungsmelder|motion] und 6 [Fensterkontakte|door]', '3 [Temperatursensoren|temp] und 2 [Zwischenstecker|plug]', '{schalter}', 'Ihre Heizung und Ihre Solaranlage eingebunden, mit Energie-Übersicht<small>Voraussetzung sind Anlagen mit Schnittstelle. Ob Ihre passen, klären wir vorab.</small>', 'Zugriff von unterwegs und Funk für Zigbee, Thread und Matter'],
    ohne: 'Nicht im Paketpreis: Elektroarbeiten wie der feste Stromanschluss der Wandpanels (230 V), der Anschluss der Video-Türklingel und die Netzwerkkabel zu den Kameras. Sie übernimmt ein Elektrofachbetrieb mit Installationsbewilligung des ESTI, abgerechnet nach Aufwand.',
    auswahl: { kam: 'rec', cams: 2, ram: 'r8', speicher: 'p500', picks: ['zigbee', 'thread', 'fern', 'energie', 'heizung', 'plan3d'], qty: { ipadneu: 1, shelly: 2, e27w: 10, motion: 5, door: 6, temp: 3, plug: 2, taster4: 4, schloss: 1, klingel: 1, dash: 3 } } },
];
const LAMPEN = ['e27', 'e14', 'gu10', 'gu53'].flatMap(f => [f + 'w', f + 'c']);   // Birnen lassen sich gegen andere Fassungen und Farbe tauschen
/* Wahl auf der Paketkarte: Die Anzahl bleibt, nur die Art wechselt. {birnen} und {schalter} in den Listen zeigen die aktuelle Wahl.
   [id, Einzahl, Mehrzahl, Produktfenster, Zeile in der Auswahl]. Ein anderer Schalter ändert den Paketpreis um den Unterschied der Einzelpreise. */
const BIRNEN = [
  ['e27w', 'Birne E27', 'Birnen E27', 'e27', 'Grosses Schraubgewinde, zum Beispiel Decken- und Stehlampen'],
  ['e14w', 'Birne E14', 'Birnen E14', 'e14', 'Kleines Schraubgewinde, zum Beispiel Nachttischlampen'],
  ['gu10w', 'Spot GU10', 'Spots GU10', 'gu10', 'Zwei dicke Stifte, 230 V'],
  ['gu53w', 'Spot GU5.3', 'Spots GU5.3', 'gu53', 'Zwei dünne Stifte, 12 V']];
const SCHALTER = [
  ['aktor', 'Unterputz-Schalter', 'Unterputz-Schalter', 'aktor', 'Macht einen bestehenden Lichtschalter smart. Einbau durch einen Elektrofachbetrieb mit Installationsbewilligung, nach Aufwand'],
  ['taster4', 'Funktaster mit 4 Tasten', 'Funktaster mit 4 Tasten', 'taster', 'Neuer, separater Taster ohne Kabel, zum Beispiel neben dem Bett oder in der Küche'],
  ['dimmer', 'Dimmschalter', 'Dimmschalter', 'dimmer', 'Neuer, separater Schalter ohne Kabel: an, heller, dunkler, aus']];
const schalterVon = p => p.leicht ? SCHALTER.filter(([id]) => id !== 'aktor') : SCHALTER;
const menge = (qty, art) => art.reduce((a, [id]) => a + (qty[id] || 0), 0);
const paketQty = p => ({ ...p.auswahl.qty, ...p.wahl });
/* Preisunterschied, wenn gleich viele, aber andere Schalter gewählt sind */
const umbau = (p, qty) => menge(qty, SCHALTER) !== menge(p.auswahl.qty, SCHALTER) ? 0 : SCHALTER.reduce((a, [id]) => a + ((qty[id] || 0) - (p.auswahl.qty[id] || 0)) * zaehlbar.flatMap(([, o]) => units(o)).find(u => u.id === id).p, 0);
const paket = () => PAKETE.find(p => p.id === state.paket);
const paketGilt = () => { const p = paket(), a = p && p.auswahl; if (!p || !['pi5', 'minipc'].includes(state.zentrale) || !state.speicher || !a.picks.concat('install').every(k => has(k) || (k === 'plan3d' && has('ort3d')))) return false;
  if (a.kam && (!kamAn(state) || (a.kam === 'rec' && !rec(state)) || state.cams < a.cams)) return false;
  return menge(state.qty, SCHALTER) >= menge(a.qty, SCHALTER) && Object.entries(a.qty).every(([id, n]) => SCHALTER.some(x => x[0] === id) || (LAMPEN.includes(id) ? LAMPEN : id === 'schlossgo' ? ['schlossgo', 'schloss'] : [id]).reduce((a, k) => a + (state.qty[k] || 0), 0) >= n); };
/* Summe der Auswahl ohne Einrichtung vor Ort */
const warenwert = () => lines().flatMap(([, l]) => l).reduce((a, [n, p]) => a + (typeof p === 'number' && p > 0 && !n.startsWith('Einrichtung vor Ort') ? p : 0), 0);
function ladePaket(id) {
  const p = PAKETE.find(p => p.id === id), a = p.auswahl;
  state = { ...JSON.parse(JSON.stringify(START)), zentrale: 'pi5', kam: a.kam || 'nein', cams: a.cams || 1, ram: a.ram || 'r4', speicher: a.speicher, picks: [...a.picks, 'install'], qty: paketQty(p), reached: 4, paket: id };
}

/* After every change: drop choices that no longer fit. */
function normalize() {
  if (state.kam && !avail(group('kam')).some(o => o.id === state.kam)) state.kam = 'live';
  const ok = new Set(GROUPS.filter(g => !g.one).flatMap(g => avail(g).map(o => o.id)));
  state.picks = state.picks.filter(p => ok.has(p));
  for (const [, o] of zaehlbar) {
    if (o.ok && !o.ok(state)) { for (const u of units(o)) delete state.qty[u.id]; continue; }
    for (const u of units(o)) if (!geht(u)) delete state.qty[u.id];
    /* min: nötige Anzahl ergibt sich aus der übrigen Auswahl. Selbst dazugenommene Stücke bleiben erhalten. */
    for (const u of units(o)) if (u.min) {
      const need = u.min(state), n = state.qty[u.id] || 0;
      state.qty[u.id] = !need ? 0 : n === (state.mins[u.id] || 0) ? need : Math.max(n, need);
      state.mins[u.id] = need;
    }
  }
  state.cams = Math.min(Math.max(1, state.cams), camMax());
  for (const id of ['ram', 'speicher']) {
    const g = group(id);
    if (!visible(g)) { state[id] = null; continue; }
    const a = avail(g);
    if (!a.some(o => o.id === state[id])) state[id] = a.length === 1 ? a[0].id : null;
  }
}

/* Produktfenster: Name und Preise kommen von hier, Bild und Text aus sceneo-produkte.js. Mehrere Grössen (SSD) und die Kamera haben ein gemeinsames Fenster. */
function info(id) {
  const g = GROUPS.find(g => g.opts.some(o => o.id === id)), k = PR.id(id);
  if (k === 'kam') return PR.zeige(id, 'Kamera von Reolink für draussen', [['', chf(group('kam').cam) + ' pro Stück'], ['Aufzeichnung, einmal für alle', chf(group('kam').opts.find(o => o.id === 'rec').p)]]);
  const o = g.opts.find(o => o.id === id);
  if (k === 'ssd') { const zur = s => g.opts.filter(x => x.id[0] === s && PR.id(x.id) === 'ssd').map(x => [`${x.n.replace('SSD ', '')} im ${s === 'p' ? 'Raspberry Pi' : 'Mini-PC'}`, chf(x.p)]); return PR.zeige(id, 'SSD', zur(id[0])); }
  PR.zeige(id, o.n, o.v ? o.v.map(u => [u.k, chf(u.p) + einheit(u), u.id]) : [['', preis(o), o.id]]);
}
/* Kleine Produktbilder eines Pakets, zum Antippen */
/* In den Listen der Pakete: [Name|id] öffnet das Produktfenster. */
const namen = x => x.replace(/\[([^|\]]+)\|(\w+)\]/g, (_, t, id) => `<a href="#pakete" class="pk-name" data-info="${id}">${t}</a>`);
const aufzaehlen = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1] : l[0];
const gewaehltText = (p, art) => aufzaehlen(art.filter(([id]) => paketQty(p)[id]).map(([id, ein, mehr, k]) => { const n = paketQty(p)[id]; return `${n} [${n > 1 ? mehr : ein}|${k}]${PR.pfeil(id)}`; }));
const paketListe = p => p.l.concat(PAKET_IMMER).map((x, i, a) => `<li${i === a.length - 1 ? ' class="plus"' : ''}>${namen(x.replace('{eek}', () => PR.pfeil('ipadneu')).replace('{birnen}', () => gewaehltText(p, BIRNEN) + ' von Philips Hue, warm bis kalt').replace('{schalter}', () => gewaehltText(p, SCHALTER) + (paketQty(p).aktor ? '<small>Nicht im Paketpreis: der Einbau der Unterputz-Schalter durch einen Elektrofachbetrieb mit Installationsbewilligung, abgerechnet nach Aufwand.</small>' : '')))}</li>`).join('');
const paketWahl = p => { const teil = (art, titel) => `<fieldset><legend>${titel}</legend>${art.map(([id, n, , k, d]) => `<div class="pk-z" data-zeile="${id}"><span><a href="#pakete" class="pk-name" data-info="${k}">${n}</a><small>${d}</small></span><span class="kq"><button type="button" data-tausch="${id}" data-d="-1" aria-label="${n}: eines weniger">−</button><output></output><button type="button" data-tausch="${id}" data-d="1" aria-label="${n}: eines mehr">+</button></span></div>`).join('')}</fieldset>`;
  const b = menge(p.auswahl.qty, BIRNEN), n = menge(p.auswahl.qty, SCHALTER);
  if (!b || !n) return '';
  return `<details class="pk-wahl"><summary>Fassungen und Schalter wählen</summary>${teil(BIRNEN, `Welche Fassung haben Ihre ${b} Lampen?`)}${teil(schalterVon(p), n > 1 ? `Welche ${n} Schalter möchten Sie?` : 'Welchen Schalter möchten Sie?')}<p class="klein">Die Anzahl bleibt gleich. Mehr Geräte oder Birnen mit Farbe wählen Sie über «Paket anpassen».</p></details>`; };
const paketBilder = p => { const a = p.auswahl, zahl = {}; for (const [id, n] of Object.entries(paketQty(p))) { if (!n) continue; const o = zaehlbar.map(([, o]) => o).find(o => units(o).some(u => u.id === id)); if (PR.hat(o.id)) zahl[o.id] = (zahl[o.id] || 0) + n; }
  return [['pi5', 1], ...(a.cams ? [['kam', a.cams]] : []), ...Object.entries(zahl)].map(([id, n]) => { const name = id === 'kam' ? 'Kamera von Reolink' : GROUPS.flatMap(g => g.opts).find(o => o.id === id).n; return `<button type="button" data-info="${id === 'kam' ? 'live' : id}" aria-label="${n > 1 ? n + '× ' : ''}${name} ansehen"><img src="${PR.bild(id, true)}" width="540" height="360" loading="lazy" alt="">${n > 1 ? `<span>${n}×</span>` : ''}</button>`; }).join(''); };

const modell = $('modell-stufen');
if (modell) modell.innerHTML = TIERS.map(t => `<article><span class="k">${t.k}</span><h3>${t.h}</h3><p>${t.p}</p><ul>${t.l.map(x => `<li>${x}</li>`).join('')}</ul></article>`).join('');

let konfigText = '', einzelText = '';
const root = $('konfigurator');
if (!root) return;
for (const p of PAKETE) { ladePaket(p.id); state.paket = null; p.waren = warenwert(); p.spart = p.waren + ORT_AB - p.preis; }
state = JSON.parse(JSON.stringify(START));
const karten = $('paket-karten');
if (karten) {
  /* pk-a, pk-b, pk-c: Kopf, Liste und Knöpfe. Nur die breite Karte ordnet sie am Computer nebeneinander an (start.css). */
  const karte = p => `<article data-paket="${p.id}" class="abo-karte paket${p.tipp ? ' fest' : ''}${p.breit ? ' breit' : ''}"><div class="pk-a"><img${p.foto ? ' class="foto"' : ''} src="bilder/${p.bild}.webp" width="1000" height="750" loading="lazy" alt=""><p class="k">${p.k}</p><h3>${p.h}</h3><p class="preis"><b>${chf(p.preis)}</b> mit Einrichtung vor Ort</p><p class="spart">Sie sparen ${chf(p.spart)}</p><p class="wozu">${p.p}</p></div><div class="pk-b"><ul>${paketListe(p)}</ul>${paketWahl(p)}${p.ohne ? `<p class="klein">${p.ohne}</p>` : ''}<p class="klein pk-e"></p><p class="klein pk-h">Diese Geräte sind dabei. Tippen Sie auf ein Bild oder einen Namen, um mehr zu erfahren.</p><div class="pk-bilder">${paketBilder(p)}</div></div><div class="pk-c"><button type="button" class="btn" data-bestellen="${p.id}">Paket anfragen</button><button type="button" class="anpassen" data-anpassen="${p.id}">Paket anpassen</button></div></article>`;
  const gruppe = (titel, satz, l) => `<h3 class="pk-titel">${titel}</h3><p class="sub">${satz}</p><div class="abos drei">${l.map(karte).join('')}</div>`;
  karten.innerHTML = gruppe('Einfach und schnell eingerichtet', 'Ohne Bohren und ohne Elektroarbeiten: schrauben, kleben, aufsetzen. Passt in fast jedes Zuhause und lässt sich beim Umzug mitnehmen.', PAKETE.filter(p => p.leicht))
    + gruppe('Mit mehr Ausstattung', 'Mit eigenem Dashboard, mehr Sensoren und auf Wunsch mit Wandpanel.', PAKETE.filter(p => !p.leicht));
  const karteZeigen = p => {
    const k = karten.querySelector(`[data-paket="${p.id}"]`), q = paketQty(p), u = umbau(p, q);
    k.querySelector('.preis b').textContent = chf(p.preis + u); k.querySelector('.pk-e').textContent = `Einzeln im Konfigurator ab ${chf(p.waren + u + ORT_AB)}.`;
    k.querySelector('.pk-b ul').innerHTML = paketListe(p); k.querySelector('.pk-bilder').innerHTML = paketBilder(p);
    for (const z of k.querySelectorAll('[data-zeile]')) { const id = z.dataset.zeile, [minus, plus] = z.querySelectorAll('button'), n = q[id] || 0; z.querySelector('output').textContent = n;
      minus.disabled = !n; plus.disabled = n === menge(q, BIRNEN.some(x => x[0] === id) ? BIRNEN : SCHALTER);
      if (document.activeElement === document.body || document.activeElement.disabled) (n ? minus : plus).focus({ preventScroll: true }); }
  };
  /* Anzahl bleibt: Was dazukommt, geht bei der Art mit den meisten Stücken weg. Was weggeht, kommt bei der nächsten Art dazu. */
  const tauschen = (p, id, d) => {
    const art = BIRNEN.some(x => x[0] === id) ? BIRNEN : schalterVon(p), q = paketQty(p), andere = art.map(x => x[0]).filter(x => x !== id), start = andere.find(x => p.auswahl.qty[x]) || andere[0];
    const ziel = d > 0 ? andere.reduce((a, x) => (q[x] || 0) > (q[a] || 0) ? x : a) : start;
    if (!(q[d > 0 ? ziel : id] || 0)) return;
    p.wahl = { ...p.wahl, [id]: (q[id] || 0) + d, [ziel]: (q[ziel] || 0) - d }; karteZeigen(p);
  };
  PAKETE.forEach(karteZeigen);
  karten.addEventListener('click', e => {
    const i = e.target.closest('[data-info]'); if (i) { e.preventDefault(); info(i.dataset.info); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tausch) { tauschen(PAKETE.find(p => p.id === b.closest('[data-paket]').dataset.paket), b.dataset.tausch, +b.dataset.d); return; }
    const id = b.dataset.bestellen || b.dataset.anpassen; ladePaket(id); shown = new Set(); render();
    if (b.dataset.bestellen) uebernehmen(); else root.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
}
root.innerHTML = `<div class="wrap"><h2>Stellen Sie Ihr Smart Home zusammen</h2><p class="sub">Schritt für Schritt: Mit jeder Antwort erscheinen die Möglichkeiten, die zu Ihrer Auswahl passen. Sie möchten kein ganzes Smart Home? <a href="#einzeln">Einzelne Sachen auswählen</a></p><div class="kgrid"><div class="ksteps" id="ksteps"></div><aside class="kside" aria-live="polite"><h3>Ihr Paket</h3><ul class="kitems" id="kitems"></ul><div class="ktotal"><span id="kwort">Richtpreis</span><b id="ktotal"></b></div><p class="kabo" id="kort" hidden></p><p class="kabo" id="kabo" hidden></p><p class="knote">Richtpreise in CHF. Verbindlich ist Ihre Offerte.</p><div class="khints" id="khints"></div><button class="btn" id="ksend" type="button">In die Anfrage übernehmen</button><button class="btn plain" id="kreset" type="button">Neu beginnen</button></aside></div></div>`;

/* Wert der Batterien: Sie lösen den Hinweis zur Offerte bei erweiterten Paketen nicht aus */
const batWert = () => zaehlbar.filter(([, o]) => o.bat).flatMap(([, o]) => units(o)).reduce((a, u) => a + (state.qty[u.id] || 0) * u.p, 0);
/* Aufpreis, wenn ein Paket mit 3D-Modell nach Plan auf das 3D-Modell vor Ort wechselt: keine zusätzliche Einrichtung */
const mehr3d = p => { const o = group('service').opts, pr = id => o.find(x => x.id === id).p; return p.auswahl.picks.includes('plan3d') && has('ort3d') ? pr('ort3d') - pr('plan3d') : 0; };
function hints() {
  const h = [];
  if (!state.zentrale) return [{ t: 'Wählen Sie zuerst eine Zentrale. Danach erscheinen die nächsten Schritte.' }];
  if (state.reached >= 1 && !['zigbee', 'zwave', 'thread', 'bt'].some(has)) h.push({ t: 'Ohne Funkmodul lassen sich nur Geräte einbinden, die über WLAN oder Netzwerkkabel laufen.' });
  if ((has('plan3d') || has('ort3d')) && !state.qty.dash) h.push({ t: 'Das 3D-Modell ersetzt kein Dashboard für Details wie Heizung oder Energie. Beides zusammen ergibt die beste Bedienung.', fix: 'Dashboard-Design dazunehmen', do: () => { state.qty.dash = 1; } });
  const wand = ['shelly', 'ipadset', 'ipadneu'].reduce((a, k) => a + (state.qty[k] || 0), 0), dash = state.qty.dash || 0;
  if (state.reached >= 4 && dash && wand > dash) h.push({ t: `Sie haben ${wand} Bildschirme für die Wand gewählt, aber erst ${dash} Dashboard${dash > 1 ? 's' : ''}.`, fix: `${wand} Dashboards daraus machen`, do: () => { state.qty.dash = wand; } });
  const p = paket();
  if (p && !paketGilt()) h.push({ t: `Ihre Auswahl enthält nicht mehr alles aus dem Paket «${p.h}». Darum gilt der Paketpreis nicht.`, fix: 'Paket wiederherstellen', do: () => { ladePaket(p.id); } });
  else if (p && warenwert() - batWert() - mehr3d(p) > p.waren + umbau(p, state.qty)) h.push({ t: 'Sie haben das Paket erweitert. Was die Einrichtung der zusätzlichen Geräte kostet, sehen Sie in der Offerte.' });
  return h;
}
function lines() {
  const out = [];
  for (const g of GROUPS) {
    if (!visible(g)) continue;
    const l = [];
    const zahl = o => { for (const u of units(o)) { const n = state.qty[u.id] || 0; if (n) l.push([n + (u.m ? ' m ' : ' × ') + u.n, n * u.p]); } };
    if (g.cam) { if (kamAn(state)) { l.push([state.cams + ' × Kamera von Reolink', state.cams * g.cam]); if (rec(state)) l.push(['Aufzeichnung', g.opts[2].p]); } }
        else if (g.one) { const o = g.opts.find(o => o.id === state[g.id]); if (o) l.push([o.n, o.m || o.t ? preis(o) : o.p, o.z]); }
    else for (const o of g.opts) if (mitZahl(g, o)) zahl(o); else if (has(o.id)) l.push(o.id === 'install' && paketGilt() ? [`${o.n} (Paket «${paket().h}»)`, ORT_AB] : [o.n, o.t || o.p]);
    if (l.length) out.push([g.title, l]);
  }
  if (paketGilt()) out.push(['Paketvorteil', [[`Paket «${paket().h}»`, -paket().spart]]]);
  if (state.speicher) out.push(['Immer dabei', [['Automatische Backups', 'inklusive']]]);
  const el = [GROUPS.some(g => needsElektro(g.id)) ? ['Fester Anschluss und Einbau', null] : 0, kamAn(state) ? ['Netzwerkkabel zu den Kameras', null] : 0, needsExtern() ? [WB_POSTEN, null] : 0].filter(Boolean);
  if (el.length) out.push(['Elektroarbeiten', el]);
  return out;
}
let fixes = [], shown = new Set();
function render(scrollTo) {
  normalize();
  const active = document.activeElement && document.activeElement.id;
  const vis = GROUPS.filter(visible);
  $('ksteps').innerHTML = vis.map((g, i) => {
    const a = avail(g), hidden = g.opts.filter(o => !a.includes(o) && o.why);
    const zahl = (u, o) => { const n = state.qty[u.id] || 0, min = u.min ? u.min(state) : 0, was = u.m ? 'einen Meter' : 'eines'; return `<button type="button" id="q-${u.id}-m" data-q="${u.id}" data-d="-1" aria-label="${u.n}: ${was} weniger"${n > min ? '' : ' disabled'}>−</button><output>${n}</output><button type="button" id="q-${u.id}-p" data-q="${u.id}" data-d="1" aria-label="${u.n}: ${was} mehr"${n >= (o.max || g.max || 6) || (u.min && !min) || !geht(u) ? ' disabled' : ''}>+</button>`; };
    const opts = a.map((o, j) => mitZahl(g, o) ? `${o.cat && (!j || a[j - 1].cat !== o.cat) ? `<h4 class="kcat">${o.cat}</h4>` : ''}<div class="kopt fig q${units(o).some(u => state.qty[u.id]) ? ' on' : ''}">${bildfeld(o, true)}<span class="kbody">${text(o)}${mehr(o)}${o.v ? o.v.map(u => `<span class="kv"><span>${u.k}<i>${chf(u.p)}${einheit(u)}${PR.pfeil(u.id)}</i></span><span class="kq">${zahl(u, o)}</span>${hinweis(u)}</span>`).join('') : `<i>${chf(o.p)}${PR.pfeil(o.id)}</i><span class="kq">${zahl(o, o)}<em>Stück</em></span>`}</span></div>` : `<label class="kopt${g.one ? '' : ' multi'}${o.art || PR.hat(o.id) ? ' fig' : ''}"><input type="${g.one ? 'radio' : 'checkbox'}" name="k-${g.id}" id="k-${o.id}" value="${o.id}"${(g.one ? state[g.id] === o.id : has(o.id)) ? ' checked' : ''}>${bildfeld(o)}<span class="kbody">${text(o)}${mehr(o)}<i>${o.id === 'install' && paketGilt() ? 'im Paketpreis enthalten' : preis(o)}</i></span></label>`).join('');
    const cams = g.cam && kamAn(state) ? `<div class="kstep"><button type="button" id="kminus" aria-label="Eine Kamera weniger"${state.cams <= 1 ? ' disabled' : ''}>−</button><output id="kcount">${state.cams}</output><button type="button" id="kplus" aria-label="Eine Kamera mehr"${state.cams >= camMax() ? ' disabled' : ''}>+</button><span>Kameras von Reolink, je CHF ${g.cam}</span></div>` : '';
    const note = [g.note ? g.note(state) : '', ...hidden.map(o => 'Nicht verfügbar – ' + o.why)].filter(Boolean).map(t => `<p class="kinfo">${t}</p>`).join('');
    const step = { funk: 1, wand: 2, geraete: 3, extras: 4 }[g.id];
    const next = step && state.reached < step ? `<button class="btn" type="button" data-next="${step}">Weiter</button>` : '';
    return `<div class="kblock${shown.has(g.id) ? '' : ' kin'}" id="kb-${g.id}"><h3><span>Schritt ${i + 1}</span>${g.title}</h3><p class="kt">${g.text}</p><div class="kopts">${opts}</div>${cams}${note}${next}</div>`;
  }).join('');
  const fresh = vis.filter(g => !shown.has(g.id)).map(g => g.id);
  shown = new Set(vis.map(g => g.id));
  let sum = 0;
  $('kitems').innerHTML = lines().map(([t, l]) => `<li class="g">${t}</li>` + l.map(([n, p]) => { const text = typeof p === 'string'; if (!text) sum += p; return `<li><span>${n}</span><span>${text ? p : chf(p)}</span></li>`; }).join('')).join('') || '<li><span>Noch nichts ausgewählt</span><span></span></li>';
  $('ktotal').textContent = 'CHF ' + sum.toLocaleString('de-CH');
  const abo = state.betreuung === 'abo' && ABO && visible(group('betreuung'));
  $('kabo').hidden = !abo; $('kabo').innerHTML = abo ? `dazu CHF ${ABO} pro Monat im Abo${ABO_DAUER ? `<small>${ABO_DAUER}</small>` : ''}` : '';   // nur Zahlen aus der Seite, darum innerHTML
  $('kwort').textContent = paketGilt() && warenwert() === paket().waren + umbau(paket(), state.qty) ? 'Paketpreis' : 'Richtpreis';
  const ort = has('install') && visible(group('service')) && !paketGilt();
  $('kort').hidden = !ort; $('kort').innerHTML = ort ? `dazu Einrichtung vor Ort<small>${ORT}, genauer Preis in der Offerte</small>` : '';
  fixes = hints();
  $('khints').innerHTML = fixes.map((h, i) => `<div class="khint">${h.t}${h.fix ? `<button type="button" class="kfix" data-fix="${i}">${h.fix}</button>` : ''}</div>`).join('');
  $('ksend').disabled = !state.speicher;
  if (active && $(active)) $(active).focus({ preventScroll: true });
  if (scrollTo && fresh.length && shown.size > 1) $('kb-' + fresh[0]).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });   // oben anfangen: Schritt 7 ist viel höher als der Bildschirm
}
function summary() {
  let sum = 0;
  const t = lines().map(([g, l]) => g + ': ' + l.map(([n, p, z]) => { if (typeof p === 'string') return `${n} (${p}${z ? ', ' + z : ''})`; sum += p; return p === null ? n + ' (nach Aufwand)' : p < 0 ? `${n} (${chf(p)})` : n; }).join(', ')).join('\n');
  return (paketGilt() ? `Paket «${paket().h}» (Festpreis ${chf(paket().preis + umbau(paket(), state.qty))} mit Einrichtung)\n` : '') + t + '\nRichtpreis laut Konfigurator: CHF ' + sum.toLocaleString('de-CH');
}
const maxVon = id => { const [g, o] = zaehlbar.find(([, o]) => units(o).some(u => u.id === id)); return o.max || g.max || 6; };
$('ksteps').addEventListener('change', e => {
  const g = GROUPS.find(x => 'k-' + x.id === e.target.name), id = e.target.value; if (!g) return;
  if (g.one) state[g.id] = id;
  else if (e.target.checked) { const o = g.opts.find(o => o.id === id); state.picks = state.picks.filter(p => p !== o.not); state.picks.push(id); }
  else state.picks = state.picks.filter(p => p !== id);
  render(true);
});
$('ksteps').addEventListener('click', e => {
  const i = e.target.closest('[data-info]'); if (i) { e.preventDefault(); info(i.dataset.info); return; }
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'kminus') state.cams--; else if (b.id === 'kplus') state.cams++;
  else if (b.dataset.q) state.qty[b.dataset.q] = Math.min(maxVon(b.dataset.q), Math.max(0, (state.qty[b.dataset.q] || 0) + +b.dataset.d));
  else if (b.dataset.next) state.reached = +b.dataset.next; else return;
  render(!!b.dataset.next);
});
$('khints').addEventListener('click', e => { const i = e.target.dataset.fix; if (i !== undefined && fixes[i]) { fixes[i].do(); render(); } });
$('kreset').addEventListener('click', () => { state = JSON.parse(JSON.stringify(START)); shown = new Set(); render(); root.scrollIntoView(); });
$('ksend').addEventListener('click', uebernehmen);
function uebernehmen() {
  konfigText = summary(); anfrageText();
  const w8 = $('w8'); if (w8 && state.betreuung) w8.checked = state.betreuung === 'abo';   // Wahl im Konfigurator gilt auch im Formular
  zumFormular();
}
/* Konfigurator und Einzelauswahl landen zusammen im Anfrageformular. */
function anfrageText() {
  window.sceneoKonfigText = [einzelText, konfigText].filter(Boolean).join('\n\n');
  const f = $('f'); if (f) f.dispatchEvent(new Event('input'));
}
/* ---------- «Beispielhaus ausprobieren» auf der Karte «3D-Modell Ihres Hauses» ----------
   Das Haus aus dem Abschnitt «Steuern Sie ein Haus» zieht in ein Fenster über der Seite und beim Schliessen zurück an seinen Platz.
   So gibt es das Modell nur einmal (einmal laden, ein WebGL-Kontext), und wer es ausprobiert, bleibt bei seiner Auswahl.
   Ein Eintrag im Verlauf sorgt dafür, dass «Zurück» am Handy das Fenster schliesst und nicht die Seite verlässt. */
let probeD = null;
function probe(von) {
  const haus = $('haus3d'), W = document.documentElement;
  if (!haus || !haus.lade || !window.HTMLDialogElement) { location.hash = 'dashboard'; return; }   // ohne Fenster: zum Abschnitt springen
  if (!probeD) {
    const d = probeD = document.createElement('dialog'), platz = haus.parentNode; d.className = 'probe'; d.setAttribute('aria-labelledby', 'probe-h');
    d.innerHTML = '<div class="probe-kopf"><b id="probe-h">Beispielhaus<span> zum Ausprobieren</span></b><button type="button" class="probe-zu" data-zu>Schliessen</button></div><p class="probe-stand" role="status"></p>';
    document.body.append(d);
    const unser = () => !!(history.state && history.state.probe);   // steht der Verlauf auf unserem Eintrag?
    let unten = null, zurueck = false; d.addEventListener('pointerdown', e => { unten = e.target; });   // wer das Haus dreht und neben dem Fenster loslässt, schliesst es nicht
    d.addEventListener('click', e => { if ((e.target === d && unten === d) || e.target.closest('[data-zu]')) d.close(); });
    d.addEventListener('wheel', e => e.stopPropagation(), { passive: true });   // sonst schubst start.js die Seite hinter dem Fenster zum Dashboard
    d.addEventListener('close', () => {
      if (d.open) return;   // schon wieder geöffnet
      platz.append(haus); platz.style.minHeight = ''; W.classList.remove('probe-offen');
      if (unser()) { zurueck = true; history.back(); }   // unseren Eintrag im Verlauf wieder wegnehmen
      const r = d.von && d.von.getBoundingClientRect(); if (r && (r.bottom < 0 || r.top > innerHeight)) d.von.scrollIntoView({ block: 'center', behavior: 'instant' });   // Handy gedreht, solange das Fenster offen war: zurück zur Karte
      dispatchEvent(new Event('scroll'));   // Navigation richtet sich wieder nach der Seite
    });
    addEventListener('popstate', () => {
      if (!unser()) setTimeout(() => { if (!unser()) history.scrollRestoration = 'auto'; }, 400);   // wieder wie gewohnt. Nicht sofort: Chrome liest die Einstellung erst nach diesem Ereignis
      if (zurueck) zurueck = false; else if (d.open) d.close();
    });
    /* Erst der Eintrag im Verlauf, dann das Fenster: So zeigt Safari beim Zurückwischen die Seite ohne Fenster.
       «manual»: Beim Schritt zurück scrollt Chrome sonst zur Sprungmarke in der Adresse (zum Beispiel #einzeln) und zieht die Seite unter dem Fenster weg. */
    d.oeffne = () => {
      try { if (!unser()) { history.scrollRestoration = 'manual'; history.pushState({ probe: true }, ''); } } catch (e) { /* ohne Verlauf geht das Fenster trotzdem auf */ }
      platz.style.minHeight = haus.offsetHeight + 'px'; d.append(haus); W.classList.add('probe-offen'); d.showModal();
    };
  }
  if (probeD.open) return;
  const stand = probeD.querySelector('.probe-stand'); stand.textContent = haus.steuer ? '' : 'Das 3D-Modell lädt …';
  probeD.von = von; probeD.oeffne();
  if (!haus.steuer) haus.lade().then(() => { stand.textContent = haus.steuer ? '' : 'Das 3D-Modell lässt sich in diesem Browser leider nicht anzeigen.'; });
}
function zumFormular() { const k = $('kontakt'); if (k) k.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }

/* ---- Einzelaufträge (#einzeln): einzelne Sachen wählen, ohne Paket und ohne Konfigurator ----
   kon = Preis und Name aus dem Konfigurator, liste = Preis aus der Liste «Einzeln» in index.html (data-einzel).
   mont = braucht das Einbinden (BIND): Es kostet nur einmal pro Auftrag, egal wie viele Sensoren und Geräte gewählt sind (Dominic, 1.1.2027), ger = Gerät, das man auch ohne Einbinden kaufen kann, arbeit = Arbeit vor Ort, da gehört das Einbinden immer dazu, kauf = direkt an der Kasse erhältlich (klaeren: true = zuerst abklären, nur auf Anfrage), ab = «ab»-Preis, eins = nur einmal wählbar, statt = schliesst den anderen Eintrag aus. */
const einzelBox = $('einzeln-wahl');
if (einzelBox) {
  const liste = k => +document.querySelector(`[data-einzel="${k}"]`).dataset.preis;
  const kon = id => GROUPS.flatMap(g => g.opts).find(o => o.id === id), BIND = liste('einbinden'), KM = liste('anfahrt'), VERSAND = liste('versand');
  /* Alle Geräte des Konfigurators erscheinen hier von selbst, mit Preis und Ausführungen. KURZ = kürzerer Text (sonst der erste Satz von dort),
     braucht() = nötiges Funkmodul, elektro = Einbau nach Aufwand. Im Preis inbegriffen ist das Einbinden nur bei der Steuerung einer bestehenden Wallbox. */
  const KURZ = { motion: 'Schaltet das Licht, wenn jemand kommt.', door: 'Meldet offene Fenster und Türen.', temp: 'Zeigt das Raumklima.', water: 'Alarm aufs Handy, wenn Wasser austritt.', smoke: 'Alarm im Raum und auf dem Handy.', luft: 'Misst die Raumluft und erinnert ans Lüften.',
    schloss: 'Von Nuki oder Yale. Öffnet per Handy, der Schlüssel funktioniert weiterhin. Ob Ihre Tür passt, klären wir vorab.', klingel: 'Zeigt auf dem Handy, wer vor der Tür steht.', garage: 'Öffnet und schliesst das Tor per Handy, für Ihren bestehenden Torantrieb.', storen: 'Für Storen mit Motor, ein Modul pro Motor.',
    trv: 'Ersetzt den Drehknopf am Heizkörper und heizt nach Zeitplan.', fbh: 'Ersetzt den Raumthermostat an der Wand, einer pro Raum. Ob Ihre Heizung passt, klären wir vorab.',
    e27: 'Von Philips Hue, grosses Schraubgewinde.', e14: 'Von Philips Hue, kleines Schraubgewinde.', gu10: 'Von Philips Hue, zwei dicke Stifte (230 V).', gu53: 'Von Philips Hue, zwei dünne Stifte (12 V).', cob: `Durchgehende Lichtlinie ohne Punkte. <b>Jeder Streifen braucht zusätzlich ein Netzteil und eine Steuerung: zusammen ${chf(COB_SET)} pro Streifen bis 5 Meter.</b> Weiss läuft über Zigbee, Farbe über WLAN.`,
    taster: 'Zum Aufkleben, mit Batterie und ohne Kabel.', dimmer: 'Schaltet und dimmt Ihre smarten Lampen.', shelly: 'Kleines Touch-Display, das fest in der Wand sitzt.', ipadset: 'Wandhalterung, Netzteil und Kabel. Preis ohne Tablet.', ipadneu: 'iPad, Wandhalterung, Netzteil und Kabel.',
    plug: 'Schaltet Geräte und misst ihren Verbrauch.', aktor: 'Macht den bestehenden Lichtschalter smart.', zaehler: 'Misst im Sicherungskasten den Verbrauch des ganzen Hauses.', wallbox: 'Für Ihre bestehende Ladestation. Einbinden ist inklusive.', wbgemini: 'Neue Ladestation mit Steckdose, auf 11 kW eingestellt. Ladekabel separat.', wbpro: 'Neue Ladestation mit festem Kabel (6 m), auf 11 kW eingestellt.', ladekabel: 'Für Ladestationen mit Steckdose Typ 2. Viele Autos haben schon eines dabei.', akkuaa: 'Direkt am USB-C-Kabel aufladen, zum Beispiel für Heizkörperthermostate. Die Batterieanzeige warnt damit oft erst spät. Alte Batterien nehmen wir gratis zurück.', cr2450: 'Für unseren Bewegungsmelder (braucht zwei Stück). Alte Batterien nehmen wir gratis zurück.', cr2032: 'Für unseren Temperatur- und Feuchtesensor. Alte Batterien nehmen wir gratis zurück.',
    laut: 'Von Sonos, für Spotify, Apple Music und Radio.', lsamp: 'Macht gewöhnliche Boxen smart.' };
  const braucht = o => { if (!o.ok) return ''; const alt = state.picks, f = ['zigbee', 'thread'].find(k => { state.picks = [k]; return o.ok(state); }); state.picks = alt; return f || ''; };
  const geraet = o => {
    const x = { d: (KURZ[o.id] || o.d.split('. ')[0] + '.') + (o.elektro ? ' Einbau nach Aufwand.' : o.extern ? ' Anschluss durch einen Elektrofachbetrieb mit Installationsbewilligung, nach Aufwand.' : ''), mont: !o.bat && !['wallbox', 'ladekabel'].includes(o.id), ger: !o.bat && !['wallbox', 'ladekabel'].includes(o.id), arbeit: o.id === 'wallbox', kauf: !o.extern && !o.klaeren && o.id !== 'wallbox', bat: o.bat, funk: braucht(o), elektro: o.elektro, extern: o.extern, max: o.max };
    return o.v ? { id: o.id, n: o.n, d: x.d, v: o.v.filter(u => !u.min).map(u => ({ ...x, funk: u.ok ? braucht(u) : x.funk, id: u.id, n: u.n, k: u.k, p: u.p, m: u.m, h: u.h })) } : { ...x, id: o.id, n: o.n, p: o.p };
  };
  const cat = (...c) => group('geraete').opts.filter(o => c.includes(o.cat)).map(geraet);
  const KAM = group('kam'), COBSET = group('geraete').opts.find(o => o.id === 'cob').v.find(u => u.min);
  const GERAETE = [
    ['Sensoren', cat('Sensoren')],
    ['Kameras, Türen und Storen', [
      { id: 'kam', n: 'Kamera für draussen', d: 'Von Reolink, scharfes Bild bei Tag und Nacht. Jede Kamera braucht ein Netzwerkkabel. Das Verlegen rechnen wir nach Aufwand ab.', p: KAM.cam, mont: true, ger: true, kauf: true, max: 8 },
      { id: 'rec', n: 'Aufzeichnung für die Kameras', d: 'Speichert, wenn eine Person im Bild ist, und meldet es aufs Handy. Braucht einen Raspberry Pi 5 mit 8 GB (bis 2 Kameras) oder einen Mini-PC (bis 6 Kameras).', p: KAM.opts.find(o => o.id === 'rec').p, eins: true, arbeit: true },
      ...cat('Storen, Türen und Tore')]],
    ['Heizung', cat('Heizung')],
    ['Licht', cat('Licht')],
    ['Taster und Wandpanels', [...cat('Bedienen'), ...group('wand').opts.map(geraet)]],
    ['Schalten und Strom messen', cat('Schalten und Strom messen')],
    ['Elektroauto laden', cat('Elektroauto laden')],
    ['Musik', cat('Musik')],
    ['Batterien', cat('Batterien')],
  ];
  const EINZELN = [
    { h: 'Sensoren und Geräte', p: `Kaufen Sie einzelne Geräte und entscheiden Sie selbst, ob wir sie einbinden. Das Einbinden kostet ${chf(BIND)}, und zwar <b>nur einmal</b>, egal wie viele Geräte Sie wählen. Dazu kommt die Anfahrt: ${chf(KM)} pro Kilometer. Tippen Sie auf ein Gerät, um mehr zu erfahren.`, bild: 'bilder/sensoren.webp', gruppen: GERAETE },
    { h: '3D-Modell Ihres Hauses', p: 'Ihr Haus zum Drehen und Antippen: Licht und Geräte direkt im Modell steuern.', bild: 'bilder/energie-klein.webp', voll: true, probe: !!$('haus3d'), l: [
      { id: 'plan3d', n: '3D-Modell nach Plan', d: 'Sie schicken uns Bilder und Pläne.', p: kon('plan3d').p, eins: true, statt: 'ort3d' },
      { id: 'ort3d', n: '3D-Modell vor Ort', d: 'Wir kommen vorbei und machen Fotos.', p: kon('ort3d').p, eins: true, statt: 'plan3d' } ] },
    { h: 'Dashboards und Automationen', p: 'Für Ihr bestehendes Home Assistant, abgestimmt auf Ihren Alltag.', bild: 'bilder/panel.webp', l: [
      { id: 'dash', n: 'Neues Dashboard', d: 'Pro Handy, Tablet oder Wandpanel.', p: liste('dashboard') },
      { id: 'auto', n: 'Neue Automation', d: 'Zum Beispiel für Licht, Heizung oder Storen.', p: liste('automation') },
      { id: 'fern', n: kon('fern').n, d: 'Verschlüsselter Zugang vom Handy aus.', p: kon('fern').p, eins: true } ] },
    { h: 'Einbinden und nachrüsten', p: 'Was Sie schon haben, kommt in Ihr Smart Home.', bild: 'bilder/zentrale.webp', l: [
      { id: 'bind', n: 'Eigene Geräte einbinden', d: 'Zum Beispiel Sensoren oder Lampen, die Sie schon haben.', p: 0, mont: true, arbeit: true, kurz: 'Eigenes Gerät', t: `${chf(BIND)} <small>nur einmal, auch bei mehreren Geräten</small>` },
      { id: 'smart', n: 'Bestehendes Gerät smart machen', d: 'Zum Beispiel Lichtschalter, Storen oder Garagentor. Material kommt dazu.', p: liste('smart'), ab: true },
      { id: 'heizung', n: kon('heizung').n, d: 'Heizung oder Wärmepumpe mit Netzwerkanschluss oder WLAN.', p: kon('heizung').p, eins: true },
      { id: 'energie', n: 'Solaranlage und Energie-Übersicht', d: 'Wechselrichter mit Netzwerkanschluss oder WLAN.', p: kon('energie').p, eins: true } ] },
  ];
  const alle = EINZELN.flatMap(k => k.l || k.gruppen.flatMap(([, l]) => l)).flatMap(x => x.v || [x]), wahl = {}, MAX = 30;
  const gewaehlt = () => alle.filter(x => wahl[x.id]), FUNK = { zigbee: 'Zigbee-Funkmodul', thread: 'Funkmodul für Thread und Matter' };
  const funk = () => Object.keys(FUNK).filter(f => gewaehlt().some(x => x.funk === f));
  const nurBat = () => gewaehlt().length > 0 && gewaehlt().every(x => x.bat);   // Batterien allein brauchen keine Zentrale
  let ha = '', uebergeben = false;
  /* Einbinden (Dominic, 2.1.2027): einmal BIND plus Anfahrt, KM pro Kilometer für den Hinweg. Ohne Einbinden schicken wir die Ware per Post, VERSAND einmal pro Auftrag.
     weg = Antwort von /api/anfahrt (worker/index.js): km, ort (erkannte Adresse), geschaetzt. */
  let binden = true, weg = null, wegFuer = '', kasseOffen = null;
  const arbeit = () => gewaehlt().some(x => x.arbeit), geraete = () => gewaehlt().some(x => x.ger);
  const wirBinden = () => arbeit() || (geraete() && binden), nurKauf = () => geraete() && !wirBinden();
  const perPost = () => !wirBinden() && gewaehlt().some(x => x.ger || x.bat || x.id === 'ladekabel');
  const geld = x => x.t || (x.ab ? 'ab ' : '') + chf(x.p) + (x.m ? ' pro Meter' : '');
  const knopf = x => x.eins ? `<button type="button" class="ez-eins" data-d="0" aria-pressed="false" aria-label="${x.n} wählen"></button>` : `<span class="ez-zahl"><button type="button" data-d="-1" aria-label="${x.n}: ${x.m ? 'einen Meter' : 'eines'} weniger" hidden>−</button><output hidden>0</output><button type="button" data-d="1" aria-label="${x.n}: ${x.m ? 'einen Meter' : 'eines'} mehr">+</button></span>`;
  const foto = x => PR.hat(x.id) ? `<button type="button" class="ez-bild" data-info="${x.id === 'kam' ? 'live' : x.id}" aria-label="${x.n} ansehen"><img src="${PR.bild(x.id, true)}" width="540" height="360" loading="lazy" alt=""></button>` : '';
  const zeile = x => x.v ? `<li class="ez-mehr mitbild">${foto(x)}<span class="ez-t">${text(x, x.id === 'kam' ? 'live' : x.id)}</span>${x.v.map(u => `<div data-ez="${u.id}"${u.h ? ' class="mith"' : ''}><span class="ez-t">${u.k}<i>${geld(u)}${PR.pfeil(u.id)}</i></span>${knopf(u)}${u.h ? `<small class="ez-h">${u.h}</small>` : ''}</div>`).join('')}</li>` : `<li data-ez="${x.id}"${PR.hat(x.id) ? ' class="mitbild"' : ''}>${foto(x)}<span class="ez-t">${text(x, x.id === 'kam' ? 'live' : x.id)}<i>${geld(x)}${PR.pfeil(x.id)}</i></span>${knopf(x)}</li>`;
  einzelBox.innerHTML = `<div class="ez-wahl"><div class="ez-karten">${EINZELN.map((k, i) => `<article class="ez-karte${k.gruppen ? ' breit' : ''} zeig" style="--i:${i}"><img${k.voll ? ' class="voll"' : ''}${k.probe ? ' data-probe' : ''} src="${k.bild}" width="1000" height="750" loading="lazy" alt=""><div><h3>${k.h}</h3><p>${k.p}</p>${k.probe ? '<button type="button" class="btn ez-probe" data-probe>Beispielhaus ausprobieren</button>' : ''}</div>${k.gruppen ? `<div class="ez-gruppen">${k.gruppen.map(([t, l], j) => `<details${j ? '' : ' open'}><summary><span>${t}<em></em></span></summary><ul>${l.map(zeile).join('')}</ul></details>`).join('')}</div>` : `<ul>${k.l.map(zeile).join('')}</ul>`}</article>`).join('')}</div>
   <div class="ez-leiste" hidden><span><b id="ez-n"></b><span id="ez-s"></span></span><a class="btn" href="#ez-summe">Zur Anfrage</a></div></div>
   <div class="ez-summe" id="ez-summe"><div><h3>Haben Sie schon Home Assistant?</h3><p>Home Assistant ist das Programm, das alles verbindet. Es läuft auf einer kleinen Zentrale bei Ihnen zu Hause.</p><div class="ez-ha" role="radiogroup" aria-label="Haben Sie schon Home Assistant?">${[['ja', 'Ja'], ['nein', 'Nein'], ['offen', 'Weiss nicht']].map(([v, t]) => `<label><input type="radio" name="ez-ha" value="${v}"><span>${t}</span></label>`).join('')}</div><p class="ez-hinweis" id="ez-hinweis" aria-live="polite"></p>
   <div class="ez-binden" id="ez-binden"><h3 id="ez-bh">Sollen wir die Geräte einbinden?</h3><p id="ez-bt"></p><div class="ez-ha" id="ez-bwahl" role="radiogroup" aria-labelledby="ez-bh"><label><input type="radio" name="ez-binden" value="ja" checked><span>Ja, einbinden</span></label><label><input type="radio" name="ez-binden" value="nein"><span>Nein, nur kaufen</span></label></div>
   <form class="ez-weg" id="ez-weg" novalidate><p>Geben Sie Ihre Adresse ein, dann rechnen wir die Anfahrt gleich aus.</p><div class="felder"><div><label class="f" for="ez-str">Strasse und Nummer</label><input class="t" id="ez-str" autocomplete="address-line1" maxlength="80"></div><div><label class="f" for="ez-plz">PLZ und Ort</label><input class="t" id="ez-plz" autocomplete="postal-code" maxlength="60"></div></div><button class="btn plain" type="submit">Anfahrt berechnen</button><p id="ez-wegtext" role="status"></p><p class="ez-quelle">Die Adresse geht zum Berechnen an swisstopo, der ungefähre Standort an den Routendienst von FOSSGIS. <a href="datenschutz.html#anfahrt">Datenschutz</a>. Strassendaten: © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap</a>, <a href="https://www.openstreetmap.org/fixthemap" rel="noopener">Kartenfehler melden</a></p></form></div></div>
   <div><h3>Ihre Auswahl</h3><ul class="kitems" id="ez-liste"></ul><div class="ktotal"><span id="ez-wort">Richtpreis</span><b id="ez-total"></b></div><p class="knote" id="ez-note">Unverbindlich, in CHF. Arbeiten an der festen 230-V-Installation übernimmt ein Elektrofachbetrieb mit Installationsbewilligung des ESTI, den wir beauftragen. Abgerechnet wird nach Aufwand.</p><p class="knote" id="ez-wb" hidden>${WB_INFO}</p><button type="button" class="btn" id="ez-senden">In die Anfrage übernehmen</button><div class="ez-kasse" id="ez-kasse" hidden><button type="button" class="btn" id="ez-kaufen">Zur Kasse</button><p class="knote" id="ez-ktext" role="status"></p></div></div></div>`;
  const posten = () => {
    const g = gewaehlt(), l = g.map(x => [(x.eins ? '' : wahl[x.id] + (x.m ? ' m ' : ' × ')) + (x.kurz || x.n), x.kurz ? 'vorhanden' : wahl[x.id] * x.p, x.ab]);
    const sets = Math.ceil((wahl.cobw || 0) / 5) + Math.ceil((wahl.cobc || 0) / 5);
    if (sets) l.push([`${sets} × ${COBSET.n}`, sets * COBSET.p]);
    const kauf = nurKauf(), nicht = kauf ? 'nicht dabei' : 'nach Aufwand';
    if (wirBinden()) {
      if (g.some(x => x.mont)) l.push(['Einbinden, einmal für alle Sensoren und Geräte', BIND]);
      l.push(weg ? [`Anfahrt, ${weg.geschaetzt ? 'rund ' : ''}${weg.km} km × ${chf(KM)}`, weg.km * KM] : ['Anfahrt', chf(KM) + ' pro km']);
    } else if (kauf) l.push(['Einbinden', 'nicht dabei']);
    if (perPost()) l.push(['Versand', VERSAND]);
    if (g.length && ha === 'nein' && !nurBat()) {
      const sp = id => group('speicher').opts.find(o => o.id === id).p;
      l.push(!wahl.rec ? ['Zentrale mit Home Assistant (Raspberry Pi 5, SD-Karte)', kon('pi5').p + sp('sd64')] : wahl.kam > 2 ? ['Zentrale mit Home Assistant (Mini-PC, SSD 512 GB)', kon('minipc').p + sp('m500')] : ['Zentrale mit Home Assistant (Raspberry Pi 5 mit 8 GB, SSD 500 GB)', kon('pi5').p + kon('r8').p + sp('p500')]);
      for (const f of funk()) l.push([FUNK[f], kon(f).p]);
      if (!kauf) l.push(['Einrichtung vor Ort', ORT]);
    }
    if (g.some(x => x.elektro)) l.push(['Fester Anschluss und Einbau', nicht]);
    if (wahl.kam) l.push(['Netzwerkkabel zu den Kameras', nicht]);
    if (g.some(x => x.extern)) l.push([WB_POSTEN, nicht]);
    return l;
  };
  const adresse = () => [$('ez-str'), $('ez-plz')].map(i => i.value.trim()).filter(Boolean).join(', ');
  const zeige = () => {
    for (const li of einzelBox.querySelectorAll('[data-ez]')) {
      const n = wahl[li.dataset.ez] || 0, eins = li.querySelector('.ez-eins'); li.classList.toggle('an', !!n);
      if (eins) { eins.setAttribute('aria-pressed', !!n); continue; }
      const [minus, plus] = li.querySelectorAll('[data-d]'), o = li.querySelector('output');
      if (!n && document.activeElement === minus) plus.focus({ preventScroll: true });
      minus.hidden = o.hidden = !n; o.textContent = n; plus.disabled = n >= (alle.find(x => x.id === li.dataset.ez).max || MAX);
    }
    for (const d of einzelBox.querySelectorAll('details')) { const n = d.querySelectorAll('.an').length; d.querySelector('em').textContent = n ? n + ' gewählt' : ''; }
    const l = posten(), sum = l.reduce((a, [, p]) => a + (typeof p === 'number' ? p : 0), 0), stueck = gewaehlt().reduce((a, x) => a + (x.m ? 1 : wahl[x.id]), 0);
    const total = (l.some(x => x[2]) ? 'ab ' : '') + geldzahl(sum);
    einzelBox.querySelector('.ez-leiste').hidden = !stueck;
    $('ez-n').textContent = stueck + ' ausgewählt'; $('ez-s').textContent = total; $('ez-total').textContent = total;
    const kauf = nurKauf(), ohne = [ha === 'nein' && stueck && !nurBat() && !kauf && 'Einrichtung', wirBinden() && !weg && 'Anfahrt'].filter(Boolean);
    const wort = 'Richtpreis' + (ohne.length ? ' ohne ' + ohne.join(' und ') : ''); $('ez-wort').textContent = wort;
    $('ez-liste').innerHTML = l.map(([n, p, ab]) => `<li><span>${n}</span><span>${typeof p === 'string' ? p : (ab ? 'ab ' : '') + chf(p)}</span></li>`).join('') || '<li><span>Noch nichts ausgewählt</span><span></span></li>';
    /* Kasse: nur ohne Einbinden und nur, wenn sie offen ist (worker/kasse.js) */
    if (perPost() && kasseOffen === null) { kasseOffen = false; fetch('/api/kasse').then(r => r.json()).then(a => { kasseOffen = a.offen === true; if (kasseOffen) zeige(); }).catch(() => { /* dann bleibt die Anfrage */ }); }
    const direkt = gewaehlt().every(x => x.kauf) && ha !== 'nein';
    $('ez-kasse').hidden = !(kasseOffen && perPost()); $('ez-kaufen').hidden = !direkt; $('ez-senden').classList.toggle('plain', !$('ez-kasse').hidden && direkt);
    const zurKasse = !$('ez-kasse').hidden && direkt; $('ez-note').hidden = zurKasse; if (zurKasse) $('ez-wort').textContent = 'Total';   // fester Preis statt Richtpreis
    $('ez-ktext').textContent = direkt ? 'Sie bezahlen sicher über Stripe, zum Beispiel mit Apple Pay oder Karte. Lieferung in der Regel in 3 bis 5 Arbeitstagen, nur in der Schweiz.' : ha === 'nein' ? 'Eine neue Zentrale stellen wir für Sie zusammen. Bitte senden Sie uns dafür eine Anfrage.' : `Direkt kaufen geht hier nicht, weil wir zuerst etwas mit Ihnen klären: ${gewaehlt().filter(x => !x.kauf).map(x => x.n).join(', ')}. Bitte senden Sie uns eine Anfrage.`;
    $('ez-senden').disabled = !stueck; $('ez-wb').hidden = !gewaehlt().some(x => x.extern);
    $('ez-binden').hidden = stueck > 0 && !geraete() && !arbeit(); $('ez-bwahl').hidden = arbeit(); $('ez-weg').hidden = stueck > 0 ? !wirBinden() : !binden;
    $('ez-bh').textContent = arbeit() ? 'Einbinden und Anfahrt' : 'Sollen wir die Geräte einbinden?';
    $('ez-bt').textContent = arbeit() ? `Ihre Auswahl enthält Arbeiten bei Ihnen zu Hause. Dazu kommt die Anfahrt: ${chf(KM)} pro Kilometer, nur für den Hinweg.`
      : binden ? `Wir kommen vorbei und verbinden alles mit Ihrem Home Assistant. Das kostet einmal ${chf(BIND)} plus ${chf(KM)} pro Kilometer Anfahrt, nur für den Hinweg.`
      : `Wir schicken Ihnen die Geräte per Post, der Versand kostet ${chf(VERSAND)} pro Auftrag. Sie verbinden sie selbst. Den festen Anschluss ans 230-V-Netz darf nur ein Betrieb mit Installationsbewilligung machen.`;
    const start = PAKETE[0];
    $('ez-hinweis').innerHTML = nurBat() ? 'Für dieses Zubehör allein braucht es keine Zentrale.' : ha === 'ja' ? 'Gut, dann braucht es keine neue Zentrale.' + (funk().length ? ` Ihre Auswahl braucht Funk. Falls er bei Ihnen noch fehlt: ${funk().map(f => `${FUNK[f]} ${chf(kon(f).p)}`).join(', ')}.` : '')
      : ha === 'nein' && kauf ? 'Ohne Zentrale laufen die Geräte nicht im Smart Home, darum ist sie in der Summe dabei. Home Assistant richten Sie selbst ein: <a href="anleitung-erste-schritte.html">Erste Schritte</a>.'
      : ha === 'nein' ? `Dann kommt einmalig eine Zentrale mit Einrichtung dazu. Den genauen Preis der Einrichtung sehen Sie in der Offerte. Oft günstiger: das <a href="#pakete">Paket «${start.h}» für ${chf(start.preis)}</a>, dort ist beides dabei.`
      : ha === 'offen' ? 'Kein Problem, das klären wir mit Ihnen, bevor etwas bestellt wird.' : '';
    einzelText = !stueck ? '' : 'Einzelauftrag:\n' + l.map(([n, p, ab]) => `- ${n} (${typeof p === 'string' ? p : (ab ? 'ab ' : '') + chf(p)})`).join('\n') + `\nHome Assistant vorhanden: ${{ ja: 'ja', nein: 'nein', offen: 'weiss nicht' }[ha] || 'keine Angabe'}${geraete() || arbeit() ? `\nEinbinden durch Eggli Sceneo: ${wirBinden() ? 'ja' : 'nein, nur Geräte kaufen'}` : ''}${wirBinden() && adresse() ? `\nAdresse: ${adresse()}` : ''}\n${wort}: ${total}`;
    if (uebergeben) anfrageText();   // spätere Änderungen gelten auch im Formular
  };
  einzelBox.addEventListener('click', e => {
    const b = e.target.closest('button'), li = e.target.closest('[data-ez]'), i = e.target.closest('[data-info]');
    const pr = e.target.closest('[data-probe]'); if (pr) { probe(pr); return; }
    if (i) { info(i.dataset.info); return; }
    if (b && b.id === 'ez-senden') { uebergeben = true; const w = $('w7'); if (w) w.checked = true; const ort = $('ort'); if (ort && !ort.value && wirBinden()) ort.value = $('ez-plz').value.trim(); anfrageText(); zumFormular(); return; }
    if (!b || !li) return;
    const x = alle.find(y => y.id === li.dataset.ez), n = wahl[x.id] || 0;
    wahl[x.id] = x.eins ? +!n : Math.min(x.max || MAX, Math.max(0, n + +b.dataset.d));
    if (x.statt && wahl[x.id]) wahl[x.statt] = 0;
    if (x.id === 'rec' && wahl.rec && !wahl.kam) wahl.kam = 1;   // Aufzeichnung gibt es nur mit Kamera
    if (x.id === 'kam' && !wahl.kam) wahl.rec = 0;
    if (wahl.rec) wahl.kam = Math.min(wahl.kam, 6);   // mehr schafft der Mini-PC mit Aufzeichnung nicht
    zeige();
  });
  einzelBox.addEventListener('change', e => {
    if (e.target.name === 'ez-ha') { ha = e.target.value; zeige(); }
    if (e.target.name === 'ez-binden') { binden = e.target.value === 'ja'; zeige(); }
    if (['ez-str', 'ez-plz'].includes(e.target.id) && $('ez-str').value.trim() && /\b\d{4}\b/.test($('ez-plz').value)) rechneWeg();   // beide Felder ausgefüllt: gleich rechnen
  });
  async function kaufen() {
    const k = $('ez-kaufen'), waren = Object.fromEntries(gewaehlt().map(x => [x.id, wahl[x.id]])), summe = gewaehlt().reduce((a, x) => a + wahl[x.id] * x.p, VERSAND);
    k.disabled = true; $('ez-ktext').textContent = 'Die Kasse wird geöffnet …';
    let a = {};
    try { a = await (await fetch('/api/kasse', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ waren, summe }) })).json(); } catch (e) { /* Meldung unten */ }
    k.disabled = false;
    if (a.url) { try { sessionStorage.setItem('kasse', JSON.stringify(wahl)); } catch (e) { /* dann ist die Auswahl nach dem Abbrechen leer */ } location.href = a.url; return; }
    $('ez-ktext').textContent = a.fehler === 'preise' ? 'Die Preise haben sich geändert. Bitte laden Sie die Seite neu.' : 'Die Kasse lässt sich gerade nicht öffnen. Bitte versuchen Sie es später nochmals oder senden Sie uns eine Anfrage.';
  }
  $('ez-kaufen').addEventListener('click', kaufen);
  if (new URLSearchParams(location.search).get('kasse') === 'zurueck') {   // an der Kasse abgebrochen: Auswahl wieder herstellen
    try { const alt = JSON.parse(sessionStorage.getItem('kasse')) || {}; for (const x of alle) if (x.kauf && alt[x.id] > 0) { wahl[x.id] = Math.min(+alt[x.id], x.max || MAX); binden = false; } } catch (e) { /* leer anfangen */ }
    if (!binden) einzelBox.querySelector('[name="ez-binden"][value="nein"]').checked = true;
  }
  const wegText = t => { $('ez-wegtext').textContent = t; };
  async function rechneWeg() {
    const str = $('ez-str').value.trim(), plz = $('ez-plz').value.trim(), fuer = str + '|' + plz;
    if (fuer === wegFuer) return;   // läuft schon oder ist schon gerechnet
    if (!/\b\d{4}\b/.test(plz)) { wegText('Bitte geben Sie Ihre Postleitzahl ein.'); $('ez-plz').focus(); return; }
    wegFuer = fuer; weg = null; wegText('Die Anfahrt wird berechnet …');
    let a = null;
    try { const r = await fetch('/api/anfahrt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ strasse: str, plz }) }); a = r.ok || r.status === 404 ? await r.json() : null; } catch (e) { /* Meldung unten */ }
    if (wegFuer !== fuer) return;   // inzwischen steht eine andere Adresse da
    if (a && a.km >= 0) { weg = a; wegText(`${a.ort}: ${a.geschaetzt ? 'geschätzt ' : ''}${a.km} km, Anfahrt ${a.km ? chf(a.km * KM) : 'gratis'}.`); }
    else { wegFuer = ''; wegText(a && a.fehler === 'adresse' ? 'Diese Adresse finden wir nicht. Bitte prüfen Sie Strasse und Postleitzahl.' : `Das Berechnen klappt gerade nicht. Sie können trotzdem anfragen, die Anfahrt (${chf(KM)} pro km) steht dann in der Offerte.`); }
    zeige();
  }
  $('ez-weg').addEventListener('submit', e => { e.preventDefault(); rechneWeg(); });
  $('ez-weg').addEventListener('input', () => { wegFuer = ''; wegText(''); weg = null; zeige(); });
  zeige();
}
render();
})();
