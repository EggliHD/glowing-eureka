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
const GROUPS = [
  { id: 'zentrale', title: 'Zentrale', text: 'Das Gerät, auf dem Home Assistant läuft.', one: true, opts: [
    { id: 'pi5', n: 'Raspberry Pi 5', d: 'Sparsam und leise. Reicht für Licht, Heizung, Sensoren und ein bis zwei Kameras.', p: 140 },
    { id: 'green', n: 'Home Assistant Green', d: 'Fertiges Gerät: einstecken und loslegen. Für kleinere Wohnungen ohne Videoaufzeichnung.', p: 120 },
    { id: 'minipc', n: 'Mini-PC', d: 'Deutlich mehr Leistung. Für mehrere Kameras mit Aufzeichnung und viele Geräte.', p: 320 } ] },
  { id: 'kam', title: 'Kameras', text: 'Möchten Sie Kameras einbinden?', one: true, cam: 90, opts: [
    { id: 'nein', n: 'Keine Kameras', d: 'Lässt sich später jederzeit nachrüsten.', p: 0 },
    { id: 'live', n: 'Nur Livebild', d: 'Sie sehen die Kameras auf dem Dashboard, es wird nichts gespeichert.', p: 0 },
    { id: 'rec', n: 'Mit Aufzeichnung', d: 'Speichert, wenn eine Person zu sehen ist, und meldet es aufs Handy.', p: 150, ok: s => !isGreen(s), why: 'Aufzeichnung: braucht einen Raspberry Pi 5 oder Mini-PC.' } ],
    note: s => s.kam === 'rec' && isPi(s) ? 'Mit dem Raspberry Pi 5 sind höchstens zwei Kameras mit Aufzeichnung sinnvoll. Für mehr wählen Sie den Mini-PC.' : '' },
  { id: 'speicher', title: 'Speicher', text: 'Hier liegen Einstellungen, Verlauf und auf Wunsch die Videos Ihrer Kameras.', one: true, opts: [
    { id: 'g32', n: 'Eingebauter Speicher 32 GB', d: 'Im Gerät fest eingebaut und im Preis enthalten.', p: 0, ok: isGreen },
    { id: 'sd64', n: 'SD-Karte 64 GB', d: 'Günstigster Einstieg. Für kleine Anlagen ohne Kameras.', p: 15, ok: s => isPi(s) && !rec(s) },
    { id: 'p256', n: 'SSD 256 GB', d: 'Schneller und langlebiger als eine SD-Karte. Unsere Empfehlung.', p: 60, ok: s => isPi(s) && !rec(s) },
    { id: 'p500', n: 'SSD 500 GB', d: 'Platz für Videos von ein bis zwei Kameras über einige Tage.', p: 90, ok: s => isPi(s) && rec(s) },
    { id: 'p1000', n: 'SSD 1 TB', d: 'Für längere Aufbewahrung der Videos.', p: 130, ok: s => isPi(s) && rec(s) },
    { id: 'm256', n: 'SSD 256 GB', d: 'Eingebaut und im Preis des Mini-PC enthalten.', p: 0, ok: s => isMini(s) && !rec(s) },
    { id: 'm500', n: 'SSD 500 GB', d: 'Für wenige Kameras über einige Tage.', p: 40, ok: s => isMini(s) && rec(s) },
    { id: 'm1000', n: 'SSD 1 TB', d: 'Für mehrere Kameras oder längere Aufbewahrung.', p: 90, ok: s => isMini(s) && rec(s) },
    { id: 'm2000', n: 'SSD 2 TB', d: 'Für viele Kameras oder mehrere Wochen Aufbewahrung.', p: 170, ok: s => isMini(s) && rec(s) } ],
    note: s => isGreen(s) ? 'Der Home Assistant Green hat 32 GB fest eingebaut. Eine SSD lässt sich darin nicht einbauen.' : rec(s) ? 'Für die Videoaufzeichnung zeigen wir nur Speicher, der gross genug ist.' : '' },
  { id: 'funk', title: 'Funk', text: 'Je nachdem, welche Geräte Sie einbinden möchten. Mehrere sind möglich.', opts: [
    { id: 'zigbee', n: 'Zigbee-Stick', d: 'Für Zigbee-Geräte: Lampen, Steckdosen, Taster und Sensoren vieler Marken.', p: 35 },
    { id: 'zwave', n: 'Z-Wave-Stick', d: 'Für Z-Wave-Geräte, oft bei Schaltern, Storen und Türschlössern.', p: 45 },
    { id: 'thread', n: 'Thread und Matter', d: 'Für neuere Geräte mit dem Matter-Standard.', p: 35 },
    { id: 'bt', n: 'Bluetooth-Empfänger', d: 'Holt Bluetooth-Sensoren aus entfernten Räumen ins System.', p: 25 } ] },
  { id: 'extras', title: 'Extras', text: 'Was Ihr Smart Home zusätzlich können soll.', opts: [
    { id: 'tablet', n: 'Wandtablet mit Halterung', d: 'Fest montierter Bildschirm für das Dashboard.', p: 250 },
    { id: 'sprache', n: 'Sprachsteuerung ohne Cloud', d: 'Befehle per Stimme, die Verarbeitung bleibt bei Ihnen zu Hause.', p: 80, ok: s => !isGreen(s), why: 'Sprachsteuerung ohne Cloud: dafür ist der Home Assistant Green zu langsam.' },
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
const START = { zentrale: null, kam: null, cams: 1, speicher: null, picks: [], reached: 0 };
let state = JSON.parse(JSON.stringify(START));
const $ = id => document.getElementById(id);
const chf = n => n ? 'CHF ' + n.toLocaleString('de-CH') : 'inklusive';
const has = id => state.picks.includes(id);
const avail = g => g.opts.filter(o => !o.ok || o.ok(state));
const group = id => GROUPS.find(g => g.id === id);
const camMax = () => rec(state) && isPi(state) ? 2 : isGreen(state) ? 4 : 8;
/* Which steps are visible: each one appears once the one before it is answered. */
const visible = g => ({ zentrale: true, kam: !!state.zentrale, speicher: !!state.kam, funk: !!state.speicher,
  extras: !!state.speicher && state.reached >= 1, service: !!state.speicher && state.reached >= 2 })[g.id];

/* After every change: drop choices that no longer fit. */
function normalize() {
  if (state.kam && !avail(group('kam')).some(o => o.id === state.kam)) state.kam = 'live';
  state.cams = Math.min(Math.max(1, state.cams), camMax());
  if (state.kam) { const a = avail(group('speicher')); if (!a.some(o => o.id === state.speicher)) state.speicher = a.length === 1 ? a[0].id : null; }
  else state.speicher = null;
  const ok = new Set(GROUPS.filter(g => !g.one).flatMap(g => avail(g).map(o => o.id)));
  state.picks = state.picks.filter(p => ok.has(p));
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
    else if (g.one) { const o = g.opts.find(o => o.id === state[g.id]); if (o) l.push([o.n, o.p]); }
    else for (const o of g.opts) if (has(o.id)) l.push([o.n, o.p]);
    if (l.length) out.push([g.title, l]);
  }
  return out;
}
let fixes = [], shown = new Set();
function render(scrollTo) {
  normalize();
  const active = document.activeElement && document.activeElement.id;
  const vis = GROUPS.filter(visible);
  $('ksteps').innerHTML = vis.map((g, i) => {
    const a = avail(g), hidden = g.opts.filter(o => !a.includes(o) && o.why);
    const opts = a.map(o => `<label class="kopt${g.one ? '' : ' multi'}"><input type="${g.one ? 'radio' : 'checkbox'}" name="k-${g.id}" id="k-${o.id}" value="${o.id}"${(g.one ? state[g.id] === o.id : has(o.id)) ? ' checked' : ''}><b>${o.n}</b><small>${o.d}</small><i>${chf(o.p)}</i></label>`).join('');
    const cams = g.cam && state.kam && state.kam !== 'nein' ? `<div class="kstep"><button type="button" id="kminus" aria-label="Eine Kamera weniger"${state.cams <= 1 ? ' disabled' : ''}>−</button><output id="kcount">${state.cams}</output><button type="button" id="kplus" aria-label="Eine Kamera mehr"${state.cams >= camMax() ? ' disabled' : ''}>+</button><span>Kameras, je CHF ${g.cam}</span></div>` : '';
    const note = [g.note ? g.note(state) : '', ...hidden.map(o => 'Nicht verfügbar – ' + o.why)].filter(Boolean).map(t => `<p class="kinfo">${t}</p>`).join('');
    const next = (g.id === 'funk' && state.reached < 1) || (g.id === 'extras' && state.reached < 2) ? `<button class="btn" type="button" data-next="${g.id === 'funk' ? 1 : 2}">Weiter</button>` : '';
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
  const t = lines().map(([g, l]) => g + ': ' + l.map(([n, p]) => { sum += p; return n; }).join(', ')).join('\n');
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
