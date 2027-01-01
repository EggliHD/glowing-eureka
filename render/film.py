"""Setzt die Kamerafahrt zu kurzen Filmen zusammen (je Strecke vorwärts und rückwärts, Hoch- und Querformat).
Aufruf: film.py <ordner> <website/bilder/film> [teile]   In <ordner> liegen auftakt, fahrt, halt, licht und licht78 (alle aus haus.py).
Teile (ohne Angabe alles): hoch-auftakt, quer-auftakt, hoch-0 bis quer-2 (Filme), stand, szene."""
import sys, os, json, subprocess
from concurrent.futures import ProcessPoolExecutor
import numpy as np, cv2
O, Z = sys.argv[1:3]; F, L = O+'/fahrt', O+'/licht'; HALT = [0, 66, 126, 192]; T_ = [0, .36, .66, 1]; N = 193; NA = 165; os.makedirs(Z, exist_ok=True)   # wie in haus.py
gl = lambda a, b, x: (lambda k: k*k*(3-2*k))(min(1, max(0, (x-a)/(b-a))))
FORMAT = {   # Breite, Höhe, dann je Halt: Bildbreite (Anteil der Fensterbreite), Mitte x, Mitte y
    'hoch': (1080, 1920, [(1.28, .503, .72), (1.70, .5, .39), (2.1, .626, .44), (1.42, .51, .40)]),
    'quer': (1920, 1200, [(.76, .73, .54), (1.0, .61, .53), (1.18, .5, .5), (.90, .64, .51)])}
def raster(w, h): return np.meshgrid((np.arange(w)+.5)/w, (np.arange(h)+.5)/h)
def rad(X, Y, cx, cy, rx, ry, ende): return np.clip(1-np.hypot((X-cx)/rx, (Y-cy)/ry)/ende, 0, 1)[..., None]
def himmel(w, h, tag, nah):
    X, Y = raster(w, h); c = lambda s: np.array([int(s[i:i+2], 16) for i in (5, 3, 1)], float)
    b = c('#0a0d14')*(1-Y[..., None])+c('#0e121b')*Y[..., None]
    a = rad(X, Y, 1, 0, .9, .7, .65); b = b*(1-a)+c('#1d2a47')*a; a = rad(X, Y, .66, .62, .58, .6, .7)*.9; b = b*(1-a)+c('#2c2a33')*a
    if w > h: a = rad(X, Y, .62, .8, .4, .26, .75)*.18*(1-nah); b = b*(1-a)+np.array([90, 170, 255.])*a
    return b*(1-tag)+c('#f3f4f7')*tag
def maske(w, h):
    X, Y = raster(w, h); f = lambda t, r: np.clip(np.minimum(t, 1-t)/r, 0, 1); m = f(X, .07)*f(Y, .06); return (m*m*(3-2*m)).astype(np.float32)
MASKEN = {}
zeitpunkt = lambda i: float(np.interp(i, HALT, T_))
def lage(fmt, i):
    w, h, P = FORMAT[fmt]; s = max(k for k in range(3) if HALT[k] <= i) if i < N-1 else 2; k = gl(HALT[s], HALT[s+1], i); b, x, y = [a+(c-a)*k for a, c in zip(P[s], P[s+1])]
    return b*w/1280, x*w-b*w/2, y*h-b*w*.375
def lies(p):
    a = cv2.imread(p, cv2.IMREAD_UNCHANGED).astype(np.float32); g = a.shape[:2]; M = MASKEN.setdefault(g, maske(g[1], g[0])); al = a[..., 3:]/255*M[..., None]; return np.dstack([a[..., :3]*al, al])   # vormultipliziert
def setze(fmt, i, a, grund):
    w, h, _ = FORMAT[fmt]; s0, x, y = lage(fmt, i); s = s0*1280/a.shape[1]; x += (s-s0)/2; y += (s-s0)/2; q = cv2.warpAffine(a, np.float32([[s, 0, x], [0, s, y]]), (w, h), flags=cv2.INTER_CUBIC if s > 1 else cv2.INTER_AREA)
    return grund*(1-q[..., 3:])+q[..., :3]
def fein(b, i): return np.clip(b+np.random.default_rng(i).uniform(-.6, .6, b.shape[:2])[..., None]+.5, 0, 255).astype(np.uint8)
def bild(fmt, i, ordner=F):
    w, h, _ = FORMAT[fmt]; t = zeitpunkt(i); return fein(setze(fmt, i, lies(f'{ordner}/{i:03d}.png'), himmel(w, h, gl(.70, .97, t), gl(.4, .6, t))), i)
def webp(b, name, q): cv2.imwrite(f'{Z}/{name}.webp', b, [cv2.IMWRITE_WEBP_QUALITY, q])
def auftakt(fmt, i): w, h, _ = FORMAT[fmt]; return fein(setze(fmt, 0, lies(f'{O}/auftakt/{i:03d}.png'), himmel(w, h, 0, 0)), i)
def strecke(a):
    fmt, s = a; w, h, _ = FORMAT[fmt]; roh = f'{O}/{fmt}-{s}.mkv'; ein = ['ffmpeg', '-v', 'error', '-y']
    p = subprocess.Popen(ein+['-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', '60', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '6', roh], stdin=subprocess.PIPE)
    for i in range(NA) if s == 'auftakt' else range(HALT[s], HALT[s+1]+1): p.stdin.write((auftakt if s == 'auftakt' else bild)(fmt, i).tobytes())
    p.stdin.close(); p.wait()
    if s == 'auftakt': webp(auftakt(fmt, 0), fmt+'-start', 84)
    for richtung, f in (('', 'null'),) if s == 'auftakt' else (('v', 'null'), ('r', 'reverse')):
        subprocess.run(ein+['-i', roh, '-vf', f, '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-bf', '2', '-g', '200', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-movflags', '+faststart', '-an', f'{Z}/{fmt}-{s}{richtung}.mp4'], check=True)
    os.remove(roh); return a
def stand(fmt):
    w, h, _ = FORMAT[fmt]
    for k, i in enumerate(HALT): webp(bild(fmt, i, O+'/halt'), f'{fmt}-halt{k}', 84)
    A = lies(L+'/aus.png'); g0 = himmel(w, h, 0, 0); aus = setze(fmt, 0, A, g0); webp(fein(aus, 1), f'{fmt}-aus', 86)
    for g in ('wohnen', 'kueche', 'schlafen', 'buero', 'aussen'): webp(np.clip(setze(fmt, 0, lies(f'{L}/{g}.png'), g0)-aus-1, 0, 255).astype(np.uint8), f'{fmt}-{g}', 82)
def szene(fmt):   # Halt 2 (Wohnzimmer): Bild ohne Innenlicht und vier Lichtschichten, daraus mischt die Seite die Szenen
    w, h, _ = FORMAT[fmt]; i = HALT[2]; t = zeitpunkt(i); g = himmel(w, h, gl(.70, .97, t), gl(.4, .6, t)); s = lambda n: setze(fmt, i, lies(f'{O}/licht78/{n}.png'), g)
    aus = s('aus'); webp(fein(aus, 2), f'{fmt}-s2-aus', 86)
    for n, teile in (('wohnen', ['wohnen']), ('schlafen', ['schlafen']), ('rest', ['kueche', 'buero']), ('tv', ['tv'])): webp(np.clip(sum(s(k)-aus for k in teile)-1, 0, 255).astype(np.uint8), f'{fmt}-s2-{n}', 82)
def netz():   # Lage der Geräte am Halt 1, für PUNKTE in start.js
    an = json.load(open(F+'/anker.json'))[str(HALT[1])]
    return {f: {k: [round((v[0]*1280*s+x)), round((v[1]*960*s+y))] for k, v in an.items()} for f in FORMAT for s, x, y in [lage(f, HALT[1])]}
if __name__ == '__main__':
    nur = sys.argv[3:] or [f'{f}-{s}' for f in FORMAT for s in ('auftakt', 0, 1, 2)]+['stand', 'szene']
    with ProcessPoolExecutor(3) as ex: list(ex.map(strecke, [(f, s if s == 'auftakt' else int(s)) for f, s in (n.split('-') for n in nur if '-' in n)]))
    if 'stand' in nur: [stand(f) for f in FORMAT]; print(json.dumps(netz()))
    if 'szene' in nur: [szene(f) for f in FORMAT]
