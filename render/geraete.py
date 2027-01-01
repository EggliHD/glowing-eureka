"""Geräte für die Karten der Website, freigestellt. Aufruf: geraete.py <zentrale|sensoren|panel|wandpanel|ultra|handy|licht> <breite> <samples> <ziel ohne Endung> [ordner mit t.png, p.png, w1.png und w2.png]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bausteine import *
szene, breite, samples, ziel = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; UI = sys.argv[5] if len(sys.argv) > 5 else '.'
AUS = os.environ.get('AUS') == '1'   # Lampe ausgeschaltet (zweites Bild zum Umschalten)
gruppe('g'); GRUEN = (.045, 1, .36); WARM = (1, .66, .36)
def umriss(w, h, r, seg=18): return [(cx+r*math.cos(math.radians(a0+90*k/seg)), cy+r*math.sin(math.radians(a0+90*k/seg))) for cx, cy, a0 in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)) for k in range(seg+1)]
def objekt(n, v, f, m, eltern=None, fase=0.0, seg=4):
    me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); me.update(); me.materials.append(m); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); o.parent = eltern
    for p in me.polygons: p.use_smooth = True
    if fase: b = o.modifiers.new('f', 'BEVEL'); b.width = fase; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40)
    w = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); return o
def platte(n, w, h, r, z0, z1, m, e=None, fase=0.0, x=0, y=0):
    p = umriss(w, h, r); k_ = len(p); v = [(a+x, b+y, z) for z in (z0, z1) for a, b in p]
    return objekt(n, v, [tuple(range(k_-1, -1, -1)), tuple(range(k_, 2*k_))]+[(k, (k+1) % k_, k_+(k+1) % k_, k_+k) for k in range(k_)], m, e, fase)
def zyl(n, r0, r1, z0, z1, m, e=None, fase=0.0, x=0, y=0, K=96):
    v = [(x+r*math.cos(6.283185*k/K), y+r*math.sin(6.283185*k/K), z) for r, z in ((r0, z0), (r1, z1)) for k in range(K)]
    return objekt(n, v, [tuple(range(K-1, -1, -1)), tuple(range(K, 2*K))]+[(k, (k+1) % K, K+(k+1) % K, K+k) for k in range(K)], m, e, fase)
def halter(ort, dreh): e = bpy.data.objects.new('H', None); sc.collection.objects.link(e); e.location = ort; e.rotation_euler = [math.radians(a) for a in dreh]; return e
def schirmbild(w, h, r, z, datei, e, st=1.0):
    m = bpy.data.materials.new('UI'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nd(nt, 'ShaderNodeOutputMaterial'); em = nd(nt, 'ShaderNodeEmission'); em.inputs[1].default_value = st; t = nd(nt, 'ShaderNodeTexImage'); t.image = bpy.data.images.load(datei); c = nd(nt, 'ShaderNodeTexCoord'); mp = nd(nt, 'ShaderNodeMapping'); mp.inputs['Location'].default_value = (.5, .5, 0); mp.inputs['Scale'].default_value = (1/w, 1/h, 1)
    gl = nd(nt, 'ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .06; add = nd(nt, 'ShaderNodeMixShader'); add.inputs[0].default_value = .05
    nt.links.new(c.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], t.inputs[0]); nt.links.new(t.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], add.inputs[1]); nt.links.new(gl.outputs[0], add.inputs[2]); nt.links.new(add.outputs[0], o.inputs[0]); platte('Bild', w, h, r, z, z+.0004, m, e)
WEISS = glatt('Weiss', (.80, .80, .79), rau=.32, coat=.15); GRAU = glatt('Grau', (.30, .31, .33), rau=.4); ANTH = glatt('Anthrazit', (.030, .033, .038), rau=.42, coat=.1); ALU = glatt('Alu', (.62, .63, .65), rau=.26, metall=1); GOLD = glatt('Gold', (.8, .55, .22), rau=.25, metall=1)
if szene == 'zentrale':
    e = halter((0, 0, 0), (0, 0, 24)); platte('Box', 1.3, 1.3, .30, 0, .36, ANTH, e, .05); platte('Fuss', 1.1, 1.1, .24, -.05, 0, GRAU, e); platte('Fuge', 1.304, 1.304, .30, .10, .108, GRAU, e)
    platte('Taste', .34, .15, .075, .355, .366, leucht('LED', GRUEN, 1.5), e, y=0, x=.0); zyl('Knopf', .055, .055, .36, .376, WEISS, e, .008, x=.085)
    s = halter((1.02, -.62, .02), (0, 0, 24)); platte('Stick', .62, .24, .06, 0, .13, WEISS, s, .02); platte('USB', .16, .13, .01, .035, .095, ALU, s, x=-.38); a = halter((1.31, -.49, .065), (22, 0, -30)); zyl('Antenne', .034, .034, 0, .85, ANTH, a, .012); zyl('Gelenk', .05, .05, -.05, .07, GOLD, a)
    kam = ((1.5, -4.6, 3.0), (.32, -.10, .20), 70)
elif szene == 'sensoren':
    a = halter((-.62, .1, .25), (62, 0, 22)); platte('Melder', .72, .72, .17, 0, .17, WEISS, a, .05); zyl('Linse', .22, .15, .17, .25, GRAU, a, .03); zyl('Punkt', .018, .018, .17, .173, leucht('L', GRUEN, 9), a, x=.24, y=.24)
    b = halter((.42, -.15, -.18), (66, 0, -20)); platte('Taster', .70, .70, .15, 0, .12, ANTH, b, .035); platte('Wippe', .56, .56, .11, .12, .155, WEISS, b, .02); platte('Strich', .14, .022, .011, .154, .157, GRAU, b, y=.0)
    c = halter((.52, .35, .62), (58, 0, -14)); platte('Kontakt', .26, .74, .07, 0, .13, WEISS, c, .035); platte('Magnet', .13, .44, .05, 0, .13, WEISS, c, .03, x=.26, y=-.15); zyl('P', .014, .014, .13, .133, leucht('L2', GRUEN, 9), c, y=.26)
    d = halter((-.52, -.35, -.55), (70, 0, 14)); zyl('Klima', .30, .30, 0, .11, WEISS, d, .035); zyl('Anzeige', .22, .22, .11, .113, ANTH, d); [platte('S', .02, .10, .009, .113, .115, leucht('A', (.9, .95, 1), 2), d, x=x, y=0) for x in (-.09, -.03, .03, .09)]
    kam = ((.1, -5.2, 1.0), (.02, 0, .02), 60)
elif szene == 'panel':
    e = halter((0, 0, 0), (76, 0, 24)); platte('Tablet', 1.86, 1.26, .10, -.06, .0, ALU, e, .02); platte('Glas', 1.82, 1.22, .085, 0, .004, glatt('Schwarz', (.004, .004, .005), rau=.08), e); schirmbild(1.70, 1.10*1.03, .05, .0042, os.path.join(UI, 't.png'), e, 1.15)
    kam = ((-.15, -5, 1.1), (0, 0, .02), 72)
elif szene == 'handy':
    e = halter((0, 0, 0), (74, 0, -24)); platte('Handy', .72, 1.46, .13, -.075, 0, ANTH, e, .022); platte('Rahmen', .724, 1.464, .132, -.05, -.022, ALU, e); platte('Glas', .70, 1.44, .12, 0, .003, glatt('Schwarz', (.004, .004, .005), rau=.08), e); schirmbild(.665, 1.405, .105, .0032, os.path.join(UI, 'p.png'), e, 1.15); platte('Insel', .17, .045, .022, .0036, .004, ANTH, e, y=.645)
    kam = ((.2, -5, 1.2), (0, 0, 0), 84)
elif szene == 'wandpanel':   # zwei Wandpanels im Format 2:1 mit verschiedenen Dashboards (w1.png und w2.png, je 1440 x 720)
    SCHW = glatt('Schwarz', (.004, .004, .005), rau=.08)
    for ort, dreh, bild in (((.34, .7, .44), (78, 0, 20), 'w2.png'), ((-.30, -.3, -.42), (74, 0, 26), 'w1.png')):
        e = halter(ort, dreh); platte('Panel', 1.78, .92, .07, -.11, 0, ANTH, e, .018); platte('Glas', 1.75, .89, .058, 0, .004, SCHW, e); schirmbild(1.60, .80, .02, .0042, os.path.join(UI, bild), e, 1.15)
    kam = ((-.32, -5.4, .88), (-.15, 0, -.10), 62)
elif szene == 'ultra':   # Paket «Ultra»: Tablet mit dem 3D-Haus (bilder/energie.webp), Kamera für draussen und Türschloss. Frei gezeichnet, kein bestimmtes Produkt.
    SCHW = glatt('Schwarz', (.004, .004, .005), rau=.08); LINSE = glatt('Linse', (.01, .012, .02), rau=.03, coat=1)
    e = halter((-.46, 0, -.04), (76, 0, 22)); platte('Tablet', 1.72, 1.33, .10, -.06, .0, ALU, e, .02); platte('Glas', 1.68, 1.29, .085, 0, .004, SCHW, e); schirmbild(1.56, 1.17, .04, .0042, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'website', 'bilder', 'energie.webp'), e, 1.1)
    def richt(ort, z, oben):   # Halter, dessen z-Achse in Richtung z zeigt und dessen -y-Achse möglichst nach oben
        z = Vector(z).normalized(); y = -(Vector(oben)-Vector(oben).dot(z)*z).normalized(); x = y.cross(z); h = halter(ort, (0, 0, 0)); from mathutils import Matrix; h.rotation_euler = Matrix((x, y, z)).transposed().to_euler(); return h
    k = richt((1.08, .25, .50), (-.46, -.84, -.28), (0, 0, 1)); zyl('Gehäuse', .165, .165, 0, .50, WEISS, k, .035); zyl('Kragen', .19, .19, .42, .66, WEISS, k, .03); zyl('Front', .162, .162, .655, .668, SCHW, k); zyl('Ring', .082, .082, .668, .678, ALU, k, .004); zyl('Linse', .064, .064, .668, .688, LINSE, k, .008)
    [zyl('IR', .014, .014, .668, .671, glatt('IR', (.16, .03, .03), rau=.2), k, x=.122*math.cos(w), y=.122*math.sin(w)) for w in (.6, 1.3, 2.0, 2.7, 3.6, 4.3, 5.0, 5.7)]
    a = halter((0, -.15, .20), (90, 0, 0)); a.parent = k; zyl('Arm', .042, .042, 0, .26, WEISS, a, .01); zyl('Gelenk', .075, .075, -.02, .07, WEISS, a, .02); zyl('Sockel', .17, .17, .26, .31, WEISS, a, .02)
    t = halter((.98, -.25, -.58), (70, 0, -22)); platte('Schild', .50, .92, .16, 0, .07, ANTH, t, .03); zyl('Licht', .205, .205, .07, .082, leucht('Ring', GRUEN, 5), t, y=.14); zyl('Knauf', .185, .185, .082, .30, ALU, t, .035, y=.14); platte('Schlitz', .028, .13, .012, .30, .302, ANTH, t, y=.14); zyl('Taste', .05, .05, .07, .085, GRAU, t, .01, y=-.28)
    kam = ((-.07, -5.7, .91), (-.05, 0, -.09), 66)
elif szene == 'licht':
    G_ = glatt('Opal', (.9, .86, .8), rau=.3); bpy.ops.mesh.primitive_uv_sphere_add(radius=.52, location=(0, 0, 0), segments=96, ring_count=48); o = bpy.context.object; mk = leucht('Kugel', (1, .70, .42), 1.0); nt = mk.node_tree; em = next(n for n in nt.nodes if n.type == 'EMISSION'); lw = nd(nt, 'ShaderNodeLayerWeight'); lw.inputs[0].default_value = .35; rp = ramp(nt, [(0, (3.4, 2.5, 1.55)), (.45, (2.0, 1.15, .52)), (1, (.85, .33, .10))]); nt.links.new(lw.outputs[1], rp.inputs[0]); nt.links.new(rp.outputs[0], em.inputs[0]); o.data.materials.append(G_ if AUS else mk); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
    h = halter((0, 0, .46), (0, 0, 0)); zyl('Kappe', .22, .16, 0, .14, ALU, h, .02); rohr('Kabel', (0, 0, .6), (0, 0, 2.2), .014, ANTH)
    t = halter((.98, -.35, -.42), (72, 0, -26)); platte('Taster', .62, .62, .13, 0, .11, WEISS, t, .03); platte('Wippe', .48, .48, .09, .11, .142, ANTH, t, .018); platte('S', .11, .02, .01, .141, .144, leucht('L', GRUEN, .12 if AUS else 5), t)
    kam = ((.3, -5, .7), (.28, 0, .06), 58)
flaeche('Haupt', (-3, -3, 4.5), (0, 0, 0), (2.6, 2.6), 260, (1, .96, .92), 'g'); flaeche('Kante', (3.5, 2.6, 2.2), (0, 0, 0), (1.2, 3), 240, (.80, .88, 1), 'g'); flaeche('Kante2', (-3.4, 2.4, .6), (0, 0, 0), (.8, 3), 120, (1, .75, .50), 'g'); flaeche('Unten', (1, -4, -2), (0, 0, 0), (3, 2), 40, (.8, .88, 1), 'g'); welt((.55, .62, .75), .35, 'g')
cam = bpy.data.cameras.new('K'); ko = bpy.data.objects.new('K', cam); sc.collection.objects.link(ko); sc.camera = ko; cam.sensor_width = 36; cam.lens = kam[2]; ko.location = kam[0]; ko.rotation_euler = (Vector(kam[1])-Vector(kam[0])).to_track_quat('-Z', 'Y').to_euler()
r = sc.render; r.engine = 'CYCLES'; r.resolution_x = breite; r.resolution_y = breite*3//4; r.film_transparent = True; c = sc.cycles; c.samples = samples; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .1; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.filepath = ziel+'.png'; bpy.ops.render.render(write_still=True)
