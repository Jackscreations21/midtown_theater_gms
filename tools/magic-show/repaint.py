"""THE MAGIC SHOW: the company's clothes, painted. The bodies are assets/worst-kept-secret/people/*.glb (Rocketbox, MIT); this writes only new pictures of their clothes and hair.
  python tools/magic-show/repaint.py <raw avatars dir> [id ...]   → assets/magic-show/people/<id>.jpg (clothes), <id>-head.jpg (where the hair is changed)
looks.json: id → { avatar, looks: { look: [rule ...] } | crew: [box ...] (all in black), head: [rule ...] }. Rules as tools/worst-kept-secret/figure-pack.py, and { paint | skin: [box ...], to }."""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(H)); sys.path.insert(0, os.path.join(ROOT, 'tools', 'worst-kept-secret'))
fp = __import__('figure-pack'); OUT = os.path.join(ROOT, 'assets', 'magic-show', 'people')


def skinmask(im):                                            # hands and throats keep their own colour under the crew's black
    h = np.asarray(im.convert('RGB').convert('HSV')).astype(np.float32) / 255; return ((h[..., 0] < 0.11) | (h[..., 0] > 0.96)) & (h[..., 1] > 0.2) & (h[..., 1] < 0.72) & (h[..., 2] > 0.42)


def flat(im, r):
    a = np.asarray(im).astype(np.float32); HH, W, _ = a.shape; m = np.zeros((HH, W), np.float32)
    for b in r.get('paint') or r['skin']: m[int(b[1] * HH):int(b[3] * HH), int(b[0] * W):int(b[2] * W)] = 1
    L = a.mean(2); L = L / max(1, (L * m).sum() / max(1, m.sum())); L = 1 + (np.clip(L, 0.6, 1.4) - 1) * 0.35; c = np.array([int(r['to'][i:i + 2], 16) for i in (1, 3, 5)], np.float32)
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0))).astype(np.float32)[..., None] / 255; return Image.fromarray(np.clip(a * (1 - m) + c * L[..., None] * m, 0, 255).astype(np.uint8))


def hair(im, r):                                              # hair: all of the head's picture but the face, the ears and the neck, soft at the edges
    q = r['hair']; a = np.asarray(im).astype(np.float32) / 255; n, w, _ = a.shape; U, V = np.meshgrid((np.arange(w) + .5) / w, (np.arange(n) + .5) / n); m = np.clip((q['down'] - V) / 0.03 + .5, 0, 1)
    for x, y, rx, ry in [q['face'], *q['ears']]: m *= np.clip((np.hypot((U - x) / rx, (V - y) / ry) - 1) / 0.16, 0, 1)
    b = q['tail']; m = np.maximum(m, ((U > b[0]) & (V > b[1])) * 1.0)[..., None]; L = a @ np.array([.3, .59, .11]); c = np.array([int(r['to'][i:i + 2], 16) for i in (1, 3, 5)]) / 255; k = np.clip(L / 0.42, 0, 2)[..., None] ** 1.1
    return Image.fromarray((np.clip(a * (1 - m) + c * k * m, 0, 1) * 255).astype(np.uint8))


def rules(im, L):
    for r in L: im = hair(im, r) if 'hair' in r else flat(im, r) if 'paint' in r or 'skin' in r else fp.recolour(im, [r])
    return im


def crew(im, F):
    if F.get('erase'): im = fp.recolour(im, [{'erase': F['erase']}])
    o = im.convert('RGB'); keep = skinmask(o); black = fp.recolour(o, [{'box': F['crew'], 'to': '#17181c', 'flat': 0.35, 'gamma': 0.7}])
    k = np.asarray(Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32)[..., None] / 255
    top = np.zeros(k.shape, np.float32); hh = k.shape[0]; w = k.shape[1]
    for b in F.get('hands', [[0, 0, 0.27, 0.27], [0.73, 0, 1, 0.27], [0, 0.82, 0.27, 1], [0.73, 0.82, 1, 1], [0.44, 0.42, 0.56, 0.6]]): top[int(b[1] * hh):int(b[3] * hh), int(b[0] * w):int(b[2] * w)] = 1
    k *= top; return Image.fromarray((np.asarray(o) * k + np.asarray(black) * (1 - k)).astype(np.uint8))


if __name__ == '__main__':
    raw = sys.argv[1]; J = json.load(open(os.path.join(H, 'looks.json'), encoding='utf-8')); os.makedirs(OUT, exist_ok=True); n = 0
    for k in sys.argv[2:] or list(J):
        F = J[k]; d = os.path.join(raw, F['avatar']); body = fp.pic(d, 'body_color').convert('RGB').resize((1024, 1024), Image.LANCZOS)
        for i, (name, L) in enumerate((F.get('looks') or {'': None}).items()):
            im = crew(body, F) if L is None else rules(body, L); f = os.path.join(OUT, k + ('' if not i else '-' + name) + '.jpg'); open(f, 'wb').write(fp.enc(im, q=82)); n += os.path.getsize(f)
        if 'head' in F: im = rules(fp.pic(d, 'head_color').convert('RGB').resize((1024, 1024), Image.LANCZOS), F['head']); f = os.path.join(OUT, k + '-head.jpg'); open(f, 'wb').write(fp.enc(im, q=84)); n += os.path.getsize(f)
    print(f'{n / 1e6:.1f} MB')
