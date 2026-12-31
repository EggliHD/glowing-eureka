/* Sceneo: Startseite. Bühne mit dem 3D-Haus, drehbares Modell, Umschalter «Was fällt aus?», Tiefe beim Scrollen.
   Die Bilder stammen aus Blender, siehe Ordner render. */
(() => {
const $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), gl = (a, b, x) => { x = klemm((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const lade = src => new Promise((ok, nein) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = nein; i.src = src; });

/* ---------- Bühne ---------- */
const buehne = $('.buehne'), halt = $('.halt'), cv = $('#haus'), cx = cv.getContext('2d'), leiste = $('.leiste .glas');
if (ruhig) document.documentElement.classList.add('ruhig');
const N = 60, klein = innerWidth < 860, ordner = 'bilder/haus/' + (klein ? 'm/' : 'g/');
const BW = 1280, BH = 960;
const GRUPPEN = ['wohnen', 'kueche', 'schlafen', 'buero', 'aussen'], schichten = {}, bilder = new Array(N);
const soll = Object.fromEntries(GRUPPEN.map(g => [g, 0])), ist = { ...soll };   // Helligkeit jeder Lampengruppe, 0 bis 1
const nacht = document.createElement('canvas'); nacht.width = BW; nacht.height = BH; const nx = nacht.getContext('2d');
let anker = null, neu = true, p = 0, fertig = false;

function mischeNacht() {
  nx.globalCompositeOperation = 'source-over'; nx.globalAlpha = 1; nx.clearRect(0, 0, BW, BH);
  if (schichten.aus) nx.drawImage(schichten.aus, 0, 0, BW, BH);
  nx.globalCompositeOperation = 'lighter';
  const zu = gl(0, .032, p);   // vor der Fahrt gehen alle Lampen wieder an
  for (const g of GRUPPEN) { const v = ist[g] + (1 - ist[g]) * zu; if (v > .004 && schichten[g]) { nx.globalAlpha = v; nx.drawImage(schichten[g], 0, 0, BW, BH); } }
}
/* Scrollweg p (0 bis 1) in Filmzeit t (0 bis 1): bei jeder Karte wird die Fahrt langsamer */
const WEG = [[0, 0], [.03, 0], [.24, .34], [.37, .40], [.54, .63], [.70, .69], [.93, 1], [1, 1]];
const film = q => { for (let i = 1; i < WEG.length; i++) if (q <= WEG[i][0]) { const [a, u] = WEG[i - 1], [b, v] = WEG[i]; return u + (v - u) * (q - a) / (b - a); } return 1; };
/* Breite und Mittelpunkt des Bildes im Fenster, je Filmzeit */
function lage(t) {
  const w = halt.clientWidth, h = halt.clientHeight, m = w < 860;
  const L = m ? [[0, Math.min(1.62 * w, 1.0 * h), .5, .68], [.36, 1.72 * w, .5, .42], [.66, Math.max(1.2 * w, 1.15 * h), .5, .47], [1, 1.5 * w, .5, .42]]
    : [[0, Math.min(.93 * w, 1.46 * h), .705, .53], [.36, Math.min(1.05 * w, 1.62 * h), .6, .52], [.66, Math.max(1.17 * w, 1.17 * h * BW / BH), .5, .5], [1, Math.min(.95 * w, 1.42 * h), .62, .53]];
  let i = 1; while (i < L.length - 1 && t > L[i][0]) i++;
  const a = L[i - 1], b = L[i], k = gl(a[0], b[0], t), z = [1, 2, 3].map(j => a[j] + (b[j] - a[j]) * k);
  return { b: z[0], x: z[1] * w - z[0] / 2, y: z[2] * h - z[0] * BH / BW / 2 };
}
const nah = i => { for (let d = 0; d < N; d++) { if (bilder[i - d]) return bilder[i - d]; if (bilder[i + d]) return bilder[i + d]; } return null; };
const NETZ = [['zentrale', 'panel', -.05], ['zentrale', 'klima', -.03], ['zentrale', 'fenster', .03], ['panel', 'stecker', -.04]];
function funk(t, zeit) {
  const a = gl(.27, .335, t) * (1 - gl(.41, .47, t)); if (a < .01 || !anker) return;
  const A = anker[Math.round(t * (N - 1))], o = k => [A[k][0] * BW, A[k][1] * BH];
  cx.save(); cx.lineCap = 'round';
  NETZ.forEach(([von, nach, bug], n) => {
    const [x0, y0] = o(von), [x1, y1] = o(nach), mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + bug * BW * 1.4, q = s => [(1 - s) ** 2 * x0 + 2 * s * (1 - s) * mx + s * s * x1, (1 - s) ** 2 * y0 + 2 * s * (1 - s) * my + s * s * y1];
    cx.globalAlpha = a * .85; cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.shadowColor = '#ffcf96'; cx.shadowBlur = 12;
    cx.beginPath(); cx.moveTo(x0, y0); cx.quadraticCurveTo(mx, my, x1, y1); cx.stroke();
    const [px, py] = q((zeit / 1500 + n * .27) % 1); cx.globalAlpha = a; cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(px, py, 4.5, 0, 7); cx.fill();
    for (const [x, y] of [[x0, y0], [x1, y1]]) { cx.beginPath(); cx.arc(x, y, 6, 0, 7); cx.fill(); cx.globalAlpha = a * .35; cx.beginPath(); cx.arc(x, y, 8 + 14 * ((zeit / 1400 + n * .2) % 1), 0, 7); cx.stroke(); cx.globalAlpha = a; }
  });
  cx.restore();
}
function male(t, zeit) {
  const i = Math.round(t * (N - 1));   // ein Bild nach dem andern, Überblenden gäbe Doppelkanten
  cx.clearRect(0, 0, BW, BH); cx.globalAlpha = 1;
  if (i === 0) { mischeNacht(); cx.drawImage(nacht, 0, 0); } else { const b = nah(i); if (b) cx.drawImage(b, 0, 0, BW, BH); }
  funk(t, zeit);
}
const szenen = $$('.szene').map(e => ({ e, von: +e.dataset.von, bis: +e.dataset.bis })), auftakt = $('.auftakt'), lampen = $('.lampen');
const zeige = (e, a, y) => { e.style.opacity = a; e.style.transform = `translateY(${y}px)`; e.style.visibility = a < .01 ? 'hidden' : 'visible'; };
let maus = [0, 0], mausIst = [0, 0], alt = '', auftritt = 0;
function bild(zeit) {
  requestAnimationFrame(bild);
  const weg = buehne.offsetHeight - halt.clientHeight, q = klemm(-buehne.getBoundingClientRect().top / weg);
  const drin = buehne.getBoundingClientRect().bottom > 0;
  leiste.classList.toggle('hell', gl(.74, .97, film(q)) > .55 || !drin);
  if (!drin) return;
  p += (q - p) * .16; if (Math.abs(q - p) < .0002) p = q;
  let lebt = false;
  for (const g of GRUPPEN) { const d = soll[g] - ist[g]; if (Math.abs(d) > .003) { ist[g] += d * .11; lebt = true; } else ist[g] = soll[g]; }
  if (fertig && auftritt < 1) { auftritt = Math.min(1, auftritt + .016); lebt = true; }
  mausIst = mausIst.map((v, k) => v + (maus[k] - v) * .06);
  const t = film(p), netz = t > .27 && t < .47, k = [p, ...mausIst.map(v => v.toFixed(3)), halt.clientWidth, halt.clientHeight].join();
  if (!neu && !lebt && !netz && k === alt) return; alt = k; neu = false;
  male(t, zeit);
  const l = lage(t), a = 1 - (1 - auftritt) ** 3, ruhe = 1 - gl(0, .3, t) * .6;
  cv.style.width = BW + 'px'; cv.style.height = BH + 'px'; cv.style.opacity = a;
  cv.style.transform = `translate3d(${l.x + mausIst[0] * -14 * ruhe}px,${l.y + mausIst[1] * -9 * ruhe + (1 - a) * 50}px,0) scale(${l.b / BW})`;
  halt.style.setProperty('--tag', gl(.74, .97, t)); halt.style.setProperty('--nah', gl(.4, .6, t));
  const weg0 = gl(.015, .11, p); zeige(auftakt, 1 - weg0, -60 * weg0); auftakt.inert = lampen.inert = weg0 > .6; lampen.style.opacity = 1 - weg0; lampen.style.visibility = weg0 > .99 ? 'hidden' : 'visible';
  for (const s of szenen) { const e = gl(s.von, s.von + .045, p), w = gl(s.bis, s.bis + .04, p); zeige(s.e, e * (1 - w), 46 * (1 - e) - 46 * w); s.e.inert = e * (1 - w) < .5; }
}
$$('button', lampen).forEach(b => b.addEventListener('click', () => {
  const an = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', an);
  for (const g of b.dataset.l === 'schlafen' ? ['schlafen', 'buero'] : [b.dataset.l]) { soll[g] = +an; if (ruhig) ist[g] = +an; }
  if (ruhig) male(0, 0);
}));
if (matchMedia('(hover:hover)').matches) halt.addEventListener('pointermove', e => { maus = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; });
Promise.all(['aus', ...GRUPPEN].map(g => lade(`bilder/haus/licht-${g}.webp`).then(i => { schichten[g] = i; }))).then(() => {
  if (ruhig) { for (const g of GRUPPEN) soll[g] = ist[g] = 1; male(0, 0); return; }
  fertig = true; neu = true; ['aussen', 'wohnen', 'kueche', 'schlafen', 'buero'].forEach((g, i) => setTimeout(() => { const b = $(`[data-l="${g === 'buero' ? 'schlafen' : g}"]`, lampen); soll[g] = b.getAttribute('aria-pressed') === 'true' ? 1 : 0; }, 500 + i * 380));
  // Erst jedes vierte Bild, damit die Fahrt sofort geht, dann die übrigen
  const reihe = [...Array(N).keys()].sort((a, b) => (a % 4 ? a % 2 ? 2 : 1 : 0) - (b % 4 ? b % 2 ? 2 : 1 : 0) || a - b);
  let n = 0; const holen = () => { if (n < reihe.length) { const i = reihe[n++]; lade(`${ordner}${String(i).padStart(3, '0')}.webp`).then(b => { bilder[i] = b; neu = true; }, () => {}).then(holen); } };
  for (let i = 0; i < 6; i++) holen();
  fetch('bilder/haus/anker.json').then(r => r.json()).then(a => { anker = a; });
}).catch(() => { cv.style.opacity = 1; });
if (!ruhig) requestAnimationFrame(bild);

/* ---------- Drehbares Modell ---------- */
const dreh = $('#dreh');
if (dreh) {
  const c = $('canvas', dreh), x = c.getContext('2d'), regler = $('input', dreh), n = 72, teile = []; let w = 4, v = 0, zieht = null, selbst = !ruhig, sicht = false, zuletzt = -1;
  const setze = () => { const i = ((Math.round(w) % n) + n) % n; let b = teile[i]; for (let d = 1; !b && d < n; d++) b = teile[(i + d) % n]; if (b && (zuletzt !== i || teile[i] !== c.b)) { x.clearRect(0, 0, 960, 720); x.drawImage(b, 0, 0, 960, 720); zuletzt = i; c.b = b; if (document.activeElement !== regler || zieht) regler.value = i; } };
  const lauf = () => { if (sicht) requestAnimationFrame(lauf); if (zieht === null) { if (selbst) w += .07; else if (Math.abs(v) > .01) { w += v; v *= .94; } } setze(); };
  let geladen = false;
  new IntersectionObserver(([e]) => { const vor = sicht; sicht = e.isIntersecting; if (sicht && !geladen) { geladen = true; [...Array(n).keys()].sort((a, b) => a % 6 - b % 6).forEach(i => lade(`bilder/dreh/${String(i).padStart(3, '0')}.webp`).then(b => { teile[i] = b; }, () => {})); } if (sicht && !vor) lauf(); }, { rootMargin: '300px' }).observe(dreh);
  c.addEventListener('pointerdown', e => { zieht = e.clientX; selbst = false; v = 0; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (zieht === null) return; const d = (e.clientX - zieht) * -72 / c.clientWidth * .75; w += d; v = d; zieht = e.clientX; });
  for (const a of ['pointerup', 'pointercancel']) c.addEventListener(a, () => { zieht = null; });
  regler.addEventListener('input', () => { selbst = false; v = 0; w = +regler.value; });
}

/* ---------- Was fällt aus? ---------- */
const wahl = $('#wahl');
if (wahl) {
  wahl.hidden = false; const k = $$('button', wahl), f = $$('.fall'), i = $('i', wahl);
  const zeigeFall = n => { k.forEach((b, j) => { b.setAttribute('aria-pressed', j === n); f[j].hidden = j !== n; }); i.style.width = k[n].offsetWidth + 'px'; i.style.transform = `translateX(${k[n].offsetLeft}px)`; };
  k.forEach((b, n) => b.addEventListener('click', () => zeigeFall(n))); zeigeFall(0); document.fonts.ready.then(() => zeigeFall(k.findIndex(b => b.getAttribute('aria-pressed') === 'true')));
}

/* ---------- Tiefe: Hintergrundbild bewegt sich langsamer ---------- */
if (!ruhig) for (const e of $$('[data-tiefe]')) { const t = () => { const r = e.parentElement.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) e.style.setProperty('--py', ((r.top + r.height / 2) / innerHeight - .5) * -e.dataset.tiefe); }; addEventListener('scroll', t, { passive: true }); t(); }
})();
