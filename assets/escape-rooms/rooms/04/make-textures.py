"""THE SURFACES OF ROOMS 4, 5 AND 6. Seven repeating 512-pixel surfaces that the kit has not got, each a colour
and a normal map: 04 blocks, dressed, sand; 05 limewash, slate; 06 comets, pegboard. (Each room draws a palette of twelve; only these are kept.) Most are drawn here from noise; a few start from CC0 photographs already in
assets/understudy/textures (CREDITS-4-6.md lists them). Nothing is downloaded.
  python assets/escape-rooms/rooms/04/make-textures.py      (from the repository root; writes 04/, 05/ and 06/)"""
import os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
N = 512; ROOT = 'assets/escape-rooms/rooms'; U = 'assets/understudy/textures'
rng = np.random.default_rng(46)

def noise(beta=1.0, lo=1, hi=256, ax=1.0, ay=1.0):
    """tileable noise, 0..1, power falling as f^-beta; ax/ay stretch it"""
    f = np.fft.fftfreq(N) * N; fy, fx = np.meshgrid(f * ay, f * ax, indexing='ij'); r = np.hypot(fx, fy); r[0, 0] = 1
    s = r ** -beta; s[(r < lo) | (r > hi)] = 0; s[0, 0] = 0
    n = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * s).real; n -= n.mean(); n /= n.std() * 5; return np.clip(n + .5, 0, 1)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def blur(a, s): return nd.gaussian_filter(a, s, mode='wrap')
def mix(a, b, t): t = t[..., None] if t.ndim == 2 and np.ndim(a) != 2 else t; return a * (1 - t) + b * t
def col(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
def flat(c): return np.ones((N, N, 3)) * (col(c) if isinstance(c, str) else c)
def photo(path, size=N, crop=None):
    im = Image.open(f'{U}/{path}').convert('RGB')
    if crop: im = im.crop(crop)
    return np.asarray(im.resize((size, size), Image.LANCZOS)) / 255.
def neutral(a, mean=.78, sat=.3):
    g = a.mean(2, keepdims=True); a = g + (a - g) * sat; return np.clip(a * mean / a.mean(), 0, 1)
def lum(a, k=1.0): g = a.mean(2); g = g - blur(g, 24); return np.clip(.5 + g * k, 0, 1)
def warp(a, amt, lo=2, hi=24):
    dx, dy = (noise(1.4, lo, hi) - .5) * amt, (noise(1.4, lo, hi) - .5) * amt; y, x = np.mgrid[0:N, 0:N]
    if a.ndim == 2: return nd.map_coordinates(a, [y + dy, x + dx], order=1, mode='wrap')
    return np.dstack([nd.map_coordinates(a[..., i], [y + dy, x + dx], order=1, mode='wrap') for i in range(a.shape[2])])
def scatter(n, r0, r1, fn=None):
    """round marks, wrapped: height of a bowl or a chip"""
    out = np.zeros((N, N)); 
    for _ in range(n):
        r = rng.uniform(r0, r1); cx, cy = rng.uniform(0, N, 2); a = rng.uniform(.5, 1); w = int(r) + 2
        ys, xs = np.mgrid[-w:w + 1, -w:w + 1]; d = np.hypot(xs * rng.uniform(.7, 1.3), ys) / r; m = np.clip(1 - d * d, 0, 1) * a
        iy, ix = (ys + int(cy)) % N, (xs + int(cx)) % N; out[iy, ix] = np.maximum(out[iy, ix], m)
    return out
def scratches(n, l0, l1, wide=1, ang=None):
    im = Image.new('L', (N * 2, N * 2)); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y = rng.uniform(0, N, 2); a = rng.uniform(0, np.pi) if ang is None else ang + rng.normal(0, .12); l = rng.uniform(l0, l1); v = int(rng.uniform(60, 255))
        for ox in (0, N):
            for oy in (0, N): d.line([x + ox, y + oy, x + ox + np.cos(a) * l, y + oy + np.sin(a) * l], fill=v, width=wide)
    return np.asarray(im)[N:, N:] / 255.
def blocks(rows, lens, joint, jitter=0.0, round_=3.0):
    """courses of blocks: (id map, distance to the joint in px). rows: heights in px summing to N; lens: per row, lengths summing to N"""
    ids = np.zeros((N, N), int); lines = np.zeros((N, N), bool); y = 0; k = 0
    for h, L in zip(rows, lens):
        x = int(rng.uniform(0, N))
        for l in L:
            xs = np.arange(x, x + l) % N; ids[np.ix_(range(y, y + h), xs)] = k; lines[y:y + h, x % N] = True; x += l; k += 1
        lines[y, :] = True; y += h
    big = np.tile(lines, (3, 3)); d = nd.distance_transform_edt(~big)[N:2 * N, N:2 * N]
    if jitter: d = warp(d, jitter, 3, 30)
    return ids, np.clip(d - joint, 0, None)
def tint(ids, amt, hue=.006):
    k = ids.max() + 1; v = 1 + rng.normal(0, amt, (k, 1)) + rng.normal(0, hue, (k, 3)); return v[ids]
def split(n, a, b):
    out = []; left = N
    while left > b * 1.5: l = int(rng.uniform(a, b)); out.append(l); left -= l
    out.append(left); return out
def save(room, name, c, h, tile, depth=.012, keep=False):
    """colour (evened to the brightness of the kit's own grey scans, its hue kept as a tint round neutral, unless keep) and a normal map from the relief"""
    c = np.clip(c, 0, 1)
    if not keep:
        l = c ** 2.2; l = l / l.mean((0, 1)) * (200 / 255) ** 2.2; c = np.clip(l, 0, 1) ** (1 / 2.2)
    h = np.clip(h, 0, 1) * depth * N / tile; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2; n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    Image.fromarray((c * 255).astype('uint8')).save(f'{ROOT}/{room}/{name}.jpg', quality=86); Image.fromarray(((n * .5 + .5) * 255).astype('uint8')).save(f'{ROOT}/{room}/{name}_n.jpg', quality=88)
    print(room, name, [os.path.getsize(f'{ROOT}/{room}/{name}{e}.jpg') // 1024 for e in ('', '_n')], 'KB')

# ---- shared makers
def plain():
    n = noise(.6, 4, 256); return flat((.97, .97, .97)) * (.95 + .08 * n[..., None]), .5 + (n - .5) * .25
def rope():
    y, x = np.mgrid[0:N, 0:N] / N; t = (x * 3 + y * 4) % 1; s = np.sin(t * np.pi); fib = np.sin((x * 3 + y * 4) * 9 * 2 * np.pi + noise(1, 3, 30) * 9) * .5 + .5
    return flat('#e8d3a4') * (.42 + .5 * s + .12 * fib)[..., None], .15 + .7 * s + .08 * fib
def stoneskin(base, dark, light, pits=500):
    a, b, f = noise(1.7, 1, 40), noise(1.2, 3, 90), noise(.5, 20, 256)
    strata = noise(1.3, 1, 60, ax=5, ay=1); strata = warp(strata, 30)
    c = mix(mix(flat(base), flat(dark), ss(.45, .85, a) * .55), flat(light), ss(.5, .8, strata) * .5); c = c * (.86 + .28 * f[..., None])
    p = scatter(pits, 1.5, 5); chis = scratches(420, 12, 46, 2, ang=.95); chis2 = scratches(260, 12, 40, 1, ang=2.2)
    h = .55 + (b - .5) * .35 + (f - .5) * .16 - p * .3 - blur(chis, .8) * .16 - blur(chis2, .7) * .08
    c = c * (1 - .28 * p[..., None]) * (1 - .1 * chis[..., None]); return c, h

def room04():
    L = [plain()]
    c, h = stoneskin('#c9a878', '#a27d50', '#e0c69a', 600)
    rows = [120, 142, 118, 132]; ids, d = blocks(rows, [split(0, 170, 260) for _ in rows], 1.2, 5)
    j = 1 - ss(0, 6, d); edge = 1 - ss(3, 16, d); chips = ss(.55, .72, noise(1.2, 4, 60)) * edge
    c1 = c * tint(ids, .07) * (1 - .35 * edge[..., None] * .5); c1 = mix(c1, flat('#6d5031'), j * .85); c1 = mix(c1, flat('#e2cba2'), chips * .35)
    soot = noise(1.8, 1, 12); c1 = c1 * (1 - .22 * ss(.5, .9, soot))[..., None]
    L.append((c1, h * .6 + .25 - j * .5 - chips * .2 + (tint(ids, .05, 0)[..., 0] - 1) * .5))
    c2, h2 = stoneskin('#d2b486', '#b08c5e', '#e6d0a8', 380); L.append((c2, h2))
    # painted plaster with patches lost: near white, to be tinted
    m = noise(1.6, 2, 60); lost = ss(.63, .66, m); rim = ss(.6, .63, m) - lost; cr = np.abs(noise(1.3, 3, 40) - .5); crack = 1 - ss(0, .008, cr)
    n = noise(1, 2, 128); pl = flat((.93, .92, .88)) * (.86 + .2 * n)[..., None]; st = c2 * .92; c3 = mix(pl, st, lost); c3 = c3 * (1 - .25 * rim - .4 * crack * (1 - lost))[..., None]
    L.append((c3, .68 - lost * .35 - crack * .25 * (1 - lost) + (h2 - .5) * .4 * lost + (n - .5) * .06))
    # wind-rippled sand
    y, x = np.mgrid[0:N, 0:N] / N; ph = (y * 9 + x * 2) + (noise(1.8, 1, 8) - .5) * 3.2; r = np.abs(((ph % 1) - .35)); r = np.where(ph % 1 < .35, (ph % 1) / .35, 1 - (ph % 1 - .35) / .65); g = noise(0, 40, 256)
    amp = ss(.3, .7, noise(1.6, 1, 6)); L.append((flat('#d9b981') * (.84 + .14 * r * amp + .2 * (g - .5) + .12 * noise(1.5, 1, 20))[..., None], .35 + .35 * r * amp + .18 * (g - .5)))
    
    gap = np.zeros((N, N)); y = 0
    for hh in (128, 128, 128, 128): gap[y:y + 4] = 1; y += hh
    ids2 = np.repeat(np.arange(4), 128)[:, None] * np.ones((1, N), int); grain = noise(1.1, 2, 200, ax=6, ay=1)
    wc = flat('#b98d58') * (.7 + .5 * grain)[..., None] * tint(ids2, .1); stain = ss(.5, .9, noise(1.6, 1, 14)); wc = wc * (1 - .35 * stain)[..., None]; wc = mix(wc, flat('#2c1c0e'), blur(gap, 1))
    L.append((wc, .5 + (grain - .5) * .5 - blur(gap, 1.2) * .6 - scratches(80, 20, 90, 1, 0) * .12))
    ch = neutral(photo('lacquered_cherry_wood/lacquered_cherry_wood_diff_1k.jpg'), .62, .5) * np.array([1, .9, .82]); L.append((ch, lum(ch, 1.2)))
    hs = photo('hessian_230/hessian_230_diff_1k.jpg'); L.append((neutral(hs, .74, .7), lum(hs, 1.6)))
    # old bronze: bright worn metal, green in the hollows
    a, b = noise(1.5, 2, 60), noise(.8, 10, 200); ham = blur(scatter(420, 12, 26), 2); pat = ss(.52, .72, a); c8 = mix(flat('#f0cf95') * (.8 + .3 * b)[..., None], flat('#5f8f78') * (.8 + .4 * b)[..., None], pat * .7); L.append((c8, .55 - ham * .25 + pat * .1 + (b - .5) * .1 - scratches(160, 20, 120) * .1))
    # flagstones with sand in the joints
    rows = [170, 176, 166]; ids, d = blocks(rows, [split(0, 150, 220) for _ in rows], 1.5, 9); j = 1 - ss(1, 9, d); c9, h9 = stoneskin('#b8966a', '#94734a', '#d2b78a', 300); c9 = c9 * tint(ids, .09); drift = ss(.5, .75, noise(1.7, 1, 24))
    sandc = L[4][0]; m = np.clip(j + drift * .75, 0, 1); L.append((mix(c9, sandc, m), (h9 * .5 + .3) * (1 - m) + (L[4][1] * .3 + .28) * m - (j * (1 - drift)) * .12))
    L.append(rope())
    g = noise(.2, 20, 256); a = noise(1.3, 3, 80); sp = ss(.62, .7, noise(.7, 14, 160)); c11 = flat((.8, .8, .8)) * (.72 + .35 * a + .25 * (g - .5))[..., None]; c11 = mix(c11, flat((.97, .95, .92)), sp * .6); L.append((c11, .5 + (a - .5) * .25 + (g - .5) * .15 - scatter(200, 1, 4) * .2))
    save('04', 'blocks', *L[1], 1.5, .03); save('04', 'dressed', *L[2], 1.3, .014); save('04', 'sand', *L[4], 2.2, .03)

def room05():
    L = [plain()]
    # lime-washed rubble: soft-edged stones under many coats, damp blooms, flakes
    pts = rng.uniform(0, N, (46, 2)); big = np.concatenate([pts + [i * N, k * N] for i in (-1, 0, 1) for k in (-1, 0, 1)]); 
    from scipy.spatial import cKDTree
    y, x = np.mgrid[0:N, 0:N]; wx = (noise(1.5, 2, 16) - .5) * 40; q = np.dstack([(y + wx) * 1.45, x + wx.T]).reshape(-1, 2); t = cKDTree(big * [1.45, 1]); dd, ii = t.query(q, 2)
    # (the stretch keeps stones wider than tall; the wrap survives because the points are stretched too)
    e = (dd[:, 1] - dd[:, 0]).reshape(N, N); st = ss(0, 26, e); idm = (ii[:, 0] % 46).reshape(N, N); n, f = noise(1.2, 2, 100), noise(.4, 20, 256)
    c = flat('#ece9de') * (.86 + .1 * st + .1 * (n - .5) + .1 * (f - .5))[..., None] * tint(idm, .02, .006)
    damp = ss(.52, .8, noise(1.8, 1, 14)); c = mix(c, c * np.array([.78, .84, .76]), damp * .55); ring = np.exp(-((noise(1.8, 1, 10) - .6) / .012) ** 2); c = mix(c, flat('#b9a877'), ring * .16)
    m = noise(1.5, 3, 80); fl = ss(.83, .85, m); c = mix(c, flat('#9a968a') * (.8 + .4 * f)[..., None], fl * .9); L.append((c, .3 + st * .42 + (n - .5) * .2 + (f - .5) * .08 - fl * .12))
    # slate flags, wet
    rows = [128, 150, 110, 124]; ids, d = blocks(rows, [split(0, 130, 230) for _ in rows], 1.2, 4); j = 1 - ss(0, 5, d); cl = warp(noise(1.6, 1, 70, ax=1, ay=3), 40); n = noise(1, 3, 160)
    c = flat('#66727a') * (.7 + .4 * cl + .25 * (n - .5))[..., None] * tint(ids, .1, .012); c = mix(c, flat('#24292c'), j); step = np.floor(cl * 9) / 9; L.append((c, .42 + step * .35 + (n - .5) * .1 - j * .4))
    def painted(base, under, chips, run=.3):
        n = noise(1.1, 3, 160); m = noise(1.5, 3, 90); ch = ss(chips, chips + .025, m); rim = ss(chips - .035, chips, m) - ch; rust = noise(1.2, 3, 100); s = noise(1.4, 1, 60, ax=8, ay=1)
        c = flat(base) * (.84 + .3 * n)[..., None]; c = mix(c, flat(under) * (.6 + .9 * rust)[..., None], ch); c = mix(c, c * np.array([.8, .62, .42]), ss(.55, .8, s) * run); return c * (1 - .2 * rim)[..., None], .62 - ch * .3 + (n - .5) * .14 + rim * .05
    L.append(painted('#3f7a63', '#7a4a2a', .75)); n = noise(.8, 6, 200); a = noise(1.4, 2, 50); L.append((flat('#8b8b8c') * (.6 + .5 * a + .3 * (n - .5))[..., None] * np.array([1.02, 1, .97]), .5 + (n - .5) * .5 + (a - .5) * .2))
    b = noise(.8, 4, 200); t = ss(.5, .85, noise(1.6, 1, 20)); L.append((mix(flat('#f6d388') * (.88 + .2 * b)[..., None], flat('#8a6a34'), t * .45), .5 + (b - .5) * .1 - scratches(260, 10, 120) * .12))
    
    gr = noise(1.1, 2, 200, ax=7, ay=1); ids2 = np.repeat(np.arange(4), 128)[:, None] * np.ones((1, N), int); gap = np.zeros((N, N)); gap[::128] = 1; gap[1::128] = 1; gap[2::128] = 1; wc = flat('#a8794a') * (.66 + .5 * gr)[..., None] * tint(ids2, .12); wc = mix(wc, flat('#1d130b'), blur(gap, .8)); L.append((wc, .5 + (gr - .5) * .45 - blur(gap, 1) * .5))
    wl = photo('poly_wool_herringbone/poly_wool_herringbone_diff_1k.jpg'); L.append((neutral(wl, .72, .3), lum(wl, 2))); hs = photo('hessian_230/hessian_230_diff_1k.jpg'); L.append((neutral(hs, .8, .4), lum(hs, 1.4))); L.append(rope())
    n = noise(1.3, 1, 200); fx = ss(.6, .85, noise(1.7, 1, 16)); L.append((flat('#efe3c4') * (.86 + .2 * n)[..., None] * (1 - .18 * fx[..., None]), .5 + (n - .5) * .2))
    # tongue and groove boards, painted: neutral, to be tinted; upright
    gx = np.zeros((N, N)); gx[:, ::64] = 1; gx[:, 1::64] = 1; gx[:, 2::64] = 1; gx = blur(gx, 1); c, h = painted('#e9e9e6', '#8d7a5e', .77, .12); L.append((c * (1 - .6 * gx)[..., None], h - gx * .5 + (noise(1.1, 2, 160, ax=1, ay=8) - .5) * .12))
    save('05', 'limewash', *L[1], 1.6, .016); save('05', 'slate', *L[2], 2.2, .02)

def room06():
    L = [plain()]
    # the comet carpet: black ground, speckle, comets, rings and stars in the palette
    S = 4; im = Image.new('RGB', (N * S, N * S), '#100d1a'); d = ImageDraw.Draw(im); P = ['#ff4fa0', '#37d6e6', '#ff8a3c', '#8a5cff', '#ffe14d']
    def wrapdraw(fn, cx, cy):
        for ox in (-N * S, 0, N * S):
            for oy in (-N * S, 0, N * S): fn(cx + ox, cy + oy)
    for _ in range(2600):
        c = P[rng.integers(5)]; x, y, r = *rng.uniform(0, N * S, 2), rng.uniform(1.5, 5); c = tuple(int(v * 110) for v in col(c)); wrapdraw(lambda X, Y: d.ellipse([X - r, Y - r, X + r, Y + r], fill=c), x, y)
    spots = [(.16, .2), (.62, .12), (.86, .5), (.36, .55), (.12, .8), (.62, .82)]
    for i, (sx, sy) in enumerate(spots):
        c = P[i % 5]; c2 = P[(i + 2) % 5]; a = [.6, 2.5, 3.9, 5.2, 1.4, 4.4][i]; R = [70, 58, 78, 64, 56, 72][i]
        def comet(X, Y):
            for k, (o, cc) in enumerate(((-.55, c2), (0, c), (.55, P[(i + 3) % 5]))):
                L_ = R * (4.6 - abs(o) * 2); nx, ny = -np.sin(a), np.cos(a); pts = []
                for t in np.linspace(0, 1, 14): w = R * .3 * (1 - t) ; cx = X + np.cos(a) * L_ * t + nx * (o * R + np.sin(t * 5) * R * .3); cy = Y + np.sin(a) * L_ * t + ny * (o * R + np.sin(t * 5) * R * .3); pts.append((cx + nx * w, cy + ny * w, cx - nx * w, cy - ny * w))
                d.polygon([(p[0], p[1]) for p in pts] + [(p[2], p[3]) for p in pts[::-1]], fill=cc)
            d.ellipse([X - R, Y - R, X + R, Y + R], fill=c, outline='#100d1a', width=8); d.ellipse([X - R * .55, Y - R * .55, X + R * .3, Y + R * .3], fill='#fff3d8')
        wrapdraw(comet, sx * N * S, sy * N * S)
    for sx, sy, r, c in ((.4, .3, 60, 1), (.86, .24, 48, 3), (.4, .92, 52, 0), (.9, .86, 44, 4)):
        wrapdraw(lambda X, Y: d.ellipse([X - r, Y - r, X + r, Y + r], outline=P[c], width=16), sx * N * S, sy * N * S)
    for _ in range(26):
        sx, sy = rng.uniform(0, N * S, 2); r = rng.uniform(16, 34); c = P[rng.integers(5)]; a0 = rng.uniform(0, 6)
        wrapdraw(lambda X, Y: d.polygon([(X + np.cos(a0 + k * np.pi / 4) * (r if k % 2 == 0 else r * .35), Y + np.sin(a0 + k * np.pi / 4) * (r if k % 2 == 0 else r * .35)) for k in range(8)], fill=c), sx, sy)
    ca = np.asarray(im.resize((N, N), Image.LANCZOS)) / 255.; tuft = noise(0, 60, 256); wear = ss(.45, .9, noise(1.8, 1, 10)); g = ca.mean(2, keepdims=True); ca = mix(ca, g * .8 + .05, wear * .35) * (.62 + .6 * tuft)[..., None]
    L.append((ca, .5 + (tuft - .5) * .8)); y, x = np.mgrid[0:N, 0:N]
    def panel():   # violet wall panel, one seam a repeat, a soft orange-peel paint
        n = noise(.6, 20, 200); a = noise(1.6, 1, 20); s = np.minimum(x, N - x); g = 1 - ss(0, 5, s); return flat((.86, .84, .9)) * (.86 + .14 * a + .1 * (n - .5))[..., None] * (1 - .7 * g)[..., None] * (1 - .14 * scratches(60, 10, 90))[..., None], .55 + (n - .5) * .3 - g * .5
    L.append(panel()); n = noise(.8, 8, 200); sc = scratches(220, 6, 90); sm = ss(.5, .9, noise(1.6, 1, 14)); L.append((flat((.93, .93, .93)) * (.92 + .1 * (n - .5) - .12 * sm)[..., None] * (1 - .25 * blur(sc, .5))[..., None], .5 + (n - .5) * .12 - sc * .1))
    ro = photo('rosewood_veneer1/rosewood_veneer1_diff_1k.jpg'); L.append((neutral(ro, .5, .55), lum(ro, .8)))
    br = noise(.9, 3, 256, ax=24, ay=1); L.append((flat((.93, .94, .96)) * (.78 + .36 * br)[..., None], .5 + (br - .5) * .3 - scratches(120, 10, 80) * .1))
    n = noise(.5, 20, 256); L.append((flat((.92, .92, .92)) * (.9 + .14 * (n - .5) + .1 * noise(1.6, 1, 16))[..., None] * (1 - .35 * ss(.82, .84, noise(1.4, 4, 90)))[..., None], .5 + (n - .5) * .35))
    r = photo('rubber_tiles/rubber_tiles_diff_1k.jpg'); L.append((neutral(r, .5, .2), lum(r, 1.5)))
    f = warp(noise(.6, 8, 200, ax=1, ay=5), 26, 2, 12); L.append((flat((.95, .95, .95)) * (.62 + .55 * f)[..., None], .2 + f * .7))
    # pegboard: 25 mm holes at 1/16
    q = N // 16; dx, dy = (x % q) - q / 2, (y % q) - q / 2; ho = 1 - ss(4, 5.6, np.hypot(dx, dy)); L.append((flat((.93, .92, .9)) * (.9 + .12 * noise(1.2, 2, 100))[..., None] * (1 - .85 * ho)[..., None], .6 - ho * .5))
    n = noise(1.1, 2, 200); fl = np.sin(y / N * 2 * np.pi * 64) * .5 + .5; L.append((flat('#c39a66') * (.84 + .16 * n + .06 * fl)[..., None] * (1 - .2 * ss(.6, .9, noise(1.7, 1, 12)))[..., None], .5 + fl * .1 + (n - .5) * .2))
    # roller shutter slats, eight a repeat
    t = (y % 64) / 64.; pr = np.sin(np.clip(t / .86, 0, 1) * np.pi) ** .5; gr = ss(.86, .9, t) * (1 - ss(.96, 1, t)); L.append((flat((.86, .87, .88)) * (.7 + .28 * pr)[..., None] * (1 - .6 * gr)[..., None] * (1 - .25 * ss(.5, .9, noise(1.6, 1, 40, ax=1, ay=.2)))[..., None], .15 + .7 * pr - gr * .3))
    save('06', 'comets', *L[1], 1.6, .008, keep=True); save('06', 'pegboard', *L[9], .4, .004)

room04(); room05(); room06()
