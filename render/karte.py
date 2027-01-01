"""Bild für die Karte «Ihr Haus als 3D-Dashboard» auf der Startseite.
Fotografiert die Energie-Ansicht des echten Dashboards (website/haus3d.js) am Mittag: Haus, Leitungen und Knoten,
aber ohne die wandernden Lichtpunkte und die drehenden Ringe. Die zeichnet start.js lebendig darüber.
Aufruf: karte.py [website] [ziel]    Vorgaben: ../website und ../website/bilder
Braucht: pip install playwright pillow, dazu ein Chromium (playwright install chromium oder CHROMIUM=/pfad/zu/chrome).
Am Ende steht die Kamera (VP) für start.js. Sie ändert sich nur, wenn sich KAMERA hier ändert."""
import sys, os, io, json, asyncio, functools, threading, http.server
from playwright.async_api import async_playwright
from PIL import Image

HIER = os.path.dirname(os.path.abspath(__file__))
SEITE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else HIER + '/../website')
ZIEL = os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else SEITE + '/bilder')
STUNDE = 12.4                                   # Solarstrom im Überschuss: Alle drei Leitungen führen Strom
KAMERA = dict(z=[5.7, 1.7, 3.4], d=26.5, az=-47, el=19)
# Name, Breite und Höhe der Bühne in CSS-Pixeln, Pixeldichte, Strichstärke wie am Computer (1) oder am Handy (0)
BILDER = [('energie', 800, 600, 2, 1), ('energie-klein', 400, 300, 3, 0)]

def flicke(js):
    """Nur für die Aufnahme: Bewegtes ausblenden, Pixeldichte und Strichstärke von aussen vorgeben."""
    def tausche(alt, neu):
        nonlocal js
        assert alt in js, 'haus3d.js hat sich geändert, Stelle fehlt: ' + alt
        js = js.replace(alt, neu)
    tausche('float schweif=an*exp(', 'float schweif=0.*an*exp(')                                   # Lichtpunkte auf den Leitungen
    tausche('+ring(r,.34+p*.6,b*1.5)*(1.-p)*.5*uArt.z', '')                                        # Ring, der sich ausbreitet
    tausche('ring(r,.56,b*1.3)*smoothstep(.1,.16,fract(w/2.0944+t*.10))*.75+ring(r,.72,b)*smoothstep(.55,.6,fract(w/3.1416-t*.07))*.6+', '')   # drehende Ringe am Kern
    tausche('exp(-pow((vP.z-mod(uZeit*1.5,13.)+2.)*3.2,2.))*.20', '0.')                            # Lichtband, das durchs Haus wandert
    tausche('const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * dpr)', 'const dpr = window.__dpr, w = Math.round(c.clientWidth * dpr)')
    tausche('W_ = (c.clientWidth > 700 ? 20 : 16) * dpr, mass = dpr * (c.clientWidth > 700 ? 1.15 : .95)', 'W_ = (window.__breit ? 20 : 16) * dpr, mass = dpr * (window.__breit ? 1.15 : .95)')
    tausche('const gr = c.clientWidth > 700 ? 1 : .72;', 'const gr = window.__breit ? 1 : .72;')
    tausche('const eD = nach(deck.energie ?? 0,', 'window.__VP = Array.from(VP); const eD = nach(deck.energie ?? 0,')
    return js

async def aufnahme(p, port, name, b, h, dpr, breit):
    k = os.environ.get('CHROMIUM')
    br = await p.chromium.launch(**({'executable_path': k} if k else {}), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    # «Weniger Bewegung» hält im Dashboard alles an: So ist jede Aufnahme gleich
    pg = await (await br.new_context(viewport={'width': 1000, 'height': 800}, device_scale_factor=dpr, reduced_motion='reduce')).new_page()
    pg.on('pageerror', lambda e: print('Fehler auf der Seite:', e))
    async def liefere(route): await route.fulfill(body=flicke(open(SEITE + '/haus3d.js', encoding='utf-8').read()), content_type='text/javascript')
    await pg.route('**/haus3d.js', liefere)
    await pg.add_init_script(f'window.__dpr={dpr};window.__breit={breit};')
    await pg.goto(f'http://127.0.0.1:{port}/index.html')
    await pg.evaluate("document.querySelector('#haus3d').scrollIntoView()")
    await pg.wait_for_function("document.querySelector('#haus3d').steuer", timeout=120000)
    await pg.add_style_tag(content=f'''#haus3d{{position:fixed!important;left:0!important;top:0!important;width:{b}px!important;height:{h}px!important;max-height:none!important;min-height:0!important;margin:0!important;border-radius:0!important;z-index:99999!important;display:block!important}}
.h3-buehne{{position:absolute!important;inset:0!important}}.h3-feld,.h3-kopf,.h3-zoom,.h3-tag,.h3-meldung,.h3-pillen{{display:none!important}}''')
    await pg.wait_for_timeout(600)
    await pg.evaluate("""([std, k]) => { const s = document.querySelector('#haus3d').steuer; s.stunde(std, true); s.waehle(s.ENERGIE);
        Object.assign(s.K, { zz: k.z, zd: k.d, zaz: k.az, zel: k.el }); s.wach(); }""", [STUNDE, KAMERA])
    await pg.wait_for_timeout(1500)
    await pg.evaluate("document.querySelector('#haus3d').steuer.wach()")
    await pg.wait_for_timeout(800)
    vp, en = await pg.evaluate("[window.__VP, document.querySelector('#haus3d').steuer.EN]")
    png = await pg.locator('#haus3d .h3-buehne > canvas').screenshot()
    await br.close()
    bild = Image.open(io.BytesIO(png)).convert('RGB'); assert bild.size == (b * dpr, h * dpr), bild.size
    bild.save(f'{ZIEL}/{name}.webp', 'WEBP', quality=84, method=6)
    print(f'{name}.webp  {bild.size[0]}x{bild.size[1]}  {os.path.getsize(f"{ZIEL}/{name}.webp") // 1024} kB  Grund {bild.getpixel((4, 4))}')
    return vp, en

async def main():
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(type('Still', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=SEITE))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    async with async_playwright() as p:
        for name, b, h, dpr, breit in BILDER: vp, en = await aufnahme(p, server.server_address[1], name, b, h, dpr, breit)
    server.shutdown()
    print('Werte am Mittag (kW): Solar %.2f, Wärmepumpe %.2f, Warmwasser %.2f, Rest %.2f' % (en['sol'], en['wp'], en['ww'], en['rest']))
    print('Für start.js:\n  const VP = [' + ', '.join(f'{v:.5g}' for v in vp) + '];')
asyncio.run(main())
