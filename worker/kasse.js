/* Direkt kaufen: Kasse von Stripe für Geräte ohne Einbinden.
   Die Kasse bleibt geschlossen, bis in Cloudflare die zwei Secrets STRIPE_SECRET_KEY und STRIPE_WEBHOOK_SECRET stehen.
   Mit einem Testschlüssel öffnet sie nur ausserhalb von sceneo.ch, sonst könnte man dort ohne Geld bestellen.
   Ablauf: Browser schickt Artikel und Anzahl, wir rechnen mit unseren Preisen (preise.js), Stripe zeigt die Zahlseite
   und meldet die Zahlung an /api/stripe. Von dort geht die Bestellung per E-Mail an info@sceneo.ch. */
import { WAREN, VERSAND } from './preise.js';
const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } });
const rappen = p => Math.round(p * 100), franken = r => 'CHF ' + (r / 100).toFixed(2);

export function offen(request, env) {
  const key = env.STRIPE_SECRET_KEY || '', live = /^(sk|rk)_live_/.test(key), test = /^(sk|rk)_test_/.test(key);
  return !!env.STRIPE_WEBHOOK_SECRET && (live || (test && !/(^|\.)sceneo\.ch$/.test(new URL(request.url).hostname)));
}
async function stripe(env, pfad, daten) {
  const r = await fetch('https://api.stripe.com/v1/' + pfad, {
    method: daten ? 'POST' : 'GET', signal: AbortSignal.timeout(10000), body: daten,
    headers: { authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'stripe-version': '2026-12-16.endive' },   // feste Version, damit Stripe die Antworten nicht unbemerkt ändert
  });
  const a = await r.json();
  if (!r.ok) throw new Error(`Stripe ${r.status} ${(a.error && (a.error.code || a.error.type)) || ''}`);
  return a;
}

export async function kasse(request, env) {
  if (request.method === 'GET') return json({ offen: offen(request, env) });
  if (request.method !== 'POST') return new Response('Nur GET und POST erlaubt', { status: 405, headers: { allow: 'GET, POST' } });
  const basis = new URL(request.url).origin;
  if (request.headers.get('origin') !== basis) return new Response('Nicht erlaubt', { status: 403 });
  if (!offen(request, env)) return json({ fehler: 'geschlossen' }, 503);
  if (Number(request.headers.get('content-length') || 0) > 5000) return new Response('Anfrage zu gross', { status: 413 });
  let d;
  try { d = await request.json(); } catch { return json({ fehler: 'auswahl' }, 400); }
  const wahl = d && typeof d.waren === 'object' && d.waren ? Object.entries(d.waren) : [];
  if (!wahl.length || wahl.some(([id, n]) => !Object.hasOwn(WAREN, id) || !Number.isInteger(n) || n < 1 || n > WAREN[id].max)) return json({ fehler: 'auswahl' }, 400);
  const summe = wahl.reduce((a, [id, n]) => a + n * rappen(WAREN[id].p), rappen(VERSAND));
  if (rappen(d.summe) !== summe) return json({ fehler: 'preise' }, 409);   // die Seite im Browser ist älter als die Preise hier

  const f = new URLSearchParams({
    mode: 'payment', locale: 'de', success_url: basis + '/bestellt', cancel_url: basis + '/?kasse=zurueck#einzeln',
    integration_identifier: 'hosted_web_0001', origin_context: 'web',   // aus dem Integrationsplan von Stripe
    'adaptive_pricing[enabled]': 'false',   // immer in CHF, wir liefern nur in der Schweiz
    'shipping_address_collection[allowed_countries][0]': 'CH',
    'shipping_options[0][shipping_rate_data][type]': 'fixed_amount',
    'shipping_options[0][shipping_rate_data][display_name]': 'Versand in der Schweiz',
    'shipping_options[0][shipping_rate_data][fixed_amount][amount]': rappen(VERSAND),
    'shipping_options[0][shipping_rate_data][fixed_amount][currency]': 'chf',
    'shipping_options[0][shipping_rate_data][delivery_estimate][minimum][unit]': 'business_day',   // gleiche Lieferzeit wie in sceneo-extra.js und bestellt.html
    'shipping_options[0][shipping_rate_data][delivery_estimate][minimum][value]': 3,
    'shipping_options[0][shipping_rate_data][delivery_estimate][maximum][unit]': 'business_day',
    'shipping_options[0][shipping_rate_data][delivery_estimate][maximum][value]': 5,
    'custom_text[submit][message]': `Mit der Zahlung kaufen Sie die Geräte bei Eggli Sceneo, ohne Einbinden. Es gelten unsere [AGB](${basis}/agb) mit 14 Tagen Rückgabe.`,
  });
  wahl.forEach(([id, n], i) => {
    f.set(`line_items[${i}][quantity]`, n);
    f.set(`line_items[${i}][price_data][currency]`, 'chf');
    f.set(`line_items[${i}][price_data][unit_amount]`, rappen(WAREN[id].p));
    f.set(`line_items[${i}][price_data][product_data][name]`, WAREN[id].n);
  });
  try {
    const s = await stripe(env, 'checkout/sessions', f);
    return json({ url: s.url });
  } catch (e) {
    console.error('Kasse nicht geöffnet:', e.message);
    return json({ fehler: 'dienst' }, 502);
  }
}

/* Unterschrift von Stripe prüfen: HMAC-SHA256 über «Zeit.Inhalt», höchstens 5 Minuten alt. */
async function echt(text, kopf, geheim) {
  const teile = (kopf || '').split(',').map(t => t.trim().split('=')), t = (teile.find(x => x[0] === 't') || [])[1];
  if (!/^\d+$/.test(t || '') || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const enc = new TextEncoder(), key = await crypto.subtle.importKey('raw', enc.encode(geheim), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  for (const [k, v] of teile) {
    if (k !== 'v1' || !/^[0-9a-f]{64}$/.test(v || '')) continue;
    if (await crypto.subtle.verify('HMAC', key, Uint8Array.from(v.match(/../g), h => parseInt(h, 16)), enc.encode(`${t}.${text}`))) return true;   // vergleicht in gleichbleibender Zeit
  }
  return false;
}
export async function zahlung(request, env, mail) {
  if (request.method !== 'POST') return new Response('Nur POST erlaubt', { status: 405, headers: { allow: 'POST' } });
  if (!offen(request, env)) return new Response('Kasse geschlossen', { status: 503 });
  const text = await request.text();
  if (!await echt(text, request.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET)) return new Response('Unterschrift ungültig', { status: 400 });
  const ev = JSON.parse(text), id = ev.data && ev.data.object && ev.data.object.id;
  if (!['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(ev.type)) return new Response('ok');
  try {
    /* Den aktuellen Stand holen statt der Meldung zu glauben: Meldungen können doppelt oder verspätet kommen.
       Nach der E-Mail merken wir uns an der Bestellung bei Stripe, dass sie gemeldet ist. */
    const pfad = 'checkout/sessions/' + encodeURIComponent(id), s = await stripe(env, pfad);
    if (s.payment_status !== 'paid' || (s.metadata && s.metadata.gemeldet)) return new Response('ok');
    const l = await stripe(env, pfad + '/line_items?limit=100');
    const k = s.customer_details || {}, lief = (s.collected_information && s.collected_information.shipping_details) || s.shipping_details || {}, a = lief.address || {};
    const nr = s.id.slice(-8).toUpperCase();
    await mail({
      replyTo: k.email, subject: `${s.livemode ? '' : 'TEST: '}Bestellung ${nr}, bezahlt ${franken(s.amount_total)}`,
      text: [`Bestellung ${nr}${s.livemode ? '' : ' (nur ein Test, kein Geld)'}`, '', ...l.data.map(x => `${x.quantity} × ${x.description}: ${franken(x.amount_total)}`),
        `Versand: ${franken((s.shipping_cost && s.shipping_cost.amount_total) || 0)}`, `Bezahlt: ${franken(s.amount_total)}`, '',
        'Liefern an:', lief.name || k.name || '-', a.line1, a.line2, `${a.postal_code || ''} ${a.city || ''}`.trim(), '',
        `E-Mail: ${k.email || '-'}`, 'Ohne Einbinden gekauft. Zahlung und Rückzahlung: https://dashboard.stripe.com/payments',
        'Kommt diese E-Mail mit derselben Nummer zweimal, ist es dieselbe Bestellung.'].filter(x => x !== undefined && x !== null).join('\n'),
    });
    await stripe(env, pfad, new URLSearchParams({ 'metadata[gemeldet]': new Date().toISOString() })).catch(e => console.error('Bestellung nicht markiert:', e.message));   // die E-Mail ist draussen, darum kein Fehler an Stripe
  } catch (e) {
    console.error('Bestellung nicht gemeldet:', e.message);
    return new Response('Später nochmals', { status: 500 });   // Stripe versucht es bis zu drei Tage lang wieder
  }
  return new Response('ok');
}
