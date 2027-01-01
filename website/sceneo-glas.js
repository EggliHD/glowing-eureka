/* Sceneo: Glas und Einblenden, auf allen Seiten gleich. */
(() => {
const H = document.documentElement; H.classList.add('js');
/* Einblenden */
const io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('da'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
window.sceneoZeig = w => (w || document).querySelectorAll('.zeig:not(.da)').forEach(e => io.observe(e));
sceneoZeig();
/* Navigation: hell, sobald der dunkle Kopfbereich vorbei ist */
const leiste = document.querySelector('.leiste .glas'), kopf = document.querySelector('header.hero, .buehne');
if (leiste && kopf && !kopf.matches('.buehne')) {
  const f = () => { leiste.classList.toggle('hell', kopf.getBoundingClientRect().bottom < 50); leiste.classList.toggle('dicht', scrollY > 24); };   // dicht: Der Titel läuft unter dem Glas durch und darf das Logo nicht stören
  addEventListener('scroll', f, { passive: true }); f();
}
/* Menü schliessen, wenn ein Punkt gewählt oder daneben getippt wird */
const menu = document.querySelector('.menu');
if (menu) document.addEventListener('click', e => { if (menu.open && (!menu.contains(e.target) || e.target.closest('a'))) menu.open = false; });
if (menu) document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.firstElementChild.focus(); } });
/* Lichtbrechung am Rand: Chromium kann einen SVG-Filter auf den Hintergrund legen, andere Browser zeigen die Unschärfe aus dem CSS. */
const chromium = navigator.userAgentData && navigator.userAgentData.brands.some(b => b.brand === 'Chromium');
if (!chromium || matchMedia('(prefers-reduced-transparency: reduce)').matches) return;
const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute'; svg.setAttribute('aria-hidden', 'true'); document.body.append(svg);
let nr = 0;
function linse(el) {
  const id = 'linse' + nr++; let alt = '';
  const bau = () => {
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight); if (!w || !h || alt === w + 'x' + h) return; alt = w + 'x' + h;
    const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, h / 2, w / 2), rand = Math.min(26, h / 2.2), c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), d = x.createImageData(w, h), p = d.data;
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) {
      const qx = Math.abs(i + .5 - w / 2) - w / 2 + r, qy = Math.abs(j + .5 - h / 2) - h / 2 + r, ax = Math.max(qx, 0), ay = Math.max(qy, 0), l = Math.hypot(ax, ay), innen = r - l - Math.min(Math.max(qx, qy), 0);
      let nx = 0, ny = 0; if (l > 0) { nx = ax / l; ny = ay / l; } else if (qx > qy) nx = 1; else ny = 1;
      const t = Math.max(0, 1 - innen / rand), s = t * t * 127;
      p[k] = 128 - Math.sign(i + .5 - w / 2) * nx * s; p[k + 1] = 128 - Math.sign(j + .5 - h / 2) * ny * s; p[k + 2] = 128; p[k + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    let f = document.getElementById(id); if (f) f.remove();
    svg.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="k"/><feGaussianBlur in="SourceGraphic" stdDeviation="${el.dataset.linse || 5}" result="u"/><feDisplacementMap in="u" in2="k" scale="52" xChannelSelector="R" yChannelSelector="G"/></filter>`);
    el.style.backdropFilter = `url(#${id}) saturate(1.6)`;
  };
  new ResizeObserver(bau).observe(el); bau();
}
document.querySelectorAll('.glas').forEach(linse);
})();
