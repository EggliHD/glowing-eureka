/* Haupthaus 3D – custom Lovelace card for Home Assistant. No dependencies. */
const VERSION = '0.2.0';
const CUT = 1.2, H = 2.5, T = 0.14, MAXL = 32;
const SOLAR = 'sensor.solar_i1wcztnniafxq203jtcnzjp10aubugde_';
const L = (e, n) => ({ t: 'light', e, n });
const C = (n, i, c, svc, data, target) => ({ t: 'call', n, i, c, svc, data, target });
const V = (e, n, d) => ({ t: 'value', e, n, d });
const scene = (n, i, c, e) => C(n, i, c, 'scene.turn_on', null, { entity_id: e });
const domi = (n, i, c, s) => C(n, i, c, 'script.domi_szene', { szene: s });
const wled = (n, i, c, o) => C(n, i, c, 'select.select_option', { option: o }, { entity_id: 'select.wled_preset' });

/* ---------- House description (metres; x = length, z = depth, back wall at z = 0) ---------- */
const ROOMS = [
  { id: 'zimmer', name: 'Zimmer', floor: 'eg', rects: [[0, 0, 3.65, 4.2]], col: [.60, .47, .34], controls: [] },
  { id: 'bad', name: 'Bad', floor: 'eg', rects: [[3.65, 2.1, 7.8, 4.2]], col: [.50, .56, .62], light: 'light.bathroom', via: true,
    controls: [L('light.hue_lightstrip_plus_1', 'LED-Streifen'), L('light.hue_milliskin_spot_1b', 'Spot 1'), L('light.hue_milliskin_spot_2b', 'Spot 2'),
      L('light.hue_resonate_outdoor_wall_1', 'Wandlampe'), { t: 'head', n: 'Szenen' },
      scene('Rot/Dimm', 'mdi:brightness-4', '#e53935', 'scene.bathroom_papi'), scene('RGB', 'mdi:palette', '#9c27b0', 'scene.bathroom_rgb'),
      scene('Konzentrieren', 'mdi:target', '#4fc3f7', 'scene.bathroom_konzentrieren'), scene('Herbstgold', 'mdi:leaf-maple', '#ffb300', 'scene.bathroom_herbstgold'),
      scene('Kerzen', 'mdi:candle', '#ff9800', 'scene.bathroom_bathtub'), scene('Nachtlicht', 'mdi:weather-night', '#5c6bc0', 'scene.bathroom_nightlight'),
      scene('Rot/Warm', 'mdi:fire', '#ff5722', 'scene.bathroom_sex'), scene('Mood', 'mdi:heart-pulse', '#ec407a', 'scene.bathroom_bathroom_mood'),
      { t: 'head', n: 'Musik' }, { t: 'media', e: 'media_player.bathroom_echo_flex', n: 'Echo Bad' },
      { t: 'select', e: 'input_select.badezimmer_radio', n: 'Radio', play: 'script.badezimmer_radio_abspielen' }] },
  { id: 'gang', name: 'Gang', floor: 'eg', rects: [[3.65, 0, 7.8, 2.1], [7.8, 0, 11.4, 4.2]], anchor: [9.4, 2.6], col: [.58, .50, .40], light: 'light.hallway', via: true,
    controls: [L('light.hallway_1', 'Gang 1'), L('light.hallway_2', 'Gang 2'), L('light.hallway_3', 'Gang 3'), { t: 'head', n: 'Haustür' }, { t: 'lock', e: 'lock.front_front_door' }] },
  { id: 'kueche', name: 'Küche', floor: 'eg', rects: [[11.4, 0, 16, 4.2]], spill: [11.4, 0, 16, 8.6], col: [.56, .53, .50], light: 'light.kitchen', via: true,
    controls: [1, 2, 3, 4, 5, 6].map(i => L('light.kitchen_' + i, i === 4 ? 'Waschbecken' : 'Küche ' + i)) },
  { id: 'essen', name: 'Esszimmer', floor: 'eg', rects: [[11.4, 4.2, 16, 8.6]], spill: [11.4, 0, 16, 8.6], col: [.62, .49, .35], light: 'light.dining_room', via: true,
    controls: [1, 2, 3, 4].map(i => L('light.dining_' + i, 'Spot ' + i)) },
  { id: 'nati', name: 'Nati', floor: 'og', rects: [[0, 0, 4.9, 4.2]], col: [.63, .50, .40], light: 'light.wled',
    controls: [{ t: 'head', n: 'Effekte' }, wled('Glitzer Blau', 'mdi:shimmer', '#2196f3', 'Blue sparklys'), wled('Kerzen Lila', 'mdi:candle', '#9c27b0', 'Candle Multi purple'),
      wled('Feuer', 'mdi:fire', '#ff5722', 'Fire'), wled('Pink', 'mdi:heart', '#ec407a', 'Normal Pink'), wled('Lila gedimmt', 'mdi:weather-night', '#673ab7', 'Purple dimmed'),
      wled('Sonnenaufgang', 'mdi:weather-sunset-up', '#ffb300', 'Sunrise'), wled('Pink Welle', 'mdi:wave', '#f06292', 'pink wave')] },
  { id: 'galerie', name: 'Galerie', floor: 'og', rects: [[4.9, 0, 7, 4.2], [7, 1.05, 10.6, 4.2], [10.6, 0, 16, 4.2], [11.4, 4.2, 16, 8.6]], anchor: [13.2, 4.6], col: [.57, .49, .40], controls: [] },
  { id: 'domi', name: 'Domi', floor: 'og', rects: [[11.7, -3.6, 16, 0]], col: [.42, .40, .46], light: 'light.schlafzimmer_domi',
    controls: [L('light.sonoff_1001381ef7', 'Links'), L('light.sonoff_10013810e3', 'Rechts'), L('light.sonoff_1001381942', 'Bett'), L('light.sonoff_1001381873', 'Schrank'),
      L('light.sonoff_1001381dc6', 'Unterlicht'), L('light.bedroom', 'Decke'), L('light.pc_2', 'PC'), { t: 'head', n: 'Szenen' },
      domi('Hell', 'mdi:white-balance-sunny', '#fff3c4', 'hell'), domi('Chill', 'mdi:sofa', '#ff8c28', 'chill'), domi('Gaming', 'mdi:controller', '#8a2bff', 'gaming'),
      domi('Sunset', 'mdi:weather-sunset', '#ff5a00', 'sunset'), domi('Ozean', 'mdi:waves', '#0a7cff', 'ozean'), domi('Love', 'mdi:heart', '#ff1f6b', 'love'),
      domi('Lesen', 'mdi:book-open-variant', '#ffd296', 'lesen'), domi('Kino', 'mdi:movie-open', '#2f4bff', 'kino'), domi('Party', 'mdi:party-popper', '#ff00c8', 'party'),
      domi('Musik', 'mdi:music-note', '#22e4ff', 'musik'), domi('Nacht', 'mdi:weather-night', '#ff6a00', 'nacht'), domi('Aus', 'mdi:power', '#e53935', 'aus'),
      { t: 'head', n: 'Musik' }, { t: 'media', e: 'media_player.domi', n: 'Echo Domi' }] },
  { id: 'tuer', name: 'Haustür', floor: 'eg', pseudo: true, anchor: [8.7, 4.9], ay: 1.3, controls: [{ t: 'lock', e: 'lock.front_front_door' }] },
  { id: 'garten', name: 'Flutlicht', floor: 'out', pseudo: true, anchor: [3, 7.3], ay: 3.4, light: 'switch.scheinwerfer_garten', controls: [] },
  { id: 'solar', name: 'Solar', floor: 'og', pseudo: true, hausOnly: true, anchor: [5.5, 3.5], ay: 4.3,
    controls: [V(SOLAR + 'realtime_power', 'Leistung jetzt', 2), V(SOLAR + 'total_current_day_energy', 'Heute', 1), V(SOLAR + 'total_current_month_energy', 'Monat', 0),
      V(SOLAR + 'total_current_year_energy', 'Jahr', 0), V(SOLAR + 'total_lifetime_energy', 'Gesamt', 0), V(SOLAR + 'total_current_month_energy_cost', 'Ertrag Monat', 0)] },
  { id: 'wp', name: 'Wärmepumpe', floor: 'out', pseudo: true, anchor: [19.6, 6.6], ay: 1.9,
    controls: [V('sensor.vvm_500_room_temperature_bt50', 'Raum', 1), V('sensor.vvm_500_outdoor_temperature', 'Aussen', 1), V('sensor.vvm_500_hot_water_top_bt7', 'Warmwasser', 1),
      V('sensor.vvm_500_supply_line_bt2', 'Vorlauf', 1), V('sensor.vvm_500_return_line_bt3', 'Rücklauf', 1), V('sensor.vvm_500_el_current_power_consumption', 'Strom', 2),
      V('sensor.vvm_500_heat_capacity_eb101', 'Wärme', 1), V('sensor.warmepumpe_cop', 'COP', 1)] },
];
const SCENES = [['Normal', 'mdi:lightbulb-on', '#ffd9a0', 'normal'], ['Gedimmt', 'mdi:brightness-6', '#e0904a', 'gedimmt'], ['Warm', 'mdi:fireplace', '#ff9a2e', 'warm'],
  ['Nachtlicht', 'mdi:weather-night', '#c0601e', 'nacht'], ['Alles aus', 'mdi:power', '#e53935', 'aus']];
/* Light fixtures: s = spot [x,y,z], p = pendant, w = wall lamp, l = strip [x,y,z,x,y,z], o = outline rect [x1,z1,x2,z2,y] */
const FIX = [
  ['kueche', 'light.kitchen_1', 's', [11.95, 2.35, 1.5]], ['kueche', 'light.kitchen_2', 's', [13.2, 2.35, 0.95]], ['kueche', 'light.kitchen_3', 's', [15.0, 2.35, 0.95]],
  ['kueche', 'light.kitchen_5', 's', [13.4, 2.35, 3.3]], ['kueche', 'light.kitchen_6', 's', [14.9, 2.35, 3.0]], ['kueche', 'light.kitchen_4', 'l', [15.45, 1.5, 1.35, 15.45, 1.5, 2.15]],
  ['essen', 'light.dining_1', 's', [13.6, 2.35, 6.9]], ['essen', 'light.dining_2', 's', [14.2, 2.35, 6.5]], ['essen', 'light.dining_3', 's', [14.8, 2.35, 6.1]], ['essen', 'light.dining_4', 's', [12.6, 2.35, 7.6]],
  ['gang', 'light.hallway_1', 's', [5.6, 2.35, 1.05]], ['gang', 'light.hallway_2', 's', [9.0, 2.35, 1.7]], ['gang', 'light.hallway_3', 's', [8.7, 2.35, 3.2]],
  ['bad', 'light.hue_milliskin_spot_1b', 's', [6.1, 2.35, 3.3]], ['bad', 'light.hue_milliskin_spot_2b', 's', [7.1, 2.35, 3.3]],
  ['bad', 'light.hue_lightstrip_plus_1', 'l', [3.8, 1.02, 2.24, 5.2, 1.02, 2.24]], ['bad', 'light.hue_resonate_outdoor_wall_1', 'w', [3.78, 1.05, 3.15]],
  ['nati', 'light.wled', 'l', [0.3, 1.05, 0.14, 4.6, 1.05, 0.14]],
  ['domi', 'light.sonoff_10013810e3', 'l', [15.86, 2.2, -3.45, 15.86, 2.2, -0.15]], ['domi', 'light.sonoff_1001381ef7', 'l', [12.35, 2.2, -3.45, 12.35, 2.2, -0.15]],
  ['domi', 'light.sonoff_1001381dc6', 'l', [11.84, 0.08, -3.45, 11.84, 0.08, -0.15]], ['domi', 'light.sonoff_1001381873', 'l', [15.3, 1.0, -1.73, 15.3, 1.0, -0.45]],
  ['domi', 'light.sonoff_1001381942', 'o', [11.82, -3.08, 13.95, -2.08, 0.06]],
  ['domi', 'light.bedroom', 's', [13.8, 2.35, -1.95]], ['domi', 'light.bedroom', 's', [13.8, 2.35, -1.65]], ['domi', 'light.bedroom', 's', [13.8, 2.35, -1.35]],
  ['domi', 'light.pc_2', 'b', [11.9, 0.74, -1.55, 12.15, 1.2, -1.1]],
  ['garten', 'switch.scheinwerfer_garten', 'f', [3, 3.0, 7.3]],
];

/* ---------- tiny math ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mulS = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a, b, t) => a + (b - a) * t;
function persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
function lookAt(e, f, s, u) { const o = new Float32Array(16); o[0] = s[0]; o[1] = u[0]; o[2] = -f[0]; o[4] = s[1]; o[5] = u[1]; o[6] = -f[1]; o[8] = s[2]; o[9] = u[2]; o[10] = -f[2]; o[12] = -dot(s, e); o[13] = -dot(u, e); o[14] = dot(f, e); o[15] = 1; return o; }
function mat(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }

/* ---------- geometry builder (9 floats per vertex: pos, normal, colour) ---------- */
class Geo {
  constructor() { this.v = []; }
  tri(a, b, c, col, n) { n = n || norm(cross(sub(b, a), sub(c, a))); for (const p of [a, b, c]) this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2]); }
  quad(a, b, c, d, col, n) { n = n || norm(cross(sub(b, a), sub(d, a))); this.tri(a, b, c, col, n); this.tri(a, c, d, col, n); }
  box(x1, y1, z1, x2, y2, z2, col) { this.hexa([[x1, y1, z1], [x2, y1, z1], [x2, y1, z2], [x1, y1, z2], [x1, y2, z1], [x2, y2, z1], [x2, y2, z2], [x1, y2, z2]], col); }
  hexa(p, col) {
    const c = p.reduce((s, q) => add(s, q), [0, 0, 0]).map(v => v / 8);
    for (const f of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) {
      const q = f.map(i => p[i]); let n = norm(cross(sub(q[1], q[0]), sub(q[3], q[0])));
      if (dot(n, sub(q[0], c)) < 0) n = mulS(n, -1); this.quad(q[0], q[1], q[2], q[3], col, n);
    }
  }
  cyl(cx, cz, y0, y1, r, col, seg = 18, rz = r) {
    for (let i = 0; i < seg; i++) {
      const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832, p = [cx + Math.cos(a) * r, cz + Math.sin(a) * rz], q = [cx + Math.cos(b) * r, cz + Math.sin(b) * rz];
      this.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], col, norm([Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)]));
      this.tri([cx, y1, cz], [p[0], y1, p[1]], [q[0], y1, q[1]], col, [0, 1, 0]);
    }
  }
  data() { return new Float32Array(this.v); }
}

/* ---------- static house model ---------- */
function buildHouse() {
  const g = {}; for (const k of ['out', 'eg', 'egUp', 'og', 'ogUp', 'roof']) g[k] = new Geo();
  const picks = [], EXT = [.86, .85, .82], INT = [.78, .78, .77], WOOD = [.52, .38, .26], WHITE = [.9, .9, .9], DARK = [.2, .21, .23], FAB = [.36, .42, .52];
  // wall segment (axis aligned) with door gaps [from,to] measured along the segment
  const wall = (fl, x1, z1, x2, z2, col, gaps = []) => {
    const horiz = z1 === z2, a = horiz ? x1 : z1, b = horiz ? x2 : z2; let cur = a - T / 2;
    const seg = (s, e, y1, y2, G) => { if (e - s < .01) return; horiz ? G.box(s, y1, z1 - T / 2, e, y2, z1 + T / 2, col) : G.box(x1 - T / 2, y1, s, x1 + T / 2, y2, e, col); };
    for (const [s, e] of [...gaps, [b + T / 2, b + T / 2]]) { seg(cur, s, 0, CUT, g[fl]); seg(cur, s, CUT, H, g[fl + 'Up']); if (e > s) seg(s, e, 2.05, H, g[fl + 'Up']); cur = e; }
  };
  for (const r of ROOMS) if (!r.pseudo) for (const [x1, z1, x2, z2] of r.rects) { g[r.floor].box(x1, -.14, z1, x2, 0, z2, r.col); picks.push({ fl: r.floor, room: r.id, min: [x1, -.14, z1], max: [x2, .02, z2] }); }
  // ground + outside objects
  g.out.box(-3, -.3, -6, 24, -.16, 12, [.16, .21, .17]); g.out.box(-.6, -.18, -.6, 16.6, -.15, 9.2, [.3, .3, .3]);
  g.out.box(7.9, -.16, 4.3, 9.5, -.1, 6.2, [.42, .42, .42]);
  g.out.cyl(3, 7.3, -.16, 2.9, .06, DARK, 8); g.out.box(2.8, 2.9, 7.1, 3.2, 3.15, 7.5, DARK);
  picks.push({ fl: 'og', haus: true, room: 'solar', min: [.2, H, 2.1], max: [10.8, H + 1.9, 4.9] });
  g.out.box(18.9, -.16, 6.2, 20.3, 1.05, 7.0, [.82, .83, .84]); g.out.cyl(19.6, 7.02, .15, .85, .38, DARK, 20, .02); g.out.box(18.8, -.16, 6.1, 20.4, -.06, 7.1, [.4, .4, .4]);
  picks.push({ fl: 'out', room: 'wp', min: [18.8, 0, 6.1], max: [20.4, 1.1, 7.1] });
  picks.push({ fl: 'out', room: 'tuer', min: [8.1, 0, 4.0], max: [9.3, 2.1, 4.5] });
  // EG walls
  wall('eg', 0, 0, 16, 0, EXT); wall('eg', 16, 0, 16, 8.6, EXT); wall('eg', 11.4, 8.6, 16, 8.6, EXT); wall('eg', 11.4, 4.2, 11.4, 8.6, EXT);
  wall('eg', 0, 4.2, 11.4, 4.2, EXT, [[8.2, 9.2]]); wall('eg', 0, 0, 0, 4.2, EXT);
  wall('eg', 3.65, 0, 3.65, 4.2, INT, [[.6, 1.5]]); wall('eg', 3.65, 2.1, 7.8, 2.1, INT); wall('eg', 7.8, 2.1, 7.8, 4.2, INT, [[3.0, 3.85]]); wall('eg', 11.4, 1.9, 11.4, 4.2, INT);
  // EG furniture
  const e = g.eg;
  for (let i = 0; i < 14; i++) e.box(10.343 - i * .257, 0, .08, 10.6 - i * .257, (i + 1) * .2, 1.0, WOOD);
  e.box(.9, 0, .1, 2.7, .42, 2.15, FAB); e.box(1.0, .42, .18, 1.75, .54, .65, WHITE); e.box(1.85, .42, .18, 2.6, .54, .65, WHITE); e.box(.9, 0, .06, 2.7, .9, .12, WOOD);
  e.box(3.76, 0, 2.2, 5.2, .9, 2.85, WHITE); e.box(5.5, 0, 2.2, 5.95, .42, 2.85, WHITE); e.box(6.3, 0, 2.2, 7.4, .85, 2.75, WOOD); e.box(6.55, .85, 2.3, 7.15, .88, 2.65, WHITE);
  e.box(4.4, 0, 3.25, 6.4, .58, 4.1, WHITE); e.cyl(5.4, 3.68, .58, .6, .85, [.72, .82, .88], 24, .32);
  e.box(10.3, 0, 2.3, 11.3, .48, 4.05, WOOD);
  e.box(10.6, 0, .08, 11.55, 2.15, .75, [.3, .31, .33]); e.box(11.55, 0, .08, 15.92, .9, .75, [.3, .31, .33]); e.box(11.55, .9, .08, 15.92, .94, .78, [.8, .78, .74]);
  e.box(12.7, .94, .2, 13.4, .955, .65, [.05, .05, .06]); e.box(15.25, 0, .75, 15.92, .9, 3.0, [.3, .31, .33]); e.box(15.22, .9, .75, 15.92, .94, 3.0, [.8, .78, .74]); e.box(15.38, .94, 1.4, 15.8, .955, 2.1, [.6, .63, .66]);
  e.box(11.5, 0, 2.0, 12.4, .42, 5.6, FAB); e.box(11.5, .42, 2.0, 11.75, .82, 5.6, FAB);
  e.cyl(14.2, 6.5, .7, .76, .98, WOOD, 28); e.cyl(14.2, 6.5, 0, .7, .1, DARK, 8);
  for (let i = 0; i < 8; i++) { const a = i * .785 + .39; e.cyl(14.2 + Math.cos(a) * 1.42, 6.5 + Math.sin(a) * 1.42, 0, .46, .21, [.74, .7, .64], 10); }
  // OG walls + furniture
  wall('og', 0, 0, 11.7, 0, EXT); wall('og', 11.7, -3.6, 11.7, 0, EXT); wall('og', 11.7, -3.6, 16, -3.6, EXT); wall('og', 16, -3.6, 16, 8.6, EXT);
  wall('og', 11.4, 8.6, 16, 8.6, EXT); wall('og', 11.4, 4.2, 11.4, 8.6, EXT); wall('og', 0, 4.2, 11.4, 4.2, EXT); wall('og', 0, 0, 0, 4.2, EXT);
  wall('og', 11.7, 0, 16, 0, INT, [[13.1, 13.9]]); wall('og', 4.9, 0, 4.9, 4.2, INT, [[3.0, 3.9]]);
  const o = g.og;
  o.box(7, .0, 1.0, 10.6, .9, 1.05, WOOD);
  o.box(2.6, 0, .1, 4.0, .42, 2.15, [.6, .38, .5]); o.box(2.7, .42, .18, 3.25, .54, .6, WHITE); o.box(3.35, .42, .18, 3.9, .54, .6, WHITE);
  o.box(11.84, 0, -3.05, 13.9, .4, -2.1, [.26, .3, .42]); o.box(11.9, .4, -2.95, 12.4, .5, -2.2, WHITE);
  o.box(11.78, .68, -2.0, 12.45, .74, -.3, WOOD); o.box(15.38, 0, -1.73, 15.93, 2.1, -.45, [.34, .3, .28]);
  // gable roofs (local to OG layer)
  const R = [.22, .21, .22], roofX = (x1, x2, z1, z2, y, h) => { const m = (z1 + z2) / 2; g.roof.quad([x1, y, z1], [x2, y, z1], [x2, y + h, m], [x1, y + h, m], R); g.roof.quad([x1, y, z2], [x2, y, z2], [x2, y + h, m], [x1, y + h, m], R); g.roof.tri([x1, y, z1], [x1, y, z2], [x1, y + h, m], EXT); g.roof.tri([x2, y, z1], [x2, y, z2], [x2, y + h, m], EXT); };
  const roofZ = (x1, x2, z1, z2, y, h) => { const m = (x1 + x2) / 2; g.roof.quad([x1, y, z1], [x1, y, z2], [m, y + h, z2], [m, y + h, z1], R); g.roof.quad([x2, y, z1], [x2, y, z2], [m, y + h, z2], [m, y + h, z1], R); g.roof.tri([x1, y, z1], [x2, y, z1], [m, y + h, z1], EXT); g.roof.tri([x1, y, z2], [x2, y, z2], [m, y + h, z2], EXT); };
  roofX(-.7, 16.7, -.7, 4.9, H, 1.9); roofZ(10.8, 16.7, 4.2, 9.3, H, 1.7); roofZ(11.1, 16.7, -4.3, 0, H, 1.7); g.roof.box(8.6, H + 1.2, 1.2, 9.1, H + 2.5, 1.7, [.5, .45, .42]);
  const pn = norm([0, 2.8, 1.9]), P = t => [H + 1.9 * t + pn[1] * .05, 4.9 - 2.8 * t + pn[2] * .05]; // solar panels on the front slope
  for (let x = .2; x < 10.2; x += 1.06) for (const [a, b] of [[.07, .5], [.53, .96]]) { const A = P(a), B = P(b); g.roof.quad([x, A[0], A[1]], [x + 1, A[0], A[1]], [x + 1, B[0], B[1]], [x, B[0], B[1]], [.06, .09, .2], pn); }
  for (const r of ROOMS) if (r.floor === 'og' && !r.pseudo) for (const [x1, z1, x2, z2] of r.rects) g.ogUp.box(x1, H, z1, x2, H + .05, z2, EXT);
  for (const r of ROOMS) if (r.floor === 'eg' && !r.pseudo) for (const [x1, z1, x2, z2] of r.rects) g.egUp.box(x1, H, z1, x2, H + .1, z2, EXT);
  return { layers: Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.data()])), picks };
}

const VS = `attribute vec3 aP,aN,aC;uniform mat4 uVP;uniform vec3 uOff;varying vec3 vW,vN,vC;
void main(){vec3 w=aP+uOff;vW=w;vN=aN;vC=aC;gl_Position=uVP*vec4(w,1.);}`;
const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vW,vN,vC;uniform int uMode,uN;uniform vec3 uAmb,uSky,uSunDir,uSunCol,uLP[${MAXL}],uLC[${MAXL}],uLMin[${MAXL}],uLMax[${MAXL}];
void main(){
 if(uMode==1){gl_FragColor=vec4(vC,1.);return;}
 if(uMode==2){float a=pow(max(0.,1.-length(vN.xy)),2.4);gl_FragColor=vec4(vC*a,1.);return;}
 vec3 n=normalize(vN);vec3 l=mix(uAmb,uSky,n.y*.5+.5)+uSunCol*max(dot(n,uSunDir),0.);
 for(int i=0;i<${MAXL};i++){if(i>=uN)break;
  vec3 s=step(uLMin[i],vW)*step(vW,uLMax[i]);vec3 d=uLP[i]-vW;float di=length(d);float at=max(0.,1.-di/6.5);
  l+=uLC[i]*at*at*(max(dot(n,d/di),0.)*.7+.3)*s.x*s.y*s.z;}
 vec3 c=1.-exp(-vC*l*1.35);gl_FragColor=vec4(c,1.);}`;

const CSS = `:host{display:block;position:relative;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#1b2230,#0b0e14 75%);color:#e8ecf2;font-family:var(--primary-font-family,Roboto,system-ui,sans-serif);user-select:none;-webkit-user-select:none;--acc:#ffb74d}
canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}
.glass{background:rgba(20,25,34,.74);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.08);border-radius:16px}
.top{position:absolute;left:14px;top:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;pointer-events:none}
.top>*{pointer-events:auto}.info{padding:8px 14px;font-size:15px;display:flex;gap:14px;align-items:center}.info b{font-size:20px;font-weight:600}
.modes{display:flex;padding:4px;gap:2px}.modes button,.chip,.btn{font:inherit;color:inherit;border:0;background:transparent;cursor:pointer}
.modes button{padding:8px 14px;border-radius:12px;font-size:14px;opacity:.7}.modes button.on{background:var(--acc);color:#1a1205;opacity:1;font-weight:600}
.scenes{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:6px;padding:6px;max-width:calc(100% - 24px);overflow-x:auto}
.scenes button{font:inherit;color:inherit;border:0;background:rgba(255,255,255,.06);border-radius:12px;padding:10px 14px;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;min-width:74px;cursor:pointer;white-space:nowrap}
.scenes button:active,.chip:active,.btn:active{transform:scale(.95)}
.lab{position:absolute;left:0;top:0;transform:translate(-50%,-50%);padding:4px 10px;border-radius:999px;font-size:12.5px;white-space:nowrap;background:rgba(14,18,26,.72);border:1px solid rgba(255,255,255,.1);cursor:pointer;display:flex;gap:6px;align-items:center;will-change:transform}
.lab i{width:8px;height:8px;border-radius:50%;background:#555;display:inline-block}.lab.on i{box-shadow:0 0 8px currentColor}.lab.sel{border-color:var(--acc)}.lab small{opacity:.7;font-size:11.5px}
.panel{position:absolute;right:12px;top:12px;bottom:12px;width:330px;max-width:calc(100% - 24px);display:none;flex-direction:column;overflow:hidden}
.panel.open{display:flex}.ph{display:flex;align-items:center;padding:14px 16px 8px;gap:10px}.ph h2{margin:0;font-size:20px;font-weight:600;flex:1}
.pb{overflow-y:auto;padding:4px 14px 16px;display:flex;flex-direction:column;gap:8px}
.x{width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.08);font-size:18px}
.row{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.05);border-radius:12px;padding:8px 10px;flex-wrap:wrap}
.row.na{opacity:.4}.dot{width:14px;height:14px;border-radius:50%;background:#444;flex:none}.nm{flex:1;font-size:14px;cursor:pointer;min-width:0;overflow:hidden;text-overflow:ellipsis}
.sw{width:44px;height:26px;border-radius:13px;background:#3a4150;position:relative;flex:none;border:0;cursor:pointer;transition:background .2s}
.sw::after{content:'';position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#cfd5de;transition:transform .2s}.sw.on{background:var(--acc)}.sw.on::after{transform:translateX(18px);background:#fff}
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:22px;background:transparent;margin:0;flex-basis:100%}
input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:rgba(255,255,255,.16)}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;border-radius:50%;background:#fff;margin-top:-7px}
input[type=range]::-moz-range-track{height:6px;border-radius:3px;background:rgba(255,255,255,.16)}input[type=range]::-moz-range-thumb{width:20px;height:20px;border:0;border-radius:50%;background:#fff}
.head{font-size:12px;text-transform:uppercase;letter-spacing:.08em;opacity:.55;margin:8px 2px 0}
.chips{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.chip{background:rgba(255,255,255,.06);border-radius:12px;padding:10px 4px;font-size:12px;display:flex;flex-direction:column;align-items:center;gap:4px}
.vals{display:grid;grid-template-columns:1fr 1fr;gap:6px}.val{background:rgba(255,255,255,.05);border-radius:12px;padding:10px 12px}.val small{display:block;opacity:.6;font-size:12px}.val b{font-size:19px;font-weight:600}
.btn{background:rgba(255,255,255,.1);border-radius:12px;padding:12px;font-size:15px;width:100%}.btn.x{width:34px;padding:0;flex:none}.btn.red{background:#c62828}.btn.green{background:#2e7d32}
select{font:inherit;color:inherit;background:#232a36;border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:8px;flex:1;min-width:0}
.toast{position:absolute;left:50%;top:70px;transform:translateX(-50%);padding:8px 16px;font-size:14px;opacity:0;transition:opacity .25s;pointer-events:none}.toast.show{opacity:1}
.modal{position:absolute;inset:0;background:rgba(0,0,0,.55);display:none;align-items:center;justify-content:center}.modal.open{display:flex}.modal>div{padding:22px;width:300px;display:flex;flex-direction:column;gap:12px;text-align:center;font-size:16px}
.err{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:30px;text-align:center}
@media(max-width:700px){.panel{left:8px;right:8px;top:auto;bottom:8px;width:auto;max-height:58%}.scenes{display:none}.info span.opt{display:none}}`;

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

class Haupthaus3D extends HTMLElement {
  setConfig(c) { this._cfg = c || {}; }
  getCardSize() { return 12; }
  static getStubConfig() { return {}; }
  set hass(h) {
    const old = this._hass; this._hass = h; if (!this._ready) return;
    let ch = !old; if (!ch) for (const e of this._watch) if (old.states[e] !== h.states[e]) { ch = true; break; }
    if (ch) this._stateChanged();
  }
  connectedCallback() {
    if (!this._root) this._init();
    this._ro = new ResizeObserver(() => this._resize()); this._ro.observe(this);
    this._onWin = () => this._resize(); window.addEventListener('resize', this._onWin);
    this._clock = setInterval(() => this._top(), 20000); this._resize();
  }
  disconnectedCallback() { this._ro && this._ro.disconnect(); window.removeEventListener('resize', this._onWin); clearInterval(this._clock); cancelAnimationFrame(this._raf); this._raf = 0; }

  _init() {
    const r = this._root = this.attachShadow({ mode: 'open' });
    r.innerHTML = `<style>${CSS}</style><canvas></canvas><div class="labels"></div>
<div class="top"><div class="info glass"></div><div class="modes glass">${[['all', 'Alle'], ['eg', 'EG'], ['og', 'OG'], ['haus', 'Haus']].map(m => `<button data-mode="${m[0]}">${m[1]}</button>`).join('')}</div></div>
<div class="scenes glass">${SCENES.map(s => `<button data-scene="${s[3]}"><ha-icon icon="${s[1]}" style="color:${s[2]}"></ha-icon>${s[0]}</button>`).join('')}</div>
<div class="panel glass"><div class="ph"><h2></h2><button class="sw main" data-act="main"></button><button class="btn x" data-act="close">✕</button></div><div class="pb"></div></div>
<div class="toast glass"></div><div class="modal"><div class="glass"><span>Haustür wirklich öffnen?</span><button class="btn red" data-act="unlock">Ja, öffnen</button><button class="btn" data-act="cancel">Abbrechen</button></div></div>`;
    this._cv = r.querySelector('canvas'); this._labels = r.querySelector('.labels'); this._panel = r.querySelector('.panel');
    this._watch = new Set(['sun.sun', 'sensor.vvm_500_outdoor_temperature', 'sensor.vvm_500_room_temperature_bt50', 'lock.front_front_door', 'sensor.vvm_500_current_compressor_frequency_eb101']);
    for (const rm of ROOMS) { if (rm.light) this._watch.add(rm.light); for (const c of rm.controls) c.e && this._watch.add(c.e); }
    for (const f of FIX) this._watch.add(f[1]);
    this._rooms = Object.fromEntries(ROOMS.map(x => [x.id, x]));
    this._mode = 'all'; this._off = { og: [0, 6.2, -1.5] }; this._offGoal = this._off.og.slice();
    this._cam = { yaw: -.72, pitch: .62, dist: 34, tgt: [9.5, 2.6, 2.2] }; this._camGoal = null;
    const gl = this._gl = this._cv.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) { r.innerHTML += '<div class="err">Dieses Gerät unterstützt kein WebGL.</div>'; return; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = this._prog = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    this._u = {}; for (const n of ['uVP', 'uOff', 'uMode', 'uN', 'uAmb', 'uSky', 'uSunDir', 'uSunCol', 'uLP', 'uLC', 'uLMin', 'uLMax']) this._u[n] = gl.getUniformLocation(p, n);
    this._a = ['aP', 'aN', 'aC'].map(n => gl.getAttribLocation(p, n)); this._a.forEach(a => gl.enableVertexAttribArray(a));
    const house = buildHouse(); this._picks = house.picks; this._buf = {};
    for (const [k, d] of Object.entries(house.layers)) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); this._buf[k] = { b, n: d.length / 9 }; }
    this._dyn = gl.createBuffer(); this._halo = gl.createBuffer();
    this._fix = FIX.map(([room, e, type, p]) => ({ room: this._rooms[room], e, type, p }));
    for (const rm of ROOMS) { const d = document.createElement('div'); d.className = 'lab'; d.dataset.room = rm.id; this._labels.appendChild(d); rm._lab = d; }
    this._events(); this._ready = true; this._setMode('all', true); if (this._hass) this._stateChanged();
  }

  /* ---------- state ---------- */
  _st(e) { return this._hass && this._hass.states[e]; }
  _isOn(e) { const s = this._st(e); return !!s && (s.state === 'on' || s.state === 'playing'); }
  _rgb(e) {
    const s = this._st(e); if (!s || s.state !== 'on') return null; const a = s.attributes, c = a.rgb_color || [255, 214, 170];
    const b = a.brightness != null ? a.brightness / 255 : 1; return { c: [c[0] / 255, c[1] / 255, c[2] / 255], b };
  }
  _call(svc, data, target) { const [d, s] = svc.split('.'); return this._hass.callService(d, s, data || {}, target); }
  _toggle(e) { const d = e.split('.')[0]; this._call((d === 'light' || d === 'switch' ? d : 'homeassistant') + '.toggle', { entity_id: e }); }
  _toast(t) { const el = this._root.querySelector('.toast'); el.textContent = t; el.classList.add('show'); clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.remove('show'), 1600); }
  _name(e) { for (const r of ROOMS) for (const c of r.controls) if (c.e === e) return c.n; const s = this._st(e); return s ? s.attributes.friendly_name || e : e; }
  _stateChanged() { this._fxDirty = true; this._top(); this._labelText(); if (this._sel && !this._drag) this._renderPanel(); this._req(); }
  _top() {
    if (!this._ready) return; const d = new Date(), n = v => { const s = this._st(v); return s && !isNaN(s.state) ? (+s.state).toFixed(1) : null; };
    const o = n('sensor.vvm_500_outdoor_temperature'), i = n('sensor.vvm_500_room_temperature_bt50'), l = this._st('lock.front_front_door');
    const lock = !l ? '' : l.state === 'locked' ? '🔒 Tür zu' : l.state === 'jammed' ? '⚠️ Tür blockiert' : l.state === 'unavailable' ? '' : '🔓 Tür offen';
    this._root.querySelector('.info').innerHTML = `<b>${d.toTimeString().slice(0, 5)}</b><span class="opt">${['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}.</span>${o ? `<span>🌡️ ${o}°</span>` : ''}${i ? `<span class="opt">🏠 ${i}°</span>` : ''}${lock ? `<span>${lock}</span>` : ''}`;
    const sp = this._st(SOLAR + 'realtime_power'); if (sp && !isNaN(sp.state)) this._root.querySelector('.info').insertAdjacentHTML('beforeend', `<span data-room="solar" style="cursor:pointer">☀️ ${(+sp.state).toFixed(2)} kW</span>`);
  }
  _labelText() {
    for (const r of ROOMS) {
      let extra = '', on = false, col = '#555';
      if (r.light) { on = this._isOn(r.light); const c = this._rgb(r.light); col = on ? (c ? `rgb(${c.c.map(v => Math.round(v * 255))})` : '#ffd6aa') : '#555'; }
      if (r.id === 'solar') { const s = this._st(SOLAR + 'realtime_power'); if (s && !isNaN(s.state)) { extra = (+s.state).toFixed(2) + ' kW'; on = +s.state > 0; col = '#ffc107'; } }
      if (r.id === 'wp') { const s = this._st('sensor.vvm_500_current_compressor_frequency_eb101'); on = !!s && +s.state > 0; extra = on ? 'läuft' : 'Pause'; col = '#ff7043'; }
      if (r.id === 'tuer') { const s = this._st('lock.front_front_door'); on = !!s && s.state !== 'locked'; extra = s ? (s.state === 'locked' ? 'zu' : 'offen') : ''; col = on ? '#ef5350' : '#66bb6a'; }
      r._lab.className = 'lab' + (on ? ' on' : '') + (this._sel === r.id ? ' sel' : ''); r._lab.style.color = on || r.id === 'tuer' ? col : '';
      r._lab.innerHTML = `<i style="background:${on || r.id === 'tuer' ? col : '#555'}"></i><span style="color:#e8ecf2">${esc(r.name)}</span>${extra ? `<small style="color:#e8ecf2">${extra}</small>` : ''}`;
    }
  }

  /* ---------- side panel ---------- */
  _select(id) { this._sel = id; this._panel.classList.toggle('open', !!id); if (id) this._renderPanel(); this._labelText(); this._fxDirty = true; this._req(); }
  _renderPanel() {
    const r = this._rooms[this._sel]; if (!r) return; this._calls = [];
    this._panel.querySelector('h2').textContent = r.name; const m = this._panel.querySelector('.main');
    m.style.display = r.light ? '' : 'none'; m.classList.toggle('on', !!r.light && this._isOn(r.light));
    let h = '', chips = '', vals = ''; const flush = () => { if (chips) h += `<div class="chips">${chips}</div>`; if (vals) h += `<div class="vals">${vals}</div>`; chips = vals = ''; };
    const slider = (e, s) => { const m = (s.attributes.supported_color_modes || []); return s.state === 'on' && !(m.length === 1 && m[0] === 'onoff') ? `<input type="range" min="1" max="255" value="${s.attributes.brightness || 255}" data-act="bri" data-e="${e}">` : ''; };
    if (r.light && r.light.startsWith('light.')) { const s = this._st(r.light); if (s) h += slider(r.light, s) && `<div class="row"><span class="nm" data-act="more" data-e="${r.light}">Alle Lichter · Farbe</span>${slider(r.light, s)}</div>`; }
    for (const c of r.controls) {
      const s = c.e && this._st(c.e); if (c.t !== 'call') { if (chips) flush(); } if (c.t !== 'value') { if (vals) flush(); }
      if (c.t === 'head') h += `<div class="head">${esc(c.n)}</div>`;
      else if (c.t === 'call') { this._calls.push(c); chips += `<button class="chip" data-act="call" data-i="${this._calls.length - 1}"><ha-icon icon="${c.i}" style="color:${c.c}"></ha-icon>${esc(c.n)}</button>`; }
      else if (c.t === 'light') { const na = !s || s.state === 'unavailable', col = this._rgb(c.e);
        h += `<div class="row${na ? ' na' : ''}"><span class="dot" style="${col ? `background:rgb(${col.c.map(v => Math.round(v * 255))});box-shadow:0 0 8px rgb(${col.c.map(v => Math.round(v * 255))})` : ''}"></span><span class="nm" data-act="more" data-e="${c.e}">${esc(c.n)}</span><button class="sw${s && s.state === 'on' ? ' on' : ''}" data-act="toggle" data-e="${c.e}"></button>${s ? slider(c.e, s) : ''}</div>`; }
      else if (c.t === 'value') { const u = s ? s.attributes.unit_of_measurement || '' : ''; vals += `<div class="val" data-act="more" data-e="${c.e}"><small>${esc(c.n)}</small><b>${s && !isNaN(s.state) ? (+s.state).toFixed(c.d) : '–'}</b> ${esc(u)}</div>`; }
      else if (c.t === 'media') { const pl = s && s.state === 'playing', t = s && s.attributes.media_title;
        h += `<div class="row${!s || s.state === 'unavailable' ? ' na' : ''}"><span class="nm" data-act="more" data-e="${c.e}">${esc(t ? t + (s.attributes.media_artist ? ' – ' + s.attributes.media_artist : '') : c.n)}</span><button class="btn x" data-act="play" data-e="${c.e}">${pl ? '❚❚' : '▶'}</button><input type="range" min="0" max="100" value="${s ? Math.round((s.attributes.volume_level || 0) * 100) : 0}" data-act="vol" data-e="${c.e}"></div>`; }
      else if (c.t === 'select') h += `<div class="row"><select data-act="sel" data-e="${c.e}">${(s ? s.attributes.options || [] : []).map(o => `<option${o === s.state ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select><button class="btn x" data-act="run" data-e="${c.play}">▶</button></div>`;
      else if (c.t === 'lock') { const lk = s && s.state === 'locked'; h += `<button class="btn ${lk ? 'red' : 'green'}" data-act="${lk ? 'askunlock' : 'lock'}" data-e="${c.e}">${lk ? '🔓 Tür öffnen' : '🔒 Tür schliessen'}</button>`; }
    }
    flush(); if (!h) h = '<div class="head">Hier ist noch nichts verknüpft.</div>';
    this._panel.querySelector('.pb').innerHTML = h;
  }
  _roomToggle(r) { if (!r.light) return; if (r.via) this._call('script.haupthaus_raum_schalten', { licht: r.light }); else this._toggle(r.light); }
  _more(e) { this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: e }, bubbles: true, composed: true })); }

  /* ---------- input ---------- */
  _events() {
    const r = this._root, cv = this._cv, P = new Map(); let moved = 0, t0 = 0, lp = 0, last = null, pinch = 0;
    r.addEventListener('click', ev => {
      const el = ev.target.closest('[data-act],[data-mode],[data-scene],[data-room]'); if (!el || !this._hass) return; const d = el.dataset, e = d.e;
      if (d.mode) return this._setMode(d.mode); if (d.scene) { this._call('script.turn_on', {}, { entity_id: 'script.haupthaus_licht_' + d.scene }); return this._toast(el.textContent); }
      if (d.room) return this._select(this._sel === d.room ? null : d.room);
      const a = d.act; if (a === 'close') this._select(null); else if (a === 'main') this._roomToggle(this._rooms[this._sel]); else if (a === 'toggle') this._toggle(e); else if (a === 'more') this._more(e);
      else if (a === 'call') { const c = this._calls[+d.i]; this._call(c.svc, c.data, c.target); this._toast(c.n); } else if (a === 'play') this._call('media_player.media_play_pause', {}, { entity_id: e });
      else if (a === 'run') this._call('script.turn_on', {}, { entity_id: e }); else if (a === 'lock') this._call('lock.lock', {}, { entity_id: e });
      else if (a === 'askunlock') r.querySelector('.modal').classList.add('open'); else if (a === 'cancel') r.querySelector('.modal').classList.remove('open');
      else if (a === 'unlock') { r.querySelector('.modal').classList.remove('open'); this._call('lock.unlock', {}, { entity_id: 'lock.front_front_door' }); this._toast('Tür wird geöffnet'); }
    });
    r.addEventListener('pointerdown', ev => { if (ev.target.matches('input[type=range]')) this._drag = true; });
    r.addEventListener('change', ev => {
      const d = ev.target.dataset; this._drag = false; if (!d.act) return;
      if (d.act === 'bri') this._call('light.turn_on', { brightness: +ev.target.value }, { entity_id: d.e }); else if (d.act === 'vol') this._call('media_player.volume_set', { volume_level: ev.target.value / 100 }, { entity_id: d.e });
      else if (d.act === 'sel') this._call(d.e.split('.')[0] + '.select_option', { option: ev.target.value }, { entity_id: d.e });
    });
    cv.addEventListener('pointerdown', ev => { cv.setPointerCapture(ev.pointerId); P.set(ev.pointerId, [ev.clientX, ev.clientY]); this._camGoal = null;
      if (P.size === 1) { moved = 0; t0 = Date.now(); last = [ev.clientX, ev.clientY]; clearTimeout(lp); lp = setTimeout(() => { if (moved < 8 && P.size === 1) { const h = this._pick(last[0], last[1]); if (h && h.fix) { moved = 99; this._more(h.fix.e); } } }, 550); } else pinch = 0; });
    cv.addEventListener('pointermove', ev => {
      if (!P.has(ev.pointerId)) return; const prev = P.get(ev.pointerId), dx = ev.clientX - prev[0], dy = ev.clientY - prev[1]; P.set(ev.pointerId, [ev.clientX, ev.clientY]); const c = this._cam;
      if (P.size === 1) { moved += Math.abs(dx) + Math.abs(dy); if (moved < 8) return; if (ev.buttons === 2 || ev.shiftKey) this._pan(dx, dy); else { c.yaw -= dx * .006; c.pitch = Math.min(1.5, Math.max(.12, c.pitch + dy * .005)); } }
      else if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) c.dist = Math.min(90, Math.max(6, c.dist * pinch / d)); pinch = d; this._pan(dx / 2, dy / 2); moved = 99; }
      this._req();
    });
    const up = ev => { if (!P.delete(ev.pointerId)) return; clearTimeout(lp); pinch = 0; if (P.size === 0 && moved < 8 && Date.now() - t0 < 500 && ev.type === 'pointerup') this._tap(ev.clientX, ev.clientY); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', ev => ev.preventDefault());
    cv.addEventListener('wheel', ev => { ev.preventDefault(); this._camGoal = null; this._cam.dist = Math.min(90, Math.max(6, this._cam.dist * (1 + Math.sign(ev.deltaY) * .08))); this._req(); }, { passive: false });
  }
  _pan(dx, dy) { const c = this._cam, k = c.dist * .0016, s = [Math.cos(c.yaw), 0, -Math.sin(c.yaw)], f = [Math.sin(c.yaw), 0, Math.cos(c.yaw)]; c.tgt = add(c.tgt, add(mulS(s, -dx * k), mulS(f, -dy * k * 1.4))); }
  _tap(x, y) {
    if (!this._hass) return; const h = this._pick(x, y);
    if (!h) return this._mode === 'haus' ? this._setMode('all') : this._select(null);
    if (h.fix) { this._toggle(h.fix.e); return this._toast(this._name(h.fix.e) + (this._isOn(h.fix.e) ? ' aus' : ' an')); }
    this._select(h.room);
  }
  _vis(fl) { const m = this._mode; return fl === 'out' || (fl === 'eg' ? m !== 'og' : m !== 'eg'); }
  _offs(fl) { return fl === 'og' ? this._off.og : [0, 0, 0]; }
  _pick(cx, cy) {
    const b = this._cv.getBoundingClientRect(), { pos, f, s, u, th, asp } = this._camBasis();
    const nx = (cx - b.left) / b.width * 2 - 1, ny = 1 - (cy - b.top) / b.height * 2, dir = norm(add(f, add(mulS(s, nx * th * asp), mulS(u, ny * th))));
    const hit = (mn, mx) => { let t1 = 0, t2 = 1e9; for (let i = 0; i < 3; i++) { const a = (mn[i] - pos[i]) / dir[i], c = (mx[i] - pos[i]) / dir[i]; t1 = Math.max(t1, Math.min(a, c)); t2 = Math.min(t2, Math.max(a, c)); } return t1 <= t2 ? t1 : -1; };
    let best = null, bt = 1e9; const haus = this._mode === 'haus';
    if (!haus) for (const fx of this._fix) { if (!this._vis(fx.room.floor) || !fx.bb) continue; const t = hit(fx.bb[0], fx.bb[1]); if (t >= 0 && t < bt) { bt = t; best = { fix: fx }; } }
    if (best) return best;
    for (const p of this._picks) { if (!this._vis(p.fl) || (haus ? p.fl !== 'out' && !p.haus : p.haus)) continue; const o = this._offs(p.fl), t = hit(add(p.min, o), add(p.max, o)); if (t >= 0 && t < bt) { bt = t; best = { room: p.room }; } }
    return best;
  }

  /* ---------- view modes / camera ---------- */
  _setMode(m, instant) {
    this._mode = m; this._offGoal = m === 'all' ? [0, 6.2, -1.5] : m === 'haus' ? [0, 2.8, 0] : [0, 0, 0];
    const g = { all: [34, [9.5, 2.6, 2.2]], eg: [27, [9.5, 0, 3.2]], og: [27, [9.5, 0, 1.4]], haus: [34, [9.5, 2.6, 2.4]] }[m]; this._camGoal = { dist: g[0], tgt: g[1] };
    if (instant) { this._off.og = this._offGoal.slice(); this._cam.dist = g[0]; this._cam.tgt = g[1].slice(); this._camGoal = null; }
    this._root.querySelectorAll('.modes button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
    if (this._sel && !this._vis(this._rooms[this._sel].floor)) this._select(null); this._fxDirty = true; this._req();
  }
  _camBasis() {
    const c = this._cam, w = this._cv.clientWidth || 1, h = this._cv.clientHeight || 1, asp = w / h, fit = Math.max(1, 1.45 / asp);
    const dir = [Math.cos(c.pitch) * Math.sin(c.yaw), Math.sin(c.pitch), Math.cos(c.pitch) * Math.cos(c.yaw)], pos = add(c.tgt, mulS(dir, c.dist * fit));
    const f = mulS(dir, -1), s = norm(cross(f, [0, 1, 0])), u = cross(s, f); return { pos, f, s, u, th: Math.tan(.3), asp };
  }
  _resize() {
    if (!this._ready) return; const top = this.getBoundingClientRect().top; this.style.height = Math.max(320, window.innerHeight - Math.max(0, top)) + 'px';
    const d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(this.clientWidth * d), h = Math.round(this.clientHeight * d);
    if (w && h && (this._cv.width !== w || this._cv.height !== h)) { this._cv.width = w; this._cv.height = h; } this._req();
  }
  _req() { if (!this._raf && this._ready && this.isConnected) this._raf = requestAnimationFrame(() => { this._raf = 0; this._draw(); }); }

  /* ---------- dynamic geometry: fixtures, door, selection ---------- */
  _buildFx() {
    const g = new Geo(), lights = [], halos = [], OFF = [.2, .21, .24];
    for (const fx of this._fix) {
      const fl = fx.room.floor; if (!this._vis(fl)) { fx.bb = null; continue; }
      const o = this._offs(fl), s = this._st(fx.e), p = fx.p; let col = OFF, lc = null, bri = 0;
      if (s && s.state === 'on') { const c = fx.e.startsWith('light.') ? this._rgb(fx.e) : { c: [1, .95, .85], b: 1 }; bri = c.b; lc = c.c; col = c.c.map(v => Math.min(1, v * .75 + .35)); }
      else if (!s || s.state === 'unavailable') col = [.28, .14, .14];
      let pts = [], mn, mx, pw = 1.2, hs = .45;
      if (fx.type === 's' || fx.type === 'p' || fx.type === 'w' || fx.type === 'f') {
        const q = add(p, o); pts = [q];
        if (fx.type === 's') g.cyl(q[0], q[2], q[1], q[1] + .05, .11, col, 12);
        else if (fx.type === 'p') { g.cyl(q[0], q[2], q[1], q[1] + .16, .12, col, 12); g.box(q[0] - .01, q[1] + .16, q[2] - .01, q[0] + .01, q[1] + .75, q[2] + .01, OFF); }
        else if (fx.type === 'w') g.box(q[0], q[1] - .12, q[2] - .12, q[0] + .07, q[1] + .12, q[2] + .12, col);
        else { g.box(q[0] - .22, q[1] - .1, q[2] - .28, q[0] + .22, q[1] + .12, q[2] - .2, col); pw = 3; hs = .9; pts = [add(q, [0, 0, -1.2])]; }
        mn = sub(q, [.32, .3, .32]); mx = add(q, [.32, .3, .32]);
      } else if (fx.type === 'l') {
        const a = add(p.slice(0, 3), o), b = add(p.slice(3), o); g.box(Math.min(a[0], b[0]) - .03, a[1] - .03, Math.min(a[2], b[2]) - .03, Math.max(a[0], b[0]) + .03, a[1] + .03, Math.max(a[2], b[2]) + .03, col);
        pts = [.2, .5, .8].map(t => [lerp(a[0], b[0], t), a[1], lerp(a[2], b[2], t)]); pw = .6; hs = .5; mn = [Math.min(a[0], b[0]) - .25, a[1] - .25, Math.min(a[2], b[2]) - .25]; mx = [Math.max(a[0], b[0]) + .25, a[1] + .25, Math.max(a[2], b[2]) + .25];
      } else if (fx.type === 'o') {
        const [x1, z1, x2, z2, y] = p, Y = y + o[1], w = .04; for (const [a, b, c, d] of [[x1, z1, x2, z1 + w], [x1, z2 - w, x2, z2], [x1, z1, x1 + w, z2], [x2 - w, z1, x2, z2]]) g.box(a + o[0], Y - .03, b + o[2], c + o[0], Y + .03, d + o[2], col);
        pts = [[(x1 + x2) / 2 + o[0], Y + .25, z2 + .3 + o[2]], [x2 + .3 + o[0], Y + .25, (z1 + z2) / 2 + o[2]]]; pw = .6; mn = [x1 + o[0], Y - .1, z1 + o[2]]; mx = [x2 + o[0], Y + .5, z2 + o[2]];
      } else { g.box(p[0] + o[0], p[1] + o[1], p[2] + o[2], p[3] + o[0], p[4] + o[1], p[5] + o[2], lc ? [.3, .9, 1] : [.08, .08, .1]); const q = add([(p[0] + p[3]) / 2, p[4], (p[2] + p[5]) / 2], o); pts = [q]; pw = .5; if (lc) lc = [.3, .9, 1]; mn = sub(q, [.3, .5, .35]); mx = add(q, [.3, .3, .35]); }
      fx.bb = [mn, mx];
      if (lc) {
        const rc = fx.room.spill || (fx.room.rects ? fx.room.rects.find(r => p[0] >= r[0] - .2 && p[0] <= r[2] + .2 && p[fx.type === 'o' ? 1 : 2] >= r[1] - .2 && p[fx.type === 'o' ? 1 : 2] <= r[3] + .2) || fx.room.rects[0] : [-14, -16, 36, 22]);
        const k = (.3 + .7 * bri) * pw / Math.sqrt(pts.length); for (const q of pts) { lights.push({ p: q, c: mulS(lc, k), mn: [rc[0] + o[0], o[1] - .4, rc[1] + o[2]], mx: [rc[2] + o[0], o[1] + 2.9, rc[3] + o[2]] }); halos.push({ p: q, c: mulS(lc, .2 + .3 * bri), s: hs }); }
      }
    }
    if (this._mode !== 'og') { const l = this._st('lock.front_front_door'), c = !l || l.state === 'unavailable' ? [.4, .4, .4] : l.state === 'locked' ? [.2, .62, .3] : [.85, .25, .2]; g.box(8.22, 0, 4.16, 9.18, this._mode === 'haus' ? 2.05 : CUT, 4.24, c); }
    const sel = this._rooms[this._sel]; if (sel && sel.rects && this._vis(sel.floor)) { const o = this._offs(sel.floor), A = [1, .72, .3], w = .06; for (const [x1, z1, x2, z2] of sel.rects) for (const [a, b, c, d] of [[x1, z1, x2, z1 + w], [x1, z2 - w, x2, z2], [x1, z1, x1 + w, z2], [x2 - w, z1, x2, z2]]) g.box(a + o[0], o[1], b + o[2], c + o[0], o[1] + .03, d + o[2], A); }
    const gl = this._gl; gl.bindBuffer(gl.ARRAY_BUFFER, this._dyn); gl.bufferData(gl.ARRAY_BUFFER, g.data(), gl.DYNAMIC_DRAW); this._dynN = g.v.length / 9;
    this._lights = lights.slice(0, MAXL); this._halos = halos; this._fxDirty = false;
  }

  /* ---------- render ---------- */
  _draw() {
    const gl = this._gl; if (!gl || !this._cv.width) return; let anim = false;
    for (let i = 0; i < 3; i++) { const d = this._offGoal[i] - this._off.og[i]; if (Math.abs(d) > .005) { this._off.og[i] += d * .16; anim = true; this._fxDirty = true; } else this._off.og[i] = this._offGoal[i]; }
    if (this._camGoal) { const c = this._cam, g = this._camGoal; let d = Math.abs(g.dist - c.dist); c.dist = lerp(c.dist, g.dist, .14); for (let i = 0; i < 3; i++) { d += Math.abs(g.tgt[i] - c.tgt[i]); c.tgt[i] = lerp(c.tgt[i], g.tgt[i], .14); } if (d < .02) this._camGoal = null; else anim = true; }
    if (this._fxDirty) this._buildFx();
    const { pos, f, s, u, asp } = this._camBasis(), vp = mat(persp(.6, asp, .5, 300), lookAt(pos, f, s, u)), U = this._u;
    gl.viewport(0, 0, this._cv.width, this._cv.height); gl.clearColor(.047, .06, .085, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
    const night = !this._hass || !this._st('sun.sun') || this._st('sun.sun').state === 'below_horizon';
    gl.uniformMatrix4fv(U.uVP, false, vp); gl.uniform3fv(U.uAmb, night ? [.13, .14, .19] : [.30, .29, .28]); gl.uniform3fv(U.uSky, night ? [.30, .32, .41] : [.58, .60, .64]);
    gl.uniform3fv(U.uSunDir, norm([-.4, .8, .45])); gl.uniform3fv(U.uSunCol, night ? [.07, .08, .12] : [.42, .40, .34]);
    const Ls = this._lights || [], n = Ls.length, arr = k => { const a = new Float32Array(MAXL * 3); Ls.forEach((l, i) => a.set(l[k], i * 3)); return a; };
    gl.uniform1i(U.uN, n); gl.uniform3fv(U.uLP, arr('p')); gl.uniform3fv(U.uLC, arr('c')); gl.uniform3fv(U.uLMin, arr('mn')); gl.uniform3fv(U.uLMax, arr('mx'));
    const bind = b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); this._a.forEach((a, i) => gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, i * 12)); };
    const layer = (k, off) => { bind(this._buf[k].b); gl.uniform3fv(U.uOff, off); gl.drawArrays(gl.TRIANGLES, 0, this._buf[k].n); };
    const m = this._mode, haus = m === 'haus', og = this._off.og; gl.uniform1i(U.uMode, 0); layer('out', [0, 0, 0]);
    if (m !== 'og') { layer('eg', [0, 0, 0]); if (haus) layer('egUp', [0, 0, 0]); }
    if (m !== 'eg') { layer('og', og); if (haus) { layer('ogUp', og); layer('roof', og); } }
    gl.uniform1i(U.uMode, 1); gl.uniform3fv(U.uOff, [0, 0, 0]); bind(this._dyn); gl.drawArrays(gl.TRIANGLES, 0, this._dynN || 0);
    if (this._halos.length) {
      const g = new Geo(); for (const h of this._halos) { const a = mulS(s, h.s), b = mulS(u, h.s), P = h.p, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [add(P, add(mulS(a, x), mulS(b, y))), [x, y, 0]]); for (const i of [0, 1, 2, 0, 2, 3]) g.v.push(...q[i][0], ...q[i][1], ...h.c); }
      gl.uniform1i(U.uMode, 2); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); bind(this._halo); gl.bufferData(gl.ARRAY_BUFFER, g.data(), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, g.v.length / 9); gl.depthMask(true); gl.disable(gl.BLEND);
    }
    const W = this._cv.clientWidth, Hh = this._cv.clientHeight;
    for (const r of ROOMS) {
      const show = this._vis(r.floor) && !(haus && !r.pseudo) && !(r.hausOnly && !haus); if (!show) { r._lab.style.display = 'none'; continue; }
      const a = r.anchor || [(r.rects[0][0] + r.rects[0][2]) / 2, (r.rects[0][1] + r.rects[0][3]) / 2], o = this._offs(r.floor), p = [a[0] + o[0], (r.ay || 1.5) + o[1], a[1] + o[2]];
      const w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15], x = (vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) / w, y = (vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) / w;
      r._lab.style.display = w > 0 ? '' : 'none'; r._lab.style.transform = `translate(-50%,-50%) translate(${((x + 1) / 2 * W).toFixed(1)}px,${((1 - y) / 2 * Hh).toFixed(1)}px)`;
    }
    if (anim) this._req();
  }
}
if (!customElements.get('haupthaus-3d-card')) customElements.define('haupthaus-3d-card', Haupthaus3D);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'haupthaus-3d-card', name: 'Haupthaus 3D', description: '3D-Modell vom Haupthaus zum Anklicken' });
console.info('%c HAUPTHAUS-3D %c ' + VERSION, 'background:#ffb74d;color:#000', '');
