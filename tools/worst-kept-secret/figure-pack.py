"""THE WORST-KEPT SECRET: a Rocketbox figure's geometry (figure-convert.html) + its pictures, shrunk → assets/worst-kept-secret/people/<id>.glb

  python tools/worst-kept-secret/figure-pack.py <raw avatars dir> <geo dir> [id ...]      (GLTFPACK=<gltfpack's cli.js>: thinned first, to `keep` of its triangles)

figures.json beside this file: id → { avatar, folder, looks: { look: [rule ...] }, head: [rule ...], hair: [rule ...] }. A rule repaints part of a picture:
{ hue: [lo, hi] | null, sat: [lo, hi], val: [lo, hi], box: [u0, v0, u1, v1] | [box ...], not: [box ...], to: '#rrggbb', gain, gamma, flat } keeps the cloth's own
light and shade and changes its colour; { erase: [box ...] } takes away printed words and badges. A figure's first look is in the GLB; each further look is <id>-<look>.jpg beside it."""
import glob, io, json, os, struct, subprocess, sys
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); OUT = os.path.join(ROOT, 'assets', 'worst-kept-secret', 'people')


def pic(d, kind):
    f = [q for q in glob.glob(os.path.join(d, f'*_{kind}.tga')) if 'glasses' not in q]; return Image.open(f[0]) if f else None


def enc(im, fmt='JPEG', q=86):
    b = io.BytesIO(); im.save(b, fmt, quality=q, **({'optimize': True} if fmt == 'JPEG' else {})); return b.getvalue()


def soft(x, lo, hi, w=0.03):
    return np.clip((x - lo) / w + 1, 0, 1) * np.clip((hi - x) / w + 1, 0, 1)


def recolour(im, rules):
    a = np.asarray(im.convert('RGB')); h = np.asarray(im.convert('RGB').convert('HSV')).astype(np.float32) / 255; o = a.astype(np.float32) / 255; L = o @ np.array([0.3, 0.59, 0.11], np.float32); H, W = L.shape
    U, V = np.meshgrid((np.arange(W) + .5) / W, (np.arange(H) + .5) / H); inbox = lambda b: ((U >= b[0]) & (U <= b[2]) & (V >= b[1]) & (V <= b[3])).astype(np.float32)
    for r in rules:
        if 'erase' in r:                                       # a printed word or a badge: gone, the cloth round it closed over the place
            for b in r['erase']:
                x0, y0, x1, y1 = int(b[0] * W), int(b[1] * H), int(b[2] * W), int(b[3] * H); w, g = x1 - x0, y1 - y0; e = np.linspace(0, 1, w)[None, :, None]; top, bot = o[max(0, y0 - 6):y0].mean(0), o[y1:y1 + 6].mean(0); f = np.linspace(0, 1, g)[:, None, None]
                lf, rt = o[y0:y1, max(0, x0 - 6):x0].mean(1), o[y0:y1, x1:x1 + 6].mean(1); o[y0:y1, x0:x1] = 0.5 * (top[None, x0:x1] * (1 - f) + bot[None, x0:x1] * f) + 0.5 * (lf[:, None] * (1 - e) + rt[:, None] * e)
            a = (np.clip(o, 0, 1) * 255).astype(np.uint8); h = np.asarray(Image.fromarray(a).convert('HSV')).astype(np.float32) / 255; L = o @ np.array([0.3, 0.59, 0.11], np.float32); continue
        m = np.ones_like(L)
        if r.get('hue'):
            lo, hi = r['hue']; x = h[..., 0]; m *= soft(x, lo, hi) if lo <= hi else np.maximum(soft(x, lo, 2), soft(x, -1, hi))
        if r.get('sat'): m *= soft(h[..., 1], *r['sat'])
        if r.get('val'): m *= soft(h[..., 2], *r['val'])
        if r.get('box'):
            bs = r['box'] if isinstance(r['box'][0], list) else [r['box']]; k = np.zeros_like(L)
            for b in bs: k = np.maximum(k, inbox(b))
            m *= k
        for b in r.get('not', []): m *= 1 - inbox(b)
        m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255
        if m.sum() < 1: continue
        c = np.array([int(r['to'][i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255; mean = float((L * m).sum() / m.sum()); f = r.get('flat', 0)
        k = np.clip((L * (1 - f) + mean * f) / max(0.02, mean), 0, 2.2)[..., None] ** r.get('gamma', 0.8); o = o * (1 - m[..., None]) + np.clip(c * k * r.get('gain', 0.9), 0, 1) * m[..., None]
    return Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8))


def pack(fid, F, raw, geo):
    d = os.path.join(raw, F['avatar']); body, head, opa = pic(d, 'body_color'), pic(d, 'head_color'), pic(d, 'opacity_color'); nb, nh = pic(d, 'body_normal'), pic(d, 'head_normal'); S = F.get('size', 1024)
    looks = F.get('looks') or {'day': []}; first = next(iter(looks)); fit = lambda im, s: im.resize((s, s), Image.LANCZOS)
    B = {k: recolour(body, r) if r else body.convert('RGB') for k, r in looks.items()}
    if F.get('head'): head = recolour(head, F['head'])
    if opa is not None and F.get('hair'): al = opa.getchannel('A'); opa = recolour(opa, F['hair']); opa.putalpha(al)
    for k in looks:
        if k != first: open(os.path.join(OUT, f'{fid}-{k}.jpg'), 'wb').write(enc(fit(B[k], S)))
    tex = {'body': enc(fit(B[first], S)), 'head': enc(fit(head.convert('RGB'), S), q=88)}
    if nb is not None: tex['body_n'] = enc(fit(nb.convert('RGB'), S // 2), q=84)
    if nh is not None: tex['head_n'] = enc(fit(nh.convert('RGB'), S // 2), q=84)
    if opa is not None: tex['opacity'] = enc(fit(opa.convert('RGBA'), S // 2), 'WEBP', 84)
    gf = os.path.join(geo, F['avatar'] + '.geo.glb'); cli = os.environ.get('GLTFPACK')
    if cli: thin = os.path.join(geo, F['avatar'] + '.thin.glb'); subprocess.run(['node', cli, '-i', gf, '-o', thin, '-si', str(F.get('keep', 0.6)), '-noq', '-kn', '-km', '-kv'], check=True, capture_output=True); gf = thin
    b = open(gf, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); bn = bytearray(b[20 + n + 8:][:J['buffers'][0]['byteLength']])
    J['images'], J['textures'], J['samplers'] = [], [], [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]; at = {}
    for k, v in tex.items():
        while len(bn) % 4: bn.append(0)
        J['bufferViews'].append({'buffer': 0, 'byteOffset': len(bn), 'byteLength': len(v)}); bn += v; mt = 'image/webp' if k == 'opacity' else 'image/jpeg'; J['images'].append({'bufferView': len(J['bufferViews']) - 1, 'mimeType': mt, 'name': k}); at[k] = len(J['textures'])
        J['textures'].append({'sampler': 0, 'source': len(J['images']) - 1} if mt == 'image/jpeg' else {'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': len(J['images']) - 1}}})
    for m in J['materials']:
        k = m['name']; m['pbrMetallicRoughness'] = {'baseColorTexture': {'index': at.get(k, at['head'])}, 'metallicFactor': 0, 'roughnessFactor': {'body': 0.86, 'head': 0.62}.get(k, 0.7)}
        if k + '_n' in at: m['normalTexture'] = {'index': at[k + '_n']}
        if k == 'opacity': m['alphaMode'] = 'MASK'; m['alphaCutoff'] = 0.42; m['doubleSided'] = True
    if 'opacity' in at: J['extensionsUsed'] = sorted(set(J.get('extensionsUsed', [])) | {'EXT_texture_webp'})
    J['asset']['copyright'] = 'Microsoft Rocketbox avatar library, (c) 2020 Microsoft, MIT License'
    while len(bn) % 4: bn.append(0)
    J['buffers'][0]['byteLength'] = len(bn); j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    out = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(j) + 8 + len(bn)) + struct.pack('<I', len(j)) + b'JSON' + j + struct.pack('<I', len(bn)) + b'BIN\0' + bytes(bn)
    open(os.path.join(OUT, fid + '.glb'), 'wb').write(out); print(f'{fid}: {F["avatar"]}, {len(out) / 1e6:.2f} MB, ' + ', '.join(f'{k} {len(v) // 1024}k' for k, v in tex.items()) + (f'; looks {list(looks)[1:]}' if len(looks) > 1 else ''))


if __name__ == '__main__':
    raw, geo = sys.argv[1:3]; F = json.load(open(os.path.join(HERE, 'figures.json'), encoding='utf-8')); os.makedirs(OUT, exist_ok=True)
    for k in sys.argv[3:] or list(F): pack(k, F[k], raw, geo)
