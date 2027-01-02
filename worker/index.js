/* Sceneo: nimmt das Anfrageformular entgegen und schickt es per E-Mail an info@sceneo.ch.
   Dazu /api/anfahrt: Strassenkilometer von Kerzers bis zur Adresse des Kunden.
   Alles andere liefert Cloudflare direkt aus dem Ordner website. */
import { kasse, zahlung } from './kasse.js';   // Direkt kaufen mit Stripe
const AN = 'info@sceneo.ch';
const VON = { email: 'formular@sceneo.ch', name: 'Sceneo Website' };
const MAX_BYTES = 100_000;

const weiter = (request, pfad) => Response.redirect(new URL(pfad, request.url).href, 303);
const einzeilig = s => s.replace(/[\r\n\t]+/g, ' ').trim();

export async function anfrage(request, env) {
  if (request.method !== 'POST') return new Response('Nur POST erlaubt', { status: 405, headers: { allow: 'POST' } });
  // Nur Anfragen von der eigenen Seite annehmen.
  const herkunft = request.headers.get('origin');
  if (herkunft !== new URL(request.url).origin) return new Response('Nicht erlaubt', { status: 403 });
  if (Number(request.headers.get('content-length') || 0) > MAX_BYTES) return new Response('Anfrage zu gross', { status: 413 });

  let form;
  try { form = await request.formData(); } catch { return weiter(request, '/fehler'); }
  const feld = (name, max = 200) => { const v = form.get(name); return typeof v === 'string' ? v.trim().slice(0, max) : ''; };

  // Verstecktes Feld: Menschen lassen es leer, Spam-Programme füllen es aus.
  if (feld('bot-field')) return weiter(request, '/danke');

  const name = einzeilig(feld('name')), email = einzeilig(feld('email'));
  if (!name || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) return weiter(request, '/fehler');

  const wuensche = [...form.entries()].filter(([k, v]) => k.startsWith('wunsch_') && typeof v === 'string').slice(0, 30).map(([, v]) => '- ' + einzeilig(v).slice(0, 200));
  const text = [
    `Name: ${name}`,
    `E-Mail: ${email}`,
    `Telefon: ${einzeilig(feld('telefon')) || '-'}`,
    `Ort oder PLZ: ${einzeilig(feld('ort')) || '-'}`,
    `Wunschtermin: ${einzeilig(feld('termin')) || '-'}`,
    '', 'Wünsche:', wuensche.join('\n') || '-',
    '', 'Nachricht:', feld('nachricht', 5000) || '-',
    '', 'Zusammenstellung aus dem Konfigurator:', feld('zusammenstellung', 5000) || '-',
  ].join('\n');

  try {
    await env.EMAIL.send({ to: AN, from: VON, replyTo: email, subject: `Anfrage von ${name}`.slice(0, 150), text });
  } catch (e) {
    console.error('Anfrage nicht gesendet:', e.code || '', e.message);
    return weiter(request, '/fehler');
  }
  return weiter(request, '/danke');
}

/* ---- Anfahrt ----
   1. swisstopo macht aus der Adresse einen Standort, 2. der Routendienst von FOSSGIS (OpenStreetMap) misst den Weg auf der Strasse.
   Der Browser fragt nur uns: So sehen die Dienste keine IP-Adresse der Kunden. Adressen nie protokollieren.
   FOSSGIS erlaubt höchstens eine Anfrage pro Sekunde und keine starke Nutzung. Fällt der Dienst aus, schätzen wir aus der Luftlinie. */
const START = { strasse: 'Gümmi 1', plz: '3210 Kerzers' };
const UMWEG = 1.3;   // Strasse gegenüber Luftlinie, nur für die Schätzung
let startOrt = null;
const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } });
const holen = async (url, mehr) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(5000), headers: { 'user-agent': 'website-anfahrt/1.0', accept: 'application/json' }, ...mehr });
  if (!r.ok) throw new Error('Status ' + r.status);
  return r.json();
};
async function suche(text, origins, plz) {
  const q = new URLSearchParams({ searchText: text, type: 'locations', origins, limit: '5', sr: '4326' });
  const a = ((await holen('https://api3.geo.admin.ch/rest/services/api/SearchServer?' + q)).results || []).map(r => r.attrs);
  const t = a.map(x => ({ lat: x.lat, lon: x.lon, ort: String(x.label).replace(/<[^>]*>/g, '').trim() })).find(x => x.ort.includes(plz) && Number.isFinite(x.lat) && Number.isFinite(x.lon));
  return t || null;
}
/* Strasse unbekannt oder leer: Dann gilt die Mitte des Orts, und der Kunde sieht, womit wir rechnen. */
async function standort(strasse, ort) {
  const plz = (ort.match(/\b\d{4}\b/) || [])[0];
  if (!plz) return null;
  return (strasse && await suche(`${strasse} ${ort}`.split(/[\s,]+/).slice(0, 10).join(' '), 'address', plz)) || suche(plz, 'zipcode', plz);
}
const luftlinie = (a, b) => {
  const r = Math.PI / 180, h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
export async function anfahrt(request) {
  if (request.method !== 'POST') return new Response('Nur POST erlaubt', { status: 405, headers: { allow: 'POST' } });
  if (request.headers.get('origin') !== new URL(request.url).origin) return new Response('Nicht erlaubt', { status: 403 });
  if (Number(request.headers.get('content-length') || 0) > 2000) return new Response('Anfrage zu gross', { status: 413 });
  let strasse, plz;
  try { const d = await request.json(); strasse = einzeilig(String(d.strasse || '')).slice(0, 80); plz = einzeilig(String(d.plz || '')).slice(0, 60); } catch { return json({ fehler: 'adresse' }, 404); }
  try {
    const ziel = await standort(strasse, plz);
    if (!ziel) return json({ fehler: 'adresse' }, 404);
    startOrt = startOrt || await standort(START.strasse, START.plz);
    if (!startOrt) throw new Error('Startadresse nicht gefunden');
    const punkt = o => o.lon.toFixed(3) + ',' + o.lat.toFixed(3);
    try {
      const d = await holen(`https://routing.openstreetmap.de/routed-car/route/v1/driving/${punkt(startOrt)};${punkt(ziel)}?overview=false`, { cf: { cacheEverything: true, cacheTtl: 86400 } });
      if (d.code !== 'Ok') throw new Error(d.code);
      return json({ km: Math.round(d.routes[0].distance / 1000), ort: ziel.ort });
    } catch (e) {
      console.error('Route nicht berechnet, geschätzt:', e.message);
      return json({ km: Math.round(luftlinie(startOrt, ziel) * UMWEG), ort: ziel.ort, geschaetzt: true });
    }
  } catch (e) {
    console.error('Anfahrt nicht berechnet:', e.message);
    return json({ fehler: 'dienst' }, 502);
  }
}

export default {
  async fetch(request, env) {
    const pfad = new URL(request.url).pathname;
    if (pfad === '/api/anfrage') return anfrage(request, env);
    if (pfad === '/api/anfahrt') return anfahrt(request);
    if (pfad === '/api/kasse') return kasse(request, env);
    if (pfad === '/api/stripe') return zahlung(request, env, m => env.EMAIL.send({ to: AN, from: VON, ...m }));
    return new Response('Nicht gefunden', { status: 404 });
  },
};
