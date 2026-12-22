"""THE STREET'S FILL: its materials' atlas (2026-12-21). Writes assets/street/fill-atlas.jpg, 2048 x 1024, the top half of the
atlas THE STREET'S FILL draws its infill, its furniture and its trees with (midtown.html; the bottom half, the lettering, is
drawn by the page from the production data). Every repeating tile is stored with a wrap-around gutter (32 px on a 512 cell,
16 on a 256) so a far, blurred mip level does not bleed the next tile in; the page samples the inner square.

  python tools/street-fill-atlas.py <folder with the three Poly Haven diffuse maps>

Sources (CC0; assets/street/CREDITS.md): Poly Haven red_brick_03, white_sandstone_blocks_02, painted_plaster_wall (their 1k
diffuse JPGs, which are NOT kept in the repository: fetch them from polyhaven.com to rebuild); from the library already here,
assets/understudy/textures/: acg_PaintedWood006B, black_painted_planks, acg_Metal009, plywood. The leaves, bark, concrete, soil,
awnings, window interiors and the drain grate are drawn here (seeded, so the file is the same every run).

THE LAYOUT (cells; the page's FILL_TILES must match):
  row 0, 512 cells:  brick, sandstone, plaster, wood
  row 1, 256 cells:  planks, metal, plywood, leaves, bark, concrete, soil, awning red
  row 2, 256 cells:  window 0..4 (rooms: lamp-lit sitting room, office, curtains and a plant, a cafe with people, blinds),
                     white, drain grate, awning green
"""
import math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.join(ROOT, 'assets', 'understudy', 'textures')
OUT = os.path.join(ROOT, 'assets', 'street', 'fill-atlas.jpg')
R = random.Random(20261221)


def gut(img, cell, wrap=True):
    """img: the inner square (cell - 2g); returns the cell with a gutter (wrapped, or the edge repeated)."""
    g = cell // 16
    a = np.asarray(img.convert('RGB').resize((cell - 2 * g, cell - 2 * g), Image.LANCZOS))
    a = np.pad(a, ((g, g), (g, g), (0, 0)), mode='wrap' if wrap else 'edge')
    return Image.fromarray(a)


def noise(n, scale, seed, lo, hi):
    """a seamless value noise n x n (bilinear over a coarse periodic grid), lo..hi"""
    rs = np.random.RandomState(seed)
    k = max(2, n // scale)
    grid = rs.rand(k, k)
    x = np.arange(n) * k / n
    i0 = np.floor(x).astype(int) % k; i1 = (i0 + 1) % k; f = x - np.floor(x); f = f * f * (3 - 2 * f)
    a = grid[i0][:, i0] * (1 - f)[None, :] + grid[i0][:, i1] * f[None, :]
    b = grid[i1][:, i0] * (1 - f)[None, :] + grid[i1][:, i1] * f[None, :]
    v = a * (1 - f)[:, None] + b * f[:, None]
    return lo + (hi - lo) * v


def fbm(n, seed, lo=0.0, hi=1.0):
    v = sum(noise(n, s, seed + i, 0, 1) * w for i, (s, w) in enumerate([(64, 0.5), (24, 0.25), (8, 0.15), (3, 0.1)]))
    return lo + (hi - lo) * v


def tint(n, base, var, seed):
    v = fbm(n, seed)[..., None]
    return np.clip(np.array(base)[None, None, :] * (1 - var + 2 * var * v), 0, 255).astype(np.uint8)


def wrapdraw(img, fn):
    """draw fn(d, ox, oy) nine times, offset by the tile's size, so whatever crosses an edge comes back on the other"""
    d = ImageDraw.Draw(img); n = img.size[0]
    for ox in (-n, 0, n):
        for oy in (-n, 0, n):
            fn(d, ox, oy)


def leaves(n=224):
    im = Image.fromarray(tint(n, (38, 62, 30), 0.35, 11))
    L = [(R.random() * n, R.random() * n, 3 + R.random() * 5, R.random() * math.pi, R.choice([(52, 88, 38), (66, 104, 44), (40, 70, 34), (86, 122, 52), (30, 52, 26), (98, 132, 60)])) for _ in range(900)]

    def f(d, ox, oy):
        for x, y, r, a, c in L:
            dx, dy = math.cos(a) * r, math.sin(a) * r
            d.polygon([(x + ox - dx, y + oy - dy), (x + ox - dy * 0.45, y + oy + dx * 0.45), (x + ox + dx, y + oy + dy), (x + ox + dy * 0.45, y + oy - dx * 0.45)], fill=c)
    wrapdraw(im, f)
    return im.filter(ImageFilter.SMOOTH)


def bark(n=224):
    a = tint(n, (92, 80, 68), 0.25, 21).astype(float)
    s = noise(n, 6, 22, 0.75, 1.15)
    s = np.repeat(s.mean(axis=0, keepdims=True), n, axis=0) * 0.6 + s * 0.4    # streaks running up the trunk
    return Image.fromarray(np.clip(a * s[..., None], 0, 255).astype(np.uint8))


def concrete(n=224):
    a = tint(n, (176, 172, 164), 0.12, 31).astype(float)
    rs = np.random.RandomState(32); sp = rs.rand(n, n)
    a[sp > 0.985] *= 0.72; a[sp < 0.01] *= 1.12
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def soil(n=224):
    a = tint(n, (64, 46, 32), 0.35, 41).astype(float)
    rs = np.random.RandomState(42); sp = rs.rand(n, n)
    a[sp > 0.96] = [120, 92, 62]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.SMOOTH)


def awning(n, c1, c2, seed):
    a = np.zeros((n, n, 3), float); w = n // 14
    for x in range(n):
        a[:, x] = c1 if (x // w) % 2 == 0 else c2
    v = fbm(n, seed, 0.86, 1.08)[..., None]
    weave = (1 + 0.04 * np.sin(np.arange(n) * math.pi / 1.5))[None, :, None]
    return Image.fromarray(np.clip(a * v * weave, 0, 255).astype(np.uint8))


def grate(n=224):
    im = Image.new('RGB', (n, n), (34, 33, 31)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, n - 1, n - 1], outline=(70, 66, 60), width=14)
    for i in range(9):
        x = 26 + i * 20
        d.rectangle([x, 26, x + 10, n - 27], fill=(8, 8, 8))
    a = np.asarray(im).astype(float) * fbm(n, 51, 0.8, 1.15)[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def room(kind, n=224):
    """a window's room, as seen from the street: the back wall, what stands in it, the light it would have when lit"""
    rs = random.Random(100 + kind)
    walls = [(196, 150, 104), (170, 182, 186), (182, 160, 136), (150, 104, 70), (200, 196, 180)]
    im = Image.new('RGB', (n, n), walls[kind]); d = ImageDraw.Draw(im)
    # light falling off down and to the sides: a lamp-lit room is brighter in its middle
    yy, xx = np.mgrid[0:n, 0:n] / n
    fall = 1.08 - 0.55 * ((xx - 0.5) ** 2 + (yy - 0.35) ** 2)
    floor_y = int(n * 0.78)
    d.rectangle([0, floor_y, n, n], fill=tuple(int(c * 0.55) for c in walls[kind]))
    if kind == 0:     # a sitting room: a picture, a lamp with its shade, the back of a sofa
        d.rectangle([62, 52, 128, 100], fill=(60, 44, 30)); d.rectangle([68, 58, 122, 94], fill=(110, 132, 150))
        d.polygon([(164, 70), (196, 70), (204, 104), (156, 104)], fill=(250, 226, 170)); d.rectangle([178, 104, 182, 170], fill=(40, 34, 30))
        d.rounded_rectangle([20, 140, 150, 200], 16, fill=(110, 50, 44))
    elif kind == 1:   # an office: shelves of files, a strip light
        d.rectangle([0, 18, n, 26], fill=(250, 250, 240))
        for y in (70, 110, 150):
            d.rectangle([24, y, 200, y + 4], fill=(80, 72, 64))
            for x in range(28, 196, 12):
                d.rectangle([x, y - rs.randint(22, 34), x + 9, y], fill=rs.choice([(40, 60, 110), (150, 40, 40), (220, 220, 210), (60, 100, 60)]))
    elif kind == 2:   # curtains half drawn, a plant on the sill
        d.rectangle([0, 0, 64, n], fill=(150, 42, 46)); d.rectangle([n - 64, 0, n, n], fill=(150, 42, 46))
        for x in list(range(4, 64, 12)) + list(range(n - 60, n, 12)):
            d.line([x, 0, x, n], fill=(110, 28, 32), width=3)
        d.polygon([(96, 210), (128, 210), (124, 186), (100, 186)], fill=(150, 80, 50))
        for a in range(9):
            t = -math.pi / 2 + (a - 4) * 0.32
            d.ellipse([112 + 34 * math.cos(t) - 10, 170 + 34 * math.sin(t) - 6, 112 + 34 * math.cos(t) + 10, 170 + 34 * math.sin(t) + 6], fill=(50, 110, 50))
    elif kind == 3:   # a cafe: pendant lamps, a counter, two people at it
        for x in (50, 112, 174):
            d.line([x, 0, x, 50], fill=(30, 30, 30), width=2); d.pieslice([x - 18, 40, x + 18, 76], 180, 360, fill=(240, 200, 120))
        d.rectangle([0, 150, n, 168], fill=(90, 56, 34)); d.rectangle([0, 168, n, n], fill=(60, 38, 24))
        for x, h in ((70, 0), (150, 6)):
            d.ellipse([x - 13, 82 + h, x + 13, 110 + h], fill=(36, 28, 26)); d.rounded_rectangle([x - 24, 108 + h, x + 24, 172], 12, fill=(36, 28, 26))
    elif kind == 4:   # blinds, part lowered
        for y in range(0, int(n * 0.62), 9):
            d.rectangle([0, y, n, y + 6], fill=(226, 222, 206))
        d.rectangle([30, 150, 120, 176], fill=(90, 70, 50))
    a = np.asarray(im).astype(float) * fall[..., None] * fbm(n, 60 + kind, 0.92, 1.06)[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def main():
    src = sys.argv[1]
    A = Image.new('RGB', (2048, 1024), (128, 128, 128))
    # row 0
    for i, p in enumerate([os.path.join(src, 'red_brick_03.jpg'), os.path.join(src, 'white_sandstone_blocks_02.jpg'),
                           os.path.join(src, 'painted_plaster_wall.jpg'),
                           os.path.join(LIB, 'acg_PaintedWood006B', 'PaintedWood006B_1K-JPG_Color.jpg')]):
        A.paste(gut(Image.open(p), 512), (i * 512, 0))
    # row 1
    row1 = [Image.open(os.path.join(LIB, 'black_painted_planks', 'black_painted_planks_diff_2k.jpg')),
            Image.open(os.path.join(LIB, 'acg_Metal009', 'Metal009_1K-JPG_Color.jpg')),
            Image.open(os.path.join(LIB, 'plywood', 'plywood_diff_1k.jpg')),
            leaves(), bark(), concrete(), soil(), awning(224, (150, 30, 30), (236, 226, 200), 71)]
    for i, im in enumerate(row1):
        A.paste(gut(im, 256), (i * 256, 512))
    # row 2
    row2 = [room(k) for k in range(5)] + [Image.new('RGB', (224, 224), (255, 255, 255)), grate(), awning(224, (28, 74, 44), (232, 222, 196), 72)]
    for i, im in enumerate(row2):
        A.paste(gut(im, 256, wrap=i >= 6), (i * 256, 768))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    A.save(OUT, quality=86, optimize=True, progressive=False)
    print(OUT, os.path.getsize(OUT), 'bytes')


main()
