/* Schreibt worker/preise.js: Was man direkt kaufen kann, mit Preis und Höchstzahl.
   Läuft bei jedem Cloudflare-Build von selbst (wrangler.jsonc, «build»). So gelten an der Kasse immer die Preise aus website/sceneo-extra.js.
   Nicht direkt kaufen kann man: neue Wallboxen (extern), alles mit klaeren: true, Meterware und die Steuerung einer bestehenden Wallbox. */
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
const lies = f => readFileSync(new URL('../website/' + f, import.meta.url), 'utf8');
const js = lies('sceneo-extra.js'), von = js.indexOf('const isGreen'), bis = js.indexOf('const START = {');
if (von < 0 || bis < von) throw new Error('Liste GROUPS in sceneo-extra.js nicht gefunden');
const GROUPS = vm.runInNewContext(js.slice(von, bis) + ';GROUPS', { document: { querySelector: () => null } });
const gruppe = id => GROUPS.find(g => g.id === id), waren = { kam: { n: 'Kamera für draussen', p: gruppe('kam').cam, max: 8 } };
for (const o of [...gruppe('wand').opts, ...gruppe('geraete').opts]) {
  if (o.extern || o.klaeren || o.id === 'wallbox') continue;
  for (const u of o.v || [o]) waren[u.id] = { n: u.n, p: u.p, max: o.max || 30 };
}
const versand = +(lies('index.html').match(/data-einzel="versand" data-preis="([\d.]+)"/) || [])[1];
for (const [id, w] of Object.entries({ ...waren, versand: { n: 'Versand', p: versand, max: 1 } })) if (!w.n || !(w.p > 0)) throw new Error('Kein gültiger Preis: ' + id);
writeFileSync(new URL('preise.js', import.meta.url), `/* Automatisch erstellt von preise-bauen.mjs, nicht von Hand ändern. */\nexport const VERSAND = ${versand};\nexport const WAREN = ${JSON.stringify(waren, null, 1)};\n`);
console.log(Object.keys(waren).length + ' Artikel für die Kasse');
