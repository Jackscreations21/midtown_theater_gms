"""Write Beetlejuice's evening for Carol Morsani Hall as data: the running order, the set plot, the sound, the effects
(assets/beetlejuice-show.json) and the light plot on a generic big-house rig (assets/beetlejuice-lighting.json).

    python tools/beetlejuice-show.py

Reads (all committed, derived data; no audio):
  assets/beetlejuice/palace-looks.json   the Palace's own plot, every look of plotBeetlejuice() (gms-theater src/p5h.txt at
                                         59f07e9), extracted by tools/beetlejuice-palace-looks.js
  assets/beetlejuice-env.u8              the recording's loudness, 20 ms bins (tools/beetlejuice-audio.py)
  assets/beetlejuice/models/*.glb        the pieces' measured boxes (their scene extras)

THE CLOCK. Every time `T` in this file is a position in Jack's whole recording of the show (2:23:46.8), which is what every
timestamp in the Palace's plot is: his act break, 1:11:02, is T 4262. The recording is two local files: act one = T 0 ...
4292.023 (bj-act1.m4a), act two = T 4292.000 ... 8626.794 (bj-act2.m4a). The show plays act one from T 35 (the first GO)
to T 4269 (the interval cue) and act two from T 4292 (the second GO) to T 8100 (the Palace's end, RULING AR: the recording's
last 8 minutes are dropped). Items tile those two ranges exactly; a cue's `item` and `at` (seconds into the item) and its `T`
say the same thing twice, and tools/beetlejuice-check.py proves they agree.
"""
import json, math, os, struct
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, *p)

ACT1 = (35.0, 4269.0)
ACT2 = (4292.0, 8100.0)
FILES = {
    'act1': {'file': 'assets/audio/local/bj-act1.m4a', 'seconds': 4292.023, 'offset': 0.0,
             'what': 'act one: the recording from its start to the act break (the show plays T 35 ... 4269)'},
    'act2': {'file': 'assets/audio/local/bj-act2.m4a', 'seconds': 4334.794, 'offset': 4292.0,
             'what': 'act two: the recording from T 4292 to its end (the show plays T 4292 ... 8100, the last 10 s faded)'},
    'preshow': {'file': 'assets/audio/local/bj-preshow.mp3', 'seconds': 2624.877, 'offset': None,
                'what': 'the pre-show music; plays from the house opening until the first GO, and through the interval'},
}

# ---------------------------------------------------------------------------------------------------------------------
# THE RUNNING ORDER. (id, T from, kind, title, scene, energy, confidence, what happens). Each item runs to the next one's T.
# kind: 'song' (a number), 'scene' (spoken, with or without underscore), 'music' (instrumental / stage business to music),
# 'change' (a scene change), 'bows'. Song titles are the published song list's (titles only; no lyric is in this file).
# Boundaries: the Palace's scene plot (Jack's own timestamps) where a set change makes one, else read off the recording's
# loudness and texture (tools/beetlejuice-audio.py: sustained, bass-heavy, low-pause stretches are music); the song each
# stretch is, is MY READING of where the published numbers fall in the story â€” nobody has listened against it.
# ---------------------------------------------------------------------------------------------------------------------
ORDER = [
    # ACT ONE ------------------------------------------------------------------------------------------------------
    ('bj-101', 35,   'music', 'Top of the show: the sign, the red frame, the blinders', 'curtain', 3, 'high',
     'The house goes out at 1:00, the frame red; two purple sweeps over the house, the blinders flash and run, the show curtain and the sign fly out, the graveyard fades up blue.'),
    ('bj-102', 88,   'song',  'Prologue: Invisible', 'graveyard', 3, 'medium',
     'A funeral in the graveyard: Lydia at her mother\'s grave, the mourners in black, Charles beside her.'),
    ('bj-103', 322,  'song',  'The Whole "Being Dead" Thing', 'graveyard', 5, 'medium',
     'Beetlejuice bursts out of a grave and takes the stage: the dead rise behind him, the big opening number.'),
    ('bj-104', 585,  'change', 'The graveyard empties; the Maitlands\' house slides on', 'graveyard', 2, 'high',
     '9:45 the hills run off into the wings, 10:38 the backdrop flies out and the house slides on behind it.'),
    ('bj-105', 725,  'song',  'Ready, Set, Not Yet', 'house-maitland', 3, 'medium',
     'Adam and Barbara at home: the nursery that is not yet a nursery.'),
    ('bj-106', 951,  'scene', 'The accident, and after', 'house-maitland', 2, 'medium',
     '15:51 all blue: the floor gives way; 15:56 purple: they are dead, and they find the Handbook.'),
    ('bj-107', 1129, 'song',  'The Whole "Being Dead" Thing, Pt. 2', 'house-maitland', 4, 'medium',
     'Beetlejuice explains being dead to the Maitlands.'),
    ('bj-108', 1241, 'scene', 'The Deetzes move in', 'house-maitland', 2, 'medium',
     'Charles, Delia and Lydia arrive with the removal men; the Maitlands try to be seen.'),
    ('bj-109', 1377, 'music', 'Moving in (underscore)', 'house-maitland', 3, 'low',
     '22:57 green and blue: the furniture changes hands round the Maitlands.'),
    ('bj-110', 1461, 'scene', 'Lydia and the house', 'house-maitland', 2, 'low', 'Dialogue in the house.'),
    ('bj-111', 1767, 'song',  'Dead Mom', 'house-maitland', 3, 'medium',
     'Lydia alone at the foot of the stair, to her mother; 30:00 the light goes slowly to blue and white.'),
    ('bj-112', 1967, 'change', 'The house slides off; the attic', 'attic', 2, 'high',
     '32:16 the house slides back, 32:47 black, 32:50 the backdrop flies in and the attic tracks on.'),
    ('bj-113', 2062, 'song',  'Fright of Their Lives', 'attic', 5, 'medium',
     'Beetlejuice coaches the Maitlands in scaring: 37:30 purple, 38:27 brown, 39:07 white.'),
    ('bj-114', 2358, 'scene', 'In the attic', 'attic', 2, 'low', 'The Maitlands and Beetlejuice; he wants a living partner.'),
    ('bj-115', 2554, 'scene', 'The closet', 'closet', 2, 'medium',
     '42:34 the closet tracks on: the spiral door.'),
    ('bj-116', 2702, 'song',  'No Reason', 'closet', 3, 'low', 'Lydia and Delia, who cannot reach each other.'),
    ('bj-117', 2885, 'scene', 'After No Reason', 'closet', 2, 'low', 'Dialogue.'),
    ('bj-118', 2929, 'scene', 'Lydia finds the Maitlands', 'attic', 2, 'medium', '48:49 back in the attic.'),
    ('bj-119', 3120, 'scene', 'Lydia\'s bedroom', 'bedroom', 2, 'medium', '52:00 the bedroom tracks on.'),
    ('bj-120', 3333, 'song',  'Invisible (Reprise)', 'roof', 3, 'medium',
     '55:54 white on downstage left; 55:55 the roof comes in around Lydia, 57:08 blue: she stands at the edge.'),
    ('bj-121', 3434, 'scene', 'On the roof', 'roof', 2, 'low', 'The Maitlands reach her in time.'),
    ('bj-122', 3523, 'song',  'The Whole "Being Dead" Thing, Pt. 3', 'roof', 5, 'medium',
     'Beetlejuice offers Lydia a deal.'),
    ('bj-123', 3699, 'song',  'Say My Name', 'roof', 5, 'low',
     'Lydia, the Maitlands and Beetlejuice: three times. 1:02:49 black, 1:02:51 the Deetz house slides on.'),
    ('bj-124', 3780, 'scene', 'The dinner party', 'house-deetz', 2, 'medium',
     '1:03:00 white: the redecorated house, the guests, Maxie and Maxine Dean, Otho.'),
    ('bj-125', 4033, 'song',  'Day-O (The Banana Boat Song)', 'house-deetz', 5, 'high',
     '1:07:13 purple and yellow: the dinner guests are possessed and dance; 1:10:09 red and orange, 1:10:16 green and purple.'),
    ('bj-126', 4262, 'change', 'Blackout: the end of Act One', 'house-deetz', 0, 'high',
     '1:11:02 blackout, the show curtain in; 1:11:09 the house lights to 15 behind it.'),
    # ACT TWO ------------------------------------------------------------------------------------------------------
    ('bj-201', 4292, 'music', 'Top of Act Two: the cloth', 'exterior', 3, 'high',
     '1:11:47 the house out, the blinders flash, purple crawling on the cloth; 1:12:09 the curtain lifts.'),
    ('bj-202', 4336, 'song',  'Girl Scout', 'exterior', 3, 'medium',
     '1:12:16 white on the house exterior, the sky behind: a Girl Scout at the front door.'),
    ('bj-203', 4470, 'scene', 'Beetlejuice\'s house', 'house-beetlejuice', 3, 'medium',
     '1:14:30 the sky and the exterior fly out, the house slides on in Beetlejuice\'s stripes.'),
    ('bj-204', 4622, 'song',  'That Beautiful Sound', 'house-beetlejuice', 4, 'medium', '1:17:03 purple and green.'),
    ('bj-205', 4843, 'scene', 'In Beetlejuice\'s house', 'house-beetlejuice', 2, 'low', '1:20:43 dark blue.'),
    ('bj-206', 5100, 'scene', 'The attic again', 'attic', 2, 'medium', '1:25:00 the house back, the backdrop in, the attic.'),
    ('bj-207', 5281, 'song',  'Barbara 2.0', 'attic', 4, 'low', 'Barbara finds her nerve.'),
    ('bj-208', 5455, 'scene', 'Otho\'s plan', 'house-beetlejuice', 2, 'medium', '1:30:55 the house slides on again.'),
    ('bj-209', 5783, 'music', 'The exorcism (underscore)', 'house-beetlejuice', 4, 'low',
     '1:37:08 red upstage centre, 1:38:24 a purple crawl: Otho\'s ritual; Barbara is taken.'),
    ('bj-210', 5959, 'scene', 'The Netherworld', 'netherworld', 3, 'medium',
     '1:39:19 the house back, the netherworld flies in: the waiting room, Juno.'),
    ('bj-211', 6226, 'song',  'What I Know Now', 'netherworld', 4, 'medium', 'Miss Argentina, a guide in a sash.'),
    ('bj-212', 6413, 'scene', 'Lydia in the Netherworld', 'netherworld', 2, 'low', 'Dialogue.'),
    ('bj-213', 6489, 'song',  'Home', 'netherworld', 3, 'low', 'Lydia looks for her mother.'),
    ('bj-214', 6700, 'scene', 'The way back', 'netherworld', 3, 'low', 'Out through the frames; 1:53:22 black.'),
    ('bj-215', 6802, 'scene', 'The wedding is on', 'house-beetlejuice', 4, 'medium',
     '1:53:24 the house slides on again under the black; 1:53:33 red and orange at the audience: Beetlejuice is back.'),
    ('bj-216', 7021, 'song',  'Creepy Old Guy', 'house-beetlejuice', 5, 'medium',
     'The wedding: Lydia in the red dress, Beetlejuice in a white suit; 1:57:44 slowly to white, 2:01:53 green flashing.'),
    ('bj-217', 7313, 'scene', 'The sandworm', 'house-beetlejuice', 4, 'low', '2:01:59 white, the flashing stops.'),
    ('bj-218', 7559, 'scene', 'Endings', 'house-beetlejuice', 2, 'low', '2:05:59 blue and red, 2:06:42 light blue, 2:09:08 white.'),
    ('bj-219', 7882, 'song',  'Jump in the Line', 'house-beetlejuice', 5, 'medium',
     'The finale: everyone, living and dead; 2:12:49 black, 2:12:53 back up white.'),
    ('bj-220', 7985, 'bows',  'Curtain call (Jump in the Line)', 'bare', 5, 'high',
     '2:13:05 the house slides all the way back: the bows on a bare stage; 2:14:52 confetti over the audience; 2:15:00 the curtain in.'),
]

# ---------------------------------------------------------------------------------------------------------------------
# THE PIECES and the stage. Scenery frame (assets/beetlejuice/scenery.js; Carol Morsani Hall's file frame as midtown.html
# loads it): metres, x stage RIGHT +, y up from the deck, z UPSTAGE +, origin the middle of the proscenium on the deck.
# Measured off assets/carol-morsani-hall.glb: the opening x +-9.15, 12.2 m tall, its plane z 1.12-1.24 ('house: tex 16');
# the house curtain z 2.16-2.74; the deck x +-17.0, z -2.2 (the apron's edge) ... 16.2 (the back wall), y 0; the stage
# house's outer walls x +-17.25, its roof y 30.25 (the grid is not in the model: taken here as 27 m).
# ---------------------------------------------------------------------------------------------------------------------
STAGE = {
    'frame': 'scenery frame: metres, x stage right +, y up from the deck, z upstage +; origin the middle of Carol Morsani '
             'Hall\'s proscenium on the deck (assets/carol-morsani-hall.glb\'s own origin, the file as midtown.html loads it)',
    'measured': {'opening': {'x': [-9.15, 9.15], 'top': 12.2, 'z': 1.2}, 'houseCurtain': {'z': [2.16, 2.74]},
                 'deck': {'x': [-17.0, 17.0], 'z': [-2.2, 16.2], 'y': 0.0}, 'walls': {'x': [-17.25, 17.25]},
                 'roof': 30.25, 'gridAssumed': 27.0,
                 'source': 'assets/carol-morsani-hall.glb meshes house: tex 16 (the opening), curtain: lit, house: tex 11 (the deck), house: lit'},
    'showPortal': {'opening': {'x': [-6.8, 6.8], 'top': 9.2}, 'z': [0.55, 1.1], 'neonZ': 0.5,
                   'why': 'the Palace\'s picture, 13.6 x 9.2 (BJ.opW, BJ.opH): every set was fitted to it and Jack ruled on what he saw through it (CB, CD, CT, DD). A black false portal with the neon tube frame (RULINGS AX, CH, DG) closes Carol Morsani\'s 18.3 x 12.2 down to it.'},
    'lines': {'sign': 2.75, 'showCurtain': 3.0, 'setFace': 3.6, 'atticFace': 3.25, 'sky': 13.75, 'backdrop': 14.25, 'usBlack': 15.5, 'legSR': 8.5, 'legSR2': 3.5, 'flownBands': {'roof': [3.6, 6.65], 'netherworld': [6.7, 8.3], 'exterior': [8.4, 10.86]}},
    'lineSets': 'docs/carol-morsani-backstage.md: line n at z 2.75 + 0.25 (n - 1), pipes 1.0 ... 26.0 under a grid at 27.5. The wiring (2026-12-22) moved '
                'the sign onto line 1 and the show curtain onto line 2 (z 1.6 and 2.0 were inside the 1.0 m proscenium wall), every set 0.6 m '
                'upstage (face 3.6; the attic 0.25, face 3.25, so its 10 m depth stays inside the stage-left bay\'s opening), the sky and the '
                'backdrop onto lines 45 and 47 flown to the pipes\' top (bottoms 14.4), the rear stage\'s black onto line 52 (15.5), the legs onto lines 24 and 4; the three flown sets into bands of their own (the roof 3.6 ... 6.65, the Netherworld, now 1.6 m deep, 6.7 ... 8.3, the exterior 8.4 ... 10.86: stored out over one strip they would stand in each other), the house\'s 2nd and 3rd electrics flown out (the flown sets pass their lines), the show\'s 2nd electric on line 35 (11.25).',
    'flown': {'sign': [1], 'showCurtain': [2], 'roof': [6, 14], 'exterior': [25, 33], 'netherworld': [17, 23], 'sky': [45], 'backdrop': [47], 'usBlack': [52]},
    'flyOutBottom': 16.55,
    'wings': 'THE WINGS (2026-12-21, Jack: "add wings to the stage"): nine pairs of black legs x 6.9 ... 10.9 on lines 5, 10, 15, 20, 27, 31, 36, 40, 44 (flown out by the page only while a piece passes), traveller borders on lines 12 and 19 (12.8 ... 16.76 and 16.56, tracked open while a flown set flies), fixed borders on 34 and 42 (12.8 ... 25.0), a return each side from the show portal back to the proscenium wall and a tormentor just upstage of the iron; the flown sets stored out at 16.55 ... 16.8 (over the travellers, as high as their lines go), the closet and the bedroom parked 2 m further into the side stage (from x 11.3), the graveyard inside the 13.6 m picture.',
    'needs': [
        {'what': 'a REAR STAGE behind the back wall, for the house wagon (Jack\'s traffic plan: the house is the one set stored '
                 'behind the backdrop, RULINGS CO/CP)', 'size': [14.4, 13.4, 13.6],
         'opening': 'the back wall opened 13.9 m wide x 13.1 m tall on the centre line',
         'why': 'the house is 13.60 x 12.76 x 12.98 m; on stage it fills z 3.00 ... 15.98 of a 15 m-deep stage, so it can only '
                'clear the backdrop line by going through the back wall. Parked, it stands z 17.0 ... 29.98.'},
        {'what': 'a STAGE-LEFT BAY for the attic (it tracks on from a side, RULING CQ; stage left, which was CQ\'s own pick)',
         'size': [7.0, 6.6, 10.6], 'opening': 'the stage-left wall (x -17.25) opened from z 2.8 to 13.3, 6.6 m tall',
         'why': 'the attic is 13.06 m wide and 10 m deep, so no leg can stand in its lane; parked where the centre seats cannot see it past the portal\'s edge (that sightline reaches x 11.0 at z 13) it stands x -11.0 ... -24.06, 6.8 m through the stage-left wall.'},
        {'what': 'a STAGE-RIGHT BAY for the closet and the bedroom (they come in from the other side, RULING CS)',
         'size': [1.4, 5.8, 10.2], 'opening': 'the stage-right wall (x 17.25) opened from z 2.8 to 13.0, 5.8 m tall',
         'why': 'parked out of the centre seats\' sight (inner edges at x 9.3) the closet reaches x 18.32 and the bedroom 17.92: 1.1 m through the stage-right wall.'},
    ],
    'masking': 'one black leg stage right on line 24 (z 8.5), x 6.85 ... 9.85, between the closet\'s lane (z 3.6 ... 8.21) and the parked bedroom (8.85 ... 13.46): it hides the parked bedroom; a second on line 4 (z 3.5) hides the parked closet from the front rows; no leg can stand stage left (the attic\'s lane is z 3.25 ... 13.25), so the attic parks out of sight instead. The hall\'s own legs and borders are struck for this show (a flown set passes their lines).',
    'fits': ['the roof, the netherworld and the exterior fly (bottom 13.2 m when out; tops 19.9 ... 22.4 m under a 27 m grid)'],
}

TRACK, FLY, HILL, WAGON, SIGN, CURT = 2.0, 1.8, 2.0, 1.2, 2.6, 2.2   # m/s (the Palace's speeds; WAGON and CURT are mine)
# each piece: where it acts (offset 0) and where it is parked (the offset `k = 1` moves it by), and how
PIECES = {
    'sign':        {'how': 'fly',   'axis': 'y', 'off': 9.0,   'speed': SIGN, 'model': 'models/sign.glb', 'centre': [0.0, 6.0, 2.75]},
    'showCurtain': {'how': 'fly',   'axis': 'y', 'off': 12.6,  'speed': CURT, 'built': 'purple-blue cloth, black scrollwork; 17.2 x 13 m, two halves'},
    'backdrop':    {'how': 'fly',   'axis': 'y', 'off': 14.35,  'speed': FLY,  'built': 'the graveyard\'s painted cloth: clouds and an enormous cratered moon; 19.6 x 11.5 m'},
    'sky':         {'how': 'fly',   'axis': 'y', 'off': 14.35,  'speed': FLY,  'built': 'act two\'s sky behind the exterior; 19.6 x 11.5 m'},
    'hillL':       {'how': 'track', 'axis': 'x', 'off': -6.1,  'speed': HILL, 'built': 'the graveyard\'s stage-left hill: crooked crosses, a small mausoleum'},
    'hillR':       {'how': 'track', 'axis': 'x', 'off': 6.1,   'speed': HILL, 'built': 'the graveyard\'s stage-right hill: the bare black tree, headstones'},
    'graves':      {'how': 'track', 'axis': 'x', 'off': 9.5,   'speed': HILL,  'built': 'the open grave and the coffin, downstage centre (a trap is not assumed: the grave is a raised mound)'},
    'house':       {'how': 'wagon', 'axis': 'z', 'off': 14.0,  'speed': WAGON, 'models': {'maitland': 'models/house-maitland.glb', 'deetz': 'models/house-deetz.glb', 'bj': 'models/house-beetlejuice.glb'}, 'face': 3.6},
    'exterior':    {'how': 'fly',   'axis': 'y', 'off': 16.55,  'speed': FLY,  'model': 'models/house-exterior.glb', 'face': 8.4},
    'attic':       {'how': 'track', 'axis': 'x', 'off': -17.53, 'speed': TRACK, 'model': 'models/attic.glb', 'face': 3.25},
    'closet':      {'how': 'track', 'axis': 'x', 'off': 15.81, 'speed': TRACK, 'built': 'bright pink walls, the spiral door; 9.02 x 4.61 x 5.6 m', 'face': 3.6},
    'bedroom':     {'how': 'track', 'axis': 'xz', 'off': 15.61, 'offZ': 5.25, 'speed': TRACK, 'built': 'Lydia\'s room: purple walls, the bed, two doors, picture frames, a hanging lamp; 8.62 x 4.61 x 5.6 m', 'face': 3.6},
    'roof':        {'how': 'fly',   'axis': 'y', 'off': 16.8,  'speed': FLY,  'model': 'models/roof.glb', 'face': 3.6},
    'usBlack':     {'how': 'fly',   'axis': 'y', 'off': 12.78, 'speed': 4.4,  'built': 'a black drape 15 x 13.2 m on line 52 (z 15.5) across the rear stage\'s opening, in whenever the house wagon is parked there, out while it travels or plays'},
    'netherworld': {'how': 'fly',   'axis': 'y', 'off': 16.55,  'speed': FLY,  'built': 'nested blue neon trapezoids receding upstage over black; 12.6 x 9.4 x 1.6 m (4.34 in the Palace: Morsani\'s fly space gives it a band 1.6 deep)', 'face': 6.7},
}
# the Palace's scene names -> the pieces that make the picture
SCENE_PIECES = {'cemetery': ['backdrop', 'hillL', 'hillR', 'graves'], 'interior': ['house'], 'attic': ['attic', 'backdrop'],
                'closet': ['closet', 'backdrop'], 'bedroom': ['bedroom', 'backdrop'], 'roof': ['roof', 'backdrop'],
                'house': ['exterior', 'sky'], 'afterlife': ['netherworld']}


def travel_secs(p):
    P = PIECES[p]; d = abs(P['off']) + abs(P.get('offZ', 0)); return round(d / P['speed'], 2)


def env_bpm(env, t0, t1):
    """the dominant beat of a stretch of the recording, off its loudness envelope (20 ms bins): onset strength, then its
    autocorrelation over 60 ... 180 bpm. A guess, said to be one."""
    a = env[int(t0 * 50):int(t1 * 50)].astype(np.float64)
    if len(a) < 500: return None, 0.0
    o = np.maximum(np.diff(a), 0); o -= o.mean()
    ac = np.correlate(o, o, 'full')[len(o) - 1:]
    lags = np.arange(len(ac)) / 50.0
    best, bs = None, -1e9
    for L in range(int(50 * 60 / 180), int(50 * 60 / 60) + 1):
        s = ac[L] + 0.5 * ac[2 * L] if 2 * L < len(ac) else ac[L]
        if s > bs: bs, best = s, L
    strength = float(ac[best] / (ac[0] + 1e-9))
    return round(60.0 / lags[best], 1), round(strength, 3)


def main():
    looks = json.load(open(A('assets', 'beetlejuice', 'palace-looks.json')))
    env = np.fromfile(A('assets', 'beetlejuice-env.u8'), np.uint8)
    # ---- items
    acts = []
    for act, (a0, a1) in ((1, ACT1), (2, ACT2)):
        rows = [r for r in ORDER if a0 <= r[1] < a1]
        items = []
        for i, (iid, T, kind, title, scene, energy, conf, what) in enumerate(rows):
            T1 = rows[i + 1][1] if i + 1 < len(rows) else a1
            it = {'id': iid, 'kind': kind, 'title': title, 'from': float(T), 'to': float(T1), 'seconds': round(T1 - T, 3),
                  'track': 'act1' if act == 1 else 'act2', 'order': (i + 1) * 10, 'scene': scene, 'energy': energy,
                  'confidence': conf, 'what': what}
            seg = env[int(T * 50):int(T1 * 50)].astype(np.float64)
            it['loudness'] = round(float(seg.mean()), 1) if len(seg) else None
            if kind in ('song', 'bows', 'music'):
                bpm, st = env_bpm(env, T, T1)
                it['bpm'] = bpm; it['bpmStrength'] = st
            items.append(it)
        acts.append({'act': act, 'track': 'act1' if act == 1 else 'act2', 'from': a0, 'to': a1,
                     'seconds': round(a1 - a0, 3), 'items': items})
    item_of = {}
    for ac in acts:
        for it in ac['items']: item_of[it['id']] = it

    def locate(T):
        """the item a recording time falls in (an act's end belongs to its last item; T 33 is the preset before act one)"""
        for ac in acts:
            for it in ac['items']:
                if it['from'] <= T < it['to']: return it
            if abs(T - ac['to']) < 1e-6: return ac['items'][-1]
        if T < ACT1[0]: return acts[0]['items'][0]
        raise ValueError(T)

    def at_of(T):
        it = locate(T); return it['id'], round(T - it['from'], 3)

    # ---- the set plot: the Palace's looks' scene / dress / move / curtain / backdrop / sky, as moves of pieces
    cues = []

    def cue(T, call, args, secs=0.0, note='', after=None):
        iid, at = at_of(T)
        c = {'T': round(T, 3), 'item': iid, 'at': at, 'call': call, 'args': args, 'secs': secs, 'note': note}
        if after: c['after'] = after
        cues.append(c)

    # the top: every channel given a value (the stage at any second is defined)
    T0 = looks[0]['at']
    cue(T0, 'preset', {}, 0, 'the pre-show stage: every piece at its pre-show place (below)')
    state = {p: 1.0 for p in PIECES}
    for p in ('sign', 'showCurtain', 'backdrop', 'hillL', 'hillR', 'graves', 'usBlack'): state[p] = 0.0
    dress = 'maitland'
    for p in PIECES: cue(T0, 'piece', {'piece': p, 'k': state[p]}, 0, 'preset')
    cue(T0, 'dress', {'name': dress}, 0, 'preset: the house wagon wears the Maitlands\' dressing in the rear stage')
    cue(T0, 'portal', {'col': '#4fa8ff', 'lvl': 1.0}, 0, 'RULING CH: blue at the pre-show')
    cue(T0, 'signLamps', {'col': None}, 0, 'the sign lit in its own colours')
    cur_scene = 'cemetery'

    def move(T, p, k, note, delay=0.0, after=None):
        if state[p] == k: return T
        secs = round(travel_secs(p) * abs(k - state[p]), 2)
        cue(T + delay, 'piece', {'piece': p, 'k': k}, secs, note, after)
        state[p] = k
        return T + delay + secs

    for L in looks:
        T = float(L['at'])
        lab = L['label']
        if T == 4292.0:   # act two's top: the exterior and the sky are IN behind the curtain (the interval reset)
            for p in ('house', 'attic', 'closet', 'bedroom', 'roof', 'netherworld'):
                if state[p] != 1.0: cue(4269.0, 'piece', {'piece': p, 'k': 1.0}, 0, 'the interval reset, behind the curtain'); state[p] = 1.0
            cue(4269.0, 'piece', {'piece': 'usBlack', 'k': 0.0}, 0, 'the interval reset: the rear stage closed'); state['usBlack'] = 0.0
            cue(4269.0, 'piece', {'piece': 'exterior', 'k': 0.0}, 0, 'the interval reset: the exterior in, behind the curtain'); state['exterior'] = 0.0
            cue(4269.0, 'piece', {'piece': 'sky', 'k': 0.0}, 0, 'the interval reset: the sky in'); state['sky'] = 0.0
            cue(4269.0, 'dress', {'name': 'bj'}, 0, 'the interval reset: the wagon redressed for act two (the Palace has it bj from 1:14:30)'); dress = 'bj'
        # the show curtain (the Palace's `curtain`: 'shut' in, 'out' flown)
        want_c = 0.0 if L.get('curtain') == 'shut' else 1.0
        if L is not looks[0]: move(T, 'showCurtain', want_c, lab)
        # the sign: in at the pre-show, out at 1:16 (RULING AS); a cue that says nothing leaves it
        mv = L.get('move') or []
        if isinstance(mv, dict): mv = [mv]
        for m in mv:
            if m.get('scene') == 'bjSign': move(T, 'sign', 1.0 if m['off'] else 0.0, lab)
            if m.get('part') == 'hillR': move(T, 'hillR', 1.0, lab); move(T, 'graves', 1.0, lab)
            if m.get('part') == 'hillL': move(T, 'hillL', 1.0, lab)
        if 'signCol' in L:
            cue(T, 'signLamps', {'col': L['signCol']}, 0, lab)
        if L is not looks[0]:
            cue(T, 'portal', L.get('portal') or {'lvl': 0}, 0, lab + ' (no portal field: the frame goes dark, RULING CH)' if not L.get('portal') else lab)
        if L.get('confetti'): cue(T, 'confetti', {'over': 'house'}, 0, lab)
        if 'neon' in L and L['neon'] is not None: cue(T, 'neon', {'lvl': L['neon']}, 0, lab)
        sc = L.get('scene')
        # the house wagon's own moves (the Palace's move:{scene:'interior', off}) â€” off 0 is on, -10 is parked
        wagon = [m for m in mv if m.get('scene') == 'interior']
        out_first = None
        if sc != cur_scene or wagon:
            old, new = cur_scene, sc
            # what goes: the pieces of the old picture not in the new one (the backdrop decided by the cue's own field)
            going = [p for p in SCENE_PIECES.get(old, []) if p not in SCENE_PIECES.get(new, []) and p != 'backdrop']
            if old == 'interior' and wagon and wagon[0]['off'] != 0: going = ['house']
            t_clear = T
            for p in going:
                if p in ('hillL', 'hillR', 'graves') and state[p] == 1.0: continue
                t_clear = max(t_clear, move(T, p, 1.0, lab))
            # the cloths, as the cue says
            if L.get('backdrop') == 'out': t_clear = max(t_clear, move(T, 'backdrop', 1.0, lab))
            if L.get('sky') == 'out': t_clear = max(t_clear, move(T, 'sky', 1.0, lab))
            if L.get('sky') == 'in': move(T, 'sky', 0.0, lab)
            # what comes: after what it shares the floor with has cleared (the Palace's `after` gate, RULING CI)
            comes = [p for p in SCENE_PIECES.get(new, []) if p not in ('backdrop', 'sky')]
            if new == 'interior' and wagon and wagon[0]['off'] != 0: comes = []
            if L.get('dress') and L['dress'] != dress:
                cue(min(T, t_clear), 'dress', {'name': L['dress']}, 0, lab + ' (the wagon is parked in the rear stage: an instant change is honest there, RULING AY)')
                dress = L['dress']
            for p in comes:
                gate = round(max(0.0, t_clear - T), 2)
                move(T, p, 0.0, lab, delay=gate, after='clear' if gate else None)
            if L.get('backdrop') == 'in':   # (the wiring: the backdrop too waits for what it would come down on — the house sliding off)
                gate = round(max(0.0, t_clear - T), 2); move(T, 'backdrop', 0.0, lab, delay=gate, after='clear' if gate else None)
            cur_scene = sc
        else:
            if L.get('backdrop') == 'in' and state['backdrop'] != 0.0: move(T, 'backdrop', 0.0, lab)
            if L.get('backdrop') == 'out' and state['backdrop'] != 1.0: move(T, 'backdrop', 1.0, lab)
    # the rear stage's black: out 3.5 s before the wagon starts on, in once it is parked
    for c in [c for c in cues if c['call'] == 'piece' and c['args']['piece'] == 'house' and c['secs'] > 0]:
        if c['args']['k'] == 0.0: cue(c['T'] - 3.5, 'piece', {'piece': 'usBlack', 'k': 1.0}, 2.95, 'the rear stage opens for the house')
        else: cue(c['T'] + c['secs'] + 0.5, 'piece', {'piece': 'usBlack', 'k': 0.0}, 2.95, 'the rear stage closes behind the parked house')
    # (the wiring, 2026-12-22) THE STRIKE: Carol Morsani's wings cannot hold the graveyard's hills and the attic, the closet and the
    # bedroom at once (they park where the hills part to). So the attic, the closet and the bedroom wait in the scene dock at the
    # top (struck), and once the house has slid on over the graveyard (T 700, every wing unseen) the hills and the grave are struck
    # to the dock and the three set into their wings — a crew's change during Act One, offstage. `strike` {piece, on}: a struck
    # piece is not on the stage at all.
    for p in ('attic', 'closet', 'bedroom'): cue(T0, 'strike', {'piece': p, 'on': True}, 0, 'preset: in the scene dock until the graveyard is struck')
    # (2026-12-21, the wings) each struck as soon as it is parked in its wing, so the legs need not stand out of its way till T 700
    for p in ('hillL', 'hillR', 'graves'):
        off = [c for c in cues if c['call'] == 'piece' and c['args']['piece'] == p and c['args']['k'] == 1.0 and c['T'] < 700.0]
        at = round(max(c['T'] + c['secs'] + (c['args'].get('delay') or 0) for c in off) + 0.3, 2) if off else 700.0
        cue(min(at, 700.0), 'strike', {'piece': p, 'on': True}, 0, 'parked in its wing and struck to the scene dock behind the masking')
    for p in ('attic', 'closet', 'bedroom'): cue(700.5, 'strike', {'piece': p, 'on': False}, 0, 'set into its wing from the scene dock')
    cues.sort(key=lambda c: (c['T'], 0 if c['call'] == 'preset' else 1))

    # ---- sound
    sound = [
        {'T': 33.0, 'item': 'bj-101', 'at': -2.0, 'do': 'play', 'track': 'preshow', 'loop': True, 'gain': 0.55,
         'note': 'the pre-show music from the house opening (it is already playing; this is the preset)'},
        {'T': 35.0, 'item': 'bj-101', 'at': 0.0, 'do': 'play', 'track': 'act1', 'from': 35.0, 'stop': 'preshow',
         'note': 'GO: act one from 0:35 of the recording; from here the recording is the clock (RULING BB)'},
        {'T': 4269.0, 'item': 'bj-126', 'at': 7.0, 'do': 'stop', 'track': 'act1', 'then': {'play': 'preshow', 'loop': True, 'gain': 0.55},
         'note': 'the interval: act one stops at 1:11:09; the pre-show music comes back once the curtain is in and the house up (RULING CZ)'},
        {'T': 4292.0, 'item': 'bj-201', 'at': 0.0, 'do': 'play', 'track': 'act2', 'from': 4292.0, 'stop': 'preshow',
         'note': 'GO: act two from 1:11:32'},
        {'T': 8090.0, 'item': 'bj-220', 'at': 105.0, 'do': 'fade', 'track': 'act2', 'secs': 10.0,
         'note': 'the recording fades out over its last 10 s to 2:15:00 (the Palace: "Audio fades out")'},
    ]
    effects = [
        {'T': 33.0, 'kind': 'haze', 'lvl': 0.5, 'note': 'RULING BM: haze up so the pre-show beams read'},
        {'T': 8092.0, 'kind': 'confetti', 'over': 'house', 'secs': 12.0, 'note': '2:14:52 confetti shoots over the audience (his own second)'},
    ]
    for c in cues:
        if c['call'] == 'confetti': c['secs'] = 12.0
    show = {
        'format': 'beetlejuice-show 1',
        'title': 'Beetlejuice',
        'house': 'carol-morsani',
        'what': 'The whole evening of Beetlejuice for Carol Morsani Hall: the running order against Jack\'s recording, the set plot '
                '(which piece is where at every second), the sound and the effects. The light plot is assets/beetlejuice-lighting.json '
                '(the same items); the people are assets/beetlejuice-blocking.json, -costumes.json and -company.json. Carried over from '
                'the Palace\'s Beetlejuice (gms-theater, plotBeetlejuice in src/p5h.txt, rulings AO ... DI): docs/beetlejuice-production.md.',
        'generated_by': 'tools/beetlejuice-show.py (edit the script, not this file)',
        'clock': 'T = seconds into Jack\'s whole recording (2:23:46.8). An item runs T from ... to; `at` in a cue is seconds into its item.',
        'recording': {'local': True, 'files': FILES,
                      'never': 'a commercial recording: NEVER committed (the folder is gitignored), never put on Pages. With the files absent the show runs on a silent clock: every item its seconds, every cue on time.',
                      'envelope': 'assets/beetlejuice-env.u8', 'envelopeFormat': 'one byte per 20 ms of T 0 ... 8626.78, 255*(log10(rms)+4)/4'},
        'preshow': {'track': 'preshow', 'loop': True, 'gain': 0.55, 'note': 'from the house opening to the first GO'},
        'intermission': {'minutes': 15, 'track': 'preshow', 'loop': True, 'gain': 0.55,
                         'note': 'The Palace held the interval for a GO on the console (RULING AU); here it counts 15 minutes and the second GO starts act two.'},
        'acts': acts,
        'runningTime': {'act1Seconds': round(ACT1[1] - ACT1[0], 3), 'intermissionSeconds': 900,
                        'act2Seconds': round(ACT2[1] - ACT2[0], 3),
                        'performanceSeconds': round(ACT1[1] - ACT1[0] + ACT2[1] - ACT2[0], 3),
                        'totalSeconds': round(ACT1[1] - ACT1[0] + ACT2[1] - ACT2[0] + 900, 3)},
        'stage': STAGE,
        'pieces': PIECES,
        'scenes': {k: v for k, v in SCENE_PIECES.items()},
        'setCues': cues,
        'sound': sound,
        'effects': effects,
        'showTimes': {'open': True, 'note': 'NOT DECIDED: when Beetlejuice plays at Carol Morsani is Jack\'s call (the Understudy and Hamilton have theirs). '
                      'The evening needs 70:34 + 15:00 + 63:28 = 2:29:02 from the first GO, and the house opens 30 minutes before.'},
    }
    json.dump(show, open(A('assets', 'beetlejuice-show.json'), 'w'), indent=1)
    print('items', sum(len(a['items']) for a in acts), 'set cues', len(cues))
    return show


if __name__ == '__main__':
    main()
