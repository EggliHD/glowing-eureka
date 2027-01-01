"""Entrauscht die rohen Lichtkarten (roh-*.npz aus modell.py) und schreibt sie für die Website.
Aufruf: glaetten.py <ordner mit roh-*.npz und haus.json> <website/bilder/haus3d>   (braucht pyoidn, numpy, opencv)"""
import sys, json, glob, os, gzip
import numpy as np, cv2, pyoidn
Q, Z = sys.argv[1:3]; kopf = json.load(open(Q+'/haus.json')); alt = Z+'/haus.json'; kopf['skala'] = json.load(open(alt))['skala'] if os.path.exists(alt) else {}   # nur eine Zone neu gerechnet: die anderen behalten ihre Werte
for p in sorted(glob.glob(Q+'/roh-*.npz')):
    z, k = os.path.basename(p)[4:-4].split('-'); d = np.load(p); a, g = d['a'], d['al']; innen = cv2.erode(g.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0   # Randpixel der Flächen liegen halb im Leeren: weglassen und von innen füllen
    nah = cv2.dilate(innen.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0; g = np.where(nah, innen, g); f = g.astype(np.float32)
    def fuelle(w, f, n):
        for _ in range(n):
            m = cv2.blur(f, (3, 3)); v = cv2.blur(w*f, (3, 3)); neu = (f == 0) & (m > 1e-4); w = np.where(neu, v/np.maximum(m, 1e-6), w); f = np.where(neu, 1, f).astype(np.float32)
        return w.astype(np.float32), f
    s = float(np.percentile(a[g], 99.8))+1e-6; w = np.minimum(a/s, 1.5)
    m = cv2.medianBlur(w.astype(np.float32), 5); w = np.where(w > m*4+.05, m, w)      # einzelne Funken weg
    if z == 'aussen' and k == '1': w = np.maximum(w, .2)   # Laub und Giebel nie ganz schwarz
    w, _ = fuelle(w, f, 6); r = pyoidn.denoise(np.ascontiguousarray(np.repeat(w[..., None], 3, 2).astype(np.float32)), hdr=True)[..., 0]
    r, f2 = fuelle(np.where(g, r, 0), f, 6); r = np.sqrt(np.clip(r, 0, 1)); r = np.where(f2 > 0, r, 0)
    n = r.shape[0]; ziel = n
    if z == 'aussen' and int(k) > 2: ziel = n//2
    if ziel != n: r = cv2.resize(r, (ziel, ziel), interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{Z}/{z}-{k}.webp', cv2.cvtColor(np.round(r*255).astype(np.uint8), cv2.COLOR_GRAY2BGR), [cv2.IMWRITE_WEBP_QUALITY, 82]); kopf['skala'].setdefault(z, [0]*6)[int(k)] = round(s, 4)
# Wandstücke stossen aneinander: die Flächen dazwischen sieht man nur als dunkle Haarlinien, also weg damit
B = bytearray(gzip.decompress(open(Q+'/haus.bin.gz', 'rb').read())); weg = 0
for z, m in kopf['zonen'].items():
    v0, nv = m['v']; P = np.frombuffer(bytes(B[v0:v0+nv*28]), np.uint8).reshape(nv, 28); X = P[:, :6].copy().view('<i2').reshape(nv, 3)/2000; Nn = P[:, 8:11].copy().view(np.int8).reshape(nv, 3)
    for t, (von, zahl) in m['teile'].items():
        if '_' not in t: continue
        o = m['i'][0]+von*4; I = np.frombuffer(bytes(B[o:o+zahl*4]), '<u4').reshape(-1, 3); T = X[I]; n = Nn[I[:, 0]]; ax = np.abs(n).argmax(1); vz = np.sign(n[np.arange(len(n)), ax]); c = T.mean(1); behalte = np.ones(len(I), bool); I0 = I.min(1)
        for i in range(len(I)):
            k = ax[i]; q = [j for j in range(3) if j != k]
            for j in np.flatnonzero((ax == k) & (vz == -vz[i]) & (np.abs(T[:, 0, k]-T[i, 0, k]) < .003)):
                e_ = T[(ax == k) & (vz == vz[j]) & (I0 == I0[j])][:, :, q].reshape(-1, 2); lo, hi = e_.min(0)-.002, e_.max(0)+.002   # Rechteck der Gegenseite
                if (T[i][:, q] >= lo).all() and (T[i][:, q] <= hi).all(): behalte[i] = False; break
        J = I[behalte]; weg += len(I)-len(J); B[o:o+J.size*4] = J.astype('<u4').tobytes(); m['teile'][t] = [von, int(J.size)]
print(weg, 'innere Dreiecke entfernt'); open(Z+'/haus.bin.gz', 'wb').write(gzip.compress(bytes(B), 9))
json.dump(kopf, open(Z+'/haus.json', 'w'), separators=(',', ':'))
