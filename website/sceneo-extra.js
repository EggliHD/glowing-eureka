/* Sceneo: 3D-Angebot und Konfigurator.
   Alle Texte, Optionen und Preise stehen hier oben. Die Preise (p) sind Beispiele in CHF und müssen ersetzt werden. */
(() => {
const TIERS = [
  { k: 'Für jedes Zuhause', h: 'Dashboard-Design', p: 'Eine übersichtliche Oberfläche für Handy, Tablet oder Wandpanel, abgestimmt auf Ihre Räume und Geräte.', l: ['Licht, Heizung, Energie und Kameras auf einen Blick', 'Lässt sich aus der Ferne umsetzen'] },
  { k: 'Ohne Besuch', h: '3D-Modell nach Plan', p: 'Ihr Haus als drehbares Modell zum Antippen. Wir bauen es nach Grundriss oder Handskizze.', l: ['Räume, Stockwerke und Lampen an der richtigen Stelle', 'Licht direkt im Modell schalten'] },
  { k: 'Mit Besuch und Fotos', h: '3D-Modell vor Ort', p: 'Wir kommen vorbei, schauen uns das Haus an und machen Fotos. Das Modell richtet sich nach den echten Gegebenheiten.', l: ['Fassade, Dach und Umgebung nach Ihrem Haus', 'Einrichtung und Leuchten nach Ihren Räumen'] },
];
const GROUPS = [
  { id: 'zentrale', title: 'Zentrale', text: 'Das Gerät, auf dem Home Assistant läuft.', one: true, opts: [
    { id: 'pi5', n: 'Raspberry Pi 5', d: 'Sparsam und leise. Reicht für Licht, Heizung, Sensoren und ein bis zwei Kameras.', p: 140 },
    { id: 'green', n: 'Home Assistant Green', d: 'Fertiges Gerät: einstecken und loslegen. Für kleinere Wohnungen ohne Videoaufzeichnung.', p: 120 },
    { id: 'minipc', n: 'Mini-PC', d: 'Deutlich mehr Leistung. Für mehrere Kameras mit Personenerkennung und viele Geräte.', p: 320 } ] },
  { id: 'speicher', title: 'Speicher', text: 'Hier liegen Einstellungen, Verlauf und auf Wunsch die Videos Ihrer Kameras.', one: true, opts: [
    { id: 's128', n: 'SSD 128 GB', d: 'Genug für den Betrieb ohne Videoaufzeichnung.', p: 40 },
    { id: 's500', n: 'SSD 500 GB', d: 'Für die Aufzeichnung von wenigen Kameras über einige Tage.', p: 70 },
    { id: 's2000', n: 'SSD 2 TB', d: 'Für viele Kameras oder lange Aufbewahrung.', p: 170 } ] },
  { id: 'funk', title: 'Funk', text: 'Je nachdem, welche Geräte Sie einbinden möchten. Mehrere sind möglich.', opts: [
    { id: 'zigbee', n: 'Zigbee-Stick', d: 'Für Zigbee-Geräte: Lampen, Steckdosen, Taster und Sensoren vieler Marken.', p: 35 },
    { id: 'zwave', n: 'Z-Wave-Stick', d: 'Für Z-Wave-Geräte, oft bei Schaltern, Storen und Türschlössern.', p: 45 },
    { id: 'thread', n: 'Thread und Matter', d: 'Für neuere Geräte mit dem Matter-Standard.', p: 35 },
    { id: 'bt', n: 'Bluetooth-Empfänger', d: 'Holt Bluetooth-Sensoren aus entfernten Räumen ins System.', p: 25 } ] },
  { id: 'kameras', title: 'Kameras', text: 'Livebild auf dem Dashboard, auf Wunsch mit Aufzeichnung.', cam: 90, opts: [
    { id: 'rec', n: 'Aufzeichnung mit Personenerkennung', d: 'Speichert nur, wenn wirklich jemand zu sehen ist, und meldet es aufs Handy.', p: 150 } ] },
  { id: 'extras', title: 'Extras', text: 'Was Ihr Smart Home zusätzlich können soll.', opts: [
    { id: 'tablet', n: 'Wandtablet mit Halterung', d: 'Fest montierter Bildschirm für das Dashboard.', p: 250 },
    { id: 'sprache', n: 'Sprachsteuerung ohne Cloud', d: 'Befehle per Stimme, die Verarbeitung bleibt bei Ihnen zu Hause.', p: 80 },
    { id: 'fern', n: 'Zugriff von unterwegs', d: 'Sicherer Zugang zu Ihrem Zuhause vom Handy aus.', p: 60 },
    { id: 'energie', n: 'Energie-Übersicht', d: 'Solaranlage, Wärmepumpe und Stromverbrauch auf einen Blick.', p: 120 },
    { id: 'backup', n: 'Automatische Backups', d: 'Tägliche Sicherung, damit nach einem Defekt nichts verloren ist.', p: 50 },
    { id: 'usv', n: 'Notstrom für die Zentrale', d: 'Überbrückt kurze Stromausfälle.', p: 110 } ] },
  { id: 'service', title: 'Einrichtung und Gestaltung', text: 'Was wir für Sie übernehmen.', opts: [
    { id: 'install', n: 'Einrichtung vor Ort', d: 'Wir bauen alles auf, binden Ihre Geräte ein und erklären Ihnen die Bedienung.', p: 280 },
    { id: 'dash', n: 'Dashboard-Design', d: 'Ein übersichtliches Dashboard für Tablet und Handy, passend zu Ihren Räumen.', p: 350 },
    { id: 'plan3d', n: '3D-Modell nach Plan', d: 'Ihr Haus als drehbares Modell, gebaut nach Grundriss oder Skizze.', p: 600, not: 'ort3d' },
    { id: 'ort3d', n: '3D-Modell vor Ort', d: 'Nach Ihrem echten Haus gebaut: Wir kommen vorbei und machen Fotos.', p: 950, not: 'plan3d' } ] },
];
const START = { zentrale: 'pi5', speicher: 's128', picks: ['zigbee', 'install'], cams: 0 };
let state = JSON.parse(JSON.stringify(START));
const $ = id => document.getElementById(id);
const chf = n => 'CHF ' + n.toLocaleString('de-CH');
const find = id => { for (const g of GROUPS) for (const o of g.opts) if (o.id === id) return o; };
const has = id => state.picks.includes(id);

const modell = $('modell');
if (modell) modell.innerHTML = `<div class="wrap"><h2>Ihr Zuhause als Dashboard oder 3D-Modell</h2><p class="sub">Sie entscheiden, wie nah am echten Haus die Bedienung sein soll.</p><div class="tiers">${TIERS.map(t => `<article class="tier"><span class="k">${t.k}</span><h3>${t.h}</h3><p>${t.p}</p><ul>${t.l.map(x => `<li>${x}</li>`).join('')}</ul></article>`).join('')}</div></div>`;

const root = $('konfigurator');
if (!root) return;
root.innerHTML = `<div class="wrap"><h2>Stellen Sie Ihr Smart Home zusammen</h2><p class="sub">Wählen Sie, was Ihr Home Assistant können soll. Sie sehen laufend, was dazugehört und was es ungefähr kostet.</p><div class="kgrid"><div class="ksteps" id="ksteps">${GROUPS.map((g, i) => {
  const opts = g.opts.map(o => `<label class="kopt${g.one ? '' : ' multi'}"><input type="${g.one ? 'radio' : 'checkbox'}" name="k-${g.id}" id="k-${o.id}" value="${o.id}"><b>${o.n}</b><small>${o.d}</small><i>${chf(o.p)}</i></label>`).join('');
  const body = g.cam ? `<div class="kcams"><div class="kstep"><button type="button" id="kminus" aria-label="Eine Kamera weniger">−</button><output id="kcount">0</output><button type="button" id="kplus" aria-label="Eine Kamera mehr">+</button><span>Kameras, je ${chf(g.cam)}</span></div>${opts}</div>` : `<div class="kopts">${opts}</div>`;
  return `<div><h3><span>${i + 1} / ${GROUPS.length}</span>${g.title}</h3><p class="kt">${g.text}</p>${body}</div>`;
}).join('')}</div><aside class="kside" aria-live="polite"><h3>Ihr Paket</h3><ul class="kitems" id="kitems"></ul><div class="ktotal"><span>Richtpreis</span><b id="ktotal"></b></div><p class="knote">Beispielpreise in CHF, unverbindlich</p><div class="khints" id="khints"></div><button class="btn" id="ksend" type="button">In die Anfrage übernehmen</button><button class="btn plain" id="kreset" type="button">Zurücksetzen</button></aside></div></div>`;

function hints() {
  const h = [], rec = has('rec') && state.cams > 0;
  if (has('rec') && state.cams === 0) h.push({ t: 'Für die Aufzeichnung fehlt noch mindestens eine Kamera.', fix: 'Eine Kamera hinzufügen', do: () => { state.cams = 1; } });
  if (rec && state.zentrale === 'green') h.push({ w: 1, t: 'Home Assistant Green ist für Videoaufzeichnung zu schwach.', fix: 'Auf Mini-PC wechseln', do: () => { state.zentrale = 'minipc'; } });
  else if (rec && state.cams >= 3 && state.zentrale !== 'minipc') h.push({ w: 1, t: 'Ab drei Kameras mit Personenerkennung empfehlen wir den Mini-PC.', fix: 'Auf Mini-PC wechseln', do: () => { state.zentrale = 'minipc'; } });
  if (rec && state.speicher === 's128') h.push({ w: 1, t: '128 GB sind für Videoaufzeichnung knapp.', fix: '500 GB wählen', do: () => { state.speicher = 's500'; } });
  if (rec && state.cams >= 5 && state.speicher !== 's2000') h.push({ w: 1, t: 'Bei fünf oder mehr Kameras lohnt sich die grosse SSD.', fix: '2 TB wählen', do: () => { state.speicher = 's2000'; } });
  if (state.cams > 0 && !has('rec')) h.push({ t: 'Ohne Aufzeichnung sehen Sie nur das Livebild.' });
  if (!['zigbee', 'zwave', 'thread', 'bt'].some(has)) h.push({ t: 'Ohne Funk-Stick lassen sich nur Geräte einbinden, die über WLAN oder Netzwerkkabel laufen.' });
  if ((has('plan3d') || has('ort3d')) && !has('dash')) h.push({ t: 'Das 3D-Modell ersetzt kein Dashboard für Details wie Heizung oder Energie. Beides zusammen ergibt die beste Bedienung.', fix: 'Dashboard-Design dazunehmen', do: () => { state.picks.push('dash'); } });
  return h;
}
function lines() {
  const out = [];
  for (const g of GROUPS) {
    const l = [];
    if (g.one) { const o = find(state[g.id]); if (o) l.push([o.n, o.p]); }
    if (g.cam && state.cams > 0) l.push([state.cams + ' × Kamera', state.cams * g.cam]);
    if (!g.one) for (const o of g.opts) if (has(o.id)) l.push([o.n, o.p]);
    if (l.length) out.push([g.title, l]);
  }
  return out;
}
let fixes = [];
function render() {
  for (const g of GROUPS) for (const o of g.opts) $('k-' + o.id).checked = g.one ? state[g.id] === o.id : has(o.id);
  $('kcount').textContent = state.cams;
  let sum = 0;
  $('kitems').innerHTML = lines().map(([t, l]) => `<li class="g">${t}</li>` + l.map(([n, p]) => { sum += p; return `<li><span>${n}</span><span>${chf(p)}</span></li>`; }).join('')).join('');
  $('ktotal').textContent = chf(sum);
  fixes = hints();
  $('khints').innerHTML = fixes.map((h, i) => `<div class="khint${h.w ? ' w' : ''}">${h.t}${h.fix ? `<button type="button" class="kfix" data-fix="${i}">${h.fix}</button>` : ''}</div>`).join('');
}
function summary() {
  let sum = 0;
  const t = lines().map(([g, l]) => g + ': ' + l.map(([n, p]) => { sum += p; return n; }).join(', ')).join('\n');
  return t + '\nRichtpreis laut Konfigurator: ' + chf(sum);
}
$('ksteps').addEventListener('change', e => {
  const g = GROUPS.find(x => 'k-' + x.id === e.target.name), id = e.target.value; if (!g) return;
  if (g.one) state[g.id] = id;
  else if (e.target.checked) { const o = find(id); state.picks = state.picks.filter(p => p !== o.not); state.picks.push(id); }
  else state.picks = state.picks.filter(p => p !== id);
  render();
});
$('kminus').addEventListener('click', () => { state.cams = Math.max(0, state.cams - 1); render(); });
$('kplus').addEventListener('click', () => { state.cams = Math.min(8, state.cams + 1); render(); });
$('khints').addEventListener('click', e => { const i = e.target.dataset.fix; if (i !== undefined && fixes[i]) { fixes[i].do(); render(); } });
$('kreset').addEventListener('click', () => { state = JSON.parse(JSON.stringify(START)); render(); });
$('ksend').addEventListener('click', () => {
  window.sceneoKonfigText = summary();
  const f = $('f'); if (f) f.dispatchEvent(new Event('input'));
  const k = $('kontakt'); if (k) k.scrollIntoView({ behavior: 'smooth' });
});
render();
})();
