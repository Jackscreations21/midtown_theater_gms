"""Cut assets/city/people/people-clips.glb out of Quaternius's Universal Animation Library 1 + 2 (Standard, CC0).

  python -E -P tools/city-people-clips.py <UAL1_Standard.glb> <UAL2_Standard.glb> <out.glb>

Keeps the library skeleton's nodes (no meshes, no skin) and only the clips the city's people use (CLIPS below), with
every joint's rotation channel and the pelvis's translation; the other translation and all scale channels are dropped
(the bodies keep their own bone lengths). Keys are left as authored (30 fps, LINEAR), stored as float32 (times) and
normalised int16 quaternions (KHR_mesh_quantization's rule for animation samplers is part of core glTF 2.0:
rotation outputs may be SHORT normalised).
Pure Python + numpy. Inputs are downloaded data: run with -E -P from outside their folder.
"""
import json, struct, sys
import numpy as np

CLIPS = {
    0: ['Idle_Loop', 'Idle_Talking_Loop', 'Walk_Loop', 'Walk_Formal_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop',
        'Sitting_Enter', 'Sitting_Idle_Loop', 'Sitting_Talking_Loop', 'Sitting_Exit', 'Driving_Loop', 'Push_Loop',
        'Interact', 'PickUp_Table', 'Crouch_Idle_Loop', 'Dance_Loop'],
    1: ['Idle_TalkingPhone_Loop', 'Idle_FoldArms_Loop', 'Walk_Carry_Loop', 'Consume', 'Yes', 'Idle_No_Loop',
        'Idle_Rail_Loop'],
}
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def load(path):
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    binc = b[20 + n + 8:]

    def acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
        dt = CT[a['componentType']]; k = NC[a['type']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        arr = np.frombuffer(binc, dt, a['count'] * k, off).reshape(a['count'], k)
        if a.get('normalized'):
            arr = arr.astype(np.float32) / np.iinfo(dt).max
        return arr.astype(np.float32)
    return j, acc


def main():
    src = [load(sys.argv[1]), load(sys.argv[2])]
    out = sys.argv[3]
    j0 = src[0][0]
    # the skeleton: every node of the first file that is not a mesh holder
    names = [n['name'] for n in j0['nodes']]
    keep_nodes = [i for i, n in enumerate(j0['nodes']) if 'mesh' not in n and 'skin' not in n]
    remap = {o: i for i, o in enumerate(keep_nodes)}
    nodes = []
    for o in keep_nodes:
        n = {k: v for k, v in j0['nodes'][o].items() if k in ('name', 'translation', 'rotation', 'scale', 'children')}
        if 'children' in n:
            n['children'] = [remap[c] for c in n['children'] if c in remap]
            if not n['children']:
                del n['children']
        nodes.append(n)
    roots = [remap[i] for i in j0['scenes'][0]['nodes'] if i in remap]

    blob = bytearray(); views = []; accs = []; anims = []

    def add(arr, comp, typ, norm=False, minmax=False):
        while len(blob) % 4:
            blob.append(0)
        raw = arr.tobytes()
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(raw)})
        blob.extend(raw)
        a = {'bufferView': len(views) - 1, 'componentType': comp, 'count': int(arr.shape[0]), 'type': typ}
        if norm:
            a['normalized'] = True
        if minmax:
            a['min'] = [float(arr.min())]; a['max'] = [float(arr.max())]
        accs.append(a)
        return len(accs) - 1

    stats = []
    for si, (j, acc) in enumerate(src):
        jnames = [n['name'] for n in j['nodes']]
        for an in j['animations']:
            if an['name'] not in CLIPS[si]:
                continue
            chans = []; samps = []; tcache = {}
            for ch in an['channels']:
                path = ch['target']['path']; node = jnames[ch['target']['node']]
                if node not in names or names.index(node) not in remap:
                    continue
                if path == 'scale' or (path == 'translation' and node != 'pelvis'):
                    continue
                sm = an['samplers'][ch['sampler']]
                t = acc(sm['input'])[:, 0]
                v = acc(sm['output'])
                tk = t.tobytes()
                if tk not in tcache:
                    tcache[tk] = add(t.astype(np.float32), 5126, 'SCALAR', minmax=True)
                if path == 'rotation':
                    v = v / np.linalg.norm(v, axis=1, keepdims=True)
                    q = np.round(v * 32767).astype(np.int16)
                    oi = add(q, 5122, 'VEC4', norm=True)
                else:
                    oi = add(v.astype(np.float32), 5126, 'VEC3')
                samps.append({'input': tcache[tk], 'output': oi, 'interpolation': sm.get('interpolation', 'LINEAR')})
                chans.append({'sampler': len(samps) - 1, 'target': {'node': remap[names.index(node)], 'path': path}})
            anims.append({'name': an['name'], 'channels': chans, 'samplers': samps})
            stats.append((an['name'], len(chans)))
    found = {a['name'] for a in anims}
    missing = [c for k in CLIPS for c in CLIPS[k] if c not in found]
    if missing:
        raise SystemExit('missing clips: %s' % missing)
    gj = {'asset': {'version': '2.0', 'generator': 'tools/city-people-clips.py'},
          'scene': 0, 'scenes': [{'nodes': roots}], 'nodes': nodes, 'animations': anims,
          'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}
    js = json.dumps(gj, separators=(',', ':')).encode()
    while len(js) % 4:
        js += b' '
    while len(blob) % 4:
        blob.append(0)
    total = 12 + 8 + len(js) + 8 + len(blob)
    with open(out, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(blob), 0x004E4942)); f.write(bytes(blob))
    for s in stats:
        print(*s)
    print('wrote', out, total, 'bytes', len(anims), 'clips')


main()
