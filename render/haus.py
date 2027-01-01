"""Haus für die Startseite. Aufruf: haus.py <modus> <breite> <samples> <zielordner> [bilder z.B. 0-192 oder 0,10,20]
Modi: auftakt (Haus dreht ins Bild), fahrt (Kamerafahrt beim Scrollen), licht (Bild 0 mit einzeln geschalteten Lampen), dreh (drehbares Modell), modell (Haus zum Steuern)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bausteine import *
import json
from bpy_extras.object_utils import world_to_camera_view as wcv
modus, breite, samples, ziel = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
os.makedirs(ziel, exist_ok=True); random.seed(7)
DREH = modus == 'dreh'; MODELL = modus == 'modell'   # modell: begehbares Haus für den Browser, siehe modell.py
GROSS = not DREH   # breites Haus mit Flur, Büro und Bad; nur das alte Drehmodell bleibt schmal
BX, BY, H, Z2 = 11.6 if GROSS else 9.0, 6.0, 2.55, 2.80
EX = BX-9.0; KX = 1.6 if GROSS else 0   # EX: alles rechts vom Haus rückt mit, KX: Küchenzeile
WARM = (1.0, 0.62, 0.30); TAGF = (1.0, 0.93, 0.84)
for g_ in ('grund', 'wohnen', 'kueche', 'schlafen', 'buero', 'aussen', 'tag'): gruppe(g_)

WEISS = putz('Innenputz', (0.74, 0.72, 0.68), korn=120, st=0.10); KANTE = glatt('Kante', (0.78, 0.77, 0.75), rau=0.6)
FASS = putz('Fassade', (0.70, 0.69, 0.66), korn=60, st=0.25); LATTE = holz('Lärche', stab=0.11, hell=1.15, achse='y')
BLAU = putz('Wand blau', (0.13, 0.19, 0.25), korn=120, st=0.1); LEHM = putz('Wand Lehm', (0.46, 0.33, 0.24), korn=120, st=0.1)
PARKETT = holz('Parkett', stab=0.16, hell=1.15); EICHE = holz('Eiche', stab=0.09, hell=1.1)
DUNKEL = glatt('Dunkel', (0.022, 0.024, 0.027), rau=0.42); DACH = glatt('Dach', (0.040, 0.044, 0.050), rau=0.5); RAHMEN = glatt('Fensterrahmen', (0.030, 0.032, 0.036), rau=0.35)
STOFF = putz('Stoff', (0.44, 0.42, 0.39), korn=260, st=.9, rau=.95); SOFA = putz('Sofa', (0.30, 0.33, 0.37), korn=260, st=.9, rau=.95); BETT = putz('Bettzeug', (0.76, 0.75, 0.72), korn=40, st=.8, rau=.95)
SENF = putz('Senf', (0.56, 0.31, 0.08), korn=200, st=.8); TEPP = putz('Teppich', (0.56, 0.53, 0.47), korn=300, st=1, rau=1); METALL = glatt('Metall', (.55, .55, .56), rau=.28, metall=1); LACK = glatt('Lack', (.78, .77, .75), rau=.3, coat=.3)
STEIN = putz('Stein', (0.34, 0.34, 0.335), korn=40, st=.5); SOCKEL = putz('Sockelplatte', (0.10, 0.105, 0.115), korn=80, st=.25, rau=.6)
RASEN = putz('Rasen', (0.085, 0.125, 0.060), korn=60, st=1.0, rau=1); LAUB = putz('Laub', (0.075, 0.120, 0.060), korn=30, st=1.0, rau=.9); LAUB2 = putz('Laub 2', (0.13, 0.15, 0.07), korn=30, st=1.0, rau=.9)
PV = glatt('PV', (0.008, 0.014, 0.034), rau=.16, coat=.6); PVR = glatt('PV Raster', (.16, .18, .22), rau=.4, metall=.6); BILD = leucht('Bildschirm', (.42, .62, 1.0), 1.4)

if MODELL:
    for m_ in (METALL, PVR):
        for n_ in m_.node_tree.nodes:
            if n_.type == 'BSDF_PRINCIPLED': n_.inputs['Metallic'].default_value = 0
    _q = quader
    def quader(name, x0, x1, y0, y1, z0, z1, m, fase=0.0, seg=3): return _q(name, x0, x1, y0, y1, z0, z1, m, fase if fase >= .008 else 0, 3 if fase >= .03 else 1)
    import bausteine; bausteine.ECKEN = lambda r: 8 if r < .02 else 12 if r < .06 else 28
KUGEL = 3 if MODELL else 5
def glas():
    m = bpy.data.materials.new('Glas'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = nd(nt, 'ShaderNodeOutputMaterial'); t = nd(nt, 'ShaderNodeBsdfTransparent'); g = nd(nt, 'ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .03; g.inputs['Color'].default_value = (.75, .82, .9, 1)
    t.inputs[0].default_value = (.90, .93, .95, 1); f = nd(nt, 'ShaderNodeFresnel'); f.inputs[0].default_value = 1.5; x = nd(nt, 'ShaderNodeMixShader')
    nt.links.new(f.outputs[0], x.inputs[0]); nt.links.new(t.outputs[0], x.inputs[1]); nt.links.new(g.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], o.inputs[0]); return m
GLAS = glas()
# ---- Vorderwand: jedes Material bekommt eine Schnitthöhe, darüber ist es durchsichtig ----
SCHNITT = []
def schnittbar(m):
    k = m.copy(); k.name = m.name+' vorn'; nt = k.node_tree; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); alt = out.inputs[0].links[0].from_socket
    p = nd(nt, 'ShaderNodeNewGeometry'); s = nd(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(p.outputs['Position'], s.inputs[0])
    v = nd(nt, 'ShaderNodeValue'); v.outputs[0].default_value = 99; SCHNITT.append(v.outputs[0])
    ueber = math_(nt, 'GREATER_THAN', s.outputs[2], v.outputs[0]); t = nd(nt, 'ShaderNodeBsdfTransparent'); x = nd(nt, 'ShaderNodeMixShader')
    nt.links.new(ueber, x.inputs[0]); nt.links.new(alt, x.inputs[1]); nt.links.new(t.outputs[0], x.inputs[2])
    # heller Rand an der Schnittkante
    nah = math_(nt, 'MULTIPLY', math_(nt, 'GREATER_THAN', s.outputs[2], math_(nt, 'SUBTRACT', v.outputs[0], 0.035)), math_(nt, 'LESS_THAN', s.outputs[2], v.outputs[0]))
    e = nd(nt, 'ShaderNodeEmission'); e.inputs[0].default_value = (1, .78, .52, 1); e.inputs[1].default_value = 5; y = nd(nt, 'ShaderNodeMixShader')
    nt.links.new(nah, y.inputs[0]); nt.links.new(x.outputs[0], y.inputs[1]); nt.links.new(e.outputs[0], y.inputs[2]); nt.links.new(y.outputs[0], out.inputs[0]); return k
VF, VR, VG, VI, VL, VD, VK, VM, VB = [schnittbar(m) for m in (FASS, RAHMEN, GLAS, WEISS, LATTE, DUNKEL, KANTE, METALL, BETT)]

FENSTER = []
def wand(name, achse, fest, dicke, a0, a1, z0, z1, loecher, ma, mi, mr, mg, aussen):
    """Wand entlang x oder y mit Fensterlöchern (a0,a1,z0,z1[,teile]); aussen = -1/+1 Seite nach aussen."""
    def q(n, a, b, c, d, t0, t1, m, f=0): return quader(n, *((a, b, t0, t1) if achse == 'x' else (t0, t1, a, b)), c, d, m, fase=f)
    f0, f1 = fest, fest+dicke; mitte = f0+dicke*.5
    schichten = ((f0, mitte, ma if aussen < 0 else mi), (mitte, f1, mi if aussen < 0 else ma))
    kanten = sorted({a0, a1, *[v for l in loecher for v in l[:2]]})
    for u, v in zip(kanten, kanten[1:]):
        l = [w for w in loecher if w[0] <= u+1e-6 and w[1] >= v-1e-6]
        stuecke = [(z0, l[0][2]), (l[0][3], z1)] if l else [(z0, z1)]
        for c, d in stuecke:
            if d-c > .005:
                for t0, t1, m in schichten: q(name, u, v, c, d, t0, t1, m)
    for w in loecher:
        vor = set(sc.objects); u, v, c, d = w[:4]; n = w[4] if len(w) > 4 else 1; r = .055; t0, t1 = mitte-.045, mitte+.045
        q('Glas', u, v, c, d, mitte-.004, mitte+.004, mg)
        for x0, x1, y0, y1 in [(u, v, c, c+r), (u, v, d-r, d), (u, u+r, c, d), (v-r, v, c, d)]+[(u+(v-u)*k/n-r*.5, u+(v-u)*k/n+r*.5, c, d) for k in range(1, n)]: q('Rahmen', x0, x1, y0, y1, t0, t1, mr, .006)
        if MODELL: FENSTER.append({'achse': achse, 'u': u, 'v': v, 'z0': c, 'z1': d, 'mitte': mitte, 'aussen': aussen, 'n': n}); [bpy.data.objects.remove(o) for o in set(sc.objects)-vor]
W = .26
def polster(n, x0, x1, y0, y1, z0, z1, m, f=.05): return quader(n, x0, x1, y0, y1, z0, z1, m, fase=f, seg=5)
# ---- Grundplatte (Architekturmodell) ----
P = quader('Platte', -2.7, 11.7+EX, -3.9, 7.5, -.55, -.10, SOCKEL, fase=.10, seg=6)
quader('Rasen', -2.55, 11.55+EX, -3.75, 7.35, -.11, -.03, RASEN, fase=.03)
quader('Terrasse', .1, 5.0, -2.7, -.02, -.06, .00, STEIN, fase=.01)
for k in range(1, 6): quader('Fuge', .1+k*.816, .1+k*.816+.012, -2.7, -.02, -.01, .002, SOCKEL)
for k in range(1, 3): quader('Fuge', .1, 5.0, -2.7+k*.9, -2.7+k*.9+.012, -.01, .002, SOCKEL)
for k in range(6): quader('Tritt', 5.45, 6.75, -3.65+k*.6, -3.18+k*.6, -.06, .004, STEIN, fase=.012)
if not DREH: quader('Vordach', 5.2, 7.0, -1.05, -.0, 2.36, 2.46, VD, fase=.01)
# ---- Decken und Wände ----
quader('Boden EG', 0, BX, 0, BY, -.12, -.001, KANTE); quader('Parkett EG', W/2, BX-W/2, W/2, BY-W/2, -.001, .012, PARKETT)
if not DREH and not GROSS: quader('Decke EG', .005, BX-.005, .02, BY-.005, H, Z2-.02, KANTE)
if not DREH: GROSS or quader('Parkett OG', W/2, BX-W/2, .02, BY-W/2, Z2-.02, Z2, PARKETT)
EGV = [(.7, 4.7, .06, 2.30, 3), (5.55, 6.60, .03, 2.25, 1), (7.25, 8.55, .95, 2.20, 2)]
if GROSS: EGV[2] = (8.0, 10.4, .95, 2.20, 3)
OGV = [(.8, 2.9, Z2+.55, Z2+2.1, 2), (3.7, 4.7, Z2+.55, Z2+2.1, 1), (5.9, 8.3, Z2+.55, Z2+2.1, 3)]
if GROSS: OGV[2:] = [(5.65, 6.75, Z2+.55, Z2+2.1, 1), (8.0, 10.5, Z2+.55, Z2+2.1, 3)]
if not DREH:
    wand('Vorn EG', 'x', 0, W, 0, BX, -.03, Z2-.13, EGV, VF, VI, VR, VG, -1); wand('Vorn OG', 'x', 0, W, 0, BX, Z2-.13, Z2+H, OGV, VF, VI, VR, VG, -1)
    vor_tuer = set(sc.objects); quader('Türblatt', 5.60, 6.55, .10, .16, .05, 2.20, VL); rohr('Griff', (6.42, .04, .8), (6.42, .04, 1.5), .014, VM); TUER = set(sc.objects)-vor_tuer
    quader('Holz', 4.78, 5.50, -.03, .0, -.03, 2.42, VL); quader('Holz', 6.65, 7.20, -.03, .0, -.03, 2.42, VL)
HT = 1.15 if DREH else H
if DREH: [quader('Vorn tief', a, b, 0, W, -.03, 1.15, FASS) for a, b in ((0, .7), (4.7, 5.55), (6.6, BX))]
#   # drehbares Modell: Wände tief geschnitten
for z, wl, wr, mL, mR in ((0, [(1.6, 3.6, .9, 2.15, 2)], [(1.2, 2.6, .95, 2.15, 1), (3.6, 4.8, .95, 2.15, 1)], LEHM, WEISS), (Z2, [(2.0, 3.8, Z2+.8, Z2+2.1, 2)], [(1.4, 2.8, Z2+.7, Z2+2.1, 1), (3.8, 5.0, Z2+.7, Z2+2.1, 1)], BLAU, WEISS)):
    if DREH and z: continue
    h = HT if DREH else H+.02
    if DREH: wl, wr = [], []
    z0 = z-.03 if z == 0 else z-.27
    wand('Links', 'y', 0, W, W-.002, BY-W+.002, z0, z+h, wl, FASS, mL, RAHMEN, GLAS, -1); wand('Rechts', 'y', BX-W, W, W-.002, BY-W+.002, z0, z+h, wr, FASS, mR, RAHMEN, GLAS, 1); wand('Hinten', 'x', BY-W, W, 0, BX, z0, z+h, [], FASS, WEISS, RAHMEN, GLAS, 1)
    if GROSS and z:   # Obergeschoss: Flur mit Türen zu Schlafzimmer, Büro und Bad
        o_ = z+h-.005; st = z+2.05
        for x0, x1, y0, y1, c_ in ((5.12, 5.24, .24, 4.70, z), (5.12, 5.24, 5.56, BY-W, z), (5.12, 5.24, 4.70, 5.56, st), (7.10, 7.20, .24, 2.35, z), (7.10, 7.20, 3.21, 4.56, z), (7.10, 7.20, 5.42, BY-W, z), (7.10, 7.20, 2.35, 3.21, st), (7.10, 7.20, 4.56, 5.42, st), (7.20, BX-W, 3.40, 3.50, z)): quader('Trennwand', x0, x1, y0, y1, c_, o_, WEISS)
        for x0, x1, y0, y1 in ((5.12, 5.24, 4.70, 5.56), (7.10, 7.20, 2.35, 3.21), (7.10, 7.20, 4.56, 5.42)):
            for a, b, c_, d_ in ((y0, y0+.04, z, st), (y1-.04, y1, z, st), (y0, y1, st-.04, st)): quader('Zarge', x0-.012, x1+.012, a, b, c_, d_, EICHE)
        for x0, x1, y in ((4.30, 5.11, 5.60), (7.21, 8.02, 3.23), (7.21, 8.02, 5.44)): quader('Tür innen', x0, x1, y, y+.04, z+.01, st-.05, LACK, fase=.008); a = x0+.07 if x0 < 5 else x1-.07; rohr('Klinke', (a, y-.05, z+1.0), (a+(.11 if x0 < 5 else -.11), y-.05, z+1.0), .011, DUNKEL); rohr('Klinke', (a, y-.05, z+1.0), (a, y, z+1.0), .011, DUNKEL)
    else: quader('Trennwand', 5.12, 5.24, 0.30 if z else 2.6, BY-W, z, z+h-.005, WEISS)
    quader('Sockelleiste', W, BX-W, BY-W-.02, BY-W, z, z+.07, KANTE)
# ---- Dach ----
def dach():
    ue, ut, zt, zf = .45, .50, Z2+H, Z2+H+2.05; ym = BY/2; d = .20
    st = (zf-zt)/(ym); y0, y1 = -ut, BY+ut; z_ = zt-st*ut
    v = [(x, y, z) for x in (-ue, BX+ue) for y, z in ((y0, z_), (ym, zf), (y1, z_), (y1, z_+d), (ym, zf+d), (y0, z_+d))]
    f = [(0, 1, 2, 3, 4, 5)[::-1], (6, 7, 8, 9, 10, 11), (0, 6, 7, 1)[::-1], (1, 7, 8, 2)[::-1], (2, 8, 9, 3)[::-1], (3, 9, 10, 4)[::-1], (4, 10, 11, 5)[::-1], (5, 11, 6, 0)[::-1]]
    me = bpy.data.meshes.new('Dach'); me.from_pydata(v, [], f); me.update(); me.materials.append(DACH); o = bpy.data.objects.new('Dach', me); sc.collection.objects.link(o)
    # Giebel
    for x in (0, BX-W):
        me = bpy.data.meshes.new('Giebel'); q = [(xx, y, z) for xx in (x, x+W) for y, z in ((0, zt), (BY, zt), (ym, zf-.02))]; me.from_pydata(q, [], [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]); me.materials.append(FASS); sc.collection.objects.link(bpy.data.objects.new('Giebel', me))
    quader('Estrich', .005, BX-.005, .02, BY-.005, zt-.02, zt+.10, KANTE)
    # Solarmodule auf der vorderen Dachfläche
    w = math.atan2(zf-zt, ym); L = math.hypot(ym+ut, st*(ym+ut)); e = bpy.data.objects.new('PV', None); sc.collection.objects.link(e); e.location = (0, y0, z_+d); e.rotation_euler = (w, 0, 0)
    def auf(n, x0, x1, s0, s1, h0, h1, m, f=0): o = quader(n, x0, x1, s0, s1, h0, h1, m, fase=f); o.parent = e
    mw, mh = 1.72, 1.06; n = 6 if GROSS else 5; xv = .58 if GROSS else .18
    for i in range(n):
        for j in range(3):
            x = xv+i*(mw+.02); s = .33+j*(mh+.02); auf('Modulrahmen', x, x+mw, s, s+mh, .06, .095, PVR, .004); auf('Modul', x+.022, x+mw-.022, s+.022, s+mh-.022, .07, .098, PV)
            for k in range(1, 6): auf('Zelle', x+mw*k/6-.004, x+mw*k/6+.004, s+.022, s+mh-.022, .08, .0985, PVR)
            auf('Zelle', x+.022, x+mw-.022, s+mh/2-.004, s+mh/2+.004, .08, .0985, PVR)
    for y in (y0-.05, y1-.05): quader('Rinne', -ue, BX+ue, y, y+.10, z_+.05, z_+.15, METALL if 0 else DUNKEL, fase=.03)
    quader('Kamin', 6.6, 7.2, 3.5, 4.1, zf-.7, zf+.75, FASS); quader('Kaminhut', 6.53, 7.27, 3.43, 4.17, zf+.75, zf+.82, DUNKEL)
if not DREH: dach()
# ---- Lampen ----
TX = 1.75 if GROSS else 0   # Esstisch weicht der Treppe
LAMPEN = {}
def strahler(m, st): LAMPEN.setdefault(m[0], []).append((m[1], st))
def leuchtkoerper(name, grp, farbe=(1, .66, .36), st=4.0):
    m = leucht(name, farbe, st); e = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); LAMPEN.setdefault(grp, []).append((e.inputs[1], st)); return m
def licht(o, grp): LAMPEN.setdefault(grp, []).append((o, o.data.energy)); return o
def schirm(x, y, z0, z1, r0, r1, grp, st=4):
    K = 28 if MODELL else 64; v = [(x+r*math.cos(6.2832*k/K), y+r*math.sin(6.2832*k/K), z) for r, z in ((r0, z0), (r1, z1)) for k in range(K)]
    me = bpy.data.meshes.new('Schirm'); me.from_pydata(v, [], [(k, (k+1) % K, K+(k+1) % K, K+k) for k in range(K)]); me.materials.append(leuchtkoerper('Schirm', grp, st=st)); o = bpy.data.objects.new('Schirm', me); sc.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
def stehlampe(x, y, z, h, grp, watt, k=1.0):
    rohr('Fuss', (x, y, z), (x, y, z+.025), .14*k, DUNKEL); rohr('Stab', (x, y, z), (x, y, z+h), .012, DUNKEL); schirm(x, y, z+h-.02, z+h+.26*k, .19*k, .13*k, grp); licht(punktlicht('Birne', (x, y, z+h+.07), watt, WARM, grp, .06), grp)
def pendel(x, y, z, zd, grp, watt):
    rohr('Kabel', (x, y, z+.2), (x, y, zd), .006, DUNKEL); schirm(x, y, z, z+.2, .17, .05, grp, 3); licht(punktlicht('Birne', (x, y, z+.02), watt, WARM, grp, .05), grp)
def pflanze(x, y, z, h=.9, s=5):
    zz = random.Random(s); rohr('Topf', (x, y, z), (x, y, z+.3), .15, KANTE); mt = glatt('Blatt', (.05, .10, .045), rau=.5)
    for k in range(26):
        w = zz.uniform(0, 6.283); l = zz.uniform(.35, .75)*h; ne = zz.uniform(.15, .75); v, f = [], []
        for j in range(9):
            t = j/8; b = .055*math.sin(math.pi*min(1, t*.92+.06)); r = ne*l*t; hz = z+.28+l*(t-.38*ne*t*t); cx, cy = x+math.cos(w)*r, y+math.sin(w)*r
            v += [(cx-math.sin(w)*b, cy+math.cos(w)*b, hz), (cx, cy, hz-.012), (cx+math.sin(w)*b, cy-math.cos(w)*b, hz)]
        for j in range(8):
            for q in (0, 1): f.append((3*j+q, 3*j+q+1, 3*j+q+4, 3*j+q+3))
        me = bpy.data.meshes.new('Blatt'); me.from_pydata(v, [], f); me.materials.append(mt); sc.collection.objects.link(bpy.data.objects.new('Blatt', me))
G = {}
def geraet(name, x, y, z, gr=(.07, .03, .07)): quader(name, x-gr[0]/2, x+gr[0]/2, y-gr[1]/2, y+gr[1]/2, z-gr[2]/2, z+gr[2]/2, LACK, fase=.008); G[name] = (x, y, z)
BOX = putz('Lautsprecher', (0.060, 0.063, 0.070), korn=380, st=.55, rau=.9)
def lautsprecher(raum, x, y, z, b=.16, h=.24):   # kompakter WLAN-Lautsprecher, einer je Raum. Ob er spielt, zeigt im steuerbaren Haus der Browser (haus3d.js, LAUT)
    rohr('Lautsprecherfuss', (x, y, z), (x, y, z+.008), b*.42, DUNKEL); polster('Lautsprecher', x-b/2, x+b/2, y-b/2, y+b/2, z+.006, z+h, BOX, .055); rohr('Lautsprecherring', (x, y, z+h-.001), (x, y, z+h+.004), b*.30, KANTE); G['ls_'+raum] = (x, y, z+h*.55)
yb = BY-W
# Wohnen
polster('Teppich', 1.1, 4.4, 2.0, 4.6, .012, .035, TEPP, .008)
if not GROSS:
    polster('Sofasitz', 1.3, 4.1, 4.55, 5.55, .14, .44, SOFA); polster('Lehne', 1.3, 4.1, 5.38, 5.68, .32, .88, SOFA, .07); polster('Arm', 1.10, 1.36, 4.55, 5.64, .14, .64, SOFA, .06); polster('Arm', 4.04, 4.30, 4.55, 5.64, .14, .64, SOFA, .06)
    polster('Kissen', 1.5, 1.95, 5.14, 5.34, .44, .82, BETT, .07); polster('Kissen', 3.45, 3.90, 5.14, 5.34, .44, .82, SENF, .07)
else:   # Im Modell schaut das Sofa zum Sideboard: Dort fährt der Fernseher heraus (bewegt von website/haus3d.js)
    polster('Sofasitz', 3.72, 4.72, 2.02, 4.62, .14, .44, SOFA); polster('Lehne', 4.55, 4.85, 2.02, 4.62, .32, .88, SOFA, .07); polster('Arm', 3.72, 4.81, 1.82, 2.08, .14, .64, SOFA, .06); polster('Arm', 3.72, 4.81, 4.56, 4.82, .14, .64, SOFA, .06)
    polster('Kissen', 4.31, 4.51, 2.14, 2.59, .44, .82, BETT, .07); polster('Kissen', 4.31, 4.51, 4.05, 4.50, .44, .82, SENF, .07)
rohr('Tischplatte', (2.7, 3.35, .36), (2.7, 3.35, .40), .55, EICHE); rohr('Tischfuss', (2.7, 3.35, .02), (2.7, 3.35, .36), .05, DUNKEL); rohr('Tischteller', (2.7, 3.35, .03), (2.7, 3.35, .05), .30, DUNKEL)
quader('Buch', 2.5, 2.78, 3.25, 3.44, .40, .43, SENF, fase=.003); rohr('Tasse', (2.95, 3.5, .40), (2.95, 3.5, .49), .04, LACK)
SB = .88 if GROSS else .62   # Oberkante Sideboard
quader('Sideboard', .28, .72, 1.9, 4.9, .06 if GROSS else .18, SB, EICHE, fase=.008)
if GROSS: [quader('Fuge', .715, .7235, 1.9+k*.75-.003, 1.9+k*.75+.003, .08, .84, DUNKEL) for k in range(1, 4)]; quader('Liftschlitz', .47, .62, 2.66, 4.14, SB-.01, SB+.002, DUNKEL)
if not DREH: quader('Bild', 1.9, 3.5, yb-.04, yb, 1.25, 2.1, DUNKEL, fase=.004); quader('Bildfläche', 1.94, 3.46, yb-.046, yb-.03, 1.29, 2.06, BETT); quader('Bildform', 2.15, 2.75, yb-.05, yb-.04, 1.42, 1.9, SOFA); quader('Bildform', 2.6, 3.2, yb-.053, yb-.045, 1.36, 1.7, SENF)
stehlampe(4.72, 4.9, .012, 1.5, 'wohnen', 60); pflanze(.62, 5.35, .012, 1.3, 5); licht(flaeche('Decke Wohnen', (2.7, 3.0, H-.03), (2.7, 3.0, 0), (2.4, 1.6), 55, WARM, 'wohnen'), 'wohnen')
stehlampe(.5, 2.42 if GROSS else 2.15, SB, .22, 'wohnen', 12, .6)
geraet('zentrale', .50, 4.55 if GROSS else 4.0, SB+.03, (.15, .15, .05))
if GROSS: lautsprecher('wohnen', .50, 2.05, SB)
# Küche und Essen
quader('Küchenzeile', 5.55+KX, 8.7+KX, 5.10, yb, .012, .88, LACK, fase=.006); quader('Arbeitsplatte', 5.5+KX, 8.74+KX, 5.06, yb, .88, .92, EICHE, fase=.004)
if not DREH: quader('Oberschrank', 5.55+KX, 8.0+KX, 5.38, yb, 1.45, 2.15, LACK, fase=.006)
for k in range(1, 5): quader('Fuge', 5.55+KX+k*.63-.004, 5.55+KX+k*.63+.004, 5.09, 5.11, .08, .86, DUNKEL)
quader('Backofen', 6.82+KX, 7.42+KX, 5.085, 5.11, .22, .74, DUNKEL, fase=.004); quader('Kochfeld', 6.82+KX, 7.42+KX, 5.2, 5.6, .92, .926, DUNKEL)
if not DREH: quader('LED-Küche', 5.6+KX, 7.95+KX, 5.42, 5.45, 1.435, 1.45, leuchtkoerper('LED', 'kueche', st=9)); licht(flaeche('Küchenlicht', (6.8+KX, 5.45, 1.42), (6.8+KX, 5.4, .9), (2.3, .1), 14, WARM, 'kueche'), 'kueche')
quader('Esstisch', 6.1+TX, 8.1+TX, 2.5, 3.45, .72, .765, EICHE, fase=.008)
for x in (6.2+TX, 8.0+TX):
    for y in (2.6, 3.35): quader('Bein', x-.03, x+.03, y-.03, y+.03, .012, .72, DUNKEL)
for x in (6.55+TX, 7.1+TX, 7.65+TX):
    for y, s in ((2.2, -1), (3.75, 1)): polster('Stuhl', x-.21, x+.21, y-.21, y+.21, .42, .47, STOFF, .02); quader('Stuhllehne', x-.20, x+.20, y+s*.19-.012, y+s*.19+.012, .47, .86, EICHE, fase=.006); [rohr('Stuhlbein', (x+a, y+b, .012), (x+a*.9, y+b*.9, .42), .012, DUNKEL) for a in (-.17, .17) for b in (-.17, .17)]
if not DREH: [pendel(x, 2.97, 1.55, H, 'kueche', 22) for x in (6.6+TX, 7.6+TX)]
else: licht(punktlicht('Birne', (7.1, 2.97, 1.6), 40, WARM, 'kueche', .08), 'kueche')
licht(flaeche('Decke Küche', (7.0+KX, 3.4, H-.03), (7+KX, 3.4, 0), (1.6+KX, 1.6), 28+10*KX, WARM, 'kueche'), 'kueche')
PZ = .85 if DREH else 1.45; PX = 5.105 if GROSS else 5.27; geraet('panel', PX, 3.4, PZ, (.03, .34, .24)); quader('Panelbild', *((5.083, 5.089) if GROSS else (5.285, 5.292)), 3.25, 3.55, PZ-.1, PZ+.1, BILD); rohr('Schale', (7.1+TX, 2.95, .765), (7.1+TX, 2.95, .82), .16, LACK)
if not DREH:
    # Schlafen
    z = Z2; polster('Teppich', 1.2, 4.0, 1.7, 3.9, z, z+.02, TEPP, .008); quader('Bettrahmen', 1.7, 3.6, 3.2, 5.55, z+.10, z+.30, EICHE, fase=.012); quader('Kopfteil', 1.5, 3.8, 5.58, 5.70, z+.10, z+1.1, EICHE, fase=.012)
    polster('Matratze', 1.74, 3.56, 3.25, 5.52, z+.30, z+.50, BETT); polster('Decke', 1.68, 3.62, 3.16, 4.75, z+.40, z+.60, STOFF, .07); polster('Kissen', 1.85, 2.55, 4.95, 5.42, z+.48, z+.68, BETT, .08); polster('Kissen', 2.75, 3.45, 4.95, 5.42, z+.48, z+.68, BETT, .08)
    for x in (1.2, 4.05): quader('Nachttisch', x-.22, x+.22, 5.15, 5.6, z+.12, z+.5, EICHE, fase=.01); stehlampe(x, 5.38, z+.5, .22, 'schlafen', 14, .62)
    licht(flaeche('Decke Schlafen', (2.6, 3.0, z+H-.03), (2.6, 3, z), (2.4, 1.6), 42, WARM, 'schlafen'), 'schlafen'); quader('Kommode', .28, .72, 4.2, 5.4, z+.1, z+.8, LACK, fase=.006)
    geraet('klima', 5.10, 3.4, z+1.45, (.03, .09, .09)); geraet('fenster', .30, 2.9, z+2.16, (.04, .14, .05))
    # Büro
    OX, OY = (2.2, -2.36) if GROSS else (0, 0)
    quader('Pult', 6.2+OX, 8.1+OX, 4.95+OY, 5.70+OY, z+.71, z+.75, EICHE, fase=.006); [quader('Pultbein', x+OX-.02, x+OX+.02, y+OY-.02, y+OY+.02, z, z+.71, DUNKEL) for x in (6.27, 8.03) for y in (5.0, 5.65)]
    quader('Monitor', 6.75+OX, 7.55+OX, 5.42+OY, 5.45+OY, z+.95, z+1.42, DUNKEL, fase=.004); quader('Monitorbild', 6.77+OX, 7.53+OX, 5.414+OY, 5.42+OY, z+.97, z+1.40, BILD); rohr('Monitorfuss', (7.15+OX, 5.46+OY, z+.75), (7.15+OX, 5.46+OY, z+1.0), .02, DUNKEL)
    polster('Stuhl', 6.9+OX, 7.4+OX, 4.25+OY, 4.75+OY, z+.44, z+.52, SOFA, .03); polster('Lehne', 6.92+OX, 7.38+OX, 4.18+OY, 4.24+OY, z+.55, z+1.05, SOFA, .02); rohr('Säule', (7.15+OX, 4.5+OY, z+.05), (7.15+OX, 4.5+OY, z+.45), .03, METALL); rohr('Fuss', (7.15+OX, 4.5+OY, z), (7.15+OX, 4.5+OY, z+.05), .26, DUNKEL)
    RX, RY = (1.95, -3.25) if GROSS else (0, 0); zz = random.Random(4); quader('Regal', 5.30+RX, 5.62+RX, 3.6+RY, 5.5+RY, z, z+.03, EICHE)
    for h_ in (.4, .8, 1.2, 1.6, 2.0): quader('Regal', 5.26+RX, 5.58+RX, 3.6+RY, 5.5+RY, z+h_, z+h_+.03, EICHE)
    for h_ in (.03, .43, .83, 1.23, 1.63):
        y = 3.65+RY
        while y < 5.35+RY: w_ = zz.uniform(.03, .07); (zz.random() < .82) and quader('Buch', 5.32+RX, 5.32+RX+zz.uniform(.18, .25), y, y+w_, z+h_, z+h_+zz.uniform(.2, .31), zz.choice([STOFF, SENF, SOFA, BETT, BLAU, LEHM])); y += w_+.004
    stehlampe(*((11.0, .62) if GROSS else (8.35, 5.0)), z, 1.5, 'buero', 38); licht(flaeche('Decke Büro', (7.0+OX, 3.0 if not OX else 1.8, z+H-.03), (7+OX, 3 if not OX else 1.8, z), (2, 1.6), 30, WARM, 'buero'), 'buero'); pflanze(*((11.0, 3.08) if GROSS else (8.35, 2.0)), z, 1.0, 9); geraet('stecker', *((8.2, 3.37) if GROSS else (6.2, yb-.03)), z+.3, (.08, .06, .08))
if GROSS:
    # Decke mit Treppenloch, Treppe, Geländer
    tx0, tx1, ty0, ty1 = 5.30, 6.12, 1.95, 4.62
    for n_, z0, z1, m_, e in (('Decke EG', H, Z2-.02, KANTE, .005), ('Parkett OG', Z2-.02, Z2, PARKETT, W/2)):
        for a, b, c_, d_ in ((e, tx0, .02, BY-e), (tx1, BX-e, .02, BY-e), (tx0, tx1, .02, ty0), (tx0, tx1, ty1, BY-e)): quader(n_, a, b, c_, d_, z0, z1, m_)
    for k in range(14): quader('Stufe', tx0+.02, tx1-.02, 1.28+k*.24, 1.28+k*.24+.27, .2*k+.155, .2*k+.20, EICHE, fase=.008)
    quader('Wange', tx0-.04, tx0+.015, 1.2, 1.3, .012, .2, DUNKEL)
    for x in (tx1+.02,): quader('Handlauf', x, x+.04, ty0, ty1, Z2+.92, Z2+.96, DUNKEL); [quader('Stab', x+.01, x+.03, y, y+.02, Z2, Z2+.92, DUNKEL) for y in [ty0+.12*i for i in range(23)]]
    quader('Handlauf', tx0, tx1+.06, ty0-.04, ty0, Z2+.92, Z2+.96, DUNKEL); [quader('Stab', x, x+.02, ty0-.03, ty0-.01, Z2, Z2+.92, DUNKEL) for x in [tx0+.12*i for i in range(7)]]
    # Küche
    quader('Kühlschrank', 8.08+KX, 8.70+KX, 5.06, yb, .012, 2.05, METALL, fase=.012); quader('Kühlfuge', 8.08+KX, 8.70+KX, 5.052, 5.066, 1.22, 1.23, DUNKEL); quader('Kühlgriff', 8.13+KX, 8.155+KX, 5.02, 5.05, 1.3, 1.75, DUNKEL)
    quader('Spüle', 5.85+KX, 6.45+KX, 5.2, 5.6, .905, .925, DUNKEL, fase=.01); rohr('Hahn', (6.15+KX, 5.64, .92), (6.15+KX, 5.64, 1.2), .014, METALL); rohr('Hahn', (6.15+KX, 5.64, 1.2), (6.15+KX, 5.44, 1.2), .012, METALL)
    for x, h_, m_ in ((7.55, .16, LEHM), (7.68, .22, KANTE), (7.80, .13, SENF)): rohr('Dose', (x+KX, 5.58, .92), (x+KX, 5.58, .92+h_), .05, m_)
    quader('Brett', 6.88+KX, 7.20+KX, yb-.035, yb-.005, .92, 1.27, EICHE, fase=.008)
    lautsprecher('kueche', 5.70+KX, 5.48, .92)
    for x in (6.55, 7.1, 7.65):
        for y in (2.72, 3.22): rohr('Teller', (x+TX, y, .766), (x+TX, y, .778), .12, LACK); rohr('Glas', (x+TX+.17, y, .766), (x+TX+.17, y, .87), .03, STOFF)
    # Wohnen
    quader('Regalbrett', 2.0, 3.4, yb-.22, yb, 2.18, 2.22, EICHE, fase=.008); [quader('Buch', 2.1+k*.055, 2.145+k*.055, yb-.18, yb-.02, 2.22, 2.22+.18+.05*(k % 3), (SENF, BLAU, BETT, LEHM, SOFA)[k % 5]) for k in range(12)]
    pflanze(3.2, yb-.1, 2.22, .35, 11); polster('Sessel', 1.75, 2.55, 4.72, 5.45, .15, .42, STOFF, .06); polster('Sesselrücken', 1.75, 2.55, 5.35, 5.60, .30, .85, STOFF, .06); polster('Hocker', 2.95, 3.40, 4.72, 5.17, .06, .42, SENF, .08); quader('Decke Sofa', 3.68, 4.2, 2.75, 3.4, .43, .462, BETT, fase=.01)
    quader('Matte', 5.6, 6.6, .5, 1.0, .012, .03, DUNKEL, fase=.008); [rohr('Haken', (7.3+k*.18, .28, 1.6), (7.3+k*.18, .36, 1.6), .012, DUNKEL) for k in ()]
    # Schlafen und Büro
    quader('Schrank', 4.48, 5.10, 1.0, 3.2, Z2, Z2+2.15, LACK, fase=.01); [quader('Fuge', 4.472, 4.482, 1.0+k*.55-.003, 1.0+k*.55+.003, Z2+.06, Z2+2.1, DUNKEL) for k in range(1, 4)]; [quader('Griff', 4.455, 4.475, 1.0+k*.55+s_*.06-.008, 1.0+k*.55+s_*.06+.008, Z2+.95, Z2+1.25, DUNKEL) for k in (1, 3) for s_ in (-1, 1)]
    quader('Bild', 2.1, 3.2, yb-.03, yb, Z2+1.35, Z2+2.0, DUNKEL, fase=.008); quader('Bildfläche', 2.14, 3.16, yb-.036, yb-.028, Z2+1.39, Z2+1.96, SOFA); quader('Bildform', 2.5, 2.95, yb-.04, yb-.034, Z2+1.5, Z2+1.8, SENF)
    lautsprecher('schlafen', .50, 4.50, Z2+.8); lautsprecher('buero', 7.82+OX, 5.48+OY, Z2+.75)
    quader('Bank', 1.75, 3.55, 2.72, 3.08, Z2+.08, Z2+.44, STOFF, fase=.04); quader('Tastatur', 6.85+OX, 7.3+OX, 5.08+OY, 5.22+OY, Z2+.75, Z2+.765, KANTE); quader('Maus', 7.42+OX, 7.48+OX, 5.1+OY, 5.2+OY, Z2+.75, Z2+.775, KANTE); rohr('Becher', (6.45+OX, 5.35+OY, Z2+.75), (6.45+OX, 5.35+OY, Z2+.85), .04, SENF)
    polster('Teppich', 8.3, 10.7, .65, 2.2, Z2, Z2+.02, TEPP, .008); polster('Sessel', 10.05, 10.75, 1.0, 1.7, Z2+.15, Z2+.42, SENF, .06); polster('Sesselrücken', 10.65, 10.85, 1.0, 1.7, Z2+.3, Z2+.85, SENF, .06)
    # Bad
    q_ = Z2; quader('Platten Bad', 7.2, BX-W, 3.5, yb, q_, q_+.012, STEIN); [quader('Fuge', 7.2+k*.6, 7.206+k*.6, 3.5, yb, q_+.01, q_+.0135, SOCKEL) for k in range(1, 7)]; [quader('Fuge', 7.2, BX-W, 3.5+k*.6, 3.506+k*.6, q_+.01, q_+.0135, SOCKEL) for k in range(1, 4)]
    for a, b, c_, d_ in ((9.55, 11.32, 4.95, 5.03), (9.55, 11.32, 5.64, 5.72), (9.55, 9.63, 5.03, 5.64), (11.24, 11.32, 5.03, 5.64)): quader('Wanne', a, b, c_, d_, q_+.012, q_+.56, LACK, fase=.02)
    quader('Wannenboden', 9.63, 11.24, 5.03, 5.64, q_+.012, q_+.16, LACK); rohr('Hahn', (10.4, 5.70, q_+.75), (10.4, 5.55, q_+.75), .016, METALL)
    quader('Waschtisch', 8.25, 9.35, 5.28, yb, q_+.35, q_+.80, EICHE, fase=.008); quader('Becken', 8.45, 9.15, 5.32, 5.68, q_+.80, q_+.92, LACK, fase=.03); rohr('Hahn', (8.8, 5.70, q_+.92), (8.8, 5.70, q_+1.08), .012, METALL); rohr('Hahn', (8.8, 5.70, q_+1.08), (8.8, 5.58, q_+1.08), .010, METALL)
    quader('Spiegelrahmen', 8.3, 9.3, yb-.03, yb, q_+1.25, q_+1.95, DUNKEL, fase=.008); quader('Spiegel', 8.33, 9.27, yb-.036, yb-.028, q_+1.28, q_+1.92, METALL)
    polster('WC', 9.55, 9.93, 3.52, 4.10, q_+.16, q_+.42, LACK, .06); quader('Spülkasten', 9.45, 10.03, 3.50, 3.62, q_+.012, q_+1.1, LACK, fase=.01); polster('Badematte', 9.9, 10.8, 4.25, 4.8, q_+.012, q_+.03, SENF, .008); quader('Badetuch', 10.9, 11.1, 4.935, 4.955, q_+.25, q_+.59, BETT, fase=.008); pflanze(11.05, 3.85, q_, .6, 21)
    for n_, x, y, w_ in (('Decke Flur', 6.6, 3.4, 22), ('Decke Bad', 9.2, 4.6, 26)): licht(flaeche(n_, (x, y, q_+H-.03), (x, y, q_), (.5, 1.2), w_, WARM, 'buero'), 'buero')
    quader('Bild Flur', 7.085, 7.10, 3.55, 4.25, q_+1.2, q_+1.9, DUNKEL); quader('Bildform', 7.078, 7.088, 3.6, 4.2, q_+1.25, q_+1.85, SENF)
    # Küche rechts: Bank unter dem Fenster
    quader('Bank', 10.92, 11.30, 1.0, 3.0, .08, .44, EICHE, fase=.01); polster('Kissen', 10.94, 11.28, 1.05, 2.95, .44, .50, STOFF, .02); pflanze(11.0, .62, .012, 1.1, 23); polster('Teppich', 7.4, 10.3, 2.0, 4.0, .012, .028, TEPP, .008)
    # Vorhänge
    def vorhang(x0, x1, z0, z1):
        n = 40; v = [(x0+(x1-x0)*k/n, W+.09+.035*math.sin(k*1.3), z) for z in (z0, z1) for k in range(n+1)]; me = bpy.data.meshes.new('Vorhang'); me.from_pydata(v, [], [(k, k+1, n+2+k, n+1+k) for k in range(n)]); me.materials.append(BETT if MODELL else VB); o = bpy.data.objects.new('Vorhang', me); sc.collection.objects.link(o); [setattr(p, 'use_smooth', True) for p in me.polygons]
    vorhang(.32, .72, .03, 2.42); vorhang(4.66, 5.05, .03, 2.42); vorhang(.5, .85, Z2+.03, Z2+2.35); vorhang(2.88, 3.2, Z2+.03, Z2+2.35)
# ---- Garten ----
def baum(x, y, h, r, s, m=LAUB):
    zz = random.Random(s); rohr('Stamm', (x, y, -.05), (x, y, h), .055+r*.03, DUNKEL if 0 else LATTE)
    for k in range(9):
        a, b = zz.uniform(0, 6.28), zz.uniform(-.5, .8); rr = r*zz.uniform(.45, .72); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=KUGEL, radius=rr, location=(x+math.cos(a)*r*.5*math.cos(b), y+math.sin(a)*r*.5*math.cos(b), h+b*r*.8))
        o = bpy.context.object; o.data.materials.append(m); t = bpy.data.textures.new('T', 'CLOUDS'); t.noise_scale = .16; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = .22*r; d.texture_coords = 'GLOBAL'
        for p in o.data.polygons: p.use_smooth = True
if not DREH: baum(-1.35, 5.2, 2.7, 1.2, 1); baum(10.35+EX, 6.1, 3.2, 1.3, 2, LAUB2)
baum(-1.6, -.4, 1.5, .70, 3, LAUB2); baum(8.9+EX, -2.9, 1.25, .55, 4)
for x, y, r in ((7.6, -.55, .32), (8.2, -.6, .40), (8.8, -.5, .30), (-.5, -.7, .36), (10.2+EX, -.2, .42), (10.6+EX, .7, .36), (-1.9, -2.9, .32)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=KUGEL, radius=r, location=(x, y, r*.62)); o = bpy.context.object; o.data.materials.append(LAUB); t = bpy.data.textures.new('T', 'CLOUDS'); t.noise_scale = .09; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = .13; d.texture_coords = 'GLOBAL'
    for p in o.data.polygons: p.use_smooth = True
quader('Liege', 1.0, 1.7, -2.3, -.6, .22, .27, EICHE, fase=.01); polster('Auflage', 1.03, 1.67, -2.25, -.65, .27, .35, BETT, .03); [quader('Fuss', x-.03, x+.03, y-.03, y+.03, 0, .22, DUNKEL) for x in (1.08, 1.62) for y in (-2.2, -.7)]
quader('Liege', 2.3, 3.0, -2.3, -.6, .22, .27, EICHE, fase=.01); polster('Auflage', 2.33, 2.97, -2.25, -.65, .27, .35, BETT, .03); [quader('Fuss', x-.03, x+.03, y-.03, y+.03, 0, .22, DUNKEL) for x in (2.38, 2.92) for y in (-2.2, -.7)]
quader('Wärmepumpe', 9.35+EX, 9.85+EX, 2.6, 3.7, .0, 1.0, LACK, fase=.03); quader('Gitter', 9.84+EX, 9.865+EX, 2.7, 3.45, .12, .88, DUNKEL, fase=.02)
for x, y in ((5.2, -3.4), (5.2, -1.9), (7.0, -2.65)):
    rohr('Poller', (x, y, -.03), (x, y, .42), .035, DUNKEL); rohr('Pollerlicht', (x, y, .42), (x, y, .47), .034, leuchtkoerper('Poller', 'aussen', st=14)); rohr('Pollerdeckel', (x, y, .47), (x, y, .50), .045, DUNKEL); licht(punktlicht('Pollerlampe', (x, y, .56), 9, WARM, 'aussen', .05), 'aussen')
def vordachlicht():   # verschwindet beim Öffnen mit der Vorderwand
    if MODELL: return leuchtkoerper('Vordach', 'aussen', st=9)
    m = schnittbar(leucht('Vordach', (1, .66, .36), 9)); e = next(n for n in m.node_tree.nodes if n.type == 'EMISSION' and abs(n.inputs[1].default_value-9) < .01); LAMPEN.setdefault('aussen', []).append((e.inputs[1], 9)); return m
if not DREH: quader('Vordachlicht', 5.7, 6.5, -.6, -.5, 2.352, 2.362, vordachlicht()); licht(flaeche('Eingang', (6.1, -.55, 2.34), (6.1, -.4, 0), (.8, .1), 26, WARM, 'aussen'), 'aussen')
if not DREH: quader('Wandlampe', -0.0+4.86, 4.98, -.10, -.03, 1.75, 2.0, VD, fase=.01); licht(punktlicht('Wandlampe', (4.92, -.16, 1.70), 12, WARM, 'aussen', .04), 'aussen')
if GROSS and not MODELL:   # Im steuerbaren Haus zeichnet das der Browser selbst (haus3d.js)
    led = leuchtkoerper('Treppen-LED', 'treppe', st=16)
    for k in range(14): quader('Treppen-LED', tx0+.05, tx1-.05, 1.28+k*.24+.006, 1.28+k*.24+.022, .2*k+.143, .2*k+.156, led)
    quader('Fernseher', .49, .56, 2.70, 4.10, SB+.02, SB+.84, DUNKEL, fase=.006)
    m_ = bpy.data.materials.new('TV-Bild'); m_.use_nodes = True; nt_ = m_.node_tree; nt_.nodes.clear(); o_ = nd(nt_, 'ShaderNodeOutputMaterial'); e_ = nd(nt_, 'ShaderNodeEmission'); g_ = nd(nt_, 'ShaderNodeNewGeometry'); x_ = nd(nt_, 'ShaderNodeSeparateXYZ'); f_ = nd(nt_, 'ShaderNodeValToRGB')
    nt_.links.new(g_.outputs['Position'], x_.inputs[0]); nt_.links.new(math_(nt_, 'DIVIDE', math_(nt_, 'SUBTRACT', x_.outputs[2], SB+.04), .78), f_.inputs[0]); nt_.links.new(f_.outputs[0], e_.inputs[0]); nt_.links.new(e_.outputs[0], o_.inputs[0])
    cr = f_.color_ramp; cr.elements[0].position = .24; cr.elements[0].color = (.035, .025, .10, 1); cr.elements[1].position = .26; cr.elements[1].color = (1, .36, .08, 1)
    for p_, c_ in ((.52, (.85, .18, .16, 1)), (.76, (.22, .09, .30, 1)), (1.0, (.04, .07, .26, 1))): cr.elements.new(p_).color = c_
    e_.inputs[1].default_value = 3.2; LAMPEN.setdefault('tv', []).append((e_.inputs[1], 3.2)); quader('TV-Bild', .560, .563, 2.72, 4.08, SB+.04, SB+.82, m_)
    rohr('TV-Sonne', (.560, 3.55, SB+.36), (.566, 3.55, SB+.36), .085, leuchtkoerper('TV-Sonne', 'tv', (1, .80, .42), 6)); licht(flaeche('TV-Schein', (.62, 3.4, SB+.45), (2.7, 3.3, .6), (1.2, .6), 9, (1, .55, .40), 'wohnen'), 'tv')
    quader('Trauflicht', .1, BX-.1, -.30, -.27, Z2+H-.20, Z2+H-.185, leuchtkoerper('Trauflicht', 'aussen', st=10)); licht(flaeche('Trauflicht', (BX/2, -.27, Z2+H-.22), (BX/2, -.10, 0), (BX-.6, .05), 46, WARM, 'aussen'), 'aussen')
    for x, y in ((-1.35, 4.5), (-1.25, -.9), (10.35+EX-.5, 5.2), (8.9+EX-.4, -3.3)): rohr('Baumstrahler', (x, y, -.03), (x, y, .07), .05, DUNKEL); licht(flaeche('Baumlicht', (x, y, .10), (x*.97+.03*BX/2, y+.35, 2.4), (.12, .12), 16, WARM, 'aussen'), 'aussen')
# ---- Umgebungslicht: Nacht und Tag ----
if MODELL: exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'modell.py')).read()); sys.exit()
NACHT = [flaeche('Mond', (-9, -9, 13), (4, 2, 2), (6, 6), 1500, (.40, .56, 1.0), 'grund'), flaeche('Rand', (17, 11, 9), (4.5, 3, 3), (5, 5), 1500, (.55, .62, .95), 'grund'), flaeche('Vorn', (12, -14, 5), (5, 0, 2), (7, 4), 260, (.50, .60, .95), 'grund')]
NACHT = [(o, o.data.energy) for o in NACHT]
L = bpy.data.lights.new('Sonne', 'SUN'); L.angle = .03; L.color = TAGF; sonne = bpy.data.objects.new('Sonne', L); sc.collection.objects.link(sonne); sonne.rotation_euler = (Vector((4, 3, 0))-Vector((-7, -10, 13))).to_track_quat('-Z', 'Y').to_euler()
welt((.20, .28, .45), .10, 'grund'); HG = next(n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND')

def gl(a, b, t): t = min(1, max(0, (t-a)/(b-a))); return t*t*(3-2*t)
def mix(a, b, t): return [x+(y-x)*t for x, y in zip(a, b)]
def spur(punkte, t):
    for (t0, a), (t1, b) in zip(punkte, punkte[1:]):
        if t <= t1: return mix(a, b, gl(t0, t1, t))
    return punkte[-1][1]
cam = bpy.data.cameras.new('K'); ko = bpy.data.objects.new('K', cam); sc.collection.objects.link(ko); sc.camera = ko; cam.sensor_width = 36; cam.sensor_fit = 'HORIZONTAL'
def stelle(ort, auf, brenn): ko.location = ort; cam.lens = brenn; ko.rotation_euler = (Vector(auf)-Vector(ort)).to_track_quat('-Z', 'Y').to_euler()
def schalte(an):
    for g_, l in LAMPEN.items():
        s = an.get(g_, 1.0)
        for ding, w in l:
            if hasattr(ding, 'data'): ding.data.energy = w*s
            else: ding.default_value = max(w*s, .0)
def zeit(tag):
    for o, w in NACHT: o.data.energy = w*(1-tag)
    sonne.data.energy = 4.2*tag; HG.inputs[1].default_value = .10+.95*tag; HG.inputs[0].default_value = (*mix((.20, .28, .45), (.62, .74, .95), tag), 1)
def schnitt(z):
    for v in SCHNITT: v.default_value = z
# Kamerafahrt: 0 Abend von aussen, .35 Haus offen, .65 Wohnzimmer nah, 1 Morgen
ORT = [(0, (21.0, -23.7, 6.8)), (.36, (10.2, -25.1, 7.95)), (.66, (4.9, -9.6, 2.9)), (1, (18.1, -22.5, 14.2))]
AUF = [(0, (5.8, 1.6, 2.75)), (.36, (5.8, 2.0, 3.0)), (.66, (3.2, 3.2, 1.35)), (1, (5.8, 1.8, 2.7))]
BRE = [(0, (42,)), (.36, (39,)), (.66, (46,)), (1, (40,))]
def fahrt(t):
    stelle(spur(ORT, t), spur(AUF, t), spur(BRE, t)[0]); schnitt(9 if t < .06 else 5.6-5.65*gl(.06, .34, t) if t < .76 else -.05+5.65*gl(.76, .95, t) if t < .955 else 9)
    zeit(gl(.70, .96, t)); a = 1-gl(.74, .94, t); schalte({k: a for k in LAMPEN}); sc.view_settings.exposure = .55-.35*gl(.70, .96, t)
r = sc.render; r.engine = 'CYCLES'; r.resolution_x = breite; r.resolution_y = breite*3//4; r.film_transparent = True; r.use_persistent_data = True
c = sc.cycles; c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 4; c.caustics_reflective = c.caustics_refractive = False; c.use_light_tree = True; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; im = r.image_settings; im.file_format = 'PNG'; im.color_mode = 'RGBA'
HALT = [0, 66, 126, 192]; T_ = [0, .36, .66, 1]; N = 193; NA = 165   # 60 Bilder pro Sekunde; an jedem Halt steht die Kamera. NA: Auftakt beim Öffnen der Seite
def zeitpunkt(i):
    for a, b, u, v in zip(HALT, HALT[1:], T_, T_[1:]):
        if i <= b: return u+(v-u)*max(0, i-a)/(b-a)
    return 1
def auftakt(i):   # Das Haus dreht ins Bild und endet genau auf Bild 0 der Fahrt, die Lichter gehen nacheinander an
    u = min(1, max(0, i/(NA-1))); k = gl(0, 1, u**.9); w = math.radians(-88*(1-k)); g = 1+.42*(1-k); a = Vector(AUF[0][1]); d = Vector(ORT[0][1])-a
    stelle(a+Vector(((d.x*math.cos(w)-d.y*math.sin(w))*g, (d.x*math.sin(w)+d.y*math.cos(w))*g, d.z+9*(1-k))), a, BRE[0][1][0]); schnitt(9); zeit(0); sc.view_settings.exposure = .55
    schalte({n: gl(t, t+.10, u) for n, t in (('aussen', .10), ('wohnen', .22), ('tv', .28), ('kueche', .36), ('treppe', .46), ('buero', .52), ('schlafen', .64))})
r.use_motion_blur = True; r.motion_blur_shutter = .5
def bewegt(f, i, pose=lambda x: x):   # Kamera kurz vor und nach dem Bild setzen: daraus rechnet Blender die Bewegungsunschärfe
    ko.animation_data_clear(); sc.frame_set(1000)
    for d in (-.5, .5): f(pose(i+d)); ko.keyframe_insert('location', frame=1000+d); ko.keyframe_insert('rotation_euler', frame=1000+d)
    f(pose(i)); sc.frame_set(1000)
def bild(name): r.filepath = os.path.join(ziel, name+'.png'); t0 = time.time(); bpy.ops.render.render(write_still=True); print('ZEIT', name, round(time.time()-t0, 1), flush=True)
def liste():
    if len(sys.argv) < 6: return range(72 if DREH else N)
    return [i for t in sys.argv[5].split(',') for i in (range(int(t.split('-')[0]), int(t.split('-')[1])+1) if '-' in t else [int(t)])]   # etwa 0-6,60-72
if modus == 'fahrt':
    anker = {}
    for i in range(N):
        fahrt(zeitpunkt(i)); bpy.context.view_layer.update(); anker[i] = {k: (lambda v: [round(v.x, 4), round(1-v.y, 4)])(wcv(sc, ko, Vector(p))) for k, p in G.items()}
    json.dump(anker, open(os.path.join(ziel, 'anker.json'), 'w'))
    for i in liste(): bewegt(fahrt, i, zeitpunkt); bild(f'{i:03d}')
elif modus == 'auftakt':
    for i in (range(NA) if len(sys.argv) < 6 else liste()): bewegt(auftakt, i); bild(f'{i:03d}')
elif modus == 'licht':   # 5. Angabe: Bildnummer der Fahrt (0 = Abend von aussen, 126 = Wohnzimmer)
    b_ = int(sys.argv[5]) if len(sys.argv) > 5 else 0; r.use_motion_blur = False; fahrt(zeitpunkt(b_))
    gr = {'aus': (), 'wohnen': ('wohnen', 'tv'), 'kueche': ('kueche',), 'schlafen': ('schlafen',), 'buero': ('buero', 'treppe'), 'aussen': ('aussen',)}
    if b_: gr['wohnen'] = ('wohnen',); gr['tv'] = ('tv',)
    nur = sys.argv[6].split(',') if len(sys.argv) > 6 else list(gr)   # 6. Angabe: nur diese Gruppen
    for name, an in gr.items():
        if name in nur: schalte({k: 1.0 if k in an else 0.0 for k in LAMPEN}); bild(name)
elif modus == 'dreh':
    r.resolution_y = breite*3//4; schalte({}); zeit(0.55); sc.view_settings.exposure = .25; n = 72
    for i in liste():
        if i >= n: break
        w = math.radians(-62+360*i/n); stelle((4.5+19*math.cos(w), 1.8+19*math.sin(w), 15.5), (4.5, 1.8, -.2), 40); bild(f'{i:03d}')
