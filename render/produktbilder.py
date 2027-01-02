"""Macht aus den PNG von produkte.py die Bilder der Website: gross 1080 x 720 und klein 540 x 360. Aufruf: python3 produktbilder.py <ordner mit png> <website/bilder/produkte>"""
import sys, os, glob
from PIL import Image
q, z = sys.argv[1:3]; os.makedirs(z, exist_ok=True)
for p in sorted(glob.glob(f'{q}/[!_]*.png')):
    n = os.path.basename(p)[:-4]; n = {'kamera': 'kam'}.get(n, n); b = Image.open(p).convert('RGB')
    b.resize((1080, 720), Image.LANCZOS).save(f'{z}/{n}.webp', quality=82, method=6); b.resize((540, 360), Image.LANCZOS).save(f'{z}/{n}-klein.webp', quality=80, method=6)
