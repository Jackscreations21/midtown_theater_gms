"""Shrink the Palace's seven Beetlejuice set models for Midtown (Carol Morsani Hall's Beetlejuice).

    python tools/beetlejuice-optimise.py <gms-theater/assets> assets/beetlejuice/models

(numpy and Pillow; run it without -I: numpy lives in the user's site-packages on this machine.)

THE SOURCE. Jack's own seven models for the Palace's Beetlejuice ("THE HOUSE", gms-theater, docs/superpowers/specs/
2026-08-12-his-sets-into-the-house-design.md): made by him with Meshy AI and exported from Blender, one mesh ("Mesh1.0"),
one material, one primitive each, 86-100k triangles, three PNGs each (a 4096 normal map, a 2048 base colour with the
light baked in, a 2048 metallic-roughness), normalised to a ~1.9-unit box: 16-32 MB a file, 190 MB together.

WHAT COMES OUT, per piece (one file each, one at a time so the memory stays small):

  * THE PALACE'S FIT, BAKED. Each piece is scaled exactly as the Palace's importer fits it (bjFitAndSeat / bjFitAndCentre,
    src/p5i.txt, with that game's constants): the attic and the roof to 13.4 m wide capped by the 9.2 m picture (less 0.3 m
    of air) and 10 m of depth, the roof and the exterior then THINNED to 0.28 of their depth (RULING CT), the three houses
    to fill the 13.6 m picture (RULING CB), the sign to 8.5 m wide. Uniform except the thinning, as the Palace has it.
  * THIS PAGE'S FRAME: metres, TURNED 180 degrees about y (x -> -x, z -> -z: the Palace's upstage was -z, Midtown's is +z),
    the piece's ANCHOR at the origin: the middle of its footprint across, its lowest point on y 0, and its DOWNSTAGE FACE
    on z 0 (the piece runs upstage, +z). The sign's anchor is its centre (it hangs; it is not seated).
  * THE TEXTURES REDUCED: the base colour to a 2048 JPEG (q 84), the normal map 4096 -> 1024 JPEG (q 90), the
    metallic-roughness map DROPPED (metallic 0, roughness 0.85: these are painted flats). The 4096 normal map was already
    shrunk to 2048 by the Palace at load; most of what a browser downloaded was thrown away.
  * THE GEOMETRY QUANTISED (KHR_mesh_quantization, which three.js's GLTFLoader reads): positions float32 metres, normals
    int8, uv uint16 (normalised; the file's uv are inside 0..1). Welded on identical (position, normal, uv). Indices
    uint32 (over 65,535 vertices) else uint16.
  * NOT SHARED between the three houses: the Palace measured them as the same shape to three decimals, but they are three
    separate Meshy runs (different vertices, different uv, different paint), so nothing is byte-identical to share.

The scene's extras carry the piece's measured box: {piece, size [w, h, d], anchor, fit, scale, thin}.
"""
import io, json, struct, sys, os
import numpy as np
from PIL import Image

# the Palace's own numbers (gms-theater src/p5h.txt BJ, BJ_THIN; src/p5i.txt BJ_FIT_AIR, BJ_SET_DEPTH, D.backWall, BJ_MODELS)
OP_W, OP_H, AIR, SET_DEPTH, BACK_WALL, HOUSE_UP, THIN = 13.6, 9.2, 0.30, 10.0, 17.0, 1.5, 0.28

PIECES = {   # out name: (source file, how the Palace fits it)
    'attic':            ('bj-attic.glb',            {'fit': 13.4}),
    'roof':             ('bj-roof.glb',             {'fit': 13.4, 'thin': THIN}),
    'house-maitland':   ('bj-house-maitland.glb',   {'fit': 13.6, 'fill': True, 'upstage': HOUSE_UP}),
    'house-deetz':      ('bj-house-deetz.glb',      {'fit': 13.6, 'fill': True, 'upstage': HOUSE_UP}),
    'house-beetlejuice':('bj-house-beetlejuice.glb',{'fit': 13.6, 'fill': True, 'upstage': HOUSE_UP}),
    # the exterior carries a PERSON in Jack's file: a girl standing by the porch, 4.2 m tall at this scale, a separate part
    # of the mesh (8,325 triangles). "The only thing it shouldn't have is the people": she is dropped (the box is in the
    # output frame: metres, x stage right +, z upstage from the face). The roof has a figure too, but it is fused into the
    # roof's own surface and cannot be cut out cleanly: it stays (docs/beetlejuice-production.md).
    'house-exterior':   ('bj-house-exterior.glb',   {'fit': 13.4, 'thin': THIN, 'drop': [[2.5, 0.0, 0.2, 4.4, 4.5, 0.8]]}),
    'sign':             ('bj-sign.glb',             {'fit': 8.5, 'centre': True}),
}


def read_glb(path):
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    return j, b, 20 + n + 8


def accessor(j, b, bo, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
    nc = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    o = bo + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    arr = np.frombuffer(b, dtype=dt, count=a['count'] * nc, offset=o)
    return arr.reshape(-1, nc) if nc > 1 else arr


def image(j, b, bo, tex):
    im = j['images'][j['textures'][tex]['source']]; bv = j['bufferViews'][im['bufferView']]
    o = bo + bv.get('byteOffset', 0)
    return Image.open(io.BytesIO(b[o:o + bv['byteLength']]))


def jpeg(img, size, q):
    img = img.convert('RGB')
    if img.size[0] != size: img = img.resize((size, size), Image.LANCZOS)
    out = io.BytesIO(); img.save(out, 'JPEG', quality=q, optimize=True, progressive=False); return out.getvalue()


def fit(P, f):
    """the Palace's bjFitAndSeat / bjFitAndCentre, on vertices in the Palace's frame (upstage -z)"""
    lo, hi = P.min(0), P.max(0); size = hi - lo; th = f.get('thin', 1.0)
    s = f['fit'] / size[0]
    if f.get('centre'):
        pass
    elif f.get('fill'):
        s = min(s, (BACK_WALL - AIR - f.get('upstage', 0)) / (size[2] * th))
    else:
        s = min(s, (OP_H - AIR) / size[1], SET_DEPTH / (size[2] * th))
    Q = P * s
    Q[:, 2] *= th
    return Q, s, th


def main(src, dst):
    os.makedirs(dst, exist_ok=True)
    only = sys.argv[3:] or list(PIECES)
    report = []
    for name in only:
        fn, f = PIECES[name]
        path = os.path.join(src, fn)
        j, b, bo = read_glb(path)
        assert len(j['meshes']) == 1 and len(j['meshes'][0]['primitives']) == 1, fn
        pr = j['meshes'][0]['primitives'][0]; at = pr['attributes']; mat = j['materials'][pr['material']]
        P = accessor(j, b, bo, at['POSITION']).astype(np.float64)
        N = accessor(j, b, bo, at['NORMAL']).astype(np.float64)
        U = accessor(j, b, bo, at['TEXCOORD_0']).astype(np.float64)
        I = accessor(j, b, bo, pr['indices']).astype(np.int64)
        P, s, th = fit(P, f)
        if th != 1.0:                                   # a z squash: normals by the inverse transpose
            N = N.copy(); N[:, 2] /= th; N /= np.linalg.norm(N, axis=1, keepdims=True).clip(1e-9)
        # turn 180 about y: the Palace's upstage -z -> Midtown's upstage +z
        P[:, 0] *= -1; P[:, 2] *= -1; N = N.copy(); N[:, 0] *= -1; N[:, 2] *= -1
        lo, hi = P.min(0), P.max(0)
        if f.get('centre'):
            anchor = 'centre'; off = -(lo + hi) / 2
        else:
            anchor = 'downstage face, footprint centre, on the deck'
            off = np.array([-(lo[0] + hi[0]) / 2, -lo[1], -lo[2]])
        P += off
        dropped = 0
        if f.get('drop'):                                   # whole separate parts of the mesh, by the box they sit in
            from scipy.sparse import coo_matrix
            from scipy.sparse.csgraph import connected_components
            _, wv = np.unique(np.round(P, 4), axis=0, return_inverse=True); wv = wv.reshape(-1); T = wv[I.reshape(-1, 3)]
            nvw = wv.max() + 1; r = np.concatenate([T[:, 0], T[:, 1], T[:, 2]]); c = np.concatenate([T[:, 1], T[:, 2], T[:, 0]])
            _, lab = connected_components(coo_matrix((np.ones(len(r)), (r, c)), shape=(nvw, nvw)), directed=False)
            tl = lab[T[:, 0]]; keep = np.ones(len(T), bool)
            for comp in np.unique(tl):
                m = tl == comp; V = P[I.reshape(-1, 3)[m].reshape(-1)]; cen = (V.min(0) + V.max(0)) / 2
                for bx in f['drop']:
                    if all(bx[k] <= cen[k] <= bx[k + 3] for k in range(3)) and m.sum() < len(T) / 4: keep &= ~m
            dropped = int((~keep).sum()); I = I.reshape(-1, 3)[keep].reshape(-1)
            used = np.unique(I); remap = np.full(len(P), -1); remap[used] = np.arange(len(used))
            P, N, U, I = P[used], N[used], U[used], remap[I]
            P[:, 1] -= P[:, 1].min(); P[:, 2] -= P[:, 2].min(); P[:, 0] -= (P[:, 0].min() + P[:, 0].max()) / 2
        lo, hi = P.min(0), P.max(0)
        # weld on identical quantised attributes
        Nq = np.clip(np.round(N * 127), -127, 127).astype(np.int8)
        assert U.min() > -1e-4 and U.max() < 1 + 1e-4, (fn, U.min(), U.max())
        Uq = np.clip(np.round(U * 65535), 0, 65535).astype(np.uint16)
        Pf = P.astype(np.float32)
        key = np.concatenate([Pf.view(np.uint32), Nq.astype(np.int32) & 0xff, Uq.astype(np.uint32)], axis=1)
        _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
        inv = inv.reshape(-1)
        Pf, Nq, Uq = Pf[first], Nq[first], Uq[first]
        I = inv[I]
        nv = len(Pf)
        # the textures
        base = jpeg(image(j, b, bo, mat['pbrMetallicRoughness']['baseColorTexture']['index']), 2048, 84)
        nrm = jpeg(image(j, b, bo, mat['normalTexture']['index']), 1024, 90) if 'normalTexture' in mat else None
        # write
        blob = bytearray(); views = []; accs = []

        def view(data, target=None, stride=None):
            while len(blob) % 4: blob.append(0)
            v = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)}
            if target: v['target'] = target
            if stride: v['byteStride'] = stride
            blob.extend(data); views.append(v); return len(views) - 1

        def acc(arr, ctype, typ, norm=False, minmax=False, target=34962, stride=None):
            a = {'bufferView': view(arr.tobytes(), target, stride), 'componentType': ctype, 'count': len(arr), 'type': typ}
            if norm: a['normalized'] = True
            if minmax: a['min'] = [float(x) for x in arr.min(0)]; a['max'] = [float(x) for x in arr.max(0)]
            accs.append(a); return len(accs) - 1

        n4 = np.zeros((nv, 4), np.int8); n4[:, :3] = Nq               # int8 VEC3 needs a 4-byte stride
        attrs = {'POSITION': acc(Pf, 5126, 'VEC3', minmax=True),
                 'NORMAL': acc(n4, 5120, 'VEC3', norm=True, stride=4),
                 'TEXCOORD_0': acc(Uq, 5123, 'VEC2', norm=True)}
        accs[attrs['NORMAL']]['count'] = nv
        idx = I.astype(np.uint16 if nv < 65536 else np.uint32)
        ia = acc(idx.reshape(-1), 5123 if nv < 65536 else 5125, 'SCALAR', target=34963)
        images = [{'mimeType': 'image/jpeg', 'bufferView': view(base), 'name': 'base'}]
        m = {'name': name, 'doubleSided': True,
             'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0.0, 'roughnessFactor': 0.85}}
        if nrm:
            images.append({'mimeType': 'image/jpeg', 'bufferView': view(nrm), 'name': 'normal'})
            m['normalTexture'] = {'index': 1}
        size = [round(float(x), 3) for x in (hi - lo)]
        extras = {'piece': name, 'size': size, 'anchor': anchor, 'scale': round(s, 5), 'thin': th,
                  'fit': {k: v for k, v in f.items()}, 'droppedTriangles': dropped, 'source': fn, 'triangles': int(len(I) // 3), 'vertices': int(nv)}
        out = {'asset': {'version': '2.0', 'generator': 'tools/beetlejuice-optimise.py (from Jack\'s Meshy/Blender models)'},
               'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
               'scene': 0, 'scenes': [{'nodes': [0], 'extras': extras}],
               'nodes': [{'name': name, 'mesh': 0}],
               'meshes': [{'name': name, 'primitives': [{'attributes': attrs, 'indices': ia, 'material': 0}]}],
               'materials': [m],
               'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
               'textures': [{'sampler': 0, 'source': k} for k in range(len(images))],
               'images': images, 'accessors': accs, 'bufferViews': views}
        while len(blob) % 4: blob.append(0)
        out['buffers'] = [{'byteLength': len(blob)}]
        js = json.dumps(out, separators=(',', ':')).encode()
        while len(js) % 4: js += b' '
        total = 12 + 8 + len(js) + 8 + len(blob)
        op = os.path.join(dst, name + '.glb')
        with open(op, 'wb') as fo:
            fo.write(struct.pack('<4sII', b'glTF', 2, total))
            fo.write(struct.pack('<I4s', len(js), b'JSON')); fo.write(js)
            fo.write(struct.pack('<I4s', len(blob), b'BIN\x00')); fo.write(blob)
        r = {'piece': name, 'source': fn, 'sourceBytes': os.path.getsize(path), 'bytes': total, 'size': size,
             'anchor': anchor, 'scale': round(s, 5), 'thin': th, 'triangles': int(len(I) // 3), 'vertices': int(nv),
             'sourceVertices': int(accessor(j, b, bo, at['POSITION']).shape[0]), 'droppedTriangles': dropped, 'base': len(base), 'normal': len(nrm or b'')}
        report.append(r)
        print(json.dumps(r))
        del j, b, P, N, U, I
    return report


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
