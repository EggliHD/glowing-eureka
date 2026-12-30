/* Sceneo: nimmt das Anfrageformular entgegen und schickt es per E-Mail an info@sceneo.ch.
   Alles andere liefert Cloudflare direkt aus dem Ordner website. */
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

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === '/api/anfrage') return anfrage(request, env);
    return new Response('Nicht gefunden', { status: 404 });
  },
};
