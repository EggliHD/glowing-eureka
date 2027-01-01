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
const isGreen = s => s.zentrale === 'green', isPi = s => s.zentrale === 'pi5', isMini = s => s.zentrale === 'minipc', rec = s => s.kam === 'rec', kamAn = s => !!s.kam && s.kam !== 'nein';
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
  ram4: svg('<rect class="ka" x="20" y="30" width="120" height="34" rx="4"/><rect class="kb" x="40" y="37" width="30" height="18" rx="2"/><rect class="kb" x="90" y="37" width="30" height="18" rx="2"/><path d="M26 70h108" stroke="#e8c66a" stroke-width="7" stroke-dasharray="4 3"/>'),
  ram8: svg('<rect class="ka" x="20" y="30" width="120" height="34" rx="4"/><rect class="kb" x="28" y="37" width="22" height="18" rx="2"/><rect class="kb" x="55" y="37" width="22" height="18" rx="2"/><rect class="kb" x="83" y="37" width="22" height="18" rx="2"/><rect class="kb" x="110" y="37" width="22" height="18" rx="2"/><path d="M26 70h108" stroke="#e8c66a" stroke-width="7" stroke-dasharray="4 3"/>'),
  sd: svg('<path class="ka" d="M52 14h42l16 16v50a6 6 0 0 1-6 6H52a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6z"/><path d="M56 22v14M66 22v14M76 22v14M86 22v14" stroke="#e8c66a" stroke-width="5" stroke-linecap="round"/><rect class="kw" x="56" y="48" width="44" height="26" rx="3"/><path class="ks" d="M64 58h28M64 66h16"/>'),
  ssd: svg('<rect class="kd" x="30" y="22" width="100" height="58" rx="9"/><rect class="kb" x="40" y="32" width="80" height="38" rx="5"/><path class="ks" d="M50 44h36M50 56h22"/><circle class="kc" cx="106" cy="56" r="5"/>'),
  emmc: svg('<rect class="kg" x="28" y="20" width="104" height="62" rx="6"/><rect class="kb" x="56" y="34" width="48" height="34" rx="4"/><path class="ks" d="M66 46h28M66 56h16"/><circle class="kd" cx="38" cy="30" r="3"/><circle class="kd" cx="122" cy="30" r="3"/><circle class="kd" cx="38" cy="72" r="3"/><circle class="kd" cx="122" cy="72" r="3"/>'),
  tablet: svg('<rect class="kd" x="22" y="16" width="116" height="70" rx="9"/><rect class="kb" x="28" y="22" width="104" height="58" rx="5"/><rect class="kc" x="36" y="30" width="26" height="18" rx="3"/><rect class="ka" x="67" y="30" width="26" height="18" rx="3"/><rect class="ka" x="98" y="30" width="26" height="18" rx="3"/><rect class="ka" x="36" y="54" width="57" height="18" rx="3"/><rect class="kc" x="98" y="54" width="26" height="18" rx="3"/>'),
  mic: svg('<rect class="ka" x="66" y="10" width="28" height="48" rx="14"/><path class="ks" d="M54 42a26 26 0 0 0 52 0M80 68v16M64 86h32M72 26h16M72 36h16"/><path class="ks" d="M118 30a20 20 0 0 1 0 28M42 30a20 20 0 0 0 0 28" opacity=".6"/>'),
  phone: svg('<rect class="kd" x="56" y="8" width="48" height="84" rx="9"/><rect class="kb" x="60" y="14" width="40" height="72" rx="5"/><path class="ks" d="M70 62V46l10-9 10 9v16z"/><path class="ks" d="M116 36a22 22 0 0 1 0 28M44 36a22 22 0 0 0 0 28" opacity=".6"/>'),
  energy: svg('<circle cx="40" cy="32" r="14" fill="#ffc531"/><path d="M40 8v6M40 50v6M16 32h6M58 32h6M23 15l4 4M53 45l4 4M23 49l4-4M53 19l4-4" stroke="#ffc531" stroke-width="3.5" stroke-linecap="round"/><path class="ka" d="M70 86h66l-12-44H82z"/><path class="ks" d="M76 64h54M103 42v44" opacity=".7"/><path class="kc" d="M98 10 84 34h12l-4 18 16-26H96z"/>'),
  walld: svg('<rect class="kd" x="44" y="12" width="72" height="76" rx="10"/><rect class="kb" x="50" y="18" width="60" height="64" rx="6"/><rect class="kc" x="56" y="24" width="22" height="16" rx="3"/><rect class="ka" x="82" y="24" width="22" height="16" rx="3"/><rect class="ka" x="56" y="44" width="48" height="14" rx="3"/><circle class="kc" cx="66" cy="70" r="6"/><circle class="ka" cx="94" cy="70" r="6"/>'),
  mount: svg('<path class="ks" d="M30 22v56M130 22v56M30 22h14M30 78h14M130 22h-14M130 78h-14"/><rect class="kd" x="40" y="28" width="80" height="44" rx="6" opacity=".35"/><path class="ks" d="M80 72v10h30"/><rect class="kc" x="110" y="76" width="16" height="12" rx="3"/>'),
  bulb: svg('<path class="ks" d="M80 6v8M44 22l6 6M116 22l-6 6M34 48h8M118 48h8" stroke="#ffe08a"/><circle cx="80" cy="46" r="24" fill="#ffe08a"/><path d="M68 62h24v8H68z" fill="#ffe08a"/><rect class="kd" x="67" y="68" width="26" height="18" rx="4"/><path d="M67 75h26M67 81h26" stroke="#06170f" stroke-width="2"/>'),
  spot: svg('<path class="kd" d="M52 26h56l-10 44H62z"/><ellipse cx="80" cy="26" rx="28" ry="9" fill="#ffe08a"/><rect class="kd" x="64" y="70" width="8" height="16" rx="3"/><rect class="kd" x="88" y="70" width="8" height="16" rx="3"/>'),
  candle: svg('<path d="M80 6c5 12 17 22 17 36a17 17 0 0 1-34 0c0-14 12-24 17-36z" fill="#ffe08a"/><path d="M71 56h18v10H71z" fill="#ffe08a"/><rect class="kd" x="71" y="65" width="18" height="21" rx="4"/><path d="M71 72h18M71 79h18" stroke="#06170f" stroke-width="2"/><path class="ks" d="M46 24l6 4M114 24l-6 4M40 46h8M112 46h8"/>'),
  mr16: svg('<path class="kd" d="M48 28h64L94 64H66z"/><ellipse cx="80" cy="28" rx="32" ry="10" fill="#ffe08a"/><rect class="kg" x="68" y="64" width="24" height="10" rx="2"/><path class="ks" d="M75 74v14M85 74v14"/>'),
  plug: svg('<rect class="kw" x="46" y="16" width="68" height="68" rx="16"/><circle class="kb" cx="80" cy="50" r="22"/><circle class="kc" cx="68" cy="50" r="3.5"/><circle class="kc" cx="80" cy="54" r="3.5"/><circle class="kc" cx="92" cy="50" r="3.5"/><path class="ks" d="M126 30a26 26 0 0 1 0 40M136 22a40 40 0 0 1 0 56" opacity=".7"/>'),
  relay: svg('<rect class="ka" x="40" y="30" width="80" height="50" rx="9"/><g class="kd"><rect x="48" y="22" width="10" height="12" rx="2"/><rect x="62" y="22" width="10" height="12" rx="2"/><rect x="76" y="22" width="10" height="12" rx="2"/><rect x="90" y="22" width="10" height="12" rx="2"/><rect x="104" y="22" width="10" height="12" rx="2"/></g><path class="ks" d="M64 66a22 22 0 0 1 32 0M71 72a12 12 0 0 1 18 0"/><circle class="kc" cx="80" cy="50" r="4"/>'),
  meter: svg('<rect class="kd" x="40" y="12" width="80" height="76" rx="7"/><rect class="kb" x="50" y="22" width="60" height="28" rx="4"/><path class="ks" d="M56 40l10-8 8 10 10-14 8 10 10-6"/><g class="kb"><rect x="52" y="62" width="10" height="16" rx="2"/><rect x="68" y="62" width="10" height="16" rx="2"/><rect x="84" y="62" width="10" height="16" rx="2"/><rect x="100" y="62" width="10" height="16" rx="2"/></g>'),
  motion: svg('<path class="kw" d="M50 62a30 30 0 0 1 60 0v8H50z"/><circle class="kb" cx="80" cy="56" r="13"/><circle class="kc" cx="80" cy="56" r="5"/><path class="ks" d="M36 34a50 50 0 0 0-8 28M124 34a50 50 0 0 1 8 28M80 14v8"/>'),
  door: svg('<rect class="kw" x="48" y="14" width="34" height="72" rx="8"/><rect class="kw" x="96" y="30" width="18" height="40" rx="6"/><circle class="kc" cx="65" cy="30" r="5"/><path class="ks" d="M84 50h10"/>'),
  temp: svg('<rect class="kw" x="68" y="8" width="24" height="60" rx="12"/><circle cx="80" cy="72" r="18" fill="#f2f7f4"/><circle cx="80" cy="72" r="11" fill="#ff5a4d"/><rect x="76" y="30" width="8" height="42" rx="4" fill="#ff5a4d"/><path class="ks" d="M104 24h12M104 38h8M104 52h12"/>'),
  water: svg('<path d="M80 10c18 24 28 36 28 50a28 28 0 0 1-56 0c0-14 10-26 28-50z" fill="#4db8ff"/><path d="M66 62a14 14 0 0 0 12 14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path class="ks" d="M24 84c8-6 16 6 24 0M112 84c8-6 16 6 24 0"/>'),
  smoke: svg('<ellipse class="kw" cx="80" cy="68" rx="46" ry="16"/><ellipse class="kb" cx="80" cy="66" rx="20" ry="6"/><circle cx="112" cy="66" r="4" fill="#ff5a4d"/><path class="ks" d="M64 42c-8-8 8-12 0-22M82 40c-8-10 8-14 0-26M100 42c-8-8 8-12 0-22" opacity=".8"/>'),
  button: svg('<rect class="kw" x="46" y="16" width="68" height="68" rx="14"/><path d="M80 22v56" stroke="#8fa69b" stroke-width="2"/><circle class="kc" cx="63" cy="50" r="6"/><circle class="ka" cx="97" cy="50" r="6"/>'),
  dimmer: svg('<rect class="kw" x="56" y="6" width="48" height="88" rx="12"/><path d="M62 28h36M62 50h36M62 72h36" stroke="#8fa69b" stroke-width="2"/><path d="M80 12v10M75 17h10" stroke="#0d1016" stroke-width="3" stroke-linecap="round"/><circle class="kg" cx="80" cy="39" r="7"/><circle class="kg" cx="80" cy="61" r="4"/><circle cx="80" cy="83" r="5" fill="none" stroke="#0d1016" stroke-width="3"/><path class="ks" d="M118 36a22 22 0 0 1 0 28M42 36a22 22 0 0 0 0 28" opacity=".6"/>'),
  trv: svg('<rect class="kd" x="110" y="36" width="26" height="28" rx="4"/><rect class="kw" x="32" y="22" width="82" height="56" rx="14"/><rect class="kb" x="46" y="34" width="44" height="32" rx="5"/><path class="ks" d="M56 44v12M66 44h10v12H66zM82 44h0"/>'),
  fbh: svg('<rect class="kw" x="48" y="6" width="64" height="62" rx="12"/><rect class="kb" x="56" y="14" width="48" height="34" rx="6"/><text x="80" y="38" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="19" font-weight="700" fill="#e6e9ee">21°</text><circle class="kg" cx="70" cy="58" r="3.5"/><circle class="kg" cx="90" cy="58" r="3.5"/><path class="ks" d="M22 78h110a6 6 0 0 1 0 12H34"/>'),
  speaker: svg('<rect class="kw" x="50" y="8" width="60" height="84" rx="20"/><circle class="kb" cx="80" cy="60" r="19"/><circle class="ka" cx="80" cy="60" r="9"/><circle class="kb" cx="80" cy="27" r="8"/><circle class="ka" cx="80" cy="27" r="3"/><path class="ks" d="M124 36a22 22 0 0 1 0 28M134 28a36 36 0 0 1 0 44M36 36a22 22 0 0 0 0 28M26 28a36 36 0 0 0 0 44" opacity=".6"/>'),
  amp: svg('<rect class="kw" x="10" y="22" width="28" height="58" rx="8"/><circle class="kb" cx="24" cy="60" r="9"/><circle class="kb" cx="24" cy="37" r="4.5"/><rect class="kw" x="122" y="22" width="28" height="58" rx="8"/><circle class="kb" cx="136" cy="60" r="9"/><circle class="kb" cx="136" cy="37" r="4.5"/><path class="ks" d="M38 66c10 0 8-8 18-8M122 66c-10 0-8-8-18-8" opacity=".6"/><rect class="ka" x="54" y="40" width="52" height="32" rx="7"/><circle class="kb" cx="80" cy="56" r="9"/><path class="ks" d="M80 56v-6"/>'),
  bt: svg('<ellipse class="kd" cx="80" cy="80" rx="40" ry="7"/><rect class="ka" x="44" y="18" width="72" height="62" rx="24"/><path class="ks" d="M68 38l24 22-12 10V28l12 10-24 22"/>'),
  shutter: svg('<rect class="kd" x="36" y="8" width="88" height="12" rx="4"/><rect class="kb" x="42" y="20" width="76" height="68" rx="3"/><g class="kw"><rect x="44" y="22" width="72" height="8" rx="2"/><rect x="44" y="33" width="72" height="8" rx="2"/><rect x="44" y="44" width="72" height="8" rx="2"/><rect x="44" y="55" width="72" height="8" rx="2"/></g><path class="ks" d="M80 68v14M73 76l7 7 7-7M22 62V38M15 45l7-7 7 7M138 38v24M131 55l7 7 7-7"/>'),
  lock: svg('<rect class="kd" x="34" y="8" width="58" height="84" rx="6"/><rect class="kb" x="40" y="14" width="46" height="72" rx="3"/><rect class="kw" x="54" y="22" width="26" height="56" rx="13"/><circle class="ka" cx="67" cy="38" r="9"/><path class="ks" d="M67 33v10"/><circle class="kc" cx="67" cy="64" r="4"/><path class="ks" d="M104 48v-7a10 10 0 0 1 20 0v7"/><rect class="kg" x="98" y="48" width="32" height="24" rx="5"/><circle class="kb" cx="114" cy="60" r="4"/>'),
  bell: svg('<rect class="kd" x="58" y="6" width="44" height="88" rx="14"/><rect class="kb" x="62" y="10" width="36" height="80" rx="11"/><circle class="ka" cx="80" cy="30" r="12"/><circle class="kc" cx="80" cy="30" r="5"/><circle class="kw" cx="80" cy="68" r="11"/><path d="M74 71h12c-2-2-2-3-2-6a4 4 0 0 0-8 0c0 3 0 4-2 6z" fill="#1f7a55"/><path class="ks" d="M114 54a20 20 0 0 1 0 28M124 46a32 32 0 0 1 0 44M46 54a20 20 0 0 0 0 28M36 46a32 32 0 0 0 0 44" opacity=".7"/>'),
  air: svg('<rect class="kw" x="38" y="14" width="84" height="62" rx="12"/><rect class="kb" x="46" y="22" width="68" height="46" rx="6"/><text x="80" y="47" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="19" font-weight="700" fill="#2bffa0">CO₂</text><rect class="kc" x="54" y="55" width="16" height="6" rx="3"/><rect x="72" y="55" width="16" height="6" rx="3" fill="#ffc531" opacity=".45"/><rect x="90" y="55" width="16" height="6" rx="3" fill="#ff5a4d" opacity=".45"/><path class="ks" d="M30 88c8-6 16 6 24 0s16 6 24 0 16 6 24 0 16 6 24 0" opacity=".7"/>'),
  garage: svg('<path class="kd" d="M14 38 80 8l66 30v8H14z"/><rect class="kw" x="22" y="44" width="116" height="46"/><rect class="kb" x="34" y="50" width="92" height="40"/><g class="ka"><rect x="34" y="50" width="92" height="7"/><rect x="34" y="59" width="92" height="7"/></g><path class="kg" d="M56 82v-5l6-3 5-6h26l5 6 6 3v5z"/><circle class="kd" cx="67" cy="83" r="4.5"/><circle class="kd" cx="93" cy="83" r="4.5"/><path class="ks" d="M70 30a14 14 0 0 1 20 0M75 35a7 7 0 0 1 10 0" stroke="#06170f"/>'),
  heat: svg('<rect class="kd" x="26" y="80" width="12" height="9" rx="2"/><rect class="kd" x="82" y="80" width="12" height="9" rx="2"/><rect class="kw" x="16" y="20" width="88" height="62" rx="9"/><circle class="kb" cx="50" cy="51" r="23"/><path class="ka" d="M50 51c-3-11 3-18 10-19 1 9-3 15-10 19zM50 51c11-3 18 3 19 10-9 1-15-3-19-10zM50 51c3 11-3 18-10 19-1-9 3-15 10-19zM50 51c-11 3-18-3-19-10 9-1 15 3 19 10z"/><circle class="kc" cx="50" cy="51" r="4.5"/><path d="M82 34h14M82 44h14M82 54h14M82 64h14" stroke="#8b95a6" stroke-width="3.5" stroke-linecap="round"/><path class="ks" d="M122 26c-7 9 7 14 0 24s7 15 0 24M142 26c-7 9 7 14 0 24s7 15 0 24"/>'),
  wallbox: svg('<rect class="kw" x="30" y="10" width="52" height="66" rx="12"/><circle class="kb" cx="56" cy="36" r="17"/><path class="kc" d="M59 23 47 39h8l-3 11 13-16h-8z"/><rect class="ka" x="42" y="60" width="28" height="7" rx="3.5"/><path class="ks" d="M56 76c0 18 34 18 40 2s10-24 22-24"/><rect class="kd" x="116" y="42" width="22" height="24" rx="6"/><path d="M138 48h9M138 60h9" stroke="#8fa69b" stroke-width="4" stroke-linecap="round"/>'),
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
const ORT = 'CHF 250 bis 800', ORT_AB = 250;   // Einrichtung vor Ort: genauer Preis in der Offerte. ORT_AB = tiefster Betrag, Grundlage für «Einzeln im Konfigurator ab»
const GROUPS = [
  { id: 'zentrale', title: 'Zentrale', text: 'Die Zentrale ist ein kleiner Computer, der bei Ihnen zu Hause steht. Darauf läuft Home Assistant und steuert alle Geräte – auch wenn das Internet einmal ausfällt.', one: true, opts: [
    { id: 'pi5', art: 'pi', n: 'Raspberry Pi 5', d: 'Kleiner, sparsamer Computer, etwa so gross wie eine Zigarettenschachtel. Sie erhalten ihn als fertiges Gerät: Gehäuse aus unserem 3D-Drucker, Lüfter, Netzteil und der Zusammenbau sind im Preis inbegriffen, den gewählten Speicher bauen wir ein. Den Arbeitsspeicher (4 oder 8 GB) wählen Sie in einem späteren Schritt.', p: 220, ab: true },
    { id: 'green', art: 'green', n: 'Home Assistant Green', d: 'Fertiges Gerät vom Hersteller von Home Assistant: einstecken und loslegen. 4 GB Arbeitsspeicher und 32 GB Speicher sind fest eingebaut und lassen sich nicht erweitern.', p: 270 },
    { id: 'minipc', art: 'mini', n: 'Mini-PC', d: 'Kleiner, vollwertiger Computer mit 8 GB Arbeitsspeicher und eingebauter SSD. Die richtige Wahl für mehrere Kameras mit Aufzeichnung oder sehr viele Geräte.', p: 400 } ] },
  { id: 'kam', title: 'Kameras', text: 'Möchten Sie Kameras einbinden? Wir liefern Kameras von Reolink für draussen, mit scharfem Bild bei Tag und Nacht. Die Bilder erscheinen auf Ihrem Dashboard.', one: true, cam: 100, opts: [
    { id: 'nein', art: 'nocam', n: 'Keine Kameras', d: 'Lässt sich später jederzeit nachrüsten.', p: 0 },
    { id: 'live', art: 'live', n: 'Nur Livebild', d: 'Sie sehen jederzeit, was die Kameras gerade zeigen. Gespeichert wird nichts.', p: 0 },
    { id: 'rec', art: 'rec', n: 'Mit Aufzeichnung', d: 'Die Zentrale erkennt selbst, ob eine Person im Bild ist, speichert nur diese Momente und meldet sie aufs Handy. Die Videos bleiben bei Ihnen zu Hause.', p: 150, ok: s => !isGreen(s), why: 'Aufzeichnung: braucht einen Raspberry Pi 5 oder Mini-PC.' } ],
    note: s => [rec(s) && isPi(s) ? 'Der Raspberry Pi 5 schafft zwei Kameras mit Aufzeichnung. Für mehr Kameras wählen Sie in Schritt 1 den Mini-PC.' : '', kamAn(s) ? 'Jede Kamera braucht ein Netzwerkkabel; darüber laufen Bild und Strom. Das Kabel bis zur Kamera samt Stromversorgung erstellt unser eigener Elektroinstallateur. Elektroarbeiten rechnen wir nach Aufwand ab; sie sind im Preis nicht enthalten.' : ''].filter(Boolean).join(' ') },
  { id: 'ram', title: 'Arbeitsspeicher', text: 'Der Arbeitsspeicher (RAM) bestimmt, wie viel der Raspberry Pi gleichzeitig erledigen kann – wie die Grösse einer Werkbank.', one: true, opts: [
    { id: 'r4', art: 'ram4', n: '4 GB', d: 'Reicht für Licht, Heizung, Sensoren, Energie-Übersicht und Kameras im Livebild.', p: 0, ok: s => !rec(s) },
    { id: 'r8', art: 'ram8', n: '8 GB', d: 'Mehr Reserve für Videoaufzeichnung, Sprachsteuerung und viele Zusatzprogramme. Die sichere Wahl, wenn die Anlage wachsen soll.', p: 70 } ],
    note: s => rec(s) ? 'Für die Aufzeichnung braucht der Raspberry Pi 8 GB Arbeitsspeicher, deshalb wird nur diese Variante angezeigt.' : '' },
  { id: 'speicher', title: 'Speicher', text: 'Der Speicher ist das Gedächtnis der Zentrale: Einstellungen, der Verlauf Ihrer Messwerte und auf Wunsch die Videos der Kameras.', one: true, opts: [
    { id: 'g32', art: 'emmc', n: 'Eingebauter Speicher 32 GB', d: 'Im Gerät fest eingebaut und im Preis enthalten. Reicht für den Betrieb ohne Videoaufzeichnung.', p: 0, ok: isGreen },
    { id: 'sd64', art: 'sd', n: 'SD-Karte 64 GB', d: 'Speicherkarte wie in einer Fotokamera. Günstig, nutzt sich im Dauerbetrieb aber schneller ab.', p: 15, ok: s => isPi(s) && !rec(s) },
    { id: 'p256', art: 'ssd', n: 'SSD 256 GB', d: 'Festplatte ohne bewegliche Teile: schneller und deutlich langlebiger als eine SD-Karte. Unsere Empfehlung.', p: 90, ok: s => isPi(s) && !rec(s) },
    { id: 'p500', art: 'ssd', n: 'SSD 500 GB', d: 'Platz für die Videos von ein bis zwei Kameras über etwa eine Woche.', p: 120, ok: s => isPi(s) && rec(s) },
    { id: 'p1000', art: 'ssd', n: 'SSD 1 TB', d: 'Doppelt so viel Platz: für mehr Kameras oder längere Aufbewahrung der Videos.', p: 160, ok: s => isPi(s) && rec(s) },
    { id: 'm256', art: 'ssd', n: 'SSD 256 GB', d: 'Festplatte ohne bewegliche Teile, eingebaut und im Preis des Mini-PC enthalten.', p: 0, ok: s => isMini(s) && !rec(s) },
    { id: 'm500', art: 'ssd', n: 'SSD 500 GB', d: 'Platz für die Videos von wenigen Kameras über etwa eine Woche.', p: 40, ok: s => isMini(s) && rec(s) },
    { id: 'm1000', art: 'ssd', n: 'SSD 1 TB', d: 'Für mehrere Kameras oder längere Aufbewahrung der Videos.', p: 90, ok: s => isMini(s) && rec(s) },
    { id: 'm2000', art: 'ssd', n: 'SSD 2 TB', d: 'Für viele Kameras oder mehrere Wochen Aufbewahrung.', p: 170, ok: s => isMini(s) && rec(s) } ],
    note: s => isGreen(s) ? 'Der Home Assistant Green hat 32 GB fest eingebaut. Eine SSD lässt sich darin nicht einbauen.' : rec(s) ? 'Für die Videoaufzeichnung zeigen wir nur Speicher, der gross genug ist.' : '' },
  { id: 'funk', title: 'Funkmodule', text: 'Damit die Zentrale mit Ihren Geräten sprechen kann. Wir haben alle vier für Sie ausgewählt: So passt später fast jedes Gerät. Was Sie sicher nicht brauchen, können Sie abwählen.', opts: [
    { id: 'zigbee', art: 'zigbee', n: 'Zigbee', d: 'Für Lampen, Taster und Sensoren.', p: 35 },
    { id: 'zwave', art: 'zwave', n: 'Z-Wave', d: 'Für Storen, Schalter und Türschlösser.', p: 45 },
    { id: 'thread', art: 'thread', n: 'Thread und Matter', d: 'Für neue Geräte mit dem Matter-Logo.', p: 35 },
    { id: 'bt', art: 'bt', n: 'Bluetooth', d: 'Für kleine Fühler, zum Beispiel bei Pflanzen.', p: 25 } ] },
  { id: 'wand', title: 'Bedienung an der Wand', text: 'Ein fester Bildschirm an der Wand zeigt Ihr Dashboard – für alle im Haushalt, ohne Handy. Sie können mehrere Geräte wählen, zum Beispiel eines pro Stockwerk.', qty: true, opts: [
    { id: 'shelly', elektro: true, art: 'walld', n: 'Shelly Wall Display X2i', d: 'Kleines Touch-Display, das fest in der Wand sitzt. Es kann anstelle eines Lichtschalters montiert werden und braucht einen festen Stromanschluss (230 V). Preis pro Gerät.', p: 180 },
    { id: 'ipadset', art: 'mount', n: 'Ihr altes Tablet an die Wand', d: 'Sie haben noch ein iPad oder Android-Tablet, das Sie nicht mehr brauchen? Sie erhalten von uns Wandhalterung, Netzteil und Kabel. Das passt: iPad ab 2018 mit iPadOS 16.4 oder neuer, oder ein Android-Tablet ab Android 11 mit 4 GB Arbeitsspeicher und einem Prozessor wie Snapdragon 680, Helio G99 oder besser. Preis ohne Tablet.', p: 100 },
    { id: 'ipadneu', art: 'tablet', n: 'iPad mit Wandhalterung', d: 'Wir liefern das iPad gleich mit: iPad, Wandhalterung, Netzteil und Kabel als Paket.', p: 430 } ],
    note: s => [s.qty.ipadset ? 'Für ein 3D-Haus oder mehrere Kamerabilder auf dem Android-Tablet empfehlen wir mindestens 6 GB Arbeitsspeicher und einen neueren Prozessor wie Dimensity 7300. Ob Ihr Tablet passt, klären wir vorab.' : '', s.qty.shelly ? 'Den festen Stromanschluss erstellt unser eigener Elektroinstallateur. Elektroarbeiten rechnen wir nach Aufwand ab; sie sind im Preis nicht enthalten.' : ''].filter(Boolean).join(' ') },
  { id: 'geraete', title: 'Geräte', text: 'Womit Ihr Smart Home sieht, fühlt, schaltet und klingt. Wählen Sie, was Sie brauchen – wir bringen die Geräte mit, binden sie ein und benennen sie nach Ihren Räumen. Nachrüsten ist jederzeit möglich.', qty: true, max: 30, opts: [
    /* bild = eigenes 3D-Bild statt Zeichnung (gerechnet mit render/streifen.py).
       v = Ausführungen mit eigenem Preis und eigener Anzahl. k = kurzer Name auf der Karte, n = Name im Paket.
       Lampen: Ladenpreis plus CHF 20, gerundet (Stand 1.1.2027). Farbpreise und alle Preise der LED-Streifen sind Vorschläge.
       Lautsprecher: Vorschläge. Ladenpreise am 1.1.2027 ab CHF 169 (Era 100), 329 (Era 300) und 668 (Amp); sie brauchen WLAN, kein Zigbee.
       inkl = Einbinden und Einrichten sind im Preis inklusive (Vorgabe vom 1.1.2027); solche Geräte lösen den Hinweis zur Offerte bei erweiterten Paketen nicht aus. */
    { id: 'e27', cat: 'Licht', art: 'bulb', n: 'Birne E27, grosse Fassung', d: 'Für Decken-, Steh- und Tischlampen mit grossem Schraubgewinde. Von Philips Hue, dimmbar, mit Zigbee und ohne Hue Bridge.', ok: s => has('zigbee'), v: [
      { id: 'e27w', k: 'Warm bis kalt', n: 'Birne E27 (warm bis kalt)', p: 45 },
      { id: 'e27c', k: 'Mit Farbe', n: 'Birne E27 (mit Farbe)', p: 65 } ] },
    { id: 'e14', cat: 'Licht', art: 'candle', n: 'Birne E14, kleine Fassung', d: 'Kerzen- oder Tropfenform mit kleinem Schraubgewinde, zum Beispiel für Leuchter und Nachttischlampen. Von Philips Hue, dimmbar, mit Zigbee.', ok: s => has('zigbee'), v: [
      { id: 'e14w', k: 'Warm bis kalt', n: 'Birne E14 (warm bis kalt)', p: 45 },
      { id: 'e14c', k: 'Mit Farbe', n: 'Birne E14 (mit Farbe)', p: 65 } ] },
    { id: 'gu10', cat: 'Licht', art: 'spot', n: 'Spot GU10', d: 'Für Einbau- und Deckenspots mit zwei dicken Stiften (230 V). Von Philips Hue, dimmbar, mit Zigbee.', ok: s => has('zigbee'), v: [
      { id: 'gu10w', k: 'Warm bis kalt', n: 'Spot GU10 (warm bis kalt)', p: 45 },
      { id: 'gu10c', k: 'Mit Farbe', n: 'Spot GU10 (mit Farbe)', p: 65 } ] },
    { id: 'gu53', cat: 'Licht', art: 'mr16', n: 'Spot GU5.3', d: 'Für Niedervolt-Spots mit zwei dünnen Stiften (12 V, auch MR16). Von Philips Hue, dimmbar, mit Zigbee. Ob Ihr Trafo passt, klären wir vorab.', ok: s => has('zigbee'), v: [
      { id: 'gu53w', k: 'Warm bis kalt', n: 'Spot GU5.3 (warm bis kalt)', p: 45 },
      { id: 'gu53c', k: 'Mit Farbe', n: 'Spot GU5.3 (mit Farbe)', p: 65 } ] },
    { id: 'cob', cat: 'Licht', bild: 'bilder/cob-streifen.webp', n: 'COB-LED-Streifen nach Mass', d: 'Von BTF-Lighting: durchgehende Lichtlinie ohne sichtbare Punkte und mit guter Farbwiedergabe (Ra über 90), für Möbel, Küche, Decke oder Treppe. Sie wählen die Länge in Metern. Pro Streifen braucht es ein Set aus Netzteil und Zigbee-Steuerung, das für bis zu 5 Meter reicht; wir rechnen es automatisch dazu. Preis ohne Aluprofil.', ok: s => has('zigbee'), v: [
      { id: 'cobw', k: 'Warm bis kalt', n: 'COB-LED-Streifen (warm bis kalt)', p: 15, m: true },
      { id: 'cobc', k: 'Mit Farbe und Weiss', n: 'COB-LED-Streifen (mit Farbe und Weiss)', p: 15, m: true },
      { id: 'cobset', k: 'Netzteil und Steuerung', n: 'Netzteil und Steuerung für LED-Streifen', p: 90, min: s => Math.ceil((s.qty.cobw || 0) / 5) + Math.ceil((s.qty.cobc || 0) / 5) } ] },
    { id: 'plug', cat: 'Schalten und Strom messen', art: 'plug', n: 'Zwischenstecker mit Strommessung', d: 'Kommt zwischen Steckdose und Gerät. Schaltet das Gerät ein und aus und zeigt, wie viel Strom es braucht. Mit Schweizer Stecker, ohne Installation.', p: 45 },
    { id: 'aktor', elektro: true, cat: 'Schalten und Strom messen', art: 'relay', n: 'Unterputz-Schalter', d: 'Kleines Modul hinter dem bestehenden Lichtschalter. Ihre Schalter bleiben, werden aber smart. Einbau durch unseren Elektroinstallateur.', p: 40 },
    { id: 'zaehler', elektro: true, cat: 'Schalten und Strom messen', art: 'meter', n: 'Strommesser für den Verteiler', d: 'Misst im Sicherungskasten den Verbrauch des ganzen Hauses und die Einspeisung der Solaranlage. Die Grundlage für die Energie-Übersicht. Einbau durch unseren Elektroinstallateur.', p: 150 },
    { id: 'wallbox', cat: 'Schalten und Strom messen', art: 'wallbox', n: 'Wallbox-Steuerung', d: 'Bindet Ihre Ladestation fürs Elektroauto ein: Ladevorgang verfolgen, Laden starten und stoppen oder mit Solarstrom laden. Voraussetzung ist eine Wallbox mit Netzwerkanschluss oder WLAN; ob Ihr Modell passt, klären wir vorab. Preis ohne Wallbox.', p: 150 },
    { id: 'motion', cat: 'Sensoren', art: 'motion', n: 'Bewegungsmelder', d: 'Schaltet das Licht ein, wenn jemand den Raum betritt, und wieder aus, wenn niemand mehr da ist. Mit Batterie, ohne Kabel.', p: 40, ok: s => has('zigbee') },
    { id: 'door', cat: 'Sensoren', art: 'door', n: 'Tür- und Fensterkontakt', d: 'Meldet offene Fenster und Türen – zum Beispiel, wenn Sie das Haus verlassen oder die Heizung läuft.', p: 25, ok: s => has('zigbee') },
    { id: 'temp', cat: 'Sensoren', art: 'temp', n: 'Temperatur- und Feuchtesensor', d: 'Zeigt das Raumklima und warnt vor zu hoher Luftfeuchtigkeit, etwa im Bad oder Keller.', p: 40, ok: s => has('zigbee') },
    { id: 'water', cat: 'Sensoren', art: 'water', n: 'Wassermelder', d: 'Liegt am Boden bei Waschmaschine, Wassererwärmer oder im Keller und schlägt sofort Alarm aufs Handy, wenn Wasser austritt.', p: 40, ok: s => has('zigbee') },
    { id: 'smoke', cat: 'Sensoren', art: 'smoke', n: 'Rauchmelder', d: 'Alarmiert im Raum und zusätzlich auf dem Handy – auch wenn niemand zu Hause ist.', p: 45, ok: s => has('zigbee') },
    { id: 'luft', cat: 'Sensoren', art: 'air', n: 'Luftqualitätssensor (CO₂)', d: 'Misst den CO₂-Gehalt der Raumluft und erinnert Sie ans Lüften, zum Beispiel im Schlafzimmer oder Homeoffice. Mit Netzteil für die Steckdose.', p: 50, ok: s => has('thread') },
    { id: 'storen', cat: 'Storen, Türen und Tore', elektro: true, art: 'shutter', n: 'Storen- und Rollladensteuerung', d: 'Kleines Modul hinter der bestehenden Storentaste. Storen fahren nach Uhrzeit, Sonne oder per Handy, die Taste funktioniert weiterhin. Für Storen und Rollläden mit Elektromotor, ein Modul pro Motor. Einbau durch unseren Elektroinstallateur.', p: 75 },
    { id: 'schloss', cat: 'Storen, Türen und Tore', art: 'lock', n: 'Smartes Türschloss', d: 'Von Nuki oder Yale. Wird innen auf den Schliesszylinder montiert und öffnet per Handy; der Schlüssel funktioniert weiterhin. Mit Akku, ohne Kabel. Ob Ihre Tür passt, klären wir vorab.', p: 380 },
    { id: 'klingel', cat: 'Storen, Türen und Tore', elektro: true, art: 'bell', n: 'Video-Türklingel', d: 'Zeigt auf dem Handy und dem Dashboard, wer vor der Tür steht, und Sie können direkt antworten. Mit Gong für drinnen. Anschluss am bestehenden Klingelkabel oder Netzwerkkabel durch unseren Elektroinstallateur.', p: 180 },
    { id: 'garage', cat: 'Storen, Türen und Tore', elektro: true, art: 'garage', n: 'Garagentor-Steuerung', d: 'Öffnet und schliesst das Tor per Handy und zeigt, ob es offen steht. Modul und Torkontakt für Ihren bestehenden Torantrieb mit Tastereingang. Einbau durch unseren Elektroinstallateur.', p: 85 },
    { id: 'taster', cat: 'Bedienen', art: 'button', n: 'Funktaster', d: 'Schalter zum Aufkleben, mit Batterie und ohne Kabel. Jede Taste bedient eine eigene Zone oder startet eine Szene, zum Beispiel «Alles aus» an der Haustür.', ok: s => has('zigbee'), v: [
      { id: 'taster1', k: '1 Taste', n: 'Funktaster mit 1 Taste', p: 35 },
      { id: 'taster2', k: '2 Tasten', n: 'Funktaster mit 2 Tasten', p: 40 },
      { id: 'taster3', k: '3 Tasten', n: 'Funktaster mit 3 Tasten', p: 45 },
      { id: 'taster4', k: '4 Tasten', n: 'Funktaster mit 4 Tasten', p: 50 } ] },
    { id: 'dimmer', cat: 'Bedienen', art: 'dimmer', n: 'Funk-Dimmschalter', d: 'Schaltet und dimmt Ihre smarten Lampen: an, heller, dunkler, aus. Mit Batterie, zum Aufkleben oder in die Hand nehmen.', p: 40, ok: s => has('zigbee') },
    { id: 'trv', cat: 'Heizung', art: 'trv', n: 'Heizkörperthermostat', d: 'Ersetzt den Drehknopf am Heizkörper. Heizt nach Zeitplan und dreht automatisch zurück, wenn ein Fenster offen ist.', p: 60, ok: s => has('zigbee') },
    { id: 'fbh', elektro: true, cat: 'Heizung', art: 'fbh', n: 'Thermostat für Fussbodenheizung', d: 'Von Aqara. Ersetzt den Raumthermostat an der Wand und heizt nach Zeitplan, ein Thermostat pro Raum. Für Fussbodenheizungen mit Wasser und 230-V-Stellantrieben am Verteiler oder für elektrische Bodenheizungen. Ob Ihre Heizung passt, klären wir vorab. Einbau durch unseren Elektroinstallateur.', p: 80, ok: s => has('thread') },
    { id: 'laut', inkl: true, cat: 'Musik', art: 'speaker', n: 'Lautsprecher', d: 'Von Sonos, über WLAN: Spotify, Apple Music und Internetradio in jedem Raum. Sie bedienen die Musik am Handy und auf Wunsch am Dashboard: lauter, leiser, Pause, Lieblingssender. Mehrere Lautsprecher spielen zusammen oder jeder für sich. Spotify und Apple Music laufen über Ihr eigenes Konto, Radio ist gratis. <b>Einbinden und Einrichten in Ihrem Smart Home sind im Preis inklusive.</b>', v: [
      { id: 'ls100', k: 'Kompakt: Sonos Era 100', n: 'Lautsprecher Sonos Era 100', p: 210 },
      { id: 'ls300', k: 'Gross: Sonos Era 300', n: 'Lautsprecher Sonos Era 300', p: 390 } ] },
    { id: 'lsamp', inkl: true, cat: 'Musik', art: 'amp', n: 'Verstärker für Boxen (Sonos Amp)', d: 'Der Sonos Amp macht gewöhnliche Boxen smart. Daran schliessen Sie passive Boxen (ohne eigenen Stromanschluss) oder Einbau-Lautsprecher mit Lautsprecherkabel an. Danach spielen sie dasselbe wie die Sonos-Lautsprecher, auch zusammen mit ihnen. Boxen und Kabel sind im Preis nicht dabei: Sie nutzen Ihre eigenen, oder wir bestimmen die passenden bei Ihnen vor Ort. <b>Einbinden und Einrichten in Ihrem Smart Home sind im Preis inklusive.</b>', p: 750 } ],
    note: s => [has('zigbee') ? '' : 'Lampen, LED-Streifen, Sensoren, Funktaster und Thermostate erscheinen hier, sobald Sie im Schritt «Funkmodule» Zigbee wählen.', has('thread') ? '' : 'Der Luftqualitätssensor und der Thermostat für Fussbodenheizung erscheinen, sobald Sie im Schritt «Funkmodule» «Thread und Matter» wählen.', needsElektro('geraete') ? 'Den Einbau übernimmt unser eigener Elektroinstallateur. Elektroarbeiten rechnen wir nach Aufwand ab; sie sind im Preis nicht enthalten.' : ''].filter(Boolean).join(' ') },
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
const chf = n => n === null ? 'nach Aufwand' : n < 0 ? '− ' + chf(-n) : n ? 'CHF ' + n.toLocaleString('de-CH') : 'inklusive';
const preis = o => o.m ? 'CHF ' + o.m + ' pro Monat' : o.t || (o.ab ? 'ab ' : '') + chf(o.p);
const has = id => state.picks.includes(id);
/* Zählbare Einträge einer Option: die Ausführungen oder die Option selbst. */
const units = o => o.v || [o];
/* Option mit Anzahl (zahl: true oder ganzer Schritt mit qty: true) */
const mitZahl = (g, o) => !!(g.qty || o.zahl), zaehlbar = GROUPS.flatMap(g => g.opts.filter(o => mitZahl(g, o)).map(o => [g, o]));
const avail = g => g.opts.filter(o => !o.ok || o.ok(state));
/* Options with "elektro: true" need a fixed connection: they add the line «Elektroarbeiten – nach Aufwand». */
const needsElektro = id => group(id).opts.some(o => o.elektro && state.qty[o.id]);
const group = id => GROUPS.find(g => g.id === id);
const camMax = () => rec(state) && isPi(state) ? 2 : isGreen(state) ? 4 : 8;
/* Which steps are visible: each one appears once the one before it is answered. */
const visible = g => ({ zentrale: true, kam: !!state.zentrale, ram: isPi(state) && !!state.kam, speicher: !!state.kam && (!isPi(state) || !!state.ram), funk: !!state.speicher,
  wand: !!state.speicher && state.reached >= 1, geraete: !!state.speicher && state.reached >= 2, extras: !!state.speicher && state.reached >= 3, service: !!state.speicher && state.reached >= 4, betreuung: !!state.speicher && state.reached >= 4 })[g.id];

/* Pakete zum Festpreis inkl. Einrichtung vor Ort. preis = Paketpreis, hier ändern.
   auswahl = was der Konfigurator lädt. Ersparnis = Einzelpreise plus Einrichtung ab CHF 250 (ORT_AB) minus Paketpreis:
   Sie steht auf der Karte («Sie sparen») und im Konfigurator als Zeile «Paketvorteil». Vorgabe vom 1.1.2027: rund CHF 200, beim «Ultra» rund CHF 400.
   Dashboards: eines pro Wandpanel, es läuft auch am Handy. Jede Karte endet mit den Zeilen aus PAKET_IMMER.
   Kameras: kam, cams und ram in auswahl (sonst keine Kameras und 4 GB). ohne = Hinweis unter der Liste, breit = Karte über die ganze Breite. */
const WAND_STROM = '<small>Nicht im Paketpreis: der feste Stromanschluss (230 V). Ihn erstellt unser eigener Elektroinstallateur, abgerechnet nach Aufwand.</small>';
const PAKET_IMMER = ['Einrichtung vor Ort, Einführung und automatische Backups', 'Weitere Geräte können Sie jederzeit hinzufügen'];
const PAKETE = [
  { id: 'start', k: 'Für einen Raum', h: 'Start', preis: 599, bild: 'licht', p: 'Klein anfangen: Das Licht geht an, wenn jemand kommt, und lässt sich mit Schalter oder Handy dimmen.',
    l: ['Zentrale mit Home Assistant', '3 Birnen von Philips Hue, warm bis kalt', '1 Bewegungsmelder und 1 Dimmschalter', '1 Dashboard fürs Handy'],
    auswahl: { speicher: 'sd64', picks: ['zigbee'], qty: { e27w: 3, motion: 1, dimmer: 1, dash: 1 } } },
  { id: 'wohnung', k: 'Unser Tipp', h: 'Wohnung', preis: 1179, bild: 'sensoren', tipp: true, p: 'Licht, Fenster und Raumklima in der ganzen Wohnung: bedient am Wandpanel und von unterwegs am Handy.',
    l: ['Zentrale mit Home Assistant und SSD', '1 Wandpanel Shelly Wall Display X2i' + WAND_STROM, '4 Birnen von Philips Hue, warm bis kalt', '2 Bewegungsmelder und 3 Fensterkontakte', '1 Temperatursensor', '1 Funktaster mit 4 Tasten und 1 Dimmschalter', '1 Dashboard für Wandpanel und Handy, Zugriff von unterwegs'],
    auswahl: { speicher: 'p256', picks: ['zigbee', 'fern'], qty: { shelly: 1, e27w: 4, motion: 2, door: 3, temp: 1, taster4: 1, dimmer: 1, dash: 1 } } },
  { id: 'haus', k: 'Mit zwei Wandpanels', h: 'Haus', preis: 1779, bild: 'wandpanel', p: 'Mehr Räume, mehr Sensoren und zwei Wandpanels, die alle im Haushalt bedienen können: zum Beispiel eines pro Stockwerk.',
    l: ['Zentrale mit Home Assistant und SSD', '2 Wandpanels Shelly Wall Display X2i' + WAND_STROM, '6 Birnen von Philips Hue, warm bis kalt', '3 Bewegungsmelder und 6 Fensterkontakte', '2 Temperatursensoren', '2 Funktaster und 2 Zwischenstecker', '2 verschiedene Dashboards, eines pro Wandpanel, und Zugriff von unterwegs'],
    auswahl: { speicher: 'p256', picks: ['zigbee', 'fern'], qty: { shelly: 2, e27w: 6, motion: 3, door: 6, temp: 2, taster4: 2, plug: 2, dash: 2 } } },
  { id: 'ultra', k: 'Alles drin', h: 'Ultra', preis: 4079, bild: 'ultra', breit: true, p: 'Sicherheit, Licht, Heizung und Energie in einem Paket: mit Kameras, Türschloss, Video-Türklingel und Ihrem Haus als 3D-Modell auf dem iPad an der Wand.',
    l: ['Zentrale mit Home Assistant, 8 GB Arbeitsspeicher und SSD mit 500 GB', '2 Kameras von Reolink für draussen, mit Aufzeichnung', 'Smartes Türschloss und Video-Türklingel<small>Ob Ihre Tür passt, klären wir vorab.</small>', 'iPad mit Wandhalterung und 2 Wandpanels Shelly Wall Display X2i', 'Ihr Haus als 3D-Modell nach Plan und 3 Dashboards, eines pro Bildschirm', '10 Birnen von Philips Hue, warm bis kalt', '5 Bewegungsmelder und 6 Fensterkontakte', '3 Temperatursensoren und 2 Zwischenstecker', '4 Funktaster mit je 4 Tasten', 'Ihre Heizung und Ihre Solaranlage eingebunden, mit Energie-Übersicht<small>Voraussetzung sind Anlagen mit Schnittstelle. Ob Ihre passen, klären wir vorab.</small>', 'Zugriff von unterwegs und Funk für Zigbee, Thread und Matter'],
    ohne: 'Nicht im Paketpreis: Elektroarbeiten wie der feste Stromanschluss der Wandpanels (230 V), der Anschluss der Video-Türklingel und die Netzwerkkabel zu den Kameras. Sie übernimmt unser eigener Elektroinstallateur, abgerechnet nach Aufwand.',
    auswahl: { kam: 'rec', cams: 2, ram: 'r8', speicher: 'p500', picks: ['zigbee', 'thread', 'fern', 'energie', 'heizung', 'plan3d'], qty: { ipadneu: 1, shelly: 2, e27w: 10, motion: 5, door: 6, temp: 3, plug: 2, taster4: 4, schloss: 1, klingel: 1, dash: 3 } } },
];
const LAMPEN = ['e27', 'e14', 'gu10', 'gu53'].flatMap(f => [f + 'w', f + 'c']);   // Birnen lassen sich gegen andere Fassungen und Farbe tauschen
const paket = () => PAKETE.find(p => p.id === state.paket);
const paketGilt = () => { const p = paket(), a = p && p.auswahl; if (!p || !['pi5', 'minipc'].includes(state.zentrale) || !state.speicher || !a.picks.concat('install').every(k => has(k) || (k === 'plan3d' && has('ort3d')))) return false;
  if (a.kam && (!kamAn(state) || (a.kam === 'rec' && !rec(state)) || state.cams < a.cams)) return false;
  return Object.entries(a.qty).every(([id, n]) => (LAMPEN.includes(id) ? LAMPEN : [id]).reduce((a, k) => a + (state.qty[k] || 0), 0) >= n); };
/* Summe der Auswahl ohne Einrichtung vor Ort */
const warenwert = () => lines().flatMap(([, l]) => l).reduce((a, [n, p]) => a + (typeof p === 'number' && p > 0 && !n.startsWith('Einrichtung vor Ort') ? p : 0), 0);
function ladePaket(id) {
  const a = PAKETE.find(p => p.id === id).auswahl;
  state = { ...JSON.parse(JSON.stringify(START)), zentrale: 'pi5', kam: a.kam || 'nein', cams: a.cams || 1, ram: a.ram || 'r4', speicher: a.speicher, picks: [...a.picks, 'install'], qty: { ...a.qty }, reached: 4, paket: id };
}

/* After every change: drop choices that no longer fit. */
function normalize() {
  if (state.kam && !avail(group('kam')).some(o => o.id === state.kam)) state.kam = 'live';
  const ok = new Set(GROUPS.filter(g => !g.one).flatMap(g => avail(g).map(o => o.id)));
  state.picks = state.picks.filter(p => ok.has(p));
  for (const [, o] of zaehlbar) {
    if (o.ok && !o.ok(state)) { for (const u of units(o)) delete state.qty[u.id]; continue; }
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
  karten.innerHTML = PAKETE.map(p => `<article class="abo-karte paket${p.tipp ? ' fest' : ''}${p.breit ? ' breit' : ''}"><div class="pk-a"><img src="bilder/${p.bild}.webp" width="1000" height="750" loading="lazy" alt=""><p class="k">${p.k}</p><h3>${p.h}</h3><p class="preis"><b>${chf(p.preis)}</b> mit Einrichtung vor Ort</p><p class="spart">Sie sparen ${chf(p.spart)}</p><p class="wozu">${p.p}</p></div><div class="pk-b"><ul>${p.l.concat(PAKET_IMMER).map((x, i, a) => `<li${i === a.length - 1 ? ' class="plus"' : ''}>${x}</li>`).join('')}</ul>${p.ohne ? `<p class="klein">${p.ohne}</p>` : ''}<p class="klein">Einzeln im Konfigurator ab ${chf(p.waren + ORT_AB)}.</p></div><div class="pk-c"><button type="button" class="btn" data-bestellen="${p.id}">Paket bestellen</button><button type="button" class="anpassen" data-anpassen="${p.id}">Paket anpassen</button></div></article>`).join('');
  karten.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const id = b.dataset.bestellen || b.dataset.anpassen; ladePaket(id); shown = new Set(); render();
    if (b.dataset.bestellen) uebernehmen(); else root.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
}
root.innerHTML = `<div class="wrap"><h2>Stellen Sie Ihr Smart Home zusammen</h2><p class="sub">Schritt für Schritt: Mit jeder Antwort erscheinen die Möglichkeiten, die zu Ihrer Auswahl passen. Sie möchten kein ganzes Smart Home? <a href="#einzeln">Einzelne Sachen auswählen</a></p><div class="kgrid"><div class="ksteps" id="ksteps"></div><aside class="kside" aria-live="polite"><h3>Ihr Paket</h3><ul class="kitems" id="kitems"></ul><div class="ktotal"><span id="kwort">Richtpreis</span><b id="ktotal"></b></div><p class="kabo" id="kort" hidden></p><p class="kabo" id="kabo" hidden></p><p class="knote">Beispielpreise in CHF, unverbindlich</p><div class="khints" id="khints"></div><button class="btn" id="ksend" type="button">In die Anfrage übernehmen</button><button class="btn plain" id="kreset" type="button">Neu beginnen</button></aside></div></div>`;

/* Wert der Geräte, bei denen Einbinden und Einrichten im Preis inklusive sind */
const inklWert = () => zaehlbar.filter(([, o]) => o.inkl).flatMap(([, o]) => units(o)).reduce((a, u) => a + (state.qty[u.id] || 0) * u.p, 0);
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
  else if (p && warenwert() - inklWert() - mehr3d(p) > p.waren) h.push({ t: 'Sie haben das Paket erweitert. Was die Einrichtung der zusätzlichen Geräte kostet, sehen Sie in der Offerte.' });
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
  const el = [GROUPS.some(g => needsElektro(g.id)) ? ['Fester Anschluss und Einbau', null] : 0, kamAn(state) ? ['Netzwerkkabel zu den Kameras', null] : 0].filter(Boolean);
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
    const zahl = (u, o) => { const n = state.qty[u.id] || 0, min = u.min ? u.min(state) : 0, was = u.m ? 'einen Meter' : 'eines'; return `<button type="button" id="q-${u.id}-m" data-q="${u.id}" data-d="-1" aria-label="${u.n}: ${was} weniger"${n > min ? '' : ' disabled'}>−</button><output>${n}</output><button type="button" id="q-${u.id}-p" data-q="${u.id}" data-d="1" aria-label="${u.n}: ${was} mehr"${n >= (o.max || g.max || 6) || (u.min && !min) ? ' disabled' : ''}>+</button>`; };
    const opts = a.map((o, j) => mitZahl(g, o) ? `${o.cat && (!j || a[j - 1].cat !== o.cat) ? `<h4 class="kcat">${o.cat}</h4>` : ''}<div class="kopt fig q${units(o).some(u => state.qty[u.id]) ? ' on' : ''}">${o.bild ? `<span class="kfig foto"><img src="${o.bild}" alt="" width="1100" height="550" decoding="sync"></span>` : `<span class="kfig">${ART[o.art]}</span>`}<span class="kbody"><b>${o.n}</b><small>${o.d}</small>${o.v ? o.v.map(u => `<span class="kv"><span>${u.k}<i>${chf(u.p)}${u.m ? ' pro Meter' : ''}</i></span><span class="kq">${zahl(u, o)}</span></span>`).join('') : `<i>${chf(o.p)}</i><span class="kq">${zahl(o, o)}<em>Stück</em></span>`}</span></div>` : `<label class="kopt${g.one ? '' : ' multi'}${o.art ? ' fig' : ''}"><input type="${g.one ? 'radio' : 'checkbox'}" name="k-${g.id}" id="k-${o.id}" value="${o.id}"${(g.one ? state[g.id] === o.id : has(o.id)) ? ' checked' : ''}>${o.art ? `<span class="kfig">${ART[o.art]}</span>` : ''}<span class="kbody"><b>${o.n}</b><small>${o.d}</small><i>${o.id === 'install' && paketGilt() ? 'im Paketpreis enthalten' : preis(o)}</i></span></label>`).join('');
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
  $('kwort').textContent = paketGilt() && warenwert() === paket().waren ? 'Paketpreis' : 'Richtpreis';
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
  return (paketGilt() ? `Paket «${paket().h}» (Festpreis ${chf(paket().preis)} mit Einrichtung)\n` : '') + t + '\nRichtpreis laut Konfigurator: CHF ' + sum.toLocaleString('de-CH');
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
function zumFormular() { const k = $('kontakt'); if (k) k.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }

/* ---- Einzelaufträge (#einzeln): einzelne Sachen wählen, ohne Paket und ohne Konfigurator ----
   kon = Preis und Name aus dem Konfigurator, liste = Preis aus der Liste «Einzeln» in index.html (data-einzel).
   mont = braucht das Einbinden (BIND): Es kostet nur einmal pro Auftrag, egal wie viele Sensoren und Geräte gewählt sind (Dominic, 1.1.2027), ab = «ab»-Preis, eins = nur einmal wählbar, statt = schliesst den anderen Eintrag aus. */
const einzelBox = $('einzeln-wahl');
if (einzelBox) {
  const liste = k => +document.querySelector(`[data-einzel="${k}"]`).dataset.preis;
  const kon = id => GROUPS.flatMap(g => g.opts).find(o => o.id === id), BIND = liste('einbinden');
  /* Alle Geräte des Konfigurators erscheinen hier von selbst, mit Preis und Ausführungen. KURZ = kürzerer Text (sonst der erste Satz von dort),
     braucht() = nötiges Funkmodul, elektro = Einbau nach Aufwand. Im Preis inbegriffen ist das Einbinden bei inkl und bei der Wallbox. */
  const KURZ = { motion: 'Schaltet das Licht, wenn jemand kommt.', door: 'Meldet offene Fenster und Türen.', temp: 'Zeigt das Raumklima.', water: 'Alarm aufs Handy, wenn Wasser austritt.', smoke: 'Alarm im Raum und auf dem Handy.', luft: 'Misst die Raumluft und erinnert ans Lüften.',
    schloss: 'Von Nuki oder Yale. Öffnet per Handy, der Schlüssel funktioniert weiterhin. Ob Ihre Tür passt, klären wir vorab.', klingel: 'Zeigt auf dem Handy, wer vor der Tür steht.', garage: 'Öffnet und schliesst das Tor per Handy, für Ihren bestehenden Torantrieb.', storen: 'Für Storen mit Motor, ein Modul pro Motor.',
    trv: 'Ersetzt den Drehknopf am Heizkörper und heizt nach Zeitplan.', fbh: 'Ersetzt den Raumthermostat an der Wand, einer pro Raum. Ob Ihre Heizung passt, klären wir vorab.',
    e27: 'Von Philips Hue, grosses Schraubgewinde.', e14: 'Von Philips Hue, kleines Schraubgewinde.', gu10: 'Von Philips Hue, zwei dicke Stifte (230 V).', gu53: 'Von Philips Hue, zwei dünne Stifte (12 V).', cob: 'Durchgehende Lichtlinie ohne Punkte. Pro Streifen bis 5 Meter kommt ein Set aus Netzteil und Steuerung dazu (CHF 90).',
    taster: 'Zum Aufkleben, mit Batterie und ohne Kabel.', dimmer: 'Schaltet und dimmt Ihre smarten Lampen.', shelly: 'Kleines Touch-Display, das fest in der Wand sitzt.', ipadset: 'Wandhalterung, Netzteil und Kabel. Preis ohne Tablet.', ipadneu: 'iPad, Wandhalterung, Netzteil und Kabel.',
    plug: 'Schaltet Geräte und misst ihren Verbrauch.', aktor: 'Macht den bestehenden Lichtschalter smart.', zaehler: 'Misst im Sicherungskasten den Verbrauch des ganzen Hauses.', wallbox: 'Für Ihre bestehende Ladestation. Einbinden ist inklusive.', laut: 'Von Sonos. Einbinden ist inklusive.', lsamp: 'Macht gewöhnliche Boxen smart. Einbinden ist inklusive.' };
  const braucht = o => { if (!o.ok) return ''; const alt = state.picks, f = ['zigbee', 'thread'].find(k => { state.picks = [k]; return o.ok(state); }); state.picks = alt; return f || ''; };
  const geraet = o => {
    const x = { d: (KURZ[o.id] || o.d.split('. ')[0] + '.') + (o.elektro ? ' Einbau nach Aufwand.' : ''), mont: !o.inkl && o.id !== 'wallbox', funk: braucht(o), elektro: o.elektro };
    return o.v ? { n: o.n, d: x.d, v: o.v.filter(u => !u.min).map(u => ({ ...x, id: u.id, n: u.n, k: u.k, p: u.p, m: u.m })) } : { ...x, id: o.id, n: o.n, p: o.p };
  };
  const cat = (...c) => group('geraete').opts.filter(o => c.includes(o.cat)).map(geraet);
  const KAM = group('kam'), COBSET = group('geraete').opts.find(o => o.id === 'cob').v.find(u => u.min);
  const GERAETE = [
    ['Sensoren', cat('Sensoren')],
    ['Kameras, Türen und Storen', [
      { id: 'kam', n: 'Kamera für draussen', d: 'Von Reolink, scharfes Bild bei Tag und Nacht. Jede Kamera braucht ein Netzwerkkabel, das wir nach Aufwand verlegen.', p: KAM.cam, mont: true, max: 8 },
      { id: 'rec', n: 'Aufzeichnung für die Kameras', d: 'Speichert, wenn eine Person im Bild ist, und meldet es aufs Handy. Braucht einen Raspberry Pi 5 mit 8 GB (bis 2 Kameras) oder einen Mini-PC.', p: KAM.opts.find(o => o.id === 'rec').p, eins: true },
      ...cat('Storen, Türen und Tore')]],
    ['Heizung', cat('Heizung')],
    ['Licht', cat('Licht')],
    ['Taster und Wandpanels', [...cat('Bedienen'), ...group('wand').opts.map(geraet)]],
    ['Schalten und Strom messen', cat('Schalten und Strom messen')],
    ['Musik', cat('Musik')],
  ];
  const EINZELN = [
    { h: 'Sensoren und Geräte', p: `Sie wählen die Geräte, wir bringen sie mit. Das Einbinden kostet ${chf(BIND)} und Sie zahlen es <b>nur einmal</b>, egal wie viele Sensoren und Geräte Sie wählen.`, bild: 'bilder/sensoren.webp', gruppen: GERAETE },
    { h: '3D-Modell Ihres Hauses', p: 'Ihr Haus zum Drehen und Antippen: Licht und Geräte direkt im Modell steuern.', bild: 'bilder/energie-klein.webp', voll: true, l: [
      { id: 'plan3d', n: '3D-Modell nach Plan', d: 'Sie schicken uns Bilder und Pläne.', p: kon('plan3d').p, eins: true, statt: 'ort3d' },
      { id: 'ort3d', n: '3D-Modell vor Ort', d: 'Wir kommen vorbei und machen Fotos.', p: kon('ort3d').p, eins: true, statt: 'plan3d' } ] },
    { h: 'Dashboards und Automationen', p: 'Für Ihr bestehendes Home Assistant, abgestimmt auf Ihren Alltag.', bild: 'bilder/panel.webp', l: [
      { id: 'dash', n: 'Neues Dashboard', d: 'Pro Handy, Tablet oder Wandpanel.', p: liste('dashboard') },
      { id: 'auto', n: 'Neue Automation', d: 'Zum Beispiel für Licht, Heizung oder Storen.', p: liste('automation') },
      { id: 'fern', n: kon('fern').n, d: 'Verschlüsselter Zugang vom Handy aus.', p: kon('fern').p, eins: true } ] },
    { h: 'Einbinden und nachrüsten', p: 'Was Sie schon haben, kommt in Ihr Smart Home.', bild: 'bilder/zentrale.webp', l: [
      { id: 'bind', n: 'Eigene Geräte einbinden', d: 'Zum Beispiel Sensoren oder Lampen, die Sie schon haben.', p: 0, mont: true, kurz: 'Eigenes Gerät', t: `${chf(BIND)} <small>nur einmal, auch bei mehreren Geräten</small>` },
      { id: 'smart', n: 'Bestehendes Gerät smart machen', d: 'Zum Beispiel Lichtschalter, Storen oder Garagentor. Material kommt dazu.', p: liste('smart'), ab: true },
      { id: 'heizung', n: kon('heizung').n, d: 'Heizung oder Wärmepumpe mit Netzwerkanschluss oder WLAN.', p: kon('heizung').p, eins: true },
      { id: 'energie', n: 'Solaranlage und Energie-Übersicht', d: 'Wechselrichter mit Netzwerkanschluss oder WLAN.', p: kon('energie').p, eins: true } ] },
  ];
  const alle = EINZELN.flatMap(k => k.l || k.gruppen.flatMap(([, l]) => l)).flatMap(x => x.v || [x]), wahl = {}, MAX = 30;
  const gewaehlt = () => alle.filter(x => wahl[x.id]), FUNK = { zigbee: 'Zigbee-Funkmodul', thread: 'Funkmodul für Thread und Matter' };
  const funk = () => Object.keys(FUNK).filter(f => gewaehlt().some(x => x.funk === f));
  let ha = '', uebergeben = false;
  const geld = x => x.t || (x.ab ? 'ab ' : '') + chf(x.p) + (x.m ? ' pro Meter' : '');
  const knopf = x => x.eins ? `<button type="button" class="ez-eins" data-d="0" aria-pressed="false" aria-label="${x.n} wählen"></button>` : `<span class="ez-zahl"><button type="button" data-d="-1" aria-label="${x.n}: ${x.m ? 'einen Meter' : 'eines'} weniger" hidden>−</button><output hidden>0</output><button type="button" data-d="1" aria-label="${x.n}: ${x.m ? 'einen Meter' : 'eines'} mehr">+</button></span>`;
  const zeile = x => x.v ? `<li class="ez-mehr"><span class="ez-t"><b>${x.n}</b><small>${x.d}</small></span>${x.v.map(u => `<div data-ez="${u.id}"><span class="ez-t">${u.k}<i>${geld(u)}</i></span>${knopf(u)}</div>`).join('')}</li>` : `<li data-ez="${x.id}"><span class="ez-t"><b>${x.n}</b><small>${x.d}</small><i>${geld(x)}</i></span>${knopf(x)}</li>`;
  einzelBox.innerHTML = `<div class="ez-wahl"><div class="ez-karten">${EINZELN.map((k, i) => `<article class="ez-karte${k.gruppen ? ' breit' : ''} zeig" style="--i:${i}"><img${k.voll ? ' class="voll"' : ''} src="${k.bild}" width="1000" height="750" loading="lazy" alt=""><div><h3>${k.h}</h3><p>${k.p}</p></div>${k.gruppen ? `<div class="ez-gruppen">${k.gruppen.map(([t, l], j) => `<details${j ? '' : ' open'}><summary><span>${t}<em></em></span></summary><ul>${l.map(zeile).join('')}</ul></details>`).join('')}</div>` : `<ul>${k.l.map(zeile).join('')}</ul>`}</article>`).join('')}</div>
   <div class="ez-leiste" hidden><span><b id="ez-n"></b><span id="ez-s"></span></span><a class="btn" href="#ez-summe">Zur Anfrage</a></div></div>
   <div class="ez-summe" id="ez-summe"><div><h3>Haben Sie schon Home Assistant?</h3><p>Home Assistant ist das Programm, das alles verbindet. Es läuft auf einer kleinen Zentrale bei Ihnen zu Hause.</p><div class="ez-ha" role="radiogroup" aria-label="Haben Sie schon Home Assistant?">${[['ja', 'Ja'], ['nein', 'Nein'], ['offen', 'Weiss nicht']].map(([v, t]) => `<label><input type="radio" name="ez-ha" value="${v}"><span>${t}</span></label>`).join('')}</div><p class="ez-hinweis" id="ez-hinweis" aria-live="polite"></p></div>
   <div><h3>Ihre Auswahl</h3><ul class="kitems" id="ez-liste"></ul><div class="ktotal"><span id="ez-wort">Richtpreis</span><b id="ez-total"></b></div><p class="knote">Unverbindlich, in CHF. Arbeiten an der festen 230-V-Installation übernimmt unser eigener Elektroinstallateur, abgerechnet nach Aufwand.</p><button type="button" class="btn" id="ez-senden">In die Anfrage übernehmen</button></div></div>`;
  const posten = () => {
    const g = gewaehlt(), l = g.map(x => [(x.eins ? '' : wahl[x.id] + (x.m ? ' m ' : ' × ')) + (x.kurz || x.n), x.kurz ? 'vorhanden' : wahl[x.id] * x.p, x.ab]);
    const sets = Math.ceil((wahl.cobw || 0) / 5) + Math.ceil((wahl.cobc || 0) / 5);
    if (sets) l.push([`${sets} × ${COBSET.n}`, sets * COBSET.p]);
    if (g.some(x => x.mont)) l.push(['Einbinden, einmal für alle Sensoren und Geräte', BIND]);
    if (g.length && ha === 'nein') {
      const sp = id => group('speicher').opts.find(o => o.id === id).p;
      l.push(!wahl.rec ? ['Zentrale mit Home Assistant (Raspberry Pi 5, SD-Karte)', kon('pi5').p + sp('sd64')] : wahl.kam > 2 ? ['Zentrale mit Home Assistant (Mini-PC, SSD 500 GB)', kon('minipc').p + sp('m500')] : ['Zentrale mit Home Assistant (Raspberry Pi 5 mit 8 GB, SSD 500 GB)', kon('pi5').p + kon('r8').p + sp('p500')]);
      for (const f of funk()) l.push([FUNK[f], kon(f).p]);
      l.push(['Einrichtung vor Ort', ORT]);
    }
    if (g.some(x => x.elektro)) l.push(['Fester Anschluss und Einbau', 'nach Aufwand']);
    if (wahl.kam) l.push(['Netzwerkkabel zu den Kameras', 'nach Aufwand']);
    return l;
  };
  const zeige = () => {
    for (const li of einzelBox.querySelectorAll('[data-ez]')) {
      const n = wahl[li.dataset.ez] || 0, eins = li.querySelector('.ez-eins'); li.classList.toggle('an', !!n);
      if (eins) { eins.setAttribute('aria-pressed', !!n); continue; }
      const [minus, plus] = li.querySelectorAll('button'), o = li.querySelector('output');
      if (!n && document.activeElement === minus) plus.focus({ preventScroll: true });
      minus.hidden = o.hidden = !n; o.textContent = n; plus.disabled = n >= (alle.find(x => x.id === li.dataset.ez).max || MAX);
    }
    for (const d of einzelBox.querySelectorAll('details')) { const n = d.querySelectorAll('.an').length; d.querySelector('em').textContent = n ? n + ' gewählt' : ''; }
    const l = posten(), sum = l.reduce((a, [, p]) => a + (typeof p === 'number' ? p : 0), 0), stueck = gewaehlt().reduce((a, x) => a + (x.m ? 1 : wahl[x.id]), 0);
    const total = (l.some(x => x[2]) ? 'ab ' : '') + 'CHF ' + sum.toLocaleString('de-CH');
    einzelBox.querySelector('.ez-leiste').hidden = !stueck;
    $('ez-n').textContent = stueck + ' ausgewählt'; $('ez-s').textContent = total; $('ez-total').textContent = total;
    const wort = ha === 'nein' && stueck ? 'Richtpreis ohne Einrichtung' : 'Richtpreis'; $('ez-wort').textContent = wort;
    $('ez-liste').innerHTML = l.map(([n, p, ab]) => `<li><span>${n}</span><span>${typeof p === 'string' ? p : (ab ? 'ab ' : '') + chf(p)}</span></li>`).join('') || '<li><span>Noch nichts ausgewählt</span><span></span></li>';
    $('ez-senden').disabled = !stueck;
    const start = PAKETE[0];
    $('ez-hinweis').innerHTML = ha === 'ja' ? 'Gut, dann braucht es keine neue Zentrale.' + (funk().length ? ` Ihre Auswahl braucht Funk. Falls er bei Ihnen noch fehlt: ${funk().map(f => `${FUNK[f]} ${chf(kon(f).p)}`).join(', ')}.` : '')
      : ha === 'nein' ? `Dann kommt einmalig eine Zentrale mit Einrichtung dazu. Den genauen Preis der Einrichtung sehen Sie in der Offerte. Oft günstiger: das <a href="#pakete">Paket «${start.h}» für ${chf(start.preis)}</a>, dort ist beides dabei.`
      : ha === 'offen' ? 'Kein Problem, das klären wir mit Ihnen, bevor etwas bestellt wird.' : '';
    einzelText = !stueck ? '' : 'Einzelauftrag:\n' + l.map(([n, p, ab]) => `- ${n} (${typeof p === 'string' ? p : (ab ? 'ab ' : '') + chf(p)})`).join('\n') + `\nHome Assistant vorhanden: ${{ ja: 'ja', nein: 'nein', offen: 'weiss nicht' }[ha] || 'keine Angabe'}\n${wort}: ${total}`;
    if (uebergeben) anfrageText();   // spätere Änderungen gelten auch im Formular
  };
  einzelBox.addEventListener('click', e => {
    const b = e.target.closest('button'), li = e.target.closest('[data-ez]');
    if (b && b.id === 'ez-senden') { uebergeben = true; const w = $('w7'); if (w) w.checked = true; anfrageText(); zumFormular(); return; }
    if (!b || !li) return;
    const x = alle.find(y => y.id === li.dataset.ez), n = wahl[x.id] || 0;
    wahl[x.id] = x.eins ? +!n : Math.min(x.max || MAX, Math.max(0, n + +b.dataset.d));
    if (x.statt && wahl[x.id]) wahl[x.statt] = 0;
    if (x.id === 'rec' && wahl.rec && !wahl.kam) wahl.kam = 1;   // Aufzeichnung gibt es nur mit Kamera
    if (x.id === 'kam' && !wahl.kam) wahl.rec = 0;
    zeige();
  });
  einzelBox.addEventListener('change', e => { if (e.target.name === 'ez-ha') { ha = e.target.value; zeige(); } });
  zeige();
}
render();
})();
