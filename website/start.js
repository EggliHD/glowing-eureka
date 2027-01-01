/* Sceneo: Startseite. Bühne mit dem Haus, Modell zum Steuern, Umschalter «Was fällt aus?», Tiefe beim Scrollen.
   Die Bilder stammen aus Blender, siehe Ordner render. */
(() => {
const $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* ---------- Bühne: vier Halte, dazwischen kurze Filme. Ein Wisch, eine Fahrt. ---------- */
const h3 = $('#haus3d'), buehne = $('.buehne'), halt = $('.halt'), film = $('.film'), leiste = $('.leiste .glas'), wurzel = document.documentElement;
if (ruhig) wurzel.classList.add('ruhig');
const GRUPPEN = ['wohnen', 'kueche', 'schlafen', 'buero', 'aussen'], hochkant = matchMedia('(max-aspect-ratio:9/10)');
let fmt, abend, lichter, standbild, filme, stand = 0, will = 0, laeuft = null, lauf = 0;
const pfad = n => `bilder/film/${fmt}-${n}`;
function neuesBild(name, klasse) { const i = new Image(); i.alt = ''; i.decoding = 'async'; i.className = klasse; if (name) i.src = pfad(name) + '.webp'; return i; }
function baueFilm() {
  const mein = ++lauf; fmt = hochkant.matches ? 'hoch' : 'quer'; laeuft = null; filme = {};
  $$('.abend,.stand,video,svg', film).forEach(e => e.remove()); s2 = null;
  standbild = [0, 1, 2, 3].map(() => { const i = neuesBild('', 'stand'); film.append(i); return i; });
  // Der Abend liegt in Schichten: Haus ohne Licht, darüber jede Lampengruppe einzeln
  abend = document.createElement('div'); abend.className = 'abend'; const aus = neuesBild('aus', ''); lichter = {}; abend.append(aus);
  for (const g of GRUPPEN) { lichter[g] = neuesBild(g, 'licht'); abend.append(lichter[g]); }
  Promise.all([aus, ...Object.values(lichter)].map(i => i.decode())).then(() => {
    if (mein !== lauf) return; film.append(abend); if (ruhig) { zeigeLicht(); return; }
    ['aussen', 'wohnen', 'kueche', 'schlafen', 'buero'].forEach((g, n) => setTimeout(() => { if (mein === lauf) zeigeLicht(g); }, 350 + n * 260));
  }).catch(() => {});
  if (ruhig) return;
  // Filme ganz laden, damit die Fahrt ohne Warten beginnt
  [['0v'], ['1v'], ['2v'], ['0r', '1r', '2r']].reduce((vorher, namen) => vorher.then(() => Promise.all(namen.map(n => fetch(pfad(n) + '.mp4').then(r => r.ok ? r.blob() : Promise.reject()).then(b => {
    if (mein !== lauf) return; const v = document.createElement('video'); v.muted = v.defaultMuted = v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.disableRemotePlayback = true; v.tabIndex = -1;
    v.src = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); v.load(); film.append(v); filme[n] = v;
  }, () => {})))), Promise.resolve()).then(() => { if (mein === lauf) [1, 2, 3].forEach(k => { standbild[k].src = pfad('halt' + k) + '.webp'; }); });
  netz(); setzeHalt(stand);
}
const zeigeLicht = nur => { for (const g of nur ? [nur] : GRUPPEN) lichter[g].style.opacity = +($(`[data-l="${g === 'buero' ? 'schlafen' : g}"]`).getAttribute('aria-pressed') === 'true'); };
const oben = e => { for (const k of $$('.oben', film)) if (k !== e) k.classList.remove('oben'); if (e) e.classList.add('oben'); };
const setzeHalt = n => { halt.dataset.halt = n; nav(); rundgang(); if (n === 2) ladeSzene(); else szene('abend'); };
function springe(n) { stand = n; if (!standbild[n].src) standbild[n].src = pfad('halt' + n) + '.webp'; oben(n ? standbild[n] : null); setzeHalt(n); }
function fahre() {
  if (laeuft || will === stand || !buehne.getBoundingClientRect) return;
  const vor = will > stand, nach = stand + (vor ? 1 : -1), v = filme[(vor ? stand : nach) + (vor ? 'v' : 'r')], mein = lauf;
  if (!v || Math.abs(will - stand) > 1) { springe(v ? will : nach); if (will !== stand) setTimeout(fahre, 350); return; }
  laeuft = v; v.currentTime = 0; v.playbackRate = 1; setzeHalt(nach);
  let fertig = false; const ende = ok => {
    if (fertig || mein !== lauf) return; fertig = true; clearTimeout(wache); v.onended = null; laeuft = null; stand = nach;
    if (ok === false) springe(nach); else if (!nach) oben(null);   // zurück am Anfang: wieder die schaltbaren Lampen
    fahre();
  };
  const wache = setTimeout(() => ende(false), 2600); v.onended = ende;
  const zeig = () => oben(v); if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(zeig); else v.addEventListener('playing', zeig, { once: true });
  v.play().catch(() => ende(false));   // Stromsparmodus: weich überblenden statt Film
}
let letztes = scrollY, richtung = 1;
function rolle() {
  const y = scrollY, h = halt.clientHeight, r = buehne.getBoundingClientRect(), pos = -r.top / h;
  if (Math.abs(y - letztes) > 1) { richtung = y > letztes ? 1 : -1; letztes = y; }
  if (r.bottom < h * .5) wurzel.classList.remove('rastet'); nav();
  if (r.bottom < 0) { if (stand !== 3 && !laeuft) springe(will = 3); return; }
  const n = klemm(richtung > 0 ? Math.ceil(pos - .06) : Math.floor(pos + .06), 0, 3);
  if (n !== will) { will = n; if (laeuft) laeuft.playbackRate = 1.8; fahre(); }
}
/* Einrasten nur beim Wischen und Drehen am Rad. Sprünge über Links dürfen frei durchlaufen. */
const raste = () => { if (!ruhig && buehne.getBoundingClientRect().bottom > halt.clientHeight * .5) wurzel.classList.add('rastet'); };
for (const e of ['touchstart', 'wheel']) addEventListener(e, raste, { passive: true });
/* Dashboard auf einem Bildschirm: Beim Wischen rastet es von selbst ein (CSS, nur bei Berührung).
   Mit dem Mausrad gibt es nur einen Schubs in Scrollrichtung, damit niemand daran hängen bleibt. */
addEventListener('touchstart', () => wurzel.classList.add('tast'), { passive: true });
let radUhr = 0;
addEventListener('wheel', e => {
  wurzel.classList.remove('tast'); clearTimeout(radUhr); if (!h3 || e.ctrlKey || !e.deltaY) return; const hinunter = e.deltaY > 0;
  radUhr = setTimeout(() => { const o = h3.getBoundingClientRect().top - 8; if (Math.abs(o) > 1 && (Math.abs(o) < 36 || (Math.abs(o) < 130 && (o > 0) === hinunter)) && h3.offsetHeight <= innerHeight) scrollBy({ top: o, behavior: ruhig ? 'auto' : 'smooth' }); }, 150);
}, { passive: true });
addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' '].includes(e.key)) raste(); else if (['Home', 'End', 'Tab'].includes(e.key)) wurzel.classList.remove('rastet'); });
addEventListener('click', e => { if (e.target.closest?.('a[href*="#"]')) wurzel.classList.remove('rastet'); }, true);
function nav() { const r = buehne.getBoundingClientRect(); leiste.classList.toggle('hell', r.bottom < 90 || (!ruhig && +halt.dataset.halt === 3)); leiste.classList.toggle('tagfilm', !ruhig && r.bottom >= 90 && +halt.dataset.halt === 3);
  // Steht das Dashboard im Bild, macht die Navigation Platz
  const d = h3 && h3.getBoundingClientRect(); leiste.parentElement.classList.toggle('weg', !!d && d.top < 76 && d.bottom > innerHeight * .55); }
$$('.lampen button').forEach(b => b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); zeigeLicht(); }));
/* Funknetz über dem offenen Haus */
const PUNKTE = {hoch: {zentrale: [269, 887], panel: [618, 852], klima: [606, 631], fenster: [220, 572], stecker: [707, 697]}, quer: {zentrale: [888, 780], panel: [1252, 744], klima: [1240, 513], fenster: [836, 451], stecker: [1346, 582]}};
function netz() {
  const P = PUNKTE[fmt]; if (!P) return; const [w, h] = fmt === 'hoch' ? [1080, 1920] : [1920, 1200];
  const linie = ([a, b, bug]) => { const [x0, y0] = P[a], [x1, y1] = P[b], d = `M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + bug * w} ${x1} ${y1}`; return `<path d="${d}"/><path class="p" pathLength="100" d="${d}"/>`; };
  film.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[['zentrale', 'panel', -.05], ['zentrale', 'klima', -.03], ['zentrale', 'fenster', .03], ['panel', 'stecker', -.04]].map(linie).join('')}${Object.entries(P).map(([k, [x, y]]) => `<circle data-g="${k}" cx="${x}" cy="${y}" r="7"/>`).join('')}</svg>`); lege();
}
/* Geräte im offenen Haus: antippen zeigt, was sie tun. Bis dahin wandert die Auswahl von selbst. */
const GERAETE = { zentrale: ['Zentrale', 'Hier läuft Home Assistant. Ihre Daten bleiben im Haus.'], panel: ['Wandpanel', 'Licht, Heizung und Storen auf einen Blick.'], klima: ['Raumthermostat', 'Misst die Temperatur und regelt die Heizung.'], fenster: ['Fenstersensor', 'Meldet offene Fenster, ganz ohne Kabel.'], stecker: ['Zwischenstecker', 'Schaltet Geräte und misst ihren Verbrauch.'] };
const punkte = document.createElement('div'), gText = $('.geraet'); punkte.className = 'punkte'; let gUhr = 0, gNr = 0, gHand = false;
if (!ruhig && gText) { film.after(punkte); gText.hidden = false; for (const k in GERAETE) { const b = document.createElement('button'); b.type = 'button'; b.dataset.g = k; b.setAttribute('aria-label', GERAETE[k][0]); b.setAttribute('aria-pressed', 'false'); punkte.append(b); }
  punkte.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; gHand = true; gText.setAttribute('aria-live', 'polite'); zeigeGeraet(b.dataset.g); }); }
function lege() { const P = PUNKTE[fmt], [w, h] = fmt === 'hoch' ? [1080, 1920] : [1920, 1200], W = film.clientWidth, H = film.clientHeight, s = Math.max(W / w, H / h); for (const b of punkte.children) { const [x, y] = P[b.dataset.g]; b.style.left = (W - w * s) / 2 + x * s + 'px'; b.style.top = (H - h * s) / 2 + y * s + 'px'; } }
function zeigeGeraet(k) { for (const b of punkte.children) b.setAttribute('aria-pressed', b.dataset.g === k); for (const c of $$('circle', film)) c.classList.toggle('an', c.dataset.g === k); gText.innerHTML = `<b>${GERAETE[k][0]}</b> ${GERAETE[k][1]}`; }
function rundgang() { clearInterval(gUhr); if (ruhig || !gText || gHand || +halt.dataset.halt !== 1) return; gUhr = setInterval(() => { if (gHand || +halt.dataset.halt !== 1) return clearInterval(gUhr); if (!document.hidden) zeigeGeraet(Object.keys(GERAETE)[gNr++ % 5]); }, 2600); }
/* Wohnzimmer: Lichtszenen. Das Bild liegt in Schichten vor, die Szene mischt sie. */
const SZENEN = { film: [.42, 0, .12], nacht: [0, .34, 0] }, sWahl = $('.szenenwahl'); let s2 = null;
function ladeSzene() { if (s2 || ruhig || !sWahl) return s2; const e = document.createElement('div'); e.className = 'abend s2'; e.bilder = ['s2-aus', 's2-wohnen', 's2-schlafen', 's2-rest'].map((n, i) => { const b = neuesBild(n, i ? 'licht' : ''); if (i) b.style.opacity = 1; e.append(b); return b; }); film.append(e); e.bereit = Promise.all(e.bilder.map(b => b.decode())).then(() => true, () => false); return s2 = e; }
function szene(name) {
  if (!sWahl) return; for (const b of $$('button', sWahl)) b.setAttribute('aria-pressed', b.dataset.sz === name);
  if (name === 'abend') { s2?.classList.remove('da'); return; }
  const e = ladeSzene(); e.bereit.then(ok => { if (!ok || e !== s2 || +halt.dataset.halt !== 2 || $('[aria-pressed=true]', sWahl).dataset.sz !== name) return; e.bilder.slice(1).forEach((b, i) => { b.style.opacity = SZENEN[name][i]; }); e.classList.add('da'); });
}
if (sWahl && !ruhig) { sWahl.hidden = false; sWahl.addEventListener('click', e => { const b = e.target.closest('button'); if (b) szene(b.dataset.sz); }); }
baueFilm(); hochkant.addEventListener('change', baueFilm); addEventListener('resize', lege);
if (ruhig) { addEventListener('scroll', nav, { passive: true }); nav(); } else { addEventListener('scroll', rolle, { passive: true }); addEventListener('resize', rolle); rolle(); }

/* ---------- Haus zum Steuern: erst laden, wenn es in die Nähe kommt ---------- */
if (h3) new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); import('./haus3d.js').then(m => m.start(h3)).catch(e => console.warn('Haus 3D:', e)); } }, { rootMargin: '900px' }).observe(h3);

/* ---------- Leistungen zum Ausprobieren: Lampe schalten, Sensoren antippen ---------- */
const schalt = $('[data-schalter]'); if (schalt) schalt.addEventListener('click', () => { schalt.setAttribute('aria-pressed', schalt.getAttribute('aria-pressed') !== 'true'); schalt.classList.add('benutzt'); });
const fuehler = $('[data-fuehler]'); if (fuehler) fuehler.addEventListener('click', e => { const b = e.target.closest('button'); if (b) for (const x of $$('button', fuehler)) x.setAttribute('aria-expanded', x === b && x.getAttribute('aria-expanded') !== 'true'); });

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
