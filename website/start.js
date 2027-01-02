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
let fmt, abend, lichter, standbild, filme, rohe, stand = 0, will = 0, laeuft = null, lauf = 0;
const pfad = n => `bilder/film/${fmt}-${n}`;
function neuesBild(name, klasse) { const i = new Image(); i.alt = ''; i.decoding = 'async'; i.className = klasse; if (name) i.src = pfad(name) + '.webp'; return i; }
function baueFilm() {
  const mein = ++lauf; fmt = hochkant.matches ? 'hoch' : 'quer'; laeuft = null; filme = {}; rohe = {};
  $$('.abend,.stand,video,svg', film).forEach(e => e.remove()); s2 = null; weichPaar = null; clearTimeout(weichUhr);
  standbild = [0, 1, 2, 3].map(() => { const i = neuesBild('', 'stand'); film.append(i); return i; });
  // Der Abend liegt in Schichten: Haus ohne Licht, darüber jede Lampengruppe einzeln
  abend = document.createElement('div'); abend.className = 'abend'; const aus = neuesBild('aus', ''); lichter = {}; abend.append(aus);
  for (const g of GRUPPEN) { lichter[g] = neuesBild(g, 'licht'); abend.append(lichter[g]); }
  const dort = Promise.all([aus, ...Object.values(lichter)].map(i => i.decode())), mitAuftakt = !ruhig && mein === 1 && auftaktMoeglich();
  const kern = mitAuftakt ? auftakt(mein, dort) : Promise.resolve(false);   // true: Der Auftakt lief, alle Lichter brennen schon
  halt.classList.toggle('vor', mitAuftakt);   // die Lampenknöpfe kommen erst nach dem Auftakt
  Promise.all([dort, kern]).then(([, lief]) => {
    if (mein !== lauf) return; halt.classList.remove('vor'); if (lief) return; film.append(abend); if (ruhig) { zeigeLicht(); return; }
    if (!stand && !will && !laeuft) weich(abend, null);   // über dem Startbild einblenden, dann gehen die Lichter an
    ['aussen', 'wohnen', 'kueche', 'schlafen', 'buero'].forEach((g, n) => setTimeout(() => { if (mein === lauf) zeigeLicht(g); }, 350 + n * 260));
  }).catch(() => { if (mein === lauf) { halt.classList.remove('vor'); grundbild(); } });
  if (ruhig) return;
  // Filme ganz laden, damit die Fahrt ohne Warten beginnt. Die Video-Elemente entstehen erst nach dem Auftakt, eines nach dem anderen:
  // Jedes neue Video startet einen Decoder, und das liess am Computer den laufenden Auftakt stocken. Wer vorher scrollt, bekommt seinen Film sofort (filmVon).
  let reihe = kern.then(() => new Promise(ja => setTimeout(ja, mitAuftakt ? 600 : 0)), () => {});
  [['0v'], ['1v'], ['2v'], ['0r', '1r', '2r']].reduce((vorher, namen) => vorher.then(() => Promise.all(namen.map(n => fetch(pfad(n) + '.mp4').then(r => r.ok ? r.blob() : Promise.reject()).then(b => {
    if (mein !== lauf) return; rohe[n] = b; reihe = reihe.then(() => new Promise(ja => { if (mein === lauf) filmVon(n); setTimeout(ja, 300); }));
  }, () => {})))), mitAuftakt ? geladen : Promise.resolve()).then(() => { if (mein === lauf) [1, 2, 3].forEach(k => { standbild[k].src = pfad('halt' + k) + '.webp'; standbild[k].decode().catch(() => {}); }); });
  netz(); if (stand) springe(stand); else setzeHalt(0);   // nach dem Drehen des Geräts wieder am selben Halt
}
/* Auftakt: Das Haus dreht ins Bild, die Lichter gehen nacheinander an. Der Film endet genau auf dem Bild mit den schaltbaren Lampen. */
let geladen = null;
const auftaktMoeglich = () => scrollY < 80 && !location.hash && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward' && !navigator.connection?.saveData;
function auftakt(mein, dort) {
  const holen = fetch(pfad('auftakt') + '.mp4').then(r => r.ok ? r.blob() : Promise.reject()); geladen = holen.catch(() => {});
  const sichtbar = () => document.hidden ? new Promise(ja => document.addEventListener('visibilitychange', ja, { once: true })) : 0;   // im Hintergrund geöffnet: erst spielen, wenn jemand hinschaut
  return Promise.race([holen, new Promise((_, nein) => setTimeout(nein, 3000))])   // langsames Netz: nicht auf den Film warten, die Lichter gehen trotzdem an
    .then(async b => { await sichtbar(); return b; }).then(b => new Promise((ja, nein) => {
    if (mein !== lauf || will || stand) return nein();
    const v = neuesVideo(b); let fertig = false; laeuft = v; v.auftakt = true; film.append(v);
    // Landen wie in fahre: Die schaltbaren Lampen blenden ein, solange der Film noch läuft
    let bereit = false, gelandet = false, geraeumt = false; dort.then(() => { bereit = true; }, () => {});
    const lande = () => {
      if (gelandet) return; gelandet = true; for (const g in lichter) lichter[g].style.transition = 'none'; zeigeLicht(); film.append(abend); weich(abend, v);
      setTimeout(() => { for (const g in lichter) lichter[g].style.transition = ''; geraeumt = true; if (fertig) v.remove(); }, 700);
    };
    const naht = () => { if (fertig || gelandet || mein !== lauf) return; if (bereit && !will && !v.paused && v.duration - v.currentTime < VOR * v.playbackRate) lande(); requestAnimationFrame(naht); };
    const ende = ok => {
      if (fertig) return; fertig = true; clearTimeout(wache); if (laeuft === v) laeuft = null; if (mein !== lauf) return v.remove();
      if (ok === false) { v.remove(); nein(); fahre(); return; }
      dort.then(() => { if (mein !== lauf) return v.remove(); lande(); if (geraeumt) v.remove(); ja(true); fahre(); }, nein);
    };
    const wache = setTimeout(() => ende(v.currentTime > 1), 5000); v.onended = () => ende(); v.playbackRate = 1;
    const zeig = () => oben(v); if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(zeig); else v.addEventListener('playing', zeig, { once: true });
    v.play().catch(() => ende(false)); requestAnimationFrame(naht);
  })).catch(() => false);
}
const filmVon = n => filme[n] || (rohe[n] ? (filme[n] = film.appendChild(neuesVideo(rohe[n]))) : null);
function neuesVideo(b) { const v = document.createElement('video'); v.muted = v.defaultMuted = v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.disableRemotePlayback = true; v.tabIndex = -1; v.src = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); v.load(); return v; }
/* Vom Film weich auf das schärfere Standbild. Beginnt vorher die nächste Fahrt, endet die Blende sofort.
   Die Blende beginnt kurz vor dem Filmende (VOR, in Sekunden), solange der Film noch läuft. Begann sie erst nach dem letzten Filmbild,
   stand in Chrome ohne Grafikkarte danach alles 0.3 Sekunden still (gemessen am 1.1.2027, mit Vorlauf nicht mehr). */
const VOR = .2;
let weichUhr = 0, weichPaar = null;
function weichEnde() { clearTimeout(weichUhr); if (!weichPaar) return; const [e, v] = weichPaar; weichPaar = null; e.classList.remove('ein'); if (!v) return; v.classList.remove('unter'); if (e === abend && v.classList.contains('oben')) oben(null); }
function weich(e, v) { weichEnde(); weichPaar = [e, v]; if (v) v.classList.add('unter'); e.classList.add('ein'); weichUhr = setTimeout(weichEnde, 480); }
/* Lassen sich die Lampenbilder nicht laden, zeigt die unterste Ebene das fertige Abendbild statt des Startbilds */
function grundbild() { const b = $('picture img', film); if (!b) return; for (const q of $$('picture source', film)) q.remove(); b.src = pfad('halt0') + '.webp'; }
const zeigeLicht = nur => { for (const g of nur ? [nur] : GRUPPEN) lichter[g].style.opacity = +($(`[data-l="${g === 'buero' ? 'schlafen' : g}"]`).getAttribute('aria-pressed') === 'true'); };
const oben = e => { for (const k of $$('.oben', film)) if (k !== e) k.classList.remove('oben'); if (e) e.classList.add('oben'); };
const setzeHalt = n => { halt.dataset.halt = n; nav(); rundgang(); if (n === 2) ladeSzene(); else szene('abend'); };
function springe(n) { weichEnde(); stand = n; if (!standbild[n].src) standbild[n].src = pfad('halt' + n) + '.webp'; oben(n ? standbild[n] : null); setzeHalt(n); }
function fahre() {
  if (laeuft || will === stand || !buehne.getBoundingClientRect) return;
  const vor = will > stand, nach = stand + (vor ? 1 : -1), v = filmVon((vor ? stand : nach) + (vor ? 'v' : 'r')), mein = lauf;
  if (!v || Math.abs(will - stand) > 1) { springe(v ? will : nach); if (will !== stand) setTimeout(fahre, 350); return; }
  weichEnde(); laeuft = v; v.currentTime = 0; v.playbackRate = 1; setzeHalt(nach);
  let fertig = false, gelandet = false;
  // Landen: Das Standbild blendet ein, am Anfang wieder die schaltbaren Lampen
  const lande = () => { const s = standbild[nach]; if (gelandet) return; if (nach) { if (s.complete && s.naturalWidth) { gelandet = true; weich(s, v); oben(s); } } else if (abend.isConnected) { gelandet = true; weich(abend, v); } };
  const naht = () => { if (fertig || gelandet || mein !== lauf) return; if (will === nach && !v.paused && v.duration - v.currentTime < VOR * v.playbackRate) lande(); requestAnimationFrame(naht); };
  const ende = ok => {
    if (fertig || mein !== lauf) return; fertig = true; clearTimeout(wache); v.onended = null; laeuft = null; stand = nach;
    if (ok === false) springe(nach); else if (will === nach) { lande(); if (!gelandet && !nach) oben(null); }   // sonst geht es gleich weiter
    fahre();
  };
  const wache = setTimeout(() => ende(false), 2600); v.onended = ende;
  const zeig = () => oben(v); if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(zeig); else v.addEventListener('playing', zeig, { once: true });
  v.play().catch(() => ende(false)); requestAnimationFrame(naht);   // Stromsparmodus: weich überblenden statt Film
}
let letztes = scrollY, richtung = 1;
function rolle() {
  const y = scrollY, h = halt.clientHeight, r = buehne.getBoundingClientRect(), pos = -r.top / h;
  if (Math.abs(y - letztes) > 1) { richtung = y > letztes ? 1 : -1; letztes = y; }
  if (radZiel !== null) {   // das Mausrad hat den Halt schon gewählt: unterwegs nichts umentscheiden. Rollt die Seite vom letzten Dreh noch nach, springt sie danach an ihren Platz
    if (Math.abs(y - radZiel) > 2 && performance.now() < radBis) { clearTimeout(radRuhe); radRuhe = setTimeout(radSprung, 140); return nav(); } radZiel = null;
  }
  if (r.bottom < h * .5) wurzel.classList.remove('rastet'); nav();
  if (r.bottom < 0) { if (stand !== 3 && !laeuft) springe(will = 3); return; }
  const n = klemm(richtung > 0 ? Math.ceil(pos - .06) : Math.floor(pos + .06), 0, 3);
  if (n !== will) { will = n; if (laeuft) laeuft.playbackRate = 2; fahre(); }   // genau doppelt: Jedes zweite Bild fällt aus, das bleibt gleichmässig (1.8-fach ruckelte)
}
/* Einrasten nur beim Wischen und mit den Pfeiltasten. Sprünge über Links dürfen frei durchlaufen. */
const raste = () => { radZiel = null; if (!ruhig && buehne.getBoundingClientRect().bottom > halt.clientHeight * .5) wurzel.classList.add('rastet'); };
addEventListener('touchstart', raste, { passive: true });
/* Mausrad und Trackpad: Eine Geste löst genau eine Fahrt aus, die Seite springt dabei zum nächsten Halt (die Bühne bleibt stehen, man sieht es nicht).
   Mit dem Einrasten des Browsers ging das nicht: Ein Klick am Rad rollt die Seite nur ein Stück, die Fahrt begann, und der Browser zog die Seite
   zum alten Halt zurück. Das Haus flog hin und gleich wieder her. Wer weiterdreht, fährt nach jeder Fahrt zum nächsten Halt, am letzten rollt die Seite normal weiter. */
let radT = -1e9, radHin = 0, radSumme = 0, radMax = 0, radVor = 0, radAuf = 0, radZu = 0, radTat = false, radFrei = false, radZiel = null, radBis = 0, radRuhe = 0;
const radSprung = () => { if (radZiel === null || Math.abs(scrollY - radZiel) <= 1) return; wurzel.style.scrollBehavior = 'auto'; scrollTo(0, radZiel); wurzel.style.scrollBehavior = ''; };   // ohne Gleiten: sonst gälte «scroll-behavior: smooth» aus dem CSS
function rad(e) {
  const b = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1); if (e.ctrlKey || !b || b < Math.abs(e.deltaX) || e.target.closest?.('.menu[open]')) return;
  wurzel.classList.remove('rastet');
  const t = e.timeStamp, hin = e.deltaY > 0 ? 1 : -1, h = halt.clientHeight, o = buehne.getBoundingClientRect().top, pos = -o / h, neu = t - radT > 180 || hin !== radHin;
  // dieselbe Geste zieht weiter: Das Rad dreht nach der Fahrt gleich stark weiter, oder ein Trackpad legt wieder zu. Ein auslaufendes Trackpad wird nur schwächer
  const zieht = !neu && t > radZu && (b > radVor * 1.3 + 4 ? ++radAuf > 1 : (radAuf = 0, b >= 50 && b >= .7 * radMax));
  if (neu) { radSumme = radMax = radAuf = 0; radTat = radFrei = false; } radT = t; radHin = hin; radSumme += b; radMax = Math.max(radMax, b); radVor = b;
  const zu = n => { radZiel = scrollY + o + n * h; radBis = t + 700; radSprung(); };
  if (pos > 3.02) {   // unterhalb der Bühne: frei scrollen. Wer von unten hereinrollt, hält am letzten Halt an
    if (hin < 0 && pos - b / h < 3.02 && will === 3) { e.preventDefault(); radFrei = false; radTat = true; radZu = t + 500; zu(3); } else radFrei = true;
    return;
  }
  const ziel = will + hin;
  if (ziel < 0 || ziel > 3) { if (radTat && !zieht) e.preventDefault(); else radFrei = true; return; }   // am Rand: Eine neue Geste (oder stetes Weiterdrehen) rollt die Seite frei weiter
  if (radFrei) return; e.preventDefault(); if (radTat ? !zieht : radSumme < 24) return;
  radTat = true; radAuf = 0; radZu = t + 850; will = ziel; zu(ziel); if (laeuft?.auftakt) laeuft.playbackRate = 2; fahre();
}
// Der Griff ins Rad bremst das Scrollen der ganzen Seite leicht, darum nur, solange die Bühne im Bild ist
if (!ruhig) new IntersectionObserver(([e]) => { if (e.isIntersecting) addEventListener('wheel', rad, { passive: false }); else removeEventListener('wheel', rad); }).observe(buehne);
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
// Lautsprecher: der im Büro. Im Hochformat steht sein Punkt 20 px rechts und 15 px über dem Gerät, sonst läge er am Handy zu nah am Zwischenstecker
const PUNKTE = {hoch: {zentrale: [236, 841], panel: [509, 833], klima: [508, 647], fenster: [181, 597], stecker: [719, 730], lautsprecher: [866, 681]}, quer: {zentrale: [854, 732], panel: [1139, 724], klima: [1138, 529], fenster: [796, 477], stecker: [1358, 617], lautsprecher: [1492, 581]}};
function netz() {
  const P = PUNKTE[fmt]; if (!P) return; const [w, h] = fmt === 'hoch' ? [1080, 1920] : [1920, 1200];
  const linie = ([a, b, bug]) => { const [x0, y0] = P[a], [x1, y1] = P[b], d = `M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + bug * w} ${x1} ${y1}`; return `<path d="${d}"/><path class="p" pathLength="100" d="${d}"/>`; };
  film.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[['zentrale', 'panel', -.05], ['zentrale', 'klima', -.03], ['zentrale', 'fenster', .03], ['panel', 'stecker', -.04], ['stecker', 'lautsprecher', -.02]].map(linie).join('')}${Object.entries(P).map(([k, [x, y]]) => `<circle data-g="${k}" cx="${x}" cy="${y}" r="7"/>`).join('')}</svg>`); lege();
}
/* Geräte im offenen Haus: antippen zeigt, was sie tun. Bis dahin wandert die Auswahl von selbst. */
const GERAETE = { zentrale: ['Zentrale', 'Hier läuft Home Assistant. Ihre Daten bleiben im Haus.'], panel: ['Wandpanel', 'Licht, Heizung und Storen auf einen Blick.'], klima: ['Raumthermostat', 'Misst die Temperatur und regelt die Heizung.'], fenster: ['Fenstersensor', 'Meldet offene Fenster, ganz ohne Kabel.'], stecker: ['Zwischenstecker', 'Schaltet Geräte und misst ihren Verbrauch.'], lautsprecher: ['Lautsprecher', 'Spielt Spotify, Apple Music oder Radio in jedem Raum.'] };
const punkte = document.createElement('div'), gText = $('.geraet'); punkte.className = 'punkte'; let gUhr = 0, gNr = 0, gHand = false;
if (!ruhig && gText) { film.after(punkte); gText.hidden = false; for (const k in GERAETE) { const b = document.createElement('button'); b.type = 'button'; b.dataset.g = k; b.setAttribute('aria-label', GERAETE[k][0]); b.setAttribute('aria-pressed', 'false'); punkte.append(b); }
  punkte.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; gHand = true; gText.setAttribute('aria-live', 'polite'); zeigeGeraet(b.dataset.g); }); }
function lege() { const P = PUNKTE[fmt], [w, h] = fmt === 'hoch' ? [1080, 1920] : [1920, 1200], W = film.clientWidth, H = film.clientHeight, s = Math.max(W / w, H / h); for (const b of punkte.children) { const [x, y] = P[b.dataset.g]; b.style.left = (W - w * s) / 2 + x * s + 'px'; b.style.top = (H - h * s) / 2 + y * s + 'px'; } }
function zeigeGeraet(k) { for (const b of punkte.children) b.setAttribute('aria-pressed', b.dataset.g === k); for (const c of $$('circle', film)) c.classList.toggle('an', c.dataset.g === k); gText.innerHTML = `<b>${GERAETE[k][0]}</b> ${GERAETE[k][1]}`; }
function rundgang() { clearInterval(gUhr); if (ruhig || !gText || gHand || +halt.dataset.halt !== 1) return; gUhr = setInterval(() => { if (gHand || +halt.dataset.halt !== 1) return clearInterval(gUhr); if (!document.hidden) { const K = Object.keys(GERAETE); zeigeGeraet(K[gNr++ % K.length]); } }, 2600); }
/* Wohnzimmer: Lichtszenen. Das Bild liegt in Schichten vor, die Szene mischt sie. */
const SZENEN = { film: [.34, 0, .12, 1], nacht: [0, .34, 0, 0] }, sWahl = $('.szenenwahl'); let s2 = null;
function ladeSzene() { if (s2 || ruhig || !sWahl) return s2; const e = document.createElement('div'); e.className = 'abend s2'; e.bilder = ['s2-aus', 's2-wohnen', 's2-schlafen', 's2-rest', 's2-tv'].map((n, i) => { const b = neuesBild(n, i ? 'licht' : ''); if (i) b.style.opacity = 1; e.append(b); return b; }); film.append(e); e.bereit = Promise.all(e.bilder.map(b => b.decode())).then(() => true, () => false); return s2 = e; }
function szene(name) {
  if (!sWahl) return; for (const b of $$('button', sWahl)) b.setAttribute('aria-pressed', b.dataset.sz === name);
  if (name === 'abend') { s2?.classList.remove('da'); return; }
  const e = ladeSzene(); e.bereit.then(ok => { if (!ok || e !== s2 || +halt.dataset.halt !== 2 || $('[aria-pressed=true]', sWahl).dataset.sz !== name) return; e.bilder.slice(1).forEach((b, i) => { b.style.opacity = SZENEN[name][i]; }); e.classList.add('da'); });
}
if (sWahl && !ruhig) { sWahl.hidden = false; sWahl.addEventListener('click', e => { const b = e.target.closest('button'); if (b) szene(b.dataset.sz); }); }
baueFilm(); hochkant.addEventListener('change', baueFilm); addEventListener('resize', lege);
if (ruhig) { addEventListener('scroll', nav, { passive: true }); nav(); } else { addEventListener('scroll', rolle, { passive: true }); addEventListener('resize', rolle); rolle(); }

/* ---------- Haus zum Steuern: erst laden, wenn es in die Nähe kommt oder jemand auf der Karte «Ihr Haus als 3D-Dashboard» danach fragt.
   Wer von der Karte kommt, landet in der Energie-Ansicht am Mittag: dieselbe Ansicht wie auf dem Bild dort. ---------- */
let hausLaedt = null, energieWunsch = false;
const ladeHaus = () => hausLaedt ||= import('./haus3d.js').then(m => m.start(h3)).catch(e => console.warn('Haus 3D:', e));
const zeigeEnergie = () => { if (energieWunsch && h3.steuer) { energieWunsch = false; h3.steuer.mittag(); } };
if (h3) {
  h3.lade = ladeHaus;   // für «Beispielhaus ausprobieren» unter «Einzeln» (sceneo-extra.js): lädt das Haus, bevor es in die Nähe kommt
  new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); ladeHaus().then(zeigeEnergie); } }, { rootMargin: '900px' }).observe(h3);
  for (const a of $$('[data-energie]')) a.addEventListener('click', () => { energieWunsch = true; ladeHaus().then(zeigeEnergie); });
}

/* ---------- Karte «Ihr Haus als 3D-Dashboard»: Das Bild zeigt die Energie-Ansicht am Mittag, samt Leitungen und Knoten (render/karte.py).
   Hier kommt dazu, was sich bewegt: Lichtpunkte wandern den Leitungen entlang, Ringe breiten sich aus, die Werte schwanken leicht.
   Kamera (VP), Bögen, Tempo und Werte sind dieselben wie in haus3d.js. Ändert sich dort etwas, rechnet karte.py Bild und Kamera neu. ---------- */
const eBild = $('.e-bild');
if (eBild) {
  const cv = $('canvas', eBild), x = cv.getContext('2d'), bild = $('img', eBild), klein = matchMedia('(max-width:599px)');   // wie im <picture>: Am Handy hat das Bild kräftigere Linien
  const VP = [2.0471, -0.82865, -0.69512, -0.64484, 1.9089, 0.88862, 0.74543, 0.69151, 0, 3.5287, -0.35095, -0.32557, -14.914, -8.785, 28.049, 30.107];
  const KERN = [5.9, -.1, 2.72], BOGEN = { solar: [[5.8, 1.4, 6.78], [6.3, -1.7, 6.6], [5.9, -2.1, 4.2], KERN], netz: [[-2.0, -1.7, .05], [-1.9, -2.9, 2.5], [2.6, -2.2, 2.72], KERN], wp: [KERN, [9.2, -2.0, 2.72], [13.0, -.6, 3.6], [12.3, 3.1, 1.06]] };
  const FARBE = { solar: '255 198 64', netz: '125 155 255', wp: '255 125 92', kern: '158 230 255' };
  const ort = p => { const [a, b, w] = [0, 1, 3].map(i => VP[i] * p[0] + VP[i + 4] * p[1] + VP[i + 8] * p[2] + VP[i + 12]); return [a / w * .5 + .5, .5 - b / w * .5]; };   // Ort im Bild, 0 bis 1
  // Jede Leitung als Punkte im Abstand von 5 cm (im Haus gemessen): So laufen die Lichtpunkte gleich schnell wie im Dashboard
  const WEG = {}; for (const k in BOGEN) {
    const B = BOGEN[k], roh = [], Q = []; let l = 0, vor;
    for (let i = 0; i <= 400; i++) { const t = i / 400, u = 1 - t, p = [0, 1, 2].map(j => u * u * u * B[0][j] + 3 * u * u * t * B[1][j] + 3 * u * t * t * B[2][j] + t * t * t * B[3][j]); if (vor) l += Math.hypot(p[0] - vor[0], p[1] - vor[1], p[2] - vor[2]); roh.push([l, ...ort(p)]); vor = p; }
    for (let d = 0, j = 0; d <= l; d += .05) { while (roh[j + 1][0] < d) j++; const a = roh[j], b = roh[j + 1], f = (d - a[0]) / (b[0] - a[0]); Q.push([a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]); }
    WEG[k] = { Q, l: (Q.length - 1) * .05 };
  }
  const KNOTEN = { solar: ort(BOGEN.solar[0]), netz: ort(BOGEN.netz[0]), wp: ort(BOGEN.wp[3]), kern: ort(KERN) }, lauf = { solar: 0, netz: 0, wp: 0 }, zahl = Object.fromEntries($$('[data-e]', eBild).map(e => [e.dataset.e, e]));
  let W = 0, H = 0, dpr = 1, vorher = 0, wertUhr = -1e9, sichtbar = false, an = false;
  const punkt = (Q, d) => { const i = klemm(d / .05, 0, Q.length - 1), j = Math.min(i | 0, Q.length - 2), f = i - j; return [(Q[j][0] + (Q[j + 1][0] - Q[j][0]) * f) * W, (Q[j][1] + (Q[j + 1][1] - Q[j][1]) * f) * H]; };
  function male(t) {
    const dt = vorher && !ruhig ? Math.min(100, t - vorher) / 1000 : 0, s = ruhig ? 8 : t / 1000; vorher = t;
    // Werte vom Mittag, leicht schwankend wie im Dashboard (dort strom() und rechneStrom())
    const z = ruhig ? 0 : .6 * Math.sin(s * .9) + .4 * Math.sin(s * 2.3 + 1), sol = 6.19 * (1 + z * .03), wp = 1.2 * (1 - z * .02), haus = wp + 3 + .91 * (1 + z * .04), P = { solar: sol, netz: haus - sol, wp };
    if (t - wertUhr > 400) { wertUhr = t; const T = { solar: sol, haus, wp, netz: sol - haus }; for (const k in T) { const v = T[k].toFixed(1); if (zahl[k] && zahl[k].textContent !== v) zahl[k].textContent = v; } }
    const m = (klein.matches ? .95 / 400 : 1.15 / 800) * W, R = (klein.matches ? 24.5 / 400 : 34 / 800) * W, fein = Math.max(.8, (klein.matches ? .47 / 400 : .7 / 800) * W);   // Strichmass, Knotengrösse und Ringbreite wie im Bild
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round';
    for (const k in WEG) {
      const { Q, l } = WEG[k], r = Math.sign(P[k]) || 1; lauf[k] += r * dt * 59.9 * (.010 + .011 * Math.sqrt(Math.abs(P[k])));
      for (let d = ((lauf[k] % 2.1) + 2.1) % 2.1; d < l; d += 2.1) {   // alle 2.1 m ein Lichtpunkt: Kopf bei d, der Schweif reicht 1.4 m zurück bis e
        const a = Math.min(1, d / l / .04, (1 - d / l) / .04), e = klemm(d - r * 1.4, 0, l), lang = Math.abs(d - e); if (a <= 0 || lang < .05) continue;
        const [hx, hy] = punkt(Q, d), [ex, ey] = punkt(Q, e), n = Math.ceil(lang / .05);
        const verlauf = f => { const g = x.createLinearGradient(ex, ey, hx, hy); for (const q of [0, .3, .55, .75, .9, 1]) g.addColorStop(q, `rgb(${f} / ${(Math.exp(-(1 - q) * lang * 3.1) * a).toFixed(3)})`); return g; };
        x.beginPath(); x.moveTo(ex, ey); for (let i = 1; i < n; i++) x.lineTo(...punkt(Q, e + (d - e) * i / n)); x.lineTo(hx, hy);
        x.strokeStyle = verlauf(FARBE[k]); x.globalAlpha = .2; x.lineWidth = 8.5 * m; x.stroke(); x.globalAlpha = 1; x.lineWidth = 3.2 * m; x.stroke();
        x.strokeStyle = verlauf('255 255 255'); x.globalAlpha = .85; x.lineWidth = 1.5 * m; x.stroke(); x.globalAlpha = 1;
      }
    }
    // Knoten: Ein feiner Ring breitet sich aus. Am Kern drehen zwei Ringe gegeneinander
    const q = s * .32 % 1, RK = R * 74 / 34, T3 = Math.PI * 2 / 3, ring = (k, rad, von, bis, alpha, breit) => { const [u, v] = KNOTEN[k]; x.strokeStyle = `rgb(${FARBE[k]} / ${alpha.toFixed(3)})`; x.lineWidth = breit; x.beginPath(); x.arc(u * W, v * H, rad, von, bis); x.stroke(); };
    x.lineCap = 'butt'; for (const k in KNOTEN) ring(k, (.34 + q * .6) * (k === 'kern' ? RK : R), 0, 7, (1 - q) * .5, fein * 1.5);
    for (let i = 0; i < 3; i++) ring('kern', .56 * RK, T3 * (.10 * s + i), T3 * (.10 * s + i + .87), .75, fein * 1.3);
    for (let i = 0; i < 2; i++) ring('kern', .72 * RK, -Math.PI * (.07 * s + i + 1), -Math.PI * (.07 * s + i + .58), .6, fein);
    x.globalCompositeOperation = 'source-over';
    if (an = sichtbar && !ruhig) requestAnimationFrame(male);
  }
  // Gezeichnet wird nur, solange die Karte im Bild ist und das Foto geladen hat
  const los = () => { if (!W || !bild.complete || !bild.naturalWidth) return; if (ruhig) male(0); else if (sichtbar && !an) { an = true; vorher = 0; requestAnimationFrame(male); } };
  new ResizeObserver(() => { W = eBild.clientWidth; H = eBild.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); if (an) vorher = 0; los(); }).observe(eBild);
  new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; los(); }).observe(eBild); bild.addEventListener('load', los);
}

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
