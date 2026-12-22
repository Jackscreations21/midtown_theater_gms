"""Builds the city's foliage atlas (assets/city/streets/foliage-color.jpg + foliage-alpha.png) for assets/city/streets/kit.js.

The leaves are photographs: Poly Haven's CC0 "Tree Small 02" (Rico Cilliers) leaf sprays and "Island Tree 02" (Rob Tuytel,
Rico Cilliers) single leaves (assets/city/CREDITS.md). Palm leaflets, sabal fans, pine needles, grass, moss and blossoms are
painted here. The far-card silhouettes are composed from the same leaves. Deterministic (a fixed seed).

  python -P tools/city-foliage-atlas.py <tree_small_02_leaves_diff.png> <tree_small_02_leaves_alpha.png>
                                        <island_tree_02_leaves_diff.png> <island_tree_02_leaves_alpha.png> <out-dir>

Layout (2048 x 2048): rows 0-2 are 4 cells of 512 x 512; row 3 is 8 tall cells of 256 x 512 (the far cards). The cell names
and their order are CELLS below; kit.js has the same table (cellRect)."""
import math, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance

S = 512
CELLS = [['white', 'spray', 'broadleaf', 'oakleaf'], ['leaflet', 'frond', 'fan', 'pine'], ['flowers', 'grass', 'moss', 'mangrove'],
         ['farStreet', 'farRoyal', 'farCoconut', 'farSabal', 'farOak', 'farPine', 'farMangrove', 'farShrub']]
R = random.Random(2026)

def rgba(diff, alpha):
    d = Image.open(diff).convert('RGB'); a = Image.open(alpha).convert('L').resize(d.size)
    d.putalpha(a); return d

def tint(img, f=(1, 1, 1), sat=1.0, bright=1.0):
    a = img.getchannel('A'); rgb = img.convert('RGB')
    rgb = ImageEnhance.Color(rgb).enhance(sat); rgb = ImageEnhance.Brightness(rgb).enhance(bright)
    r, g, b = rgb.split(); r = r.point(lambda v: min(255, int(v * f[0]))); g = g.point(lambda v: min(255, int(v * f[1]))); b = b.point(lambda v: min(255, int(v * f[2])))
    out = Image.merge('RGB', (r, g, b)); out.putalpha(a); return out

def leaves_from(island):
    """the eight single leaves of Island Tree 02, cut out by their alpha"""
    W, H = island.size; out = []
    boxes = [(0.0, 0.0, 0.16, 0.52), (0.16, 0.0, 0.35, 0.42), (0.35, 0.0, 0.49, 0.42), (0.5, 0.0, 0.66, 0.4), (0.68, 0.0, 0.84, 0.42),
             (0.0, 0.6, 0.2, 1.0), (0.2, 0.56, 0.37, 1.0), (0.4, 0.58, 0.58, 1.0)]
    for x0, y0, x1, y1 in boxes:
        c = island.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
        bb = c.getchannel('A').point(lambda v: 255 if v > 128 else 0).getbbox()
        if bb: out.append(c.crop(bb))
    return out

def spray(leaves, size, n, twig, scale, colour, seed):
    """a cluster: twigs from the middle, photo leaves along them"""
    r = random.Random(seed); im = Image.new('RGBA', (size, size), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    cx = cy = size / 2
    for t in range(twig):
        a = t / twig * math.tau + r.uniform(-0.3, 0.3); L = size * r.uniform(0.16, 0.44)
        d.line([(cx, cy), (cx + math.cos(a) * L, cy + math.sin(a) * L)], fill=(92, 74, 52, 255), width=max(2, size // 160))
        for k in range(n):
            u = 0.12 + 0.88 * k / n; px, py = cx + math.cos(a) * L * u, cy + math.sin(a) * L * u
            lf = r.choice(leaves); s = scale * r.uniform(0.75, 1.15) * (1.15 - 0.4 * u)
            w, h = lf.size; k2 = s * size / max(w, h)
            leaf = lf.resize((max(2, int(w * k2)), max(2, int(h * k2))), Image.LANCZOS)
            side = 1 if k % 2 else -1; ang = math.degrees(-a) + 90 + side * r.uniform(35, 70)
            v = r.uniform(0.8, 1.15); leaf = tint(leaf, (colour[0] * v, colour[1] * v, colour[2] * v), sat=r.uniform(0.85, 1.1))
            leaf = leaf.rotate(ang, expand=True, resample=Image.BICUBIC)
            im.alpha_composite(leaf, (int(px - leaf.size[0] / 2), int(py - leaf.size[1] / 2)))
    return im

def leaflet(size):
    """one palm leaflet: long, narrow, a midrib, lighter toward the tip, along x"""
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for i in range(size):
        t = i / size; w = size * 0.42 * math.sin(math.pi * min(1, t * 1.05)) ** 0.7
        g = int(70 + 60 * t); col = (int(g * 0.62), g + 30, int(g * 0.35), 255)
        d.line([(i, size / 2 - w / 2), (i, size / 2 + w / 2)], fill=col)
    d.line([(0, size / 2), (size, size / 2)], fill=(150, 160, 90, 255), width=3)
    return im.filter(ImageFilter.GaussianBlur(0.6))

def frond(size, lf):
    """a pinnate frond seen from above: the rachis along x, leaflets either side swept toward the tip, drooping"""
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0)); d = ImageDraw.Draw(im); r = random.Random(21)
    for i in range(70):
        t = i / 70; L = size * 0.47 * math.sin(math.pi * min(1, t * 1.06 + 0.05)) ** 0.7; x = t * size
        for s in (1, -1):
            g = r.randint(85, 130); ang = math.radians(50 - 20 * t)
            ex, ey = x + math.cos(ang) * L * 0.9, size / 2 + s * math.sin(ang) * L
            pts = [(x, size / 2), ((x + ex) / 2 + 2, (size / 2 + ey) / 2 + s * 4), (ex, ey)]
            d.line(pts, fill=(int(g * 0.55), g + 25, int(g * 0.3), 255), width=max(3, int(5 - 2 * t)))
    d.line([(0, size / 2), (size, size / 2)], fill=(150, 150, 90, 255), width=5)
    return im

def fan(size):
    """a sabal fan: pleated segments from the left middle, split tips"""
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0)); d = ImageDraw.Draw(im); r = random.Random(4)
    for i in range(48):
        a = -math.pi / 2 + (i + 0.5) / 48 * math.pi; L = size * r.uniform(0.44, 0.5); w = 0.032
        g = 95 + (i % 2) * 28 + r.randint(-10, 10)
        pts = [(size / 2, size / 2), (size / 2 + math.cos(a - w) * L * 0.7, size / 2 + math.sin(a - w) * L * 0.7), (size / 2 + math.cos(a) * L, size / 2 + math.sin(a) * L), (size / 2 + math.cos(a + w) * L * 0.7, size / 2 + math.sin(a + w) * L * 0.7)]
        d.polygon(pts, fill=(int(g * 0.6), g + 10, int(g * 0.38), 255))
    return im.filter(ImageFilter.GaussianBlur(0.5))

def needles(size):
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0)); d = ImageDraw.Draw(im); r = random.Random(9)
    for i in range(900):
        a = r.uniform(0, math.tau); L = size * r.uniform(0.18, 0.48); g = r.randint(60, 120)
        d.line([(size / 2, size / 2), (size / 2 + math.cos(a) * L, size / 2 + math.sin(a) * L)], fill=(int(g * 0.6), g, int(g * 0.4), 255), width=2)
    return im

def grass(size):
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0)); d = ImageDraw.Draw(im); r = random.Random(11)
    for i in range(220):
        x = r.uniform(0.08, 0.92) * size; h = size * r.uniform(0.5, 0.98); bend = r.uniform(-0.25, 0.25) * size; g = r.randint(120, 190)
        pts = [(x + bend * (k / 8) ** 2, size - h * k / 8) for k in range(9)]
        d.line(pts, fill=(g, int(g * 0.95), int(g * 0.55), 255), width=3)
        if r.random() < 0.25: d.ellipse([pts[-1][0] - 5, pts[-1][1] - 12, pts[-1][0] + 5, pts[-1][1] + 4], fill=(200, 180, 120, 255))
    return im

def moss(size):
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0)); d = ImageDraw.Draw(im); r = random.Random(13)
    for i in range(160):
        x = r.uniform(0.15, 0.85) * size; L = size * r.uniform(0.4, 0.95); g = r.randint(140, 190)
        pts = [(x + math.sin(k * 0.9 + i) * 6, size * 0.02 + L * k / 10) for k in range(11)]
        d.line(pts, fill=(g, g + 8, int(g * 0.85), 255), width=2)
    return im

def blossoms(base, size):
    im = base.copy(); d = ImageDraw.Draw(im); r = random.Random(17)
    cols = [(214, 40, 70), (230, 70, 150), (245, 190, 60), (200, 50, 200), (240, 110, 70)]
    for i in range(70):
        x, y = r.uniform(0.15, 0.85) * size, r.uniform(0.1, 0.75) * size; c = r.choice(cols); rr = r.uniform(9, 17)
        for p in range(5):
            a = p / 5 * math.tau + i; d.ellipse([x + math.cos(a) * rr * 0.6 - rr * 0.45, y + math.sin(a) * rr * 0.6 - rr * 0.45, x + math.cos(a) * rr * 0.6 + rr * 0.45, y + math.sin(a) * rr * 0.6 + rr * 0.45], fill=c + (255,))
        d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(250, 230, 120, 255))
    return im

def far_card(w, h, kind, sprays, lf, frd, fanim, needles_img=None):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im); r = random.Random(hash(kind) & 0xffff)
    def trunk(x0, x1, y0, y1, col, w0, w1):
        for i in range(40):
            t = i / 40; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t; ww = w0 + (w1 - w0) * t
            d.ellipse([x - ww, y - ww, x + ww, y + ww], fill=col)
    def crown(cx, cy, rx, ry, n, sz, sp=None, col=(1, 1, 1)):
        for i in range(n):
            a = r.uniform(0, math.tau); rr = math.sqrt(r.random())
            x, y = cx + math.cos(a) * rr * rx, cy + math.sin(a) * rr * ry
            s = (sp or r.choice(sprays)).resize((sz, sz), Image.LANCZOS)
            shade = 0.75 + 0.45 * (1 - (y - (cy - ry)) / (2 * ry))
            im.alpha_composite(tint(s, (col[0] * shade, col[1] * shade, col[2] * shade)), (int(x - sz / 2), int(y - sz / 2)))
    def palmtop(cx, cy, L, droop):
        for i in range(18):
            a = i / 18 * math.pi * 2; dx = math.cos(a); up = math.sin(a) * 0.35
            pts = []
            for k in range(13):
                t = k / 12; pts.append((cx + dx * L * t, cy - up * L * t - 0.35 * L * math.sin(math.pi * t * 0.6) + droop * t * t))
            for k in range(1, 13):
                x, y = pts[k]; g = r.randint(80, 125); ll = L * 0.16 * math.sin(math.pi * k / 13)
                for s2 in (1, -1): d.line([(x, y), (x + dx * ll * 0.4, y + ll * (0.9 if s2 > 0 else 0.4) * 1)], fill=(int(g * 0.55), g + 25, int(g * 0.3), 255), width=3)
            d.line(pts, fill=(130, 130, 80, 255), width=3)
    if kind == 'farStreet': trunk(w / 2, w / 2, h, h * 0.45, (88, 76, 66, 255), 7, 5); crown(w / 2, h * 0.34, w * 0.36, h * 0.25, 70, 110)
    elif kind == 'farOak': trunk(w / 2, w / 2, h, h * 0.62, (84, 72, 60, 255), 12, 9); crown(w / 2, h * 0.5, w * 0.44, h * 0.18, 80, 100, col=(0.85, 0.9, 0.8))
    elif kind == 'farShrub': crown(w / 2, h * 0.72, w * 0.4, h * 0.2, 50, 100)
    elif kind == 'farMangrove': crown(w / 2, h * 0.6, w * 0.44, h * 0.22, 60, 100, col=(0.75, 0.85, 0.7))
    elif kind == 'farPine':
        trunk(w / 2, w / 2, h, h * 0.08, (130, 84, 56, 255), 5, 2)
        for i in range(20):
            y = h * (0.06 + 0.32 * r.random()); x = w / 2 + r.uniform(-0.3, 0.3) * w
            t = needles_img.resize((70, 54), Image.LANCZOS); im.alpha_composite(tint(t, (0.9, 0.95, 0.85)), (int(x - 35), int(y - 27)))
    elif kind == 'farRoyal': trunk(w / 2, w / 2, h, h * 0.22, (170, 166, 156, 255), 8, 6); d.rectangle([w / 2 - 6, h * 0.14, w / 2 + 6, h * 0.24], fill=(110, 140, 70, 255)); palmtop(w / 2, h * 0.14, w * 0.5, 40)
    elif kind == 'farCoconut':
        for i in range(60):
            t = i / 60; x = w * (0.42 + 0.18 * t * t); y = h - h * 0.82 * t; ww = 9 - 3 * t; d.ellipse([x - ww, y - ww, x + ww, y + ww], fill=(140, 125, 108, 255))
        palmtop(w * 0.6, h * 0.18, w * 0.48, 50)
    elif kind == 'farSabal':
        trunk(w / 2, w / 2, h, h * 0.3, (125, 112, 96, 255), 10, 9)
        for i in range(24):
            a = r.uniform(0, math.tau); f = fanim.resize((110, 110)).rotate(math.degrees(a), expand=True); im.alpha_composite(f, (int(w / 2 - f.size[0] / 2 + math.cos(a) * 40), int(h * 0.24 - f.size[1] / 2 + math.sin(a) * 30)))
    return im

def main():
    small = rgba(sys.argv[1], sys.argv[2]); island = rgba(sys.argv[3], sys.argv[4]); out = sys.argv[5]
    W, H = small.size
    spr = small.crop((0, 0, int(W * 0.6), H)).resize((S, S), Image.LANCZOS)   # Tree Small 02's leaf sprays (the left 60 % of its sheet)
    leaves = leaves_from(island)
    cells = {}
    cells['white'] = Image.new('RGBA', (S, S), (255, 255, 255, 255))
    cells['spray'] = tint(spr, (1.05, 1.05, 0.95))
    cells['broadleaf'] = spray(leaves, S, 26, 24, 0.15, (1.0, 1.05, 0.9), 1)
    cells['oakleaf'] = spray(leaves, S, 34, 30, 0.08, (0.78, 0.92, 0.7), 2)
    lf = leaflet(S); cells['leaflet'] = lf
    cells['frond'] = frond(S, lf)
    cells['fan'] = fan(S)
    cells['pine'] = needles(S)
    cells['flowers'] = blossoms(spray(leaves, S, 20, 12, 0.13, (0.9, 1.0, 0.85), 3), S)
    cells['grass'] = grass(S)
    cells['moss'] = moss(S)
    cells['mangrove'] = spray(leaves, S, 24, 22, 0.12, (0.7, 0.88, 0.62), 4)
    sprays = [cells['broadleaf'], cells['oakleaf']]
    atlas = Image.new('RGBA', (2048, 2048), (0, 0, 0, 0))
    for j, row in enumerate(CELLS[:3]):
        for i, name in enumerate(row): atlas.alpha_composite(cells[name], (i * S, j * S))
    for i, name in enumerate(CELLS[3]):
        sp = [cells['oakleaf']] if name == 'farOak' else [cells['mangrove']] if name == 'farMangrove' else sprays
        atlas.alpha_composite(far_card(256, 512, name, sp, lf, cells['frond'], cells['fan'], cells['pine']), (i * 256, 3 * S))
    # bleed the colour under the transparent parts (mipmaps then do not fringe dark)
    rgb = atlas.convert('RGB'); a = atlas.getchannel('A')
    blur = rgb.filter(ImageFilter.BoxBlur(6)); mask = a.point(lambda v: 255 if v > 8 else 0)
    bleed = Image.composite(rgb, blur, mask)
    bleed.save(out + '/foliage-color.jpg', quality=86, optimize=True)
    a.save(out + '/foliage-alpha.png', optimize=True)
    print('ok', atlas.size)

PINE = None
main()
