/* Sceneo: 3D-Angebot und Konfigurator.
   Alle Texte, Optionen und Preise stehen hier oben. Die Preise (p) sind Beispiele in CHF und müssen ersetzt werden. */
(() => {
const TIERS = [
  { k: 'Für jedes Zuhause', h: 'Dashboard-Design', p: 'Eine übersichtliche Oberfläche für Handy, Tablet oder Wandpanel, abgestimmt auf Ihre Räume und Geräte.', l: ['Licht, Heizung, Energie und Kameras auf einen Blick', 'Lässt sich aus der Ferne umsetzen'] },
  { k: 'Ohne Besuch', h: '3D-Modell nach Plan', p: 'Ihr Haus als drehbares Modell zum Antippen. Wir bauen es nach Grundriss oder Handskizze.', l: ['Räume, Stockwerke und Lampen an der richtigen Stelle', 'Licht direkt im Modell schalten'] },
  { k: 'Mit Besuch und Fotos', h: '3D-Modell vor Ort', p: 'Wir kommen vorbei, schauen uns das Haus an und machen Fotos. Das Modell richtet sich nach den echten Gegebenheiten.', l: ['Fassade, Dach und Umgebung nach Ihrem Haus', 'Einrichtung und Leuchten nach Ihren Räumen'] },
];
/* Konfigurator: Die Schritte erscheinen nacheinander. Jede Option kann eine Bedingung "ok" haben;
   Optionen, die zur bisherigen Auswahl nicht passen, werden ausgeblendet ("why" erklärt, warum). */
const isGreen = s => s.zentrale === 'green', isPi = s => s.zentrale === 'pi5', isMini = s => s.zentrale === 'minipc', rec = s => s.kam === 'rec';
/* Eigene Illustrationen (keine Herstellerfotos). Farben kommen aus sceneo-extra.css (.ka bis .ks). */
const svg = b => `<svg class="kart" viewBox="0 0 160 100" aria-hidden="true">${b}</svg>`;
const ART = {
  pi: svg('<rect class="kd" x="26" y="34" width="108" height="50" rx="10"/><rect class="ka" x="22" y="22" width="116" height="44" rx="12"/><rect class="kg" x="34" y="62" width="60" height="8" rx="2"/><circle class="kb" cx="104" cy="44" r="15"/><path class="ks" d="M104 44c-2-9 6-12 9-8M104 44c9-2 12 6 8 9M104 44c2 9-6 12-9 8M104 44c-9 2-12-6-8-9"/><path class="ks" d="M36 34h34M36 44h34M36 54h22"/><rect class="kd" x="124" y="68" width="12" height="9" rx="1.5"/><rect class="kd" x="108" y="68" width="12" height="9" rx="1.5"/>'),
  green: svg('<rect class="kb" x="34" y="72" width="92" height="12" rx="3"/><path class="ks" d="M42 78h76" stroke-dasharray="2 5"/><rect class="kg" x="38" y="30" width="84" height="44" rx="4"/><rect class="kl" x="34" y="20" width="92" height="56" rx="10"/><g class="kc"><circle cx="64" cy="38" r="2.4"/><circle cx="76" cy="38" r="2.4"/><circle cx="88" cy="38" r="2.4"/><circle cx="100" cy="38" r="2.4"/><circle cx="64" cy="48" r="2.4"/><circle cx="76" cy="48" r="2.4"/><circle cx="88" cy="48" r="2.4"/><circle cx="100" cy="48" r="2.4"/><circle cx="64" cy="58" r="2.4"/><circle cx="76" cy="58" r="2.4"/><circle cx="88" cy="58" r="2.4"/><circle cx="100" cy="58" r="2.4"/></g>'),
  mini: svg('<rect class="kd" x="30" y="78" width="14" height="6" rx="2"/><rect class="kd" x="116" y="78" width="14" height="6" rx="2"/><rect class="kb" x="18" y="30" width="124" height="50" rx="8"/><rect class="ka" x="18" y="30" width="124" height="14" rx="7"/><circle class="kc" cx="124" cy="60" r="6"/><rect class="kd" x="32" y="54" width="16" height="7" rx="1.5"/><rect class="kd" x="54" y="54" width="16" height="7" rx="1.5"/><path class="ks" d="M32 70h54"  stroke-dasharray="3 5"/>'),
  cam: svg('<ellipse class="kd" cx="80" cy="26" rx="52" ry="12"/><path class="kw" d="M34 28a46 46 0 0 0 92 0z"/><circle class="kb" cx="80" cy="48" r="24"/><circle class="ka" cx="80" cy="48" r="14"/><circle class="kc" cx="80" cy="48" r="6"/><circle class="kd" cx="60" cy="40" r="3"/><circle class="kd" cx="100" cy="40" r="3"/>'),
  zigbee: svg('<rect class="kb" x="118" y="8" width="8" height="62" rx="4"/><rect class="kd" x="22" y="66" width="26" height="16" rx="2"/><rect class="ka" x="44" y="60" width="86" height="28" rx="8"/><circle class="kc" cx="62" cy="74" r="4"/><path class="ks" d="M96 30a22 22 0 0 0 0 30M84 22a36 36 0 0 0 0 46"/>'),
  zwave: svg('<rect class="kd" x="26" y="42" width="26" height="16" rx="2"/><rect class="ka" x="48" y="36" width="64" height="28" rx="8"/><circle class="kc" cx="64" cy="50" r="4"/><path class="ks" d="M122 38a16 16 0 0 1 0 24M132 28a30 30 0 0 1 0 44"/>'),
  thread: svg('<rect class="kd" x="20" y="44" width="22" height="14" rx="2"/><rect class="ka" x="38" y="38" width="44" height="26" rx="8"/><path class="ks" d="M104 26 132 50 104 76 104 26M82 51h20"/><circle class="kc" cx="104" cy="26" r="7"/><circle class="kc" cx="132" cy="50" r="7"/><circle class="kc" cx="104" cy="76" r="7"/>'),
  nocam: svg('<g opacity=".4"><ellipse class="kd" cx="80" cy="24" rx="50" ry="11"/><path class="kw" d="M36 26a44 44 0 0 0 88 0z"/><circle class="kb" cx="80" cy="46" r="23"/><circle class="ka" cx="80" cy="46" r="13"/><circle class="kc" cx="80" cy="46" r="5.5"/></g><path class="ks" d="M38 86 122 8"/>'),
  live: svg('<ellipse class="kd" cx="80" cy="24" rx="50" ry="11"/><path class="kw" d="M36 26a44 44 0 0 0 88 0z"/><circle class="kb" cx="80" cy="46" r="23"/><circle class="ka" cx="80" cy="46" r="13"/><circle class="kc" cx="80" cy="46" r="5.5"/><path class="ks" d="M128 60a12 12 0 0 1 0 22M138 52a26 26 0 0 1 0 38M32 60a12 12 0 0 0 0 22M22 52a26 26 0 0 0 0 38"/>'),
  rec: svg('<ellipse class="kd" cx="80" cy="24" rx="50" ry="11"/><path class="kw" d="M36 26a44 44 0 0 0 88 0z"/><circle class="kb" cx="80" cy="46" r="23"/><circle class="ka" cx="80" cy="46" r="13"/><circle class="kc" cx="80" cy="46" r="5.5"/><circle cx="132" cy="74" r="11" fill="#ff5a4d"/><circle cx="132" cy="74" r="16" fill="none" stroke="#ff5a4d" stroke-width="2.5" opacity=".6"/>'),
  chip: svg('<path class="ks" d="M58 14v12M72 14v12M88 14v12M102 14v12M58 74v12M72 74v12M88 74v12M102 74v12M34 36h12M34 50h12M34 64h12M114 36h12M114 50h12M114 64h12"/><rect class="ka" x="44" y="24" width="72" height="52" rx="8"/><rect class="kb" x="60" y="36" width="40" height="28" rx="4"/><circle class="kc" cx="80" cy="50" r="7"/>'),
  ram4: svg('<rect class="ka" x="20" y="30" width="120" height="34" rx="4"/><rect class="kb" x="40" y="37" width="30" height="18" rx="2"/><rect class="kb" x="90" y="37" width="30" height="18" rx="2"/><path d="M26 70h108" stroke="#e8c66a" stroke-width="7" stroke-dasharray="4 3"/>'),
  ram8: svg('<rect class="ka" x="20" y="30" width="120" height="34" rx="4"/><rect class="kb" x="28" y="37" width="22" height="18" rx="2"/><rect class="kb" x="55" y="37" width="22" height="18" rx="2"/><rect class="kb" x="83" y="37" width="22" height="18" rx="2"/><rect class="kb" x="110" y="37" width="22" height="18" rx="2"/><path d="M26 70h108" stroke="#e8c66a" stroke-width="7" stroke-dasharray="4 3"/>'),
  sd: svg('<path class="ka" d="M52 14h42l16 16v50a6 6 0 0 1-6 6H52a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6z"/><path d="M56 22v14M66 22v14M76 22v14M86 22v14" stroke="#e8c66a" stroke-width="5" stroke-linecap="round"/><rect class="kw" x="56" y="48" width="44" height="26" rx="3"/><path class="ks" d="M64 58h28M64 66h16"/>'),
  ssd: svg('<rect class="kd" x="30" y="22" width="100" height="58" rx="9"/><rect class="kb" x="40" y="32" width="80" height="38" rx="5"/><path class="ks" d="M50 44h36M50 56h22"/><circle class="kc" cx="106" cy="56" r="5"/>'),
  emmc: svg('<rect class="kg" x="28" y="20" width="104" height="62" rx="6"/><rect class="kb" x="56" y="34" width="48" height="34" rx="4"/><path class="ks" d="M66 46h28M66 56h16"/><circle class="kd" cx="38" cy="30" r="3"/><circle class="kd" cx="122" cy="30" r="3"/><circle class="kd" cx="38" cy="72" r="3"/><circle class="kd" cx="122" cy="72" r="3"/>'),
  tablet: svg('<rect class="kd" x="22" y="16" width="116" height="70" rx="9"/><rect class="kb" x="28" y="22" width="104" height="58" rx="5"/><rect class="kc" x="36" y="30" width="26" height="18" rx="3"/><rect class="ka" x="67" y="30" width="26" height="18" rx="3"/><rect class="ka" x="98" y="30" width="26" height="18" rx="3"/><rect class="ka" x="36" y="54" width="57" height="18" rx="3"/><rect class="kc" x="98" y="54" width="26" height="18" rx="3"/>'),
  mic: svg('<rect class="ka" x="66" y="10" width="28" height="48" rx="14"/><path class="ks" d="M54 42a26 26 0 0 0 52 0M80 68v16M64 86h32M72 26h16M72 36h16"/><path class="ks" d="M118 30a20 20 0 0 1 0 28M42 30a20 20 0 0 0 0 28" opacity=".6"/>'),
  phone: svg('<rect class="kd" x="56" y="8" width="48" height="84" rx="9"/><rect class="kb" x="60" y="14" width="40" height="72" rx="5"/><path class="ks" d="M70 62V46l10-9 10 9v16z"/><path class="ks" d="M116 36a22 22 0 0 1 0 28M44 36a22 22 0 0 0 0 28" opacity=".6"/>'),
  energy: svg('<circle cx="40" cy="32" r="14" fill="#ffc531"/><path d="M40 8v6M40 50v6M16 32h6M58 32h6M23 15l4 4M53 45l4 4M23 49l4-4M53 19l4-4" stroke="#ffc531" stroke-width="3.5" stroke-linecap="round"/><path class="ka" d="M70 86h66l-12-44H82z"/><path class="ks" d="M76 64h54M103 42v44" opacity=".7"/><path class="kc" d="M98 10 84 34h12l-4 18 16-26H96z"/>'),
  backup: svg('<ellipse class="ka" cx="60" cy="70" rx="34" ry="11"/><path class="ka" d="M26 46v24h68V46z"/><ellipse class="kg" cx="60" cy="46" rx="34" ry="11"/><path class="ka" d="M26 24v22h68V24z"/><ellipse class="kg" cx="60" cy="24" rx="34" ry="11"/><path class="ks" d="M112 34a20 20 0 1 1 6 30M112 20v14h14"/>'),
  usv: svg('<rect class="kd" x="132" y="38" width="10" height="24" rx="3"/><rect class="kb" x="20" y="22" width="112" height="56" rx="10" stroke="#8fa69b" stroke-width="3"/><rect class="kc" x="30" y="32" width="56" height="36" rx="4"/><path class="kb" d="M62 36 48 52h10l-4 12 14-16H58z"/>'),
  walld: svg('<rect class="kd" x="44" y="12" width="72" height="76" rx="10"/><rect class="kb" x="50" y="18" width="60" height="64" rx="6"/><rect class="kc" x="56" y="24" width="22" height="16" rx="3"/><rect class="ka" x="82" y="24" width="22" height="16" rx="3"/><rect class="ka" x="56" y="44" width="48" height="14" rx="3"/><circle class="kc" cx="66" cy="70" r="6"/><circle class="ka" cx="94" cy="70" r="6"/>'),
  mount: svg('<path class="ks" d="M30 22v56M130 22v56M30 22h14M30 78h14M130 22h-14M130 78h-14"/><rect class="kd" x="40" y="28" width="80" height="44" rx="6" opacity=".35"/><path class="ks" d="M80 72v10h30"/><rect class="kc" x="110" y="76" width="16" height="12" rx="3"/>'),
  bulb: svg('<path class="ks" d="M80 6v8M44 22l6 6M116 22l-6 6M34 48h8M118 48h8" stroke="#ffe08a"/><circle cx="80" cy="46" r="24" fill="#ffe08a"/><path d="M68 62h24v8H68z" fill="#ffe08a"/><rect class="kd" x="67" y="68" width="26" height="18" rx="4"/><path d="M67 75h26M67 81h26" stroke="#06170f" stroke-width="2"/>'),
  spot: svg('<path class="kd" d="M52 26h56l-10 44H62z"/><ellipse cx="80" cy="26" rx="28" ry="9" fill="#ffe08a"/><rect class="kd" x="64" y="70" width="8" height="16" rx="3"/><rect class="kd" x="88" y="70" width="8" height="16" rx="3"/>'),
  strip: svg('<path d="M14 62c22-44 44 44 66 0s44-44 66 0" fill="none" stroke="#1f7a55" stroke-width="16" stroke-linecap="round"/><g fill="#ffe08a"><circle cx="22" cy="50" r="4"/><circle cx="40" cy="38" r="4"/><circle cx="58" cy="52" r="4"/><circle cx="80" cy="62" r="4"/><circle cx="102" cy="48" r="4"/><circle cx="120" cy="38" r="4"/><circle cx="138" cy="50" r="4"/></g>'),
  plug: svg('<rect class="kw" x="46" y="16" width="68" height="68" rx="16"/><circle class="kb" cx="80" cy="50" r="22"/><circle class="kc" cx="68" cy="50" r="3.5"/><circle class="kc" cx="80" cy="54" r="3.5"/><circle class="kc" cx="92" cy="50" r="3.5"/><path class="ks" d="M126 30a26 26 0 0 1 0 40M136 22a40 40 0 0 1 0 56" opacity=".7"/>'),
  relay: svg('<rect class="ka" x="40" y="30" width="80" height="50" rx="9"/><g class="kd"><rect x="48" y="22" width="10" height="12" rx="2"/><rect x="62" y="22" width="10" height="12" rx="2"/><rect x="76" y="22" width="10" height="12" rx="2"/><rect x="90" y="22" width="10" height="12" rx="2"/><rect x="104" y="22" width="10" height="12" rx="2"/></g><path class="ks" d="M64 66a22 22 0 0 1 32 0M71 72a12 12 0 0 1 18 0"/><circle class="kc" cx="80" cy="50" r="4"/>'),
  meter: svg('<rect class="kd" x="40" y="12" width="80" height="76" rx="7"/><rect class="kb" x="50" y="22" width="60" height="28" rx="4"/><path class="ks" d="M56 40l10-8 8 10 10-14 8 10 10-6"/><g class="kb"><rect x="52" y="62" width="10" height="16" rx="2"/><rect x="68" y="62" width="10" height="16" rx="2"/><rect x="84" y="62" width="10" height="16" rx="2"/><rect x="100" y="62" width="10" height="16" rx="2"/></g>'),
  motion: svg('<path class="kw" d="M50 62a30 30 0 0 1 60 0v8H50z"/><circle class="kb" cx="80" cy="56" r="13"/><circle class="kc" cx="80" cy="56" r="5"/><path class="ks" d="M36 34a50 50 0 0 0-8 28M124 34a50 50 0 0 1 8 28M80 14v8"/>'),
  door: svg('<rect class="kw" x="48" y="14" width="34" height="72" rx="8"/><rect class="kw" x="96" y="30" width="18" height="40" rx="6"/><circle class="kc" cx="65" cy="30" r="5"/><path class="ks" d="M84 50h10"/>'),
  temp: svg('<rect class="kw" x="68" y="8" width="24" height="60" rx="12"/><circle cx="80" cy="72" r="18" fill="#f2f7f4"/><circle cx="80" cy="72" r="11" fill="#ff5a4d"/><rect x="76" y="30" width="8" height="42" rx="4" fill="#ff5a4d"/><path class="ks" d="M104 24h12M104 38h8M104 52h12"/>'),
  water: svg('<path d="M80 10c18 24 28 36 28 50a28 28 0 0 1-56 0c0-14 10-26 28-50z" fill="#4db8ff"/><path d="M66 62a14 14 0 0 0 12 14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path class="ks" d="M24 84c8-6 16 6 24 0M112 84c8-6 16 6 24 0"/>'),
  smoke: svg('<ellipse class="kw" cx="80" cy="68" rx="46" ry="16"/><ellipse class="kb" cx="80" cy="66" rx="20" ry="6"/><circle cx="112" cy="66" r="4" fill="#ff5a4d"/><path class="ks" d="M64 42c-8-8 8-12 0-22M82 40c-8-10 8-14 0-26M100 42c-8-8 8-12 0-22" opacity=".8"/>'),
  button: svg('<rect class="kw" x="46" y="16" width="68" height="68" rx="14"/><path d="M80 22v56" stroke="#8fa69b" stroke-width="2"/><circle class="kc" cx="63" cy="50" r="6"/><circle class="ka" cx="97" cy="50" r="6"/>'),
  trv: svg('<rect class="kd" x="110" y="36" width="26" height="28" rx="4"/><rect class="kw" x="32" y="22" width="82" height="56" rx="14"/><rect class="kb" x="46" y="34" width="44" height="32" rx="5"/><path class="ks" d="M56 44v12M66 44h10v12H66zM82 44h0"/>'),
  bt: svg('<ellipse class="kd" cx="80" cy="80" rx="40" ry="7"/><rect class="ka" x="44" y="18" width="72" height="62" rx="24"/><path class="ks" d="M68 38l24 22-12 10V28l12 10-24 22"/>'),
};
const GROUPS = [
  { id: 'zentrale', title: 'Zentrale', text: 'Die Zentrale ist ein kleiner Computer, der bei Ihnen zu Hause steht. Darauf läuft Home Assistant und steuert alle Geräte – auch wenn das Internet einmal ausfällt.', one: true, opts: [
    { id: 'pi5', art: 'pi', n: 'Raspberry Pi 5', d: 'Kleiner, sparsamer Computer, etwa so gross wie eine Zigarettenschachtel. Das Gehäuse drucken wir selbst im 3D-Drucker. Gehäuse, Lüfter, Speicher und alle weiteren Teile bauen wir kostenlos für Sie zusammen – Sie erhalten ein fertiges Gerät. Den Arbeitsspeicher (4 oder 8 GB) wählen Sie in einem späteren Schritt.', p: 110, ab: true },
    { id: 'green', art: 'green', n: 'Home Assistant Green', d: 'Fertiges Gerät vom Hersteller von Home Assistant: einstecken und loslegen. 4 GB Arbeitsspeicher und 32 GB Speicher sind fest eingebaut und lassen sich nicht erweitern.', p: 120 },
    { id: 'minipc', art: 'mini', n: 'Mini-PC', d: 'Kleiner, vollwertiger Computer mit 8 GB Arbeitsspeicher und eingebauter SSD. Die richtige Wahl für mehrere Kameras mit Aufzeichnung oder sehr viele Geräte.', p: 320 } ] },
  { id: 'kam', title: 'Kameras', text: 'Möchten Sie Kameras einbinden? Die Bilder erscheinen auf Ihrem Dashboard.', one: true, cam: 90, opts: [
    { id: 'nein', art: 'nocam', n: 'Keine Kameras', d: 'Lässt sich später jederzeit nachrüsten.', p: 0 },
    { id: 'live', art: 'live', n: 'Nur Livebild', d: 'Sie sehen jederzeit, was die Kameras gerade zeigen. Gespeichert wird nichts.', p: 0 },
    { id: 'rec', art: 'rec', n: 'Mit Aufzeichnung', d: 'Die Zentrale erkennt selbst, ob eine Person im Bild ist, speichert nur diese Momente und meldet sie aufs Handy. Die Videos bleiben bei Ihnen zu Hause.', p: 150, ok: s => !isGreen(s), why: 'Aufzeichnung: braucht einen Raspberry Pi 5 oder Mini-PC.' } ],
    note: s => !(rec(s) && isPi(s)) ? '' : has('coral') ? 'Mit KI-Beschleuniger schafft der Raspberry Pi 5 bis zu fünf Kameras mit Aufzeichnung. Für mehr wählen Sie den Mini-PC.' : 'Der Raspberry Pi 5 schafft allein zwei Kameras mit Aufzeichnung. Mit dem KI-Beschleuniger im nächsten Schritt sind es bis zu fünf.' },
  { id: 'ki', title: 'Bilderkennung', text: 'Die Personenerkennung ist Rechenarbeit: Jedes Kamerabild wird laufend ausgewertet.', opts: [
    { id: 'coral', art: 'chip', n: 'KI-Beschleuniger', d: 'Ein Zusatzchip, der die Bilderkennung übernimmt und den Raspberry Pi entlastet. Damit sind bis zu fünf statt zwei Kameras mit Aufzeichnung möglich, und die Erkennung reagiert schneller.', p: 80, ok: s => isPi(s) && rec(s) } ] },
  { id: 'ram', title: 'Arbeitsspeicher', text: 'Der Arbeitsspeicher (RAM) bestimmt, wie viel der Raspberry Pi gleichzeitig erledigen kann – wie die Grösse einer Werkbank.', one: true, opts: [
    { id: 'r4', art: 'ram4', n: '4 GB', d: 'Reicht für Licht, Heizung, Sensoren, Energie-Übersicht und Kameras im Livebild.', p: 0, ok: s => !rec(s) },
    { id: 'r8', art: 'ram8', n: '8 GB', d: 'Mehr Reserve für Videoaufzeichnung, Sprachsteuerung und viele Zusatzprogramme. Die sichere Wahl, wenn die Anlage wachsen soll.', p: 30 } ],
    note: s => rec(s) ? 'Für die Aufzeichnung braucht der Raspberry Pi 8 GB Arbeitsspeicher, deshalb wird nur diese Variante angezeigt.' : '' },
  { id: 'speicher', title: 'Speicher', text: 'Der Speicher ist das Gedächtnis der Zentrale: Einstellungen, der Verlauf Ihrer Messwerte und auf Wunsch die Videos der Kameras.', one: true, opts: [
    { id: 'g32', art: 'emmc', n: 'Eingebauter Speicher 32 GB', d: 'Im Gerät fest eingebaut und im Preis enthalten. Reicht für den Betrieb ohne Videoaufzeichnung.', p: 0, ok: isGreen },
    { id: 'sd64', art: 'sd', n: 'SD-Karte 64 GB', d: 'Speicherkarte wie in einer Fotokamera. Günstig, nutzt sich im Dauerbetrieb aber schneller ab.', p: 15, ok: s => isPi(s) && !rec(s) },
    { id: 'p256', art: 'ssd', n: 'SSD 256 GB', d: 'Festplatte ohne bewegliche Teile: schneller und deutlich langlebiger als eine SD-Karte. Unsere Empfehlung.', p: 60, ok: s => isPi(s) && !rec(s) },
    { id: 'p500', art: 'ssd', n: 'SSD 500 GB', d: 'Platz für die Videos von ein bis zwei Kameras über etwa eine Woche.', p: 90, ok: s => isPi(s) && rec(s) },
    { id: 'p1000', art: 'ssd', n: 'SSD 1 TB', d: 'Doppelt so viel Platz: für mehr Kameras oder längere Aufbewahrung der Videos.', p: 130, ok: s => isPi(s) && rec(s) },
    { id: 'm256', art: 'ssd', n: 'SSD 256 GB', d: 'Festplatte ohne bewegliche Teile, eingebaut und im Preis des Mini-PC enthalten.', p: 0, ok: s => isMini(s) && !rec(s) },
    { id: 'm500', art: 'ssd', n: 'SSD 500 GB', d: 'Platz für die Videos von wenigen Kameras über etwa eine Woche.', p: 40, ok: s => isMini(s) && rec(s) },
    { id: 'm1000', art: 'ssd', n: 'SSD 1 TB', d: 'Für mehrere Kameras oder längere Aufbewahrung der Videos.', p: 90, ok: s => isMini(s) && rec(s) },
    { id: 'm2000', art: 'ssd', n: 'SSD 2 TB', d: 'Für viele Kameras oder mehrere Wochen Aufbewahrung.', p: 170, ok: s => isMini(s) && rec(s) } ],
    note: s => isGreen(s) ? 'Der Home Assistant Green hat 32 GB fest eingebaut. Eine SSD lässt sich darin nicht einbauen.' : rec(s) ? 'Für die Videoaufzeichnung zeigen wir nur Speicher, der gross genug ist.' : '' },
  { id: 'funk', title: 'Funk', text: 'Smarte Geräte sprechen verschiedene Funksprachen. Für jede braucht die Zentrale einen passenden Empfänger, der wie ein USB-Stick eingesteckt wird. Mehrere sind möglich; wir beraten Sie, welche Sie brauchen.', opts: [
    { id: 'zigbee', art: 'zigbee', n: 'Zigbee', d: 'Die verbreitetste Funksprache für Lampen, Steckdosen, Taster und Sensoren, zum Beispiel von Philips Hue, IKEA oder Aqara. Sehr sparsam: Batterien halten oft Jahre.', p: 35 },
    { id: 'zwave', art: 'zwave', n: 'Z-Wave', d: 'Besonders zuverlässiger Funk mit grosser Reichweite. Häufig bei Schaltern, Storensteuerungen und Türschlössern.', p: 45 },
    { id: 'thread', art: 'thread', n: 'Thread und Matter', d: 'Der neue gemeinsame Standard der grossen Hersteller. Nötig für neuere Geräte mit dem Matter-Logo auf der Verpackung.', p: 35 },
    { id: 'bt', art: 'bt', n: 'Bluetooth-Empfänger', d: 'Kleiner Zusatzempfänger für Bluetooth-Geräte in entfernten Räumen, etwa Pflanzen- oder Temperatursensoren.', p: 25 } ] },
  { id: 'wand', title: 'Bedienung an der Wand', text: 'Ein fester Bildschirm an der Wand zeigt Ihr Dashboard – für alle im Haushalt, ohne Handy. Sie können mehrere Geräte wählen, zum Beispiel eines pro Stockwerk.', qty: true, opts: [
    { id: 'shelly', art: 'walld', n: 'Shelly Wall Display X2i', d: 'Kleines Touch-Display, das fest in der Wand sitzt. Es kann anstelle eines Lichtschalters montiert werden und braucht einen festen Stromanschluss (230 V). Preis pro Gerät.', p: 180 },
    { id: 'ipadset', art: 'mount', n: 'Ihr altes iPad an die Wand', d: 'Sie haben noch ein iPad, das Sie nicht mehr brauchen? Sie erhalten von uns Wandhalterung, Netzteil und Kabel. Preis ohne iPad.', p: 100 },
    { id: 'ipadneu', art: 'tablet', n: 'iPad mit Wandhalterung', d: 'Wir liefern das iPad gleich mit: iPad, Wandhalterung, Netzteil und Kabel als Paket.', p: 380 } ],
    note: s => s.qty.shelly ? 'Den festen Stromanschluss erstellt unser eigener Elektroinstallateur. Elektroarbeiten rechnen wir nach Aufwand ab; sie sind im Richtpreis nicht enthalten.' : '' },
  { id: 'geraete', title: 'Geräte', text: 'Womit Ihr Smart Home sieht, fühlt und schaltet. Wählen Sie, was Sie brauchen – wir bringen die Geräte mit, binden sie ein und benennen sie nach Ihren Räumen. Nachrüsten ist jederzeit möglich.', qty: true, max: 30, opts: [
    { id: 'bulb', cat: 'Licht', art: 'bulb', n: 'Smarte Glühbirne E27', d: 'Passt in jede normale Lampenfassung. Helligkeit und Lichtfarbe von warm bis kühl stellen Sie per Handy, Taster oder automatisch ein.', p: 25, ok: s => has('zigbee') },
    { id: 'spot', cat: 'Licht', art: 'spot', n: 'Smarter Spot GU10', d: 'Für Einbau- und Deckenspots mit GU10-Sockel. Dimmbar, Lichtfarbe einstellbar.', p: 22, ok: s => has('zigbee') },
    { id: 'strip', cat: 'Licht', art: 'strip', n: 'LED-Streifen 2 m', d: 'Indirektes Licht hinter Möbeln, unter Küchenschränken oder an der Treppe. Farbe und Helligkeit frei wählbar.', p: 60 },
    { id: 'plug', cat: 'Schalten und Strom messen', art: 'plug', n: 'Zwischenstecker mit Strommessung', d: 'Kommt zwischen Steckdose und Gerät. Schaltet das Gerät ein und aus und zeigt, wie viel Strom es braucht. Mit Schweizer Stecker, ohne Installation.', p: 30 },
    { id: 'aktor', cat: 'Schalten und Strom messen', art: 'relay', n: 'Unterputz-Schalter', d: 'Kleines Modul hinter dem bestehenden Lichtschalter oder der Storentaste. Ihre Schalter bleiben, werden aber smart. Einbau durch unseren Elektroinstallateur.', p: 35 },
    { id: 'zaehler', cat: 'Schalten und Strom messen', art: 'meter', n: 'Strommesser für den Verteiler', d: 'Misst im Sicherungskasten den Verbrauch des ganzen Hauses und die Einspeisung der Solaranlage. Die Grundlage für die Energie-Übersicht. Einbau durch unseren Elektroinstallateur.', p: 150 },
    { id: 'motion', cat: 'Sensoren', art: 'motion', n: 'Bewegungsmelder', d: 'Schaltet das Licht ein, wenn jemand den Raum betritt, und wieder aus, wenn niemand mehr da ist. Mit Batterie, ohne Kabel.', p: 30, ok: s => has('zigbee') },
    { id: 'door', cat: 'Sensoren', art: 'door', n: 'Tür- und Fensterkontakt', d: 'Meldet offene Fenster und Türen – zum Beispiel, wenn Sie das Haus verlassen oder die Heizung läuft.', p: 20, ok: s => has('zigbee') },
    { id: 'temp', cat: 'Sensoren', art: 'temp', n: 'Temperatur- und Feuchtesensor', d: 'Zeigt das Raumklima und warnt vor zu hoher Luftfeuchtigkeit, etwa im Bad oder Keller.', p: 20, ok: s => has('zigbee') },
    { id: 'water', cat: 'Sensoren', art: 'water', n: 'Wassermelder', d: 'Liegt am Boden bei Waschmaschine, Wassererwärmer oder im Keller und schlägt sofort Alarm aufs Handy, wenn Wasser austritt.', p: 25, ok: s => has('zigbee') },
    { id: 'smoke', cat: 'Sensoren', art: 'smoke', n: 'Rauchmelder', d: 'Alarmiert im Raum und zusätzlich auf dem Handy – auch wenn niemand zu Hause ist.', p: 45, ok: s => has('zigbee') },
    { id: 'taster', cat: 'Bedienen und Heizen', art: 'button', n: 'Funktaster', d: 'Schalter zum Aufkleben, ohne Kabel. Ein Druck startet eine Szene, zum Beispiel «Alles aus» an der Haustür.', p: 25, ok: s => has('zigbee') },
    { id: 'trv', cat: 'Bedienen und Heizen', art: 'trv', n: 'Heizkörperthermostat', d: 'Ersetzt den Drehknopf am Heizkörper. Heizt nach Zeitplan und dreht automatisch zurück, wenn ein Fenster offen ist.', p: 60, ok: s => has('zigbee') } ],
    note: s => [has('zigbee') ? '' : 'Smarte Lampen, Sensoren, Funktaster und Thermostate erscheinen hier, sobald Sie im Schritt «Funk» Zigbee wählen.', s.qty.aktor || s.qty.zaehler ? 'Den Einbau übernimmt unser eigener Elektroinstallateur. Elektroarbeiten rechnen wir nach Aufwand ab; sie sind im Richtpreis nicht enthalten.' : ''].filter(Boolean).join(' ') },
  { id: 'extras', title: 'Extras', text: 'Was Ihr Smart Home zusätzlich können soll.', opts: [
    { id: 'sprache', art: 'mic', n: 'Sprachsteuerung ohne Cloud', d: 'Befehle per Stimme. Ihre Sprache wird bei Ihnen zu Hause verarbeitet und nicht an einen Internetdienst geschickt.', p: 80, ok: s => !isGreen(s), why: 'Sprachsteuerung ohne Cloud: dafür ist der Home Assistant Green zu langsam.' },
    { id: 'fern', art: 'phone', n: 'Zugriff von unterwegs', d: 'Verschlüsselter Zugang vom Handy aus, ohne dass Ihr Heimnetz offen im Internet steht.', p: 60 },
    { id: 'energie', art: 'energy', n: 'Energie-Übersicht', d: 'Solaranlage, Wärmepumpe und Stromverbrauch auf einen Blick: Was wird gerade produziert, was verbraucht?', p: 120 },
    { id: 'backup', art: 'backup', n: 'Automatische Backups', d: 'Die Zentrale sichert sich jede Nacht selbst an einen zweiten Ort. Nach einem Defekt ist alles rasch wiederhergestellt.', p: 50 },
    { id: 'usv', art: 'usv', n: 'Notstrom (USV)', d: 'Eine kleine Batterie überbrückt kurze Stromausfälle, damit die Zentrale ohne Unterbruch weiterläuft.', p: 110 } ] },
  { id: 'service', title: 'Einrichtung und Gestaltung', text: 'Was wir für Sie übernehmen.', opts: [
    { id: 'install', n: 'Einrichtung vor Ort', d: 'Wir bauen alles auf, binden Ihre Geräte ein und erklären Ihnen die Bedienung.', p: 280 },
    { id: 'dash', n: 'Dashboard-Design', d: 'Ein übersichtliches Dashboard für Tablet und Handy, passend zu Ihren Räumen.', p: 350 },
    { id: 'plan3d', n: '3D-Modell nach Plan', d: 'Ihr Haus als drehbares Modell, gebaut nach Grundriss oder Skizze.', p: 600, not: 'ort3d' },
    { id: 'ort3d', n: '3D-Modell vor Ort', d: 'Nach Ihrem echten Haus gebaut: Wir kommen vorbei und machen Fotos.', p: 950, not: 'plan3d' } ] },
];
const START = { zentrale: null, kam: null, cams: 1, ram: null, speicher: null, picks: [], qty: {}, reached: 0 };
let state = JSON.parse(JSON.stringify(START));
const $ = id => document.getElementById(id);
const chf = n => n === null ? 'nach Aufwand' : n ? 'CHF ' + n.toLocaleString('de-CH') : 'inklusive';
const has = id => state.picks.includes(id);
const avail = g => g.opts.filter(o => !o.ok || o.ok(state));
const group = id => GROUPS.find(g => g.id === id);
const camMax = () => rec(state) && isPi(state) ? (has('coral') ? 5 : 2) : isGreen(state) ? 4 : 8;
/* Which steps are visible: each one appears once the one before it is answered. */
const visible = g => ({ zentrale: true, kam: !!state.zentrale, ki: isPi(state) && rec(state), ram: isPi(state) && !!state.kam, speicher: !!state.kam && (!isPi(state) || !!state.ram), funk: !!state.speicher,
  wand: !!state.speicher && state.reached >= 1, geraete: !!state.speicher && state.reached >= 2, extras: !!state.speicher && state.reached >= 3, service: !!state.speicher && state.reached >= 4 })[g.id];

/* After every change: drop choices that no longer fit. */
function normalize() {
  if (state.kam && !avail(group('kam')).some(o => o.id === state.kam)) state.kam = 'live';
  const ok = new Set(GROUPS.filter(g => !g.one).flatMap(g => avail(g).map(o => o.id)));
  state.picks = state.picks.filter(p => ok.has(p));
  for (const g of GROUPS.filter(g => g.qty)) for (const o of g.opts) if (o.ok && !o.ok(state)) delete state.qty[o.id];
  state.cams = Math.min(Math.max(1, state.cams), camMax());
  for (const id of ['ram', 'speicher']) {
    const g = group(id);
    if (!visible(g)) { state[id] = null; continue; }
    const a = avail(g);
    if (!a.some(o => o.id === state[id])) state[id] = a.length === 1 ? a[0].id : null;
  }
}

const modell = $('modell');
if (modell) modell.innerHTML = `<div class="wrap"><h2>Ihr Zuhause als Dashboard oder 3D-Modell</h2><p class="sub">Sie entscheiden, wie nah am echten Haus die Bedienung sein soll.</p><div class="tiers">${TIERS.map(t => `<article class="tier"><span class="k">${t.k}</span><h3>${t.h}</h3><p>${t.p}</p><ul>${t.l.map(x => `<li>${x}</li>`).join('')}</ul></article>`).join('')}</div></div>`;

const root = $('konfigurator');
if (!root) return;
root.innerHTML = `<div class="wrap"><h2>Stellen Sie Ihr Smart Home zusammen</h2><p class="sub">Schritt für Schritt: Mit jeder Antwort erscheinen die Möglichkeiten, die zu Ihrer Auswahl passen.</p><div class="kgrid"><div class="ksteps" id="ksteps"></div><aside class="kside" aria-live="polite"><h3>Ihr Paket</h3><ul class="kitems" id="kitems"></ul><div class="ktotal"><span>Richtpreis</span><b id="ktotal"></b></div><p class="knote">Beispielpreise in CHF, unverbindlich</p><div class="khints" id="khints"></div><button class="btn" id="ksend" type="button">In die Anfrage übernehmen</button><button class="btn plain" id="kreset" type="button">Neu beginnen</button></aside></div></div>`;

function hints() {
  const h = [];
  if (!state.zentrale) return [{ t: 'Wählen Sie zuerst eine Zentrale. Danach erscheinen die nächsten Schritte.' }];
  if (state.reached >= 1 && !['zigbee', 'zwave', 'thread', 'bt'].some(has)) h.push({ t: 'Ohne Funk-Stick lassen sich nur Geräte einbinden, die über WLAN oder Netzwerkkabel laufen.' });
  if ((has('plan3d') || has('ort3d')) && !has('dash')) h.push({ t: 'Das 3D-Modell ersetzt kein Dashboard für Details wie Heizung oder Energie. Beides zusammen ergibt die beste Bedienung.', fix: 'Dashboard-Design dazunehmen', do: () => { state.picks.push('dash'); } });
  return h;
}
function lines() {
  const out = [];
  for (const g of GROUPS) {
    if (!visible(g)) continue;
    const l = [];
    if (g.cam) { if (state.kam && state.kam !== 'nein') { l.push([state.cams + ' × Kamera', state.cams * g.cam]); if (rec(state)) l.push(['Aufzeichnung', g.opts[2].p]); } }
    else if (g.qty) { for (const o of g.opts) { const n = state.qty[o.id] || 0; if (n) l.push([n + ' × ' + o.n, n * o.p]); } }
    else if (g.one) { const o = g.opts.find(o => o.id === state[g.id]); if (o) l.push([o.n, o.p]); }
    else for (const o of g.opts) if (has(o.id)) l.push([o.n, o.p]);
    if (l.length) out.push([g.title, l]);
  }
  if (state.qty.shelly || state.qty.aktor || state.qty.zaehler) out.push(['Elektroarbeiten', [['Fester Anschluss und Einbau', null]]]);
  return out;
}
let fixes = [], shown = new Set();
function render(scrollTo) {
  normalize();
  const active = document.activeElement && document.activeElement.id;
  const vis = GROUPS.filter(visible);
  $('ksteps').innerHTML = vis.map((g, i) => {
    const a = avail(g), hidden = g.opts.filter(o => !a.includes(o) && o.why);
    const opts = g.qty ? a.map((o, j) => { const n = state.qty[o.id] || 0; return `${o.cat && (!j || a[j - 1].cat !== o.cat) ? `<h4 class="kcat">${o.cat}</h4>` : ''}<div class="kopt fig q${n ? ' on' : ''}"><span class="kfig">${ART[o.art]}</span><span class="kbody"><b>${o.n}</b><small>${o.d}</small><i>${chf(o.p)}</i><span class="kq"><button type="button" id="q-${o.id}-m" data-q="${o.id}" data-d="-1" aria-label="${o.n}: eines weniger"${n ? '' : ' disabled'}>−</button><output>${n}</output><button type="button" id="q-${o.id}-p" data-q="${o.id}" data-d="1" aria-label="${o.n}: eines mehr"${n >= (g.max || 6) ? ' disabled' : ''}>+</button><em>Stück</em></span></span></div>`; }).join('') : a.map(o => `<label class="kopt${g.one ? '' : ' multi'}${o.art ? ' fig' : ''}"><input type="${g.one ? 'radio' : 'checkbox'}" name="k-${g.id}" id="k-${o.id}" value="${o.id}"${(g.one ? state[g.id] === o.id : has(o.id)) ? ' checked' : ''}>${o.art ? `<span class="kfig">${ART[o.art]}</span>` : ''}<span class="kbody"><b>${o.n}</b><small>${o.d}</small><i>${o.ab ? 'ab ' : ''}${chf(o.p)}</i></span></label>`).join('');
    const cams = g.cam && state.kam && state.kam !== 'nein' ? `<div class="kstep"><button type="button" id="kminus" aria-label="Eine Kamera weniger"${state.cams <= 1 ? ' disabled' : ''}>−</button><output id="kcount">${state.cams}</output><button type="button" id="kplus" aria-label="Eine Kamera mehr"${state.cams >= camMax() ? ' disabled' : ''}>+</button><span>Kameras, je CHF ${g.cam}</span></div>` : '';
    const note = [g.note ? g.note(state) : '', ...hidden.map(o => 'Nicht verfügbar – ' + o.why)].filter(Boolean).map(t => `<p class="kinfo">${t}</p>`).join('');
    const step = { funk: 1, wand: 2, geraete: 3, extras: 4 }[g.id];
    const next = step && state.reached < step ? `<button class="btn" type="button" data-next="${step}">Weiter</button>` : '';
    return `<div class="kblock${shown.has(g.id) ? '' : ' kin'}" id="kb-${g.id}"><h3><span>Schritt ${i + 1}</span>${g.title}</h3><p class="kt">${g.text}</p><div class="kopts">${opts}</div>${cams}${note}${next}</div>`;
  }).join('');
  const fresh = vis.filter(g => !shown.has(g.id)).map(g => g.id);
  shown = new Set(vis.map(g => g.id));
  let sum = 0;
  $('kitems').innerHTML = lines().map(([t, l]) => `<li class="g">${t}</li>` + l.map(([n, p]) => { sum += p; return `<li><span>${n}</span><span>${chf(p)}</span></li>`; }).join('')).join('') || '<li><span>Noch nichts ausgewählt</span><span></span></li>';
  $('ktotal').textContent = 'CHF ' + sum.toLocaleString('de-CH');
  fixes = hints();
  $('khints').innerHTML = fixes.map((h, i) => `<div class="khint">${h.t}${h.fix ? `<button type="button" class="kfix" data-fix="${i}">${h.fix}</button>` : ''}</div>`).join('');
  $('ksend').disabled = !state.speicher;
  if (active && $(active)) $(active).focus({ preventScroll: true });
  if (scrollTo && fresh.length && shown.size > 1) $('kb-' + fresh[0]).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
}
function summary() {
  let sum = 0;
  const t = lines().map(([g, l]) => g + ': ' + l.map(([n, p]) => { sum += p; return p === null ? n + ' (nach Aufwand)' : n; }).join(', ')).join('\n');
  return t + '\nRichtpreis laut Konfigurator: CHF ' + sum.toLocaleString('de-CH');
}
$('ksteps').addEventListener('change', e => {
  const g = GROUPS.find(x => 'k-' + x.id === e.target.name), id = e.target.value; if (!g) return;
  if (g.one) state[g.id] = id;
  else if (e.target.checked) { const o = g.opts.find(o => o.id === id); state.picks = state.picks.filter(p => p !== o.not); state.picks.push(id); }
  else state.picks = state.picks.filter(p => p !== id);
  render(true);
});
$('ksteps').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'kminus') state.cams--; else if (b.id === 'kplus') state.cams++;
  else if (b.dataset.q) state.qty[b.dataset.q] = Math.min(GROUPS.find(g => g.qty && g.opts.some(o => o.id === b.dataset.q)).max || 6, Math.max(0, (state.qty[b.dataset.q] || 0) + +b.dataset.d));
  else if (b.dataset.next) state.reached = +b.dataset.next; else return;
  render(!!b.dataset.next);
});
$('khints').addEventListener('click', e => { const i = e.target.dataset.fix; if (i !== undefined && fixes[i]) { fixes[i].do(); render(); } });
$('kreset').addEventListener('click', () => { state = JSON.parse(JSON.stringify(START)); shown = new Set(); render(); root.scrollIntoView(); });
$('ksend').addEventListener('click', () => {
  window.sceneoKonfigText = summary();
  const f = $('f'); if (f) f.dispatchEvent(new Event('input'));
  const k = $('kontakt'); if (k) k.scrollIntoView({ behavior: 'smooth' });
});
render();
})();
