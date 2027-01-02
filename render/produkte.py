"""Produktbilder der Website: jedes Gerät in seiner Umgebung (Eichentisch oder Wand), eigene Modelle, keine Herstellerfotos.
Aufruf: python3 produkte.py <name|alle> <breite> <samples> <zielordner> <ordner mit t.png und w1.png>   -> <name>.png im Format 3:2
Alle Modelle sind in Millimetern gebaut (Halter skaliert auf Meter). Das Produkt bleibt in der mittleren Hälfte der Höhe, weil die Karten 2:1 zuschneiden."""
import sys, os, subprocess
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
name, breite, samples, ziel = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), os.path.abspath(sys.argv[4]); UI = os.path.abspath(sys.argv[5]) if len(sys.argv) > 5 else '.'
NAMEN = 'pi5 green minipc sd ssd kamera zigbee zwave thread bt shelly ipadset ipadneu e27 e14 gu10 gu53 plug aktor zaehler wallbox wbgemini wbpro ladekabel motion door temp water smoke luft storen schloss klingel garage taster dimmer trv fbh laut lsamp akkuaa cr2450 cr2032'.split()
if name == 'alle':
    for n in NAMEN:
        if not os.path.exists(f'{ziel}/{n}.png'): subprocess.run([sys.executable, __file__, n, *sys.argv[2:]], check=True, stdout=subprocess.DEVNULL)
    sys.exit()
from bausteine import *
from mathutils import Matrix
from PIL import Image, ImageDraw, ImageFont
gruppe('g')

# ---------- Formen (mm) ----------
def halter(ort=(0, 0, 0), dreh=(0, 0, 0), eltern=None):
    e = bpy.data.objects.new('H', None); sc.collection.objects.link(e); e.parent = eltern; e.location = ort; e.rotation_euler = [math.radians(a) for a in dreh]
    if not eltern: e.scale = (.001,)*3
    return e
def netz(n, v, f, m, e, fase=0.0, seg=4, rund=True, winkel=40):
    me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); me.update(); me.materials.append(m); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); o.parent = e
    for p in me.polygons: p.use_smooth = rund
    if fase: b = o.modifiers.new('f', 'BEVEL'); b.width = fase; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(winkel)
    if rund: w = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); w.keep_sharp = True
    return o
def umriss(w, h, r, seg=14): return [(cx+r*math.cos(math.radians(a0+90*k/seg)), cy+r*math.sin(math.radians(a0+90*k/seg))) for cx, cy, a0 in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)) for k in range(seg+1)]
def prisma(p, z0, z1, m, e, fase=0.0, seg=4, x=0, y=0):
    k_ = len(p); v = [(a+x, b+y, z) for z in (z0, z1) for a, b in p]
    return netz('P', v, [tuple(range(k_-1, -1, -1)), tuple(range(k_, 2*k_))]+[(k, (k+1) % k_, k_+(k+1) % k_, k_+k) for k in range(k_)], m, e, fase, seg)
def platte(w, h, r, z0, z1, m, e, fase=0.0, x=0, y=0, seg=4): return prisma(umriss(w, h, max(r, .01)), z0, z1, m, e, fase, seg, x, y)
def zyl(r0, r1, z0, z1, m, e, fase=0.0, x=0, y=0, K=72):
    v = [(x+r*math.cos(6.283185*k/K), y+r*math.sin(6.283185*k/K), z) for r, z in ((r0, z0), (r1, z1)) for k in range(K)]
    return netz('Z', v, [tuple(range(K-1, -1, -1)), tuple(range(K, 2*K))]+[(k, (k+1) % K, K+(k+1) % K, K+k) for k in range(K)], m, e, fase)
def dreh(profil, m, e, K=96, x=0, y=0):
    """Drehkörper aus (Radius, Höhe)."""
    n = len(profil); v = [(x+r*math.cos(6.283185*k/K), y+r*math.sin(6.283185*k/K), z) for r, z in profil for k in range(K)]
    f = [(i*K+k, i*K+(k+1) % K, (i+1)*K+(k+1) % K, (i+1)*K+k) for i in range(n-1) for k in range(K)]
    return netz('D', v, f+([] if profil[0] == profil[-1] or profil[0][0] > 1 and abs(profil[0][1]-profil[-1][1]) < .01 else [tuple(range(K-1, -1, -1)), tuple(range((n-1)*K, n*K))]), m, e)
def kugel(r, m, e, ort=(0, 0, 0), s=(1, 1, 1)):
    o = dreh([(r*math.sin(math.pi*max(i, .15)/32), -r*math.cos(math.pi*max(i, .15)/32)) for i in range(32)]+[(r*.015, r)], m, e); o.location = ort; o.scale = s; return o
def kabel(punkte, r, m, e):
    c = bpy.data.curves.new('K', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 6; c.resolution_u = 24; s = c.splines.new('BEZIER'); s.bezier_points.add(len(punkte)-1)
    for b, p in zip(s.bezier_points, punkte): b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'
    c.materials.append(m); o = bpy.data.objects.new('K', c); sc.collection.objects.link(o); o.parent = e; return o
def bild(w, h, r, z, datei, e, st=1.0, x=0, y=0, glas=True):
    """Bildschirm oder Aufdruck: Bilddatei auf einer Fläche, selbstleuchtend, mit leichter Spiegelung."""
    m = bpy.data.materials.new('UI'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nd(nt, 'ShaderNodeOutputMaterial'); em = nd(nt, 'ShaderNodeEmission'); em.inputs[1].default_value = st
    t = nd(nt, 'ShaderNodeTexImage'); t.image = bpy.data.images.load(datei); t.extension = 'EXTEND'; c = nd(nt, 'ShaderNodeTexCoord'); mp = nd(nt, 'ShaderNodeMapping'); mp.inputs['Location'].default_value = (.5-x/w, .5-y/h, 0); mp.inputs['Scale'].default_value = (1/w, 1/h, 1)
    gl = nd(nt, 'ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .08; mix = nd(nt, 'ShaderNodeMixShader'); mix.inputs[0].default_value = .05 if glas else 0
    for a, b in ((c.outputs['Object'], mp.inputs[0]), (mp.outputs[0], t.inputs[0]), (t.outputs[0], em.inputs[0]), (em.outputs[0], mix.inputs[1]), (gl.outputs[0], mix.inputs[2]), (mix.outputs[0], o.inputs[0])): nt.links.new(a, b)
    return platte(w, h, r, z, z+.06, m, e, x=x, y=y)
def anzeige(datei, w, h, zeilen, hg=(0, 0, 0), farbe=(255, 255, 255)):
    """Zeichnet eine Anzeige: zeilen = (Text, x, y, Grösse, Farbe), Masse in Anteilen der Höhe."""
    S = 480; im = Image.new('RGB', (int(S*w/h), S), hg); d = ImageDraw.Draw(im)
    for t, x, y, g, *f in zeilen: d.text((x*S, y*S), t, font=ImageFont.truetype(FETT if g > .2 else NORMAL, int(g*S)), fill=f[0] if f else farbe, anchor='mm')
    p = f'{ziel}/_{name}_{datei}.png'; im.save(p); return p
FETT, NORMAL = ('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf', '/usr/share/fonts/opentype/inter/Inter-Regular.otf')   # Schrift Inter (fonts-inter)

# ---------- Material ----------
def kunst(n, farbe, rau=.42, korn=5, st=.10, coat=0.0, sss=0.0):
    """Kunststoff mit feiner Narbung, damit er nicht wie gerechnet glänzt."""
    m, nt, b = mat(n); b.inputs['Base Color'].default_value = (*farbe, 1); b.inputs['Roughness'].default_value = rau; b.inputs['Coat Weight'].default_value = coat
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (1, .9, .8); b.inputs['Subsurface Scale'].default_value = .002
    tc = nd(nt, 'ShaderNodeTexCoord'); no = nd(nt, 'ShaderNodeTexNoise'); no.inputs['Scale'].default_value = korn; no.inputs['Detail'].default_value = 2; nt.links.new(tc.outputs['Object'], no.inputs['Vector'])
    bu = nd(nt, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = st; bu.inputs['Distance'].default_value = .00008; nt.links.new(no.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])
    return m
def druck(n, farbe, lage=.28):
    """3D-Druck: feine waagrechte Lagen."""
    m, nt, b = mat(n); b.inputs['Base Color'].default_value = (*farbe, 1); b.inputs['Roughness'].default_value = .5
    tc = nd(nt, 'ShaderNodeTexCoord'); s = nd(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], s.inputs[0]); w = math_(nt, 'SINE', math_(nt, 'MULTIPLY', s.outputs[2], 6.283/lage))
    bu = nd(nt, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = .55; bu.inputs['Distance'].default_value = .00007; nt.links.new(w, bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal']); return m
def milch(n, innen, rand, st):
    """Leuchtender Opalkolben: in der Mitte heller als am Rand."""
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nd(nt, 'ShaderNodeOutputMaterial'); e = nd(nt, 'ShaderNodeEmission'); e.inputs[1].default_value = st
    l = nd(nt, 'ShaderNodeLayerWeight'); l.inputs[0].default_value = .4; r = ramp(nt, [(0, innen), (1, rand)]); nt.links.new(l.outputs[1], r.inputs[0]); nt.links.new(r.outputs[0], e.inputs[0])
    g = nd(nt, 'ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .25; x = nd(nt, 'ShaderNodeMixShader'); x.inputs[0].default_value = .06; nt.links.new(e.outputs[0], x.inputs[1]); nt.links.new(g.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], o.inputs[0]); return m
def glas(n, farbe=(1, 1, 1), rau=.0):
    m, nt, b = mat(n); b.inputs['Base Color'].default_value = (*farbe, 1); b.inputs['Transmission Weight'].default_value = 1; b.inputs['Roughness'].default_value = rau; b.inputs['IOR'].default_value = 1.45; return m
WEISS = kunst('Weiss', (.78, .78, .765), rau=.38); MATT = kunst('Weiss matt', (.74, .74, .725), rau=.55); SCHWARZ = kunst('Schwarz', (.018, .019, .021), rau=.42); ANTH = kunst('Anthrazit', (.045, .048, .054), rau=.48)
GRAU = kunst('Grau', (.28, .29, .30), rau=.5); HGRAU = kunst('Hellgrau', (.55, .55, .54), rau=.5); KLAVIER = glatt('Glas schwarz', (.004, .004, .005), rau=.06, coat=1); ALU = glatt('Alu', (.66, .67, .69), rau=.30, metall=1); CHROM = glatt('Chrom', (.82, .82, .83), rau=.12, metall=1)
MESSING = glatt('Messing', (.83, .62, .30), rau=.28, metall=1); STECK = glatt('USB', (.70, .71, .73), rau=.24, metall=1); TIEF = glatt('Loch', (.006, .006, .007), rau=.8); LINSE = glatt('Linse', (.008, .012, .022), rau=.03, coat=1); KABW = kunst('Kabel', (.70, .70, .69), rau=.5); KABS = kunst('Kabel s', (.02, .02, .022), rau=.5)
GRUEN = leucht('LED grün', (.05, 1, .35), 5); WLED = leucht('LED weiss', (1, .95, .88), 4); BLED = leucht('LED blau', (.15, .45, 1), 6)

# ---------- Umgebung (m) ----------
WAND = (.115, .125, .145)
def flach(n, w, h, m, ort, rot, uv=1):
    o = quader(n, -w/2, w/2, -h/2, h/2, -.02, 0, m); o.location = Vector(ort); o.rotation_euler = [math.radians(a) for a in rot]; o.location -= o.rotation_euler.to_matrix() @ Vector((0, 0, .01)); return o
def tisch(k=1.0, lampe=True, platte_=None):
    """Eichentisch vor dunkler Wand mit unscharfem Lampenlicht. k = Grösse der Szene (1 = Gerät von rund 10 cm)."""
    flach('Tisch', 2.4*k, 1.5*k, platte_ or holz('Eiche', stab=.07*k, hell=.72), (0, .25*k, 0), (0, 0, 0)); flach('Wand', 5*k, 3*k, putz('Putz', WAND, st=.2), (0, 1.0*k, 1.2*k), (90, 0, 0))
    if lampe:
        e = halter((.62*k, .80*k, .17*k)); e.scale = (.001*k,)*3; kugel(95, leucht('Lampe', (1, .62, .30), 5.5), e); punktlicht('Lampenlicht', (.60*k, .72*k, .19*k), 1.1*k*k, (1, .62, .32), 'g', .09*k)
        e = halter((-.66*k, .86*k, 0)); e.scale = (.001*k,)*3; dreh([(50, 0), (72, 40), (78, 100), (58, 150), (40, 165)], kunst('Vase', (.16, .18, .21), rau=.6), e)
    flaeche('Fenster', (-.75*k, -.35*k, .85*k), (0, 0, .02*k), (.7*k, .55*k), 13*k*k, (1, .965, .92), 'g'); flaeche('Kante', (.75*k, .42*k, .5*k), (0, 0, .03*k), (.25*k, .6*k), 7*k*k, (.78, .87, 1), 'g'); flaeche('Vorne', (.25*k, -1.1*k, .45*k), (0, 0, .03*k), (.9*k, .3*k), 2.6*k*k, (.9, .94, 1), 'g'); welt((.5, .58, .72), .14, 'g')
def wand(k=1.0, m=None, warm=True):
    """Gerät an der Wand: Die Wand liegt in der Ebene y = 0, das Gerät schaut nach -y. Licht streift von links oben."""
    flach('Wand', 6*k, 4*k, m or putz('Putz', WAND, korn=300/k, st=.35), (0, 0, 0), (90, 0, 0))
    flaeche('Fenster', (-.85*k, -.55*k, .75*k), (0, 0, 0), (.45*k, .6*k), 15*k*k, (1, .96, .91), 'g'); flaeche('Kante', (.95*k, -.35*k, .12*k), (0, 0, 0), (.2*k, .8*k), 4.5*k*k, (.75, .85, 1), 'g'); flaeche('Vorne', (.1*k, -1.5*k, .2*k), (0, 0, 0), (.8*k, .8*k), 3.2*k*k, (.92, .95, 1), 'g')
    if warm: flaeche('Warm', (.5*k, -.25*k, -.75*k), (.35*k, 0, -.1*k), (.3*k, .1*k), 1.6*k*k, (1, .58, .28), 'g')
    welt((.5, .58, .72), .14, 'g')
def anwand(ort=(0, 0), dreh_=0): return halter((ort[0], 0, ort[1]), (90, dreh_, 0))   # x rechts, y oben, z aus der Wand
def blick(ort, auf, brenn=70, blende=8, fokus=None):
    cam = bpy.data.cameras.new('K'); o = bpy.data.objects.new('K', cam); sc.collection.objects.link(o); sc.camera = o; cam.sensor_width = 36; cam.lens = brenn; cam.clip_start = .005; o.location = ort; o.rotation_euler = (Vector(auf)-Vector(ort)).to_track_quat('-Z', 'Y').to_euler()
    cam.dof.use_dof = True; cam.dof.aperture_fstop = blende; cam.dof.focus_distance = (Vector(fokus or auf)-Vector(ort)).length
def usb_a(e, x, y, z, rot=(90, 0, 0), blau=False):   # Buchse, schaut nach -y
    h = halter((x, y, z), rot, e); platte(14, 6.4, .8, -1, .5, STECK, h, .25); platte(12.2, 4.8, .4, .45, .56, TIEF, h); platte(11, 1.7, .2, .5, .62, kunst('Zunge', (.03, .12, .45) if blau else (.05, .05, .05)), h, y=.9)
def lan(e, x, y, z, rot=(90, 0, 0)):
    h = halter((x, y, z), rot, e); platte(16, 13.5, .6, -1, .5, STECK, h, .25); platte(12.2, 9, .4, .45, .56, TIEF, h, y=-.6); platte(5, 2.4, .2, .45, .57, TIEF, h, y=4.6); [platte(.5, 2.6, .1, .55, .7, MESSING, h, x=-3.5+k, y=-3.4) for k in range(8)]; [platte(2.4, 1.5, .2, .5, .7, m, h, x=x_, y=5.3) for x_, m in ((-6, GRUEN), (6, leucht('Bernstein', (1, .55, .08), 4)))]
def stecker_usb(e, x0, lang=12):   # USB-A-Stecker entlang -x ab x0, Mitte bei y = 0, z = 0
    h = halter((x0, 0, 0), (0, -90, 0), e); platte(4.5, 12, .5, -1, lang, STECK, h, .3); platte(3.1, 10.6, .3, lang-.1, lang+.05, TIEF, h); [platte(.1, 2.1, .05, lang-7, lang-4.6, TIEF, h, x=2.28, y=y_) for y_ in (-2.6, 2.6)]

# ---------- Produkte ----------
def gewinde(r, h, n, m, e, z0=0):   # Schraubsockel als Wellenprofil
    dreh([(r-.9+.9*math.sin(2*math.pi*n*i/90), z0+h*i/90) for i in range(91)], m, e)
def sockel_e(e, r, h, n):
    dreh([(r*.28, -3.2), (r*.34, -2.6), (r*.36, -1.2)], MESSING, e); dreh([(r*.36, -1.4), (r*.75, -.4), (r-.9, 1.2)], KLAVIER, e); gewinde(r, h, n, ALU, e, 1)
WARMW = dict(innen=(1.0, .66, .30), rand=(1.0, .40, .10)); FARBIG = dict(innen=(.30, .13, 1.0), rand=(.12, .03, .85))
def birne(e, art, licht):
    koll = milch('Kolben', licht['innen'], licht['rand'], 1.15)
    if art == 'e27':
        sockel_e(e, 13.2, 21, 6); dreh([(13.4, 22), (14.5, 25), (16.5, 32), (21, 43), (26.5, 54), (29.6, 62), (30.2, 64.5)], WEISS, e)
        dreh([(30.2, 64.5)]+[(30.4*math.cos(a), 72+37*math.sin(a)) for a in [-.2+1.765*i/40 for i in range(41)]], koll, e)
    else:   # e14, Kerze
        sockel_e(e, 6.9, 15, 5); dreh([(7.2, 16), (8.5, 19), (11, 27), (15.2, 38), (17.6, 46), (18.2, 50)], WEISS, e)
        dreh([(18.2, 50), (18.9, 56), (18.9, 62), (18.0, 70), (16.0, 79), (13.0, 88), (9.4, 96), (6.0, 102), (3.2, 105.6), (1.2, 106.8), (.1, 107)], koll, e)
def spot(e, art, licht):
    """Achse z, Licht nach +z."""
    linse = milch('Linse', licht['innen'], licht['rand'], 1.3)
    if art == 'gu10':
        zyl(13.5, 13.5, 0, 14, WEISS, e, 1); [(zyl(2.4, 2.4, -6, 1, ALU, e, .3, x=x), zyl(3.4, 3.4, -8.4, -5.4, ALU, e, .5, x=x)) for x in (-5, 5)]; dreh([(13.5, 13), (16, 18), (20, 27), (23.5, 38), (25, 46), (25, 53), (24.4, 54), (22.6, 54), (22.4, 52)], WEISS, e); dreh([(.1, 53.2), (14, 52.9), (22.6, 52)], linse, e)
    else:
        platte(18, 10, 3, 0, 9, WEISS, e, .8); [zyl(.8, .8, -7.5, 1, ALU, e, .2, x=x) for x in (-2.67, 2.67)]; dreh([(10, 8), (13, 11), (18, 18), (22.5, 28), (24.7, 36), (25, 42), (24.4, 43), (22.6, 43), (22.4, 41)], WEISS, e); dreh([(.1, 42.2), (14, 41.9), (22.6, 41)], linse, e)
def funkmodul(e, w, h, t, m, klemmen=5):   # Unterputzmodul, liegt flach, Klemmen nach -y
    platte(w, h, 5, 0, t, m, e, 1.2); platte(w-5, 8, 1, t-3.5, t+1.2, kunst('Klemme', (.20, .42, .24), rau=.5), e, .4, y=-h/2+4.6)
    for k in range(klemmen):
        x = (k-(klemmen-1)/2)*(w-7)/klemmen; zyl(1.9, 1.9, t+1.1, t+1.3, ALU, e, .15, x=x, y=-h/2+5.2, K=24); platte(2.9, .5, .1, t+1.28, t+1.36, TIEF, e, x=x, y=-h/2+5.2); g = halter((x, -h/2, t-2.2), (90, 0, 0), e); platte(4.2, 3.6, .5, -.5, .75, TIEF, g)
def draht(e, punkte, farbe, r=1.35): kabel(punkte, r, kunst('Ader', farbe, rau=.35), e)
BRAUN, BLAU, GELB, ADERS = (.20, .07, .03), (.03, .12, .50), (.35, .45, .05), (.02, .02, .02)
def aufdruck(datei, w, h, zeilen, hg, farbe, e, z, x=0, y=0): bild(w, h, .5, z, anzeige(datei, w, h, zeilen, hg, farbe), e, .5, x=x, y=y, glas=False)
def dose(e, m=WEISS, innen=True):   # Schweizer Steckdose Typ 13, Abdeckung 86 x 86
    platte(86, 86, 5, 0, 7, m, e, 1.6)
    if innen: platte(62, 62, 3, 6.8, 8.4, m, e, .8); t13(e, 8.4, m)
def t13(e, z, m):
    p = [(-17.5, 0), (-12, 8.2), (12, 8.2), (17.5, 0), (12, -8.2), (-12, -8.2)]; prisma([(a*1.06, b*1.1) for a, b in reversed(p)], z-.1, z+.7, m, e, .3); prisma(list(reversed(p)), z+.6, z+.78, GRAU, e); [zyl(2.5, 2.5, z+.7, z+.82, TIEF, e, x=x, y=y, K=32) for x, y in ((-9.5, -1.5), (9.5, -1.5), (0, 3.5))]

def pi5():
    tisch(); e = halter((-.005, 0, 0), (0, 0, 28)); G = druck('Druck', (.035, .038, .044)); platte(98, 70, 7, 1.5, 36, G, e, 1.2); [platte(10, 10, 4, 0, 2, GRAU, e, x=x, y=y) for x in (-40, 40) for y in (-26, 26)]; platte(98.3, 70.3, 7, 25.6, 26.1, TIEF, e)
    zyl(22, 22, 35.9, 36.15, TIEF, e, x=-16); dreh([(0.1, 36.2), (7.5, 36.2), (7.5, 36.9), (0.1, 37)], ANTH, e, x=-16)
    for k in range(7): f = halter((-16, 0, 36.3), (0, 14, k*360/7), e); platte(7.5, 13.5, 2, 0, .5, GRAU, f, y=14)
    for r in (22, 16, 10.5): dreh([(r-.9, 37), (r-.9, 38), (r+.9, 38), (r+.9, 37), (r-.9, 37)], G, e, x=-16)
    for a in (45, 135): f = halter((-16, 0, 37.2), (0, 0, a), e); platte(45, 1.8, .4, 0, .7, G, f)
    lan(e, -25, -35.1, 13); usb_a(e, 0, -35.1, 9); usb_a(e, 0, -35.1, 17.5); usb_a(e, 21, -35.1, 9, blau=True); usb_a(e, 21, -35.1, 17.5, blau=True); zyl(1.1, 1.1, 35.9, 36.2, GRUEN, e, x=36, y=-24)
    for k in range(5): platte(1.6, 20, .8, 35.95, 36.1, TIEF, e, x=20+k*4.2, y=6)
    blick((.05, -.40, .215), (0, 0, .018), 72, 7, (0, -.03, .025))
def green():
    tisch(); e = halter((0, 0, 0), (0, 0, 26)); platte(106, 106, 12, 2, 10, ALU, e, 1); [platte(108, 1.3, .5, 3, 9.5, ALU, e, y=-38+k*5.5) for k in range(15)]; [platte(12, 12, 5, 0, 3, GRAU, e, x=x, y=y) for x in (-42, 42) for y in (-42, 42)]
    platte(104, 104, 12, 10, 13, kunst('Platine', (.05, .36, .22), rau=.35), e); [platte(w, h, .6, 13, 13+t, m, e, .3, x=x, y=y) for w, h, t, m, x, y in ((16, 16, 1.5, SCHWARZ, -6, 6), (13, 11, 1.2, SCHWARZ, 16, 8), (11, 13, 1.2, SCHWARZ, -28, 10), (15, 21, 13, STECK, -36, -40), (14, 18, 7, STECK, -12, -41), (14, 18, 7, STECK, 8, -41), (9, 12, 9, SCHWARZ, 32, -43), (30, 4, 3, HGRAU, 15, 36))]
    platte(112, 112, 15, 10.4, 32, glas('Milchglas', (.99, 1, 1), .22), e, 4); zyl(1.5, 1.5, 32, 32.1, GRUEN, e, x=0, y=-44); [zyl(1.5, 1.5, 32, 32.1, m, e, x=x, y=-44) for x, m in ((-8, WLED), (8, leucht('Gelb', (1, .7, .1), 3)))]
    blick((.05, -.42, .225), (0, 0, .012), 72, 7, (0, -.03, .025))
def minipc():
    tisch(1.15); e = halter((0, 0, 0), (0, 0, 24)); platte(126, 112, 13, 3, 44, ANTH, e, 2.4); [zyl(7, 7, 0, 4, TIEF, e, x=x, y=y) for x in (-45, 45) for y in (-40, 40)]; platte(116, 102, 9, 43.8, 44.5, SCHWARZ, e, .3)
    g = halter((0, -56.1, 23), (90, 0, 0), e); platte(112, 32, 4, -1, .35, KLAVIER, g, .2); dreh([(6.1, .3), (6.1, 1), (7, 1), (7, .3)], WLED, g, x=44); zyl(6, 6, .2, 1.1, ANTH, g, .3, x=44)
    for x, b in ((-43, True), (-23, True)): usb_a(e, x, -56.6, 23, blau=b)
    h = halter((-4, -56.6, 23), (90, 0, 0), e); platte(10, 4, 1.9, -1, .4, STECK, h); platte(8.6, 2.6, 1.2, .3, .5, TIEF, h); zyl(3.1, 3.1, -1, .5, STECK, h, .3, x=14); zyl(1.8, 1.8, .4, .6, TIEF, h, x=14)
    w = halter((63.1, 0, 24), (90, 0, 90), e); [platte(2, 17, 1, -.5, .15, TIEF, w, x=-36+k*4.5) for k in range(17)]
    blick((.06, -.48, .22), (0, 0, .02), 72, 7, (0, -.05, .025))
def sd():
    tisch(.45); e = halter((-.003, -.002, .0), (0, 0, 24)); p = [(-7.5, -5.5), (-7.5, 5.5), (-3, 5.5), (-2, 4.4), (-.5, 4.4), (.3, 5.5), (7.5, 5.5), (7.5, -5.5)]
    u = halter((7, 4, 0), (0, 0, -42), e); pa = [(-12, -16), (12, -16), (12, 12), (8, 16), (-12, 16)]; prisma(pa, 0, 2.1, SCHWARZ, u, .3); platte(20, 21, .8, 2.05, 2.15, GRAU, u, y=1.5); platte(13, 2, .3, 2.14, 2.2, HGRAU, u, y=8); platte(9, 1.3, .3, 2.14, 2.2, HGRAU, u, x=-2, y=4)
    h = halter((-13, -4, .1), (0, 0, 0), e); prisma(list(reversed(p)), 0, 1, SCHWARZ, h, .12); aufdruck('sd', 9.6, 9, [('64', .5, .40, .46), ('GB', .5, .78, .24)], (26, 28, 32), (235, 238, 242), h, 1.0, x=-1.5, y=-.6)
    k2 = halter((-9, 11, .1), (0, 0, 130), e); prisma(list(reversed(p)), 0, 1, SCHWARZ, k2, .12); [platte(3.1, .78, .15, 1, 1.05, MESSING, k2, x=5.4, y=-4.1+k*1.14) for k in range(8)]
    blick((.02, -.155, .105), (-.002, .002, 0), 96, 11)
def ssd():
    tisch(.8); e = halter((0, .002, .004), (0, 0, -26)); PCB = kunst('Platine', (.010, .012, .020), rau=.4); platte(80, 22, .6, 0, 1, PCB, e); [platte(13.5, 17, .4, 1, 2.3, SCHWARZ, e, .15, x=x) for x in (-2, 16)]; platte(10, 11, .3, 1, 2.1, glatt('Die', (.12, .125, .14), rau=.25, metall=.6), e, .1, x=-20); [platte(3, .32, .05, .98, 1.05, MESSING, e, x=-38.4, y=-9.5+k*.5) for k in range(39) if not 27 < k < 33]; zyl(3, 3, .9, 1.06, MESSING, e, x=39.5); [platte(1.1, .6, .1, 1, 1.5, HGRAU, e, x=-30+(k % 4)*1.9, y=-8+(k//4)*2.6) for k in range(24)]; aufdruck('ssd', 32, 12, [('SSD', 1.33, .36, .42), ('NVMe  M.2 2280', 1.33, .76, .17)], (232, 234, 238), (20, 24, 32), e, 2.35, x=7)
    blick((.02, -.27, .17), (0, 0, .002), 92, 10)
def kamera_():
    wand(1.7, putz('Fassade', (.30, .30, .29), korn=180, st=.6)); a = anwand((.035, .03)); zyl(48, 46, 0, 16, WEISS, a, 2); zyl(20, 18, 14, 42, WEISS, a, 2); kugel(21, WEISS, a, (0, 0, 46))
    e = halter((0, 0, 46), (52, -46, 0), a); e.scale = (1, 1, 1); zyl(33, 33, -62, 88, WEISS, e, 7)
    dreh([(33.4, 40), (36, 42), (36, 100), (34.4, 101), (34.2, 88)], WEISS, e); zyl(32, 32, 84, 90, KLAVIER, e); zyl(13, 13, 90, 92, SCHWARZ, e, .5); dreh([(.1, 95), (5, 94.4), (9, 92.4), (10, 91.5)], LINSE, e)
    [zyl(2.3, 2.3, 89.9, 90.5, glatt('IR', (.10, .012, .012), rau=.15, coat=1), e, x=21.5*math.cos(w), y=21.5*math.sin(w), K=24) for w in [math.pi/9*k for k in range(18)]]; kabel([(0, -6, 10), (-30, -60, 8), (-40, -140, 6), (-42, -420, 5)], 3, KABW, a)
    blick((-.20, -.82, -.13), (-.018, -.08, .018), 72, 9, (-.04, -.14, .0))
def zigbee():
    tisch(1.05); e = halter((-.01, .0, .0078), (0, 0, 24)); platte(56, 25, 4, -7, 7, ANTH, e, 1.6); stecker_usb(e, -28); g = halter((28, 0, 0), (0, 90, 0), e); zyl(4.6, 4.6, -1, 9, MESSING, g, .5); a = halter((36, 0, 0), (0, 0, 0), e); kugel(6, SCHWARZ, a); s = halter((36, 0, 0), (0, 12, 0), e); zyl(5.6, 4.4, 2, 66, SCHWARZ, s, 1.2); zyl(1.2, 1.2, 6.95, 7.1, GRUEN, e, x=-20)
    aufdruck('zb', 24, 9, [('Zigbee', 1.33, .5, .52)], (11, 12, 14), (205, 210, 218), e, 7.0, x=2)
    blick((.04, -.40, .17), (.004, 0, .026), 78, 7, (0, -.01, .01))
def zwave():
    tisch(.75); e = halter((0, 0, .0062), (0, 0, 24)); platte(54, 20, 5, -5.6, 5.6, WEISS, e, 2); stecker_usb(e, -27); dreh([(4, 5.5), (4, 5.8), (5, 5.8), (5, 5.5)], BLED, e, x=17); aufdruck('zw', 24, 8, [('Z-Wave', 1.5, .5, .55)], (208, 208, 204), (60, 66, 76), e, 5.62, x=-6)
    blick((.03, -.28, .15), (-.004, 0, .004), 72, 7)
def thread():
    tisch(.75); e = halter((0, 0, .0070), (0, 0, 24)); platte(46, 24, 11.5, -6.5, 6.5, kunst('Hell', (.62, .64, .67), rau=.35), e, 3); stecker_usb(e, -23); zyl(1.3, 1.3, 6.4, 6.6, WLED, e, x=15); aufdruck('th', 22, 8, [('Thread', 1.37, .5, .55)], (190, 193, 198), (50, 56, 66), e, 6.52, x=-3)
    blick((.03, -.28, .15), (-.004, 0, .004), 72, 7)
def bt():
    tisch(.5); e = halter((.002, 0, .0042), (0, 0, 24)); platte(9, 15.5, 2, -3.6, 3.6, SCHWARZ, e, 1); stecker_usb(e, -4.5); zyl(.7, .7, 3.55, 3.68, BLED, e, x=1, y=5)
    u = halter((.016, .018, .0042), (0, 0, -50)); platte(9, 15.5, 2, -3.6, 3.6, SCHWARZ, u, 1); stecker_usb(u, -4.5)
    blick((.015, -.15, .085), (0, .003, .003), 72, 7)
def tablet(e, w, h, datei, rand, z=0, rund=10, rahmen=ALU, st=.9): platte(w, h, rund, z, z+6.5, rahmen, e, 1.2); platte(w-2, h-2, rund-1, z+6.4, z+6.9, KLAVIER, e, .2); bild(w-2*rand[0], h-2*rand[1], 3, z+6.9, datei, e, st)
def shelly():
    wand(1.5); e = anwand(); platte(178, 87, 7, 0, 11, SCHWARZ, e, 1.6); platte(176, 85, 6, 10.9, 11.6, KLAVIER, e, .3); bild(157, 78.5, 2, 11.6, os.path.join(UI, 'w1.png'), e, .95, x=3)
    blick((-.20, -.56, .07), (0, 0, 0), 72, 9)
def ipadset():
    wand(2.3); e = anwand((0, .0)); tablet(e, 240, 169.5, os.path.join(UI, 't.png'), (21.5, 12), z=14, rund=12, st=.85); zyl(6, 6, 20.9, 21.05, glatt('Taste', (.03, .03, .033), rau=.25), e, x=109.5); [platte(34, 20, 6, 0, 24, WEISS, e, 1.5, x=x, y=y) for x in (-85, 85) for y in (-83, 83)]; platte(190, 120, 10, 0, 13, MATT, e, 2)
    kabel([(-112, 0, 18), (-134, -2, 18), (-142, -30, 8), (-142, -330, 4)], 1.9, KABW, e); g = halter((-122, 0, 18), (0, 90, 0), e); platte(5, 10, 2, -4, 9, WEISS, g, .8)
    blick((.24, -.84, .08), (-.005, 0, -.002), 72, 9)
def ipadneu():
    wand(2.3); e = anwand(); platte(200, 140, 14, 0, 12, SCHWARZ, e, 2); tablet(e, 248.6, 179.5, os.path.join(HIER, '..', 'website', 'bilder', 'energie.webp'), (9.5, 9.5), z=13, rund=17, st=.95); blick((-.24, -.84, .08), (0, 0, 0), 72, 9)
def e27(): tisch(.95); birne(halter((-.036, .0, .0035)), 'e27', WARMW); birne(halter((.040, .020, .0035)), 'e27', FARBIG); punktlicht('a', (-.036, -.004, .15), .25, (1, .7, .4), 'g', .03); punktlicht('b', (.040, .012, .15), .22, (.4, .2, 1), 'g', .03); blick((.03, -.50, .14), (.002, 0, .052), 72, 7, (-.036, -.02, .07))
def e14(): tisch(.9); birne(halter((-.026, .0, .0035)), 'e14', WARMW); birne(halter((.030, .018, .0035)), 'e14', FARBIG); punktlicht('a', (-.026, -.004, .15), .2, (1, .7, .4), 'g', .03); punktlicht('b', (.030, .012, .15), .18, (.4, .2, 1), 'g', .03); blick((.03, -.48, .14), (.002, 0, .050), 72, 7, (-.026, -.01, .06))
def spots(art):
    tisch(.7)
    for x, y, r, l, c in ((-.016, 0, -62, WARMW, (1, .7, .4)), (.033, .012, 24, FARBIG, (.4, .2, 1))):
        e = halter((x, y+.02, .0250), (90, 0, r)); spot(e, art, l); v = Matrix.Rotation(math.radians(r), 3, 'Z') @ Vector((0, -1, 0)); punktlicht('l', Vector((x, y, .03))+v*.055, .10, c, 'g', .015)
    blick((.02, -.34, .15), (.002, 0, .021), 72, 7, (-.02, -.025, .03))
def gu10(): spots('gu10')
def gu53(): spots('gu53')
def plug():
    wand(.95); e = anwand((-.012, 0)); dose(e, WEISS, False); platte(52, 52, 12, 7, 40, WEISS, e, 4); t13(e, 40, WEISS); zyl(2.6, 2.6, 39.6, 40.5, HGRAU, e, .4, x=19, y=19); zyl(.9, .9, 40.4, 40.6, GRUEN, e, x=19, y=19, K=20)
    blick((-.17, -.36, .09), (-.008, -.015, 0), 72, 8, (-.012, -.04, 0))
def aktor():
    tisch(.72); e = halter((-.004, -.004, 0), (0, 0, 20)); funkmodul(e, 42, 38, 16, kunst('Modul', (.05, .12, .24), rau=.4)); aufdruck('ak', 26, 11, [('Lichtschalter', 1.18, .36, .26), ('230 V', 1.18, .72, .20)], (26, 50, 88), (215, 224, 238), e, 16.02, y=5)
    for k, f in enumerate((BRAUN, BLAU, ADERS)): x = (k*1.5-1.5)*7; draht(e, [(x, -18, 13.8), (x, -25, 13.5), (x-6, -36, 4), (x-26-k*3, -48-k*4, 1.6), (x-70, -50-k*9, 1.6)], f)
    s = halter((.045, .050, .0), (0, 0, -14)); platte(60, 60, 4, 0, 8, WEISS, s, 1.4); platte(45, 45, 3, 8, 11.5, WEISS, s, 1.5)
    blick((.03, -.27, .17), (.004, .004, .005), 72, 6, (0, -.02, .012))
def zaehler():
    wand(1.15, kunst('Kasten', (.34, .35, .37), rau=.55)); e = anwand(); platte(420, 35, .5, 0, 7, ALU, e, .5); M = kunst('Automat', (.66, .67, .67), rau=.5)
    for x in (-108, -90, -72, 72, 90, 108): platte(17.4, 84, 1, 5, 48, M, e, .7, x=x); platte(17.4, 45, 1, 46, 66, M, e, .7, x=x); platte(11, 17, 1, 60, 69, TIEF, e, x=x); h = halter((x, 4, 64), (-25, 0, 0), e); platte(9.5, 10, 1, 0, 14, SCHWARZ if abs(x) > 72 else kunst('Blau', (.03, .12, .4)), h, .8); [zyl(3, 3, 47.9, 48.2, ALU, e, x=x, y=y, K=24) for y in (-34, 34)]
    platte(53, 92, 1.5, 5, 50, WEISS, e, 1); platte(53, 48, 1.5, 48, 64, WEISS, e, 1); aufdruck('zl', 40, 30, [('Strommesser', .66, .24, .15), ('3 Phasen', .66, .46, .11)], (200, 200, 196), (40, 46, 56), e, 64.1, y=2); [zyl(1.3, 1.3, 64, 64.4, m, e, x=x, y=-9, K=24) for x, m in ((-10, GRUEN), (0, BLED), (10, GRUEN))]; [(platte(8, 7, 1, 49.5, 50.3, TIEF, e, x=x, y=y)) for x in (-18, -6, 6, 18) for y in (-36, 36)]
    for k, f in enumerate((BRAUN, ADERS, (.25, .25, .26), BLAU)): x = -18+12*k; draht(e, [(x, 40, 46), (x, 62, 44), (x, 84, 30), (x+(k-1.5)*5, 170, 12)], f, 2.0)
    blick((-.16, -.50, .05), (0, -.03, 0), 72, 8, (0, -.06, 0))
def wallbox():
    wand(3.2, putz('Fassade', (.22, .225, .235), korn=120, st=.6)); e = anwand((-.03, .05)); platte(200, 300, 34, 0, 84, ANTH, e, 12); platte(176, 276, 26, 83.5, 86, KLAVIER, e, 1); dreh([(33, 86), (33, 86.6), (36.5, 86.6), (36.5, 86)], GRUEN, e, y=46); m = WLED; prisma([(4, 20), (-13, -3), (-2, -3), (-5, -20), (13, 4), (2, 4)], 86, 86.4, m, e, y=46)
    g = halter((0, -95, 84), (62, 0, 0), e); zyl(29, 27, 0, 46, SCHWARZ, g, 3); zyl(21, 21, 40, 96, SCHWARZ, g, 5); kabel([(0, -138, 160), (10, -250, 150), (120, -330, 60), (190, -180, 30), (160, 60, 20), (80, 190, 14), (-70, 190, 12), (-150, 40, 12), (-130, -220, 14), (-60, -700, 14)], 7.5, KABS, e)
    blick((.45, -1.55, .05), (0, -.03, .0), 72, 11, (-.03, -.09, .05))
def typ2(e, buchse=True):
    """Typ-2-Gesicht mit sieben Kontakten, schaut nach +z. buchse: Löcher an der Wallbox, sonst Stecker."""
    def d_(r, c): return [(r*math.cos(math.radians(a)), min(r*math.sin(math.radians(a)), c)) for a in range(0, 360, 3)]
    if buchse: prisma(d_(37, 29), 0, 5, ANTH, e, 1.5); prisma(d_(31, 23), 5, 5.3, TIEF, e)
    prisma(d_(27, 19), 0 if not buchse else 4, 7 if buchse else 30, SCHWARZ, e, .8); z = 7 if buchse else 30
    for x, y, r in ((-7.5, 11, 3.2), (7.5, 11, 3.2), (-15, 0, 4.2), (0, 0, 4.2), (15, 0, 4.2), (-8, -13, 4.2), (8, -13, 4.2)): zyl(r, r, z, z+.12, TIEF, e, x=x, y=y, K=32); dreh([(r+.9, z), (r+.9, z+.5), (r, z+.5), (r, z)], GRAU, e, x=x, y=y, K=32)
def wbgemini():   # Wallbox mit Buchse, ohne Ladekabel
    wand(2.6, putz('Fassade', (.22, .225, .235), korn=120, st=.6)); e = anwand((0, .01)); platte(155, 255, 40, 0, 78, WEISS, e, 14); platte(131, 231, 30, 77.5, 79.5, MATT, e, 1)
    dreh([(44, 79), (44, 80.4), (47.5, 80.4), (47.5, 79)], GRUEN, e, y=-38); typ2(halter((0, -38, 79), (0, 0, 0), e)); platte(26, 26, 13, 79, 81, HGRAU, e, .8, y=66)
    kabel([(0, -122, 30), (0, -190, 24), (4, -330, 14), (0, -700, 12)], 7, KABS, e); zyl(13, 11, 0, 20, SCHWARZ, halter((0, -124, 32), (90, 0, 0), e), 2)
    blick((.36, -1.25, .10), (0, -.03, .0), 72, 11, (0, -.08, 0))
def wbpro():   # Wallbox mit fest angeschlossenem Kabel, Stecker in der Halterung
    wand(2.8, putz('Fassade', (.22, .225, .235), korn=120, st=.6)); e = anwand((-.07, .02)); platte(185, 285, 30, 0, 92, ANTH, e, 12); platte(163, 263, 22, 91.5, 94, KLAVIER, e, 1); platte(96, 5, 2.5, 94, 94.6, GRUEN, e, y=60); platte(26, 26, 13, 94, 94.8, GRAU, e, .3, y=-40)
    h = halter((215, 40, 0), (0, 0, 0), e); platte(84, 96, 24, 0, 34, ANTH, h, 7); g = halter((0, -6, 34), (62, 0, 0), h); zyl(31, 29, -14, 34, SCHWARZ, g, 3); zyl(22, 20, 30, 120, SCHWARZ, g, 6)
    zyl(13, 11, 0, 22, SCHWARZ, halter((0, -140, 40), (90, 0, 0), e), 2); kabel([(0, -155, 40), (10, -235, 34), (120, -285, 24), (290, -200, 16), (322, 10, 14), (262, 150, 14), (168, 118, 16), (128, -40, 16), (160, -215, 30), (208, -160, 112), (215, -76, 91), (215, -50, 78)], 7.5, KABS, e)
    blick((.42, -1.55, .07), (.035, -.03, -.005), 72, 11, (0, -.09, 0))
def ladekabel():   # aufgerolltes Typ-2-Kabel auf dem Tisch
    tisch(3.0); e = halter((0, .05, 0), (0, 0, -12)); p = []
    for i in range(61): a = math.radians(i*30); r = 165+9*math.sin(i*.9); p.append((r*math.cos(a), r*.8*math.sin(a), 9+15.5*(i/12)*.9))
    kabel([(-150, -300, 30), (20, -262, 12), (140, -190, 9)]+p+[(200, -90, 84), (300, -150, 40), (262, -262, 34)], 7.6, KABS, e)
    for x, y, r_ in ((-150, -300, 82), (262, -262, 205)):
        g = halter((x, y, 34), (90, 0, r_-180), e); zyl(13, 20, -38, 0, SCHWARZ, g, 2); platte(46, 50, 20, -2, 78, ANTH, g, 7); platte(62, 60, 24, 74, 92, SCHWARZ, g, 4); typ2(halter((0, 0, 92), (0, 0, 0), g), False)
    blick((.10, -1.55, .78), (.01, -.09, .03), 70, 10, (0, -.2, .05))
def motion():
    tisch(.8); e = halter((-.01, 0, .0), (0, 0, 22)); f = halter((0, 0, 29), (90, 0, 0), e); platte(56, 56, 13, -14, 14, WEISS, f, 5); dreh([(.1, 20.4), (6, 19.6), (11, 17.2), (14, 13.6)], kunst('Fresnel', (.66, .66, .64), rau=.3, korn=.9, st=.9, sss=.4), f, y=3); dreh([(14, 13.9), (15.2, 14.5), (16, 13.9)], HGRAU, f, y=3); zyl(1, 1, 13.9, 14.1, leucht('Rot', (1, .06, .03), 3), f, y=-19); dreh([(2, 13.9), (2, 14.1), (2.8, 14.1), (2.8, 13.9)], GRAU, f, x=0, y=20)
    blick((.03, -.31, .11), (-.006, 0, .025), 72, 7, (-.005, -.018, .03))
def door():
    wand(1.1, putz('Wandton', (.16, .17, .19), st=.3), warm=False); e = anwand(); R = kunst('Fensterrahmen', (.72, .72, .71), rau=.3, korn=2, st=.04)
    platte(70, 900, 3, 0, 45, R, e, 3, x=-60, y=0); platte(74, 900, 3, 0, 62, R, e, 3, x=14.5, y=0); platte(460, 900, .5, 2, 8, glatt('Nacht', (.02, .035, .07), rau=.04, coat=1), e, x=280); platte(6, 900, 1, 40, 52, GRAU, e, x=50)
    platte(20, 74, 5, 45, 57, WEISS, e, 2.2, x=-40, y=14); zyl(1, 1, 57, 57.15, GRUEN, e, x=-40, y=40, K=24); platte(20, 74, 5, 50.4, 50.7, HGRAU, e, x=-40, y=14); platte(12, 36, 4, 62, 72, WEISS, e, 2, x=-13, y=14)
    g = halter((22, -70, 62), (0, 0, 0), e); platte(30, 70, 12, 0, 8, ALU, g, 1.5); zyl(9, 9, 6, 38, ALU, g, 1.5, y=8); h = halter((0, 8, 36), (0, 0, 0), g); platte(19, 125, 8, -8, 7, ALU, h, 4, y=-50)
    blick((-.15, -.44, .075), (-.018, -.045, .004), 72, 8, (-.035, -.055, .014))
def temp():
    tisch(.72); e = halter((0, .0, 0), (0, 0, 20)); f = halter((0, 0, 24.5), (80, 0, 0), e); platte(54, 48, 9, -12, 7, WEISS, f, 3.5); platte(45, 38, 4, 6.9, 7.3, kunst('Rand', (.60, .61, .60), rau=.35), f, .3); bild(42, 35, 2, 7.3, anzeige('t', 42, 35, [('21.4', .52, .36, .46), ('°C', 1.06, .25, .16), ('46 %', .35, .79, .23), ('Feuchte', .91, .81, .105)], (196, 200, 194), (24, 27, 30)), f, .36)
    platte(38, 30, 4, 0, 1.6, WEISS, halter((0, 5, 0), (0, 0, 0), e), .6); blick((.03, -.28, .095), (0, 0, .022), 72, 7, (0, -.01, .025))
def water():
    tisch(.95, lampe=False, platte_=fliese('Fliese')); w, nt, b = mat('Wasser'); b.inputs['Base Color'].default_value = (.9, .96, 1, 1); b.inputs['Transmission Weight'].default_value = 1; b.inputs['Roughness'].default_value = .0; b.inputs['IOR'].default_value = 1.33
    e = halter((0, 0, 0)); rnd = random.Random(4); ph = [rnd.random()*6.28 for _ in range(6)]; r_ = lambda a: 62+9*math.sin(2*a+ph[0])+7*math.sin(3*a+ph[1])+4*math.sin(5*a+ph[2])+2*math.sin(8*a+ph[3]); prisma([(r_(6.283*k/160)*1.35*math.cos(6.283*k/160)+22, r_(6.283*k/160)*.9*math.sin(6.283*k/160)-8) for k in range(160)], .05, 1.3, w, e, .6)
    for x, y, r in ((-88, -34, 6), (-76, -52, 3.5), (118, -40, 5), (-98, 8, 3), (60, -78, 4)): kugel(r, w, e, (x, y, .3), (1, 1, .33))
    zyl(25, 25, 2, 16, WEISS, e, 4); zyl(20, 20, 15.8, 16.3, WEISS, e, .4); [zyl(2, 2, 0, 3, CHROM, e, .4, x=18*math.cos(a), y=18*math.sin(a)) for a in (.6, 2.7, 4.8)]; zyl(1.1, 1.1, 16.2, 16.5, BLED, e, x=0, y=-13); [platte(1.1, 6, .5, 16.25, 16.4, GRAU, e, x=-4+k*2.7, y=2) for k in range(4)]
    flaeche('Fensterband', (.1, .9, .5), (0, 0, 0), (1.2, .5), 7, (1, .82, .62), 'g'); blick((.02, -.34, .17), (.006, -.006, .004), 72, 7, (0, -.02, .01))
def smoke():
    wand(1.3, putz('Decke', (.26, .265, .275), korn=260, st=.4)); e = anwand(); zyl(57, 57, 0, 9, WEISS, e, 1.5); dreh([(50, 9), (50, 15), (53, 16.5), (56.5, 18), (57, 24), (54, 33), (46, 38.5), (30, 41), (.1, 41.5)], WEISS, e); dreh([(49.5, 8.9), (49.4, 16)], TIEF, e); [platte(1.4, 7.5, .5, -2, 2, WEISS, halter((51.5*math.cos(a), 51.5*math.sin(a), 12.6), (90, 0, math.degrees(a)+90), e)) for a in [6.283*k/44 for k in range(44)]]
    dreh([(13, 40.9), (13.4, 41.9), (14.4, 41.9), (14.8, 40.9)], HGRAU, e); zyl(12.6, 12.6, 40, 42, WEISS, e, .5); zyl(1.5, 1.5, 40, 41.6, leucht('Rot', (1, .05, .03), 7), e, x=26, y=0, K=24); [platte(1.6, 9, .7, 40.2, 40.9, TIEF, e, x=-32+k*3.4, y=0) for k in range(4)]
    blick((-.17, -.44, -.13), (0, -.015, .002), 72, 8, (-.02, -.035, -.01))
def luft():
    tisch(.85); e = halter((0, 0, 0), (0, 0, 20)); f = halter((0, 0, 36), (78, 0, 0), e); platte(72, 72, 16, -22, 6, WEISS, f, 5); platte(58, 58, 9, 5.9, 6.3, KLAVIER, f, .2); bild(52, 52, 4, 6.3, anzeige('c', 52, 52, [('612', .5, .42, .36), ('ppm CO₂', .5, .67, .12), ('21.4 °C     46 %', .5, .87, .085)], (4, 5, 7), (240, 244, 248)), f, .9); [platte(6, 1.9, .9, 6.36, 6.46, m, f, x=-9+k*9, y=19.5) for k, m in enumerate((GRUEN, GRAU, GRAU))]
    kabel([(18, 24, 10), (30, 50, 4), (70, 70, 2), (200, 90, 2)], 1.9, KABW, e); blick((.03, -.37, .13), (0, 0, .034), 72, 7, (0, -.01, .04))
def himmel():
    """Abendhimmel über unscharfen Hügeln, für den Blick aus dem Fenster."""
    from PIL import ImageFilter
    im = Image.new('RGB', (300, 420)); d = ImageDraw.Draw(im); st = [(0, (52, 74, 118)), (.45, (128, 132, 158)), (.68, (226, 170, 124)), (.80, (236, 150, 92)), (1, (236, 150, 92))]
    for y in range(420):
        t = y/419; (a, p), (b, q) = next((st[i], st[i+1]) for i in range(4) if t <= st[i+1][0]); u = (t-a)/(b-a); d.line([(0, y), (300, y)], fill=tuple(int(m+(n-m)*u) for m, n in zip(p, q)))
    for h, a, f in ((322, 16, (74, 78, 98)), (356, 11, (38, 44, 54))): d.polygon([(0, 420)]+[(x, h+a*math.sin(x/38+h)+a*.5*math.sin(x/17)) for x in range(0, 301, 4)]+[(300, 420)], fill=f)
    p = f'{ziel}/_{name}_h.png'; im.filter(ImageFilter.GaussianBlur(5)).save(p); return p
def storen():
    wand(1.25, warm=False); e = anwand((-.045, .0)); platte(86, 86, 5, 0, 7, WEISS, e, 1.6); platte(60, 60, 3, 6.8, 9, WEISS, e, .8); [platte(28, 56, 1.5, 9, 13, WEISS, e, 1.2, x=x) for x in (-14.6, 14.6)]; P = kunst('Pfeil', (.16, .17, .19)); [prisma(p, 13, 13.15, P, e, x=x) for p, x in (([(5, -3), (0, 5), (-5, -3)], -14.6), ([(-5, 3), (0, -5), (5, 3)], 14.6))]
    F = kunst('Fensterrahmen', (.70, .70, .69), rau=.3, korn=2, st=.04); w = anwand((.235, .05)); platte(340, 460, 3, 0, 24, F, w, 3); bild(300, 420, 1, 24.5, himmel(), w, .55); L = glatt('Lamelle', (.50, .51, .53), rau=.35, metall=.5)
    for k in range(15): platte(298, 21, 2, 0, 1, L, halter((0, 198-k*19, 34), (-52, 0, 0), w), .3)
    [kabel([(x, 205, 35), (x, -80, 35)], .8, GRAU, w) for x in (-100, 100)]
    blick((-.16, -.60, .03), (.022, 0, 0), 72, 8, (-.045, -.01, 0))
def schloss():
    wand(1.25, holz('Türholz', stab=.09, hell=.62, achse='y')); e = anwand((-.01, -.0)); platte(44, 250, 20, 0, 3.5, ALU, e, 1, y=10)
    zyl(28.5, 28.5, 3, 62, ANTH, e, 3, y=-36); dreh([(28.6, 20), (29.2, 20.5), (29.2, 27.5), (28.6, 28)], ALU, e, y=-36); zyl(25, 25, 61.5, 63.2, KLAVIER, e, .8, y=-36); dreh([(18.5, 63.2), (18.5, 63.5), (20, 63.5), (20, 63.2)], GRUEN, e, y=-36)
    zyl(11, 11, 3, 50, ALU, e, 1.5, y=72); kabel([(0, 72, 46), (10, 72, 51), (30, 72, 52), (118, 72, 51)], 9.5, ALU, e); kugel(9.5, ALU, e, (118, 72, 51))
    platte(300, 2000, 2, 0, 14, kunst('Zarge', (.14, .15, .17)), e, 1, x=-240)
    blick((-.24, -.66, .11), (.008, -.025, .012), 72, 8, (-.01, -.06, -.03))
def klingel():
    wand(1.25, putz('Fassade', (.27, .265, .25), korn=200, st=.7)); e = anwand(); platte(48, 134, 23, 0, 24, ANTH, e, 3); platte(43, 129, 21, 23.9, 24.6, KLAVIER, e, .4); zyl(15, 15, 24.5, 26, SCHWARZ, e, .6, y=38); dreh([(.1, 31), (5, 30.2), (9, 28), (11, 25.9)], LINSE, e, y=38); [zyl(1.3, 1.3, 24.5, 24.75, glatt('IR', (.10, .012, .012), rau=.2), e, x=x, y=16, K=20) for x in (-8, 8)]
    zyl(15, 15, 24.5, 26, kunst('Taste', (.10, .105, .115), rau=.35), e, .7, y=-35); dreh([(16, 24.6), (16, 25.2), (17.6, 25.2), (17.6, 24.6)], BLED, e, y=-35); G = WLED; g = halter((0, -35, 26), (0, 0, 0), e); prisma([(5.6, -3.2), (4, -1), (3.8, 2), (2.2, 4.6), (0, 5.4), (-2.2, 4.6), (-3.8, 2), (-4, -1), (-5.6, -3.2)], 0, .12, G, g); zyl(1.3, 1.3, 0, .12, G, g, y=-4.8, K=20); [platte(1.1, 1.1, .5, 24.5, 24.7, GRAU, e, x=-6+k*3, y=-62) for k in range(5)]
    blick((-.20, -.52, .03), (0, -.01, 0), 72, 8, (0, -.025, 0))
def garage():
    tisch(.9); e = halter((-.030, -.006, 0), (0, 0, 20)); funkmodul(e, 46, 40, 17, kunst('Modul', (.05, .055, .062), rau=.4), 6); aufdruck('ga', 30, 12, [('Garagentor', 1.25, .5, .34)], (16, 17, 19), (215, 220, 228), e, 17.02, y=5)
    k_ = halter((.045, .008, 0), (0, 0, -18)); platte(20, 72, 4, 0, 14, ALU, k_, 2); [zyl(3, 3, 13.9, 14.3, CHROM, k_, .2, y=y) for y in (-27, 27)]; platte(20, 72, 4, 0, 14, ALU, k_, 2, x=27); [zyl(3, 3, 13.9, 14.3, CHROM, k_, .2, x=27, y=y) for y in (-27, 27)]; kabel([(0, 34, 7), (0, 60, 5), (-40, 100, 3), (-150, 120, 3)], 2.6, KABS, k_)
    for k, f in enumerate((BRAUN, BLAU, (.5, .5, .5), (.45, .05, .03))): x = (k*1.33-2)*6.5; draht(e, [(x, -19, 14.8), (x, -26, 14), (x-5, -40, 4), (x-30-k*3, -52-k*4, 1.6), (x-90, -52-k*8, 1.6)], f)
    blick((.03, -.34, .21), (.003, 0, .003), 72, 7, (-.02, -.02, .01))
def taste4(e, n, m=WEISS):
    platte(84, 84, 6, 0, 8, m, e, 1.6); q = {1: [(0, 0, 66, 66)], 4: [(x, y, 32.4, 32.4) for x in (-16.8, 16.8) for y in (-16.8, 16.8)]}[n]; platte(67, 67, 3, 7.8, 8.1, GRAU, e); [platte(w, h, 2.5, 8, 12.5, m, e, 1.5, x=x, y=y) for x, y, w, h in q]; P = kunst('Zeichen', (.26, .27, .29))
    if n == 4: [zyl(1.6, 1.6, 12.45, 12.6, P, e, x=x+(j-(k-1)/2)*5, y=y, K=24) for k, (x, y) in enumerate(((-16.8, 16.8), (16.8, 16.8), (-16.8, -16.8), (16.8, -16.8)), 1) for j in range(k)]
    else: dreh([(4, 12.45), (4, 12.6), (5, 12.6), (5, 12.45)], P, e)
def taster(): wand(1.15); taste4(anwand((-.050, 0)), 4); taste4(anwand((.050, 0)), 1, SCHWARZ); blick((-.17, -.50, .07), (0, 0, 0), 72, 8)
def dimmer():
    wand(1.05); e = anwand(); platte(70, 115, 6, 0, 5, WEISS, e, 1.2); platte(35, 92, 7, 5, 15, WEISS, e, 2.2); P = kunst('Zeichen', (.20, .21, .23)); [platte(33, .5, .1, 14.96, 15.05, GRAU, e, y=y) for y in (23, 0, -23)]
    def sonne(y, r, l): dreh([(r-.8, 15), (r-.8, 15.12), (r, 15.12), (r, 15)], P, e, y=y); [platte(.8, l, .3, 0, .12, P, halter(((r+1.2+l/2)*math.sin(a), y+(r+1.2+l/2)*math.cos(a), 15), (0, 0, -math.degrees(a)), e)) for a in [6.283*k/8 for k in range(8)]]
    platte(.9, 7, .3, 15, 15.12, P, e, y=34.5); platte(7, .9, .3, 15, 15.12, P, e, y=34.5); sonne(11.5, 2.8, 2); sonne(-11.5, 1.9, .9); dreh([(3.2, 15), (3.2, 15.12), (4, 15.12), (4, 15)], P, e, y=-34.5)
    blick((-.17, -.44, .05), (0, 0, 0), 72, 8)
def trv():
    wand(1.35, putz('Wandton', (.20, .21, .23), st=.3)); H = kunst('Heizkörper', (.70, .70, .69), rau=.28, korn=2, st=.03); e = anwand((0, 0))
    platte(520, 900, 6, 45, 62, H, e, 4, x=-330, y=-350); [platte(13, 860, 6, 60, 68, H, e, 3, x=-560+k*33, y=-350) for k in range(15)]
    g = halter((-72, 0, 54), (0, 90, 0), e); zyl(12, 12, 0, 16, ALU, g, 1.5); prisma([(13.5*math.cos(a), 13.5*math.sin(a)) for a in [6.283*k/6 for k in range(6)]], 14, 27, CHROM, g, 1); kabel([(-50, 0, 54), (-50, -40, 54), (-50, -500, 54)], 7.5, ALU, e)
    zyl(20, 24, 26, 34, HGRAU, g, 1); zyl(26, 26, 33, 92, WEISS, g, 5); zyl(21, 21, 91.5, 92.4, KLAVIER, g, .3); d = halter((0, 0, 92.4), (0, 0, 0), g); bild(24, 12, 2, 0, anzeige('r', 24, 12, [('21°', 1.02, .5, .95)], (2, 2, 3), (250, 250, 250)), d, 1.1); [dreh([(25.9, z), (26.25, z+.2), (26.25, z+1.6), (25.9, z+1.8)], HGRAU, g) for z in (44, 48, 52)]
    blick((.26, -.52, .10), (-.022, -.045, -.002), 72, 8, (.0, -.06, 0))
def fbh():
    wand(1.05); e = anwand(); platte(86, 86, 7, 0, 13, WEISS, e, 2); platte(80, 80, 5, 12.9, 13.3, KLAVIER, e, .2); bild(70, 70, 4, 13.3, anzeige('f', 70, 70, [('21.5', .47, .44, .34), ('°C', .84, .34, .10), ('Boden  26 °C', .5, .70, .085), ('−', .22, .89, .15), ('+', .78, .89, .15)], (3, 4, 6), (240, 243, 248)), e, .95); platte(5, 1.6, .7, 13.36, 13.5, leucht('Heizt', (1, .42, .10), 5), e, y=26)
    blick((-.16, -.40, .06), (0, 0, 0), 72, 8)
def lochblech(name_, farbe, d=2.1):
    """Lautsprechergitter: Lochmuster rund um die senkrechte Achse (Winkel und Höhe)."""
    m, nt, b = mat(name_); tc = nd(nt, 'ShaderNodeTexCoord'); s = nd(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], s.inputs[0])
    n = nd(nt, 'ShaderNodeNewGeometry'); ns = nd(nt, 'ShaderNodeSeparateXYZ'); vt = nd(nt, 'ShaderNodeVectorTransform', vector_type='NORMAL', convert_from='WORLD', convert_to='OBJECT'); nt.links.new(n.outputs['Normal'], vt.inputs[0]); nt.links.new(vt.outputs[0], ns.inputs[0])
    w = math_(nt, 'MULTIPLY', math_(nt, 'ARCTAN2', s.outputs[0], s.outputs[1]), 62.0); c = nd(nt, 'ShaderNodeCombineXYZ'); nt.links.new(w, c.inputs[0]); nt.links.new(s.outputs[2], c.inputs[1])
    def raster(dx):
        a = math_(nt, 'SUBTRACT', math_(nt, 'FRACT', math_(nt, 'ADD', math_(nt, 'DIVIDE', w, d), dx)), .5); h = math_(nt, 'SUBTRACT', math_(nt, 'FRACT', math_(nt, 'ADD', math_(nt, 'DIVIDE', s.outputs[2], d*1.73), dx)), .5)
        return math_(nt, 'SQRT', math_(nt, 'ADD', math_(nt, 'MULTIPLY', a, a), math_(nt, 'MULTIPLY', math_(nt, 'MULTIPLY', h, h), 3.0)))
    q = math_(nt, 'MINIMUM', raster(0.0), raster(.5)); r = ramp(nt, [(.27, tuple(x*.12 for x in farbe)), (.33, farbe)]); nt.links.new(q, r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .5
    bu = nd(nt, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = .5; bu.inputs['Distance'].default_value = .0003; rr = ramp(nt, [(.27, (0,)*3), (.33, (1,)*3)]); nt.links.new(q, rr.inputs[0]); nt.links.new(rr.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal']); return m
def ellipse(a, b, n=2.3, K=96): return [(a*math.copysign(abs(math.cos(t))**(2/n), math.cos(t)), b*math.copysign(abs(math.sin(t))**(2/n), math.sin(t))) for t in [6.283185*k/K for k in range(K)]]
def laut():
    tisch(2.0); e = halter((-.115, .01, 0), (0, 0, 14)); WG = lochblech('Gitter', (.70, .70, .69)); prisma(ellipse(60, 65), 3, 176, WG, e, 3); prisma(ellipse(60.4, 65.4), 174, 182.5, WEISS, e, 4); prisma(ellipse(55, 60), 0, 4, GRAU, e); platte(40, 9, 4.4, 182.4, 182.6, HGRAU, e, y=-18); zyl(1, 1, 182.5, 182.8, WLED, e, y=-34, K=24)
    s = halter((.105, .05, 0), (0, 0, -16)); G = lochblech('Gitter s', (.030, .031, .034), 2.4); sp = lambda f: [(x*f*(1-.16*(y/92+.0)), y*f) for x, y in ellipse(130, 92, 2.6)]; prisma(sp(1), 6, 153, G, s, 5); prisma(sp(1.003), 151, 160, SCHWARZ, s, 4); prisma(sp(.8), 0, 8, TIEF, s); platte(44, 9, 4.4, 159.9, 160.2, GRAU, s, y=-30)
    blick((.05, -1.02, .36), (.0, .01, .083), 66, 9, (0, -.05, .09))
def lsamp():
    tisch(1.9); e = halter((0, -.03, 0), (0, 0, 20)); platte(217, 217, 46, 4, 60, SCHWARZ, e, 7); platte(200, 200, 40, 0, 6, TIEF, e); zyl(74, 74, 59.5, 60.6, kunst('Deckel', (.012, .0125, .014), rau=.3), e, .5); f = halter((0, -108.5, 32), (90, 0, 0), e); platte(13, 9, 2, 0, .3, GRAU, f); [platte(7, 2, .9, 0, .3, GRAU, f, x=x) for x in (-26, 26)]; zyl(1.1, 1.1, 0, .35, WLED, f, x=0, y=11, K=20)
    for x in (-.245, .265):
        b = halter((x, .17, 0), (0, 0, 8 if x < 0 else -14)); platte(150, 170, 5, 0, 245, kunst('Box', (.20, .125, .075), rau=.45), b, 2); v = halter((0, -85.2, 0), (90, 0, 0), b); zyl(56, 56, 0, 2, SCHWARZ, v, .8, y=82); dreh([(50, 2), (47, 4.5), (43, 2.5), (20, 2.1), (17, 4), (.1, 8)], ANTH, v, y=82); zyl(26, 26, 0, 2, SCHWARZ, v, .8, y=185); dreh([(.1, 7), (8, 5.5), (13, 2.2)], GRAU, v, y=185)
    blick((.05, -1.08, .42), (0, .0, .060), 62, 7, (0, -.10, .05))

def schrift(t, g, e, z, m, x=0, y=0):
    """Gravur: flache Schrift auf einer Oberfläche, Mitte bei x, y."""
    c = bpy.data.curves.new('T', 'FONT'); c.body = t; c.size = g; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = .012; c.font = bpy.data.fonts.load(FETT, check_existing=True); c.materials.append(m)
    o = bpy.data.objects.new('T', c); sc.collection.objects.link(o); o.parent = e; o.location = (x, y, z); return o
def knopfzelle(e, d, h, typ):
    """Lithium-Zelle: Pluspol mit Gravur oben, Minuspol mit Dichtring unten."""
    r = d/2; S = glatt('Stahl', (.74, .75, .77), rau=.34, metall=1); G = glatt('Gravur', (.035, .037, .042), rau=.7)
    dreh([(.1, 0), (r*.80, 0), (r*.84, .25), (r*.84, .5)], S, e); dreh([(r*.84, .45), (r*.94, .5), (r*.94, .75)], TIEF, e); dreh([(r*.93, .6), (r-.25, .62), (r, .95), (r, h-.55), (r-.16, h-.16), (r-.55, h), (r*.5, h), (.1, h)], S, e)
    schrift('+', d*.20, e, h, G, y=d*.27); schrift(typ, d*.165, e, h, G, y=d*.04); schrift('LITHIUM', d*.072, e, h, G, y=-d*.12); schrift('3 V', d*.12, e, h, G, y=-d*.27)
def zellen(d, h, typ):
    k = d/24.5; tisch(.62*k); flaeche('Himmel', (.02*k, .36*k, .30*k), (0, 0, 0), (.62*k, .34*k), 1.0*k*k, (.95, .97, 1), 'g')   # spiegelt sich im Stahl
    knopfzelle(halter((-.0135*k, -.004*k, 0), (0, 0, 14)), d, h, typ); knopfzelle(halter((.0145*k, .012*k, 0), (0, 0, -30)), d, h, typ); knopfzelle(halter((.0165*k, .0105*k, h/1000), (0, 0, -12)), d, h, typ)
    w = 38; r = d/2000; a = math.radians(w); knopfzelle(halter((.0155*k, -.0165*k+.0, r*math.sin(a)*.98), (w, 0, 6)), d, h, typ)   # lehnt am Stapel
    blick((.012*k, -.185*k, .135*k), (.002*k, .0, .004*k), 82, 11, (0, -.008*k, .004*k))
def cr2450(): zellen(24.5, 5.0, 'CR2450')
def cr2032(): zellen(20.0, 3.2, 'CR2032')
def mantel(e, r, z0, z1, grad, datei, K=48):
    """Gebogener Aufdruck auf einem Zylinder, Mitte schaut nach -y, oben = +z."""
    v, f = [], []
    for k in range(K+1):
        a = math.radians(-90-grad/2+grad*k/K); v += [(r*math.cos(a), r*math.sin(a), z0), (r*math.cos(a), r*math.sin(a), z1)]
    f = [(2*k, 2*k+2, 2*k+3, 2*k+1) for k in range(K)]; m, nt, b = mat('Aufdruck'); t = nd(nt, 'ShaderNodeTexImage'); t.image = bpy.data.images.load(datei); nt.links.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .38
    o = netz('M', v, f, m, e); uv = o.data.uv_layers.new(name='UV')
    for p in o.data.polygons:
        for li in p.loop_indices: i = o.data.loops[li].vertex_index; uv.data[li].uv = ((i//2)/K, i % 2)
    return o
def akku(e, H=(.035, .038, .044)):
    """AA-Akku, 14 x 50 mm, mit USB-C-Buchse in der Seite. Steht auf dem Minuspol."""
    M = kunst('Hülle', H, rau=.36, korn=2, st=.03); dreh([(.1, 0), (5.2, 0), (5.5, .3)], ALU, e); dreh([(5.4, .2), (6.5, .25), (7, .8), (7, 48.0), (6.5, 48.6), (3.2, 48.7)], M, e); dreh([(7.02, 41.5), (7.05, 41.6), (7.05, 47.2), (7.02, 47.3)], kunst('Ring', (.02, .20, .11), rau=.3), e); dreh([(2.75, 48.6), (2.75, 49.9), (2.45, 50.3), (.1, 50.3)], CHROM, e)
    im = Image.new('RGB', (900, 300), tuple(int(255*(c**(1/2.2))) for c in H)); d = ImageDraw.Draw(im); d.text((40, 150), 'AA', font=ImageFont.truetype(FETT, 190), fill=(235, 238, 242), anchor='lm'); d.text((360, 105), '1,5 V  Li-Po', font=ImageFont.truetype(FETT, 78), fill=(235, 238, 242), anchor='lm'); d.text((360, 205), 'USB-C, aufladbar', font=ImageFont.truetype(NORMAL, 58), fill=(170, 178, 188), anchor='lm')
    p = f'{ziel}/_akku.png'; im.rotate(90, expand=True).save(p); mantel(e, 7.04, 4, 34, 82, p)
    b = halter((0, -7.0, 37.6), (90, 0, 0), e); platte(8.9, 3.2, 1.55, -1, .12, STECK, b, .1); platte(8.1, 2.4, 1.15, .1, .16, TIEF, b); platte(6, .6, .2, .15, .2, GRAU, b); return e
def akkuaa():
    tisch(.85); akku(halter((-.030, .010, 0), (0, 0, 10))); akku(halter((-.0125, .016, 0), (0, 0, -14)))
    a = akku(halter((.004, .0125, 0), (0, 0, 26))); b = akku(halter((.006, -.016, .0071), (0, -90, 0))); b.rotation_euler = (Vector((1, .14, 0))).to_track_quat('Z', 'Y').to_euler(); b.rotation_euler = (b.rotation_euler.to_matrix() @ Matrix.Rotation(math.radians(252), 3, 'Z')).to_euler()
    blick((.02, -.275, .115), (.008, 0, .0225), 72, 9, (0, 0, .022))

{'kamera': kamera_}.get(name, globals().get(name))()
r = sc.render; r.engine = 'CYCLES'; r.resolution_x = breite; r.resolution_y = breite*2//3; c = sc.cycles; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 8; c.transmission_bounces = 8; c.sample_clamp_indirect = 5; c.caustics_reflective = c.caustics_refractive = False
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .32; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.filepath = f'{ziel}/{name}.png'; t0 = time.time(); bpy.ops.render.render(write_still=True); print('ZEIT', name, round(time.time()-t0, 1))
