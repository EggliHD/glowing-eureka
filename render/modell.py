"""Wird von haus.py (Modus modell) ausgeführt: macht aus dem Haus ein Modell für den Browser.
Lichtkarten: pro Zone sechs Graustufenbilder (Sonne, Himmel, vier Lampen). Die Seite mischt sie selbst und färbt sie ein.
Aufruf: haus.py modell <Pixel der Karten> <samples> <ziel> [netz|alles|eg|og|aussen]"""
import numpy as np, gzip, cv2
from mathutils import Matrix
from mathutils.bvhtree import BVHTree
NUR = sys.argv[5] if len(sys.argv) > 5 else 'alles'
TEILE = ['umgebung', 'dach', 'eg', 'eg_vorn', 'eg_hinten', 'eg_links', 'eg_rechts', 'og', 'og_vorn', 'og_hinten', 'og_links', 'og_rechts', 'tuer']
ZONE = lambda t: 'aussen' if t < 2 else 'og' if 7 <= t < 12 else 'eg'
DACHTEILE = ('Dach', 'Giebel', 'Estrich', 'Modul', 'Zelle', 'Rinne', 'Kamin')
WAND = {'Links': 'links', 'Rechts': 'rechts', 'Hinten': 'hinten', 'Vorn EG': 'vorn', 'Vorn OG': 'vorn', 'Holz': 'vorn', 'Vordach': 'vorn', 'Vordachlicht': 'vorn', 'Wandlampe': 'vorn', 'Vorhang': 'vorn'}
SCHIRMFARBE = (.80, .74, .64)
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
def name(o): return o.name.rsplit('.', 1)[0] if o.name[-4:-3] == '.' else o.name
urspr = {m.name: bpy.data.materials.get(m.name[:-5]) for m in bpy.data.materials if m.name.endswith(' vorn')}
def grund(m):
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); return tuple(b.inputs['Base Color'].default_value)[:3] if b else SCHIRMFARBE
GLANZ = {'PV': 230, 'Metall': 150, 'Lack': 90, 'Dunkel': 50, 'Dach': 40, 'Parkett': 45, 'Eiche': 30, 'Fensterrahmen': 70, 'PV Raster': 90}
HOLZ = {'Parkett': 1, 'Eiche': 2, 'Lärche': 3}
gruppen = {'aussen': [], 'eg': [], 'og': []}
for o in [o for o in sc.objects if o.type == 'MESH']:
    n = name(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); me.transform(o.matrix_world)
    v = np.empty(len(me.vertices)*3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); a, b = v.min(0), v.max(0); mi = (a+b)/2; og = a[2] > 2.5
    if o in TUER: t = 'tuer'
    elif n.startswith(DACHTEILE) and mi[2] > 4.5: t = 'dach'
    elif n in WAND: t = ('og_' if og else 'eg_')+WAND[n]
    elif mi[0] < 0 or mi[0] > BX or mi[1] < 0 or mi[1] > BY or n in ('Platte', 'Rasen'): t = 'umgebung'
    else: t = 'og' if og else 'eg'
    t = TEILE.index(t); lampe = 0
    if n == 'Schirm': lampe = (6 if mi[0] < 5.2 else 8) if og else (2 if mi[0] < 5.2 else 3)
    elif n == 'LED-Küche': lampe = 4
    elif n in ('Pollerlicht', 'Vordachlicht'): lampe = 9
    elif n in ('Panelbild', 'Monitorbild'): lampe = 10
    for i, m in enumerate(me.materials):
        if m and m.name in urspr: me.materials[i] = urspr[m.name]
    P = len(me.polygons); mz = np.array([p.center[:] for p in me.polygons]); no = np.array([p.normal[:] for p in me.polygons])
    innen = (mz[:, 0] > W-.02) & (mz[:, 0] < BX-W+.02) & (mz[:, 1] > .13) & (mz[:, 1] < BY-W+.02) & (t > 1); og_ = ZONE(t) == 'og'; RA = np.where(mz[:, 0] < 5.18, 1, 2) if not og_ else np.where(mz[:, 0] < 5.18, 3, np.where((mz[:, 0] > 7.15) & (mz[:, 1] < 3.45), 4, 5)); raum = np.where(innen, RA, 0)   # 5: Flur und Bad
    if n in ('Vorn EG', 'Vorn OG', 'Links', 'Rechts', 'Hinten', 'Trennwand'): raum = np.where((no[:, 2] > .9) & (np.abs(mz[:, 2]-b[2]) < .01) & (b[2] > (5 if og else 2.5)), RA, raum)   # Mauerkronen zählen als innen
    if t == 12: raum[:] = np.where(no[:, 1] > .5, 2, 0)
    farbe = np.array([grund(m) for m in me.materials]); hz = np.array([HOLZ.get(m.name, 0) for m in me.materials]); mx = np.empty(P, int); me.polygons.foreach_get('material_index', mx); mx = np.clip(mx, 0, len(farbe)-1)
    for k, w_ in (('teil', np.full(P, t)), ('raum', raum), ('lampe', np.full(P, lampe)), ('holz', hz[mx]), ('glanz', np.array([GLANZ.get(m.name, 0) for m in me.materials])[mx])): me.attributes.new(k, 'INT', 'FACE').data.foreach_set('value', np.asarray(w_, np.int32))
    me.attributes.new('farbe', 'FLOAT_VECTOR', 'FACE').data.foreach_set('vector', farbe[mx].astype(np.float32).ravel())
    # Holz: Faser entlang der längsten Seite, versetzt je Bauteil
    lang = 0 if 'Parkett' in n else 1 if n == 'Stufe_' else int(np.argmax(b-a)); vs = random.uniform(0, 2); L = len(me.loops); hu = np.empty((L, 2), np.float32); vi = np.empty(L, int); me.loops.foreach_get('vertex_index', vi)
    for p in me.polygons:
        ax = int(np.argmax(np.abs(no[p.index]))); r_ = [k for k in range(3) if k != ax]; u_ = lang if lang in r_ else r_[0]; w_ = [k for k in r_ if k != u_][0]
        for l in p.loop_indices: hu[l] = v[vi[l]][u_]+vs, v[vi[l]][w_]+vs*.7
    [me.uv_layers.remove(u) for u in list(me.uv_layers)]; me.attributes.new('huv', 'FLOAT2', 'CORNER').data.foreach_set('vector', hu.ravel())
    neu = bpy.data.objects.new(n, me); gruppen[ZONE(t)].append(neu)
for o in [o for o in sc.objects if o.type in ('MESH', 'EMPTY')]: bpy.data.objects.remove(o)
def verdeckt(me):
    """Flächen, die ganz an anderen anliegen, fallen weg."""
    baum_ = BVHTree.FromPolygons([v.co for v in me.vertices], [p.vertices for p in me.polygons]); weg = []
    R = [Vector((math.cos(a)*math.sin(e), math.sin(a)*math.sin(e), math.cos(e))) for e, k in ((.1, 1), (.7, 5), (1.2, 7)) for a in [6.283*i/k+.3 for i in range(k)]]
    for p in me.polygons:
        q = p.normal.to_track_quat('Z', 'X').to_matrix(); ecken = [me.vertices[i].co for i in p.vertices]; frei = False
        for s_ in [p.center]+[p.center.lerp(e, f) for e in ecken for f in ((.55, .96) if p.area > .02 else (.8,))]:
            for r_ in R:
                h_ = baum_.ray_cast(s_+p.normal*.0008, q @ r_)
                if h_[0] is None or h_[3] > .045: frei = True; break
            if frei: break
        if not frei: weg.append(p.index)
    return weg
import bmesh
Z = {}
for z, l in gruppen.items():
    for o in l: sc.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in l]; bpy.context.view_layer.objects.active = l[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = z; me = o.data; vorher = len(me.polygons)
    weg = verdeckt(me); bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in weg if me.attributes['raum'].data[i].value >= 0], context='FACES'); bm.to_mesh(me); bm.free()
    ka = me.uv_layers.new(name='karte'); me.uv_layers.active = ka; ka.active_render = True; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.0, area_weight=0, scale_to_bounds=False)
    bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=2.2/breite, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); Z[z] = o
    print(z, vorher, '->', len(me.polygons), 'Flächen', flush=True)
# ---- Netz schreiben ----
def netz(o):
    me = o.data; me.calc_loop_triangles(); T = len(me.loop_triangles); tl = np.empty(T*3, int); me.loop_triangles.foreach_get('loops', tl); tp = np.empty(T, int); me.loop_triangles.foreach_get('polygon_index', tp)
    L = len(me.loops); vi = np.empty(L, int); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    nn = np.empty(L*3, np.float32); me.corner_normals.foreach_get('vector', nn); nn = nn.reshape(-1, 3); uv = np.empty(L*2, np.float32); me.uv_layers['karte'].data.foreach_get('uv', uv); hu = np.empty(L*2, np.float32); me.attributes['huv'].data.foreach_get('vector', hu)
    F = {}
    for k in ('teil', 'raum', 'lampe', 'holz', 'glanz'): F[k] = np.empty(len(me.polygons), np.int32); me.attributes[k].data.foreach_get('value', F[k])
    fa = np.empty(len(me.polygons)*3, np.float32); me.attributes['farbe'].data.foreach_get('vector', fa); fa = fa.reshape(-1, 3); f = np.repeat(tp, 3)
    r_ = np.zeros(T*3, np.dtype([('p', '<i2', 4), ('n', 'i1', 4), ('uv', '<u2', 2), ('h', '<i2', 2), ('f', 'u1', 4), ('i', 'u1', 4)]))
    r_['p'][:, :3] = np.round(co[vi[tl]]*2000); r_['n'][:, :3] = np.round(nn[tl]*127); r_['uv'] = np.round(np.clip(uv.reshape(-1, 2)[tl], 0, 1)*65535); r_['h'] = np.round(hu.reshape(-1, 2)[tl]*1000)
    r_['f'][:, :3] = np.round(np.sqrt(np.clip(fa[f], 0, 1))*255); r_['i'] = np.stack([F['raum'][f], F['lampe'][f], F['holz'][f], F['glanz'][f]], 1)
    u_, inv = np.unique(r_, return_inverse=True); inv = inv.ravel().astype(np.uint32); idx, bereiche = [], {}
    for t in sorted(set(F['teil'])):
        w_ = inv.reshape(-1, 3)[F['teil'][tp] == t].ravel(); bereiche[TEILE[t]] = [sum(map(len, idx)), len(w_)]; idx.append(w_)
    return u_.tobytes(), np.concatenate(idx).astype('<u4').tobytes(), bereiche, len(u_)
blob, kopf = b'', {'zonen': {}, 'fenster': FENSTER, 'skala': {}}
for z, o in Z.items():
    v_, i_, b_, n_ = netz(o); kopf['zonen'][z] = {'v': [len(blob), n_], 'i': [len(blob)+len(v_), len(i_)//4], 'teile': b_}; blob += v_+i_; print(z, n_, 'Ecken', len(i_)//12, 'Dreiecke')
open(ziel+'/haus.bin.gz', 'wb').write(gzip.compress(blob, 9)); json.dump(kopf, open(ziel+'/haus.json', 'w')); print('Netz', len(blob)//1024, 'KB,', os.path.getsize(ziel+'/haus.bin.gz')//1024, 'KB gepackt', flush=True)
if NUR == 'netz': sys.exit()
# ---- Lichtkarten ----
def lichtnr(o):
    n = name(o); x, _, zz = o.location
    if n == 'Birne': return (6 if x < 5.2 else 8) if zz > 2.8 else (2 if x < 5.2 else 3)
    return {'Decke Wohnen': 1, 'Decke Küche': 3, 'Küchenlicht': 4, 'Decke Schlafen': 5, 'Decke Büro': 7, 'Decke Flur': 11, 'Decke Bad': 11}.get(n, 9)
LAMPE = [(o, o.data.energy, lichtnr(o)) for o in sc.objects if o.type == 'LIGHT']
for o, _, _ in LAMPE: o.data.color = (1, 1, 1)
for m in bpy.data.materials:   # Leuchtkörper strahlen nicht selbst, das übernehmen die Birnen
    for n in m.node_tree.nodes if m.node_tree else ():
        if n.type == 'EMISSION' and m.name not in urspr: n.inputs[1].default_value = 0
for m in bpy.data.materials:
    if any(k in m.name for k in ('Schirm',)):
        # Schirme lassen Schattenstrahlen gedämpft durch: ruhiges Licht statt Sprenkel
        nt = m.node_tree; nt.nodes.clear(); o_ = nd(nt, 'ShaderNodeOutputMaterial'); t_ = nd(nt, 'ShaderNodeBsdfTransparent'); t_.inputs[0].default_value = (.7, .7, .7, 1); d_ = nd(nt, 'ShaderNodeBsdfDiffuse'); d_.inputs[0].default_value = (.7, .7, .7, 1); w_ = nd(nt, 'ShaderNodeLightPath'); x_ = nd(nt, 'ShaderNodeMixShader')
        nt.links.new(w_.outputs['Is Shadow Ray'], x_.inputs[0]); nt.links.new(d_.outputs[0], x_.inputs[1]); nt.links.new(t_.outputs[0], x_.inputs[2]); nt.links.new(x_.outputs[0], o_.inputs[0])
L = bpy.data.lights.new('Sonne', 'SUN'); L.angle = .035; sonne = bpy.data.objects.new('Sonne', L); sc.collection.objects.link(sonne); sonne.rotation_euler = (Vector((4, 3, 0))-Vector((-5, -10, 9.5))).to_track_quat('-Z', 'Y').to_euler()
welt((1, 1, 1), 0, 'grund'); HG = next(n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND')
r = sc.render; r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = False; c.max_bounces = 5; c.diffuse_bounces = 4; c.glossy_bounces = 0; c.sample_clamp_indirect = 1.2; c.caustics_reflective = c.caustics_refractive = False; c.use_light_tree = True
r.bake.use_pass_direct = r.bake.use_pass_indirect = True; r.bake.use_pass_color = False; r.bake.margin = 0; r.bake.use_clear = True; r.use_persistent_data = False
img = bpy.data.images.new('Karte', breite, breite, float_buffer=True, alpha=True); img.colorspace_settings.name = 'Non-Color'
for m in bpy.data.materials:
    if m.node_tree: k = nd(m.node_tree, 'ShaderNodeTexImage'); k.image = img; m.node_tree.nodes.active = k
def flaechenmaske(o, wahl):
    m_ = np.zeros((breite, breite), np.uint8); uv = o.data.uv_layers['karte'].data
    for p in o.data.polygons:
        if wahl(p.index): cv2.fillPoly(m_, [np.round(np.array([uv[l].uv[:] for l in p.loop_indices])*breite*16).astype(np.int32)], 255, shift=4)
    return cv2.dilate(m_, np.ones((3, 3), np.uint8)) > 0
def brenne(z, lampen=(), sonne_=0, himmel_=0, weg=()):
    for n, o in Z.items(): o.hide_render = n in weg; o.select_set(n == z)
    bpy.context.view_layer.objects.active = Z[z]; HG.inputs[1].default_value = himmel_; sonne.data.energy = sonne_
    for o, w_, k in LAMPE: o.data.energy = w_ if k in lampen else 0; o.hide_render = k not in lampen
    sonne.hide_render = not sonne_; t0 = time.time(); bpy.ops.object.bake(type='DIFFUSE'); a = np.empty(breite*breite*4, np.float32); img.pixels.foreach_get(a); a = a.reshape(breite, breite, 4); print('ZEIT', z, lampen, sonne_, himmel_, round(time.time()-t0, 1), flush=True)
    return a[..., :3] @ np.array([.2126, .7152, .0722], np.float32), a[..., 3]
def glaette(a, al):
    """Rauschen dämpfen, nur innerhalb der belegten Pixel, danach Ränder füllen."""
    g_ = (al > .5).astype(np.float32); w_ = np.sqrt(np.maximum(a, 0)); s_ = np.percentile(w_[g_ > 0], 99.7)+1e-6; w_ = np.minimum(w_/s_, 1.0)
    for d, si in ((5, .10), (5, .05)): w_ = np.where(g_ > 0, cv2.bilateralFilter(np.where(g_ > 0, w_, -3).astype(np.float32), d, si, 1.6), 0)
    f_ = g_.copy()
    for _ in range(4):
        n_ = cv2.blur(f_, (3, 3)); v_ = cv2.blur(w_*f_, (3, 3)); neu = (f_ == 0) & (n_ > 1e-4); w_ = np.where(neu, v_/np.maximum(n_, 1e-6), w_); f_ = np.where(neu, 1, f_)
    w_ = np.where(f_ > 0, w_, w_[g_ > 0].mean()); return w_, float(s_)
def speichere(z, k, a, al):
    np.savez(f'{ziel}/roh-{z}-{k}.npz', a=a.astype(np.float32), al=al > .5); w_, s_ = glaette(a, al); cv2.imwrite(f'{ziel}/{z}-{k}.webp', cv2.cvtColor(np.clip(np.round(w_*255), 0, 255).astype(np.uint8), cv2.COLOR_GRAY2BGR), [cv2.IMWRITE_WEBP_QUALITY, 86]); kopf['skala'].setdefault(z, [0]*6)[k] = round(s_*s_, 4)
LAGE = {'eg': [(1,), (2,), (3,), (4, 9)], 'og': [(5,), (6,), (7,), (8, 9, 11)], 'aussen': [(9,), (1, 2), (3, 4), (5, 6, 7, 8, 11)]}
for z in ('eg', 'og', 'aussen') if NUR == 'alles' else (NUR,):
    speichere(z, 0, *brenne(z, sonne_=4.2))
    h_, al = brenne(z, himmel_=1)
    if z != 'aussen':
        off, _ = brenne(z, himmel_=1, weg=('aussen',) if z == 'og' else ('aussen', 'og')); att = Z[z].data.attributes['raum'].data; h_ = np.where(flaechenmaske(Z[z], lambda i: att[i].value > 0), off, h_)
    speichere(z, 1, h_, al)
    for k, g_ in enumerate(LAGE[z]): speichere(z, 2+k, *brenne(z, lampen=g_))
json.dump(kopf, open(ziel+'/haus.json', 'w'))
