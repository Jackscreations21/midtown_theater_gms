"""THE PRE-SIZED TEXTURES (2026-12-21, the second load pass): The Understudy's textures at the size the page uses them.

The page used to fetch every CC0 map of assets/understudy/ at 1k or 2k and shrink it on the main thread at load
(assets/understudy/scenery.js: fileTex to the set's size, packTex three maps into one at 256, shrinkTex a model's maps to
256; midtown.html: usdTexDown a model's colour map to USD.tex). This tool writes those results once, ahead, into
assets/understudy/textures-s/, with a manifest the page reads (textures-s/manifest.json). The ORIGINALS are never touched:
they are the masters, and CREDITS.md names them. A texture the manifest does not have is shrunk at load as before.

  python tools/presize-textures.py           write what is missing or stale, and the manifest
  python tools/presize-textures.py --check   only report what is missing or stale (exit 1 if anything is)

The sizes are read from the code that shrinks (scenery.js's SETS / SET_PX / HERO_TEX / USED_SETS, its detail size L2 and
default 512, its SHRINK; midtown.html's USD.tex), so a change there shows up here as a new entry (and, until this tool is run
again, as the old runtime shrink). Resampling: the exact area average (PIL reduce) for whole-number factors, Lanczos
otherwise; JPEG at quality 95 without chroma subsampling; a PNG stays a PNG. Dimensions as the page computes them
(Math.round(w * L / max(w, h))), so the textures' sizes, powers of two and mip chains are unchanged.
"""
import argparse, hashlib, io, json, os, re, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
U = os.path.join(ROOT, 'assets', 'understudy')
OUT = os.path.join(U, 'textures-s')
JPEG_Q = 95

def sha(b): return hashlib.sha256(b).hexdigest()[:16]
def rd(p):
    with open(p, 'rb') as f: return f.read()

# ---------------------------------------------------------------- what the code asks for
def scenery_wants():
    s = rd(os.path.join(U, 'scenery.js')).decode('utf-8')
    body = re.search(r'var SETS = \{(.*?)\n  \};', s, re.S).group(1)
    sets = {}
    for m in re.finditer(r"^\s*(\w+): \[(.*?)\],", body, re.M):
        sets[m.group(1)] = [None if x.strip() == 'null' else x.strip().strip("'") for x in m.group(2).split(',')]
    px = {k: int(v) for k, v in re.findall(r'(\w+): (\d+)', re.search(r'var SET_PX = \{(.*?)\};', s).group(1))}
    hero = {k: 1 for k in re.findall(r'(\w+):', re.search(r'var HERO_TEX = \{(.*?)\};', s).group(1))}
    used = re.findall(r'(\w+): 1', re.search(r'var USED_SETS = \{(.*?)\}, SET_MAPS', s, re.S).group(1))
    assert "L = HERO_TEX[name] ? 1024 : SET_PX[name] || 512" in s and 'var L2 = 256;' in s, 'scenery.js setMaps changed: read it again'
    assert 'var SHRINK = opts.modelTextureSize || 256;' in s, 'scenery.js SHRINK changed: read it again'
    tex, packs = [], []
    for name in used:
        a = sets[name]; f = 'textures/' + a[0] + '/'; L = 1024 if name in hero else px.get(name, 512)
        if a[1]: tex.append((f + a[1], L))
        tex.append((f + a[2], 256))
        if len(a) > 3 and a[3]: tex.append((f + a[3], 256))
        elif len(a) > 4 and (a[4] or a[5] or a[6]):
            packs.append(([a[6] and f + a[6], a[4] and f + a[4], a[5] and f + a[5]], 256))
    return tex, packs, 256

def kit_wants():
    """THE KITS' MAPS (THE LOAD CLOCK, 2026-12-22): midtown.html's UTEX_SETS (the hand props' surfaces) fetched their 1k/2k originals
    — 23.5 MB, 41 % of the Van Wezel side's first visit, all waited for behind the loading card. Each at most KIT_PX pixels across
    (the 1k maps keep their size; the four 2k maps are halved), JPEG q95 4:4:4: 8.7 MB."""
    s = rd(os.path.join(ROOT, 'midtown.html')).decode('utf-8')
    body = re.search(r'const UTEX_SETS = \{(.*?)\n\};', s, re.S).group(1)
    L = int(re.search(r"const UTEX = \{ dir: 'assets/understudy/textures/', px: (\d+),", s).group(1))
    return sorted(set('textures/' + x for x in re.findall(r"(?:map|normal|rough): '([^']+)'", body))), L

def usd_size():
    s = rd(os.path.join(ROOT, 'midtown.html')).decode('utf-8')
    return int(re.search(r'\n  tex: (\d+), texHero', s).group(1))

def model_images():
    out = []
    md = os.path.join(U, 'models')
    for d in sorted(os.listdir(md)):
        g = os.path.join(md, d, d + '.gltf')
        if not os.path.isfile(g): continue
        j = json.loads(rd(g))
        for im in j.get('images', []):
            if 'uri' in im and not im['uri'].startswith('data:'): out.append('models/' + d + '/' + im['uri'])
    return sorted(set(out))

# ---------------------------------------------------------------- the resample (as the page's canvas, or better)
def dims(w, h, L):
    k = min(1, L / max(w, h)); return max(1, int(w * k + 0.5)), max(1, int(h * k + 0.5))   # (Math.round)
def shrink(im, w, h):
    if (w, h) == im.size: return im
    fx, fy = im.size[0] / w, im.size[1] / h
    if fx == fy and fx == int(fx): return im.reduce(int(fx))          # the exact area average
    return im.resize((w, h), Image.LANCZOS)
def encode(im, png):
    b = io.BytesIO()
    if png: im.save(b, 'PNG', optimize=True)
    else: im.save(b, 'JPEG', quality=JPEG_Q, subsampling=0, optimize=True)
    return b.getvalue()

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--check', action='store_true'); a = ap.parse_args()
    tex, packs, shrinkL = scenery_wants(); usdL = usd_size()
    man_p = os.path.join(OUT, 'manifest.json')
    old = json.loads(rd(man_p)) if os.path.isfile(man_p) else {}
    man = {'v': 1, 'about': 'derived from the credited originals in assets/understudy/ (CREDITS.md) by tools/presize-textures.py; keys: what the page would shrink, at the size it shrinks to',
           'tex': {}, 'pack': {}, 'models': {}, 'kit': {}}
    stale, saved, W = [], [0, 0], [0]
    def emit(section, key, srcs, out_rel, make):
        hs = '+'.join(sha(rd(os.path.join(U, p))) if p else '-' for p in srcs)
        prev = old.get(section, {}).get(key)
        out_abs = os.path.join(U, out_rel)
        if prev and prev.get('src') == hs and prev.get('f') == out_rel and os.path.isfile(out_abs) and sha(rd(out_abs)) == prev.get('sha'):
            man[section][key] = prev
        else:
            stale.append(key)
            if a.check: return
            im = make(); b = encode(im, out_rel.endswith('.png'))
            os.makedirs(os.path.dirname(out_abs), exist_ok=True)
            with open(out_abs, 'wb') as f: f.write(b)
            W[0] += 1
            man[section][key] = {'f': out_rel, 'w': im.size[0], 'h': im.size[1], 'src': hs, 'sha': sha(b)}
        saved[0] += sum(os.path.getsize(os.path.join(U, p)) for p in srcs if p); saved[1] += os.path.getsize(out_abs) if os.path.isfile(out_abs) else 0

    for path, L in tex:
        im0 = Image.open(os.path.join(U, path)); w, h = dims(*im0.size, L)
        if max(im0.size) <= L: continue                                   # the page does not shrink it (a grey map is drawn at its own size: nothing gained)
        base, ext = os.path.splitext(path[len('textures/'):])
        emit('tex', f'{path}@{L}', [path], f'textures-s/{base}@{L}{ext.lower()}', lambda p=path, w=w, h=h: shrink(Image.open(os.path.join(U, p)), w, h))
    for paths, L in packs:
        key = '|'.join(p or '' for p in paths) + f'@{L}'
        folder = next(p for p in paths if p).split('/')[1]
        names = '-'.join(('ao', 'rough', 'metal')[i] for i, p in enumerate(paths) if p)
        def mk(paths=paths, L=L):
            ch = []
            for p in paths:
                if not p: ch.append(Image.new('L', (L, L), 255)); continue
                im = Image.open(os.path.join(U, p)).convert('RGB'); ch.append(shrink(im, L, L).split()[0])   # (the page draws each to L x L and takes its red)
            return Image.merge('RGB', ch)
        emit('pack', key, paths, f'textures-s/{folder}/pack-{names}@{L}.jpg', mk)
    for path in model_images():
        L = shrinkL
        assert usdL == shrinkL, 'USD.tex and scenery SHRINK differ: give the models two variants'
        im0 = Image.open(os.path.join(U, path))
        if max(im0.size) <= L: continue
        w, h = dims(*im0.size, L); base, ext = os.path.splitext(path[len('models/'):])
        def mk(p=path, w=w, h=h):
            im = Image.open(os.path.join(U, p)); im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') and ext.lower() == '.png' else ('L' if im.mode == 'L' else 'RGB'))
            return shrink(im, w, h)
        emit('models', path, [path], f'textures-s/models/{base}@{L}{ext.lower()}', mk)

    kits, KL = kit_wants()
    for path in kits:   # (every one re-encoded, even at its own size: the originals are high-quality 1-3 MB files)
        im0 = Image.open(os.path.join(U, path)); w, h = dims(*im0.size, KL)
        base, ext = os.path.splitext(path[len('textures/'):])
        emit('kit', f'{path}@{KL}', [path], f'textures-s/{base}@{KL}k{ext.lower()}', lambda p=path, w=w, h=h: shrink(Image.open(os.path.join(U, p)), w, h))

    # THE BUILD PALETTE'S BRICK, graded as midtown.html's gradeBrickMap grades it at load (the same sums in the same order, stored
    # as a Uint8ClampedArray stores them: rounded half to even), named by its grade so the page finds it only while it matches
    brick_out = None
    m = re.search(r'const BRICK_GRADE = \{ sat: ([0-9.]+), lift: ([0-9.]+) \};', rd(os.path.join(ROOT, 'midtown.html')).decode('utf-8'))
    if m:
        sat_s, lift_s = m.group(1), m.group(2); k, L = float(sat_s), float(lift_s)
        bdir = os.path.join(ROOT, 'assets', 'build-textures'); src = os.path.join(bdir, 'brick.png')
        brick_out = os.path.join(bdir, f'brick@grade-{sat_s}-{lift_s}.png')
        if not os.path.isfile(brick_out) or os.path.getmtime(brick_out) < os.path.getmtime(src):
            stale.append(os.path.relpath(brick_out, ROOT))
            if not a.check:
                im = Image.open(src).convert('RGB'); px = im.tobytes(); out = bytearray(len(px))
                for i in range(0, len(px), 3):
                    r, g, b = px[i], px[i + 1], px[i + 2]; y = 0.299 * r + 0.587 * g + 0.114 * b
                    for j, c in enumerate((r, g, b)):
                        v = min(255, (y + (c - y) * k) * L); out[i + j] = 0 if v <= 0 else 255 if v >= 255 else round(v)
                Image.frombytes('RGB', im.size, bytes(out)).save(brick_out, 'PNG', optimize=True); W[0] += 1
        for f in os.listdir(bdir):   # an older grade's file
            if f.startswith('brick@grade-') and os.path.join(bdir, f) != brick_out:
                if a.check: stale.append('orphan ' + f)
                else: os.remove(os.path.join(bdir, f))

    # what is in the folder that no entry names: removed (only files this tool writes)
    keep = {os.path.normpath(os.path.join(U, e['f'])) for sec in ('tex', 'pack', 'models', 'kit') for e in man[sec].values()}
    orphans = []
    for dp, dn, fn in os.walk(OUT):
        for f in fn:
            p = os.path.normpath(os.path.join(dp, f))
            if f != 'manifest.json' and p not in keep: orphans.append(os.path.relpath(p, ROOT))
    if a.check:
        print(json.dumps({'stale_or_missing': stale, 'orphans': orphans}, indent=1)); sys.exit(1 if stale or orphans else 0)
    for p in orphans: os.remove(os.path.join(ROOT, p))
    with open(man_p, 'w', encoding='utf-8', newline='\n') as f: json.dump(man, f, indent=0, sort_keys=True); f.write('\n')
    n = sum(len(man[s]) for s in ('tex', 'pack', 'models', 'kit'))
    print(f'{n} entries ({len(man["tex"])} maps, {len(man["pack"])} packed, {len(man["models"])} model maps, {len(man["kit"])} kit maps); wrote {W[0]}, removed {len(orphans)}; '
          f'originals {saved[0] / 1e6:.1f} MB -> pre-sized {saved[1] / 1e6:.1f} MB')

if __name__ == '__main__':
    main()
