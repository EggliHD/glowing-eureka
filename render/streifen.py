"""COB-LED-Streifen für die Karte im Konfigurator: eine Rolle warmweiss, eine Rolle in Farbe.
Aufruf: python3 streifen.py <breite> <samples> <ziel ohne Endung>   -> <ziel>.webp (2:1)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bausteine import *
import numpy as np
from PIL import Image, ImageFilter
breite, samples, ziel = int(sys.argv[1]), int(sys.argv[2]), os.path.abspath(sys.argv[3])
gruppe('g')
B = .50   # Streifenbreite (10 mm), daraus folgen alle Masse
WEISS = glatt('Platine', (.82, .82, .80), rau=.35, coat=.2); KUPFER = glatt('Kupfer', (.80, .42, .17), rau=.45, metall=.25); STRICH = glatt('Strich', (.05, .05, .05), rau=.6)
def weg(cx, cy, s, r0, windung, steig, lang):
    """Rolle von innen nach aussen, am vordersten Punkt läuft das Ende nach s (+1 rechts, -1 links) weg. Die Leuchtseite zeigt immer nach aussen."""
    p = []; n = int(windung*220)
    for i in range(n+1):
        t = 2*math.pi*windung*(i/n-1); r = r0+steig*(t/(2*math.pi)+windung)
        p.append((cx+s*r*math.sin(t), cy-r*math.cos(t)))
    x, y = p[-1]
    for i in range(1, 261):
        u = i/260; p.append((x+s*lang*u, y+.42*math.sin(u*math.pi*1.55)*u))
    return p
def band(name, p, s, v0, v1, d0, d1, m, von=0, bis=None):
    """Zieht ein Rechteck (Höhe v0 bis v1, Abstand d0 bis d1 von der Mitte nach aussen) dem Weg entlang."""
    q = p[von:bis]; v = []; f = []
    for i, (x, y) in enumerate(q):
        a, b = q[max(0, i-1)], q[min(len(q)-1, i+1)]; tx, ty = b[0]-a[0], b[1]-a[1]; l = math.hypot(tx, ty) or 1
        nx, ny = (ty/l, -tx/l) if s > 0 else (-ty/l, tx/l)
        v += [(x+nx*d, y+ny*d, z) for d, z in ((d0, v0), (d1, v0), (d1, v1), (d0, v1))]
    for i in range(len(q)-1):
        k = 4*i; f += [(k+j, k+(j+1) % 4, k+4+(j+1) % 4, k+4+j) for j in range(4)]
    f += [(3, 2, 1, 0), tuple(len(v)-4+j for j in range(4))]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); me.materials.append(m)
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def dicht(p, d=.02):
    """Gleichmässige Punkte, damit Kupferflächen und Schnittmarken überall denselben Abstand haben."""
    out = [p[0]]; rest = d
    for a, b in zip(p, p[1:]):
        l = math.dist(a, b); t = rest
        while t <= l: out.append((a[0]+(b[0]-a[0])*t/l, a[1]+(b[1]-a[1])*t/l)); t += d
        rest = t-l
    return out
def streifen(name, farbe, staerke, **w):
    s = w['s']; p = dicht(weg(**w)); licht = leucht(name, farbe, staerke)
    band(name+'Platine', p, s, 0, B, -.012, .012, WEISS); band(name+'Licht', p, s, B*.27, B*.73, .012, .040, licht)
    for i in range(30, len(p)-14, 63):
        for z in (.05, .78):   # Lötflächen an jeder Schnittstelle
            for j in (-7, 2): band('Pad', p, s, B*z, B*(z+.17), .012, .0145, KUPFER, i+j, i+j+6)
            band('Schnitt', p, s, B*z, B*(z+.17), .012, .0150, STRICH, i, i+2)
streifen('warm', (1, .52, .19), 3.6, cx=-2.15, cy=.25, s=1, r0=.78, windung=3, steig=.17, lang=4.9)
streifen('farbe', (.62, .03, .95), 2.6, cx=2.45, cy=2.0, s=-1, r0=.70, windung=3, steig=.17, lang=3.4)
quader('Tisch', -30, 30, -12, 30, -.2, 0, glatt('Tisch', (.020, .024, .032), rau=.30, coat=.2))
flaeche('Haupt', (-3, -4, 6), (0, 0, 0), (4, 4), 190, (1, .97, .94), 'g'); welt((.35, .42, .55), .10, 'g')
cam = bpy.data.cameras.new('K'); ko = bpy.data.objects.new('K', cam); sc.collection.objects.link(ko); sc.camera = ko
ort, auf = Vector((.3, -9.2, 4.6)), Vector((.12, .15, .1)); cam.sensor_width = 36; cam.lens = 50; ko.location = ort; ko.rotation_euler = (auf-ort).to_track_quat('-Z', 'Y').to_euler()
r = sc.render; r.engine = 'CYCLES'; r.resolution_x = breite; r.resolution_y = breite//2; c = sc.cycles; c.samples = samples; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6; c.sample_clamp_indirect = 6
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; r.image_settings.file_format = 'PNG'; r.filepath = ziel+'.png'; bpy.ops.render.render(write_still=True)
# Schein um die Lichtlinien
b = Image.open(ziel+'.png').convert('RGB'); a = np.asarray(b, np.float32)/255; h = np.clip(a.max(2, keepdims=True)-.55, 0, 1)/.45*a
for rad, st in ((breite/130, .25), (breite/30, .30)):
    g = np.asarray(Image.fromarray((h*255).astype('uint8')).filter(ImageFilter.GaussianBlur(rad)), np.float32)/255; a = 1-(1-a)*(1-st*g)
Image.fromarray((np.clip(a, 0, 1)*255).astype('uint8')).save(ziel+'.webp', quality=82, method=6)
