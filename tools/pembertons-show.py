# tools/pembertons-show.py — writes assets/pembertons-show.json (The Heist at Pemberton's running order, its real recordings,
# the in-song spoken overlays, the sound effects and the set's cue list) from the recordings' own index
# (assets/audio/pembertons/spoken-index.json, a copy of Music/Claude Songs/pembertons/spoken/INDEX.json) and the measured
# lengths (ffprobe). Run from the repository root:  python tools/pembertons-show.py
# The song sections the overlays and cues sit on were read off each song's score (Music/Claude Songs/pembertons/hp-0N-…/
# hp-0N-….json: tempo, form, bars) — the numbers are written below with the section they come from.
import json, subprocess, os, sys

AUD = 'assets/audio/pembertons/'
IDX = json.load(open(AUD + 'spoken-index.json', encoding='utf-8'))
CL = {c['file']: c for c in IDX['clips']}

def dur(f):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', AUD + f], capture_output=True, text=True)
    return round(float(r.stdout.strip()), 3)

def kind_of(text):
    t = text.lower()
    if 'clunk' in t: return 'clunk', 1
    if 'strikes two' in t: return 'clock', 2
    if 'strikes five' in t: return 'clock', 5
    if 'strikes seven' in t: return 'clock', 7
    if 'footsteps' in t: return 'steps', 1
    if 'snore' in t: return 'snore', 1
    if 'door bangs' in t: return 'door', 1
    if 'keys' in t: return 'keys', 1
    if 'sneez' in t: return 'sneeze', 1
    if 'creak' in t: return 'creak', 1
    if 'flashlight' in t: return 'click', 1
    if 'ice-cream' in t: return 'truck', 1
    raise SystemExit('no sound for ' + text)

def scene(id, f, title, tail=0.0, extra_sfx=()):
    c = CL[f]; d = dur(f)
    sfx = []
    for s in c['sfx']:
        k, n = kind_of(s['sfx'])
        e = {'at': s['at'], 'sfx': k, 'secs': s['secs'], 'note': s['sfx']}
        if k == 'clunk': e['far'] = 0 if '1 of' in s['sfx'] else 1 if '2 of' in s['sfx'] else 2
        if k == 'clock': e['n'] = n
        sfx.append(e)
    sfx += list(extra_sfx)
    it = {'id': id, 'kind': 'scene', 'title': title, 'file': AUD + f, 'clip': d, 'seconds': round(d + tail, 3), 'tail': tail}
    if sfx: it['sfx'] = sfx
    return it

# THE BALANCE (the polish, 2026-12-21): dB the song is lowered under each spoken overlay, so the line sits 6 dB over the music
# under it — measured in the page (decoded, rms over the line's span): duck = song under the line − the line + 6, 0 … 12
DUCK = {('hp-01', 50.65): 8.7, ('hp-02', 127.0): 9.9, ('hp-03', 165.8): 11.5, ('hp-04', 144.1): 1.0, ('hp-05', 134.6): 4.8, ('hp-06', 83.3): 6.7, ('hp-06', 143.35): 10.8}
def song(id, slug, title, overlays=(), sfx=()):
    d = dur(slug + '.mp3')
    it = {'id': id, 'kind': 'song', 'title': title, 'file': AUD + slug + '.mp3', 'clip': d, 'seconds': d, 'tail': 0.0,
          'guide': AUD + slug + '-guide.mp3'}
    ov = []
    for f, at, gap, why in overlays:
        o = {'file': AUD + f, 'at': at, 'clip': dur(f), 'gap': gap, 'note': why}
        if (id, at) in DUCK: o['duck'] = DUCK[(id, at)]
        ov.append(o)
    if ov: it['overlays'] = ov
    if sfx: it['sfx'] = list(sfx)
    return it

items = [
  scene('hp-s1a', 'hp-s1a-closing-time.mp3', 'Scene 1: Closing time'),
  song('hp-01', 'hp-01-the-plan', 'The Plan', [('hp-01-spoken-1.mp3', 50.65, [50.5, 53.7], 'the 2-bar vamp "nowyou" (50.5-53.7): Marge, "Now you."')]),
  scene('hp-s1b', 'hp-s1b-after-the-plan.mp3', 'Scene 1: the clunks', tail=6.0),
  scene('hp-s2a', 'hp-s2a-locked-in.mp3', 'Scene 2: Locked in'),
  song('hp-02', 'hp-02-locked-in', 'Locked In', [
      ('hp-02-spoken-1.mp3', 54.6, [54.4, 62.4], 'the dead stop "stop" (54.4-62.4, 5 bars of silence) after "about midnight": "A what?" / Opal'),
      ('hp-02-spoken-2.mp3', 127.0, [126.8, 137.0], 'the quiet vamp "vamp" (126.8-137.0): Marge, "Then we\'ll be the only four people… We\'ll wave."')]),
  # (2026-12-21, the longer evening: Scene 2 goes on to eleven o'clock, and Marge's "why" — What We're Owed — before the keys)
  scene('hp-s2c', 'hp-s2c-eleven-oclock.mp3', "Scene 2: Eleven o'clock"),
  song('hp-08', 'hp-08-what-were-owed', "What We're Owed"),
  scene('hp-s2b', 'hp-s2b-places.mp3', 'Scene 2: Places'),
  scene('hp-s3a', 'hp-s3a-the-night-guard.mp3', 'Scene 3: The night guard'),
  song('hp-03', 'hp-03-forty-years-of-nights', 'Forty Years of Nights', [
      ('hp-03-spoken-1.mp3', 165.8, [165.6, 171.4], 'verse 6 bars 13-16 (165.6-172.0): the music box alone, "Honest men are terribly slow, Gladys."')]),
  scene('hp-s3b', 'hp-s3b-he-knows.mp3', 'Scene 3: He knows', tail=1.0),
  # (the longer evening: the office door, on tiptoe, with Walter on the floor below — Quiet as a Mouse — then the office, and the
  # six silent seconds to two in the morning moved here from He knows)
  scene('hp-s3c', 'hp-s3c-quarter-past-twelve.mp3', 'Scene 3: Quarter past twelve'),
  song('hp-09', 'hp-09-quiet-as-a-mouse', 'Quiet as a Mouse', [
      ('hp-09-spoken-1.mp3', 45.3, [43.64, 47.27], 'stop 1 (43.64-47.27, two bars of silence after "Quiet as a mouse..."): the blocks crash; Fitch, "They were on special."'),
      ('hp-09-spoken-2.mp3', 99.9, [98.18, 101.82], 'stop 2 (98.18-101.82): the jack-in-the-box flies open; Dez, "He does that."')],
      sfx=[{'at': 43.75, 'sfx': 'blocks', 'secs': 1.6, 'note': 'stop 1: Fitch backs into the tower of building blocks: CRASH'},
           {'at': 98.3, 'sfx': 'boing', 'secs': 0.8, 'note': 'stop 2: the jack-in-the-box flies open: BOING'},
           {'at': 102.6, 'sfx': 'chuff', 'secs': 12.0, 'note': 'the dance break: the toy train starts by itself; Dez chases it'}]),
  scene('hp-s3d', 'hp-s3d-the-office.mp3', "Scene 3: Mr. Pemberton's office", tail=6.0),
  scene('hp-s4a', 'hp-s4a-the-safe.mp3', 'Scene 4: The safe'),
  song('hp-04', 'hp-04-left-thirty-one', 'Left Thirty-One', [
      ('hp-04-spoken-1.mp3', 144.1, [144.0, 149.3], 'section E bars 5-6, the soft vamp (144.0-149.3): Marge, "It\'s what?"')]),
  scene('hp-s4b', 'hp-s4b-the-fruitcake.mp3', 'Scene 4: The fruitcake'),
  scene('hp-s5a', 'hp-s5a-caught.mp3', 'Scene 5: Caught'),
  song('hp-05', 'hp-05-inside-job', 'Inside Job', [
      ('hp-05-spoken-1.mp3', 134.6, [134.4, 147.2], 'the down vamp "spoken" (134.4-147.2, 8 quieter bars): Walter, Opal, Walter at the floor safe')]),
  scene('hp-s5b', 'hp-s5b-the-timer.mp3', 'Scene 5: The timer', tail=8.0),
  # (the longer evening: five o'clock at the counter — Fitch's Paper and String — and the change to nearly seven moved after it)
  scene('hp-s5c', 'hp-s5c-five-oclock.mp3', "Scene 5: Five o'clock"),
  song('hp-10', 'hp-10-paper-and-string', 'Paper and String'),
  scene('hp-s5d', 'hp-s5d-before-seven.mp3', 'Scene 5: Before seven', tail=8.0),
  # (the longer evening: Christmas morning split at "step four" for Dez's reprise of What We're Owed)
  scene('hp-s6a', 'hp-s6a-christmas-morning.mp3', 'Scene 6: Christmas morning'),
  song('hp-11', 'hp-11-whats-owed-reprise', "What We're Owed (reprise)"),
  scene('hp-s6b', 'hp-s6b-bell-elevators.mp3', 'Scene 6: Bell, Elevators'),
  song('hp-06', 'hp-06-christmas-morning', "Christmas Morning at Pemberton's", [
      ('hp-06-spoken-1.mp3', 83.3, [83.25, 85.2], 'verse 2 bar 8, the stop (83.2-85.2): Fitch, "Which?"'),
      ('hp-06-spoken-2.mp3', 143.35, [143.2, 147.1], 'the parcels, bars 17-18 the soft vamp (143.2-147.1): Walter, "I bought this flashlight."')]),
  {'id': 'hp-s7', 'kind': 'scene', 'title': 'The empty store', 'file': None, 'clip': 0, 'seconds': 50.0, 'tail': 50.0,
   'note': 'no words and no recording: the doors close, the dial to L, the train, the toys\' bow, the truck far below, the blackout',
   'sfx': [{'at': 16.0, 'sfx': 'chuff', 'secs': 8.0, 'note': 'the toy train runs its loop'},
           {'at': 36.0, 'sfx': 'truck', 'secs': 7.0, 'far': 1, 'note': 'from far below, faintly, an ice-cream truck plays its tune and drives away'}]},
  song('hp-07', 'hp-07-bows-reprise', 'Bows: The Plan (reprise)', sfx=[
      {'at': a, 'sfx': 'ding', 'secs': 1.2, 'note': n} for a, n in [(8.0, 'Fitch'), (15.0, 'Opal'), (22.0, 'Dez'), (29.0, 'Marge'), (36.0, 'Walter'), (42.8, 'nobody')]]),
]
for i, it in enumerate(items): it['order'] = (i + 1) * 10

# ---- the cues (the set's calls), on the real clips' lines (spoken-index.json times) and the songs' sections
C = []
def cue(item, at, call, args=None, **kw):
    c = {'item': item, 'at': at, 'call': call}
    if args is not None: c['args'] = args
    c.update(kw); C.append(c)

# the top: every channel
cue('hp-s1a', 0, 'state', ['open', 0], note='the store open for business, everything lit and gleaming')
cue('hp-s1a', 0, 'train', rate=0.1, note='the train running round its loop')
cue('hp-s1a', 0, 'snow', [True])
for ch in ['bearHead', 'officeDoor', 'safeDoor', 'throne', 'rug', 'floorSafe', 'elevator', 'toysAll', 'toysBow', 'parcels', 'toyChest', 'gladysRibbon']:
    cue('hp-s1a', 0, ch, [0])
cue('hp-s1a', 0, 'floorDial', [4]); cue('hp-s1a', 0, 'elevatorBulb', ['off'])
cue('hp-s1a', 0, 'flashlight', ['stairwell-door', 'window-measure@3.4', False])
cue('hp-s1a', 0, 'clock', [20.75], note='the time clock by the elevator: 8:45 pm'); cue('hp-s1a', 0.5, 'clock', [21.0], fade=62)
for t in ['dollshouse', 'train', 'star', 'carousel', 'robots', 'shelves']: cue('hp-s1a', 0, 'toy', [t, False])
for m in ['soldiers', 'jack', 'horse', 'dance', 'carousel']: cue('hp-s1a', 0, 'toyMotion', [m, 0])
# Scene 1 (the clip's pauses: 14.6 Fitch wraps; 19.6 the lights bank by bank, the train stops; 24.6 the three come out)
cue('hp-s1a', 19.6, 'state', ['closing', 1], fade=5.0, note='the lights go out bank by bank, front to back')
cue('hp-s1a', 19.6, 'train', rate=0, fade=4.5, note='the train slows and stops')
cue('hp-s1a', 24.6, 'state', ['night', 0], note='the blue night lights and the tree')
cue('hp-s1a', 24.7, 'toyChest', [1], fade=1.0, note='the lid of the toy chest lifts: Opal climbs out')
cue('hp-s1a', 25.3, 'bearHead', [1], fade=1.4, note="the bear's head tips back: Dez looks out")
cue('hp-s1a', 27.6, 'toyChest', [0], fade=0.9)
cue('hp-s1a', 41.6, 'bearHead', [0], fade=1.2, note='Dez out of the bear (38.2-42.2): the head back')
# The Plan: the dance (91.6-110.5)
cue('hp-01', 98, 'toyMotion', ['soldiers', 0.6], fade=1.5, note='a wind-up soldier turns its head to watch; nobody sees it')
# the clunks (hp-s1b sfx 0, 1.2, 2.5)
cue('hp-s1b', 0.0, 'floorDial', [0], fade=2.8, note='the CLUNKs: the time lock takes the dial to L')
cue('hp-s1b', 0.0, 'elevatorBulb', ['red'])
# Scene 2, twenty minutes later
cue('hp-s2a', 0, 'clock', [21.33]); cue('hp-s2a', 0.5, 'clock', [21.5], fade=40)
cue('hp-s2a', 0, 'toyMotion', ['soldiers', 0], fade=1.0)
# ---- (the longer evening) Eleven o'clock, and WHAT WE'RE OWED (96 swung; intro 0, verse1 (Marge) 15, chorus1 35, verse2 (Fitch) 55,
# verse3 (Opal) 75, chorus2 (all) 95, verse4 (Dez) 115, the sax 135, bridge 145, final 165, outro 190-205.1)
cue('hp-s2c', 0, 'clock', [22.95]); cue('hp-s2c', 0.5, 'clock', [23.05], fade=69)
cue('hp-s2c', -2.5, 'state', ['owed', 0], xfade=4.0, note="What We're Owed: a street lamp's amber through the windows onto the window display, violet front light")
cue('hp-08', 0.5, 'clock', [23.4], fade=204)
cue('hp-08', 95.0, 'state', ['owed', 0.5], fade=4, note='chorus 2, all four: the window light warms')
cue('hp-08', 145.0, 'toy', ['shelves', True], note="the bridge ('the window still dressed'): the shelves glow, the store remembered")
cue('hp-08', 165.0, 'state', ['owed', 1], fade=4, note='the final chorus: gold')
cue('hp-08', 192.0, 'toy', ['shelves', False])
cue('hp-s2b', 0.0, 'state', ['night', 0], note='the door bangs on the last note: back to the blue night, at once')
# Locked In: the dance (77.0-101.9 at 164: a bar 1.463 s); bars 13-16 the train runs one loop by itself and stops
cue('hp-02', 94.6, 'train', rate=0.171, note='the train starts by itself (dance bar 13)')
cue('hp-02', 100.45, 'train', rate=0, note='one loop, and stops (bar 17: they stare)')
# Places (hp-s2b): the door bangs 0, the keys 1-3.5 with the beam across the back windows; they scatter from 4.76
cue('hp-s2b', 1.0, 'flashlight', ['stairwell-door', 'window-measure@3.4', True], note='a beam swings across the back windows')
cue('hp-s2b', 2.2, 'flashlight', ['stairwell-door', 'centre@3.6', True])
cue('hp-s2b', 3.4, 'flashlight', ['stairwell-door', 'centre@3.6', False])
cue('hp-s2b', 5.0, 'bearHead', [1], fade=0.6, note='Dez dives into the bear')
cue('hp-s2b', 5.0, 'toyChest', [1], fade=0.5, note='Opal folds herself back into the toy chest')
cue('hp-s2b', 7.6, 'toyChest', [0], fade=0.6)
cue('hp-s2b', 8.9, 'bearHead', [0], fade=0.7)   # (the bear is on the apron's corner since 2026-12-21: Dez runs further)
# Scene 3 (hp-s3a): Walter in 0-5, his beam over the bear, the chest, the mannequins, the present; stops on it; on
cue('hp-s3a', 0, 'clock', [23.97]); cue('hp-s3a', 0.5, 'clock', [24.0], fade=56)
cue('hp-s3a', 0.3, 'flashlight', ['stairwell-door', 'bear-front@1.6', True], note='Walter comes in: the beam over the bear')
cue('hp-s3a', 1.3, 'flashlight', ['stairwell-door', 'toy-chest-front@0.5', True])
cue('hp-s3a', 2.2, 'flashlight', ['stairwell-door', 'mannequin-fifth@1.2', True])
cue('hp-s3a', 3.0, 'flashlight', ['stairwell-door', [21.95, 1.8, 2.05], True], note='he stops on the present; considers it')
cue('hp-s3a', 4.6, 'flashlight', ['stairwell-door', 'centre@0.2', True], note='moves on')
cue('hp-s3a', 13.0, 'flashlight', ['throne-seat', 'rocking-horse-push', False], note='he sits on the throne with his sandwich: the torch off')
# Forty Years of Nights
cue('hp-03', 0.5, 'clock', [24.1], fade=211)
cue('hp-03', 30, 'toy', ['dollshouse', True], note='the toys light one by one behind him: the doll\'s house lamp')
cue('hp-03', 50, 'toy', ['train', True], note="the train's headlamp")
cue('hp-03', 75, 'toy', ['star', True], note='the star on the tree')
for k, (t, v) in enumerate([(108.0, 0.7), (108.6, -0.55), (109.2, 0.4), (109.8, -0.28), (110.4, 0.15), (111.0, 0)]):
    cue('hp-03', t, 'toyMotion', ['horse', v], fade=0.6, **({'note': 'he gives the rocking horse a push (v4)'} if k == 0 else {}))
cue('hp-03', 198, 'toy', ['star', False], note='the music box winds down: the toys\' lights go out one by one')
cue('hp-03', 201, 'toy', ['train', False]); cue('hp-03', 204, 'toy', ['dollshouse', False])
# after Walter goes: Opal out of the chest, Dez out of the bear, for the office
cue('hp-s3b', 17.8, 'toyChest', [1], fade=0.8, note='Opal out of the chest')
cue('hp-s3b', 20.6, 'toyChest', [0], fade=0.8)
cue('hp-s3b', 18.0, 'bearHead', [1], fade=0.8, note='Dez out of the bear')
cue('hp-s3b', 21.4, 'bearHead', [0], fade=0.8)
# ---- (the longer evening) Quarter past twelve: the night; Walter's steps below (sfx 33.63)
cue('hp-s3c', 0, 'clock', [24.25]); cue('hp-s3c', 0.5, 'clock', [24.32], fade=52)
# QUIET AS A MOUSE (132; intro 0, verse1 14.55, chorus1 29.09, stop1 43.64, inter 47.27, verse2 54.55, verse3 69.09, chorus2 83.64,
# stop2 98.18, the dance break 101.82-130.91 (loud from 116.4), vamp 130.91, verse4 138.18, final 152.73, the dead stop 170.91, outro 172.73)
cue('hp-s3c', -2.0, 'state', ['mouse', 0], xfade=2.5, note='Quiet as a Mouse: cold steel moonlight, teal night lights, a white front wash — every face and foot readable')
cue('hp-09', 0.5, 'clock', [24.55], fade=175)
cue('hp-09', 98.25, 'toyMotion', ['jack', 1], fade=0.25, note='stop 2: the jack-in-the-box flies open')
cue('hp-09', 103.5, 'toyMotion', ['jack', 0], fade=1.2)
cue('hp-09', 102.6, 'train', rate=0.17, note='the dance break: the train starts by itself; Dez chases it round on tiptoe')
cue('hp-09', 114.6, 'train', rate=0, fade=1.0, note='Dez catches it')
cue('hp-09', 104.0, 'toyMotion', ['soldiers', 0.7], fade=1.2, note='the soldiers turn their heads to watch')
cue('hp-09', 116.4, 'toyMotion', ['soldiers', -0.6], fade=1.0)
cue('hp-09', 116.4, 'toysAll', [0.45], fade=1.5, note='the last eight bars of the break, loud: the toys awake behind them')
cue('hp-09', 130.9, 'toysAll', [0], fade=1.0)
cue('hp-09', 130.9, 'toyMotion', ['soldiers', 0], fade=0.8)
cue('hp-09', 152.73, 'toy', ['shelves', True], note='the final chorus, out loud')
cue('hp-09', 170.91, 'toy', ['shelves', False], note='the dead stop: they have shouted it')
# Mr. Pemberton's office: the steps go away (sfx 0), the handle turned (13.27 the creak), the diary; then six seconds to two
cue('hp-s3d', 0.0, 'state', ['night', 0], xfade=3.0, note='back to the blue night lights')
cue('hp-s3d', 13.27, 'officeDoor', [1], fade=2.0, note='the office door swings open with a creak: the green safe')
cue('hp-s3d', 0, 'clock', [24.62]); cue('hp-s3d', 0.5, 'clock', [24.7], fade=45)
cue('hp-s3d', -5.0, 'clock', [25.97], note='two in the morning (the time skips with the change)')
cue('hp-s3d', -3.0, 'state', ['lamp', 0], xfade=2.0, note='one pool of lamplight on the safe (brighter round the doorway since the longer evening)')
cue('hp-s4a', 21.0, 'clock', [26.0], fade=1.2, note='the clock strikes two')
# Left Thirty-One (sections: A 10.7-37.3, B 42.7-69.3, D 106.7-133.3, F 160-178.7 at 90)
cue('hp-04', 36.3, 'toy', ['dollshouse', True], note="'stop on fourteen': click, a lamp in the doll's house")
cue('hp-04', 68.5, 'toy', ['train', True], note="'once more around': the train's headlamp")
cue('hp-04', 132.0, 'toy', ['star', True], note="'Twenty-two. There's the wheel': the star on the tree")
cue('hp-04', 174.65, 'toysAll', [1], fade=0.3, note="'Eight.' (F bar 6, beat 3) a deep CLUNK: every toy lights up at once")
# hp-s4b: the safe opens (creak 1.0-3.2); the beam snaps on at 18.77
cue('hp-s4b', 1.0, 'safeDoor', [1], fade=2.2, note='the safe door swings open with a long creak')
CATCH = [19.9, 1.75, 3.3]                 # the four caught (the polish: downstage centre of the office door, where the house sees four faces)
cue('hp-s4b', 18.77, 'flashlight', ['stairwell-door', CATCH, True], note='the beam snaps on and pins all four, the fruitcake in their hands')
cue('hp-s4b', 18.77, 'state', ['caught', 0])
# Scene 5: the beam on them (the game moves it with Walter's hand); on Fitch; off; the night lights
cue('hp-s5a', 8.5, 'flashlight', ['stairwell-door', [20.85, 2.15, 3.0], True], note='the beam on Opal')
cue('hp-s5a', 10.6, 'flashlight', ['stairwell-door', [20.25, 2.25, 3.25], True], note='on Dez')
cue('hp-s5a', 12.86, 'flashlight', ['stairwell-door', [18.95, 2.0, 3.55], True], note='the beam stops on Fitch')
cue('hp-s5a', 16.0, 'flashlight', ['stairwell-door', CATCH, True])
cue('hp-s5a', 57.2, 'flashlight', ['stairwell-door', CATCH, False], note='he switches off the flashlight')
cue('hp-s5a', 57.4, 'state', ['night', 0], note='the torch off: the blue night lights')
# Inside Job
cue('hp-05', 0, 'state', ['alive', 0], note='the whole department alive in colour: every toy lit, chasing lights round the grotto')
cue('hp-05', 0, 'clock', [27.9]); cue('hp-05', 0.5, 'clock', [28.0], fade=210)
for a, b in [(86, 95), (99, 108), (112, 121), (125, 134)]:
    cue('hp-05', a, 'toyMotion', ['dance', 1], rate=0.625, fade=0.6, **({'note': 'the toys dance while backs are turned, and freeze'} if a == 86 else {}))
    cue('hp-05', b, 'toyMotion', ['dance', 0], rate=0.625, fade=0.6)
cue('hp-05', 110, 'throne', [1], fade=3, note='Dez and Fitch slide the red throne aside (shoutB)')
cue('hp-05', 123, 'rug', [1], fade=2, note='Marge lifts the snow-covered rug: a steel door in the floor')
cue('hp-05', 150.4, 'floorSafe', [1], fade=3, note='three clicks on three brass hits (147.2); the door lifts: golden light pours up')
# the change to five o'clock (hp-s5b's tail, 7.9-15.9; the longer evening: it was nearly seven)
for ch, v, f in [('throne', 0, 4), ('rug', 0, 4), ('floorSafe', 0, 4), ('toysAll', 0, 4), ('parcels', 0.12, 6), ('safeDoor', 0, 3), ('officeDoor', 0, 3)]:
    cue('hp-s5b', 8.3, ch, [v], fade=f, **({'note': "five o'clock: the throne back, the first parcels on the counter"} if ch == 'throne' else {}))
for t in ['dollshouse', 'train', 'star']: cue('hp-s5b', 8.3, 'toy', [t, False])
cue('hp-s5b', 8.3, 'state', ['wrap', 0], xfade=4.0, note="five o'clock: the counter's working lamp, the tree, the deep blue before dawn")
cue('hp-s5b', 8.3, 'clock', [28.97], note="just before five")
cue('hp-s5b', 11.4, 'bearHead', [1], fade=0.6, note='Dez climbs into the bear to sleep')
cue('hp-s5b', 13.6, 'bearHead', [0], fade=0.8)
cue('hp-s5d', 36.4, 'bearHead', [1], fade=0.7, note='"Bless you": Dez out of the bear, yawning')
cue('hp-s5d', 39.6, 'bearHead', [0], fade=0.8)
# FIVE O'CLOCK (the clock strikes five 3.0-9.0; the snore 39.64) and PAPER AND STRING (84; intro 0, verse1 11.43, chorus1 34.29, verse2 57.14,
# chorus2 80.0, the clarinet 102.86, bridge 114.29, verse3 (Walter) 137.14, final 160.0, outro 188.57-202.12)
cue('hp-s5c', 3.0, 'clock', [29.0], fade=1.2, note='the clock strikes five')
cue('hp-s5c', 4.5, 'clock', [29.15], fade=65)
cue('hp-s5c', 0, 'parcels', [0.3], fade=70, note='Fitch wraps: the parcels arrive one by one')
cue('hp-10', 0.5, 'clock', [29.85], fade=200)
cue('hp-10', 0, 'parcels', [0.62], fade=200)
cue('hp-10', 0, 'state', ['wrap', 1], fade=180, note='Paper and String: the counter lamp warms through the song')
cue('hp-10', 114.3, 'toy', ['dollshouse', True], note="the bridge ('it's Christmas, for one little moment'): the doll's house lamp")
cue('hp-10', 137.1, 'toy', ['star', True], note="Walter's verse: the star on the tree")
cue('hp-10', -6, 'toy', ['dollshouse', False])
# the change to nearly seven (hp-s5d's tail, 37.3-45.3)
cue('hp-s5d', -7.7, 'parcels', [1], fade=6, note='nearly seven: the parcels piled')
cue('hp-s5d', -7.7, 'toy', ['star', False])
cue('hp-s5d', -7.7, 'state', ['dawn', 0], xfade=4.0, note='the windows blue before the dawn')
cue('hp-s5d', -7.7, 'clock', [30.6], note='nearly seven')
DAWN_TO_CLUNK = round(7.2 + 32.83 + 70.6 + 22.09, 1)       # (from the tail to the seventh stroke in hp-s6b)
cue('hp-s5d', -7.2, 'clock', [30.98], fade=DAWN_TO_CLUNK)
cue('hp-s6a', 0, 'state', ['dawn', 0.4], fade=32, note='the windows turn from blue to rose: the wrapping line in the first warm light')
# WHAT WE'RE OWED (reprise) (84; intro 0, Dez 5.71, Marge 28.57, all 51.43, end 62.86-70.6): Marge's window light in the morning
cue('hp-11', 0, 'state', ['owed', 1], xfade=4.0, note="the reprise: Marge's window light again, gold, on the money and the ledger")
cue('hp-11', -3.0, 'state', ['dawn', 0.45], xfade=3.0)
cue('hp-s6b', 0, 'state', ['dawn', 0.62], fade=24, note='through rose to the first gold')
cue('hp-s6b', 22.09, 'elevatorBulb', ['green'], note='the seventh stroke: CLUNK, the red bulb goes green')
cue('hp-s6b', 22.09, 'clock', [31.0])
cue('hp-s6b', 22.09, 'floorDial', [4], fade=2.5)
cue('hp-s6b', 25.39, 'elevator', [1], fade=3, note='the brass doors slide open by themselves')
cue('hp-06', 0, 'state', ['dawn', 1], fade=150, note='to full gold by the last chorus: the brightest, warmest light of the show')
cue('hp-06', 86.0, 'gladysRibbon', [1], fade=8, note="'Gladys. She's coming with me': Fitch's very long ribbon")
cue('hp-06', 112.3, 'parcels', [0], fade=30, note='they load the parcels into the elevator (the parcels section)')
cue('hp-06', 0.5, 'clock', [31.05], fade=190)
cue('hp-06', -3, 'elevator', [0], fade=3, note='they crowd in; the brass doors close')
# the empty store
cue('hp-s7', 3, 'floorDial', [0], fade=5, note='the dial swings from 4 down to L')
# (the polish: the empty store plays — the toys wake one by one in the morning light, then bow lit by their own shelves)
cue('hp-s7', 8, 'toy', ['shelves', True], note='the shelves glow: the toys are waking')
cue('hp-s7', 9, 'toy', ['dollshouse', True]); cue('hp-s7', 10, 'toy', ['carousel', True])
cue('hp-s7', 10, 'toyMotion', ['carousel', 1.5], fade=9, note='the carousel turns by itself')
for t, v, f in [(12.0, 0.8, 0.8), (12.8, -0.8, 1.6), (14.4, 0.6, 1.5), (15.9, -0.4, 1.4), (17.3, 0.2, 1.2), (18.5, 0, 1.0)]: cue('hp-s7', t, 'toyMotion', ['horse', v], fade=f, **({'note': 'the rocking horse rocks, and settles'} if t == 12.0 else {}))
cue('hp-s7', 13, 'toy', ['robots', True]); cue('hp-s7', 14, 'toy', ['star', True])
cue('hp-s7', 16, 'train', rate=0.125, note='the train starts by itself and runs its loop')
cue('hp-s7', 24, 'train', rate=0)
cue('hp-s7', 26, 'toyMotion', ['soldiers', -0.4], fade=0.6, note='the soldiers turn to face front')
cue('hp-s7', 27, 'toyMotion', ['soldiers', 0], fade=0.8)
cue('hp-s7', 29, 'toyMotion', ['jack', 1], fade=0.4, note='the jack-in-the-box opens')
cue('hp-s7', 30.5, 'toysAll', [0.75], fade=1.5, note='every toy lit for its bow: readable from the back row')
cue('hp-s7', 33.5, 'toyMotion', ['dance', 0.5], rate=1.0, note='a little dance of the toys before the bow')
cue('hp-s7', 38.5, 'toyMotion', ['dance', 0], rate=1.0)
cue('hp-s7', 39, 'toysBow', [1], fade=3, note='all the toys take a bow')
cue('hp-s7', 46, 'state', ['blackout', 0], note='blackout')
cue('hp-s7', 46, 'toysBow', [0], fade=1)
cue('hp-s7', 46, 'toysAll', [0]); cue('hp-s7', 46, 'toyMotion', ['carousel', 0])
# the bows: five up in the elevator, one ding each (sfx), then the doors on nobody and the mannequins' bow
cue('hp-07', 0, 'state', ['bows', 0], note='the curtain call')
cue('hp-07', 0, 'toyMotion', ['jack', 0]); cue('hp-07', 0, 'train', rate=0.1)
cue('hp-07', 0, 'gladysRibbon', [0])
for k, t in enumerate([6, 13, 20, 27, 34]):
    cue('hp-07', t, 'floorDial', [4], fade=2, **({'note': 'the five come up in the elevator, one ding each'} if k == 0 else {}))
    cue('hp-07', t + 2.2, 'elevator', [1], fade=1.2)
    cue('hp-07', t + 5.5, 'elevator', [0], fade=1.2)
    cue('hp-07', t + 6.8, 'floorDial', [0], fade=0.1)
cue('hp-07', 41, 'floorDial', [4], fade=2)
cue('hp-07', 43, 'elevator', [1], fade=1.2, note='the doors open on nobody')
cue('hp-07', 44, 'state', ['bows', 1], fade=3, note='the store goes down to one lamp: the mannequin family lit for a bow of their own')
cue('hp-07', 48.5, 'toysAll', [0.7], fade=1.5, note='the toys lit for their bow in the dark store')
cue('hp-07', 50, 'toysBow', [1], fade=2)
cue('hp-07', -2, 'train', rate=0, fade=2)

total = round(sum(it['seconds'] for it in items), 3)
show = {'version': 1, 'title': "The Heist at Pemberton's", 'house': 'theatre2',
        'note': "One act, no interval. Written by tools/pembertons-show.py from the recordings' index on 2026-12-21: every item is its "
                "real recording (clip = its measured length; tail = silent stage business after it), the in-song spoken lines are "
                "overlays on the songs' own vamps and stops, the sound effects are made in the page. Times in cues are seconds from "
                "the item's start; a negative at counts back from the item's end.",
        'audioReady': True, 'items': items, 'cues': C, 'seconds': total}
json.dump(show, open('assets/pembertons-show.json', 'w', encoding='utf-8', newline='\n'), indent=1, ensure_ascii=False)
print('items', len(items), 'cues', len(C), 'seconds', total, '=', f'{int(total // 60)} min {total % 60:.1f} s')

# the page's fallback length for Theatre 2 (used before or without the show file: the houses' timetable, the curtain finder) follows the file
import re
page = open('midtown.html', encoding='utf-8').read()
new = re.sub(r'const T2_LEN_FALLBACK = [0-9.]+;   // <t2-len>', f'const T2_LEN_FALLBACK = {round(total, 1)};   // <t2-len>', page)
if new != page: open('midtown.html', 'w', encoding='utf-8').write(new); print('midtown.html: T2_LEN_FALLBACK', round(total, 1))
