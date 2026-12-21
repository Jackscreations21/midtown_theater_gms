# The Heist at Pemberton's: the scenes' blocking (read by tools/pembertons-blocking.py; b(), prop(), gladys are its helpers).
# b(who, item, at, to=None, **kw): a beat. to: a set place (api.places; 'name+dx,dz' offsets it), or [x, z] world.
#   speed (m/s, 1.1 by default), direct (straight, into a piece: climbing into the bear, the chest), face (the set's degrees: 0
#   the house, +90 stage left; or a place; or '@who'; or [x, z]), pose (idle, still, freeze, mannequin, sit, sitread, kneel,
#   crouch, dance, swing, press, reach, pickup, frantic, yes, no), arms (the business: wrap, tear, count, write, read, readR,
#   unroll, lean, plan, point, pointup, count5, glass, pat, wrist, carry, snap, tiptoe, sway, measure, rattle, dial, handle,
#   push, lift, key, conduct, finish, bow, wave, cap, eat, pass; None for none), rate (a dance's or a business's speed), hide
#   (True, False, or a set channel: 'bearHead' / 'toyChest' — seen only while it is open), now (pose and arms at the beat, not
#   on arrival), faceNow, hideNow (False: hidden on arrival), style ('tiptoe').
# Line times are the recordings' index's; song times the score's sections (tools/pembertons-show.py lists them).
S1, P1, S1B, S2, P2, S2B, S3, P3, S3B, S4, P4, S4B, S5, P5, S5B, S6, P6, S7, P7 = ['hp-s1a', 'hp-01', 'hp-s1b', 'hp-s2a', 'hp-02', 'hp-s2b', 'hp-s3a', 'hp-03', 'hp-s3b', 'hp-s4a', 'hp-04', 'hp-s4b', 'hp-s5a', 'hp-05', 'hp-s5b', 'hp-s6a', 'hp-06', 'hp-s7', 'hp-07']
OFF = [15.6, 5.88]                       # beyond the stairwell door (Walter's way in and out)
R150, R157, R124 = 150 / 120, 164 / 120, 124 / 120   # Dance_Loop at the song's tempo
SNAP152 = 152 / 60 / 2                   # a snap every two beats
ALL4 = ['marge', 'dez', 'fitch', 'opal']; ALL5 = ALL4 + ['walter']

# ================================================================ SCENE 1: CLOSING TIME
b('fitch', S1, 0, 'wrap-counter-behind', face=8, arms='wrap', rate=1.0)
b('fitch', S1, 14.6, arms='wrap', rate=2.2, now=True)                                  # wraps a box at great speed, then the tape dispenser
b('fitch', S1, 19.6, arms=None, face=40, now=True, faceNow=True)                        # looks around
b('fitch', S1, 24.0, face=-40, faceNow=True)
b('fitch', S1, 29.6, face='@marge', faceNow=True)
b('fitch', S1, 51.6, arms='wrist', now=True)                                            # holds up his wrist: the watch is gift-wrapped
b('fitch', S1, 54.6, arms=None, now=True, face='@marge', faceNow=True)
b('opal', S1, 0, 'toy-chest-inside', pose='crouch', hide='toyChest')
b('opal', S1, 25.0, pose='idle', now=True)                                              # stands up in the chest as the lid lifts
b('opal', S1, 25.6, 'toy-chest-front', direct=True, speed=0.7, hide=False)               # climbs out, the book under her arm
b('opal', S1, 28.2, [19.35, 3.05], speed=0.8, face='@marge')
b('opal', S1, 56.6, [23.4, 2.6], speed=1.25, face=-150)                                        # gather round
b('dez', S1, 0, 'bear-inside', face=18, hide='bearHead')
b('dez', S1, 38.2, 'bear-front', direct=True, speed=0.55, hide=False)                   # climbing out of the bear
b('dez', S1, 42.2, face='@marge', faceNow=True)
b('dez', S1, 56.6, 'crayon-plan-2', speed=1.1)
b('marge', S1, 0, 'mannequin-fifth', pose='mannequin')
b('marge', S1, 26.0, pose='idle', now=True, face=0, faceNow=True)                       # the fifth figure moves
b('marge', S1, 34.95, face='gladys', faceNow=True, arms='pat', now=True)                # pats the mother mannequin on the shoulder
b('marge', S1, 37.6, arms=None, now=True, face=-10, faceNow=True)
b('marge', S1, 38.4, 'mannequin-step-down', direct=True, speed=0.6)                     # steps down
b('marge', S1, 42.0, face='@dez')
b('marge', S1, 56.6, 'crayon-plan-1', speed=1.3, arms='unroll')                         # the roll from her coat, unrolled across the counter
b('walter', S1, 0, OFF, hide=True)

# ================================================================ THE PLAN (152: a bar 1.579 s; intro 0, verse1 12.6, chorus 31.6, now-you 50.5,
# verse2 53.7, chorus 72.6, the tiptoe dance 91.6 (bars 4, 8, 12 frozen), exchange 110.5, verse4 135.8, final 154.7)
for w in ['marge', 'dez', 'opal']: b(w, P1, 0, arms='snap', rate=SNAP152, now=True, face='wrap-counter-behind', faceNow=True)
b('fitch', P1, 0, arms='snap', rate=SNAP152, now=True, face=8, faceNow=True)
b('marge', P1, 12.6, arms='plan', now=True)
b('marge', P1, 31.6, arms='snap', now=True, face=-10, faceNow=True)
for w in ['dez', 'opal']: b(w, P1, 31.6, face=0, faceNow=True)
b('marge', P1, 50.5, arms='point', now=True, face='@opal', faceNow=True)                # "Now you."
b('marge', P1, 53.0, arms='snap', now=True)
b('opal', P1, 53.7, arms=None, now=True, face=-20, faceNow=True)
b('fitch', P1, 63.0, arms='wrap', rate=1.0, now=True)
b('opal', P1, 72.6, arms='snap', now=True)
b('fitch', P1, 72.6, arms='snap', now=True)
for w in ['marge', 'dez', 'opal']: b(w, P1, 72.6, face=0, faceNow=True)
# to the line: Marge at the stage-left end, Fitch at the stage-right end
for w, x, t in [('marge', 19.6, 88.4), ('dez', 20.4, 88.4), ('opal', 21.2, 88.6), ('fitch', 22.0, 87.6)]:
    b(w, P1, t, [x, 1.45], speed=1.5 if w == 'fitch' else 1.1, face=90, arms='tiptoe', now=True)
X = {'marge': 19.6, 'dez': 20.4, 'opal': 21.2, 'fitch': 22.0}
bar = 4 * 60 / 152
for t0, dx in [(91.6, -1.2), (91.6 + 4 * bar, -1.2), (91.6 + 8 * bar, 1.2)]:
    walk = 3 * bar
    for w in X:
        X[w] += dx
        b(w, P1, round(t0, 2), [round(X[w], 2), 1.45], speed=round(1.2 / (walk - 0.45), 3), style='tiptoe', pose='freeze', face=90 if dx < 0 else -90)
    for w in X: b(w, P1, round(t0 + walk + bar, 2), pose='idle', now=True)               # the frozen bar ends
for w in X: b(w, P1, 110.5, arms=None, now=True)                                        # the exchange: Dez, Marge and Opal trade
b('dez', P1, 110.5, face='@marge', faceNow=True)
b('marge', P1, 110.5, face='@dez', faceNow=True)
b('opal', P1, 110.5, face='@dez', faceNow=True)
b('fitch', P1, 110.5, face='@dez', faceNow=True)
b('marge', P1, 135.0, [18.6, 0.9], speed=0.8, face=0)                                  # Marge's verse, downstage
for w in ['dez', 'opal', 'fitch']: b(w, P1, 136.5, face='@marge', faceNow=True)
for w in X: b(w, P1, 154.7, arms='snap', now=True, face=0, faceNow=True)
for w in X: b(w, P1, 175.8, arms=None, pose='freeze', now=True)                         # the last snap: CLUNK

# ================================================================ THE CLUNKS (and 6 s to twenty minutes later)
b('dez', S1B, 4.6, face='@fitch', faceNow=True, pose='idle', now=True)
b('fitch', S1B, 6.6, face='@dez', faceNow=True, pose='idle', now=True)
b('marge', S1B, 7.6, pose='idle', now=True)
b('opal', S1B, 7.6, pose='idle', now=True)
b('dez', S1B, 8.7, 'elevator-door', speed=1.5, pose='press')                            # pressing the elevator button again and again
b('fitch', S1B, 8.7, 'wrap-counter-behind', speed=1.2, arms='wrap', rate=1.4, face=8)    # wrapping a toy drum
b('opal', S1B, 8.9, 'tree-reading', speed=1.1, pose='sitread', arms='page')              # reading by the light of the tree
b('marge', S1B, 10.2, 'elevator-plate', speed=1.5, face=180)                             # studying the brass plate

# ================================================================ SCENE 2: LOCKED IN
b('marge', S2, 9.6, face='@dez', faceNow=True)
b('dez', S2, 9.7, pose='idle', now=True, face='@marge', faceNow=True)
b('fitch', S2, 11.0, arms=None, now=True, face='@marge', faceNow=True)
b('marge', S2, 15.3, face='@fitch', faceNow=True)
b('fitch', S2, 26.0, arms='wrap', now=True, rate=1.0)
b('dez', S2, 33.0, 'stairwell-door', speed=2.4, arms='rattle')                          # tries the stairwell door: locked
b('dez', S2, 36.6, [17.2, 6.75], speed=1.4, arms='measure', face=180)                   # tries a window: painted shut
b('dez', S2, 39.2, arms=None, now=True, face='@marge', faceNow=True)

# ================================================================ LOCKED IN (150, then 164 from 62.4)
b('dez', P2, 9.6, 'centre+0,-0.4', speed=1.2, pose='frantic', face=0)                    # Dez leads, getting more frantic
b('dez', P2, 25.6, pose='dance', rate=R150, now=True)
b('marge', P2, 41.6, [20.85, 2.95], speed=1.2, face='@dez')                             # "Now breathe"
b('fitch', P2, 44.0, arms=None, now=True)
b('fitch', P2, 44.2, [21.65, 2.35], speed=1.1, face='@dez')
for w in ['marge', 'dez', 'fitch']: b(w, P2, 54.4, face='@opal', faceNow=True, pose='still', now=True)   # the music stops dead: "A what?"
b('opal', P2, 62.4, pose='idle', arms=None, now=True)
for w in ['marge', 'dez', 'fitch']: b(w, P2, 62.4, pose='dance', rate=R157, now=True, face=0, faceNow=True)
b('opal', P2, 65.5, pose='dance', rate=R157, now=True)
# the frantic dance break: Dez rattles every door, Fitch looks in the mailbox, Marge measures the window with a ribbon
for w in ALL4: b(w, P2, 77.0, pose='idle', now=True)
b('dez', P2, 77.0, 'elevator-door', speed=1.8, arms='rattle')
b('dez', P2, 83.4, 'office-glass+0.2,0', speed=2.0, arms='rattle')
b('dez', P2, 89.6, 'stairwell-door', speed=2.0, arms='rattle')
b('fitch', P2, 77.2, 'mailbox', speed=1.3, pose='press')
b('marge', P2, 77.0, [23.0, 6.6], speed=1.3, arms='measure', face=180)
b('opal', P2, 77.0, arms='page', now=True)                                             # turns a page without looking up
for w in ALL4: b(w, P2, 95.6, pose='still', arms=None, now=True, face=[20.0, 0.2], faceNow=True)   # the train: they stare
b('dez', P2, 101.9, [19.4, 2.55], speed=1.2, face='@marge', pose='idle')
b('marge', P2, 101.9, [20.45, 2.3], speed=1.3, face='@dez', pose='idle')
b('fitch', P2, 101.9, [21.35, 2.65], speed=1.2, face='@dez', pose='idle', arms='wrap')
b('opal', P2, 101.9, [18.55, 3.0], speed=0.8, face='@dez', pose='idle')
b('fitch', P2, 118.0, arms=None, now=True)
b('marge', P2, 126.8, face=0, faceNow=True)                                             # "We'll wave."
for w in ALL4: b(w, P2, 137.0, pose='dance', rate=R157, now=True, face=0, faceNow=True)
for w in ALL4: b(w, P2, 157.6, arms='finish', now=True)
for w in ALL4: b(w, P2, 160.4, pose='still', arms=None, now=True)

# ================================================================ PLACES (the door bangs 0, the keys 1-3.5, "Places." 3.5, they scatter 4.76)
for w in ALL4: b(w, S2B, 0.2, face='stairwell-door', faceNow=True)
b('marge', S2B, 3.4, arms='point', now=True)
b('marge', S2B, 4.6, arms=None, now=True)
b('dez', S2B, 4.8, 'bear-front', speed=2.3, pose='idle')
b('dez', S2B, 5.0, 'bear-inside', direct=True, speed=1.3, hide='bearHead', hideNow=False, face=18)   # dives into the bear
b('opal', S2B, 4.8, 'toy-chest-front', speed=1.6)
b('opal', S2B, 5.0, 'toy-chest-inside', direct=True, speed=1.0, pose='crouch', hide='toyChest', hideNow=False)
b('marge', S2B, 4.8, 'mannequin-step-down', speed=1.8)
b('marge', S2B, 5.0, 'mannequin-fifth', direct=True, speed=1.0, pose='mannequin')
b('fitch', S2B, 4.8, face=90, faceNow=True)                                             # panics
b('fitch', S2B, 5.4, face=-90, faceNow=True)
b('fitch', S2B, 5.9, [23.25, 2.25], speed=1.8, arms='carry', face=8)                     # wraps himself in holly paper
b('fitch', S2B, 9.7, hide=True)

# ================================================================ SCENE 3: THE NIGHT GUARD
b('walter', S3, 0.0, 'stairwell-door', direct=True, speed=0.8, hide=False, face='centre')   # in by the stairwell door, the beam sweeping
b('walter', S3, 1.2, [17.9, 5.4], speed=0.6, face='centre')                             # (the polish) out past the mannequins, where the centre seats see him
b('walter', S3, 9.2, [21.45, 2.4], speed=1.55, arms='reach', face=172)                  # the lunch pail on the wrap counter
b('walter', S3, 14.9, arms=None, now=True)
b('walter', S3, 15.0, 'throne-seat', speed=1.45, pose='sit', face=0)                    # sits on Santa's throne
b('walter', S3, 22.4, arms='count5', now=True)                                          # counts the mannequins: five
b('walter', S3, 25.4, arms=None, now=True)
b('walter', S3, 26.0, arms='write', now=True)                                           # ticks his notebook: five mannequins, all present
b('walter', S3, 31.0, arms=None, now=True)
b('walter', S3, 48.1, arms='eat', now=True)                                             # he eats
b('walter', S3, 52.6, arms=None, now=True)
b('walter', S3, 54.5, arms='eat', now=True)

# ================================================================ FORTY YEARS OF NIGHTS (3/4 at 112; v1 11.2, v2 37, v3 62.7, v4 94.8, v5 120.5,
# v6 146.3 (bars 13-16 the music box alone, the spoken line), v7 172, the wind-down 197.7)
b('walter', P3, 19.0, arms=None, now=True)
b('walter', P3, 62.7, pose='idle', now=True)
b('walter', P3, 64.2, [20.0, 2.6], speed=0.6, face=0)                                   # v3, to the house
b('walter', P3, 95.0, [23.15, 2.25], speed=0.8, arms='reach', face=-96)                 # rights a fallen soldier
b('walter', P3, 100.0, arms=None, now=True)
b('walter', P3, 100.4, 'rocking-horse-push', speed=0.75, arms='push')                   # gives the rocking horse a push
b('walter', P3, 109.6, arms=None, now=True)
b('walter', P3, 110.0, [19.25, 3.35], speed=0.8, arms='lift', face=-150)                # tucks a blanket round a doll
b('walter', P3, 117.5, arms=None, now=True)
b('walter', P3, 120.5, 'throne-seat', speed=0.8, pose='sit', face=0)                    # v5: "I sit on this throne"
b('walter', P3, 146.3, pose='idle', now=True)
b('walter', P3, 147.6, 'office-glass+0.2,0', speed=0.8, arms='glass', face=180)               # his hand flat on the frosted glass
b('walter', P3, 172.0, arms=None, now=True)
b('walter', P3, 172.6, [19.7, 3.0], speed=0.7, face=0)                                  # v7: goodnight to the fourth floor
b('walter', P3, 197.7, [21.45, 2.4], speed=0.9, arms='reach', face=172)                 # picks up his lunch pail and his flashlight
b('walter', P3, 203.6, arms=None, now=True)
b('walter', P3, 204.0, 'stairwell-door', speed=1.0, face=-90)                           # at the stairwell door he turns back

# ================================================================ HE KNOWS (and 6 s to two in the morning)
b('walter', S3B, 12.3, OFF, direct=True, speed=0.8, hide=True, hideNow=False)            # he goes
b('fitch', S3B, 15.0, hide=False, arms=None, now=True, face=-20, faceNow=True)           # the present unwraps
b('marge', S3B, 16.8, pose='idle', now=True, face='@fitch', faceNow=True)
b('marge', S3B, 17.6, 'mannequin-step-down', direct=True, speed=0.6)                    # stepping down, shaken
b('opal', S3B, 18.0, pose='idle', now=True)
b('opal', S3B, 18.6, 'toy-chest-front', direct=True, speed=0.8, hide=False)
b('opal', S3B, 20.0, 'safe-kneel', speed=1.0, pose='kneel', face=180)                    # the stethoscope to the steel
b('dez', S3B, 18.4, 'bear-front', direct=True, speed=0.8, hide=False)
b('dez', S3B, 20.2, [17.4, 6.45], speed=1.1)
b('fitch', S3B, 17.2, 'office-crowd-1', speed=1.05)
b('marge', S3B, 19.6, [16.95, 6.75], speed=1.0)

# ================================================================ SCENE 4: THE SAFE
for w in ['marge', 'dez', 'fitch']: b(w, S4, 0.0, face='@opal', faceNow=True)
b('marge', S4, 17.6, arms='wrist', now=True)                                            # her wrist: no watch
b('marge', S4, 19.5, arms=None, now=True)
for w in ALL4: b(w, S4, 20.9, face='stairwell-door', faceNow=True)                      # a clock strikes two
for w in ['marge', 'dez', 'fitch']: b(w, S4, 24.2, face='@opal', faceNow=True)
b('opal', S4, 24.2, face=180, faceNow=True, arms='dial', now=True)

# ================================================================ LEFT THIRTY-ONE (90; the dial in time; the three creep in and sway from D, 106.7)
b('marge', P4, 106.7, [16.9, 7.18], speed=0.3, arms='sway')
b('dez', P4, 106.7, [17.2, 6.82], speed=0.3, arms='sway')
b('fitch', P4, 106.7, [17.5, 7.15], speed=0.3, arms='sway')
for w in ['marge', 'dez', 'fitch']: b(w, P4, 174.6, arms=None, pose='still', now=True)   # "Eight." CLUNK
b('opal', P4, 174.6, arms=None, now=True)

# ================================================================ THE FRUITCAKE
b('opal', S4B, 0.0, arms='handle', now=True)                                            # takes the handle and pulls
b('opal', S4B, 3.2, pose='idle', arms=None, now=True)
b('fitch', S4B, 3.2, [17.95, 6.85], speed=0.6, arms='lean', face='safe-kneel')
b('dez', S4B, 3.2, arms='lean', now=True, face='safe-kneel', faceNow=True)
b('opal', S4B, 4.2, [17.6, 7.45], direct=True, speed=0.6, face='safe-kneel')
b('marge', S4B, 5.0, [17.15, 7.55], speed=0.6, arms='press', face=180)                   # reaches in: a fruitcake in a tin, a card
b('fitch', S4B, 5.6, arms=None, now=True)
b('dez', S4B, 5.6, arms=None, now=True)
b('marge', S4B, 9.6, arms='read', now=True)
b('marge', S4B, 12.6, arms=None, now=True, face='@fitch', faceNow=True)
# (the polish: out of the office with the fruitcake to downstage centre of its door, where the beam pins them and the house sees
# four faces: CATCH in tools/pembertons-show.py)
CAUGHT = {'fitch': [18.95, 3.55], 'marge': [19.6, 3.3], 'dez': [20.25, 3.25], 'opal': [20.85, 3.0]}
b('fitch', S4B, 13.4, [17.85, 7.0], speed=0.6, arms='readR')                            # takes the fruitcake, turns it over
b('fitch', S4B, 14.4, CAUGHT['fitch'], speed=1.25, arms='readR', face=-20)              # out into the store with it, turning it over
b('marge', S4B, 13.6, CAUGHT['marge'], speed=1.35, face='@fitch')
b('dez', S4B, 14.0, CAUGHT['dez'], speed=1.35, face='@fitch')
b('opal', S4B, 14.2, CAUGHT['opal'], speed=1.45, face='@fitch')
b('fitch', S4B, 17.3, arms=None, now=True)
b('walter', S4B, 16.4, 'stairwell-door', direct=True, speed=0.8, hide=False, face=[19.9, 3.3])   # the beam from the stairwell door
b('walter', S4B, 17.4, [17.85, 5.3], speed=0.8, face=[19.9, 3.3])                     # one step out of the doorway: seen from the centre
for w in ALL4: b(w, S4B, 19.3, face='@walter', faceNow=True, pose='still', now=True)
for w in ALL4: b(w, S4B, 24.4, arms='handsup', now=True, pose='idle')

# ================================================================ SCENE 5: CAUGHT
b('walter', S5, 0.0, [18.15, 2.45], speed=0.55, face='@marge')                         # comes forward slowly, down to face them
b('walter', S5, 8.5, face='@opal', faceNow=True)
b('walter', S5, 10.6, face='@dez', faceNow=True)
b('walter', S5, 14.3, face='@fitch', faceNow=True)
b('walter', S5, 20.5, face='@opal', faceNow=True)
b('dez', S5, 35.6, [20.3, 2.75], speed=0.5, face='@walter')                            # a step toward him
b('walter', S5, 34.2, [17.2, 6.98], speed=1.3, arms='press', face=180)                  # looks into the empty safe; the card
b('walter', S5, 41.4, arms=None, now=True)
b('walter', S5, 41.6, [18.4, 2.5], speed=0.8, face='@marge')
b('walter', S5, 51.4, face='@marge', faceNow=True)
for w in ALL4: b(w, S5, 57.5, arms=None, now=True)                                      # the torch off: hands down
b('fitch', S5, 60.0, arms='wrap', rate=1.8, now=True)                                   # nervous: he wraps whatever is in his hands
b('fitch', S5, 71.0, arms=None, now=True)
b('walter', S5, 58.3, arms='cap', now=True)                                             # takes off his cap
b('walter', S5, 59.6, arms=None, now=True, face='@dez', faceNow=True)                   # "Son, the telephones…"
b('walter', S5, 78.0, face='throne-seat', faceNow=True, arms='point', now=True)         # points his dark flashlight up centre
for w in ALL4: b(w, S5, 82.6, face='throne-seat', faceNow=True)                         # they all look at the grotto
b('walter', S5, 83.2, arms=None, now=True)
for w in ALL4: b(w, S5, 85.0, face='@walter', faceNow=True)
b('walter', S5, 92.9, arms='cap', now=True)                                             # the cap back on, at an angle
b('walter', S5, 94.6, arms=None, now=True)

# ================================================================ INSIDE JOB (150; verse 12.8, chorus1 32, trades 44.8, chorus2 64, tag 76.8,
# shoutA 83.2 (to the grotto), tenorsolo 96, shoutB 108.8 (the throne), trade 121.6 (the rug), spoken 134.4, hits 147.2, door
# 150.4, hushed 156.8, quiet 160, silence 179.2, kickin 180.8, last 187.2, end 200-209.6)
b('walter', P5, 12.8, [20.0, 1.9], speed=1.25, pose='swing', rate=R150, face=0)          # light on his feet, for the first time
b('fitch', P5, 18.0, [22.0, 2.45], speed=1.1, arms='reach', face=172)                    # the fruitcake on the wrap counter
b('fitch', P5, 26.6, arms=None, now=True)
for w, x, t in [('marge', 19.2, 44.8), ('opal', 18.4, 48.0), ('dez', 20.8, 51.2), ('fitch', 21.6, 54.4)]:   # the others fall in, one by one
    b(w, P5, t, [x, 1.9], speed=1.4, pose='swing', rate=R150, face=0)
for w in ALL5: b(w, P5, 81.4, arms='finish', now=True)
for w in ALL4: b(w, P5, 83.2, arms=None, pose='idle', now=True)
b('walter', P5, 83.2, [20.05, 4.75], speed=1.1, arms='conduct', pose='idle', face=180)   # leads them to the grotto like a conductor
b('marge', P5, 84.0, [18.95, 5.0], speed=1.0, face=180)
b('opal', P5, 84.2, [19.1, 3.95], speed=1.0, face=180)
b('dez', P5, 84.4, [20.85, 3.85], speed=1.0, face=180)
b('fitch', P5, 84.6, [21.0, 2.95], speed=1.0, face=180)
b('walter', P5, 104.0, [20.55, 4.55], speed=0.6, face=180)
b('dez', P5, 105.0, [19.15, 6.0], speed=1.0, arms='push', face=-90)                      # Dez and Fitch slide the red throne aside
b('fitch', P5, 106.6, [19.25, 6.62], speed=1.2, arms='push', face=-90)
b('dez', P5, 110.0, [19.65, 5.98], speed=0.2, arms='push', face=-90)
b('fitch', P5, 110.0, [19.75, 6.6], speed=0.2, arms='push', face=-90)
b('dez', P5, 113.4, arms=None, now=True)
b('fitch', P5, 113.4, arms=None, now=True)
b('marge', P5, 118.0, 'rug-lift', speed=0.9, arms='lift')                               # Marge lifts the snow-covered rug
b('marge', P5, 126.0, arms=None, now=True)
b('marge', P5, 126.4, [18.65, 5.5], speed=0.8, face='floor-safe-kneel')
b('walter', P5, 125.4, 'floor-safe-around-5', speed=0.8, arms='key', face=180)          # one key from his ring of fifty, without looking
b('walter', P5, 131.0, arms=None, now=True)
b('dez', P5, 127.0, [20.65, 5.1], speed=0.8, face=[19.8, 6.15])
b('fitch', P5, 127.4, 'floor-safe-around-2', speed=0.8)
b('opal', P5, 128.0, 'floor-safe-kneel', speed=0.9, pose='kneel', face=-90)              # Opal kneels at the floor safe
b('walter', P5, 134.6, face='@opal', faceNow=True)                                      # "Miss Finch. If you'd do the honours."
b('opal', P5, 146.6, arms='dial', now=True)                                             # three quick clicks on three brass hits
b('opal', P5, 149.6, arms=None, now=True)
for w in ['marge', 'dez', 'fitch', 'walter']: b(w, P5, 150.4, face=[19.8, 6.15], faceNow=True, arms='lean', now=True)   # golden light on their faces
for w in ['marge', 'dez', 'fitch', 'walter']: b(w, P5, 156.0, arms=None, now=True)
b('marge', P5, 158.4, arms='lift', now=True)                                            # the ledger lifted out
b('marge', P5, 160.0, arms='read', now=True)                                            # "Pemberton's Staff Pension Fund"
b('marge', P5, 178.6, arms=None, now=True)
for w in ALL5: b(w, P5, 179.2, pose='still', now=True)                                  # one bar of silence
b('opal', P5, 180.6, pose='idle', now=True)
for w, x in [('walter', 20.0), ('marge', 19.2), ('opal', 18.4), ('dez', 20.8), ('fitch', 21.6)]:   # the band back at full tilt
    b(w, P5, 180.8, [x, 1.9], speed=1.6, pose='swing', rate=R150, face=0)
for w in ALL5: b(w, P5, 205.4, arms='finish', now=True)                                 # big finish

# ================================================================ THE TIMER (the truck's tune 0; they all look at Dez 3.0) and 8 s to nearly seven
for w in ALL5: b(w, S5B, 0.0, pose='still', now=True)
for w in ['marge', 'fitch', 'walter', 'opal']: b(w, S5B, 3.0, face='@dez', faceNow=True, arms=None, now=True)
b('dez', S5B, 3.0, arms=None, now=True, pose='idle')
b('dez', S5B, 3.4, arms='cap', now=True)                                              # the truck's tune: his driver's cap out of his pocket and on
b('dez', S5B, 5.0, arms=None, now=True)
for w in ['marge', 'fitch', 'walter', 'opal']: b(w, S5B, 4.4, pose='idle', now=True)
b('fitch', S5B, 8.3, 'wrap-counter-behind', speed=1.0, arms='wrap', rate=2.2, face=8)    # wrapping at tremendous speed
b('dez', S5B, 8.4, [21.78, 3.74], speed=1.1, arms='tear', face=8)                      # tearing paper, behind the counter with Fitch
b('opal', S5B, 10.2, [20.85, 2.75], speed=1.0, arms='read', face=-90)                  # names from the ledger
b('marge', S5B, 8.5, 'crayon-plan-2', speed=1.0, arms='count', face=-60)               # money into envelopes
b('walter', S5B, 8.6, 'crayon-plan-1', speed=1.0, arms='write', face=60)              # the tags

# ================================================================ SCENE 6: CHRISTMAS MORNING
for w in ALL5: b(w, S6, 18.4, arms=None, now=True, pose='still', face='wrap-counter-behind', faceNow=True)   # they all stop
b('fitch', S6, 18.4, face=8, faceNow=True)
for w in ['marge', 'fitch', 'walter', 'opal']: b(w, S6, 21.0, pose='idle', now=True)
b('marge', S6, 21.0, face='@dez', faceNow=True)
b('dez', S6, 21.0, pose='idle', now=True, face='@marge', faceNow=True)
b('dez', S6, 31.3, arms='tear', now=True, face=8, faceNow=True)                       # tears a sheet to size
b('marge', S6, 32.0, arms='count', now=True, face=-60, faceNow=True)
b('opal', S6, 32.4, arms='page', now=True)
b('fitch', S6, 32.0, arms='wrap', rate=2.2, now=True)
b('walter', S6, 33.0, arms='write', now=True, face=60, faceNow=True)
b('walter', S6, 39.5, arms='readR', now=True)                                           # he looks at the tag
b('walter', S6, 46.6, arms=None, now=True)
for w in ALL5: b(w, S6, 48.0, arms=None, now=True)                                      # the clock strikes seven
for w in ALL5: b(w, S6, 58.4, face='elevator-door', faceNow=True)                       # the doors open by themselves

# ================================================================ CHRISTMAS MORNING AT PEMBERTON'S (124; intro 0, verse1 31, chorus1 46.5, verse2
# 69.7 ("Which?" 83.3), chorus2 89, the parcels 112.3-147.1, quiet 147.1, last 170.3)
for w in ['marge', 'dez', 'walter', 'opal']: b(w, P6, 2.0, face=-10, faceNow=True, arms='sway', now=True)
b('fitch', P6, 2.0, arms='sway', now=True, face=8, faceNow=True)
b('walter', P6, 30.0, [21.5, 1.6], speed=0.8, face=0, arms=None)                         # "The doors are all open"
b('marge', P6, 38.0, [20.6, 1.8], speed=0.8, face=0, arms=None)
for w in ALL5: b(w, P6, 46.5, pose='swing', rate=R124, arms=None, now=True, face=0, faceNow=True)
for w in ALL5: b(w, P6, 69.7, pose='idle', now=True)
b('fitch', P6, 83.3, face='@marge', faceNow=True)                                       # "Which?"
b('marge', P6, 85.0, face='gladys', faceNow=True, arms='point', now=True)               # "Gladys. She's coming with me."
b('marge', P6, 87.5, arms=None, now=True)
b('fitch', P6, 86.0, [17.7, 2.42], speed=1.35, arms='wrap', rate=1.6, face='gladys')     # measures her with his eye; a very long ribbon
b('fitch', P6, 96.0, arms=None, now=True)
b('fitch', P6, 97.0, 'wrap-counter-behind', speed=1.3, face=8)
for w in ['marge', 'dez', 'walter', 'opal']: b(w, P6, 89.0, pose='swing', rate=R124, now=True)
b('fitch', P6, 103.0, pose='swing', rate=R124, now=True)
# the parcels down a line into the elevator: Fitch at the counter, Dez, Opal, Marge, Walter at the doors
for w in ALL5: b(w, P6, 110.0, pose='idle', now=True)
b('dez', P6, 110.6, [20.7, 4.6], speed=1.2, arms='pass', face=180)
b('opal', P6, 110.2, [20.95, 5.95], speed=1.2, arms='pass', face=150)
b('marge', P6, 112.6, [22.35, 6.5], speed=1.4, arms='pass', face=-150)
b('walter', P6, 109.8, 'elevator-door', speed=1.35, arms='pass', face=180)
b('fitch', P6, 112.3, arms='pass', now=True)
b('walter', P6, 133.0, arms=None, now=True)
b('walter', P6, 133.4, 'time-clock', speed=0.8, arms='press')                            # punches out: the clock goes ding
b('walter', P6, 137.4, arms=None, now=True)
b('walter', P6, 138.6, 'key-hook', speed=0.6, arms='reach')                              # hangs up his ring of fifty keys
b('walter', P6, 141.0, arms='reach', now=True)                                          # sets his flashlight down…
b('walter', P6, 142.2, arms='reach', now=True)                                          # …and picks it back up
b('walter', P6, 143.2, arms=None, now=True, face=0, faceNow=True)                       # "I bought this flashlight."
for w in ALL4: b(w, P6, 147.1, arms=None, now=True)
b('marge', P6, 149.0, [17.7, 2.42], speed=1.3, face='gladys')                            # Gladys, in her bow
b('marge', P6, 160.0, 'elevator-door+0.15,-1.1', speed=0.75, face=180)
b('opal', P6, 150.0, [21.5, 3.95], speed=0.9, face='@walter')
b('dez', P6, 150.5, [20.6, 4.75], speed=0.9, face='@walter')
b('fitch', P6, 152.0, [21.0, 2.5], speed=0.9, face=0)
b('walter', P6, 147.5, [23.05, 6.4], speed=0.6, face=-30)
# they crowd into the elevator, Walter last
b('opal', P6, 176.0, 'elevator-inside-1', speed=1.0, face=0)
b('fitch', P6, 177.2, 'elevator-inside-5', speed=1.2, face=0)
b('dez', P6, 177.5, 'elevator-inside-4', speed=1.0, face=0)
b('marge', P6, 183.0, 'elevator-inside-3', speed=0.8, face=0)
b('walter', P6, 186.6, 'elevator-inside-2', speed=0.8, face=0)
for w in ALL5: b(w, P6, 189.0, arms='wave', now=True)
for w in ALL5: b(w, P6, 191.5, arms=None, now=True)

# ================================================================ THE EMPTY STORE: the doors closed, the dial to L — they are gone
for w in ALL5: b(w, S7, 0.2, hide=True)

# ================================================================ BOWS: up in the elevator one ding each, out to the bows line; the doors open on nobody
for w, t, spot in [('fitch', 8.0, 'bows-5'), ('opal', 15.0, 'bows-4'), ('dez', 22.0, 'bows-1'), ('marge', 29.0, 'bows-2'), ('walter', 36.0, 'bows-3')]:
    b(w, P7, t - 1.0, 'elevator-inside-2', direct=True, speed=3.0, pose='idle', arms=None, face=0)
    b(w, P7, t + 0.6, hide=False)
    b(w, P7, t + 1.4, spot, speed=1.5, face=0, arms='bow')
for w in ALL5: b(w, P7, 43.4, arms='bow', now=True)                                     # the company bows together, before the store goes down to the mannequins
for w in ALL5: b(w, P7, 50.2, arms='snap', rate=172 / 60 / 2, now=True)
for w in ALL5: b(w, P7, 62.0, arms='wave', now=True)

# ================================================================ THE PROPS
prop('book', 'book', (S1, 0, {'hold': 'opal:L'}), (S3B, 25.0, {'place': [16.85, 0.83, 7.38], 'yaw': 90}), (S4B, 3.4, {'hold': 'opal:L'}),
     (S5B, 12.0, {'place': [23.55, 1.765, 2.95], 'yaw': -20}), (P6, 150.0, {'hold': 'opal:L'}))
prop('stethoscope', 'stethoscope', (S3B, 22.0, {'hold': 'opal:R'}), (S4B, 3.0, {'place': [16.95, 0.82, 7.75]}), (S5B, 8.3, {'off': True}))
prop('planroll', 'planroll', (S1, 57.0, {'hold': 'marge:R'}), (S1, 61.6, {'off': True}))
prop('plansheet', 'plansheet', (S1, 61.6, {'place': [22.45, 1.753, 3.12], 'yaw': 188}), (S5B, 9.0, {'off': True}))
prop('ribbon', 'ribbon', (S1, 0, {'hold': 'fitch:R'}), (S6, 0, {'hold': 'fitch:L'}))
prop('drum', 'drum', (S1B, 12.0, {'place': [22.2, 1.752, 3.1]}), (S5B, 8.3, {'off': True}))
prop('present', 'present', (S2B, 7.9, {'place': [23.25, 2.25], 'yaw': 188, 'grow': 1.8}), (S3B, 15.0, {'place': [23.25, 2.25], 'yaw': 188, 'shrink': 1.4}))
prop('flashlight', 'flashlight', (S3, 0, {'hold': 'walter:R'}), (S3, 18.8, {'place': [19.38, 1.47, 6.4], 'yaw': 90}), (P3, 147.0, {'hold': 'walter:R'}),
     (P5, 12.8, {'hold': 'walter:belt'}), (P6, 141.4, {'place': [23.42, 1.62, 7.12], 'yaw': -90}), (P6, 142.6, {'hold': 'walter:R'}))
prop('keys', 'keys', (S3, 0, {'hold': 'walter:belt'}), (P5, 126.2, {'hold': 'walter:L'}), (P5, 131.2, {'hold': 'walter:belt'}), (P6, 140.2, {'place': [23.62, 1.95, 7.4]}))
prop('lunchpail', 'lunchpail', (S3, 0, {'hold': 'walter:L'}), (S3, 14.4, {'place': 'prop-lunch-pail'}), (P3, 202.8, {'hold': 'walter:L'}), (S3B, 14.0, {'off': True}))
prop('notebook', 'notebook', (S3, 25.8, {'hold': 'walter:L'}), (S3, 31.2, {'off': True}))
prop('sandwich', 'sandwich', (S3, 32.0, {'hold': 'walter:R'}), (P3, 20.0, {'place': [20.22, 1.47, 6.4]}), (P3, 150.0, {'off': True}))
prop('fruitcake', 'fruitcake', (S1, 0, {'place': 'prop-fruitcake'}), (S4B, 9.0, {'hold': 'marge:R'}), (S4B, 14.4, {'hold': 'fitch:R'}), (P5, 25.6, {'place': [22.1, 1.752, 3.02]}), (S5B, 8.3, {'off': True}))
prop('cakewrapped', 'cakewrapped', (S5B, 8.3, {'place': [22.75, 1.752, 3.02]}), (P6, 116.0, {'off': True}))
prop('card', 'card', (S1, 0, {'place': 'prop-fruitcake+0.1,-0.05', 'y': 1.33}), (S4B, 9.0, {'hold': 'marge:L'}), (S4B, 12.6, {'place': 'prop-fruitcake+0.0,-0.25', 'y': 1.33}),
     (S5, 39.0, {'hold': 'walter:L'}), (S5, 40.8, {'place': 'prop-fruitcake+0.0,-0.25', 'y': 1.33}))
prop('ledger', 'ledger', (P5, 150.4, {'place': [19.8, 0.86, 6.15]}), (P5, 159.2, {'hold': 'marge:R'}), (S5B, 9.0, {'hold': 'opal:R'}), (P6, 2.0, {'place': [21.45, 1.765, 3.0], 'yaw': 20}), (P6, 147.0, {'off': True}))
prop('envelopes', 'envelopes', (S5B, 9.0, {'hold': 'marge:L'}), (P6, 2.0, {'place': [22.2, 1.752, 2.95]}), (P6, 112.0, {'off': True}))
prop('money', 'money', (S5B, 8.3, {'place': [21.9, 1.752, 2.98]}), (P6, 112.0, {'off': True}))
prop('tag', 'tag', (S5B, 9.0, {'hold': 'walter:R'}), (P6, 2.0, {'off': True}))
prop('cap', 'cap', (S5, 58.9, {'hold': 'walter:L'}), (S5, 93.6, {'off': True}))
for w in ['fitch', 'dez', 'opal', 'marge', 'walter']:
    prop('parcel-' + w, 'parcel', (P6, 112.3, {'hold': w + ':R'}), (P6, 132.8 if w == 'walter' else 147.0, {'off': True}))
gladys += [{'item': P6, 'at': 158.0, 'with': 'marge'}, {'item': P6, 'at': 186.0, 'place': [22.75, 8.6]}, {'item': P7, 'at': 0, 'home': True}]
sing.setdefault('hp-04', []).append([69.3, 74.7, '~dez,marge'])

# ================================================================ THE DANCES (the polish, 2026-12-21: staging written for each song's music)
# A beat's `move` is a move of the dance library (midtown.html DANCE: step-touch, sway, bounce, clap, kick, two-step, march, reach-up,
# arm-sweep, bow, spin-half, …) counted on the song's beat from the beat's time; `mspeed` scales its counts (0.5: half time); `bpm`
# overrides the song's tempo; move=None ends it. Every move starts on a downbeat of the score's sections (the times below are the
# sections' starts plus whole bars). The Dance_Loop poses of the first pass ('dance', 'swing') are gone: they stand ('idle') under a move.
for a in actors.values():
    for e in a['beats']:
        if e.get('pose') in ('dance', 'swing'): e['pose'] = 'idle'; e.pop('rate', None)
def mv(whos, item, t, move, arms='keep', **kw):
    for w in ([whos] if isinstance(whos, str) else whos):
        e = dict(move=move, **kw)
        if arms != 'keep': e['arms'] = arms; e['now'] = True
        b(w, item, t, **e)
def barT(t0, bpm, n, beats=4): return round(t0 + n * beats * 60 / bpm, 2)

# ---- THE PLAN (152): snaps and a knee-pulse in the intro; the verses one sings, the others sway; chorus 1 a wedge in front of
# the counter, step-touch in unison; chorus 2 the two-step and claps; the tiptoe line and its frozen bars; the final a line across
# the apron, step-touch, claps, arms up on the last chord, frozen on the CLUNK
B = 152
mv(['marge', 'dez', 'opal', 'fitch'], P1, 0.0, 'bounce', mspeed=0.5)
mv(['dez', 'opal'], P1, 12.6, 'sway', mspeed=0.5); mv('fitch', P1, 12.6, 'bounce', mspeed=0.5); mv('marge', P1, 12.6, None)
for w, x, z in [('marge', 20.9, 2.05), ('dez', 20.15, 1.7), ('opal', 21.65, 1.7)]: b(w, P1, 29.0, [x, z], speed=1.2, face=0)
mv(['marge', 'dez', 'opal', 'fitch'], P1, 31.6, 'step-touch', arms=None)
mv(['marge', 'dez', 'opal', 'fitch'], P1, 50.5, None)
mv(['marge', 'dez', 'fitch'], P1, 53.7, 'sway', mspeed=0.5); b('opal', P1, 53.7, [21.2, 1.25], speed=0.9, face=0)
mv(['marge', 'dez', 'opal', 'fitch'], P1, 72.6, 'two-step', arms=None)
mv(['marge', 'dez', 'opal', 'fitch'], P1, barT(72.6, B, 8), 'clap')
mv(['marge', 'dez', 'opal', 'fitch'], P1, 87.4, None)                                   # to the tiptoe line
mv(['marge', 'dez', 'opal', 'fitch'], P1, 110.5, 'bounce', mspeed=0.5)                  # the exchange: the singer leans in, the rest pulse
mv('marge', P1, 135.0, None); mv(['dez', 'opal', 'fitch'], P1, 135.8, 'sway', mspeed=0.5)
for w, x in [('marge', 19.0), ('dez', 19.8), ('opal', 20.6), ('fitch', 21.4)]: b(w, P1, 152.8, [x, 1.25], speed=1.3, face=0)
mv(['marge', 'dez', 'opal', 'fitch'], P1, 154.7, 'step-touch', arms=None)
mv(['marge', 'dez', 'opal', 'fitch'], P1, barT(154.7, B, 8), 'clap')
mv(['marge', 'dez', 'opal', 'fitch'], P1, barT(154.7, B, 12), 'reach-up')                # the last chord: arms up…
mv(['marge', 'dez', 'opal', 'fitch'], P1, 175.8, None)                                  # …and the CLUNK freezes them

# ---- LOCKED IN (150, then 164 from 62.4): Dez's frantic verse on the spot, the others watching; "now breathe" a slow sway; the
# music stops dead; the chorus a line across the centre in unison (step-touch, kicks, claps); the dance break is the rattling of
# doors; the last chorus the two-step, claps, a big finish
mv('dez', P2, 25.6, 'march', bpm=150)
mv(['marge', 'dez', 'fitch', 'opal'], P2, 41.6, 'sway', bpm=150, mspeed=0.5)
mv(['marge', 'dez', 'fitch', 'opal'], P2, 54.4, None)
for w, x in [('opal', 19.0), ('dez', 19.7), ('marge', 20.4), ('fitch', 21.1)]: b(w, P2, 60.4 if w != 'opal' else 62.9, [x, 2.7], speed=1.3, face=0)
mv(['marge', 'dez', 'fitch', 'opal'], P2, 62.4, 'step-touch', bpm=164, arms=None)
mv(['marge', 'dez', 'fitch', 'opal'], P2, barT(62.4, 164, 4), 'kick', bpm=164)
mv(['marge', 'dez', 'fitch', 'opal'], P2, barT(62.4, 164, 8), 'clap', bpm=164)
mv(['marge', 'dez', 'fitch', 'opal'], P2, 77.0, None)
mv(['marge', 'dez', 'fitch', 'opal'], P2, 101.9, 'bounce', bpm=164, mspeed=0.5, moveAt='arrive')
mv(['marge', 'dez', 'fitch', 'opal'], P2, 126.8, None)
mv(['marge', 'dez', 'fitch', 'opal'], P2, 137.0, 'two-step', bpm=164, arms=None)
mv(['marge', 'dez', 'fitch', 'opal'], P2, barT(137.0, 164, 8), 'clap', bpm=164)
mv(['marge', 'dez', 'fitch', 'opal'], P2, 157.6, 'reach-up', bpm=164)
mv(['marge', 'dez', 'fitch', 'opal'], P2, 160.4, None)

# ---- FORTY YEARS OF NIGHTS (3/4 at 112): Walter's slow waltz walk — a sway a bar (two of its counts to a bar of three) while he
# goes round setting the toys straight, seated for v5 and v6, again for the goodnight
W3 = 112 * 2 / 3
mv('walter', P3, 62.7, 'sway', bpm=W3)
mv('walter', P3, 120.5, None)
mv('walter', P3, 172.6, 'sway', bpm=W3)
mv('walter', P3, 197.7, None)

# ---- LEFT THIRTY-ONE (90): Opal at the dial; the three creep in and sway, small, in half time; they lean in for her line; the
# sway again; still on "Eight."
for w in ['marge', 'dez', 'fitch']: b(w, P4, 106.7, arms=None, now=True)
mv(['marge', 'dez', 'fitch'], P4, 106.7, 'sway', mspeed=0.5, moveAt='arrive')
mv(['marge', 'dez', 'fitch'], P4, 143.9, None, arms='lean')
mv(['marge', 'dez', 'fitch'], P4, 149.4, 'sway', mspeed=0.5, arms=None)
mv(['marge', 'dez', 'fitch'], P4, 174.6, None)

# ---- INSIDE JOB (150): Walter's verse light on his feet (the two-step); the others fall in one by one, each into the step on
# arrival; chorus 2 five in a line: step-touch, kicks, step-touch, claps on the tag, arms up; the heist itself is the business
# (walks to the grotto with a sneaking march in the arms, the throne, the rug, the dial); one bar of silence; the band back:
# the two-step, kicks, step-touch, claps, the big finish
mv('walter', P5, 12.8, 'two-step', moveAt='arrive')
for w in ['marge', 'opal', 'dez', 'fitch']: mv(w, P5, {'marge': 44.8, 'opal': 48.0, 'dez': 51.2, 'fitch': 54.4}[w], 'two-step', moveAt='arrive')
mv(ALL5, P5, 64.0, 'step-touch', arms=None)
mv(ALL5, P5, barT(64.0, 150, 4), 'kick')
mv(ALL5, P5, barT(64.0, 150, 6), 'step-touch')
mv(ALL5, P5, 76.8, 'clap')
mv(ALL5, P5, 81.4, 'reach-up')
mv(ALL5, P5, 83.2, 'march')                                                             # tiptoeing to the grotto, arms swinging
mv(ALL5, P5, 96.0, None)
mv(ALL5, P5, 179.2, None)
mv(ALL5, P5, 180.8, 'two-step', moveAt='arrive')
mv(ALL5, P5, 187.2, 'kick')
mv(ALL5, P5, barT(187.2, 150, 2), 'step-touch')
mv(ALL5, P5, barT(187.2, 150, 6), 'clap')
mv(ALL5, P5, 205.4, 'reach-up')

# ---- CHRISTMAS MORNING (124): an easy sway at the counter; chorus 1 the step-touch, all five; the verse plain; chorus 2 the
# two-step; the parcel line is the passing; the last chorus a sway for those still out of the car
for w in ALL5: b(w, P6, 2.0, arms=None, now=True)
mv(ALL5, P6, 2.0, 'sway', mspeed=0.5)
mv(['walter', 'marge'], P6, 30.0, None)
mv(['walter', 'marge'], P6, 38.8, 'sway', mspeed=0.5, moveAt='arrive')
mv(ALL5, P6, 46.5, 'step-touch')
mv(ALL5, P6, 69.7, None)
mv(['marge', 'dez', 'walter', 'opal'], P6, 89.0, 'two-step')
mv('fitch', P6, 103.0, 'two-step')
mv(ALL5, P6, barT(89.0, 124, 10), None)
mv(['opal', 'dez', 'fitch'], P6, 158.7, 'sway', mspeed=0.5)
mv(['opal', 'dez', 'fitch'], P6, 175.5, None)

# ---- BOWS (172): the company bow together is the library's bow in half time; the snaps over a knee-pulse
for w in ALL5: b(w, P7, 43.4, arms=None, now=True)
mv(ALL5, P7, 43.4, 'bow', mspeed=0.5)
mv(ALL5, P7, 46.2, None)
mv(ALL5, P7, 50.2, 'bounce', mspeed=0.5)
mv(ALL5, P7, 62.0, None)
