"""Bausteine für Sceneo-3D-Szenen (Blender/Cycles): Materialien, Quader, Rohre, Licht, Rechnen."""
import bpy, sys, os, math, random, time
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
vl = sc.view_layers[0]

# ---------- Hilfen ----------
def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(b.outputs[0], out.inputs[0])
    return m, nt, b
def nd(nt, typ, **kw):
    n = nt.nodes.new(typ)
    for k, v in kw.items(): setattr(n, k, v)
    return n
def ramp(nt, stops):
    r = nd(nt, 'ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) > 1: e.remove(e[-1])
    e[0].position, e[0].color = stops[0][0], (*stops[0][1], 1)
    for p, c in stops[1:]:
        x = e.new(p); x.color = (*c, 1)
    return r
def math_(nt, op, a=None, b=None):
    m = nd(nt, 'ShaderNodeMath', operation=op)
    for i, v in enumerate((a, b)):
        if v is None: continue
        if hasattr(v, 'links'): nt.links.new(v, m.inputs[i])
        else: m.inputs[i].default_value = v
    return m.outputs[0]
def quader(name, x0, x1, y0, y1, z0, z1, m, fase=0.0, seg=3):
    v = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
    c = Vector(((x0+x1)/2, (y0+y1)/2, (z0+z1)/2))
    f = [(0,2,3,1), (4,5,7,6), (0,1,5,4), (2,6,7,3), (0,4,6,2), (1,3,7,5)]
    me = bpy.data.meshes.new(name); me.from_pydata([Vector(p)-c for p in v], [], f); me.update()
    o = bpy.data.objects.new(name, me); o.location = c; sc.collection.objects.link(o)
    if m: me.materials.append(m)
    if fase:
        b = o.modifiers.new('fase', 'BEVEL'); b.width = fase; b.segments = seg; b.limit_method = 'ANGLE'
        for p in me.polygons: p.use_smooth = True
        w = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); w.keep_sharp = False
    return o
ECKEN = lambda r: 48
def rohr(name, a, b, r, m):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d.length, vertices=ECKEN(r), location=(a+b)/2)
    o = bpy.context.object; o.name = name
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    o.data.materials.append(m)
    return o

# ---------- Materialien ----------
def holz(name, stab=0.052, hell=1.0, rau=(0.34, 0.52), achse='x'):
    """Verleimte Eiche: einzelne Stäbe mit eigener Maserung, Poren und Fugen."""
    m, nt, b = mat(name)
    tc = nd(nt, 'ShaderNodeTexCoord'); oi = nd(nt, 'ShaderNodeObjectInfo')
    sx = nd(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sx.inputs[0])
    laengs, quer = (sx.outputs[0], sx.outputs[1]) if achse == 'x' else (sx.outputs[1], sx.outputs[0])
    q = math_(nt, 'DIVIDE', quer, stab)
    idx = math_(nt, 'ADD', math_(nt, 'FLOOR', q), math_(nt, 'MULTIPLY', oi.outputs['Random'], 91.0))
    wn = nd(nt, 'ShaderNodeTexWhiteNoise', noise_dimensions='1D'); nt.links.new(idx, wn.inputs['W'])
    vers = math_(nt, 'MULTIPLY', wn.outputs[0], 37.0)
    def koord(ql, qq):
        c = nd(nt, 'ShaderNodeCombineXYZ')
        nt.links.new(math_(nt, 'ADD', math_(nt, 'MULTIPLY', laengs, ql), vers), c.inputs[0])
        nt.links.new(math_(nt, 'ADD', math_(nt, 'MULTIPLY', quer, qq), vers), c.inputs[1])
        nt.links.new(math_(nt, 'ADD', math_(nt, 'MULTIPLY', sx.outputs[2], qq), vers), c.inputs[2])
        return c.outputs[0]
    gross = nd(nt, 'ShaderNodeTexNoise'); gross.inputs['Scale'].default_value = 1.0
    gross.inputs['Detail'].default_value = 5; gross.inputs['Distortion'].default_value = 1.3
    nt.links.new(koord(2.3, 62), gross.inputs['Vector'])
    ringe = nd(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='Y')
    ringe.inputs['Scale'].default_value = 0.42; ringe.inputs['Distortion'].default_value = 15.0
    ringe.inputs['Detail'].default_value = 4; ringe.inputs['Detail Scale'].default_value = 0.35
    nt.links.new(koord(1.1, 26), ringe.inputs['Vector'])
    poren = nd(nt, 'ShaderNodeTexNoise'); poren.inputs['Scale'].default_value = 1.0
    poren.inputs['Detail'].default_value = 3
    nt.links.new(koord(22, 900), poren.inputs['Vector'])
    f = math_(nt, 'ADD', math_(nt, 'MULTIPLY', gross.outputs[0], 0.74), math_(nt, 'MULTIPLY', ringe.outputs[1], 0.26))
    k = [hell*x for x in (0.200, 0.118, 0.062)], [hell*x for x in (0.360, 0.232, 0.132)], [hell*x for x in (0.480, 0.335, 0.205)]
    r = ramp(nt, [(0.18, k[0]), (0.50, k[1]), (0.82, k[2])]); nt.links.new(f, r.inputs[0])
    hs = nd(nt, 'ShaderNodeHueSaturation'); nt.links.new(r.outputs[0], hs.inputs['Color'])
    nt.links.new(math_(nt, 'ADD', math_(nt, 'MULTIPLY', wn.outputs[0], 0.42), 0.76), hs.inputs['Value'])
    pr = ramp(nt, [(0.36, (0.45,)*3), (0.50, (1,)*3)]); nt.links.new(poren.outputs[0], pr.inputs[0])
    fr = math_(nt, 'FRACT', q)
    fuge = math_(nt, 'MULTIPLY', math_(nt, 'GREATER_THAN', fr, 0.012), math_(nt, 'LESS_THAN', fr, 0.988))
    mul = nd(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mul.inputs[0].default_value = 0.75
    nt.links.new(hs.outputs[0], mul.inputs[6]); nt.links.new(pr.outputs[0], mul.inputs[7])
    mul2 = nd(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mul2.inputs[0].default_value = 0.55
    gr = nd(nt, 'ShaderNodeCombineColor')
    for i in range(3): nt.links.new(fuge, gr.inputs[i])
    nt.links.new(mul.outputs[2], mul2.inputs[6]); nt.links.new(gr.outputs[0], mul2.inputs[7])
    nt.links.new(mul2.outputs[2], b.inputs['Base Color'])
    rr = nd(nt, 'ShaderNodeMapRange'); nt.links.new(f, rr.inputs[0])
    rr.inputs[3].default_value, rr.inputs[4].default_value = rau[1], rau[0]
    nt.links.new(rr.outputs[0], b.inputs['Roughness'])
    h = math_(nt, 'ADD', math_(nt, 'MULTIPLY', pr.outputs[0], 0.5), math_(nt, 'MULTIPLY', fuge, 0.7))
    bu = nd(nt, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.22; bu.inputs['Distance'].default_value = 0.0006
    nt.links.new(h, bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])
    return m
def putz(name, farbe, rau=0.86, korn=420, st=0.35):
    m, nt, b = mat(name)
    b.inputs['Base Color'].default_value = (*farbe, 1); b.inputs['Roughness'].default_value = rau
    tc = nd(nt, 'ShaderNodeTexCoord')
    n1 = nd(nt, 'ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = korn; n1.inputs['Detail'].default_value = 4
    n2 = nd(nt, 'ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 5.5; n2.inputs['Detail'].default_value = 3
    for n in (n1, n2): nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    bu = nd(nt, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = st; bu.inputs['Distance'].default_value = 0.0007
    bu2 = nd(nt, 'ShaderNodeBump'); bu2.inputs['Strength'].default_value = 0.35; bu2.inputs['Distance'].default_value = 0.006
    nt.links.new(n1.outputs[0], bu.inputs['Height']); nt.links.new(n2.outputs[0], bu2.inputs['Height'])
    nt.links.new(bu2.outputs[0], bu.inputs['Normal']); nt.links.new(bu.outputs[0], b.inputs['Normal'])
    mix = nd(nt, 'ShaderNodeMix', data_type='RGBA')
    mix.inputs[6].default_value = (*[x*0.90 for x in farbe], 1); mix.inputs[7].default_value = (*[min(1, x*1.07) for x in farbe], 1)
    nt.links.new(n2.outputs[0], mix.inputs[0]); nt.links.new(mix.outputs[2], b.inputs['Base Color'])
    return m
def glatt(name, farbe, rau=0.4, metall=0.0, coat=0.0):
    m, nt, b = mat(name)
    b.inputs['Base Color'].default_value = (*farbe, 1); b.inputs['Roughness'].default_value = rau
    b.inputs['Metallic'].default_value = metall; b.inputs['Coat Weight'].default_value = coat
    return m
def leucht(name, farbe, staerke):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = nd(nt, 'ShaderNodeOutputMaterial'); e = nd(nt, 'ShaderNodeEmission')
    e.inputs[0].default_value = (*farbe, 1); e.inputs[1].default_value = staerke
    nt.links.new(e.outputs[0], o.inputs[0]); return m
def fliese(name):
    """Mikrozement, leicht glänzend mit Wolken."""
    m, nt, b = mat(name); tc = nd(nt, 'ShaderNodeTexCoord')
    n = nd(nt, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.9; n.inputs['Detail'].default_value = 9; n.inputs['Distortion'].default_value = 0.6
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    r = ramp(nt, [(0.30, (0.115, 0.112, 0.105)), (0.70, (0.215, 0.208, 0.196))]); nt.links.new(n.outputs[0], r.inputs[0])
    nt.links.new(r.outputs[0], b.inputs['Base Color'])
    rr = nd(nt, 'ShaderNodeMapRange'); rr.inputs[3].default_value, rr.inputs[4].default_value = 0.20, 0.42
    nt.links.new(n.outputs[0], rr.inputs[0]); nt.links.new(rr.outputs[0], b.inputs['Roughness'])
    return m


def gruppe(name):
    vl.lightgroups.add(name=name); return name
def flaeche(name, ort, ziel_, gr, watt, farbe, grp):
    L = bpy.data.lights.new(name, 'AREA'); L.shape = 'RECTANGLE'; L.size, L.size_y = gr; L.energy = watt; L.color = farbe
    o = bpy.data.objects.new(name, L); o.location = ort; sc.collection.objects.link(o)
    o.rotation_euler = (Vector(ziel_)-Vector(ort)).to_track_quat('-Z', 'Y').to_euler(); o.lightgroup = grp
    o.visible_camera = False
    return o
def punktlicht(name, ort, watt, farbe, grp, radius=0.05):
    L = bpy.data.lights.new(name, 'POINT'); L.energy = watt; L.color = farbe; L.shadow_soft_size = radius
    o = bpy.data.objects.new(name, L); o.location = ort; sc.collection.objects.link(o); o.lightgroup = grp; o.visible_camera = False
    return o
def welt(farbe, staerke, grp):
    w = bpy.data.worlds.new('Welt'); sc.world = w; w.use_nodes = True
    for n in w.node_tree.nodes:
        if n.type == 'BACKGROUND': n.inputs[0].default_value = (*farbe, 1); n.inputs[1].default_value = staerke
    w.lightgroup = grp
def kamera(ort, auf, brenn, blende=None, fokus=None, start=0.01):
    cam = bpy.data.cameras.new('Kamera'); co = bpy.data.objects.new('Kamera', cam); sc.collection.objects.link(co); sc.camera = co
    cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36; cam.lens = brenn; cam.clip_start = start; cam.clip_end = 200
    co.location = ort; co.rotation_euler = (Vector(auf)-Vector(ort)).to_track_quat('-Z', 'Y').to_euler()
    if blende: cam.dof.use_dof = True; cam.dof.aperture_fstop = blende; cam.dof.focus_distance = (Vector(fokus)-Vector(ort)).length
    return co
def rechne(breite, samples, ziel, art='png', belichtung=0.0, schwelle=0.012):
    r = sc.render; r.engine = 'CYCLES'; r.resolution_x = breite; r.resolution_y = breite*16//9; r.resolution_percentage = 100
    c = sc.cycles; c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = schwelle
    c.max_bounces = 7; c.diffuse_bounces = 5; c.glossy_bounces = 4; c.sample_clamp_indirect = 6.0; c.caustics_reflective = False; c.caustics_refractive = False
    c.use_light_tree = True; r.threads_mode = 'AUTO'; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    if os.environ.get('SCENEO_GPU'):   # Grafikkarte: SCENEO_GPU=OPTIX (oder CUDA, HIP, METAL, ONEAPI)
        try:
            pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = os.environ['SCENEO_GPU']; getattr(pr, 'refresh_devices', getattr(pr, 'get_devices', lambda: None))()
            for d in pr.devices: d.use = d.type == os.environ['SCENEO_GPU']
            aktiv = [d.name for d in pr.devices if d.use]
            if aktiv: c.device = 'GPU'; print('GPU', aktiv)
            else: print('Keine Grafikkarte für', os.environ['SCENEO_GPU'], 'gefunden, rechne mit dem Prozessor')
        except Exception as ex: print('Grafikkarte nicht verfügbar, rechne mit dem Prozessor:', ex)
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = belichtung
    im = r.image_settings
    if art == 'png': im.file_format = 'PNG'; im.color_depth = '8'; r.filepath = ziel + '.png'
    else:
        vl.cycles.denoising_store_passes = True; vl.use_pass_z = True; im.media_type = 'MULTI_LAYER_IMAGE'
        im.file_format = 'OPEN_EXR_MULTILAYER'; im.color_depth = '16'; im.exr_codec = 'ZIP'; r.filepath = ziel + '.exr'
    t0 = time.time(); bpy.ops.render.render(write_still=True); print('ZEIT', round(time.time()-t0, 1)); print('FERTIG', r.filepath)
