"""Holzbilder für den Browser (2.4 x 2.4 m, gespiegelt aneinandergesetzt): holz.py <ziel>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bausteine import *
import numpy as np, cv2
sc.render.engine = 'CYCLES'; sc.cycles.samples = 4; sc.cycles.device = 'CPU'; b_ = sc.render.bake; b_.use_pass_direct = b_.use_pass_indirect = False; b_.use_pass_color = True
for n, stab, hell in (('parkett', .16, 1.15), ('eiche', .09, 1.1)):
    m = holz(n, stab=stab, hell=hell); bpy.ops.mesh.primitive_plane_add(size=2.4); o = bpy.context.object; o.data.materials.append(m); im = bpy.data.images.new(n, 1024, 1024, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    k = nd(m.node_tree, 'ShaderNodeTexImage'); k.image = im; m.node_tree.nodes.active = k; bpy.ops.object.bake(type='DIFFUSE'); a = np.empty(1024*1024*4, np.float32); im.pixels.foreach_get(a); a = a.reshape(1024, 1024, 4)[..., 2::-1]
    cv2.imwrite(f'{sys.argv[1]}/{n}.webp', np.clip(np.sqrt(np.clip(a, 0, 1))*255, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80]); bpy.data.objects.remove(o)
