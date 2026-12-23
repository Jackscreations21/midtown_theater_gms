"""Wrong Way, Act One sets: packs the CC0 models and textures it uses (assets/wrong-way/CREDITS.md) small.
  python -I tools/wrong-way-models.py <folder of downloads> <repository root>
A model (glTF 2.0 + .bin) becomes one <name>.wwm: 'WWM1', a uint32 header length, a JSON header { groups: [{ mat, v, i, vo, io }] } padded to 4,
then per group int16 positions (x4, scaled), int8 normals (x4), uint16 uvs (x2, scaled) and uint16/uint32 indices. No loader library is needed.
Images are shrunk to JPEGs. The downloads are read as data only."""
import json, os, struct, sys
sys.path.append(os.path.join(os.environ.get('APPDATA', ''), 'Python', 'Python%d%d' % sys.version_info[:2], 'site-packages'))   # (-I hides the user's own packages: numpy and Pillow live there)
import numpy as np
from PIL import Image
SRC, ROOT = sys.argv[1], sys.argv[2]
OUT = os.path.join(ROOT, 'assets', 'wrong-way')
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def trs(n):
    if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
    x, y, z, w = n.get('rotation', [0, 0, 0, 1]); s = n.get('scale', [1, 1, 1]); t = n.get('translation', [0, 0, 0])
    R = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
    M = np.eye(4); M[:3, :3] = R * np.array(s); M[:3, 3] = t; return M

def model(folder, name, mats=None):
    g = json.load(open(os.path.join(folder, name + '.gltf'), encoding='utf8'))
    bins = [open(os.path.join(folder, b['uri']), 'rb').read() for b in g['buffers']]
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; dt = np.dtype(CT[a['componentType']]); n = NC[a['type']]
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', 0) or dt.itemsize * n
        raw = np.frombuffer(bins[v['buffer']], np.uint8, count=st * (a['count'] - 1) + dt.itemsize * n, offset=off)
        idx = np.arange(a['count'])[:, None] * st + np.arange(dt.itemsize * n)[None]
        return raw[idx].copy().view(dt).reshape(a['count'], n)
    groups = {}
    def walk(i, M):
        n = g['nodes'][i]; M = M @ trs(n)
        if 'mesh' in n:
            for p in g['meshes'][n['mesh']]['primitives']:
                P = acc(p['attributes']['POSITION']).astype(float); N = acc(p['attributes']['NORMAL']).astype(float); U = acc(p['attributes']['TEXCOORD_0']).astype(float)
                I = acc(p['indices']).ravel().astype(np.uint32)
                P = P @ M[:3, :3].T + M[:3, 3]; N = N @ np.linalg.inv(M[:3, :3]); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
                m = g['materials'][p['material']]['name'] if 'material' in p else 'none'
                L = groups.setdefault(m, [[], [], [], [], 0]); L[0].append(P); L[1].append(N); L[2].append(U); L[3].append(I + L[4]); L[4] += len(P)
        for c in n.get('children', []): walk(c, M)
    for r in g['scenes'][g.get('scene', 0)]['nodes']: walk(r, np.eye(4))
    allP = np.concatenate([np.concatenate(L[0]) for L in groups.values()]); lo, hi = allP.min(0), allP.max(0)
    sc = float(np.abs(allP).max()) or 1; blob, hd = b'', []
    def put(a):
        nonlocal blob
        while len(blob) % 4: blob += b'\0'
        o = len(blob); blob += a.tobytes(); return o
    tris = 0
    for m, L in groups.items():
        P, N, U, I = (np.concatenate(L[k]) for k in range(4)); um = float(max(1, np.abs(U).max()))
        big = len(P) > 65535; tris += len(I) // 3
        h = {'mat': m, 'v': len(P), 'i': len(I), 'big': big, 'us': um}
        h['po'] = put(np.concatenate([np.round(P / sc * 32767), np.zeros((len(P), 1))], 1).astype(np.int16)); h['no'] = put(np.concatenate([np.round(N * 127), np.zeros((len(N), 1))], 1).astype(np.int8))
        h['uo'] = put(np.round(U / um * 32767).astype(np.int16)); h['io'] = put(I.astype(np.uint32 if big else np.uint16)); hd.append(h)
    head = json.dumps({'name': name, 'scale': sc, 'lo': [round(v, 4) for v in lo.tolist()], 'hi': [round(v, 4) for v in hi.tolist()], 'tris': tris, 'groups': hd}).encode(); head += b' ' * (-len(head) % 4)
    os.makedirs(os.path.join(OUT, 'models'), exist_ok=True)
    open(os.path.join(OUT, 'models', name + '.wwm'), 'wb').write(b'WWM1' + struct.pack('<I', len(head)) + head + blob)
    print(name, 'tris', tris, 'size', np.round(hi - lo, 3).tolist(), 'lo', np.round(lo, 2).tolist(), 'groups', [(h['mat'], h['i'] // 3) for h in hd], os.path.getsize(os.path.join(OUT, 'models', name + '.wwm')))
    for i, im in enumerate(g.get('images', [])):
        k = im['uri']; q = k.lower()
        kind = 'diff' if '_diff' in q else 'nor' if '_nor' in q else 'arm' if '_arm' in q or '_rough' in q or '_metal' in q else None
        if kind is None: print('  skipped', k); continue
        shrink(os.path.join(folder, k), os.path.join(OUT, 'models', os.path.basename(k).rsplit('.', 1)[0].replace('_1k', '') + '.jpg'), 512 if kind == 'diff' else 256)

def shrink(a, b, px, q=84):
    im = Image.open(a).convert('RGB'); im.thumbnail((px, px), Image.LANCZOS); im.save(b, quality=q, optimize=True)

for n in sorted(os.listdir(os.path.join(SRC, 'models'))): model(os.path.join(SRC, 'models', n), n)
for n in ('Television_01', 'CashRegister_01'): model(os.path.join(ROOT, 'assets', 'understudy', 'models', n), n)
os.makedirs(os.path.join(OUT, 'textures'), exist_ok=True)
for n in sorted(os.listdir(os.path.join(SRC, 'tex'))):
    for f in os.listdir(os.path.join(SRC, 'tex', n)):
        shrink(os.path.join(SRC, 'tex', n, f), os.path.join(OUT, 'textures', n + ('_diff' if '_diff' in f else '_nor') + '.jpg'), 1024 if '_diff' in f else 512, 82)
tot = sum(os.path.getsize(os.path.join(d, f)) for s in ('models', 'textures') for d, _, fs in os.walk(os.path.join(OUT, s)) for f in fs); print('kept MB', round(tot / 1e6, 2))
