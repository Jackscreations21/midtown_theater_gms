"""The company of Beetlejuice at Carol Morsani Hall, made here (the Palace's Beetlejuice had no people): the cast as ROLES (no
performer's name anywhere), their costumes, their blocking for the whole evening, and the crew, band and front-of-house staff
as data for the day-of-the-show job.

    python tools/beetlejuice-people.py      (after tools/beetlejuice-show.py and tools/beetlejuice-floors.py)

Writes
  assets/beetlejuice-costumes.json   the costume format (docs/archive/hamilton/hamilton-costumes-format.md, with the Understudy's
                                     and the Heist's added fields; this show's own added fields listed in `added`)
  assets/beetlejuice-blocking.json   the waypoint format (docs/archive/hamilton/hamilton-blocking-format.md, as
                                     assets/understudy-blocking.json uses it): actors[].path {track: item id, at, x, z, y?, dwell?,
                                     facing?, off?, door?, do?, move?, mirror?, label?} in the STAGE frame, plus `numbers` (each
                                     song's formations, section by section) and `bows`
  assets/beetlejuice-company.json    the cast list, the crew, the band, front of house: who, how many, where they work

THE FRAMES. Blocking in the STAGE frame (the actors' engine's): metres, x stage LEFT +, z toward the HOUSE +, the origin the
middle of Carol Morsani's proscenium on the deck. Floors, sets and the walk grid are worked in the scenery frame (x stage right +,
z upstage +) and turned at the end: x = -X, z = -Z.

TIMING. Every waypoint is keyed to an item of assets/beetlejuice-show.json and seconds into it. Items' bounds come from Jack's
own timestamps (the Palace's set and light plot) where a set change makes one, else from the recording's loudness and texture;
inside a song the counts run on a beat estimated off the recording's loudness envelope (folded into 96-160 bpm): a guess,
said to be one. Nobody has listened against any of it.
"""
import heapq, json, math, os, random
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, *p)
R = random.Random(19880330)
H = lambda s: sum(ord(c) * (k + 1) for k, c in enumerate(s))   # a stable hash (Python's own is salted per run)
CELL = 0.2
GX0, GX1, GZ0, GZ1 = -9.6, 9.6, -2.2, 13.0          # the walk grid, scenery frame
NX, NZ = int(round((GX1 - GX0) / CELL)), int(round((GZ1 - GZ0) / CELL))
FACE = 3.0                                          # the DESIGN frame's set face: the script below is written against it
# (2026-12-22, the wiring into the hall: the sets play further upstage than the preparation had them — face 3.6, the attic 3.25,
# docs/carol-morsani-backstage.md — so every waypoint on a set is written here in the design frame, its grid as before, and
# moved upstage by its scene's DELTA as it is stored; the graveyard, the bare stage and the wings are where they were)
DELTA = {'attic': 0.25, 'closet': 0.6, 'bedroom': 0.6, 'roof': 0.6, 'exterior': 5.4, 'netherworld': 0.6}   # (the exterior plays at face 8.4: its own band of the fly space)
def delta(scene): return 0.6 if scene.startswith('house') else DELTA.get(scene, 0.0)
SPEED, RUN = 1.3, 2.6

# ======================================================================================================== THE CAST (roles only)
PRINCIPALS = [
    ('beetlejuice', 'Beetlejuice', 'm', '#7fd04a'), ('lydia', 'Lydia Deetz', 'f', '#1c1c1c'), ('adam', 'Adam Maitland', 'm', '#c9a46a'),
    ('barbara', 'Barbara Maitland', 'f', '#8fb7d8'), ('charles', 'Charles Deetz', 'm', '#2a3a5a'), ('delia', 'Delia', 'f', '#2fb88a'),
    ('otho', 'Otho', 'm', '#6a2a8a'), ('juno', 'Juno', 'f', '#8a8a7a'), ('missArgentina', 'Miss Argentina', 'f', '#2ab0c0'),
    ('maxie', 'Maxie Dean', 'm', '#5a5a64'), ('maxine', 'Maxine Dean', 'f', '#e05a9a'), ('girlScout', 'Girl Scout', 'f', '#3a7a3a'),
]
ENS = [(f'ens{i}', f'Ensemble {i}', 'f' if i <= 6 else 'm') for i in range(1, 13)]
ALL = [p[0] for p in PRINCIPALS] + [e[0] for e in ENS]
ENS_IDS = [e[0] for e in ENS]
ENS_W, ENS_M = ENS_IDS[:6], ENS_IDS[6:]

# ======================================================================================================== COSTUMES
SKINS = ['#f1c7a8', '#e0ac8a', '#c68863', '#a86b48', '#8a5536', '#6b3f26', '#d9a382', '#b97c57', '#f0d0b8', '#7c4a2e', '#e8b898', '#5a3420']
HAIRS = ['#1b1512', '#3a2618', '#6b4a2a', '#a07a4a', '#d8c08a', '#151515', '#8a3a1a', '#2a1c14', '#c9b07a', '#4a2a1a', '#101010', '#7a5a3a']
DEAD = ['#8fa3a0', '#a7b3b8', '#9a9fb5', '#a8b8a0', '#b0a8b8', '#98a8b0']     # the dead's skin: grey-green, grey-blue, grey-violet
C = {}


def look(k, label, **f): C[k] = dict(label=label, **f); return k


STRIPE = {'kind': 'stripes', 'dir': 'v', 'cols': ['#111111', '#f2f2ee'], 'width': 0.06, 'legs': True}
look('bj-stripes', 'Beetlejuice: the black-and-white vertical stripe suit, ragged; mossy green hair standing up; grey-green skin',
     coat='#f2f2ee', tails='short', facing='#111111', vest='#1a1a1a', shirt='#d8d8c8', breeches='#f2f2ee', legs='trousers', shoes='#2a1a10',
     skin='#c8d0b0', hair='#6f9a3a', hairdo='wild', pattern=STRIPE, extras=['tie'], tie='#2a2a2a')
look('bj-wedding', 'Beetlejuice for the wedding: the stripes with a blood-red bow tie and a battered top hat',
     coat='#f2f2ee', tails='long', facing='#111111', vest='#8a0a14', shirt='#f0f0e8', breeches='#f2f2ee', legs='trousers', shoes='#111111',
     skin='#c8d0b0', hair='#6f9a3a', hairdo='wild', pattern=STRIPE, extras=['bowtie', 'tophat'], tie='#c81020', hat='#151515')
look('lydia-funeral', 'Lydia at the funeral: a black Victorian dress to the ankle, a wide-brimmed black hat, black lace gloves',
     bodice='#101010', neck='high', shirt='#101010', sleeves='bodice', skirt='#101010', skirtHem=0.08, skirtFull=0.34, legs='stockings',
     stockings='#1a1a1a', shoes='#0a0a0a', skin='#f4e6dc', hair='#0a0a0a', hairdo='loose', hat='#0b0b0b', extras=['brimhat'], gloves='#141414')
look('lydia-goth', 'Lydia: black dress to the knee over red-and-black striped tights, a black cropped jacket, boots',
     coat='#141414', tails='none', facing='#2a2a2a', shirt='#101010', bodice='#101010', skirt='#101010', skirtHem=0.48, skirtFull=0.28,
     legs='stockings', stockings='#b01020', pattern={'kind': 'stripes', 'dir': 'h', 'cols': ['#b01020', '#111111'], 'width': 0.05, 'on': 'stockings'},
     shoes='#0a0a0a', boots='#0a0a0a', skin='#f4e6dc', hair='#0a0a0a', hairdo='loose')
look('lydia-wedding', 'Lydia\'s wedding dress: blood red, to the floor, a long red veil',
     bodice='#b0101a', neck='low', sleeves='bodice', skirt='#b0101a', skirtHem=0.0, skirtFull=0.5, hemband='#6a0a10', legs='stockings',
     shoes='#2a0a0a', skin='#f4e6dc', hair='#0a0a0a', hairdo='loose', extras=['veil'], veil='#d0202a')
look('adam', 'Adam Maitland: plain: tan cord trousers, a sage cardigan over a checked shirt, glasses',
     coat='#8a9a6a', tails='none', facing='#7a8a5a', shirt='#c9b8a0', breeches='#a88a62', legs='trousers', shoes='#4a3020',
     skin='#e8c2a2', hair='#6b4a2a', hairdo='short', extras=['glasses'])
look('barbara', 'Barbara Maitland: plain: a soft blue floral day dress, a cream cardigan, flat shoes',
     coat='#efe6d2', tails='none', facing='#e0d6c0', shirt='#8fb7d8', bodice='#8fb7d8', skirt='#8fb7d8', skirtHem=0.4, skirtFull=0.3,
     legs='stockings', stockings='#e8c8b0', shoes='#8a6a4a', skin='#f0cdb0', hair='#b07a4a', hairdo='bun')
look('barbara-2', 'Barbara 2.0: the same dress with a bold scarlet jacket, the hair down',
     coat='#c0202a', tails='short', facing='#8a1018', shirt='#8fb7d8', bodice='#8fb7d8', skirt='#8fb7d8', skirtHem=0.4, skirtFull=0.3,
     legs='stockings', stockings='#e8c8b0', shoes='#3a1a1a', skin='#f0cdb0', hair='#b07a4a', hairdo='loose')
look('charles', 'Charles Deetz: a navy business suit, white shirt, a burgundy tie',
     coat='#22304a', tails='short', facing='#1a2438', vest='#22304a', shirt='#f2f2f2', breeches='#22304a', legs='trousers', shoes='#111111',
     skin='#e8c2a2', hair='#3a2a1a', hairdo='short', extras=['tie'], tie='#7a1a2a')
look('charles-home', 'Charles at home: grey trousers, a navy cashmere jumper over an open collar',
     coat='#2a3a5a', tails='none', facing='#2a3a5a', shirt='#e8e8f0', breeches='#5a5a60', legs='trousers', shoes='#3a2a1a',
     skin='#e8c2a2', hair='#3a2a1a', hairdo='short')
look('delia', 'Delia: high fashion: an emerald kaftan coat with gold trim over a magenta shift, big gold jewellery, auburn hair piled up',
     coat='#1f9a6a', tails='long', facing='#d8b040', shirt='#d02a80', bodice='#d02a80', skirt='#d02a80', skirtHem=0.12, skirtFull=0.3,
     legs='stockings', shoes='#d8b040', skin='#f0c8a8', hair='#a0401a', hairdo='bun', trim='#d8b040', extras=['chain'])
look('delia-dinner', 'Delia for the dinner party: a violet jumpsuit with a gold belt and an orange turban',
     coat='#7a2ab0', tails='none', facing='#d8b040', shirt='#7a2ab0', breeches='#7a2ab0', legs='trousers', shoes='#d8b040',
     skin='#f0c8a8', hair='#a0401a', hairdo='bun', hat='#e07a1a', sash='#d8b040')
look('delia-guru', 'Delia, act two: a flowing coral wrap with turquoise beads',
     coat='#ff7a5a', tails='long', facing='#2ab0a0', shirt='#ffd0a0', bodice='#ffd0a0', skirt='#ff7a5a', skirtHem=0.05, skirtFull=0.36,
     legs='stockings', shoes='#2ab0a0', skin='#f0c8a8', hair='#a0401a', hairdo='loose', extras=['chain'])
look('otho', 'Otho: a plum velvet frock coat, a leopard-print scarf, black leather trousers, a goatee and a grey streak',
     coat='#5a1a6a', tails='long', facing='#2a0a30', shirt='#111111', breeches='#151515', legs='boots', boots='#111111',
     skin='#e8c2a2', hair='#2a2a2a', hairdo='long', scarf='#c8902a', extras=['scarf', 'beard'])
look('juno', 'Juno: a severe dove-grey tweed suit and a cigarette; grey skin, a hard white bun: dead a long time',
     coat='#7a7a70', tails='short', facing='#5a5a50', shirt='#d0d0c8', bodice='#7a7a70', skirt='#7a7a70', skirtHem=0.35, skirtFull=0.22,
     legs='stockings', stockings='#9a9a98', shoes='#2a2a2a', skin='#a8b0a8', hair='#e8e8e0', hairdo='bun')
look('miss-argentina', 'Miss Argentina: a sea-green pageant gown, a white sash, a tiara; blue-green skin',
     bodice='#2ab0a0', neck='low', sleeves='skin', skirt='#2ab0a0', skirtHem=0.0, skirtFull=0.46, hemband='#e8e8f0', legs='stockings',
     shoes='#e8e8f0', skin='#8fc8c0', hair='#2a1a10', hairdo='loose', sash='#f4f4f4', extras=['tiara'])
look('maxie', 'Maxie Dean: a slate-grey double-breasted suit, a scarlet tie, a gold watch chain',
     coat='#4a4a54', tails='short', facing='#3a3a44', vest='#4a4a54', shirt='#f0f0f0', breeches='#4a4a54', legs='trousers', shoes='#111111',
     skin='#d9a382', hair='#9a9a9a', hairdo='short', extras=['tie'], tie='#c01020')
look('maxine', 'Maxine Dean: a hot-pink power suit with gold buttons, pearls, a blonde helmet of hair',
     coat='#e04a90', tails='short', facing='#c03070', shirt='#f8e8f0', bodice='#e04a90', skirt='#e04a90', skirtHem=0.42, skirtFull=0.24,
     legs='stockings', shoes='#e04a90', skin='#f1c7a8', hair='#e8d090', hairdo='bun', extras=['buttons'])
look('girl-scout', 'The Girl Scout: a green uniform dress, a badge sash, a green beret, knee socks, brown pigtails',
     bodice='#3a7a3a', neck='high', shirt='#3a7a3a', sleeves='bodice', skirt='#3a7a3a', skirtHem=0.5, skirtFull=0.22, legs='stockings',
     stockings='#f4f4f0', shoes='#5a3a1a', skin='#e8c2a2', hair='#6b4a2a', hairdo='loose', sash='#a8d050', hat='#2a6a2a')
for i, e in enumerate(ENS_IDS):
    f = i < 6
    look(f'mourner-{i + 1}', 'A mourner: funeral black' + (', a veiled hat' if f else ', a black suit'),
         **(dict(bodice='#121214', neck='high', shirt='#121214', sleeves='bodice', skirt='#121214', skirtHem=0.25, skirtFull=0.28, legs='stockings',
                 stockings='#1a1a1a', hat='#0e0e10', extras=['veil'], veil='#101010') if f else
            dict(coat='#141418', tails='short', facing='#0e0e10', vest='#141418', shirt='#e8e8e8', breeches='#141418', legs='trousers', extras=['tie'], tie='#101010')),
         shoes='#0a0a0a', skin=SKINS[i], hair=HAIRS[i], hairdo='bun' if f else 'short')
    deadcols = ['#5a2a6a', '#2a6a5a', '#7a3a1a', '#3a4a7a', '#6a6a2a', '#2a5a2a', '#7a2a3a', '#4a2a7a', '#2a6a7a', '#6a4a2a', '#5a5a6a', '#3a7a4a']
    dc = deadcols[i]
    look(f'dead-{i + 1}', 'One of the dead: what they died in, gone grey and ragged, one strong colour left in it; grey-tinged skin',
         **(dict(bodice=dc, neck='low', shirt='#c8c0b8', sleeves='elbow', skirt=dc, skirtHem=0.3, skirtFull=0.3, hemband='#d8d0c8', legs='stockings', stockings='#8a8a90')
            if f else dict(coat=dc, tails=['long', 'short', 'none'][i % 3], facing='#c8c0b8', vest='#3a3a3a', shirt='#c8c0b8', breeches='#4a4a50', legs='trousers')),
         shoes='#2a2a2a', skin=DEAD[i % len(DEAD)], hair=['#d8d8d0', '#3a3a3a', '#6b4a2a', '#9a9a9a', '#2a1c14', '#c8b080'][i % 6], hairdo=['wild', 'loose', 'short', 'bun'][i % 4])
    look(f'mover-{i + 1}', 'A removal man: grey overalls, a cap, work gloves',
         coat='#6a7078', tails='none', facing='#5a6068', shirt='#a0a8b0', breeches='#6a7078', legs='boots', boots='#3a2a1a', gloves='#c8a060',
         skin=SKINS[i], hair=HAIRS[i], hairdo='short', hat='#3a4a6a', extras=['cap'])
    look(f'guest-{i + 1}', 'A dinner guest: cocktail clothes in jewel colours',
         **(dict(bodice=['#c01a4a', '#1a6ac0', '#d0a01a', '#6a1ac0', '#1ab06a', '#e06a1a'][i], neck='low', sleeves='skin', skirt=['#c01a4a', '#1a6ac0', '#d0a01a', '#6a1ac0', '#1ab06a', '#e06a1a'][i],
                 skirtHem=0.45, skirtFull=0.3, legs='stockings') if f else
            dict(coat=['#1a1a2a', '#3a1a1a', '#1a2a3a', '#2a1a3a', '#101010', '#3a2a1a'][i - 6], tails='short', facing='#0a0a0a', vest='#2a2a2a', shirt='#f4f4f4', breeches='#1a1a1a',
                 legs='trousers', extras=['bowtie'], tie='#0a0a0a')),
         shoes='#111111', skin=SKINS[i], hair=HAIRS[i], hairdo='bun' if f else 'short')
    look(f'wedding-dead-{i + 1}', 'A dead wedding guest: faded formal clothes, a red flower, grey skin',
         **(dict(bodice='#8a8090', neck='low', sleeves='elbow', skirt='#8a8090', skirtHem=0.05, skirtFull=0.38, hemband='#b01a2a', legs='stockings')
            if f else dict(coat='#3a3a44', tails='long', facing='#b01a2a', vest='#5a5a64', shirt='#d0ccc4', breeches='#3a3a44', legs='trousers', extras=['bowtie'], tie='#b01a2a')),
         shoes='#2a2a2a', skin=DEAD[i % len(DEAD)], hair=['#d8d8d0', '#3a3a3a', '#6b4a2a', '#9a9a9a', '#2a1c14', '#c8b080'][i % 6], hairdo=['bun', 'loose', 'short', 'wild'][i % 4])

# ======================================================================================================== THE STAGE: walk grids
FLOORS = json.load(open(A('assets', 'beetlejuice', 'floors.json')))


def blank():
    g = np.zeros((NZ, NX), bool)
    for j in range(NZ):
        Z = GZ0 + (j + 0.5) * CELL
        for i in range(NX):
            X = GX0 + (i + 0.5) * CELL
            if Z < 0.45 and abs(X) < 8.4: g[j, i] = True                    # the apron, in front of the portal
            elif 1.2 < Z < FACE and abs(X) < 6.5: g[j, i] = True             # between the portal and the sets
    return g


def ij(X, Z): return int((Z - GZ0) / CELL), int((X - GX0) / CELL)


def rect(g, x0, x1, z0, z1, v):
    j0, i0 = ij(min(x0, x1), min(z0, z1)); j1, i1 = ij(max(x0, x1), max(z0, z1))
    g[max(0, j0):min(NZ, j1 + 1), max(0, i0):min(NX, i1 + 1)] = v


def piece_map(g, name, face=FACE, raised=None):
    p = FLOORS['pieces'][name]; ys = {}
    for jj, row in enumerate(p['rows']):
        for ii, c in enumerate(row):
            if c != '.': continue
            X = p['x0'] + (ii + 0.5) * CELL; Z = face + (jj + 0.5) * CELL
            j, i = ij(X, Z)
            if 0 <= j < NZ and 0 <= i < NX:
                g[j, i] = True
                h = p['raised'].get(f'{ii},{jj}')
                if h: ys[(j, i)] = h
    # the band at the piece's own face is the set's edge: keep the deck in front open, its first row as the piece says
    return ys


def scene_grid(scene):
    g = blank(); ys = {}
    if scene == 'graveyard':
        rect(g, -6.5, 6.5, FACE, 5.0, True); rect(g, -1.4, 1.4, 5.0, 8.6, True)       # the open ground, the gap between the hills
        rect(g, -2.2, 2.2, 3.5, 5.8, False)                                          # the grave, its mound, the coffin, the stone
        rect(g, 2.4, 6.6, 5.0, 6.4, False); rect(g, -6.6, -2.4, 5.0, 6.4, False)      # headstones and crosses on the front hills
    elif scene.startswith('house-'):
        ys = piece_map(g, scene if scene != 'house-bj' else 'house-beetlejuice')
    elif scene == 'attic':
        ys = piece_map(g, 'attic'); rect(g, -2.4, 2.4, FACE, 4.2, True)              # the open floor before the junk wall
    elif scene == 'closet':
        rect(g, -3.9, 3.9, FACE + 0.2, FACE + 3.6, True); rect(g, -4.3, -1.4, FACE + 3.3, FACE + 4.6, False); rect(g, 1.9, 4.3, FACE + 3.6, FACE + 4.6, False)
    elif scene == 'bedroom':
        rect(g, -3.9, 3.9, FACE + 0.2, FACE + 4.0, True); rect(g, -3.7, -1.1, FACE + 1.5, FACE + 4.3, False); rect(g, 2.2, 3.8, FACE + 3.6, FACE + 4.6, False)
    elif scene == 'roof':
        ys = piece_map(g, 'roof')
    elif scene == 'exterior':
        rect(g, 4.6, 6.5, FACE, 8.0, True); rect(g, -6.5, -4.6, FACE, 8.0, True)
    elif scene == 'netherworld':
        rect(g, -5.0, 5.0, FACE + 0.1, FACE + 1.6, True); rect(g, -3.6, 3.6, FACE + 1.6, FACE + 3.4, True)
    elif scene in ('bare', 'curtain'):
        rect(g, -6.5, 6.5, -2.0, 12.0, True)
    return g, ys


GRIDS = {}


def grid(scene):
    if scene not in GRIDS: GRIDS[scene] = scene_grid(scene)
    return GRIDS[scene]


def free(scene, X, Z):
    g, _ = grid(scene); j, i = ij(X, Z)
    return 0 <= j < NZ and 0 <= i < NX and g[j, i]


def floor_y(scene, X, Z):
    _, ys = grid(scene); return ys.get(ij(X, Z), 0.0)


def snap(scene, X, Z, taken=(), sep=0.85):
    """the nearest free cell to (X, Z) at least `sep` from everyone already placed"""
    g, _ = grid(scene); best = None
    j0, i0 = ij(X, Z)
    for rr in range(0, 40):
        for dj in range(-rr, rr + 1):
            for di in (-rr, rr) if abs(dj) != rr else range(-rr, rr + 1):
                j, i = j0 + dj, i0 + di
                if 0 <= j < NZ and 0 <= i < NX and g[j, i]:
                    x, z = GX0 + (i + 0.5) * CELL, GZ0 + (j + 0.5) * CELL
                    if all(math.hypot(x - a, z - b) >= sep for a, b in taken):
                        d = math.hypot(x - X, z - Z)
                        if best is None or d < best[0]: best = (d, x, z)
        if best and best[0] <= (rr + 1) * CELL: break
    if not best: return X, Z
    return best[1], best[2]


def path_clear(scene, a, b):
    n = max(2, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1))
    return all(free(scene, a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(1, n))


def astar(scene, a, b):
    g, _ = grid(scene); s, t = ij(a[0], a[1]), ij(b[0], b[1])
    if not (0 <= s[0] < NZ and 0 <= s[1] < NX and 0 <= t[0] < NZ and 0 <= t[1] < NX): return None
    openq = [(0, s)]; came = {s: None}; cost = {s: 0}
    while openq:
        _, c = heapq.heappop(openq)
        if c == t: break
        for dj, di in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            n = (c[0] + dj, c[1] + di)
            if not (0 <= n[0] < NZ and 0 <= n[1] < NX): continue
            if not g[n] and n != t: continue
            nc = cost[c] + (1.414 if dj and di else 1)
            if nc < cost.get(n, 1e9):
                cost[n] = nc; came[n] = c; heapq.heappush(openq, (nc + math.hypot(t[0] - n[0], t[1] - n[1]), n))
    if t not in came: return None
    pts = []; c = t
    while c: pts.append(c); c = came[c]
    pts.reverse()
    w = [(GX0 + (p[1] + 0.5) * CELL, GZ0 + (p[0] + 0.5) * CELL) for p in pts]
    # string-pull: keep only the corners a straight walk needs
    out = [a]; k = 0
    while k < len(w) - 1:
        nxt = len(w) - 1
        while nxt > k + 1 and not path_clear(scene, out[-1], w[nxt]): nxt -= 1
        out.append(w[nxt]); k = nxt
    out[-1] = b
    return out[1:-1]


# the doors and the wings of each picture (scenery frame); an `off` waypoint stands just through it
WINGS = {'SR': (10.6, 2.8), 'SL': (-10.0, 2.85), 'SRapron': (9.2, -1.0), 'SLapron': (-9.2, -1.0)}
DOORS = {
    'graveyard': {'SR': (7.0, 4.5, 9.4, 4.5), 'SL': (-7.0, 4.5, -9.4, 4.5), 'gate': (0.0, 8.4, 0.0, 9.6), 'SRd': (6.3, 3.0, 10.6, 2.8), 'SLd': (-6.3, 3.0, -10.0, 2.9)},
    'house': {'front door': (1.6, 6.4, 1.6, 7.4), 'kitchen': (-2.8, 6.4, -2.8, 7.4), 'stair': (-0.6, 6.2, -0.6, 7.6), 'SRd': (6.3, 3.0, 10.6, 2.8), 'SLd': (-6.3, 3.0, -10.0, 2.9)},
    'attic': {'trapdoor': (0.0, 3.6, 0.0, 4.4), 'SRd': (6.3, 3.0, 10.6, 2.8), 'SLd': (-6.3, 3.0, -10.0, 2.9)},
    'closet': {'spiral': (0.0, 6.4, 0.0, 7.5), 'SRd': (6.3, 3.0, 10.6, 2.8), 'SLd': (-6.3, 3.0, -10.0, 2.9)},
    'bedroom': {'door': (2.2, 6.8, 2.2, 7.5), 'side door': (-3.6, 5.6, -4.6, 5.6), 'SRd': (6.3, 3.0, 10.6, 2.8), 'SLd': (-6.3, 3.0, -10.0, 2.9)},
    'roof': {'chimney': (4.6, 2.4, 9.0, 2.4), 'SRd': (6.3, 3.0, 10.6, 2.8), 'SLd': (-6.3, 3.0, -10.0, 2.9)},
    'exterior': {'front door': (0.0, 2.6, 0.0, 2.6), 'SRd': (6.3, 3.0, 10.6, 2.8), 'SLd': (-6.3, 3.0, -10.0, 2.9)},
    'netherworld': {'frames': (0.0, 6.2, 0.0, 7.6), 'SRd': (6.3, 3.0, 10.6, 2.8), 'SLd': (-6.3, 3.0, -10.0, 2.9)},
    'bare': {'SRd': (6.3, 3.0, 10.6, 2.8), 'SLd': (-6.3, 3.0, -10.0, 2.9), 'US': (0.0, 10.5, 0.0, 12.5)},
}


# THE WINGS (2026-12-22, Jack: "add wings to the stage"): an exit or entrance by the wings ('SRd', 'SLd') goes through the masking
# into the wing proper — the strip behind the tormentor and in front of the sets' lanes (stage right x 9.9 ... 14.5, stage left round
# the prompt desk), where they wait, seen from backstage and never from a seat. Each waiting spot is a SLOT held for the seconds a
# body is seen there (12 s after an exit, 30 s before an entrance: the page's windows; the rest of a long wait in the dressing rooms).
# (stage left is short: the prompt desk x -12.3 ... -10.5 against the wall, the pass door at -14, the attic parked from z 3.25)
WING_SLOTS = {'SR': [(round(9.95 + 0.62 * i, 2), z) for z in (2.95, 3.38) for i in range(8)],
              'SL': [(-9.95, 3.0), (-12.85, 2.95), (-10.0, 3.0 + 0.0)][:2]}
WING_OCC = {k: [[] for _ in v] for k, v in WING_SLOTS.items()}
SEEN_AFTER_EXIT, SEEN_BEFORE_ENTRY = 12.0, 30.0


def wing_slot(side, t0, t1, who):
    """the first slot of `side` free from t0 to t1 (absolute T), held for it; else the least used"""
    occ = WING_OCC[side]; best = None
    for i in sorted(range(len(occ)), key=lambda i: (H(who) + i) % len(occ) if side == 'SL' else i):
        if all(b <= t0 or a >= t1 for a, b in occ[i]): best = i; break
    if best is None: return None                     # (no place free: in the dressing rooms, unseen — the old off-point)
    occ[best].append((t0, t1))
    return WING_SLOTS[side][best]


def door_family(scene):
    return 'house' if scene.startswith('house') else scene if scene in DOORS else 'bare'


# ======================================================================================================== THE SHOW
SHOW = json.load(open(A('assets', 'beetlejuice-show.json')))
ITEMS = [it for a in SHOW['acts'] for it in a['items']]
IT = {it['id']: it for it in ITEMS}
for it in ITEMS:
    b = it.get('bpm')
    if b:
        while b < 96: b *= 2
        while b > 160: b /= 2
        it['danceBpm'] = round(b, 1)
SCENE_OF = {it['id']: ('house-bj' if it['scene'] == 'house-beetlejuice' else it['scene']) for it in ITEMS}
SCENE_OF['bj-101'] = 'curtain'; SCENE_OF['bj-201'] = 'curtain'
SCENE_OF['bj-104'] = 'house-maitland'; SCENE_OF['bj-112'] = 'attic'   # the change items: nobody is on until their new picture is

PATH = {a: [] for a in ALL}
NUMBERS = {}


def wp(who, item, at, X, Z, **kw):
    """a waypoint, given in the scenery frame (the design frame: FACE 3.0), stored in the stage frame (x = -X, z = -(Z + delta))"""
    sc = kw.pop('scene', None) or SCENE_OF[item]; y = floor_y(sc, X, Z) if not kw.get('off') else 0.0
    d = 0.0 if kw.get('off') else delta(sc)
    w = {'track': item, 'at': round(at, 2), 'x': round(-X, 3), 'z': round(-(Z + d), 3), '_X': X, '_Z': Z, '_sc': sc}
    if y > 0.06: w['y'] = round(y, 3)
    for k, v in kw.items():
        if v is None: continue
        w[k] = v
    PATH[who].append(w)
    return w


def last(who):
    return PATH[who][-1] if PATH[who] else None


def pos(who):
    w = last(who); return (w['_X'], w['_Z']) if w else None


def T_of(w): return IT[w['track']]['from'] + w['at']


def occupied(who, item, at):
    """where everyone else is about then: from what is written of their paths so far (the waypoint they stand at, or both ends
    of the walk they are on)"""
    T = IT[item]['from'] + at; out = []
    for a in ALL:
        if a == who or not PATH[a]: continue
        prev = nxt = None
        for w in PATH[a]:
            t = T_of(w)
            if t <= T + 1.5 and (prev is None or t >= T_of(prev)): prev = w
            elif t > T + 1.5 and (nxt is None or t < T_of(nxt)): nxt = w
        if prev is not None and not prev.get('off'): out.append((prev['_X'], prev['_Z']))
        if nxt is not None and not nxt.get('off') and T_of(nxt) - T < 20: out.append((nxt['_X'], nxt['_Z']))
    return out


def walk_to(who, item, at, X, Z, facing=None, scene=None, speed=SPEED, exact=False, **kw):
    """walk from wherever they are to (X, Z) (snapped to the nearest free floor no nearer than 0.85 m to anyone standing then),
    ARRIVING at `at`; corners round anything in the way. Moves the arrival later if the walk cannot be made in time (a run at
    most)."""
    sc = scene or SCENE_OF[item]
    if not exact and not kw.get('off'):
        X, Z = snap(sc, X, Z, occupied(who, item, at))
    p = pos(who); t0 = T_of(last(who)) if last(who) else None
    if p and not last(who).get('off'):
        via = [] if path_clear(sc, p, (X, Z)) else (astar(sc, p, (X, Z)) or [])
        pts = [p] + via + [(X, Z)]
        dist = sum(math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]) for k in range(len(pts) - 1))
        start = IT[item]['from'] + at - dist / speed
        if t0 is not None and start < t0 + 0.2:            # no time: run, and if even a run is too slow, arrive later
            need = dist / RUN
            if IT[item]['from'] + at - need < t0 + 0.2: at = t0 + 0.2 + need - IT[item]['from']
            speed = max(speed, dist / max(0.5, IT[item]['from'] + at - t0 - 0.2))
        acc = 0.0
        for k, v in enumerate(via):
            acc += math.hypot(v[0] - pts[k][0], v[1] - pts[k][1])
            tv = IT[item]['from'] + at - (dist - acc) / speed
            iv = locate(tv); wp(who, iv['id'], tv - iv['from'], v[0], v[1], dwell=0)
    return wp(who, item, at, X, Z, facing=facing, scene=sc, **kw)


def locate(T):
    for it in ITEMS:
        if it['from'] <= T < it['to']: return it
    return ITEMS[-1] if T >= ITEMS[-1]['from'] else ITEMS[0]


# THE WAYS OFF (2026-12-22, the wings): nobody vanishes where a seat can see. A door with a place behind it hidden from every seat
# (found from the page's sight lines: MIDTOWN.carolMorsani.show.sight(probe)) goes there; every other door — and the wings — goes
# through the door, along behind the set to its side and out through the legs to a waiting place in the wing (WING_SLOTS), where the
# body is seen from backstage and goes on to the dressing rooms out of every seat's sight. Places in the scenery frame (no shift).
OFF_HIDE = {('graveyard', 'gate'): [(2.4, 9.8), (-2.4, 9.8)], ('house', 'front door'): [(6.0, 8.9)], ('house', 'kitchen'): [(-6.0, 8.9)],
            ('house', 'stair'): [(-6.0, 9.4)], ('exterior', 'front door'): [(0.0, 9.9)], ('attic', 'trapdoor'): [(-4.8, 6.4)]}


def way_off(who, item, door, t0, t1):
    """(door point, route behind the set — scenery frame —, off place, seen, side) for a door used at absolute times t0 … t1"""
    sc = SCENE_OF[item]; fam_name = door_family(sc); fam = DOORS[fam_name]
    dx, dz, ox, oz = fam.get(door, fam['SRd']); d = delta(sc); DZ = dz + d
    hide = OFF_HIDE.get((fam_name, door))
    if hide:
        h = hide[H(who) % len(hide)]
        return (dx, dz), [(dx, DZ + 0.9)] if math.hypot(h[0] - dx, h[1] - DZ) > 1.2 else [], h, None, None
    side = door[:2] if door in ('SRd', 'SLd') else ('SR' if dx >= 0 else 'SL')
    route = [] if door in ('SRd', 'SLd') else [(dx, DZ + 0.9), ((1 if side == 'SR' else -1) * 6.5, max(3.3, DZ + 0.9))]
    sl = wing_slot(side, t0, t1, who)
    if sl: return (dx, dz), route, sl, 1, side
    return (dx, dz), route, WINGS[side], 0, side


def _route_len(pts):
    return sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:]))


def enter(who, item, at, door, X, Z, facing=0, **kw):
    """come on through a door or from a wing: from the waiting place (or the hidden place behind the set), along behind it, in"""
    sc = SCENE_OF[item]; d = delta(sc); fam = DOORS[door_family(sc)]
    dx, dz = fam.get(door, fam['SRd'])[:2]
    t_in = max(0.0, at - (math.hypot(X - dx, Z - dz) / SPEED) - 1.6)
    (dx, dz), route, (ox, oz), seen, side = way_off(who, item, door, IT[item]['from'] + t_in - SEEN_BEFORE_ENTRY - 6.0, IT[item]['from'] + t_in + 1.5)
    pts = [(ox, oz)] + list(reversed(route)) + [(dx, dz + d)]
    lead = max(1.5, _route_len(pts) / 1.6)
    t_off = max(0.0, t_in + 1.2 - lead)
    wp(who, item, t_off, ox, oz, off=True, door=door, seen=seen)
    acc = 0.0
    for a, b in zip(pts, pts[1:-1]):
        acc += math.hypot(b[0] - a[0], b[1] - a[1]); wp(who, item, t_off + lead * acc / max(1e-6, _route_len(pts)), b[0], b[1] - d, dwell=0)
    wp(who, item, t_off + lead, dx, dz, dwell=0)
    return walk_to(who, item, at, X, Z, facing=facing, **kw)


def leave(who, item, at, door):
    sc = SCENE_OF[item]; d = delta(sc)
    (dx, dz), route, (ox, oz), seen, side = way_off(who, item, door, IT[item]['from'] + at - 0.5, IT[item]['from'] + at + SEEN_AFTER_EXIT + 0.5)
    pts = [(dx, dz + d)] + route + [(ox, oz)]
    lead = max(1.0, _route_len(pts) / 1.6)
    walk_to(who, item, at - lead, dx, dz, dwell=0, exact=True)
    arr = last(who)['at']                                        # (the walk to the door may have arrived late: the way off follows it)
    if arr > at - lead + 1e-6: at = min(arr + max(lead * 0.7, _route_len(pts) / RUN), IT[item]['seconds'] - 0.05)
    lead = at - max(arr, at - lead)
    acc = 0.0
    for a, b in zip(pts, pts[1:-1]):
        acc += math.hypot(b[0] - a[0], b[1] - a[1]); wp(who, item, at - lead + lead * acc / max(1e-6, _route_len(pts)), b[0], b[1] - d, dwell=0)
    wp(who, item, at, ox, oz, off=True, door=door, seen=seen)


def gone(who, item, at=0.0):
    """unseen offstage from here (a dressing room); no walk shown"""
    if last(who) and last(who).get('off'):
        return
    wp(who, item, at, 10.6 if R.random() < 0.5 else -10.0, 2.85, off=True)


# ---------------------------------------------------------------------------------------------- staging vocabulary
ENERGY_MOVES = {
    5: ['jump', 'kick', 'step-touch', 'grapevine', 'arm-sweep', 'spin-half', 'stomp', 'shimmy', 'clap', 'reach-up'],
    4: ['step-touch', 'two-step', 'bounce', 'grapevine', 'clap', 'arm-sweep', 'point', 'spin-half'],
    3: ['sway', 'step-touch', 'bounce', 'reach-up', 'point', 'two-step'],
    2: ['sway', 'breath', 'slow-walk', 'arm-sweep'],
}


def formation(kind, n, cx=0.0, cz=4.0, w=9.0, d=3.0):
    """n places in the scenery frame (x stage right +, z upstage +), front of the formation toward the house"""
    out = []
    if n == 0: return out
    if kind == 'line':
        for k in range(n): out.append((cx - w / 2 + w * (k + 0.5) / n, cz))
    elif kind == 'two-lines':
        a = (n + 1) // 2
        for k in range(n): r = k // a; m = k % a; out.append((cx - w / 2 + w * (m + 0.5 + 0.5 * r) / (a + 0.5), cz + r * 1.4))
    elif kind == 'wedge':
        for k in range(n): s = 1 if k % 2 else -1; r = (k + 1) // 2; out.append((cx + s * r * 1.15, cz + r * 0.9))
    elif kind == 'arc':
        for k in range(n): a = math.pi * (0.15 + 0.7 * (k + 0.5) / n); out.append((cx + w / 2 * math.cos(a), cz + d * math.sin(a) * 0.8))
    elif kind == 'diagonal':
        for k in range(n): u = (k + 0.5) / n; out.append((cx - w / 2 + w * u, cz + d * (u - 0.5)))
    elif kind == 'clusters':
        cs = [(-w / 3, 0.2), (0, d * 0.6), (w / 3, 0.2)]
        for k in range(n): c = cs[k % 3]; r = k // 3; out.append((cx + c[0] + 0.9 * math.cos(r * 2.1), cz + c[1] + 0.8 * math.sin(r * 2.1)))
    elif kind == 'circle':
        for k in range(n): a = 2 * math.pi * k / n; out.append((cx + w / 2 * math.cos(a), cz + d / 2 * math.sin(a)))
    return out


def place_group(scene, ids, spots, taken):
    res = {}
    for who, (x, z) in zip(ids, spots):
        X, Z = snap(scene, x, z, taken)
        taken.append((X, Z)); res[who] = (X, Z)
    return res


def number(item, lead, chorus, kinds, lead_spot=(0.0, 2.3), partners=(), energy=None, idea='', moves=None, lmoves=None):
    """a song: the leads downstage, the chorus through a run of formations, each held a phrase of 16 counts and travelled
    between in 4; everyone on the move or dancing, never standing still through it"""
    it = IT[item]; sc = SCENE_OF[item]; bpm = it.get('danceBpm') or 120.0; beat = 60.0 / bpm
    phrase = 16 * beat; trav = 4 * beat
    E = energy or it['energy']
    moves = moves or ENERGY_MOVES[max(2, min(5, E))]
    n_ph = max(1, int((it['seconds'] - 4) // phrase))
    secs = []
    zc = 4.0 if sc in ('graveyard', 'bare') else (2.1 if sc in ('roof', 'attic', 'exterior') else 3.9)
    width = 9.5 if sc in ('graveyard', 'bare', 'netherworld') else 8.0
    t = 2.0
    for k in range(n_ph):
        kind = kinds[k % len(kinds)]
        taken = []
        lead_pos = {}
        for li, who in enumerate(lead):
            off = (li - (len(lead) - 1) / 2) * 1.3
            lx = lead_spot[0] + off + (0.8 * math.sin(k * 1.7 + li) if E >= 3 else 0)
            X, Z = snap(sc, lx, lead_spot[1] + 0.3 * math.cos(k + li), taken)
            taken.append((X, Z)); lead_pos[who] = (X, Z)
        spots = formation(kind, len(chorus), 0.0, zc + 0.8, width, 3.0)
        cpos = place_group(sc, chorus, spots, taken)
        at = min(it['seconds'] - 1.0, t + trav)
        mv = moves[k % len(moves)]
        for who, (X, Z) in list(lead_pos.items()) + list(cpos.items()):
            if last(who) and T_of(last(who)) > it['from'] + at - 1.0: continue
            leadmv = who in lead
            m = (lmoves[k % len(lmoves)] if leadmv and lmoves else ['sway', 'point', 'arm-sweep', 'reach-up', 'spin-half', 'beckon'][k % 6] if leadmv and E < 5 else
                 ['arm-sweep', 'kick', 'point', 'spin-half', 'jump', 'reach-up'][k % 6] if leadmv else mv)
            # (the wiring's restaging, 2026-12-22) the chorus cheats in toward the centre, the leads to each other a little — and both
            # out to the house; partners face each other on every other phrase only, so nobody plays a whole number in profile
            facing = round(max(-18.0, min(18.0, X * 3.0)), 1) if not leadmv else round(max(-12.0, min(12.0, -X * 4.0)), 1) if len(lead) > 1 else 0.0
            for a, b in partners:
                if who in (a, b) and k % 2 == 1:
                    o = b if who == a else a
                    oth = lead_pos.get(o) or cpos.get(o)
                    if oth: facing = round(math.degrees(math.atan2(-(oth[0] - X), -(oth[1] - Z))) * 0.75, 1); m = 'sway' if E < 4 else 'two-step'
            walk_to(who, item, at, X, Z, facing=facing, move=m, mirror=bool((H(who) + k) % 2), dwell=max(0.5, phrase - trav - 0.3))
        secs.append({'phrase': k + 1, 'from': round(t, 2), 'to': round(min(it['seconds'], t + phrase), 2), 'formation': kind,
                     'chorusMove': mv, 'leads': {w: [round(-p[0], 2), round(-p[1], 2)] for w, p in lead_pos.items()}})
        t += phrase
    NUMBERS[item] = {'title': it['title'], 'bpm': bpm, 'bpmFromRecording': it.get('bpm'), 'bpmStrength': it.get('bpmStrength'),
                     'energy': E, 'idea': idea, 'lead': list(lead), 'chorus': list(chorus), 'partners': [list(p) for p in partners],
                     'phraseSeconds': round(phrase, 2), 'phrases': secs}


def scene_talk(item, people, spots, beats=6, idea=''):
    """a spoken scene: the speakers placed by the story, then they shift every so often (a cross, a turn to the other)"""
    it = IT[item]; sc = SCENE_OF[item]
    taken = []; P = {}
    for who, (x, z) in zip(people, spots):
        X, Z = snap(sc, x, z, taken); taken.append((X, Z)); P[who] = (X, Z)
    n = max(1, min(beats, int(it['seconds'] // 18)))
    for k in range(n):
        at = 3.0 + (it['seconds'] - 6.0) * k / max(1, n)
        taken = []
        for who in people:
            if last(who) and T_of(last(who)) > it['from'] + at + 1.5 - 0.5: continue
            x, z = P[who]
            if k:
                x += 0.9 * math.sin(k * 2.3 + len(who)); z += 0.5 * math.cos(k * 1.7 + len(who))
            X, Z = snap(sc, x, z, taken); taken.append((X, Z))
            others = [o for o in people if o != who]
            if others:
                ox, oz = P[others[(k + len(who)) % len(others)]]
                face = round(math.degrees(math.atan2(-(ox - X), -(oz - Z))) * 0.6, 1)
            else: face = 0.0
            walk_to(who, item, at + 1.5, X, Z, facing=face, do='talk' if (k + people.index(who)) % 2 == 0 else 'listen', dwell=None)


# ======================================================================================================== THE EVENING
def everyone_off(item, at=0.0, who=None):
    for a in (who or ALL):
        if last(a) and not last(a).get('off'): leave(a, item, at + 2.5 + R.random() * 2, 'SRd' if pos(a)[0] > 0 else 'SLd')



def wedding():
    """Creepy Old Guy (bj-216), restaged at the wiring (2026-12-22; the preparation had the guests in two plain lines facing upstage).
    A wedding of the dead in four parts, each a run of 16-count phrases on the song's beat:
      I   the aisle: the twelve dead in couples down two diagonal rows that open upstage (a V), turned in across the aisle and out to
          the house; Otho, the officiant, at its head; Beetlejuice leads Lydia, in red, slowly down it from the house's stair to centre;
      II  the dance: the couples break into a ring round the bride and groom, partners turned to each other, a two-step; the
          bride and groom face each other at its heart; Otho blesses from upstage;
      III the number: everyone out front in a wedge behind the two leads, the whole company in unison, a new move each phrase;
      IV  the tableau: the dead down on one knee round them, the leads' arms up.
    The Maitlands and the Deetzes are pushed to the edges, turned in to watch."""
    item = 'bj-216'; it = IT[item]; sc = SCENE_OF[item]; bpm = it.get('danceBpm') or 120.0; beat = 60.0 / bpm; ph = 16 * beat; trav = 4 * beat
    L = it['seconds']; n = max(4, int((L - 4) // ph)); cut = [0, max(1, round(n * 0.25)), max(2, round(n * 0.55)), max(3, round(n * 0.85)), n]
    couples = [(ENS_W[k], ENS_M[k]) for k in range(6)]; secs = []
    def face_to(X, Z, tx, tz, k=1.0): return round(math.degrees(math.atan2(-(tx - X), -(tz - Z))) * k, 1)
    # the guests come on into the aisle's rows while the scene before ends
    for j, (w, m) in enumerate(couples):
        for side, who in ((-1, w), (1, m)):
            X, Z = side * (1.3 + 0.55 * j), 2.6 + 0.62 * j
            enter(who, item, 6.0 + j * 0.9 + (0.4 if side > 0 else 0), 'SLd' if side < 0 else 'SRd', X, Z, facing=round(-side * 55.0, 1), move='sway', dwell=8.0)
    enter('otho', item, 12.0, 'front door', 0.0, 6.4, facing=0.0)
    for w, x in (('adam', -5.4), ('barbara', -4.7), ('charles', 4.7), ('delia', 5.4)):
        walk_to(w, item, 15.0, x, 4.6, facing=round(-math.copysign(40.0, x), 1), move='breath', dwell=L - 25)
    t = 2.0
    for k in range(n):
        at = min(L - 1.0, t + trav); part = 0 if k < cut[1] else 1 if k < cut[2] else 2 if k < cut[3] else 3; taken = []
        if part == 0:      # the aisle: the leads walk down it, a little each phrase
            u = (k + 1) / cut[1]
            for who, dx in (('beetlejuice', 0.45), ('lydia', -0.45)):
                X, Z = snap(sc, dx, 6.2 - (6.2 - 2.1) * u, taken); taken.append((X, Z))
                walk_to(who, item, at, X, Z, facing=0.0 if u < 1 else face_to(X, Z, -dx, Z, 0.7), speed=0.7, move=None if u < 1 else 'sway', dwell=max(0.5, ph - trav - 0.3))
            for j, (w, m) in enumerate(couples):
                for side, who in ((-1, w), (1, m)):
                    X, Z = snap(sc, side * (1.3 + 0.55 * j), 2.6 + 0.62 * j, taken); taken.append((X, Z))
                    walk_to(who, item, at, X, Z, facing=round(-side * 55.0, 1), move=['sway', 'breath', 'arm-sweep'][k % 3], mirror=side > 0, dwell=max(0.5, ph - trav - 0.3))
            walk_to('otho', item, at, *snap(sc, 0.0, 6.4, taken), facing=0.0, move='arm-sweep' if k % 2 else 'breath', dwell=max(0.5, ph - trav - 0.3))
            form = 'aisle'
        elif part == 1:    # the dance: couples in a ring round the bride and groom
            for who, dx in (('beetlejuice', 0.5), ('lydia', -0.5)):
                X, Z = snap(sc, dx, 3.4, taken); taken.append((X, Z)); walk_to(who, item, at, X, Z, facing=face_to(X, Z, -dx, 3.4, 0.8), move='sway', dwell=max(0.5, ph - trav - 0.3))
            for j, (w, m) in enumerate(couples):
                a = math.pi * (0.08 + 0.84 * j / 5) + (k - cut[1]) * 0.35
                cx, cz = 3.9 * math.cos(a), 3.4 + 1.9 * math.sin(a)
                for who, d in ((w, -0.38), (m, 0.38)):
                    tx, tz = cx + d * math.sin(a), cz - d * math.cos(a)
                    X, Z = snap(sc, tx, tz, taken, sep=0.6); taken.append((X, Z))
                    walk_to(who, item, at, X, Z, facing=face_to(X, Z, cx - d * math.sin(a), cz + d * math.cos(a), 0.8), move='two-step' if (k + j) % 2 else 'sway', mirror=d > 0, dwell=max(0.5, ph - trav - 0.3))
            walk_to('otho', item, at, *snap(sc, 0.0, 6.0, taken), facing=0.0, move='arm-sweep', dwell=max(0.5, ph - trav - 0.3))
            form = 'ring of couples'
        else:              # the number, then the tableau: a wedge out front behind the leads
            for who, dx in (('beetlejuice', 0.55), ('lydia', -0.55)):
                X, Z = snap(sc, dx, 1.9, taken); taken.append((X, Z))
                walk_to(who, item, at, X, Z, facing=round(-dx * 14, 1), move=(['point', 'arm-sweep', 'strut', 'spin-half', 'reach-up'][k % 5] if part == 2 else 'reach-up'), mirror=dx < 0, dwell=max(0.5, ph - trav - 0.3))
            spots = formation('wedge', 13, 0.0, 2.9, 9.0, 3.0)
            for who, (x, z) in zip(['otho'] + [p for c in couples for p in c], spots):
                X, Z = snap(sc, x, z, taken); taken.append((X, Z))
                mv = (['step-touch', 'arm-sweep', 'shimmy', 'jazz-roll', 'clap', 'kick'][k % 6] if part == 2 else ('kneel' if who != 'otho' else 'arm-sweep'))
                walk_to(who, item, at, X, Z, facing=round(max(-15.0, min(15.0, X * 3.0)), 1), move=mv, mirror=bool(H(who) % 2), dwell=max(0.5, ph - trav - 0.3))
            form = 'wedge' if part == 2 else 'tableau'
        secs.append({'phrase': k + 1, 'from': round(t, 2), 'to': round(min(L, t + ph), 2), 'formation': form, 'part': ['the aisle', 'the dance', 'the number', 'the tableau'][part]})
        t += ph
    NUMBERS[item] = {'title': it['title'], 'bpm': bpm, 'bpmFromRecording': it.get('bpm'), 'bpmStrength': it.get('bpmStrength'), 'energy': it['energy'],
                     'idea': 'The wedding of the dead: an aisle of couples, Beetlejuice leading Lydia in red down it, a ring dance round them, the whole company out front, a tableau (wedding(), restaged at the wiring).',
                     'lead': ['beetlejuice', 'lydia'], 'chorus': ENS_IDS + ['otho'], 'partners': [['beetlejuice', 'lydia']] + [list(c) for c in couples], 'phraseSeconds': round(ph, 2), 'phrases': secs}


def stage():
    # ----- ACT ONE
    for a in ALL: wp(a, 'bj-101', 0.0, 10.6 if H(a) % 2 else -10.0, 2.85, off=True)
    # Prologue: Invisible — the funeral: Lydia DSC by the coffin, Charles a step behind, the mourners in an arc upstage of the grave
    enter('lydia', 'bj-102', 14.0, 'SLd', -1.6, 2.6, facing=10)
    enter('charles', 'bj-102', 16.0, 'SLd', -3.0, 3.2, facing=-20)
    for k, e in enumerate(ENS_IDS):
        x, z = formation('arc', 12, 0.0, 6.4, 12.0, 3.0)[k]
        enter(e, 'bj-102', 18.0 + k * 0.7, 'gate' if abs(x) < 3 else ('SR' if x > 0 else 'SL'), x, z, facing=0)
    number('bj-102', ['lydia'], [], ['line'], lead_spot=(-0.4, 2.4), energy=2, idea='A funeral that does not hear her: Lydia sings to the house over the coffin; the mourners sway, umbrellas of grief.')
    for k, e in enumerate(ENS_IDS):   # the mourners hold their arc, swaying
        x, z = formation('arc', 12, 0.0, 6.4, 12.0, 3.0)[k]
        X, Z = snap('graveyard', x, z, [])
        walk_to(e, 'bj-102', 60.0, X, Z, move='sway', dwell=150.0)
    leave('charles', 'bj-102', 225.0, 'SLd'); leave('lydia', 'bj-102', 228.0, 'SLd')
    # The Whole "Being Dead" Thing — Beetlejuice up out of the grave; the mourners become the dead
    enter('beetlejuice', 'bj-103', 3.0, 'gate', 0.6, 3.0, facing=0)
    number('bj-103', ['beetlejuice'], ENS_IDS, ['clusters', 'wedge', 'line', 'two-lines', 'diagonal', 'arc'], lead_spot=(0.0, 1.8), moves=['shoulder-pop', 'jazz-roll', 'strut', 'head-bob', 'wall-ooze', 'chest-pump', 'make-it-rain', 'step-touch'], lmoves=['strut', 'point', 'beckon', 'arm-sweep', 'spin-half', 'finger-wag'], idea='Beetlejuice takes the stage and the audience; the dead pour out of the hills and turn the funeral into a party.')
    everyone_off('bj-103', IT['bj-103']['seconds'] - 9)
    # the house slides on: the Maitlands come home
    enter('barbara', 'bj-104', 80.0, 'front door', 0.8, 4.2, facing=0)
    enter('adam', 'bj-104', 84.0, 'kitchen', -1.4, 4.4, facing=30)
    scene_talk('bj-104', ['barbara', 'adam'], [(0.8, 4.2), (-1.4, 4.4)], beats=2)
    number('bj-105', ['adam', 'barbara'], [], ['line'], lead_spot=(0.0, 3.4), partners=[('adam', 'barbara')], energy=3, idea='A couple at home who are not quite ready: a soft-shoe round the living room.')
    scene_talk('bj-106', ['adam', 'barbara'], [(-0.8, 3.6), (0.8, 3.6)], beats=4, idea='15:51 the floor gives way: they fall; 15:56 they get up dead.')
    for w in ('adam', 'barbara'):
        walk_to(w, 'bj-106', 8.0, *pos(w), move='kneel', dwell=4.0)
    enter('beetlejuice', 'bj-107', 2.0, 'stair', 0.0, 2.6, facing=0)
    dead6 = ENS_IDS[:3] + ENS_IDS[6:9]
    for k, e in enumerate(dead6): enter(e, 'bj-107', 6.0 + k, 'SRd' if k % 2 else 'SLd', [-5, 5, -4, 4, -3, 3][k], 2.4)
    walk_to('adam', 'bj-107', 10.0, -3.0, 3.8, move='breath', dwell=90.0); walk_to('barbara', 'bj-107', 10.0, 3.0, 3.8, move='breath', dwell=90.0)
    number('bj-107', ['beetlejuice'], dead6, ['line', 'wedge', 'clusters'], lead_spot=(0.0, 1.9), moves=['head-bob', 'shoulder-pop', 'sway', 'point', 'jazz-roll'], lmoves=['beckon', 'air-quotes', 'point', 'shoo', 'arm-sweep'], idea='Beetlejuice explains being dead to the newly dead, with a backing line of the long dead.')
    everyone_off('bj-107', IT['bj-107']['seconds'] - 6, ['beetlejuice'] + dead6)
    # the Deetzes move in: the removal men with boxes, Delia directing, Charles on the phone, Lydia apart
    enter('delia', 'bj-108', 6.0, 'front door', 1.0, 3.6, facing=0)
    enter('charles', 'bj-108', 9.0, 'front door', 2.2, 4.2, facing=-30)
    enter('lydia', 'bj-108', 14.0, 'front door', -3.2, 2.6, facing=20)
    walk_to('adam', 'bj-108', 20.0, -4.6, 4.6, dwell=100); walk_to('barbara', 'bj-108', 20.0, -3.8, 5.0, dwell=100)
    scene_talk('bj-108', ['delia', 'charles', 'lydia'], [(1.0, 3.6), (2.2, 4.2), (-3.2, 2.6)], beats=5)
    movers = ENS_M[:4]
    for k, e in enumerate(movers):
        for r in range(2):
            t0 = 8.0 + r * 30 + k * 6
            enter(e, 'bj-109' if r else 'bj-108', t0 + 6 if r else t0 + 60, 'front door', [-4.0, 3.6, -2.6, 4.4][k], [4.6, 4.8, 3.0, 3.0][k], do='carry', facing=0)
            leave(e, 'bj-109', min(80.0, t0 + 20 + (12 if r else 0)), 'SRd' if k % 2 else 'SLd')
    walk_to('charles', 'bj-109', 20.0, 3.2, 4.0, do='phone', dwell=50)
    walk_to('lydia', 'bj-109', 30.0, -2.4, 2.4, move='sway', dwell=40)
    number('bj-109', ['delia'], [], ['line'], lead_spot=(1.0, 3.0), energy=3, idea='Delia conducts the furniture; the Maitlands dodge it.')
    scene_talk('bj-110', ['lydia', 'charles', 'delia', 'adam', 'barbara'], [(-1.0, 2.6), (1.8, 3.0), (3.2, 4.0), (-4.2, 4.6), (-3.4, 5.2)], beats=8)
    leave('delia', 'bj-110', IT['bj-110']['seconds'] - 4, 'front door'); leave('charles', 'bj-110', IT['bj-110']['seconds'] - 2, 'kitchen')
    walk_to('adam', 'bj-111', 30.0, -4.2, 5.2, move='breath', dwell=150); walk_to('barbara', 'bj-111', 30.0, 3.8, 5.0, move='breath', dwell=150)
    number('bj-111', ['lydia'], [], ['line'], lead_spot=(-0.4, 2.4), energy=2, idea='Lydia alone at the foot of the stair, to her mother; the Maitlands watch, unseen.')
    leave('lydia', 'bj-111', IT['bj-111']['seconds'] - 2, 'stair')
    leave('adam', 'bj-111', IT['bj-111']['seconds'] - 1, 'SLd'); leave('barbara', 'bj-111', IT['bj-111']['seconds'] - 1, 'SRd')
    # the attic: the Maitlands hide; Beetlejuice's scare lesson
    enter('adam', 'bj-112', 40.0, 'trapdoor', -0.8, 2.4); enter('barbara', 'bj-112', 42.0, 'trapdoor', 0.8, 2.4)
    scene_talk('bj-112', ['adam', 'barbara'], [(-0.8, 2.4), (0.8, 2.4)], beats=2)
    enter('beetlejuice', 'bj-113', 2.0, 'SLd', -3.0, 1.8)
    dead6b = ENS_IDS[3:6] + ENS_IDS[9:12]
    for k, e in enumerate(dead6b): enter(e, 'bj-113', 10.0 + k, 'SRd' if k % 2 else 'SLd', [-5, 5, -4, 4, -2.5, 2.5][k], 2.0)
    number('bj-113', ['beetlejuice', 'adam', 'barbara'], dead6b, ['line', 'clusters', 'wedge', 'two-lines'], lead_spot=(0.0, 1.6), moves=['wall-ooze', 'stomp', 'beckon', 'jazz-roll', 'shoo', 'point'], lmoves=['point', 'stomp', 'beckon', 'arm-sweep', 'shoo', 'finger-wag'], idea='A scaring masterclass: Beetlejuice demonstrates, the Maitlands try and fail; the dead play the victims.')
    everyone_off('bj-113', IT['bj-113']['seconds'] - 6, dead6b)
    scene_talk('bj-114', ['beetlejuice', 'adam', 'barbara'], [(0.0, 1.8), (-2.0, 2.2), (2.0, 2.2)], beats=6)
    for w in ('beetlejuice', 'adam', 'barbara'): leave(w, 'bj-114', IT['bj-114']['seconds'] - 3, 'SLd' if pos(w)[0] < 0 else 'SRd')
    # the closet: the spiral door
    enter('adam', 'bj-115', 12.0, 'SLd', -1.6, 4.4); enter('barbara', 'bj-115', 14.0, 'SLd', 1.0, 4.8)
    enter('lydia', 'bj-115', 70.0, 'SRd', 2.8, 3.6)
    scene_talk('bj-115', ['adam', 'barbara', 'lydia'], [(-1.6, 4.4), (1.0, 4.8), (2.8, 3.6)], beats=5)
    leave('adam', 'bj-115', IT['bj-115']['seconds'] - 3, 'spiral'); leave('barbara', 'bj-115', IT['bj-115']['seconds'] - 2, 'spiral')
    enter('delia', 'bj-116', 4.0, 'SRd', 2.2, 4.0)
    number('bj-116', ['lydia', 'delia'], [], ['line'], lead_spot=(0.0, 3.8), energy=3, idea='Lydia and Delia circle each other, never quite meeting.')
    enter('charles', 'bj-117', 4.0, 'SRd', 3.4, 3.4)
    scene_talk('bj-117', ['lydia', 'delia', 'charles'], [(-1.0, 3.6), (1.6, 4.0), (3.4, 3.4)], beats=2)
    for w in ('lydia', 'delia', 'charles'): leave(w, 'bj-117', IT['bj-117']['seconds'] - 1, 'SRd')
    # the attic again: Lydia finds them
    enter('adam', 'bj-118', 8.0, 'trapdoor', -1.2, 2.2); enter('barbara', 'bj-118', 9.0, 'trapdoor', 1.0, 2.2)
    enter('lydia', 'bj-118', 20.0, 'SRd', 3.6, 1.8)
    scene_talk('bj-118', ['adam', 'barbara', 'lydia'], [(-1.2, 2.2), (1.0, 2.2), (3.0, 1.8)], beats=7)
    for w in ('adam', 'barbara', 'lydia'): leave(w, 'bj-118', IT['bj-118']['seconds'] - 2, 'SLd' if w != 'lydia' else 'SRd')
    # the bedroom
    enter('lydia', 'bj-119', 12.0, 'door', 0.8, 4.4); enter('charles', 'bj-119', 40.0, 'door', 2.0, 4.0)
    scene_talk('bj-119', ['lydia', 'charles'], [(0.6, 4.4), (2.0, 4.0)], beats=5)
    leave('charles', 'bj-119', 150.0, 'door')
    walk_to('lydia', 'bj-119', 200.0, 0.4, 3.4, move='breath', dwell=8)
    # the roof: Invisible (reprise), the Maitlands, the deal, Say My Name
    walk_to('lydia', 'bj-120', 30.0, 3.2, 2.4, facing=-30)
    number('bj-120', ['lydia'], [], ['line'], lead_spot=(2.4, 2.4), energy=2, idea='At the roof\'s edge, alone, the moon behind.')
    enter('adam', 'bj-121', 4.0, 'SLd', -1.6, 2.2); enter('barbara', 'bj-121', 5.0, 'SLd', -0.2, 2.4)
    scene_talk('bj-121', ['lydia', 'adam', 'barbara'], [(2.6, 2.4), (-1.6, 2.2), (0.0, 2.6)], beats=4)
    enter('beetlejuice', 'bj-122', 3.0, 'chimney', 4.4, 2.0)
    walk_to('adam', 'bj-122', 20.0, -4.6, 2.2, move='breath', dwell=140); walk_to('barbara', 'bj-122', 20.0, -3.2, 2.6, move='breath', dwell=140)
    number('bj-122', ['beetlejuice', 'lydia'], [], ['line'], lead_spot=(1.2, 1.8), partners=[('beetlejuice', 'lydia')], idea='He circles her across the roofline; she nearly says it.')
    number('bj-123', ['beetlejuice', 'lydia', 'adam', 'barbara'], [], ['line'], lead_spot=(0.0, 1.6), idea='Three times, his name, the four of them across the front of the roof.')
    for w in ('beetlejuice', 'lydia', 'adam', 'barbara'): leave(w, 'bj-123', IT['bj-123']['seconds'] - 1, 'SRd' if pos(w)[0] > 0 else 'SLd')
    # the dinner party, and Day-O
    guests4 = ENS_W[:2] + ENS_M[:2]
    for k, w in enumerate(['charles', 'delia', 'otho', 'maxie', 'maxine'] + guests4):
        enter(w, 'bj-124', 8.0 + 3 * k, 'front door', [2.4, 0.8, -1.2, 3.6, 2.0, -3.6, -2.4, 4.6, -4.6][k], [4.0, 3.6, 3.4, 3.0, 2.6, 4.6, 2.4, 4.4, 3.0][k])
    enter('lydia', 'bj-124', 60.0, 'stair', -3.0, 2.4)
    scene_talk('bj-124', ['charles', 'delia', 'otho', 'maxie', 'maxine', 'lydia'], [(2.4, 4.0), (0.8, 3.6), (-1.2, 3.4), (3.6, 3.0), (2.0, 2.6), (-3.0, 2.4)], beats=8)
    for k, e in enumerate([x for x in ENS_IDS if x not in guests4]):
        enter(e, 'bj-125', 40.0 + k * 1.5, 'SRd' if k % 2 else 'SLd', [-5, 5, -4, 4, -3, 3, -2, 2][k], 2.0)
    enter('adam', 'bj-125', 20.0, 'kitchen', -3.6, 4.8); enter('barbara', 'bj-125', 21.0, 'front door', 3.6, 4.8)
    walk_to('adam', 'bj-125', 60.0, -5.0, 4.6, move='point', dwell=160); walk_to('barbara', 'bj-125', 60.0, 5.0, 4.6, move='point', mirror=True, dwell=160)
    number('bj-125', ['delia', 'charles', 'otho', 'maxie', 'maxine'], ['lydia'] + ENS_IDS, ['line', 'two-lines', 'wedge', 'circle', 'diagonal', 'clusters', 'line'],
           lead_spot=(0.0, 2.0), partners=[('maxie', 'maxine'), ('charles', 'delia')], moves=['sway', 'step-touch', 'shimmy', 'tootsie-roll', 'bounce', 'arm-sweep', 'clap'], lmoves=['shimmy', 'sway', 'arm-sweep', 'step-touch', 'bounce', 'reach-up'], idea='The dinner guests possessed: they cannot stop dancing; the Maitlands, unseen, work them like puppets from the edges; the dead join in.')
    # the blackout: everyone goes where they stand is dark; they leave in it
    for a in ALL:
        if last(a) and not last(a).get('off'): leave(a, 'bj-126', 6.9, 'SRd' if pos(a)[0] > 0 else 'SLd')
    # ----- ACT TWO
    enter('girlScout', 'bj-202', 10.0, 'SRd', 1.2, 2.2, facing=-20)
    enter('lydia', 'bj-202', 14.0, 'front door', -0.6, 2.4, facing=20)
    number('bj-202', ['girlScout'], [], ['line'], lead_spot=(1.0, 2.0), energy=3, idea='A Girl Scout selling at the wrong front door: she does a whole routine on the porch.')
    enter('beetlejuice', 'bj-202', 70.0, 'SLd', -3.2, 2.2)
    walk_to('beetlejuice', 'bj-202', 80.0, -2.0, 1.8, move='beckon', dwell=40)
    leave('girlScout', 'bj-202', IT['bj-202']['seconds'] - 4, 'SRd')
    walk_to('lydia', 'bj-202', IT['bj-202']['seconds'] - 3, -0.6, 2.4, move='sway', dwell=2)
    scene_talk('bj-203', ['beetlejuice', 'lydia'], [(0.0, 3.0), (-2.0, 3.4)], beats=6)
    leave('lydia', 'bj-203', IT['bj-203']['seconds'] - 3, 'stair'); leave('beetlejuice', 'bj-203', IT['bj-203']['seconds'] - 2, 'kitchen')
    for k, w in enumerate(['charles', 'delia', 'otho']): enter(w, 'bj-204', 3.0 + k * 2, 'front door', [-1.6, 0.0, 1.6][k], 3.2)
    chorus6 = ENS_W[2:] + ENS_M[2:4]
    for k, e in enumerate(chorus6): enter(e, 'bj-204', 12.0 + k, 'SRd' if k % 2 else 'SLd', [-5, 5, -4, 4, -3, 3][k], 2.2)
    number('bj-204', ['otho', 'delia', 'charles'], chorus6, ['two-lines', 'arc', 'clusters', 'line'], lead_spot=(0.0, 2.0), moves=['strut', 'point', 'arm-sweep', 'make-it-rain', 'shoulder-pop', 'clap'], lmoves=['strut', 'make-it-rain', 'point', 'arm-sweep', 'chest-pump'], idea='Otho sells the dead as a business; Delia and Charles buy it; a chorus of believers.')
    everyone_off('bj-204', IT['bj-204']['seconds'] - 5, chorus6 + ['otho'])
    enter('lydia', 'bj-205', 10.0, 'stair', -1.2, 3.0)
    scene_talk('bj-205', ['lydia', 'charles', 'delia'], [(-1.2, 3.0), (1.2, 3.4), (2.6, 4.0)], beats=7)
    for w in ('lydia', 'charles', 'delia'): leave(w, 'bj-205', IT['bj-205']['seconds'] - 3, 'front door' if w != 'lydia' else 'stair')
    enter('adam', 'bj-206', 15.0, 'trapdoor', -1.0, 2.2); enter('barbara', 'bj-206', 16.0, 'trapdoor', 1.0, 2.2); enter('lydia', 'bj-206', 40.0, 'SRd', 3.4, 1.8)
    scene_talk('bj-206', ['adam', 'barbara', 'lydia'], [(-1.0, 2.2), (1.0, 2.2), (3.2, 1.8)], beats=6)
    for k, e in enumerate(ENS_W): enter(e, 'bj-207', 20.0 + k, 'SRd' if k % 2 else 'SLd', [-5, 5, -4, 4, -3, 3][k], 2.0)
    walk_to('adam', 'bj-207', 15.0, -4.6, 2.4, move='clap', dwell=140); walk_to('lydia', 'bj-207', 15.0, 4.6, 2.4, move='clap', dwell=140)
    number('bj-207', ['barbara'], ENS_W, ['wedge', 'line', 'diagonal', 'clusters'], lead_spot=(0.0, 1.6), moves=['strut', 'chest-pump', 'arm-sweep', 'stomp', 'point', 'reach-up'], lmoves=['stomp', 'chest-pump', 'point', 'arm-sweep', 'reach-up'], idea='Barbara finds her nerve and her power; the women of the company behind her in a wedge.')
    everyone_off('bj-207', IT['bj-207']['seconds'] - 5)
    for k, w in enumerate(['otho', 'delia', 'charles', 'lydia']): enter(w, 'bj-208', 8.0 + 4 * k, 'front door' if w != 'lydia' else 'stair', [0.0, 1.8, 3.0, -2.4][k], [3.4, 3.8, 3.0, 2.8][k])
    scene_talk('bj-208', ['otho', 'delia', 'charles', 'lydia'], [(0.0, 3.4), (1.8, 3.8), (3.0, 3.0), (-2.4, 2.8)], beats=9)
    enter('adam', 'bj-209', 4.0, 'kitchen', -3.0, 4.6); enter('barbara', 'bj-209', 5.0, 'kitchen', -1.6, 4.8)
    ring = ENS_IDS[:8]
    for k, e in enumerate(ring): enter(e, 'bj-209', 10.0 + k, 'SRd' if k % 2 else 'SLd', *formation('circle', 8, 0.0, 3.6, 8.5, 2.4)[k])
    number('bj-209', ['otho'], ring, ['circle', 'circle', 'arc'], lead_spot=(0.0, 3.4), energy=4, moves=['breath', 'arm-sweep', 'wall-ooze', 'reach-up'], idea='The ritual: a ring of hooded figures round Otho; Barbara is pulled into the centre and taken.')
    walk_to('barbara', 'bj-209', 120.0, 0.0, 4.4, move='kneel', dwell=40)
    everyone_off('bj-209', IT['bj-209']['seconds'] - 6)
    # the Netherworld
    enter('juno', 'bj-210', 20.0, 'frames', 0.0, 5.2)
    enter('lydia', 'bj-210', 40.0, 'SLd', -2.4, 3.6)
    waiting = ENS_IDS
    for k, e in enumerate(waiting): enter(e, 'bj-210', 6.0 + k, 'SRd' if k % 2 else 'SLd', *formation('two-lines', 12, 0.0, 4.6, 9.0, 3.0)[k])
    for k, e in enumerate(waiting): walk_to(e, 'bj-210', 60.0 + k, *pos(e), move=['breath', 'sway', 'slow-walk'][k % 3], dwell=180)
    scene_talk('bj-210', ['juno', 'lydia'], [(0.0, 5.0), (-2.0, 3.6)], beats=6)
    enter('missArgentina', 'bj-211', 2.0, 'frames', 0.0, 4.6)
    walk_to('lydia', 'bj-211', 10.0, -4.2, 3.6, move='sway', dwell=160); walk_to('juno', 'bj-211', 10.0, 4.4, 4.0, dwell=170)
    number('bj-211', ['missArgentina'], waiting, ['arc', 'two-lines', 'wedge', 'line'], lead_spot=(0.0, 2.6), moves=['sway', 'arm-sweep', 'strut', 'reach-up', 'angel-wings', 'step-touch'], lmoves=['strut', 'arm-sweep', 'sway', 'reach-up', 'angel-wings'], idea='Miss Argentina, pageant-perfect and dead, shows the waiting room how it is done; the dead become her backing line.')
    leave('missArgentina', 'bj-211', IT['bj-211']['seconds'] - 2, 'frames')
    scene_talk('bj-212', ['lydia', 'juno'], [(-1.2, 3.4), (1.6, 4.2)], beats=3)
    leave('juno', 'bj-212', IT['bj-212']['seconds'] - 2, 'frames')
    for k, e in enumerate(waiting): walk_to(e, 'bj-213', 5.0 + k * 0.3, *formation('arc', 12, 0.0, 5.0, 10.0, 2.5)[k], move='breath', dwell=190)
    number('bj-213', ['lydia'], [], ['line'], lead_spot=(0.0, 2.2), energy=2, idea='Home: Lydia alone downstage, the dead still as statues behind her.')
    everyone_off('bj-213', IT['bj-213']['seconds'] - 8, waiting)
    enter('juno', 'bj-214', 6.0, 'frames', 1.4, 4.6); enter('beetlejuice', 'bj-214', 30.0, 'SRd', 3.4, 3.2)
    scene_talk('bj-214', ['lydia', 'juno', 'beetlejuice'], [(-0.8, 3.4), (1.4, 4.6), (3.0, 3.2)], beats=4)
    everyone_off('bj-214', IT['bj-214']['seconds'] - 6)
    # the wedding is on; Creepy Old Guy
    for k, w in enumerate(['beetlejuice', 'lydia', 'adam', 'barbara', 'charles', 'delia']):
        enter(w, 'bj-215', 12.0 + 5 * k, ['front door', 'stair', 'kitchen', 'kitchen', 'front door', 'front door'][k], [0.0, -1.6, -3.4, -2.2, 2.6, 3.6][k], [2.8, 3.2, 4.4, 4.8, 3.6, 4.0][k])
    scene_talk('bj-215', ['beetlejuice', 'lydia', 'adam', 'barbara', 'charles', 'delia'], [(0.0, 2.8), (-1.6, 3.2), (-3.4, 4.4), (-2.2, 4.8), (2.6, 3.6), (3.6, 4.0)], beats=8)
    wedding()
    enter('juno', 'bj-217', 20.0, 'stair', 1.0, 4.4)
    scene_talk('bj-217', ['beetlejuice', 'lydia', 'adam', 'barbara', 'charles', 'delia', 'juno'], [(0.0, 2.4), (-2.0, 3.0), (-3.6, 4.0), (-4.4, 3.2), (3.0, 3.6), (4.2, 3.0), (1.0, 4.4)], beats=8)
    for k, e in enumerate(ENS_IDS + ['otho']): walk_to(e, 'bj-217', 30.0 + k, *formation('arc', 13, 0.0, 6.0, 12.0, 2.0)[k], move='breath', dwell=150)
    everyone_off('bj-217', IT['bj-217']['seconds'] - 8, ENS_IDS + ['otho', 'juno', 'beetlejuice'])
    scene_talk('bj-218', ['lydia', 'adam', 'barbara', 'charles', 'delia'], [(0.0, 2.6), (-2.2, 3.4), (-1.0, 3.8), (2.0, 3.4), (3.2, 3.8)], beats=9)
    for k, w in enumerate([x for x in ALL if x not in ('lydia', 'adam', 'barbara', 'charles', 'delia')]):
        enter(w, 'bj-219', 2.0 + k * 0.6, 'SRd' if k % 2 else 'SLd', *formation('two-lines', 19, 0.0, 4.2, 11.0, 3.0)[k])
    number('bj-219', ['beetlejuice', 'lydia', 'barbara', 'adam'], [x for x in ALL if x not in ('beetlejuice', 'lydia', 'barbara', 'adam')], ['two-lines', 'line', 'wedge'],
           lead_spot=(0.0, 1.9), moves=['step-touch', 'grapevine', 'bounce', 'jump', 'clap', 'shimmy', 'kick', 'spin-half'], lmoves=['grapevine', 'step-touch', 'kick', 'arm-sweep', 'jump', 'spin-half'], idea='The finale: everyone, living and dead, one line dance.')
    # the bows: the bare stage, in order, then the company
    order = ENS_IDS + ['girlScout', 'maxie', 'maxine', 'missArgentina', 'juno', 'otho', 'charles', 'delia', 'adam', 'barbara', 'lydia', 'beetlejuice']
    line = formation('two-lines', len(order), 0.0, 4.6, 11.5, 3.0)
    for k, w in enumerate(order): walk_to(w, 'bj-220', 8.0 + 0.4 * k, *line[k], scene='bare', move='clap', dwell=20.0)
    groups = [ENS_IDS[:6], ENS_IDS[6:], ['girlScout', 'maxie', 'maxine'], ['missArgentina', 'juno', 'otho'], ['charles', 'delia'], ['adam', 'barbara'], ['lydia'], ['beetlejuice']]
    t = 30.0; BOWS = []
    for gi, gr in enumerate(groups):
        for k, w in enumerate(gr):
            x = (k - (len(gr) - 1) / 2) * 1.2
            walk_to(w, 'bj-220', t, x, 0.6, scene='bare', move='bow', dwell=2.5)
            back = line[order.index(w)]
            walk_to(w, 'bj-220', t + 5.0, back[0], back[1] - 0.6, scene='bare', move='clap', dwell=1.0)
        BOWS.append({'at': round(t, 1), 'who': gr}); t += 6.5
    for k, w in enumerate(order):
        x, z = formation('line', len(order), 0.0, 0.4, 14.0)[k]
        walk_to(w, 'bj-220', t + 3.0, x, z - 1.0, scene='bare', move='bow', dwell=3.0)
        walk_to(w, 'bj-220', t + 8.0, x, z - 1.0, scene='bare', move='reach-up', dwell=4.0)
        # back behind the show curtain's line (z 2.0) before it comes in at 2:15:00, waving under the confetti; the show
        # ends with them there (the curtain in, the house up): no exit inside the evening
        walk_to(w, 'bj-220', 104.0 + 0.1 * k, x * 0.8, 3.4 + (k % 2) * 0.9, scene='bare', move='reach-up', dwell=10.0)
    return BOWS, order


def main():
    BOWS, order = stage()
    for a in ALL:
        PATH[a].sort(key=T_of)
        # merge same-time waypoints (keep the later one) and make time strictly increase
        out = []
        for w in PATH[a]:
            if out and abs(T_of(w) - T_of(out[-1])) < 0.05:
                out[-1] = w
            else: out.append(w)
        PATH[a] = out
    # THE REPAIR PASS: the script is written scene by scene, so a spot can be taken by someone written later. Every standing
    # spot is checked against everyone standing at an overlapping time; the later arrival moves to the nearest free floor.
    def stands(a):
        out = []; P = PATH[a]
        for k, w in enumerate(P):
            if w.get('off'): continue
            t0 = T_of(w)
            if k + 1 < len(P):
                q = P[k + 1]; d = math.hypot(q['x'] - w['x'], q['z'] - w['z'])
                t1 = t0 + w['dwell'] if w.get('dwell') is not None else max(t0, T_of(q) - d / SPEED)
                if w.get('dwell') == 0: t1 = t0
            else: t1 = t0 + 5
            out.append((t0, t1, w))
        return out
    for rnd_ in range(4):
        ST = {a: stands(a) for a in ALL}; moved = 0
        for a in ALL:
            for t0, t1, w in ST[a]:
                if t1 - t0 < 0.3: continue
                clash = []; near_others = []
                for b in ALL:
                    if b == a: continue
                    for u0, u1, v in ST[b]:
                        if u1 < t0 or u0 > t1: continue
                        near_others.append((v['_X'], v['_Z']))
                        if math.hypot(v['x'] - w['x'], v['z'] - w['z']) < 0.6 and u0 <= t0: clash.append(b)
                if clash:
                    it = w['track']; sc = w['_sc']; X, Z = snap(sc, w['_X'], w['_Z'], near_others, sep=0.7)
                    w['_X'], w['_Z'] = X, Z; w['x'], w['z'] = round(-X, 3), round(-(Z + delta(sc)), 3)
                    y = floor_y(sc, X, Z)
                    if y > 0.06: w['y'] = round(y, 3)
                    else: w.pop('y', None)
                    moved += 1
        if not moved: break
        print('repair pass', rnd_ + 1, 'moved', moved)
    names = {p[0]: p[1] for p in PRINCIPALS}; names.update({e[0]: e[1] for e in ENS})
    cols = {p[0]: p[3] for p in PRINCIPALS}; cols.update({e[0]: ['#9a6ad0', '#6ad0a0', '#d0a06a', '#6aa0d0', '#d06aa0', '#a0d06a'][int(e[0][3:]) % 6] for e in ENS})
    blocking = {
        'format': 'beetlejuice-blocking 1',
        'like': 'hamilton-blocking 1 (docs/archive/hamilton/hamilton-blocking-format.md): actors[].path waypoints {track, at, x, z, y?, dwell?, facing?, off?, label?}. Added, as assets/understudy-blocking.json adds them: door (which way an off waypoint leaves or enters), do (business: talk, listen, carry, phone), move (a move of the dance library, DANCE in midtown.html, held from arrival through the dwell on the song\'s beat), mirror. The engine may ignore what it does not know.',
        'generated_by': 'tools/beetlejuice-people.py (edit the script, not this file)',
        'frame': {'name': 'stage', 'what': 'metres, x stage LEFT +, z toward the HOUSE +, y over the deck; the origin the middle of Carol Morsani Hall\'s proscenium on the deck (assets/carol-morsani-hall.glb\'s origin). The scenery frame is x and z negated.',
                  'toScenery': 'X = -x; Z = -z', 'toWorld': 'cmhW(-x, y, -z) (midtown.html, THE FOURTH HOUSE)',
                  'landmarks': {'showPortalOpening': {'x': [-6.8, 6.8], 'z': -0.55, 'top': 9.2}, 'setFace': {'z': -3.6, 'attic': -3.25, 'designFrame': -3.0}, 'apronEdge': {'z': 2.2},
                                'proscenium': {'x': [-9.15, 9.15], 'z': -1.2, 'top': 12.2}}},
        'tracks': 'every `track` is an item id of assets/beetlejuice-show.json; `at` is seconds into it',
        'timing': 'Item bounds: Jack\'s timestamps where a set change makes one (high confidence), else read off the recording (medium/low; each item says). Inside songs the formations change every 16 counts at a tempo estimated off the recording\'s loudness, folded into 96-160 bpm (`numbers[id].bpm`; `bpmStrength` under 0.2 means the estimate is weak). Nobody has listened against any of it.',
        'actors': [{'id': a, 'name': names[a], 'color': cols[a], 'principal': a in names and not a.startswith('ens'), 'path': [{k: v for k, v in w.items() if k[0] != '_'} for w in PATH[a]]} for a in ALL],
        'numbers': NUMBERS,
        'bows': {'order': order, 'calls': BOWS, 'note': 'bj-220 (the curtain call): the company in two lines, each group comes down to bow and goes back; then all of them at the lip, a bow and arms up; at 104 s back upstage of the show curtain\'s line, waving under the confetti (2:14:52) as the curtain comes in at 2:15:00.'},
    }
    json.dump(blocking, open(A('assets', 'beetlejuice-blocking.json'), 'w'), separators=(',', ':'))
    # ---- costumes: the plot (who wears what, from which item)
    plot = {
        'beetlejuice': [{'from': 'bj-101', 'costume': 'bj-stripes'}, {'from': 'bj-216', 'costume': 'bj-wedding'}],
        'lydia': [{'from': 'bj-101', 'costume': 'lydia-funeral'}, {'from': 'bj-108', 'costume': 'lydia-goth'}, {'from': 'bj-215', 'costume': 'lydia-wedding'}],
        'adam': [{'from': 'bj-101', 'costume': 'adam'}], 'barbara': [{'from': 'bj-101', 'costume': 'barbara'}, {'from': 'bj-207', 'costume': 'barbara-2'}],
        'charles': [{'from': 'bj-101', 'costume': 'charles'}, {'from': 'bj-201', 'costume': 'charles-home'}],
        'delia': [{'from': 'bj-101', 'costume': 'delia'}, {'from': 'bj-124', 'costume': 'delia-dinner'}, {'from': 'bj-201', 'costume': 'delia-guru'}],
        'otho': [{'from': 'bj-101', 'costume': 'otho'}], 'juno': [{'from': 'bj-101', 'costume': 'juno'}],
        'missArgentina': [{'from': 'bj-101', 'costume': 'miss-argentina'}], 'maxie': [{'from': 'bj-101', 'costume': 'maxie'}],
        'maxine': [{'from': 'bj-101', 'costume': 'maxine'}], 'girlScout': [{'from': 'bj-101', 'costume': 'girl-scout'}],
    }
    for k, e in enumerate(ENS_IDS):
        p = [{'from': 'bj-101', 'costume': f'mourner-{k + 1}'}, {'from': 'bj-103', 'costume': f'dead-{k + 1}'}]
        if e in ENS_M[:4]: p.append({'from': 'bj-108', 'costume': f'mover-{k + 1}'})
        p.append({'from': 'bj-124', 'costume': f'guest-{k + 1}'})
        p.append({'from': 'bj-201', 'costume': f'dead-{k + 1}'})
        p.append({'from': 'bj-215', 'costume': f'wedding-dead-{k + 1}'})
        plot[e] = p
    bodies = {}
    for a, nm, sx, _ in PRINCIPALS: bodies[a] = {'form': 0.0 if sx == 'f' else 1.0, 'build': [1.0, 1.0]}
    bodies['girlScout'] = {'form': 0.0, 'build': [0.86, 0.82], 'age': 12}
    bodies['lydia'].update({'build': [0.92, 0.95], 'age': 16})
    bodies['beetlejuice'].update({'build': [1.02, 1.0], 'heavy': -0.4})
    bodies['maxie'].update({'heavy': 0.6, 'build': [1.1, 1.0]}); bodies['otho'].update({'heavy': -0.2, 'build': [0.98, 1.04]})
    for k, (e, nm, sx) in enumerate(ENS): bodies[e] = {'form': 0.0 if sx == 'f' else 1.0, 'build': [round(0.94 + 0.04 * (k % 4), 2), round(0.95 + 0.03 * (k % 3), 2)]}
    costumes = {
        'format': 'hamilton-costumes 1 (the Beetlejuice company\'s; the engine: midtown.html AUTOMATIC ACTORS: THE COSTUMES, with the Understudy\'s and the Heist\'s added fields)',
        'what': 'Who wears what, and from which item of assets/beetlejuice-show.json. Distinct by silhouette and colour: Beetlejuice\'s stripes, Lydia\'s black (then the red wedding dress), the Maitlands\' plain clothes, Delia\'s high fashion, the dead in grey-tinged skin with one strong colour left.',
        'added': {'pattern': '{kind: "stripes", dir: "v"|"h", cols: [a, b], width (m), legs?: true (the trousers too), on?: "stockings"}: a printed pattern over the coat and the named parts (Beetlejuice\'s stripes, Lydia\'s tights). NEW: the engine draws a flat colour without it; the first colour then stands.',
                  'skirtFull': 'how far the skirt stands out at its hem (m, default 0.32)', 'hairdo': '"wild" (Beetlejuice\'s and some of the dead: standing up and out) and "long" added',
                  'extras': ['brimhat (Lydia\'s wide-brimmed hat)', 'veil (with `veil` its colour)', 'tiara', 'tophat', 'glasses', 'chain', 'scarf', 'beard', 'tie', 'bowtie', 'buttons', 'cap'],
                  'bodies': 'form 0 (a woman) ... 1 (a man), heavy -1 ... 1, age, build [width, height] (the Understudy\'s)'},
        'defaults': {'legs': 'trousers', 'shoes': '#111111', 'hairdo': 'short'},
        'costumes': C, 'plot': plot, 'bodies': bodies,
        'changes': 'A change happens offstage at the body\'s last exit before the item named (the engine\'s rule). The quick ones: the ensemble from mourners to the dead between Prologue and The Whole "Being Dead" Thing (they leave through the hills and come back), Lydia into the red dress during the dialogue before the wedding (she exits up the stair at the end of bj-214).',
    }
    json.dump(costumes, open(A('assets', 'beetlejuice-costumes.json'), 'w'), indent=1)
    # ---- the company: cast, crew, band, front of house
    company = {
        'format': 'beetlejuice-company 1',
        'what': 'Who works Beetlejuice at Carol Morsani Hall: the cast (roles), the crew, the band, front of house: how many, where they work, what they run. Data for the day-of-the-show job (the Understudy\'s assets/understudy-crew-cast.json is that job\'s pattern: calls, places, ways in). No real performer\'s name; all of it made for this game.',
        'frame': 'scenery frame (x stage right +, z upstage +) for stage places; named places otherwise',
        'cast': {'principals': [{'id': a, 'role': nm, 'track': a} for a, nm, sx, _ in PRINCIPALS],
                 'ensemble': [{'id': e, 'role': nm, 'tracks': sorted({c['costume'].rsplit('-', 1)[0] for c in plot[e]})} for e, nm, sx in ENS],
                 'count': len(ALL), 'swings': 2, 'note': 'Each ensemble body plays mourner, one of the dead, a dinner guest, a wedding guest; four of the men are also the removal men. Two swings cover (not on stage).'},
        'crew': [
            {'dept': 'stage management', 'who': ['Production stage manager (calls the show)', 'Stage manager SR', 'Assistant stage manager SL'], 'where': 'the prompt desk SL downstage of the portal (x -8.6, z 1.6); SR at x 8.6, z 1.6', 'count': 3},
            {'dept': 'deck (carpenters)', 'who': ['Head carpenter', 'Automation operator (the house wagon, the tracks)', 'Deck SL x2 (the attic)', 'Deck SR x2 (the closet, the bedroom, the hills, the graves)', 'Rear stage x2 (the house wagon\'s dressings)'], 'where': 'automation desk SR wing (x 10.5, z 12.5); SL bay; SR wing; the rear stage', 'count': 8},
            {'dept': 'flys', 'who': ['Head flyman', 'Flyman x2'], 'where': 'the fly rail (Morsani\'s: its locking rail is not in the model; SL at the wall assumed)', 'runs': ['the sign', 'the show curtain', 'the backdrop', 'the sky', 'the roof', 'the netherworld', 'the exterior'], 'count': 3},
            {'dept': 'electrics', 'who': ['Head electrician (programs; the board in the booth)', 'Board operator', 'Follow spot x3', 'Deck electrician (the neon, the sign, practicals)'], 'where': 'the lighting booth at the back of the stalls; the spot booth (Morsani\'s, built by midtown.html); SR wing', 'count': 6},
            {'dept': 'sound', 'who': ['Sound designer\'s No. 1 (mix position, back of the stalls)', 'No. 2 (radio mics, backstage)'], 'where': 'mix position at the back of the orchestra centre; the mic station SL', 'count': 2},
            {'dept': 'wardrobe and hair', 'who': ['Wardrobe supervisor', 'Dressers x6 (quick changes: Lydia, Beetlejuice, Delia, the ensemble)', 'Wig and make-up x2 (the dead\'s grey skin)'], 'where': 'the quick-change booths in each wing; wardrobe room', 'count': 9},
            {'dept': 'props and effects', 'who': ['Props master', 'Props x2 (the coffin, boxes, the Handbook)', 'Effects/pyro (the confetti cannons, haze)'], 'where': 'props tables SL and SR', 'count': 4},
        ],
        'band': {'where': 'the orchestra pit (Morsani\'s pit: not in the model; it would be the apron\'s front, z -2.2 and forward)', 'count': 12,
                 'players': ['Conductor / keyboard 1', 'Keyboard 2', 'Guitar 1', 'Guitar 2', 'Electric bass', 'Drums', 'Percussion', 'Trumpet', 'Trombone', 'Reeds 1 (sax, clarinet)', 'Reeds 2 (baritone sax)', 'Violin'],
                 'note': 'The sound is Jack\'s recording; the band is seen, playing along.'},
        'frontOfHouse': {'count': 26, 'staff': [
            {'role': 'House manager', 'n': 1, 'where': 'the lobby'}, {'role': 'Box office', 'n': 3, 'where': 'the box office by the street doors'},
            {'role': 'Ticket takers', 'n': 4, 'where': 'the three street door pairs'}, {'role': 'Ushers', 'n': 12, 'where': 'the orchestra aisles (6), mezzanine (2), balcony (2), gallery (2)'},
            {'role': 'Bar staff', 'n': 4, 'where': 'the lobby bar and the cafe'}, {'role': 'Merchandise', 'n': 2, 'where': 'a stand in the lobby'}]},
        'calls': {'note': 'As the Understudy\'s: crew 180 min before curtain, cast 90-35, front of house 90-58, the house opens at 30 (the Palace\'s own pre-show hold: the house at 15, the sign lit, the frame blue, the pre-show music).'},
    }
    json.dump(company, open(A('assets', 'beetlejuice-company.json'), 'w'), indent=1)
    print('actors', len(ALL), 'waypoints', sum(len(PATH[a]) for a in ALL), 'numbers', len(NUMBERS), 'looks', len(C))


if __name__ == '__main__':
    main()
