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
    if 'strikes seven' in t: return 'clock', 7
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
  scene('hp-s2b', 'hp-s2b-places.mp3', 'Scene 2: Places'),
  scene('hp-s3a', 'hp-s3a-the-night-guard.mp3', 'Scene 3: The night guard'),
  song('hp-03', 'hp-03-forty-years-of-nights', 'Forty Years of Nights', [
      ('hp-03-spoken-1.mp3', 165.8, [165.6, 171.4], 'verse 6 bars 13-16 (165.6-172.0): the music box alone, "Honest men are terribly slow, Gladys."')]),
  scene('hp-s3b', 'hp-s3b-he-knows.mp3', 'Scene 3: He knows', tail=6.0),
  scene('hp-s4a', 'hp-s4a-the-safe.mp3', 'Scene 4: The safe'),
  song('hp-04', 'hp-04-left-thirty-one', 'Left Thirty-One', [
      ('hp-04-spoken-1.mp3', 144.1, [144.0, 149.3], 'section E bars 5-6, the soft vamp (144.0-149.3): Marge, "It\'s what?"')]),
  scene('hp-s4b', 'hp-s4b-the-fruitcake.mp3', 'Scene 4: The fruitcake'),
  scene('hp-s5a', 'hp-s5a-caught.mp3', 'Scene 5: Caught'),
  song('hp-05', 'hp-05-inside-job', 'Inside Job', [
      ('hp-05-spoken-1.mp3', 134.6, [134.4, 147.2], 'the down vamp "spoken" (134.4-147.2, 8 quieter bars): Walter, Opal, Walter at the floor safe')]),
  scene('hp-s5b', 'hp-s5b-the-timer.mp3', 'Scene 5: The timer', tail=8.0),
  scene('hp-s6a', 'hp-s6a-christmas-morning.mp3', 'Scene 6: Christmas morning'),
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
cue('hp-s2b', 8.0, 'bearHead', [0], fade=0.8)
# Scene 3 (hp-s3a): Walter in 0-5, his beam over the bear, the chest, the mannequins, the present; stops on it; on
cue('hp-s3a', 0, 'clock', [23.97]); cue('hp-s3a', 0.5, 'clock', [24.0], fade=56)
cue('hp-s3a', 0.3, 'flashlight', ['stairwell-door', 'bear-front@1.6', True], note='Walter comes in: the beam over the bear')
cue('hp-s3a', 1.3, 'flashlight', ['stairwell-door', 'toy-chest-front@0.5', True])
cue('hp-s3a', 2.2, 'flashlight', ['stairwell-door', 'mannequin-fifth@1.2', True])
cue('hp-s3a', 3.0, 'flashlight', ['stairwell-door', [23.25, 1.8, 2.25], True], note='he stops on the present; considers it')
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
# the change to two in the morning (hp-s3b's tail, 21.3-27.3)
cue('hp-s3b', -5.5, 'officeDoor', [1], fade=3, note='the office door stands open: the green safe')
cue('hp-s3b', -5.0, 'clock', [25.97], note='two in the morning (the time skips with the change)')
cue('hp-s3b', -3.0, 'state', ['lamp', 0], note='one tight pool of lamplight on the safe')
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
# the change to nearly seven (hp-s5b's tail, 7.9-15.9)
for ch, v, f in [('throne', 0, 4), ('rug', 0, 4), ('floorSafe', 0, 4), ('toysAll', 0, 4), ('parcels', 1, 6), ('safeDoor', 0, 3), ('officeDoor', 0, 3)]:
    cue('hp-s5b', 8.3, ch, [v], fade=f, **({'note': 'nearly seven: the throne back, the parcels piled'} if ch == 'throne' else {}))
for t in ['dollshouse', 'train', 'star']: cue('hp-s5b', 8.3, 'toy', [t, False])
cue('hp-s5b', 8.3, 'state', ['dawn', 0], note='the windows blue before the dawn')
cue('hp-s5b', 8.3, 'clock', [30.6], note='nearly seven'); cue('hp-s5b', 8.8, 'clock', [30.98], fade=60)
cue('hp-s6a', 0, 'state', ['dawn', 0.62], fade=56, note='the windows turn from blue through rose to the first gold: the wrapping line starts in warm morning light')
cue('hp-s6a', 54.9, 'elevatorBulb', ['green'], note='the seventh stroke: CLUNK, the red bulb goes green')
cue('hp-s6a', 54.9, 'clock', [31.0])
cue('hp-s6a', 54.9, 'floorDial', [4], fade=2.5)
cue('hp-s6a', 58.2, 'elevator', [1], fade=3, note='the brass doors slide open by themselves')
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
