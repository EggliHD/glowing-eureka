"""Wandelt die Blender-PNG in WebP für die Website um. Aufruf: bilder.py <fahrt> <licht> <dreh> <website/bilder>"""
import sys, os, glob, shutil
import numpy as np
from PIL import Image
F, L, D, Z = sys.argv[1:5]
def ab(im, pfad, q, breite=None):
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    if breite and im.width != breite: im = im.resize((breite, round(im.height*breite/im.width)), Image.LANCZOS)
    im.save(pfad, 'WEBP', quality=q, alpha_quality=85, method=5)
for f in sorted(glob.glob(F+'/[0-9]*.png')):
    im = Image.open(f); n = os.path.basename(f)[:3]; ab(im, f'{Z}/haus/g/{n}.webp', 80); ab(im, f'{Z}/haus/m/{n}.webp', 74, 1000)
if os.path.exists(F+'/anker.json'): shutil.copy(F+'/anker.json', Z+'/haus/anker.json')
if os.path.exists(L+'/aus.png'):
    aus = Image.open(L+'/aus.png'); A = np.asarray(aus).astype(int); ab(aus, f'{Z}/haus/licht-aus.webp', 86)
    for g in ('wohnen', 'kueche', 'schlafen', 'buero', 'aussen'):   # nur das zusätzliche Licht, wird im Browser addiert
        if os.path.exists(f'{L}/{g}.png'): G = np.asarray(Image.open(f'{L}/{g}.png')).astype(int); d = np.clip(G-A-1, 0, 255); d[..., 3] = A[..., 3]; ab(Image.fromarray(d.astype('uint8'), 'RGBA'), f'{Z}/haus/licht-{g}.webp', 80)
for f in sorted(glob.glob(D+'/[0-9]*.png')): ab(Image.open(f), f'{Z}/dreh/{os.path.basename(f)[:3]}.webp', 74)
