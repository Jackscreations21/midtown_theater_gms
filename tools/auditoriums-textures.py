"""Makes assets/auditoriums/textures/ from the CC0 library already in the repository (assets/understudy/textures/:
Poly Haven and ambientCG, CC0 1.0 — assets/understudy/CREDITS.md). Nothing is downloaded.
  fabric.jpg   velour_velvet's colour, made grey round a mean of 0.80 (tinted per seat in the page), 512 px
  wood.jpg     rosewood_veneer1's colour, 512 px
  carpet-*.jpg Carpet015's pile (its colour's luminance) under a woven repeat drawn here, one per house, 512 px
Run: python tools/auditoriums-textures.py  (from the repository root)"""
import math, os, sys
from PIL import Image, ImageOps, ImageFilter, ImageChops
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.join(ROOT, 'assets', 'understudy', 'textures')
OUT = os.path.join(ROOT, 'assets', 'auditoriums', 'textures')
os.makedirs(OUT, exist_ok=True)
N = 512

def grey_round(img, mean, contrast):
    g = ImageOps.grayscale(img).resize((N, N), Image.LANCZOS)
    px = list(g.getdata()); m = sum(px) / len(px)
    out = [max(0, min(255, int(round((mean * 255) + (p - m) * contrast)))) for p in px]
    g.putdata(out); return g

# the fabric: velvet's pile, grey (the page tints it)
v = Image.open(os.path.join(LIB, 'velour_velvet', 'velour_velvet_diff_1k.jpg')).convert('RGB')
grey_round(v, 0.80, 1.6).convert('RGB').save(os.path.join(OUT, 'fabric.jpg'), quality=86)
# the wood
w = Image.open(os.path.join(LIB, 'rosewood_veneer1', 'rosewood_veneer1_diff_1k.jpg')).convert('RGB').resize((N, N), Image.LANCZOS)
w.save(os.path.join(OUT, 'wood.jpg'), quality=86)
# the carpets: the pile's grain × a repeat (4 repeats across the tile), in two colours and a line
pile = grey_round(Image.open(os.path.join(LIB, 'acg_Carpet015', 'Carpet015_1K-JPG_Color.jpg')).convert('RGB'), 0.5, 1.4)
def carpet(name, ground, figure, line, motif):
    img = Image.new('RGB', (N, N)); P = img.load(); G = pile.load()
    for y in range(N):
        for x in range(N):
            u = (x % 128) / 128.0; v2 = (y % 128) / 128.0
            k = motif(u, v2)            # 0 ground, 1 figure, 2 line
            c = (ground, figure, line)[k]
            g = 0.72 + 0.56 * (G[x, y] / 255.0)
            P[x, y] = tuple(max(0, min(255, int(ch * g))) for ch in c)
    img = img.filter(ImageFilter.GaussianBlur(0.6))
    img.save(os.path.join(OUT, f'carpet-{name}.jpg'), quality=86)
def lyric(u, v):                     # a medallion in a lattice (the large lyric house)
    du, dv = u - 0.5, v - 0.5; r = math.hypot(du, dv)
    if abs(abs(du) + abs(dv) - 0.5) < 0.025: return 2
    if r < 0.16 and (math.cos(8 * math.atan2(dv, du)) * 0.05 + 0.11) > r: return 1
    if abs(r - 0.2) < 0.012: return 2
    return 0
def modern(u, v):                    # offset bars (the modern hall)
    a = (u * 4 + (0.5 if (v * 4) % 2 < 1 else 0)) % 1
    if (v * 4) % 1 < 0.14 and a < 0.62: return 1
    if abs(((u + v) * 2) % 1 - 0.5) < 0.02: return 2
    return 0
def house(u, v):                     # small diamonds (the scanned house)
    du, dv = abs(u - 0.5), abs(v - 0.5)
    if du + dv < 0.12: return 1
    if abs(du + dv - 0.3) < 0.02: return 2
    return 0
carpet('lyric', (112, 18, 28), (150, 112, 52), (60, 10, 16), lyric)
carpet('modern', (58, 36, 70), (92, 64, 104), (40, 24, 48), modern)
carpet('house', (84, 22, 30), (128, 88, 46), (52, 14, 20), house)
for f in sorted(os.listdir(OUT)): print(f, os.path.getsize(os.path.join(OUT, f)))
